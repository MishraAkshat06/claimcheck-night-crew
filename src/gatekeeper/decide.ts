/**
 * Deterministic verdict gatekeeper — pure function, no network, no LLM, no randomness.
 * Rule order matters: ABSTAIN beats TAKEN; all matching reasons are collected.
 */

import type {
  Evidence,
  Verdict,
  VerdictResult,
  RequiredCheckName,
} from "./types.js";
import { REQUIRED_CHECKS } from "./types.js";

function collectAbstainReasons(e: Evidence): { reasons: string[]; urls: string[] } {
  const reasons: string[] = [];
  const urls: string[] = [];

  // rateLimited -> "github_rate_limited"
  if (e.rateLimited) {
    reasons.push("github_rate_limited");
  }

  // fetchErrors non-empty OR any REQUIRED_CHECKS entry missing/not "ok" -> "incomplete_evidence" (once)
  const hasIncompleteCheck = REQUIRED_CHECKS.some(
    (check: RequiredCheckName) => e.checks[check] !== "ok",
  );
  if (e.fetchErrors.length > 0 || hasIncompleteCheck) {
    reasons.push("incomplete_evidence");
  }

  // maintainerDecision "unclear" -> "maintainer_intent_unclear"
  if (e.maintainerDecision.decision === "unclear") {
    reasons.push("maintainer_intent_unclear");
    if (e.maintainerDecision.url) {
      urls.push(e.maintainerDecision.url);
    }
  }

  // issue state "closed" with no merged fix and no wontfix -> "conflicting_evidence"
  if (e.issue.state === "closed") {
    const hasMergedFix =
      e.linkedPrs.some((pr) => pr.state === "merged" && pr.fixesIssue) ||
      e.prSearch.merged.length > 0 ||
      e.recentCommits.some((c) => c.mentionsIssue) ||
      e.duplicates.some((d) => d.hasFix && d.fixState === "merged");
    const hasWontfix =
      e.maintainerDecision.decision === "wontfix" ||
      e.issue.labels.some((label) => label.toLowerCase() === "wontfix");

    if (!hasMergedFix && !hasWontfix) {
      reasons.push("conflicting_evidence");
    }
  }

  // same PR number appearing as open in one place and merged in another -> "conflicting_signals"
  const linkedPrNumbers = new Map<number, string>(); // number -> state
  for (const pr of e.linkedPrs) {
    const existing = linkedPrNumbers.get(pr.number);
    if (existing && existing !== pr.state) {
      reasons.push("conflicting_signals");
      urls.push(pr.url);
      break;
    }
    linkedPrNumbers.set(pr.number, pr.state);
  }
  // Also check prSearch against linkedPrs
  if (!reasons.includes("conflicting_signals")) {
    for (const mergedNum of e.prSearch.merged) {
      const linkedPr = e.linkedPrs.find((pr) => pr.number === mergedNum);
      if (linkedPr && linkedPr.state === "open") {
        reasons.push("conflicting_signals");
        urls.push(linkedPr.url);
        break;
      }
    }
  }
  if (!reasons.includes("conflicting_signals")) {
    for (const openNum of e.prSearch.open) {
      const linkedPr = e.linkedPrs.find((pr) => pr.number === openNum);
      if (linkedPr && linkedPr.state === "merged") {
        reasons.push("conflicting_signals");
        urls.push(linkedPr.url);
        break;
      }
    }
  }

  return { reasons, urls };
}

