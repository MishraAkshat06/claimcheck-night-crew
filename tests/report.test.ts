import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderMorningReport } from "../src/report/build.js";
import { parseRunLog } from "../src/report/parse.js";

const FIXTURE = "runs/sample-run.jsonl";

function renderFixture(): string {
  const parsed = parseRunLog(readFileSync(FIXTURE, "utf8"));
  return renderMorningReport(parsed, { logPath: FIXTURE });
}

describe("parseRunLog", () => {
  it("skips blank lines and counts malformed lines", () => {
    const text = [
      '{"ts": "2026-12-21T23:30:00+05:30", "run_id": "r1", "seq": 1, "event": "run_start"}',
      "",
      "   ",
      "not json at all",
      '{"ts": "2026-12-21T23:31:00+05:30", "seq": 2, "event": "verdict"}',
      '{"ts": "2026-12-21T23:32:00+05:30", "run_id": "r1", "seq": 3, "event": "verdict", "issue": "o/r#1", "verdict": "CLAIMABLE"}',
    ].join("\n");
    const parsed = parseRunLog(text);
    expect(parsed.malformedLines).toBe(2); // bad JSON + missing run_id
    expect(parsed.events).toHaveLength(2);
  });

  it("sorts events by seq", () => {
    const text = [
      '{"ts": "2026-12-21T23:31:00+05:30", "run_id": "r1", "seq": 2, "event": "issue_start", "issue": "o/r#1"}',
      '{"ts": "2026-12-21T23:30:00+05:30", "run_id": "r1", "seq": 1, "event": "run_start"}',
    ].join("\n");
    const parsed = parseRunLog(text);
    expect(parsed.events.map((e) => e.seq)).toEqual([1, 2]);
    expect(parsed.events[0].event).toBe("run_start");
  });
});

describe("renderMorningReport on the fixture", () => {
  it("counts totals as 3 CLAIMABLE / 4 TAKEN / 3 ABSTAIN", () => {
    const report = renderFixture();
    expect(report).toContain("3 CLAIMABLE / 4 TAKEN / 3 ABSTAIN");
    // fixture run_end agrees, so no mismatch warning
    expect(report).not.toContain("disagree");
  });

  it("shows the SAMPLE banner", () => {
    expect(renderFixture()).toContain("SAMPLE DATA — not a real run.");
  });

  it("renders times in IST", () => {
    expect(renderFixture()).toContain("21 Dec 2026, 23:30 IST");
  });

  it("shows duration 375 minutes = 6h 15m and qualifies as 6h+", () => {
    const report = renderFixture();
    expect(report).toContain("6h 15m (375 minutes)");
    expect(report).toContain("6h+ unattended:** yes");
  });

  it("shows the crash cp-104 and the resume with 4 skipped issues", () => {
    const report = renderFixture();
    expect(report).toContain("cp-104");
    expect(report).toMatch(/Resume at .* from checkpoint cp-104 — skipped 4 already-finished issues/);
  });

  it("shows the GitHub rate-limit row", () => {
    const report = renderFixture();
    expect(report).toContain("Rate limit on github");
  });

  it("lists ABSTAIN reasons in plain words", () => {
    const report = renderFixture();
    const section = report.split("## Needs a human (ABSTAIN)")[1].split("## Code changes overnight")[0];
    expect(section).toContain("Maintainer intent is unclear"); // maintainer_intent_unclear
    expect(section).toContain("GitHub's API rate limit was hit"); // github_rate_limited
    expect(section).toContain("Evidence signals conflict"); // conflicting_signals
  });

  it("links issue cells to absolute GitHub URLs", () => {
    const report = renderFixture();
    expect(report).toContain("](" + "https://github.com/example-org/sample-repo/issues/101)");
    expect(report).not.toContain("](" + "example-org/");
  });

  it("has no raw snake_case reason codes in the TAKEN/ABSTAIN tables", () => {
    const report = renderFixture();
    const taken = report.split("## Already taken (TAKEN)")[1].split("## Needs a human (ABSTAIN)")[0];
    const abstain = report.split("## Needs a human (ABSTAIN)")[1].split("## Code changes overnight")[0];
    const rawCode = /\b[a-z][a-z0-9]*(?:_[a-z0-9]+)+\b/;
    expect(taken).not.toMatch(rawCode);
    expect(abstain).not.toMatch(rawCode);
    // pattern codes render in plain words
    expect(taken).toContain("A maintainer decided not to fix this"); // maintainer_decided_wontfix
    expect(taken).toContain("Duplicate of #88, which already has an open fixing PR"); // duplicate_of_issue_88_with_open_pr
  });

  it("contains the CLAIMABLE 'not safe to merge' line", () => {
    expect(renderFixture()).toContain(
      "CLAIMABLE means safe to *start* work — not safe to merge. Tests and the SonarQube gate still decide merges.",
    );
  });

  it("shows the Sonar gate 3 -> 0", () => {
    expect(renderFixture()).toContain("issues before 3 → after 0");
  });
});

