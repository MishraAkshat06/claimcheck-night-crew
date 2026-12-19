# Goal

## Project goal — ClaimCheck Night Crew

> The night crew that knows when not to touch an issue.

Omega agents audit open GitHub issues overnight and give each one a verdict, with evidence links:

- **CLAIMABLE**: every check passed, so it is safe to **start** work. It does **not** mean safe to merge.
- **TAKEN**: someone already claimed it, a fixing PR exists (open or merged, linked or not), it is a duplicate, or a maintainer has decided.
- **ABSTAIN**: the evidence is incomplete, conflicts, or was rate-limited, so a human decides.

A **deterministic gatekeeper** decides verdicts. The LLM only summarises and ranks and can never override a verdict. A false CLAIMABLE is the costly mistake, so when in doubt the crew abstains.

Code changes are handed from Omega to **Tirion** in an isolated clone/branch. Nothing merges until tests and the **SonarQube** gate pass. The crew checkpoints after every issue and every side effect (with an idempotency ledger), so a pulled plug resumes without redoing work. Every run writes a JSONL log and a morning report.

## What "done" looks like for submission (WeMakeDevs Night Shift, closes 23 Dec 2026 11:59 PM IST)

| Requirement | Evidence we must have |
|---|---|
| Tirion is the main coding tool | Tirion sessions and screen recordings of real code being built, recorded in `PROGRESS.md` and the demo |
| Agents run on Omega | Omega crew code and run log |
| SonarQube Cloud quality gate passes on `main` (real code) | Ankit's project `ankit-cybertron_claimcheck-night-crew` shows PASS, with issues found and fixed visibly |
| At least 6 hours continuous, unattended run | JSONL run log in the repo with `duration_minutes >= 360` and no human touches |
| Pull-the-plug crash/resume | Recorded drill: kill the process, restart, resume from the last checkpoint with no repeated issues |
| Demo of 3 minutes or less | Real screen recordings: Tirion building, agents working, pull-the-plug |
| README | What the agents are, how to run them, evidence table, and other AI tools listed |
| Feedback form | Tirion and Omega feedback submitted |

## Goal of this slice: morning report generator

Turn any run log (format in `docs/run-log-schema.md`) into a markdown morning report that a real maintainer would trust:

- run summary, duration, and whether it qualifies as 6h+ unattended
- CLAIMABLE / TAKEN / ABSTAIN tables with plain-word reasons and evidence links
- Tirion handoffs and SonarQube gate before/after
- an honest "what went wrong" section: crashes, resumes, rate limits, malformed log lines
- sample data always clearly labelled **SAMPLE**

**Done for this slice** means: built with Tirion, Vitest tests passing, `npm run typecheck` passing, `npm run report -- runs/sample-run.jsonl` producing a correct report, committed locally on `feat/morning-report-generator`, and ready for Ishu to push from his fork.

This slice also supports the Best Morning Report bonus, the demo, and the "would a real team trust this" score. It does **not** replace the core qualification work above.
