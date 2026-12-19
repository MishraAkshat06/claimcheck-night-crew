#!/usr/bin/env node
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { buildMorningReport } from "./build.js";
import { parseRunLog } from "./parse.js";

/**
 * CLI: node dist/report/cli.js <log.jsonl> [outDir]
 *
 * Writes <outDir or reports>/morning-report-<run_id>.md and prints the path.
 * Exits 1 with a clear message if the file is missing or contains no run_start.
 */
function main(argv: string[]): number {
  const [logPath, outDir] = argv;

  if (!logPath) {
    console.error("Usage: node dist/report/cli.js <log.jsonl> [outDir]");
    return 1;
  }

  let text: string;
  try {
    text = readFileSync(logPath, "utf8");
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT") {
      console.error(`Run log not found: ${logPath}`);
    } else if (code === "EISDIR") {
      console.error(`Run log path is a directory, not a file: ${logPath}`);
    } else {
      console.error(`Could not read run log ${logPath}: ${String(error)}`);
    }
    return 1;
  }

  const parsed = parseRunLog(text);
  const runStart = parsed.events.find((event) => event.event === "run_start");
  if (!runStart) {
    console.error(`Run log contains no run_start event: ${logPath}`);
    return 1;
  }

  let report: string;
  try {
    report = buildMorningReport(logPath);
  } catch (error) {
    console.error(`Could not render report for ${logPath}: ${String(error)}`);
    return 1;
  }

  const outRoot = resolve(outDir ?? "reports");
  try {
    mkdirSync(outRoot, { recursive: true });
  } catch (error) {
    console.error(`Could not create output directory ${outRoot}: ${String(error)}`);
    return 1;
  }
  const outPath = join(outRoot, `morning-report-${runStart.run_id}.md`);
  try {
    writeFileSync(outPath, report, "utf8");
  } catch (error) {
    console.error(`Could not write report ${outPath}: ${String(error)}`);
    return 1;
  }

  console.log(outPath);
  return 0;
}

process.exitCode = main(process.argv.slice(2));