describe("renderMorningReport on inline logs", () => {
  const minimalRun = (runId: string, extra: string[] = []): string =>
    [
      JSON.stringify({
        ts: "2026-12-21T23:30:00+05:30",
        run_id: runId,
        seq: 1,
        event: "run_start",
        repos: ["o/r"],
        model_primary: "nim:qwen",
        model_fallbacks: [],
      }),
      ...extra,
      JSON.stringify({
        ts: "2026-12-22T05:30:00+05:30",
        run_id: runId,
        seq: 100,
        event: "run_end",
        totals: { claimable: 0, taken: 0, abstain: 0 },
        github_calls: 1,
        tokens: {},
        duration_minutes: 360,
      }),
    ].join("\n");

  it("does NOT show the SAMPLE banner for a non-sample run", () => {
    const parsed = parseRunLog(minimalRun("real-2026-12-21"));
    expect(renderMorningReport(parsed)).not.toContain("SAMPLE DATA");
  });

  it("shows the SAMPLE banner when any event note mentions sample", () => {
    const text = minimalRun("night-42", [
      JSON.stringify({
        ts: "2026-12-21T23:31:00+05:30",
        run_id: "night-42",
        seq: 2,
        event: "evidence",
        issue: "o/r#1",
        check: "state",
        result: "clear",
        note: "this is sample data used for testing",
      }),
    ]);
    expect(renderMorningReport(parseRunLog(text))).toContain("SAMPLE DATA — not a real run.");
  });

  it("counts a malformed line and reports it under What went wrong", () => {
    const text = `${minimalRun("r-malformed", ["this line is {not json"])}`;
    const parsed = parseRunLog(text);
    expect(parsed.malformedLines).toBe(1);
    const report = renderMorningReport(parsed);
    expect(report).toContain("- Malformed log lines: 1");
  });

  it("warns when run_end totals disagree with verdict events", () => {
    const text = minimalRun("r-mismatch", [
      JSON.stringify({
        ts: "2026-12-21T23:40:00+05:30",
        run_id: "r-mismatch",
        seq: 2,
        event: "issue_start",
        issue: "o/r#7",
        title: "Broken thing",
      }),
      JSON.stringify({
        ts: "2026-12-21T23:41:00+05:30",
        run_id: "r-mismatch",
        seq: 3,
        event: "verdict",
        issue: "o/r#7",
        verdict: "CLAIMABLE",
        reason_codes: ["no_assignee"],
        evidence_urls: [],
      }),
    ]);
    const report = renderMorningReport(parseRunLog(text));
    expect(report).toContain("run_end totals disagree with verdict events");
  });

  it("uses the last verdict per issue", () => {
    const text = minimalRun("r-last", [
      JSON.stringify({
        ts: "2026-12-21T23:40:00+05:30",
        run_id: "r-last",
        seq: 2,
        event: "verdict",
        issue: "o/r#9",
        verdict: "CLAIMABLE",
        reason_codes: ["no_assignee"],
        evidence_urls: [],
      }),
      JSON.stringify({
        ts: "2026-12-21T23:45:00+05:30",
        run_id: "r-last",
        seq: 3,
        event: "verdict",
        issue: "o/r#9",
        verdict: "TAKEN",
        reason_codes: ["assigned"],
        evidence_urls: [],
      }),
    ]);
    const report = renderMorningReport(parseRunLog(text));
    // last verdict per issue wins: TAKEN replaces the earlier CLAIMABLE
    expect(report).toContain("0 CLAIMABLE / 1 TAKEN / 0 ABSTAIN");
  });

  it("escapes pipes in table cells", () => {
    const text = minimalRun("r-pipe", [
      JSON.stringify({
        ts: "2026-12-21T23:40:00+05:30",
        run_id: "r-pipe",
        seq: 2,
        event: "verdict",
        issue: "o/r|1",
        verdict: "ABSTAIN",
        reason_codes: ["conflicting_evidence|weird"],
        evidence_urls: [],
      }),
    ]);
    const report = renderMorningReport(parseRunLog(text));
    expect(report).toContain("o/r\\|1");
  });

  it("says 'Nothing went wrong.' when the log is clean", () => {
    const report = renderMorningReport(parseRunLog(minimalRun("r-clean")));
    expect(report).toContain("Nothing went wrong.");
    expect(report).toContain("- Malformed log lines: 0");
  });

  it("states the malformed line count even when there are problems but 0 malformed lines", () => {
    // fixture has a crash, a resume and a rate limit but 0 malformed lines
    const report = renderFixture();
    expect(report).toContain("- Malformed log lines: 0");
    expect(report).not.toContain("Nothing went wrong.");
  });

  it("shows unknown reason codes as-is", () => {
    const text = minimalRun("r-unknown", [
      JSON.stringify({
        ts: "2026-12-21T23:40:00+05:30",
        run_id: "r-unknown",
        seq: 2,
        event: "verdict",
        issue: "o/r#3",
        verdict: "ABSTAIN",
        reason_codes: ["some_unknown_code"],
        evidence_urls: [],
      }),
    ]);
    const report = renderMorningReport(parseRunLog(text));
    expect(report).toContain("some_unknown_code");
  });

  it("renders duplicate_of_issue patterns in plain words", () => {
    const text = minimalRun("r-dup", [
      JSON.stringify({
        ts: "2026-12-21T23:40:00+05:30",
        run_id: "r-dup",
        seq: 2,
        event: "verdict",
        issue: "o/r#4",
        verdict: "TAKEN",
        reason_codes: ["duplicate_of_issue_42", "duplicate_of_issue_7_with_open_pr"],
        evidence_urls: [],
      }),
    ]);
    const report = renderMorningReport(parseRunLog(text));
    expect(report).toContain("Duplicate of #42");
    expect(report).toContain("Duplicate of #7, which already has an open fixing PR");
  });
});
