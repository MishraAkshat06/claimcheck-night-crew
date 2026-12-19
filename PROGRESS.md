# PROGRESS — ClaimCheck Night Crew

A running log of progress, changes, and important facts. All times are IST. **This file never contains keys or tokens.**

## Done so far

- **18 Dec 2026, 13:46**: Ankit pushed the scaffold (`46f0fbe`): Omega 1.5 deps, TS/Vitest config, `scripts/model-smoke.mjs`, and a one-line `src/index.ts`. There are no tests yet.
- **18 Dec**: SonarQube Cloud project `ankit-cybertron_claimcheck-night-crew` was created, but only the initial commit was analysed, so **the gate is NONE**.
- **18–19 Dec**: Forks created at `Ishu-spec/claimcheck-night-crew` and `MishraAkshat06/claimcheck-night-crew`. MishraAkshat06 is a collaborator on Ankit's repo.
- **19 Dec, ~16:45**: Tirion 0.5.0.983 and Omega 1.5.0 run on NVIDIA NIM `qwen/qwen4-35b-a3b` (Jarvis's machine). Groq free cannot run Tirion (HTTP 413, because the prompt is about 11.2k tokens against an 8k tokens-per-minute limit). AgentRouter/DeepSeek is blocked (401, client allowlist) and has been dropped.
- **19 Dec**: Tirion benchmark on a verdict-function task (one small task only):
  - pass, 6/6 hidden check: Qwen4, Nemotron 3 Ultra, Nemotron 3.5 Super (some failed tool calls), Nemotron 3.5 Lightning (fastest)
  - fail on free NIM: Kimi K3.1 Pro, GLM 5.3 Flash
- **19 Dec, 18:28**: Practice SonarQube project `MishraAkshat06_claimcheck-night-crew`, first scan: 3 Log Injection issues (`jssecurity:S5145`) in `scripts/model-smoke.mjs`.
- **19 Dec, 18:33–18:45**: Tirion (Qwen4, session `sess_233a16cc9c6f1ee1`) added a `sanitizeForLog` helper. It was pushed to the fork branch `fix/sonar-log-injection` (`772a702`).
- **19 Dec, 19:13–19:16**: PR #1 opened **inside the MishraAkshat06 fork only** (not merged, not sent to Ankit). SonarCloud: **Quality Gate PASSED**, vulnerabilities 0 (main has 3), security rating A (main is B). This is practice only. Ankit's gate is still NONE.

## This slice: morning report generator (branch `feat/morning-report-generator`)

- **19 Dec, ~19:20**: Branch created from `feat/morning-report` (`3a353bc`: schema proposal, sample log, Tirion prompt). The sample log's model names were updated from DeepSeek to the current NIM route (still SAMPLE data).
- **19 Dec, ~19:20**: The first Tirion run was stopped after reading files only (no code written). Ishu asked for planning docs before any code.
- **19 Dec, ~19:25**: Planning docs added: `docs/GOAL.md`, `docs/PLAN.md`, `docs/IMPLEMENTATION_PLAN.md`, `PROGRESS.md`.
- **19 Dec, 19:24–19:34**: Tirion run 1 (Qwen4, session `sess_6d89e3e0c5522357`, 10m12s, 798,299 in / 31,480 out tokens) built `src/report/types.ts`, `parse.ts`, `build.ts`, `cli.ts`, `tests/report.test.ts` (18 tests) and the `npm run report` script. Commit `6cb179f`.
- **19 Dec, ~19:35**: Jarvis's review found 3 problems: issue links were relative (broken), 4 sample reason codes printed as raw snake_case, and the malformed-line count was hidden when 0.
- **19 Dec, 19:35–19:47**: Tirion run 2 (Qwen4, session `sess_08553671b82cbdcb`, 11m35s, 516,536 in / 36,735 out tokens) fixed all 3 and added 5 tests. Commit `d97a043`.
- **19 Dec, ~19:48**: Jarvis verified independently: `npm run typecheck` pass; `npx vitest run` **23/23 pass**; `npm run report -- runs/sample-run.jsonl` writes `reports/morning-report-sample-2026-12-21.md`. Hand-checked against the log: SAMPLE banner, 21 Dec 2026 23:30 IST → 22 Dec 05:45 IST, 6h 15m (375 min) → "6h+ unattended: yes", totals 3/4/3, crash at cp-104, resume skipped 4, GitHub rate-limit → ABSTAIN, Sonar 3 → 0 PASS, "not safe to merge" line, absolute GitHub links. No network calls, no new dependencies.
- Known small gaps (v1): issues are sorted as text (so `#99` would come after `#101`); evidence URLs containing `)` are not escaped; output is markdown only; it is not wired into the Omega crew yet; the input is the SAMPLE log until the real schema is agreed with Ankit.
- Nothing pushed. No PR. Ankit's repo and Drive untouched.

## Slice 2: deterministic verdict gatekeeper (branch `feat/gatekeeper`)

- **19 Dec, ~19:52**: Branch created from `feat/morning-report-generator` (`41af0e3`). Plan written first: new section in `docs/IMPLEMENTATION_PLAN.md`, committed alone (`83d9135`) before any code.
- **19 Dec, 19:53–~20:05**: Tirion run 1 on Qwen4 read the files, then hung on a provider stream reconnect for ~10 min with no files written. Jarvis stopped it (log `evidence/tirion/gatekeeper-run1.log`). NIM itself answered fine in a direct test, so this was a stuck stream, not an outage.
- **19 Dec, 20:06–20:12**: Tirion run 2 on fallback **Nemotron 3 Ultra** (session `sess_7ccccc5011021ae6`, 5m48s, 490,358 in / 13,390 out tokens) built `src/gatekeeper/types.ts`, `decide.ts`, `index.ts`, `tests/fixtures/eval-issues.json` (15 hand-labelled cases), `tests/gatekeeper.test.ts`, and added `issue_closed` to the report's plain-words table. Commit `aeb5aca`.
- **19 Dec, ~20:12**: Jarvis's review found 3 problems: `incomplete_evidence` could appear twice; malformed evidence would throw (a crash in the 6h run) instead of ABSTAIN; ABSTAIN reasons (maintainer unclear, conflicting PR) added no evidence links.
- **19 Dec, 20:12–20:18**: Tirion fix run (Nemotron 3 Ultra, session `sess_f88418800a45ad4d`, 5m37s, 711,388 in / 13,357 out tokens) fixed all 3 with tests. Commit `8235d5a`.
- **19 Dec, ~20:19**: Jarvis verified: `npx tsc --noEmit` pass; `npx vitest run` **88/88 pass** (65 gatekeeper + 23 report). **Eval: 15/15 cases match the label, 0 false CLAIMABLE.**
- Rules (no LLM, no network): rate limit / fetch error / any required check not ok / maintainer unclear / closed-without-fix / same PR open+merged → **ABSTAIN**; assignee / claim comment / open fixing PR / merged fix or commit / duplicate / wontfix / closed → **TAKEN**; **CLAIMABLE only when every check passed and nothing above fired**. ABSTAIN beats TAKEN.
- Known gaps: PR keyword-search hits are stored as numbers only, so they add no evidence link; the eval set is hand-made (15 cases), not real GitHub data; there is no real evidence collector yet (next slice); not wired into Omega.
- Nothing pushed by this slice. No PR.

## Open blockers

- **Ankit's SonarQube gate is NONE.** It needs a scan on real code (UI retrigger, or GitHub Actions with `SONAR_TOKEN` in Secrets). Only Ankit's account can do this.
- **No VM** has been chosen or created for the 6h run (Oracle Always Free Arm 2 OCPU/12 GB, or Azure for Students). It is needed by 20 Dec.
- **PR route not decided**: Ishu-spec fork, MishraAkshat06 fork, or a collaborator branch, plus the git author/credit for each.
- The run-log schema (`docs/run-log-schema.md`) is a proposal that still has to be agreed with Ankit.
- Team invite/ownership split not confirmed. `docs/model-route.md` still describes the old route.
