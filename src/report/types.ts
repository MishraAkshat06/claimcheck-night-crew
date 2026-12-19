// Event types for the ClaimCheck night run log format (docs/run-log-schema.md).
//
// One JSON object per line in runs/<run-id>.jsonl. Every line carries the
// common fields below; event-specific fields are listed per type. Fields are
// optional at the type level because real logs can be incomplete; the report
// renderer must never crash on a missing field.

export type EventType =
  | "run_start"
  | "issue_start"
  | "evidence"
  | "verdict"
  | "checkpoint"
  | "tirion_handoff"
  | "sonar_gate"
  | "rate_limit"
  | "crash"
  | "resume"
  | "run_end";

export type VerdictValue = "CLAIMABLE" | "TAKEN" | "ABSTAIN";

export type EvidenceCheck =
  | "state"
  | "assignee"
  | "claim_comment"
  | "linked_pr"
  | "pr_search"
  | "duplicate"
  | "recent_commit"
  | "maintainer_decision";

export type EvidenceResult = "clear" | "blocks" | "unknown";

export type HandoffStatus = "opened" | "tests_failed" | "merged" | "held";

export type SonarGateStatus = "PASS" | "FAIL";

export interface RunEventBase {
  /** ISO 8601 timestamp with offset. */
  ts: string;
  /** One id per night run. */
  run_id: string;
  /** Increasing counter inside the run. */
  seq: number;
}

export interface RunStartEvent extends RunEventBase {
  event: "run_start";
  repos?: string[];
  model_primary?: string;
  model_fallbacks?: string[];
}

export interface IssueStartEvent extends RunEventBase {
  event: "issue_start";
  issue?: string;
  title?: string;
}

export interface EvidenceEvent extends RunEventBase {
  event: "evidence";
  issue?: string;
  check?: EvidenceCheck | string;
  result?: EvidenceResult | string;
  url?: string;
  note?: string;
}

export interface VerdictEvent extends RunEventBase {
  event: "verdict";
  issue?: string;
  verdict?: VerdictValue | string;
  reason_codes?: string[];
  evidence_urls?: string[];
  summary?: string;
}

export interface CheckpointEvent extends RunEventBase {
  event: "checkpoint";
  issue?: string;
  checkpoint_id?: string;
  ledger_key?: string;
}

export interface TirionHandoffEvent extends RunEventBase {
  event: "tirion_handoff";
  issue?: string;
  branch?: string;
  status?: HandoffStatus | string;
}

export interface SonarGateEvent extends RunEventBase {
  event: "sonar_gate";
  branch?: string;
  status?: SonarGateStatus | string;
  issues_before?: number;
  issues_after?: number;
  url?: string;
}

export interface RateLimitEvent extends RunEventBase {
  event: "rate_limit";
  api?: string;
  reset_at?: string;
  effect?: string;
}

export interface CrashEvent extends RunEventBase {
  event: "crash";
  reason?: string;
  last_checkpoint_id?: string;
}

export interface ResumeEvent extends RunEventBase {
  event: "resume";
  from_checkpoint_id?: string;
  skipped_issues?: number;
}

export interface RunEndEvent extends RunEventBase {
  event: "run_end";
  totals?: { claimable?: number; taken?: number; abstain?: number };
  github_calls?: number;
  tokens?: Record<string, number>;
  duration_minutes?: number;
}

export type RunEvent =
  | RunStartEvent
  | IssueStartEvent
  | EvidenceEvent
  | VerdictEvent
  | CheckpointEvent
  | TirionHandoffEvent
  | SonarGateEvent
  | RateLimitEvent
  | CrashEvent
  | ResumeEvent
  | RunEndEvent;

export interface ParsedRunLog {
  /** Valid events, sorted by seq. */
  events: RunEvent[];
  /** Count of skipped lines: not valid JSON, or missing event/run_id. */
  malformedLines: number;
}
