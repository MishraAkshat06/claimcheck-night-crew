import { readFileSync } from "node:fs";
import type {
  ParsedRunLog,
  RunEvent,
  VerdictEvent,
  CrashEvent,
  ResumeEvent,
  RateLimitEvent,
  TirionHandoffEvent,
  SonarGateEvent,
  RunStartEvent,
  RunEndEvent,
} from "./types.js";
import { parseRunLog } from "./parse.js";

/**
 * Pure morning-report renderer. No network, no file access.
 *
 * `renderMorningReport(parsed)` takes an already-parsed log; `buildMorningReport(jsonlPath)`
 * is the thin file-reading wrapper around it.
 */

export interface RenderOptions {
  /** Path of the log the report was built from (shown in the footer). */
  logPath?: string;
}

/** One reason-code -> plain-words lookup table. Unknown codes are shown as-is. */
const REASON_PLAIN: Record<string, string> = {
  no_assignee: "Nobody is assigned to the issue",
  no_claim: "Nobody has claimed the issue",
  no_fixing_pr: "There is no fixing pull request",
  no_duplicate: "No duplicate issue found",
  fixing_pr_merged_unlinked: "A fixing PR was merged but not linked to the issue",
  claimed_in_comment: "Someone claimed the issue in a comment",
  assigned: "The issue is assigned to someone",
  open_fixing_pr: "There is an open fixing pull request",
  duplicate: "The issue is a duplicate of another issue",
  maintainer_wontfix: "The maintainer decided not to fix (wontfix)",
  maintainer_decided_wontfix: "A maintainer decided not to fix this",
  maintainer_intent_unclear: "Maintainer intent is unclear",
  conflicting_signals: "Evidence signals conflict",
  github_rate_limited: "GitHub's API rate limit was hit",
  conflicting_evidence: "The evidence contradicts itself",
  incomplete_evidence: "The evidence is incomplete",
  issue_closed: "The issue is already closed",
};

function plainReason(code: string): string {
  const exact = REASON_PLAIN[code];
  if (exact !== undefined) return exact;
  const withOpenPr = /^duplicate_of_issue_(\d+)_with_open_pr$/.exec(code);
  if (withOpenPr) {
    return `Duplicate of #${withOpenPr[1]}, which already has an open fixing PR`;
  }
  const plainDuplicate = /^duplicate_of_issue_(\d+)$/.exec(code);
  if (plainDuplicate) {
    return `Duplicate of #${plainDuplicate[1]}`;
  }
  return code;
}

function plainReasons(codes: string[]): string {
  if (codes.length === 0) return "(no reason codes given)";
  return codes.map(plainReason).join("; ");
}

/** Escape `|` so table cells stay intact. */
function escapeCell(text: string): string {
  return text.replace(/\|/g, "\\|");
}

/**
 * Format a timestamp as IST, e.g. "21 Dec 2026, 23:30 IST".
 * Uses Intl with the Asia/Kolkata timezone; no network needed.
 */
function formatIST(ts: string | undefined): string {
  if (!ts) return "unknown";
  const date = new Date(ts);
  if (Number.isNaN(date.getTime())) return "unknown";
  const formatted = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
  // en-GB gives e.g. "21 Dec 2026, 23:30"
  return `${formatted} IST`;
}

function durationText(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const parts: string[] = [];
  if (hours > 0) parts.push(`${hours}h`);
  if (mins > 0 || hours === 0) parts.push(`${mins}m`);
  return parts.join(" ");
}

/** Last verdict per issue wins; events arrive sorted by seq. */
function lastVerdicts(events: RunEvent[]): VerdictEvent[] {
  const byIssue = new Map<string, VerdictEvent>();
  for (const event of events) {
    if (event.event !== "verdict") continue;
    if (typeof event.issue !== "string" || event.issue === "") continue;
    byIssue.set(event.issue, event);
  }
  return [...byIssue.values()].sort((a, b) => (a.issue ?? "").localeCompare(b.issue ?? ""));
}

function titlesByIssue(events: RunEvent[]): Map<string, string> {
  const titles = new Map<string, string>();
  for (const event of events) {
    if (event.event === "issue_start" && typeof event.issue === "string") {
      titles.set(event.issue, event.title ?? "");
    }
  }
  return titles;
}

function evidenceLinks(urls: string[] | undefined): string {
  if (!urls || urls.length === 0) return "—";
  return urls.map((url) => `[link](${url})`).join(", ");
}

function issueCell(issue: string): string {
  const ownerRepo = issue.split("#")[0];
  const number = issue.split("#")[1];
  return `[${escapeCell(issue)}](https://github.com/${ownerRepo}/issues/${number ?? ""})`;
}

function isSampleRun(events: RunEvent[], runId: string): boolean {
  if (runId.toLowerCase().startsWith("sample")) return true;
  return events.some((event) => {
    const note = (event as { note?: unknown }).note;
    return typeof note === "string" && /sample/i.test(note);
  });
}

