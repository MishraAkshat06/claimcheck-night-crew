import type { ParsedRunLog, RunEvent } from "./types.js";

/**
 * Parse a run log (JSONL, see docs/run-log-schema.md).
 *
 * - Blank lines are skipped and are not malformed.
 * - A line that is not valid JSON, or that lacks a non-empty `event` or
 *   `run_id` string, counts as malformed.
 * - Valid events are sorted by `seq` (stable; events without a usable seq
 *   keep their relative order at the end).
 */
export function parseRunLog(text: string): ParsedRunLog {
  const events: RunEvent[] = [];
  let malformedLines = 0;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (line === "") continue; // blank lines are skipped, not malformed

    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch {
      malformedLines += 1;
      continue;
    }

    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      malformedLines += 1;
      continue;
    }

    const record = parsed as Record<string, unknown>;
    if (
      typeof record.event !== "string" ||
      record.event === "" ||
      typeof record.run_id !== "string" ||
      record.run_id === ""
    ) {
      malformedLines += 1;
      continue;
    }

    events.push(parsed as unknown as RunEvent);
  }

  events.sort((a, b) => seqOf(a) - seqOf(b));

  return { events, malformedLines };
}

function seqOf(event: RunEvent): number {
  const n = Number(event.seq);
  return Number.isFinite(n) ? n : Number.MAX_SAFE_INTEGER;
}
