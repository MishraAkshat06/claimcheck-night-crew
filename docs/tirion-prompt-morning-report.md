# Prompt to paste into Tirion (morning report v1)

Build `src/report/` in this TypeScript repo (Node >=22.18, ESM, Vitest already set up).

Goal: a function `buildMorningReport(jsonlPath: string): string` and a CLI `npm run report -- runs/<file>.jsonl` that reads a run log in the format described in `docs/run-log-schema.md` and writes `reports/morning-report-<run_id>.md`.

The report must contain, in this order:
1. Header: run id, start–end time (IST), unattended duration, repos, totals of CLAIMABLE / TAKEN / ABSTAIN, GitHub calls, tokens per provider, number of crashes and resumes.
2. "Safe to claim" table (CLAIMABLE): issue, title, reason codes, evidence links.
3. "Already taken" table (TAKEN): issue, title, why (reason codes in plain words), evidence links.
4. "Needs a human" table (ABSTAIN): issue, title, why we abstained.
5. "Code changes overnight": Tirion handoffs and their status, SonarQube gate status with issues before → after and link.
6. "What went wrong": every crash (with last checkpoint), every resume (with skipped issue count), every rate limit (with effect).
7. Footer: how to run the pull-the-plug drill, path of the full log.

Rules:
- Pure function plus a thin CLI; no network calls.
- Map reason codes to plain-English text in one lookup table; unknown codes are shown as-is.
- Skip malformed lines but count them and show the count in "What went wrong".
- Use `runs/sample-run.jsonl` as the fixture.
- Add Vitest tests in `tests/report.test.ts`: totals match (3/4/3), the crash and resume appear, the rate-limit row appears, a malformed line is counted, the ABSTAIN section lists reasons.
- Add `"report": "node dist/report/cli.js"` (or a tsx equivalent) to package.json scripts.
- `npm run typecheck` and `npm test` must pass.