function table(headers: string[], rows: string[][]): string {
  const lines = [`| ${headers.join(" | ")} |`, `|${headers.map(() => "---").join("|")}|`];
  for (const row of rows) {
    lines.push(`| ${row.map(escapeCell).join(" | ")} |`);
  }
  return lines.join("\n");
}

export function renderMorningReport(
  parsed: ParsedRunLog,
  opts: RenderOptions = {},
): string {
  const { events, malformedLines } = parsed;

  const runStart = events.find((e): e is RunStartEvent => e.event === "run_start");
  const runEnd = events.find((e): e is RunEndEvent => e.event === "run_end");
  const runId =
    runStart?.run_id ??
    (typeof events[0]?.run_id === "string" ? events[0].run_id : "unknown-run");

  const verdicts = lastVerdicts(events);
  const titles = titlesByIssue(events);

  const counts = { CLAIMABLE: 0, TAKEN: 0, ABSTAIN: 0 };
  for (const verdict of verdicts) {
    if (verdict.verdict === "CLAIMABLE" || verdict.verdict === "TAKEN" || verdict.verdict === "ABSTAIN") {
      counts[verdict.verdict] += 1;
    }
  }

  const runEndTotals = runEnd?.totals;
  const totalsMismatch =
    !!runEndTotals &&
    (runEndTotals.claimable !== counts.CLAIMABLE ||
      runEndTotals.taken !== counts.TAKEN ||
      runEndTotals.abstain !== counts.ABSTAIN);

  const crashes = events.filter((e): e is CrashEvent => e.event === "crash");
  const resumes = events.filter((e): e is ResumeEvent => e.event === "resume");
  const rateLimits = events.filter((e): e is RateLimitEvent => e.event === "rate_limit");
  const handoffs = events.filter(
    (e): e is TirionHandoffEvent => e.event === "tirion_handoff",
  );
  const sonarGates = events.filter(
    (e): e is SonarGateEvent => e.event === "sonar_gate",
  );

  // --- timing ---
  const firstTs = events[0]?.ts;
  const lastTs = events[events.length - 1]?.ts;
  const startTs = runStart?.ts ?? firstTs;
  const endTs = runEnd?.ts ?? lastTs;
  const durationMinutes =
    typeof runEnd?.duration_minutes === "number"
      ? runEnd.duration_minutes
      : firstTs && lastTs
        ? Math.round((new Date(lastTs).getTime() - new Date(firstTs).getTime()) / 60000)
        : null;
  const qualifies = durationMinutes !== null && durationMinutes >= 360;

  const out: string[] = [];

  // 1. Title + optional SAMPLE banner
  out.push("# ClaimCheck Night Crew — Morning Report");
  if (isSampleRun(events, runId)) {
    out.push("");
    out.push("> **SAMPLE DATA — not a real run.** This report was generated from a sample run log.");
    out.push("> Do not use it for any real decision.");
  }
  out.push("");

  // 2. Header
  out.push("## Run summary");
  out.push("");
  out.push(`- **Run id:** ${runId}`);
  out.push(`- **Start:** ${formatIST(startTs)}`);
  out.push(`- **End:** ${formatIST(endTs)}`);
  out.push(
    `- **Duration:** ${
      durationMinutes !== null
        ? `${durationText(durationMinutes)} (${durationMinutes} minutes)`
        : "unknown"
    }`,
  );
  out.push(
    `- **6h+ unattended:** ${qualifies ? "yes" : "no"}`,
  );
  out.push(`- **Repos:** ${runStart?.repos?.join(", ") ?? "unknown"}`);
  const models: string[] = [];
  if (runStart?.model_primary) models.push(`primary: ${runStart.model_primary}`);
  if (runStart?.model_fallbacks?.length) {
    models.push(`fallbacks: ${runStart.model_fallbacks.join(", ")}`);
  }
  out.push(`- **Models:** ${models.length > 0 ? models.join("; ") : "unknown"}`);
  out.push(
    `- **Totals (counted from verdict events):** ${counts.CLAIMABLE} CLAIMABLE / ${counts.TAKEN} TAKEN / ${counts.ABSTAIN} ABSTAIN`,
  );
  if (totalsMismatch && runEndTotals) {
    out.push(
      `- ⚠️ run_end totals disagree with verdict events (run_end says ${runEndTotals.claimable ?? "?"} CLAIMABLE / ${runEndTotals.taken ?? "?"} TAKEN / ${runEndTotals.abstain ?? "?"} ABSTAIN)`,
    );
  }
  out.push(`- **GitHub calls:** ${runEnd?.github_calls ?? "unknown"}`);
  const tokenLines = Object.entries(runEnd?.tokens ?? {});
  if (tokenLines.length > 0) {
    out.push(`- **Tokens:** ${tokenLines.map(([provider, n]) => `${provider}: ${n}`).join(", ")}`);
  } else {
    out.push("- **Tokens:** unknown");
  }
  out.push(`- **Crashes:** ${crashes.length}`);
  out.push(`- **Resumes:** ${resumes.length}`);
  out.push("");

  // 3. CLAIMABLE table
  out.push("## Safe to start (CLAIMABLE)");
  out.push("");
  out.push(
    "CLAIMABLE means safe to *start* work — not safe to merge. Tests and the SonarQube gate still decide merges.",
  );
  out.push("");
  const claimable = verdicts.filter((v) => v.verdict === "CLAIMABLE");
  if (claimable.length === 0) {
    out.push("None this run.");
  } else {
    out.push(
      table(
        ["Issue", "Title", "Reasons", "Evidence"],
        claimable.map((v) => [
          issueCell(v.issue ?? "?"),
          titles.get(v.issue ?? "") ?? "",
          plainReasons(v.reason_codes ?? []),
          evidenceLinks(v.evidence_urls),
        ]),
      ),
    );
  }
  out.push("");

  // 4. TAKEN table
  out.push("## Already taken (TAKEN)");
  out.push("");
  const taken = verdicts.filter((v) => v.verdict === "TAKEN");
  if (taken.length === 0) {
    out.push("None this run.");
  } else {
    out.push(
      table(
        ["Issue", "Title", "Why", "Evidence"],
        taken.map((v) => [
          issueCell(v.issue ?? "?"),
          titles.get(v.issue ?? "") ?? "",
          plainReasons(v.reason_codes ?? []),
          evidenceLinks(v.evidence_urls),
        ]),
      ),
    );
  }
  out.push("");

  // 5. ABSTAIN table
  out.push("## Needs a human (ABSTAIN)");
  out.push("");
  const abstain = verdicts.filter((v) => v.verdict === "ABSTAIN");
  if (abstain.length === 0) {
    out.push("None this run.");
  } else {
    out.push(
      table(
        ["Issue", "Title", "Why we abstained", "Evidence"],
        abstain.map((v) => [
          issueCell(v.issue ?? "?"),
          titles.get(v.issue ?? "") ?? "",
          plainReasons(v.reason_codes ?? []),
          evidenceLinks(v.evidence_urls),
        ]),
      ),
    );
  }
  out.push("");

  // 6. Code changes overnight
  out.push("## Code changes overnight");
  out.push("");
  if (handoffs.length === 0 && sonarGates.length === 0) {
    out.push("No code changes overnight.");
  } else {
    for (const handoff of handoffs) {
      out.push(
        `- Tirion handoff for ${handoff.issue ?? "?"}: branch \`${handoff.branch ?? "?"}\`, status: ${handoff.status ?? "?"}`,
      );
    }
    for (const gate of sonarGates) {
      out.push(
        `- SonarQube gate on \`${gate.branch ?? "?"}\`: ${gate.status === "PASS" ? "PASS" : "FAIL"} — issues before ${gate.issues_before ?? "?"} → after ${gate.issues_after ?? "?"}${gate.url ? ` ([gate](${gate.url}))` : ""}`,
      );
    }
  }
  out.push("");

  // 7. What went wrong
  out.push("## What went wrong");
  out.push("");
  const problems: string[] = [];
  const malformedLineCount = `- Malformed log lines: ${malformedLines}`;
  for (const crash of crashes) {
    problems.push(
      `- Crash at ${formatIST(crash.ts)}: ${crash.reason ?? "unknown reason"} (last checkpoint: ${crash.last_checkpoint_id ?? "none"})`,
    );
  }
  for (const resume of resumes) {
    problems.push(
      `- Resume at ${formatIST(resume.ts)} from checkpoint ${resume.from_checkpoint_id ?? "unknown"} — skipped ${resume.skipped_issues ?? 0} already-finished issue${(resume.skipped_issues ?? 0) === 1 ? "" : "s"}`,
    );
  }
  for (const limit of rateLimits) {
    problems.push(
      `- Rate limit on ${limit.api ?? "unknown api"} at ${formatIST(limit.ts)} (reset: ${formatIST(limit.reset_at)}) — effect: ${limit.effect ?? "unknown"}`,
    );
  }
  problems.push(malformedLineCount);
  if (problems.length === 1 && malformedLines === 0) {
    // no crashes, resumes or rate limits, and 0 malformed lines
    out.push("Nothing went wrong.");
  }
  out.push(...problems);
  out.push("");

  // 8. Footer
  out.push("## How to check this");
  out.push("");
  out.push(`- **Full log:** ${opts.logPath ?? "(path not provided)"}`);
  out.push(
    "- **Pull-the-plug drill:** kill the run process, restart it with the same run id, and confirm it resumes from the last checkpoint without redoing finished issues.",
  );
  out.push("");

  return out.join("\n");
}

/** Read the log file and render the report. No network calls. */
export function buildMorningReport(jsonlPath: string): string {
  const text = readFileSync(jsonlPath, "utf8");
  const parsed = parseRunLog(text);
  return renderMorningReport(parsed, { logPath: jsonlPath });
}
