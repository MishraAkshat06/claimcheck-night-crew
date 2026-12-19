# Implementation plan: morning report generator

Branch: `feat/morning-report-generator` (from `feat/morning-report`). Built with **Tirion** (NIM `qwen/qwen4-35b-a3b`). Spec sources: `docs/tirion-prompt-morning-report.md`, `docs/run-log-schema.md`. Fixture: `runs/sample-run.jsonl`, which is SAMPLE data: 10 fake issues, 3/4/3 verdicts, 1 crash and 1 resume, 1 GitHub rate limit, 1 Tirion handoff, Sonar 3→0.

## Steps

1. **Types** `src/report/types.ts`: one TypeScript type per event in the schema (`run_start`, `issue_start`, `evidence`, `verdict`, `checkpoint`, `tirion_handoff`, `sonar_gate`, `rate_limit`, `crash`, `resume`, `run_end`).
2. **Parser** `src/report/parse.ts`, function `parseRunLog(text)` returning `{ events, malformedLines }`:
   - skip blank lines
   - count non-JSON lines, and lines missing `event`/`run_id`, as malformed
   - sort events by `seq`
3. **Renderer** `src/report/build.ts`:
   - `renderMorningReport(parsed, { logPath })` is a pure function with no network or file access
   - `buildMorningReport(jsonlPath)` reads the file and renders it
   - sections, in order:
     1. title, plus a SAMPLE banner when `run_id` starts with `sample` or any event note says "sample"
     2. header: IST times, duration, "6h+ unattended: yes/no" (360 minutes or more), repos, models, totals, GitHub calls, tokens, crash and resume counts
     3. CLAIMABLE table, with the line "safe to start, not safe to merge"
     4. TAKEN table
     5. ABSTAIN table
     6. Code changes overnight: Tirion handoffs and Sonar before→after
     7. What went wrong: crashes, resumes, rate limits, malformed count
     8. How to check this: log path and the pull-the-plug drill
   - totals are counted from verdict events (the last verdict per issue wins); if `run_end.totals` disagree, show a warning
   - one reason-code → plain-words lookup table; unknown codes are shown as-is
   - `|` is escaped in table cells
4. **CLI** `src/report/cli.ts`: `node dist/report/cli.js <log.jsonl> [outDir]` writes `reports/morning-report-<run_id>.md` and prints the path. It exits with code 1 and a clear message if the file is missing or has no `run_start`.
5. **npm script**: `"report": "tsc && node dist/report/cli.js"`.
6. **Tests** `tests/report.test.ts` (Vitest):
   - the fixture totals are 3/4/3
   - the SAMPLE banner appears for the fixture and is absent for a non-sample log
   - crash `cp-104` and the resume (4 skipped) are shown
   - the GitHub rate-limit row is shown
   - a malformed line is counted
   - ABSTAIN reasons appear in plain words
   - the "not safe to merge" line is present
   - IST rendering shows "21 Dec 2026, 23:30 IST"
   - a totals mismatch produces the warning

## Acceptance checks (Jarvis verifies independently, not only Tirion)

- `npm run typecheck` passes
- `npm test` passes
- `npm run report -- runs/sample-run.jsonl` writes the report
- each number in the report is checked by hand against the log: totals, 375 minutes = 6h 15m (qualifies), crash/resume, rate limit, Sonar 3→0
- plain code review for bugs: timezone, sorting, the last-verdict rule, escaping
- no network calls and no new dependencies

## Out of scope for v1

HTML output, wiring into the Omega crew, and the real run log. The real log comes after the schema is agreed with Ankit.

---

# Implementation plan: deterministic verdict gatekeeper (slice 2)

Branch: `feat/gatekeeper` (from `feat/morning-report-generator` `41af0e3`). Built with **Tirion** (NIM `qwen/qwen4-35b-a3b`, fallback `nvidia/nemotron-3-ultra-550b-a55b`). Planned 19 Dec 2026 ~19:55 IST, before any code.

Why: this is the core of ClaimCheck. The verdict must come from fixed rules, never from an LLM. **A false CLAIMABLE is the costly error**, so any doubt becomes ABSTAIN.

