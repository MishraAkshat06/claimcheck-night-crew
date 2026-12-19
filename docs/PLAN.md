# Project plan (as of 19 Dec 2026, IST)

**Deadline:** submissions close **Wed 23 Dec 2026, 11:59 PM IST**. **Internal target: 20:00 IST on 23 Dec** (about 4 hours of buffer).

**Rule:** Tirion is the main coding tool for product code. Agents run on Omega. Nothing merges to `main` until tests pass and the SonarQube gate passes.

**Team:** Ankit Kumar Tiwari and Akshat Mishra. The proposed split below is **not yet confirmed** between the two of them.

## Priority order (core first, bonuses last)

1. **Evidence collectors** (GitHub REST/Search): state/assignee/labels, claim comments, linked PRs, PR keyword search (open and merged), duplicates, recent commits, maintainer decisions. Rate-limit aware: when limited, the result is `unknown`, and that leads to ABSTAIN. A GitHub token is required on the run host because unauthenticated access is capped at 60 requests per hour.
2. **Deterministic gatekeeper** `decideVerdict(evidence)`: priority rules, reason codes, and a labelled eval set with tests. The LLM never overrides it.
3. **Omega crew + checkpoint/idempotency ledger**: checkpoint after every issue and every side effect, and resume skips finished issues.
4. **Tirion handoff**: Omega hands code changes to Tirion in an isolated clone/branch/fork. Tirion is read-only on other people's repos.
5. **SonarQube gate in Ankit's project**: right now it is NONE (only the initial commit was analysed). Ankit retriggers analysis or adds GitHub Actions with `SONAR_TOKEN` stored in GitHub Secrets. The gate must PASS on `main` with real code.
6. **Pull-the-plug drill**: one command, screen-recorded.
7. **6-hour unattended run** on a VM (Oracle Always Free Arm, or Azure for Students as backup). The VM must exist by 20 Dec. Plan to run on the night of 21→22 Dec, with 22→23 Dec as the only rerun buffer.
8. **Morning report generator** (this slice, built on sample data first, then switched to the real log).
9. **Demo video** (3 minutes or less, real recordings only), **README evidence table**, **feedback form**.
10. Bonuses: X/LinkedIn posts (Ankit approves the exact text), star Omega on GitHub.

## Dates

| Date (IST) | Work |
|---|---|
| Sat 19 Dec | Setup done (Tirion + Omega on NVIDIA NIM). Sonar practice fix passed in the fork. **Morning report generator v1 on sample data (this slice).** |
| Sun 20 Dec | Evidence collectors + gatekeeper + eval tests (Ankit). VM created. Agree the run-log schema with Ankit. README draft. |
| Mon 21 Dec | Omega crew + checkpoint, Tirion handoff, Sonar gate PASS in Ankit's project, pull-the-plug drill recorded. **Start the 6h run that night.** |
| Tue 22 Dec | Verify the log, generate the real morning report, record the demo, draft the posts. Rerun tonight if the run failed. |
| Wed 23 Dec | Final checks, README evidence, feedback form, posts live, **submit by 20:00 IST**. Hard close at 23:59 IST. |

## Model route (D21, revised 19 Dec)

Primary is NVIDIA NIM `qwen/qwen4-35b-a3b`. The first fallback is `nvidia/nemotron-3-ultra-550b-a55b`. Groq (free) handles light Omega work only, because it cannot run Tirion (Tirion's prompt is larger than Groq's 8k tokens-per-minute limit). After that come Gemini Flash, Flash-Lite, Gemma, and local Ollama. AgentRouter/DeepSeek has been dropped (client allowlist returns 401).

## Top risks

- Ankit's Sonar gate is still NONE.
- The VM is not yet chosen or created.
- The 6h run has only one spare night.
- NIM free-tier rate limits during the run.
- The PR route/account for Ishu's work is not decided.
- Overhead (planning docs, 17-agent roster) competing with the remaining code time.
