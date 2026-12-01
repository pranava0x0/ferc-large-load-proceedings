#!/usr/bin/env node
// Move docs/js/data.js's "as of" stamps to a new sweep date in one step, and list the prose that still
// names the old date for a person to restate. Each refresh used to do this with a one-off script of
// string replacements; a missed stamp failed the freshness and "Where it stands" tests.
//
//   node tools/bump-asof.mjs --to YYYY-MM-DD [--tracks sc6,e2,context] [--write]
//
// Stamps moved: meta.newsCapture, the "Where it stands on <date>" lead paragraph, procedural.filings.asOf,
// procedural.commentDates.asOf, and tracks.<id>.status.asOf for the named tracks (default: every track
// whose asOf equals the current newsCapture, the ones the last refresh kept current). A track you did not
// check this time keeps its date: name only the tracks you re-read. Without --write it prints the plan.
import { readFileSync, writeFileSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const long = (iso) => { const [y, m, d] = iso.split("-").map(Number); return `${MONTHS[m - 1]} ${d}, ${y}`; };
const STATE = /\b(not|no|none|still|pending|yet|until|unruled|so far)\b/i;
const short = (iso) => { const [, m, d] = iso.split("-").map(Number); return `${MONTHS[m - 1].slice(0, 3)} ${d}`; };

export function load(code) {
  const ctx = { window: {} };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  return ctx.window.FERC_DATA;
}

// Replace the first `asOf: "<from>"` inside the object literal that opens at `opener` (an exact line).
// `after` names the enclosing declaration, since keys like `e2` also appear in SOURCES above it.
function bumpBlock(code, after, opener, from, to, label, edits) {
  const base = code.indexOf(after);
  if (base < 0) throw Error(`${label}: "${after}" not found`);
  const start = code.indexOf(opener, base);
  if (start < 0) throw Error(`${label}: block "${opener.trim()}" not found`);
  const indent = opener.match(/^\n?( *)/)[1];
  const end = code.indexOf("\n" + indent + "}", start + opener.length);
  if (end < 0) throw Error(`${label}: no closing brace for "${opener.trim()}"`);
  const body = code.slice(start, end);
  const needle = `asOf: "${from}"`;
  const at = body.indexOf(needle);
  if (at < 0) throw Error(`${label}: no ${needle} in its block`);
  edits.push(`${label}: ${from} -> ${to}`);
  return code.slice(0, start + at) + `asOf: "${to}"` + code.slice(start + at + needle.length);
}

export function bump(code, to, tracks = null) {
  const D = load(code);
  const from = D.meta.newsCapture;
  if (!/^\d{4}-\d\d-\d\d$/.test(to)) throw Error("--to must be YYYY-MM-DD");
  if (to <= from) throw Error(`--to ${to} is not after the current newsCapture ${from}`);
  const ids = tracks ?? Object.entries(D.tracks).filter(([, t]) => t.status?.asOf === from).map(([id]) => id);
  for (const id of ids) if (!D.tracks[id]) throw Error(`unknown track "${id}" (known: ${Object.keys(D.tracks).join(", ")})`);
  const edits = [];
  let out = code;
  const cap = `newsCapture: "${from}"`;
  if (out.split(cap).length !== 2) throw Error(`expected exactly one ${cap}`);
  out = out.replace(cap, `newsCapture: "${to}"`); edits.push(`meta.newsCapture: ${from} -> ${to}`);
  const lead = `Where it stands on ${long(from)}`;
  if (out.split(lead).length !== 2) throw Error(`expected exactly one "${lead}"`);
  out = out.replace(lead, `Where it stands on ${long(to)}`); edits.push(`meta.summary lead: ${long(from)} -> ${long(to)}`);
  for (const [key, val] of [["filings", D.procedural?.filings?.asOf], ["commentDates", D.procedural?.commentDates?.asOf]]) {
    if (val !== from) { edits.push(`procedural.${key}.asOf left at ${val} (was not ${from})`); continue; }
    out = bumpBlock(out, "\n  const procedural = {", `\n    ${key}: {`, from, to, `procedural.${key}.asOf`, edits);
  }
  for (const id of ids) {
    const cur = D.tracks[id].status?.asOf;
    if (!cur) throw Error(`track ${id} has no status.asOf`);
    if (cur === to) continue;
    out = bumpBlock(out, "\n  const tracks = {", `\n    ${id}: {`, cur, to, `tracks.${id}.status.asOf`, edits);
  }
  // Prose that names the old date: a person decides whether each sentence is still true. Source notes
  // and labels record when something was read, which stays true, so they are left out; so is a line
  // with no word that marks a state ("not", "still", "pending"...), since a dated event stays true.
  // No `g` flag: a global regex carries lastIndex from one line's .test() into the next and skips matches.
  const re = new RegExp(`\\b(${short(from)}|${long(from).replace(/, \d{4}$/, "")})\\b`);
  const review = out.split("\n").map((l, i) => [i + 1, l]).filter(([, l]) => re.test(l) && STATE.test(l) && !/^\s*(\/\/|note:|label:|url:|date:|title:)/.test(l)).map(([n, l]) => { const i = l.search(re); return `${n}: …${l.slice(Math.max(0, i - 70), i + 70).trim()}…`; });
  load(out); // the result must still evaluate
  return { from, to, edits, review, code: out };
}

if (fileURLToPath(import.meta.url) === resolve(process.argv[1] || "")) {
  const args = process.argv.slice(2);
  const opt = (k) => (args.includes(k) ? args[args.indexOf(k) + 1] ?? "" : null);
  const to = opt("--to");
  const tracksArg = opt("--tracks");
  if (!to || tracksArg === "" || tracksArg?.startsWith("--")) { console.error("Usage: node tools/bump-asof.mjs --to YYYY-MM-DD [--tracks a,b] [--write]"); process.exit(2); }
  const file = join(ROOT, "docs", "js", "data.js");
  let r;
  if (tracksArg !== null && !tracksArg.split(",").some(Boolean)) { console.error("bump-asof: --tracks names no track"); process.exit(2); }
  try { r = bump(readFileSync(file, "utf8"), to, tracksArg?.split(",").filter(Boolean) ?? null); }
  catch (e) { console.error("bump-asof: " + e.message); process.exit(1); }
  for (const e of r.edits) console.log("  " + e);
  console.log(`\n${r.review.length} line(s) still name ${short(r.from)}; restate each that is no longer true:`);
  for (const l of r.review.slice(0, 60)) console.log("  " + l);
  if (r.review.length > 60) console.log(`  … ${r.review.length - 60} more`);
  if (args.includes("--write")) { writeFileSync(file, r.code); console.log("\nWrote docs/js/data.js. Next: sh tools/refresh.sh"); }
  else console.log("\nDry run; add --write to apply.");
}
