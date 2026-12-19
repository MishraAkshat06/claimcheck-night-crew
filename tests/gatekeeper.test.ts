import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { decideVerdict } from "../src/gatekeeper/decide.js";
import type { Evidence, Verdict } from "../src/gatekeeper/types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const FIXTURE_PATH = join(__dirname, "fixtures", "eval-issues.json");

function loadFixtures(): Array<{ id: string; note: string; evidence: Evidence; expected: Verdict }> {
  const text = readFileSync(FIXTURE_PATH, "utf8");
  return JSON.parse(text);
}

describe("decideVerdict - malformed input (robustness)", () => {
  it("null -> ABSTAIN with incomplete_evidence", () => {
    const result = decideVerdict(null as unknown as Evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toEqual(["incomplete_evidence"]);
    expect(result.evidenceLinks).toEqual([]);
  });

  it("not an object -> ABSTAIN with incomplete_evidence", () => {
    const result = decideVerdict("not an object" as unknown as Evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toEqual(["incomplete_evidence"]);
    expect(result.evidenceLinks).toEqual([]);
  });

  it("missing issue.url -> ABSTAIN with incomplete_evidence", () => {
    const result = decideVerdict({ issue: { repo: "o/r", number: 1, state: "open", assignees: [], labels: [] } } as unknown as Evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toEqual(["incomplete_evidence"]);
    expect(result.evidenceLinks).toEqual([]);
  });

  it("claimComments not array -> ABSTAIN with incomplete_evidence", () => {
    const result = decideVerdict({ issue: { repo: "o/r", number: 1, url: "https://github.com/o/r/issues/1", state: "open", assignees: [], labels: [] }, claimComments: "not array" } as unknown as Evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toEqual(["incomplete_evidence"]);
    expect(result.evidenceLinks).toEqual(["https://github.com/o/r/issues/1"]);
  });

  it("linkedPrs not array -> ABSTAIN with incomplete_evidence", () => {
    const result = decideVerdict({ issue: { repo: "o/r", number: 1, url: "https://github.com/o/r/issues/1", state: "open", assignees: [], labels: [] }, linkedPrs: {} } as unknown as Evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toEqual(["incomplete_evidence"]);
    expect(result.evidenceLinks).toEqual(["https://github.com/o/r/issues/1"]);
  });

  it("duplicates not array -> ABSTAIN with incomplete_evidence", () => {
    const result = decideVerdict({ issue: { repo: "o/r", number: 1, url: "https://github.com/o/r/issues/1", state: "open", assignees: [], labels: [] }, duplicates: null } as unknown as Evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toEqual(["incomplete_evidence"]);
    expect(result.evidenceLinks).toEqual(["https://github.com/o/r/issues/1"]);
  });

  it("recentCommits not array -> ABSTAIN with incomplete_evidence", () => {
    const result = decideVerdict({ issue: { repo: "o/r", number: 1, url: "https://github.com/o/r/issues/1", state: "open", assignees: [], labels: [] }, recentCommits: 123 } as unknown as Evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toEqual(["incomplete_evidence"]);
    expect(result.evidenceLinks).toEqual(["https://github.com/o/r/issues/1"]);
  });

  it("fetchErrors not array -> ABSTAIN with incomplete_evidence", () => {
    const result = decideVerdict({ issue: { repo: "o/r", number: 1, url: "https://github.com/o/r/issues/1", state: "open", assignees: [], labels: [] }, fetchErrors: "error" } as unknown as Evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toEqual(["incomplete_evidence"]);
    expect(result.evidenceLinks).toEqual(["https://github.com/o/r/issues/1"]);
  });

  it("issue.assignees not array -> ABSTAIN with incomplete_evidence", () => {
    const result = decideVerdict({ issue: { repo: "o/r", number: 1, url: "https://github.com/o/r/issues/1", state: "open", assignees: "not array", labels: [] } } as unknown as Evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toEqual(["incomplete_evidence"]);
    expect(result.evidenceLinks).toEqual(["https://github.com/o/r/issues/1"]);
  });

  it("issue.labels not array -> ABSTAIN with incomplete_evidence", () => {
    const result = decideVerdict({ issue: { repo: "o/r", number: 1, url: "https://github.com/o/r/issues/1", state: "open", assignees: [], labels: "not array" } } as unknown as Evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toEqual(["incomplete_evidence"]);
    expect(result.evidenceLinks).toEqual(["https://github.com/o/r/issues/1"]);
  });

  it("prSearch.open not array -> ABSTAIN with incomplete_evidence", () => {
    const result = decideVerdict({ issue: { repo: "o/r", number: 1, url: "https://github.com/o/r/issues/1", state: "open", assignees: [], labels: [] }, prSearch: { open: "not array", merged: [] } } as unknown as Evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toEqual(["incomplete_evidence"]);
    expect(result.evidenceLinks).toEqual(["https://github.com/o/r/issues/1"]);
  });

  it("prSearch.merged not array -> ABSTAIN with incomplete_evidence", () => {
    const result = decideVerdict({ issue: { repo: "o/r", number: 1, url: "https://github.com/o/r/issues/1", state: "open", assignees: [], labels: [] }, prSearch: { open: [], merged: "not array" } } as unknown as Evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toEqual(["incomplete_evidence"]);
    expect(result.evidenceLinks).toEqual(["https://github.com/o/r/issues/1"]);
  });

  it("maintainerDecision missing -> ABSTAIN with incomplete_evidence", () => {
    const result = decideVerdict({ issue: { repo: "o/r", number: 1, url: "https://github.com/o/r/issues/1", state: "open", assignees: [], labels: [] } } as unknown as Evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toEqual(["incomplete_evidence"]);
    expect(result.evidenceLinks).toEqual(["https://github.com/o/r/issues/1"]);
  });

  it("checks missing -> ABSTAIN with incomplete_evidence", () => {
    const result = decideVerdict({ issue: { repo: "o/r", number: 1, url: "https://github.com/o/r/issues/1", state: "open", assignees: [], labels: [] }, maintainerDecision: { decision: "none" } } as unknown as Evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toEqual(["incomplete_evidence"]);
    expect(result.evidenceLinks).toEqual(["https://github.com/o/r/issues/1"]);
  });

  it("malformed input never returns CLAIMABLE", () => {
    const malformedInputs = [
      null,
      undefined,
      "string",
      123,
      {},
      { issue: {} },
      { issue: { url: "https://github.com/o/r/issues/1" }, claimComments: "not array" },
      { issue: { url: "https://github.com/o/r/issues/1" }, linkedPrs: {} },
      { issue: { url: "https://github.com/o/r/issues/1" }, duplicates: null },
      { issue: { url: "https://github.com/o/r/issues/1" }, recentCommits: 123 },
      { issue: { url: "https://github.com/o/r/issues/1" }, fetchErrors: "error" },
      { issue: { url: "https://github.com/o/r/issues/1" }, issue: { assignees: "not array" } },
      { issue: { url: "https://github.com/o/r/issues/1" }, issue: { labels: "not array" } },
      { issue: { url: "https://github.com/o/r/issues/1" }, prSearch: { open: "not array", merged: [] } },
      { issue: { url: "https://github.com/o/r/issues/1" }, prSearch: { open: [], merged: "not array" } },
      { issue: { url: "https://github.com/o/r/issues/1" } },
      { issue: { url: "https://github.com/o/r/issues/1" }, maintainerDecision: { decision: "none" } },
    ];
    for (const input of malformedInputs) {
      const result = decideVerdict(input as unknown as Evidence);
      expect(result.verdict).not.toBe("CLAIMABLE");
      expect(result.verdict).toBe("ABSTAIN");
    }
  });
});

describe("decideVerdict - ABSTAIN rules", () => {
  it("rateLimited -> github_rate_limited", () => {
    const evidence = createBaseEvidence({ rateLimited: true });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toContain("github_rate_limited");
  });

  it("fetchErrors non-empty -> incomplete_evidence", () => {
    const evidence = createBaseEvidence({ fetchErrors: ["some error"] });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toContain("incomplete_evidence");
  });

  it("required check not ok -> incomplete_evidence (once)", () => {
    const evidence = createBaseEvidence({
      checks: { ...baseChecks(), recent_commits: "skipped" },
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("ABSTAIN");
    // incomplete_evidence should appear only once even if multiple checks fail
    expect(result.reasons.filter((r) => r === "incomplete_evidence")).toHaveLength(1);
  });

  it("fetchErrors non-empty AND a skipped check -> incomplete_evidence exactly once", () => {
    const evidence = createBaseEvidence({
      fetchErrors: ["error1"],
      checks: { ...baseChecks(), recent_commits: "skipped" },
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons.filter((r) => r === "incomplete_evidence")).toHaveLength(1);
  });

  it("maintainerDecision unclear -> maintainer_intent_unclear", () => {
    const evidence = createBaseEvidence({
      maintainerDecision: { decision: "unclear", url: "https://example.com" },
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toContain("maintainer_intent_unclear");
  });

  it("closed issue with no merged fix and no wontfix -> conflicting_evidence", () => {
    const evidence = createBaseEvidence({ issue: { ...baseIssue(), state: "closed" } });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toContain("conflicting_evidence");
  });

  it("closed issue with merged fix -> NOT conflicting_evidence (TAKEN with fixing_pr_merged_unlinked)", () => {
    const evidence = createBaseEvidence({
      issue: { ...baseIssue(), state: "closed" },
      prSearch: { open: [], merged: [42] },
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("TAKEN");
    expect(result.reasons).toContain("fixing_pr_merged_unlinked");
    expect(result.reasons).not.toContain("conflicting_evidence");
  });

  it("closed issue with wontfix label -> NOT conflicting_evidence (TAKEN with maintainer_decided_wontfix)", () => {
    const evidence = createBaseEvidence({
      issue: { ...baseIssue(), state: "closed", labels: ["wontfix"] },
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("TAKEN");
    expect(result.reasons).toContain("maintainer_decided_wontfix");
    expect(result.reasons).not.toContain("conflicting_evidence");
  });

  it("same PR open in linkedPrs and merged in prSearch -> conflicting_signals", () => {
    const evidence = createBaseEvidence({
      linkedPrs: [{ number: 55, url: "https://github.com/o/r/pull/55", state: "open", fixesIssue: true }],
      prSearch: { open: [], merged: [55] },
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toContain("conflicting_signals");
  });

  it("same PR open in prSearch and merged in linkedPrs -> conflicting_signals", () => {
    const evidence = createBaseEvidence({
      linkedPrs: [{ number: 55, url: "https://github.com/o/r/pull/55", state: "merged", fixesIssue: true }],
      prSearch: { open: [55], merged: [] },
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toContain("conflicting_signals");
  });
});

describe("decideVerdict - TAKEN rules", () => {
  it("assignees non-empty -> assigned", () => {
    const evidence = createBaseEvidence({ issue: { ...baseIssue(), assignees: ["someone"] } });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("TAKEN");
    expect(result.reasons).toContain("assigned");
  });

  it("claimComments non-empty -> claimed_in_comment", () => {
    const evidence = createBaseEvidence({
      claimComments: [{ author: "a", url: "https://github.com/o/r/issues/1#c1", createdAt: "2026-01-01T00:00:00Z" }],
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("TAKEN");
    expect(result.reasons).toContain("claimed_in_comment");
  });

  it("open linked PR with fixesIssue -> open_fixing_pr", () => {
    const evidence = createBaseEvidence({
      linkedPrs: [{ number: 10, url: "https://github.com/o/r/pull/10", state: "open", fixesIssue: true }],
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("TAKEN");
    expect(result.reasons).toContain("open_fixing_pr");
  });

  it("open prSearch hit -> open_fixing_pr", () => {
    const evidence = createBaseEvidence({ prSearch: { open: [10], merged: [] } });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("TAKEN");
    expect(result.reasons).toContain("open_fixing_pr");
  });

  it("merged linked PR with fixesIssue -> fixing_pr_merged_unlinked", () => {
    const evidence = createBaseEvidence({
      linkedPrs: [{ number: 10, url: "https://github.com/o/r/pull/10", state: "merged", fixesIssue: true }],
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("TAKEN");
    expect(result.reasons).toContain("fixing_pr_merged_unlinked");
  });

  it("merged prSearch hit -> fixing_pr_merged_unlinked", () => {
    const evidence = createBaseEvidence({ prSearch: { open: [], merged: [10] } });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("TAKEN");
    expect(result.reasons).toContain("fixing_pr_merged_unlinked");
  });

  it("recent commit mentioning issue -> fixing_pr_merged_unlinked", () => {
    const evidence = createBaseEvidence({
      recentCommits: [{ sha: "abc", url: "https://github.com/o/r/commit/abc", mentionsIssue: true }],
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("TAKEN");
    expect(result.reasons).toContain("fixing_pr_merged_unlinked");
  });

  it("duplicate with fixState open_pr -> duplicate_of_issue_N_with_open_pr", () => {
    const evidence = createBaseEvidence({
      duplicates: [{ issueNumber: 88, url: "https://github.com/o/r/issues/88", hasFix: true, fixState: "open_pr" }],
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("TAKEN");
    expect(result.reasons).toContain("duplicate_of_issue_88_with_open_pr");
  });

  it("duplicate with fixState merged -> duplicate_of_issue_N", () => {
    const evidence = createBaseEvidence({
      duplicates: [{ issueNumber: 88, url: "https://github.com/o/r/issues/88", hasFix: true, fixState: "merged" }],
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("TAKEN");
    expect(result.reasons).toContain("duplicate_of_issue_88");
    expect(result.reasons).not.toContain("duplicate_of_issue_88_with_open_pr");
  });

  it("duplicate with fixState none -> duplicate_of_issue_N", () => {
    const evidence = createBaseEvidence({
      duplicates: [{ issueNumber: 88, url: "https://github.com/o/r/issues/88", hasFix: false, fixState: "none" }],
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("TAKEN");
    expect(result.reasons).toContain("duplicate_of_issue_88");
  });

  it("maintainerDecision wontfix -> maintainer_decided_wontfix", () => {
    const evidence = createBaseEvidence({
      maintainerDecision: { decision: "wontfix", url: "https://github.com/o/r/issues/1#c1" },
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("TAKEN");
    expect(result.reasons).toContain("maintainer_decided_wontfix");
  });

  it("wontfix label (case-insensitive) -> maintainer_decided_wontfix", () => {
    const evidence = createBaseEvidence({
      issue: { ...baseIssue(), labels: ["WONTFIX"] },
      maintainerDecision: { decision: "none" },
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("TAKEN");
    expect(result.reasons).toContain("maintainer_decided_wontfix");
  });

  it("issue closed (with fix or wontfix) -> issue_closed", () => {
    const evidence = createBaseEvidence({
      issue: { ...baseIssue(), state: "closed" },
      prSearch: { open: [], merged: [42] },
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("TAKEN");
    expect(result.reasons).toContain("issue_closed");
  });
});

describe("decideVerdict - CLAIMABLE and ABSTAIN beats TAKEN", () => {
  it("no signals -> CLAIMABLE with default reasons", () => {
    const evidence = createBaseEvidence();
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("CLAIMABLE");
    expect(result.reasons).toEqual(["no_assignee", "no_claim", "no_fixing_pr", "no_duplicate"]);
  });

  it("ABSTAIN beats TAKEN: rateLimited + assignee -> ABSTAIN with both reasons", () => {
    const evidence = createBaseEvidence({
      issue: { ...baseIssue(), assignees: ["someone"] },
      rateLimited: true,
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toContain("github_rate_limited");
    expect(result.reasons).toContain("assigned");
  });

  it("ABSTAIN beats TAKEN: fetchErrors + claim comment -> ABSTAIN with both reasons", () => {
    const evidence = createBaseEvidence({
      claimComments: [{ author: "a", url: "https://github.com/o/r/issues/1#c1", createdAt: "2026-01-01T00:00:00Z" }],
      fetchErrors: ["error"],
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toContain("incomplete_evidence");
    expect(result.reasons).toContain("claimed_in_comment");
  });
});

describe("decideVerdict - evidenceLinks", () => {
  it("evidenceLinks starts with issue url", () => {
    const evidence = createBaseEvidence({
      issue: { ...baseIssue(), url: "https://github.com/o/r/issues/42" },
    });
    const result = decideVerdict(evidence);
    expect(result.evidenceLinks[0]).toBe("https://github.com/o/r/issues/42");
  });

  it("evidenceLinks has no duplicates", () => {
    const evidence = createBaseEvidence({
      claimComments: [
        { author: "a", url: "https://github.com/o/r/issues/1#c1", createdAt: "2026-01-01T00:00:00Z" },
        { author: "b", url: "https://github.com/o/r/issues/1#c1", createdAt: "2026-01-01T00:00:00Z" },
      ],
    });
    const result = decideVerdict(evidence);
    const unique = new Set(result.evidenceLinks);
    expect(unique.size).toBe(result.evidenceLinks.length);
  });

  it("evidenceLinks maintains insertion order (issue url first, then reason urls)", () => {
    const issueUrl = "https://github.com/o/r/issues/1";
    const commentUrl = "https://github.com/o/r/issues/1#c1";
    const evidence = createBaseEvidence({
      issue: { ...baseIssue(), url: issueUrl },
      claimComments: [{ author: "a", url: commentUrl, createdAt: "2026-01-01T00:00:00Z" }],
    });
    const result = decideVerdict(evidence);
    expect(result.evidenceLinks[0]).toBe(issueUrl);
    expect(result.evidenceLinks[1]).toBe(commentUrl);
  });

  it("maintainer_intent_unclear includes maintainerDecision.url in evidenceLinks", () => {
    const issueUrl = "https://github.com/o/r/issues/1";
    const maintainerUrl = "https://github.com/o/r/issues/1#maintainer-comment";
    const evidence = createBaseEvidence({
      issue: { ...baseIssue(), url: issueUrl },
      maintainerDecision: { decision: "unclear", url: maintainerUrl },
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toContain("maintainer_intent_unclear");
    expect(result.evidenceLinks[0]).toBe(issueUrl);
    expect(result.evidenceLinks).toContain(maintainerUrl);
  });

  it("conflicting_signals includes the linked PR url in evidenceLinks", () => {
    const issueUrl = "https://github.com/o/r/issues/1";
    const prUrl = "https://github.com/o/r/pull/55";
    const evidence = createBaseEvidence({
      issue: { ...baseIssue(), url: issueUrl },
      linkedPrs: [{ number: 55, url: prUrl, state: "open", fixesIssue: true }],
      prSearch: { open: [], merged: [55] },
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toContain("conflicting_signals");
    expect(result.evidenceLinks[0]).toBe(issueUrl);
    expect(result.evidenceLinks).toContain(prUrl);
  });

  it("conflicting_signals includes linked PR url when prSearch open conflicts with linkedPrs merged", () => {
    const issueUrl = "https://github.com/o/r/issues/1";
    const prUrl = "https://github.com/o/r/pull/55";
    const evidence = createBaseEvidence({
      issue: { ...baseIssue(), url: issueUrl },
      linkedPrs: [{ number: 55, url: prUrl, state: "merged", fixesIssue: true }],
      prSearch: { open: [55], merged: [] },
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.reasons).toContain("conflicting_signals");
    expect(result.evidenceLinks[0]).toBe(issueUrl);
    expect(result.evidenceLinks).toContain(prUrl);
  });

  it("evidenceLinks for ABSTAIN includes abstain urls and taken urls, deduped, issue url first", () => {
    const issueUrl = "https://github.com/o/r/issues/1";
    const maintainerUrl = "https://github.com/o/r/issues/1#maintainer";
    const commentUrl = "https://github.com/o/r/issues/1#comment";
    const evidence = createBaseEvidence({
      issue: { ...baseIssue(), url: issueUrl },
      maintainerDecision: { decision: "unclear", url: maintainerUrl },
      claimComments: [{ author: "a", url: commentUrl, createdAt: "2026-01-01T00:00:00Z" }],
      fetchErrors: ["error"],
    });
    const result = decideVerdict(evidence);
    expect(result.verdict).toBe("ABSTAIN");
    expect(result.evidenceLinks[0]).toBe(issueUrl);
    expect(result.evidenceLinks).toContain(maintainerUrl);
    expect(result.evidenceLinks).toContain(commentUrl);
    // No duplicates
    const unique = new Set(result.evidenceLinks);
    expect(unique.size).toBe(result.evidenceLinks.length);
  });
});

describe("decideVerdict - determinism", () => {
  it("same input produces identical output (deep equal)", () => {
    const evidence = createBaseEvidence({
      issue: { ...baseIssue(), assignees: ["a"] },
      claimComments: [{ author: "b", url: "https://github.com/o/r/issues/1#c1", createdAt: "2026-01-01T00:00:00Z" }],
      linkedPrs: [{ number: 10, url: "https://github.com/o/r/pull/10", state: "open", fixesIssue: true }],
      prSearch: { open: [20], merged: [30] },
      duplicates: [{ issueNumber: 88, url: "https://github.com/o/r/issues/88", hasFix: true, fixState: "open_pr" }],
      recentCommits: [{ sha: "abc", url: "https://github.com/o/r/commit/abc", mentionsIssue: true }],
      maintainerDecision: { decision: "wontfix", url: "https://github.com/o/r/issues/1#c2" },
      rateLimited: true,
      fetchErrors: ["error1", "error2"],
    });
    const r1 = decideVerdict(evidence);
    const r2 = decideVerdict(evidence);
    expect(r1).toEqual(r2);
  });
});

describe("decideVerdict - eval fixture", () => {
  const fixtures = loadFixtures();

  for (const { id, note, evidence, expected } of fixtures) {
    it(`${id}: ${note}`, () => {
      const result = decideVerdict(evidence);
      expect(result.verdict).toBe(expected);
    });
  }

  it("false CLAIMABLE count is 0 (no predicted CLAIMABLE when expected is not CLAIMABLE)", () => {
    let falseClaimable = 0;
    for (const { id, evidence, expected } of fixtures) {
      const result = decideVerdict(evidence);
      if (result.verdict === "CLAIMABLE" && expected !== "CLAIMABLE") {
        falseClaimable += 1;
        console.error(`FALSE CLAIMABLE: ${id} - expected ${expected}, got CLAIMABLE`);
      }
    }
    expect(falseClaimable).toBe(0);
  });
});

// Helper functions
function baseIssue(): Evidence["issue"] {
  return {
    repo: "owner/repo",
    number: 1,
    url: "https://github.com/owner/repo/issues/1",
    state: "open",
    assignees: [],
    labels: [],
  };
}

function baseChecks(): Evidence["checks"] {
  return {
    issue_state: "ok",
    comments: "ok",
    linked_prs: "ok",
    pr_search: "ok",
    duplicates: "ok",
    recent_commits: "ok",
    maintainer_decision: "ok",
  };
}

function createBaseEvidence(overrides: Partial<Evidence> = {}): Evidence {
  return {
    issue: baseIssue(),
    claimComments: [],
    linkedPrs: [],
    prSearch: { open: [], merged: [] },
    duplicates: [],
    recentCommits: [],
    maintainerDecision: { decision: "none" },
    checks: baseChecks(),
    rateLimited: false,
    fetchErrors: [],
    ...overrides,
  };
}