## Files and functions

1. `src/gatekeeper/types.ts`
   - `Evidence`: `issue` (repo, number, url, state `open|closed`, assignees[], labels[]), `claimComments[]` (author, url, createdAt), `linkedPrs[]` (number, url, state `open|closed|merged`, fixesIssue bool), `prSearch` { open[], merged[] } (keyword search hits that reference the issue), `duplicates[]` (issue number, url, hasFix bool, fixState `open_pr|merged|none`), `recentCommits[]` (sha, url, mentionsIssue bool), `maintainerDecision` (`none|wontfix|accepted|unclear`, url?), `checks` (record of check name → `ok|failed|skipped`), `rateLimited` bool, `fetchErrors[]`.
   - `Verdict` = `CLAIMABLE|TAKEN|ABSTAIN`; `VerdictResult` { verdict, reasons: string[], evidenceLinks: string[] }.
   - `REQUIRED_CHECKS` constant: `issue_state, comments, linked_prs, pr_search, duplicates, recent_commits, maintainer_decision`.
2. `src/gatekeeper/decide.ts` — `decideVerdict(e: Evidence): VerdictResult`, pure, no network, no LLM, deterministic order:
   1. **ABSTAIN (incomplete)**: `rateLimited` → `github_rate_limited`; any fetch error → `incomplete_evidence`; any required check not `ok` → `incomplete_evidence`; maintainer decision `unclear` → `maintainer_intent_unclear`.
   2. **ABSTAIN (conflict)**: issue closed but no merged fix / no wontfix → `conflicting_evidence`; linked PR says merged but issue still open with no later activity is NOT a conflict (it maps to TAKEN `fixing_pr_merged_unlinked`); open+merged signals that disagree on the same PR → `conflicting_signals`.
   3. **TAKEN** (collect every matching reason): assignee → `assigned`; claim comment → `claimed_in_comment`; open linked/search PR → `open_fixing_pr`; merged linked/search PR or commit mentioning the issue → `fixing_pr_merged_unlinked`; duplicate with open PR → `duplicate_of_issue_<n>_with_open_pr`; duplicate with merged fix or plain duplicate → `duplicate_of_issue_<n>`; maintainer `wontfix` or label `wontfix` → `maintainer_decided_wontfix`; issue closed (with fix/wontfix) → `issue_closed`.
   4. **CLAIMABLE** only if none of the above: reasons `no_assignee, no_claim, no_fixing_pr, no_duplicate`.
   - ABSTAIN beats TAKEN (missing evidence could hide anything; but if a hard TAKEN signal like an assignee is present together with rate-limit, verdict stays ABSTAIN with both reasons listed — the human decides).
   - `evidenceLinks`: issue url + every url that supported a reason, deduplicated, stable order.
3. `src/gatekeeper/index.ts` — re-exports.
4. Reason codes must match the report's plain-words table in `src/report/build.ts`; add any new code (`issue_closed`) to that table.

## Eval set and tests

- `tests/fixtures/eval-issues.json`: ~15 hand-labelled cases `{ id, note, evidence, expected }`, including tricky ones: claim comment only; assignee but rate-limited (ABSTAIN); merged PR not linked; duplicate whose original has an open PR; closed issue with no fix (conflict); wontfix label without decision; one required check skipped; fetch error; maintainer unclear; clean CLAIMABLE ×3; commit mentioning issue; open PR found only by keyword search.
- `tests/gatekeeper.test.ts` (Vitest): one test per rule; determinism (same input → same output); evidence links include issue url; **eval test: every case matches expected, and false CLAIMABLE count = 0** (asserted separately and printed).

## Acceptance (Jarvis verifies, not only Tirion)

- `npm run typecheck` and `npx vitest run` pass (old 23 report tests still pass).
- Manual review: no path returns CLAIMABLE when any check is missing/failed; ABSTAIN beats TAKEN; no network/LLM imports; no new dependencies.
- Out of scope: real GitHub fetching (evidence collector = next slice), Omega wiring, LLM summary.
