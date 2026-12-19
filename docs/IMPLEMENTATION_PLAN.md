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
