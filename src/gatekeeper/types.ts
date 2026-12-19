/**
 * Types for the deterministic verdict gatekeeper.
 * Pure data types — no logic, no network, no side effects.
 */

export type IssueState = "open" | "closed";

export interface Issue {
  repo: string;
  number: number;
  url: string;
  state: IssueState;
  assignees: string[];
  labels: string[];
}

export interface ClaimComment {
  author: string;
  url: string;
  createdAt: string;
}

export interface LinkedPR {
  number: number;
  url: string;
  state: "open" | "closed" | "merged";
  fixesIssue: boolean;
}

export interface PRSearch {
  open: number[];
  merged: number[];
}

export interface Duplicate {
  issueNumber: number;
  url: string;
  hasFix: boolean;
  fixState: "open_pr" | "merged" | "none";
}

export interface RecentCommit {
  sha: string;
  url: string;
  mentionsIssue: boolean;
}

export type MaintainerDecisionValue = "none" | "wontfix" | "accepted" | "unclear";

export interface MaintainerDecision {
  decision: MaintainerDecisionValue;
  url?: string;
}

export type CheckStatus = "ok" | "failed" | "skipped";

export interface Evidence {
  issue: Issue;
  claimComments: ClaimComment[];
  linkedPrs: LinkedPR[];
  prSearch: PRSearch;
  duplicates: Duplicate[];
  recentCommits: RecentCommit[];
  maintainerDecision: MaintainerDecision;
  checks: Record<string, CheckStatus>;
  rateLimited: boolean;
  fetchErrors: string[];
}

export type Verdict = "CLAIMABLE" | "TAKEN" | "ABSTAIN";

export interface VerdictResult {
  verdict: Verdict;
  reasons: string[];
  evidenceLinks: string[];
}

/** Required check names that must all be "ok" to avoid incomplete_evidence. */
export const REQUIRED_CHECKS = [
  "issue_state",
  "comments",
  "linked_prs",
  "pr_search",
  "duplicates",
  "recent_commits",
  "maintainer_decision",
] as const;

export type RequiredCheckName = (typeof REQUIRED_CHECKS)[number];