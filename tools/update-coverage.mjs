#!/usr/bin/env node
// Record a completed sweep in sources/filings/refresh-coverage.json: move `asOf` to the sweep's end date
// and each docket's totalRows/rowsRead to the count its sheet reported. The sweep uses those counts as
// floors (a sheet that later reports fewer rows fails), so a refresh that skips this step leaves the
// floors and the next sweep's start date behind. Classification counts are curator work and stay as
// they are.
//
//   node tools/update-coverage.mjs SHEETS_DIR [--note "Nov 30 sweep of ..."] [--write]
//
// Refuses when any sheet is incomplete, when sheets disagree on the end date, when a count would go
// down, or when a swept docket has no coverage entry (REFRESH.md: a new docket needs three ledger entries).
import { readFileSync, readdirSync, writeFileSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FILE = join(ROOT, "sources", "filings", "refresh-coverage.json");

export function applySweep(coverage, sheets, note = null) {
  if (!sheets.length) throw Error("no sheets; nothing was checked");
  const bad = sheets.filter((s) => s.status !== "checked");
  if (bad.length) throw Error("incomplete sheets: " + bad.map((s) => s.docket).join(", "));
  const through = [...new Set(sheets.map((s) => s.through))];
  if (through.length !== 1) throw Error("sheets end on different dates: " + through.join(", "));
  const byDocket = new Map(coverage.dockets.map((d) => [d.docket, d]));
  const unknown = sheets.filter((s) => !byDocket.has(s.docket)).map((s) => s.docket);
  if (unknown.length) throw Error("no coverage entry for " + unknown.join(", ") + " (add the three ledger entries first)");
  const changes = [];
  for (const s of sheets) {
    const d = byDocket.get(s.docket);
    if (s.total < d.totalRows) throw Error(`${s.docket}: sheet reports ${s.total} rows, below the recorded ${d.totalRows}`);
    if (s.total !== d.totalRows || d.rowsRead !== s.total) changes.push(`${s.docket}: ${d.totalRows} -> ${s.total}`);
    d.totalRows = s.total; d.rowsRead = s.total;
  }
  if (through[0] < coverage.asOf) throw Error(`sweep ends ${through[0]}, before the recorded asOf ${coverage.asOf}`);
  changes.unshift(`asOf: ${coverage.asOf} -> ${through[0]}`);
  coverage.asOf = through[0];
  if (note) { coverage.captureNotes = coverage.captureNotes || []; coverage.captureNotes.push(note); changes.push("captureNotes: +1"); }
  return changes;
}

if (fileURLToPath(import.meta.url) === resolve(process.argv[1] || "")) {
  const args = process.argv.slice(2);
  const dir = args[0];
  const note = args.includes("--note") ? args[args.indexOf("--note") + 1] : null;
  if (!dir || dir.startsWith("--") || !existsSync(dir)) { console.error('Usage: node tools/update-coverage.mjs SHEETS_DIR [--note "..."] [--write]'); process.exit(2); }
  const sheets = readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8"))).filter((s) => s.docket && "status" in s);
  const coverage = JSON.parse(readFileSync(FILE, "utf8"));
  let changes;
  try { changes = applySweep(coverage, sheets, note); } catch (e) { console.error("update-coverage: " + e.message); process.exit(1); }
  console.log(`${sheets.length} sheets; ${changes.length} change(s):\n  ` + changes.join("\n  "));
  if (args.includes("--write")) { writeFileSync(FILE, JSON.stringify(coverage, null, 2) + "\n"); console.log("Wrote sources/filings/refresh-coverage.json"); }
  else console.log("Dry run; add --write to apply.");
}
