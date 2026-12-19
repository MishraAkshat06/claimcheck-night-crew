# ClaimCheck Night Crew — Morning Report

> **SAMPLE DATA — not a real run.** This report was generated from a sample run log.
> Do not use it for any real decision.

## Run summary

- **Run id:** sample-2026-12-21
- **Start:** 21 Dec 2026, 23:30 IST
- **End:** 22 Dec 2026, 05:45 IST
- **Duration:** 6h 15m (375 minutes)
- **6h+ unattended:** yes
- **Repos:** example-org/sample-repo
- **Models:** primary: nim:qwen/qwen4-35b-a3b; fallbacks: nim:nvidia/nemotron-3-ultra-550b-a55b, groq:light-omega-only, gemini-flash, ollama:qwen2.5:3b
- **Totals (counted from verdict events):** 3 CLAIMABLE / 4 TAKEN / 3 ABSTAIN
- **GitHub calls:** 412
- **Tokens:** nim:qwen/qwen4-35b-a3b: 61200, groq: 8400
- **Crashes:** 1
- **Resumes:** 1

## Safe to start (CLAIMABLE)

CLAIMABLE means safe to *start* work — not safe to merge. Tests and the SonarQube gate still decide merges.

| Issue | Title | Reasons | Evidence |
|---|---|---|---|
| [example-org/sample-repo#101](https://github.com/example-org/sample-repo/issues/101) | Fix typo in CONTRIBUTING | Nobody is assigned to the issue; Nobody has claimed the issue; There is no fixing pull request; No duplicate issue found | [link](https://github.com/example-org/sample-repo/issues/101) |
| [example-org/sample-repo#104](https://github.com/example-org/sample-repo/issues/104) | Docs: broken link in README | Nobody is assigned to the issue; Nobody has claimed the issue; There is no fixing pull request; No duplicate issue found | [link](https://github.com/example-org/sample-repo/issues/104) |
| [example-org/sample-repo#108](https://github.com/example-org/sample-repo/issues/108) | Add unit test for parser | Nobody is assigned to the issue; Nobody has claimed the issue; There is no fixing pull request; No duplicate issue found | [link](https://github.com/example-org/sample-repo/issues/108) |

## Already taken (TAKEN)

| Issue | Title | Why | Evidence |
|---|---|---|---|
| [example-org/sample-repo#102](https://github.com/example-org/sample-repo/issues/102) | Crash on empty config | A fixing PR was merged but not linked to the issue | [link](https://github.com/example-org/sample-repo/issues/102) |
| [example-org/sample-repo#103](https://github.com/example-org/sample-repo/issues/103) | Add dark mode | Someone claimed the issue in a comment | [link](https://github.com/example-org/sample-repo/issues/103) |
| [example-org/sample-repo#106](https://github.com/example-org/sample-repo/issues/106) | Memory leak in watcher | Duplicate of #88, which already has an open fixing PR | [link](https://github.com/example-org/sample-repo/issues/106) |
| [example-org/sample-repo#109](https://github.com/example-org/sample-repo/issues/109) | Deprecate old API | A maintainer decided not to fix this | [link](https://github.com/example-org/sample-repo/issues/109) |

## Needs a human (ABSTAIN)

| Issue | Title | Why we abstained | Evidence |
|---|---|---|---|
| [example-org/sample-repo#105](https://github.com/example-org/sample-repo/issues/105) | Support Node 24 | Maintainer intent is unclear | [link](https://github.com/example-org/sample-repo/issues/105) |
| [example-org/sample-repo#107](https://github.com/example-org/sample-repo/issues/107) | Translate UI to Hindi | GitHub's API rate limit was hit | [link](https://github.com/example-org/sample-repo/issues/107) |
| [example-org/sample-repo#110](https://github.com/example-org/sample-repo/issues/110) | Improve error message | Evidence signals conflict | [link](https://github.com/example-org/sample-repo/issues/110) |

## Code changes overnight

- Tirion handoff for example-org/sample-repo#108: branch `claimcheck/test-parser-108`, status: merged
- SonarQube gate on `claimcheck/test-parser-108`: PASS — issues before 3 → after 0 ([gate](https://sonarcloud.io/project/overview?id=ankit-cybertron_claimcheck-night-crew))

## What went wrong

- Crash at 22 Dec 2026, 01:25 IST: process killed (pull-the-plug test) (last checkpoint: cp-104)
- Resume at 22 Dec 2026, 01:28 IST from checkpoint cp-104 — skipped 4 already-finished issues
- Rate limit on github at 22 Dec 2026, 02:36 IST (reset: 22 Dec 2026, 03:36 IST) — effect: next issue downgraded to ABSTAIN
- Malformed log lines: 0

## How to check this

- **Full log:** runs/sample-run.jsonl
- **Pull-the-plug drill:** kill the run process, restart it with the same run id, and confirm it resumes from the last checkpoint without redoing finished issues.
