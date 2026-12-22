#!/usr/bin/env node
// Turn a docket-sheet sweep into the refresh worklist: which accessions are new, which carry documents
// to fetch, which are doc-less interventions, and which sheets did not read completely. It replaces the
// hand-written `node -e` snippets each refresh used to diff a sweep against the catalog.
//
//   node tools/refresh-worklist.mjs SHEETS_DIR [--since YYYY-MM-DD] [--json]
//
// SHEETS_DIR is the output of tools/sweep-show-cause.mjs (one JSON file per docket). "New" means not in
// pipeline/filings/sheet-baseline.json for that docket. "To fetch" means a row with a document whose
// accession is in neither the record tier nor the reading-room catalog, and is not listed in
// pipeline/filings/not-public.json (filings whose every file is privileged). Exits 1 when a sheet is
// incomplete or when no sheet was read, so a partial sweep never reads as a clean one.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const readJSON = (...p) => JSON.parse(readFileSync(join(ROOT, ...p), "utf8"));
const listOf = (x) => (Array.isArray(x) ? x : Object.values(x).find(Array.isArray) || []);

/** Pure core: sheets are sweep results, baseline is {docket: {acc: date}}, known is a Set of accessions already captured. */
export function buildWorklist(sheets, { baseline = {}, known = new Set(), notPublic = new Set(), since = null } = {}) {
  const incomplete = sheets.filter((s) => s.status !== "checked").map((s) => ({ docket: s.docket, error: s.error || "status " + s.status }));
  const rows = new Map();
  for (const s of sheets.filter((x) => x.status === "checked")) {
    for (const r of s.records || []) {
      if (!r.acc || (since && r.filed < since)) continue;
      const prev = rows.get(r.acc);
      if (prev) { prev.dockets.push(s.docket); prev.isNew = prev.isNew && !baseline[s.docket]?.[r.acc]; continue; }
      rows.set(r.acc, { acc: r.acc, filed: r.filed, org: r.org, desc: r.desc, dockets: [s.docket], isNew: !baseline[s.docket]?.[r.acc], docless: /\(doc-less\)|document-less/i.test(r.desc || "") });
    }
  }
  const all = [...rows.values()].sort((a, b) => (a.filed + a.acc).localeCompare(b.filed + b.acc));
  const fresh = all.filter((r) => r.isNew);
  const withDocs = all.filter((r) => !r.docless && !known.has(r.acc));
  const toFetch = withDocs.filter((r) => !notPublic.has(r.acc));
  return { sheets: sheets.length, checked: sheets.length - incomplete.length, incomplete, rows: all.length, fresh: fresh.length, docless: fresh.filter((r) => r.docless).length, notPublic: withDocs.length - toFetch.length, toFetch };
}

export function render(w, sheetsDir) {
  const out = [];
  out.push(`Sweep worklist: ${w.checked} of ${w.sheets} sheets read; ${w.rows} rows in the window, ${w.fresh} new against the baseline (${w.docless} of them doc-less).`);
  if (w.incomplete.length) {
    out.push("", `INCOMPLETE (${w.incomplete.length}); re-sweep these before trusting the list:`);
    for (const i of w.incomplete) out.push(`  ${i.docket}: ${i.error}`);
    out.push(`  node tools/sweep-show-cause.mjs ${sheetsDir} SINCE THROUGH ${w.incomplete.map((i) => i.docket).join(" ")}`);
  }
  out.push("", `To fetch (${w.toFetch.length}): rows with a document that is in neither the record tier nor the catalog` + (w.notPublic ? ` (${w.notPublic} more listed in pipeline/filings/not-public.json).` : "."));
  for (const r of w.toFetch) out.push(`  ${r.filed}  ${r.acc}  ${r.dockets.join(",")}  ${(r.org || "").slice(0, 40)}  ${(r.desc || "").slice(0, 90)}`);
  if (w.toFetch.length) out.push("", `node tools/fetch-filing-originals.mjs --out CAPTURE_DIR ${w.toFetch.map((r) => r.acc).join(" ")}`);
  if (!w.incomplete.length) out.push("", `Record the sweep: node tools/update-coverage.mjs ${sheetsDir} --note "<what the sweep found>" --write`);
  return out.join("\n");
}

if (fileURLToPath(import.meta.url) === resolve(process.argv[1] || "")) {
  const args = process.argv.slice(2);
  const dir = args.find((a) => !a.startsWith("--") && args[args.indexOf(a) - 1] !== "--since");
  const since = args.includes("--since") ? args[args.indexOf("--since") + 1] : null;
  if (!dir || !existsSync(dir) || (args.includes("--since") && !/^\d{4}-\d\d-\d\d$/.test(since || ""))) { console.error("Usage: node tools/refresh-worklist.mjs SHEETS_DIR [--since YYYY-MM-DD] [--json]"); process.exit(2); }
  const sheets = readdirSync(dir).filter((f) => f.endsWith(".json") && !f.includes("new-rows") && !f.includes("candidate")).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8"))).filter((s) => s.docket);
  if (!sheets.length) { console.error("refresh-worklist: no sheet files in " + dir + "; nothing was checked"); process.exit(1); }
  const known = new Set([...listOf(readJSON("sources", "filings", "record-tier.json")).map((r) => r.accession), ...listOf(readJSON("docs", "reading", "catalog.json")).map((c) => c.accession)]);
  const notPublic = new Set(Object.keys(readJSON("pipeline", "filings", "not-public.json").accessions));
  const w = buildWorklist(sheets, { baseline: readJSON("pipeline", "filings", "sheet-baseline.json"), known, notPublic, since });
  console.log(args.includes("--json") ? JSON.stringify(w, null, 2) : render(w, dir));
  process.exit(w.incomplete.length ? 1 : 0);
}
