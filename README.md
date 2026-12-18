# ClaimCheck Night Crew

The night crew that knows when not to touch an issue.

ClaimCheck is an overnight agent crew built for the WeMakeDevs Night Shift
hackathon (17-23 Dec 2026). It audits GitHub issues for genuine claimability,
returns CLAIMABLE, TAKEN, or ABSTAIN verdicts with evidence, hands only
verified-safe work to Tirion, and leaves an evidence-backed morning report.

Status: toolchain setup done 18 Dec 2026. Build in progress.

Tools: Tirion (Sonar) for building and as a supervised worker, Omega
(Future AGI) for agent workflows, SonarQube Cloud for the quality gate.
Other tools used will be listed here before submission.
