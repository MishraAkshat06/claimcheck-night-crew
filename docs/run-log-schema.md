# Run log format (JSONL) — proposal, agree with Ankit before building

One JSON object per line in `runs/<run-id>.jsonl`. Append-only. Every line has:

| field | type | meaning |
|---|---|---|
| `ts` | string (ISO 8601, with offset) | when the event happened |
| `run_id` | string | one id per night run |
| `event` | string | `run_start`, `issue_start`, `evidence`, `verdict`, `checkpoint`, `tirion_handoff`, `sonar_gate`, `rate_limit`, `crash`, `resume`, `run_end` |
| `seq` | integer | increasing counter inside the run |

Extra fields by event:

- `run_start`: `repos` (string[]), `model_primary`, `model_fallbacks` (string[])
- `issue_start`: `issue` (`owner/repo#n`), `title`
- `evidence`: `issue`, `check` (`state`, `assignee`, `claim_comment`, `linked_pr`, `pr_search`, `duplicate`, `recent_commit`, `maintainer_decision`), `result` (`clear` / `blocks` / `unknown`), `url` (evidence link), `note`
- `verdict`: `issue`, `verdict` (`CLAIMABLE` / `TAKEN` / `ABSTAIN`), `reason_codes` (string[]), `evidence_urls` (string[]), `summary` (LLM text, never changes the verdict)
- `checkpoint`: `issue`, `checkpoint_id`, `ledger_key`
- `tirion_handoff`: `issue`, `branch`, `status` (`opened` / `tests_failed` / `merged` / `held`)
- `sonar_gate`: `branch`, `status` (`PASS` / `FAIL`), `issues_before`, `issues_after`, `url`
- `rate_limit`: `api` (`github` / model name), `reset_at`, `effect` (e.g. `verdicts downgraded to ABSTAIN`)
- `crash`: `reason`, `last_checkpoint_id`
- `resume`: `from_checkpoint_id`, `skipped_issues` (count of already-finished issues not redone)
- `run_end`: `totals` `{claimable, taken, abstain}`, `github_calls`, `tokens` `{<provider>: n}`, `duration_minutes`