function collectTakenReasons(e: Evidence): { reasons: string[]; urls: string[] } {
  const reasons: string[] = [];
  const urls: string[] = [];

  // assignees non-empty -> "assigned"
  if (e.issue.assignees.length > 0) {
    reasons.push("assigned");
    urls.push(e.issue.url);
  }

  // claimComments non-empty -> "claimed_in_comment"
  if (e.claimComments.length > 0) {
    reasons.push("claimed_in_comment");
    for (const comment of e.claimComments) {
      urls.push(comment.url);
    }
  }

  // any open linked PR with fixesIssue or any open prSearch hit -> "open_fixing_pr"
  const hasOpenFixingPr =
    e.linkedPrs.some((pr) => pr.state === "open" && pr.fixesIssue) ||
    e.prSearch.open.length > 0;
  if (hasOpenFixingPr) {
    reasons.push("open_fixing_pr");
    for (const pr of e.linkedPrs) {
      if (pr.state === "open" && pr.fixesIssue) {
        urls.push(pr.url);
      }
    }
  }

  // any merged linked PR / merged prSearch hit / recent commit with mentionsIssue -> "fixing_pr_merged_unlinked"
  const hasMergedFix =
    e.linkedPrs.some((pr) => pr.state === "merged" && pr.fixesIssue) ||
    e.prSearch.merged.length > 0 ||
    e.recentCommits.some((c) => c.mentionsIssue);
  if (hasMergedFix) {
    reasons.push("fixing_pr_merged_unlinked");
    for (const pr of e.linkedPrs) {
      if (pr.state === "merged" && pr.fixesIssue) {
        urls.push(pr.url);
      }
    }
    for (const commit of e.recentCommits) {
      if (commit.mentionsIssue) {
        urls.push(commit.url);
      }
    }
  }

  // each duplicate with fixState "open_pr" -> `duplicate_of_issue_${n}_with_open_pr`, other duplicates -> `duplicate_of_issue_${n}`
  for (const dup of e.duplicates) {
    if (dup.fixState === "open_pr") {
      reasons.push(`duplicate_of_issue_${dup.issueNumber}_with_open_pr`);
    } else {
      reasons.push(`duplicate_of_issue_${dup.issueNumber}`);
    }
    urls.push(dup.url);
  }

  // maintainerDecision "wontfix" or a label equal to "wontfix" (case-insensitive) -> "maintainer_decided_wontfix"
  if (
    e.maintainerDecision.decision === "wontfix" ||
    e.issue.labels.some((label) => label.toLowerCase() === "wontfix")
  ) {
    reasons.push("maintainer_decided_wontfix");
    if (e.maintainerDecision.url) {
      urls.push(e.maintainerDecision.url);
    }
  }

  // issue closed -> "issue_closed"
  if (e.issue.state === "closed") {
    reasons.push("issue_closed");
    urls.push(e.issue.url);
  }

  return { reasons, urls };
}

function buildEvidenceLinks(issueUrl: string, reasonUrls: string[]): string[] {
  const links: string[] = [issueUrl];
  const seen = new Set<string>([issueUrl]);
  for (const url of reasonUrls) {
    if (!seen.has(url)) {
      seen.add(url);
      links.push(url);
    }
  }
  return links;
}

function isValidEvidence(e: unknown): e is Evidence {
  if (e === null || typeof e !== "object") return false;
  const obj = e as Record<string, unknown>;
  if (!obj.issue || typeof obj.issue !== "object" || obj.issue === null) return false;
  const issue = obj.issue as Record<string, unknown>;
  if (typeof issue.url !== "string") return false;
  
  const arrayFields = [
    "claimComments",
    "linkedPrs",
    "duplicates",
    "recentCommits",
    "fetchErrors",
    "issue.assignees",
    "issue.labels",
  ];
  for (const field of arrayFields) {
    const parts = field.split(".");
    let current: unknown = obj;
    for (const part of parts) {
      if (current === null || typeof current !== "object") return false;
      current = (current as Record<string, unknown>)[part];
    }
    if (!Array.isArray(current)) return false;
  }
  
  if (!obj.prSearch || typeof obj.prSearch !== "object" || obj.prSearch === null) return false;
  const prSearch = obj.prSearch as Record<string, unknown>;
  if (!Array.isArray(prSearch.open) || !Array.isArray(prSearch.merged)) return false;
  
  if (!obj.maintainerDecision || typeof obj.maintainerDecision !== "object" || obj.maintainerDecision === null) return false;
  if (!obj.checks || typeof obj.checks !== "object" || obj.checks === null) return false;
  
  return true;
}

export function decideVerdict(e: Evidence): VerdictResult {
  if (!isValidEvidence(e)) {
    let issueUrl = "";
    if (e && typeof e === "object" && e !== null && "issue" in e) {
      const issue = (e as Record<string, unknown>).issue;
      if (issue && typeof issue === "object" && "url" in issue && typeof issue.url === "string") {
        issueUrl = issue.url;
      }
    }
    return {
      verdict: "ABSTAIN",
      reasons: ["incomplete_evidence"],
      evidenceLinks: issueUrl ? [issueUrl] : [],
    };
  }

  const { reasons: abstainReasons, urls: abstainUrls } = collectAbstainReasons(e);
  const { reasons: takenReasons, urls: takenUrls } = collectTakenReasons(e);

  let verdict: Verdict;
  let reasons: string[];
  let evidenceLinks: string[];

  if (abstainReasons.length > 0) {
    verdict = "ABSTAIN";
    reasons = [...abstainReasons, ...takenReasons];
    evidenceLinks = buildEvidenceLinks(e.issue.url, [...abstainUrls, ...takenUrls]);
  } else if (takenReasons.length > 0) {
    verdict = "TAKEN";
    reasons = takenReasons;
    evidenceLinks = buildEvidenceLinks(e.issue.url, takenUrls);
  } else {
    verdict = "CLAIMABLE";
    reasons = ["no_assignee", "no_claim", "no_fixing_pr", "no_duplicate"];
    evidenceLinks = buildEvidenceLinks(e.issue.url, []);
  }

  return { verdict, reasons, evidenceLinks };
}