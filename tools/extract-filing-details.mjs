#!/usr/bin/env node
// Read details out of each record-tier filing's own text and compare them with what the docket sheet said.
//
//   node tools/extract-filing-details.mjs                 summary of agreement and the mismatches, to stdout
//   node tools/extract-filing-details.mjs --json PATH     also write every filing's extracted fields to PATH
//   node tools/extract-filing-details.mjs --show ACC      print one filing's extracted fields
//
// The sweep keeps four columns of the eLibrary grid (filed, accession, filer affiliation, description), and
// ingest-record-tier.py derives `kind` from the description with a regex. The filing itself says more: the
// caption names every docket it is filed in, the heading names the document and its filer, the signature
// block names counsel and firm, and the date line says when it was signed. Everything here is a regex over
// committed page text (sources/filings/text), so it is deterministic and offline. It is a lead for a
// curator, never a displayed fact: nothing on the site reads its output, so it is not committed.
import {readFileSync, writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";

const ROOT = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, ROOT), "utf8");

// Base docket ("ER26-3515") from any spelling: "ER26-3515-002", "Docket No. ER26-3515", "EL26-67-000".
export const DOCKET = /\b((?:EL|ER|AD|RM|RD|RR|EC|ES|PL|ZZ|QF|TX|IN|OA)\d{2}-\d{1,4})(?:-(\d{3}))?\b/g;
const MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December";
const DATED = new RegExp(String.raw`\b(?:Dated(?:\s+(?:at\s+[A-Z][\w., ]{2,40}?,?\s*)?(?:on|this))?|Date)\s*:?\s*(?:\d{1,2}(?:st|nd|rd|th)?\s+day\s+of\s+)?((?:${MONTHS})\s+\d{1,2},?\s+20\d\d)`, "i");
const BARE_DATE = new RegExp(String.raw`^\s*((?:${MONTHS})\s+\d{1,2},\s+20\d\d)\s*$`, "m");
const FIRM = /^\s*([A-Z][\w&.,' -]{2,80}?\b(?:LLP|L\.L\.P\.|PLLC|P\.C\.|PC|Chartered|Law Group|Law Offices?)\b\.?)\s*$/m;

// Heading → kind, in the order ingest-record-tier.py's kind() checks the description.
const KINDS = [
  ["order", /^(?:ORDER|LETTER ORDER|NOTICE OF (?:EXTENSION|DENIAL|INSTITUTION)|NOTICE (?:GRANTING|DENYING))/],
  ["protest", /PROTEST/],
  ["rehearing request", /REHEARING|CLARIFICATION/],
  ["answer", /\bANSWER\b/],
  ["comments", /COMMENTS?\b/],
  ["motion", /MOTION|REQUEST FOR (?:EXTENSION|ABEYANCE|SHORTENED|EXPEDITED)/],
  ["notice", /^NOTICE\b/],
  ["brief", /BRIEF/],
  ["testimony", /TESTIMONY|AFFIDAVIT|STATEMENT OF/],
];

// The document heading: the first all-caps line after the caption that names a filing type.
const HEAD_WORDS = /\b(?:COMMENTS?|PROTEST|ANSWER|MOTION|REQUEST|BRIEF|TESTIMONY|AFFIDAVIT|PETITION|NOTICE|ORDER|RESPONSE|REPLY|STATEMENT|LIMITED|JOINT|INITIAL|SUPPLEMENTAL|NOTICE OF INTERVENTION)\b/;
const NOT_HEAD = /UNITED STATES|FEDERAL ENERGY|BEFORE THE|^DOCKET|TABLE OF CONTENTS|^\d+$/;

export function pagesOf(text) {
  const parts = text.split(/^--- PAGE \d+ ---\n/m);
  return parts.length > 1 ? parts.slice(1) : [text];
}

export function heading(front) {
  const lines = front.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  for (let i = 0; i < Math.min(lines.length, 80); i++) {
    const l = lines[i];
    if (l.length < 6 || NOT_HEAD.test(l) || l !== l.toUpperCase() || !/[A-Z]{4}/.test(l) || !HEAD_WORDS.test(l)) continue;
    // A heading often wraps: "MOTION TO INTERVENE AND COMMENTS OF THE" / "DATA CENTER COALITION".
    let h = l;
    for (let j = i + 1; j < Math.min(lines.length, i + 4); j++) {
      const n = lines[j];
      if (n !== n.toUpperCase() || !/[A-Z]{2}/.test(n) || NOT_HEAD.test(n) || /^[IVX]+\.\s/.test(n) || n.length > 120) break;
      if (!/\b(?:OF|THE|AND|BY|ON|TO|FOR)$/.test(h) && !/^(?:OF|AND|ON|TO|BY|THE|FOR)\b/.test(n)) break;
      h += " " + n;
    }
    return h.replace(/\s+/g, " ");
  }
  return null;
}

export function kindOf(head) {
  if (!head) return null;
  for (const [k, p] of KINDS) if (p.test(head)) return k;
  return "filing";
}

// "COMMENTS OF TESLA, INC." → "TESLA, INC."; null when the heading names no filer.
export function filerOf(head) {
  // "THE INDICATED PJM TRANSMISSION OWNERS’ ANSWER …": a possessive filer before the document type.
  const pos = head?.match(/^(?:THE\s+)?(.+?)[’']S?\s+(?:JOINT\s+|LIMITED\s+|INITIAL\s+|REPLY\s+)?(?:COMMENTS?|PROTEST|ANSWER|MOTION|REQUEST|BRIEF|RESPONSE)\b/);
  if (pos) return pos[1].trim();
  if (/^(?:ORDER|NOTICE)\b/.test(head || "")) return null;
  // "MOTION FOR EXTENSION OF TIME AND COMMENTS OF X": the filer follows the last OF/BY that is not part of
  // a document phrase ("OF TIME", "OF SERVICE", "OF FILING", "OF THE ANSWER").
  const m = head?.replace(/\s*\.{4,}.*$/, "").match(/^.*\b(?:OF|BY)\s+(?!(?:THE\s+)?(?:TIME|SERVICE|FILING|COMMENTS?|ANSWER|PROTEST|REHEARING|LAW|INTERVENTION|EXTENSION|WITHDRAWAL)\b)(?:THE\s+)?(.+)$/);
  if (!m) return null;
  return m[1].replace(/\s+(?:ON|TO|IN|FOR|REGARDING|CONCERNING|IN RESPONSE TO|ADDRESSING|MOTION)\s+.*$/, "").replace(/[.,;:]+$/, "").trim() || null;
}

const STOP = new Set("the of and inc llc l l c lp co corp corporation company group association council coalition energy power electric services llp".split(" "));
export const tokens = (s) => new Set((s || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w)));

// True when the heading filer and the sheet filer share a distinctive word (or one is an acronym of the other).
export function sameFiler(a, b) {
  const A = tokens(a), B = tokens(b);
  if (!A.size || !B.size) return null;
  for (const w of A) if (B.has(w)) return true;
  // Acronyms count every word but "the/of/and": DCC is Data Center Coalition.
  const initials = (s) => (s || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").split(/\s+/).filter((w) => w && !/^(?:the|of|and)$/.test(w)).map((w) => w[0]).join("");
  const ia = initials(a), ib = initials(b);
  return [...A].some((w) => w.length >= 3 && ib.includes(w)) || [...B].some((w) => w.length >= 3 && ia.includes(w));
}

export function signature(text) {
  const tail = text.slice(-12000);
  const at = tail.search(/Respectfully submitted|Respectfully Submitted|RESPECTFULLY SUBMITTED/);
  const block = at >= 0 ? tail.slice(at, at + 1500) : "";
  const names = [...block.matchAll(/^\s*(?:\/s\/\s*)?([A-Z][a-z]+(?:\s+[A-Z]\.)?(?:\s+[A-Z][a-zA-Z'-]+){1,2})\s*$/gm)].map((m) => m[1])
    .filter((n) => !/Respectfully|Counsel|Attorneys?|Street|Avenue|Suite|Washington|Dated|Sincerely|General|Vice|President|Director|Manager/.test(n));
  const firm = (block.match(FIRM) || [])[1]?.trim() || null;
  return {signers: [...new Set(names)].slice(0, 6), firm};
}

export function datedOf(text) {
  const m = text.slice(-15000).match(DATED) || text.slice(-6000).match(BARE_DATE) || text.slice(0, 4000).match(DATED);
  if (!m) return null;
  const d = new Date(m[1].replace(",", "") + " 12:00 UTC");
  return isNaN(d) ? null : d.toISOString().slice(0, 10);
}

// Base dockets named in the caption: everything above the heading; without a heading, the first 1,500 characters.
export function captionDockets(front, head = heading(front)) {
  const flat = front.replace(/\s+/g, " ");
  const cut = head ? flat.indexOf(head.slice(0, 30)) : -1;
  const capText = cut > 0 ? flat.slice(0, cut) : front.slice(0, 1500);
  return [...new Set([...capText.matchAll(DOCKET)].map((m) => m[1]))].sort();
}

export function extract(rec, text) {
  const pages = pagesOf(text);
  const front = pages.slice(0, 2).join("\n");
  const head = heading(front);
  const caption = captionDockets(front, head);
  const cited = [...new Set([...text.matchAll(DOCKET)].map((m) => m[1]))].sort();
  const sig = signature(text);
  return {
    accession: rec.accession,
    heading: head,
    textKind: kindOf(head),
    textFiler: filerOf(head),
    captionDockets: caption,
    citedDockets: cited,
    ferCites: (text.match(/\d{3}\s*FERC\s*¶\s*6\d,\d{3}/g) || []).length,
    dated: datedOf(text),
    signers: sig.signers,
    firm: sig.firm,
    pages: pages.length,
  };
}

const base = (d) => d.replace(/-\d{3}$/, "");

export function compare(rec, x, tracked) {
  const sheet = new Set(rec.dockets.map(base));
  const flags = [];
  if (x.textKind && x.textKind !== "filing" && rec.kind !== x.textKind) flags.push(["kind", `${rec.kind} → ${x.textKind}`]);
  // FERC's own issuances name no filer in the heading; the sheet says "SECRETARY OF THE COMMISSION".
  const same = /SECRETARY OF THE COMMISSION|^FERC$/i.test(rec.filer) ? null : sameFiler(rec.filer, x.textFiler);
  if (same === false) flags.push(["filer", `${rec.filer} → ${x.textFiler}`]);
  const missing = x.captionDockets.filter((d) => tracked.has(d) && !sheet.has(d));
  if (missing.length) flags.push(["caption", `caption names tracked ${missing.join(", ")} not on its record`]);
  if (x.dated && x.dated !== rec.filed) {
    const lag = (new Date(rec.filed) - new Date(x.dated)) / 864e5;
    if (Math.abs(lag) >= 2) flags.push(["dated", `signed ${x.dated}, filed ${rec.filed} (${lag > 0 ? "+" : ""}${lag} d)`]);
  }
  return {filerMatch: same, flags};
}

function main() {
  const args = process.argv.slice(2);
  const records = JSON.parse(read("sources/filings/record-tier.json"));
  const tracked = new Set(Object.keys(JSON.parse(read("pipeline/filings/sheet-baseline.json"))).map(base));
  const out = [];
  let noText = 0;
  for (const rec of records) {
    const files = rec.files.filter((f) => f.text);
    if (!files.length) { noText++; continue; }
    let text = "";
    try { text = read(files[0].text); } catch { noText++; continue; }
    const x = extract(rec, text);
    out.push({...x, ...compare(rec, x, tracked), sheet: {filer: rec.filer, kind: rec.kind, dockets: rec.dockets, filed: rec.filed}});
  }
  if (args[0] === "--show") {
    const hit = out.find((o) => o.accession === args[1]);
    if (!hit) { console.error("no record-tier entry with text for", args[1]); process.exit(1); }
    console.log(JSON.stringify(hit, null, 2));
    return;
  }
  const n = out.length;
  const pct = (k) => `${k} of ${n} (${Math.round((100 * k) / n)}%)`;
  const count = (f) => out.filter(f).length;
  console.log(`record-tier entries: ${records.length}; with text: ${n}; without: ${noText}`);
  if (!n) { console.error("✗ examined zero filings"); process.exit(1); }
  console.log(`heading found: ${pct(count((o) => o.heading))}`);
  console.log(`filer named in heading: ${pct(count((o) => o.textFiler))}; agrees with sheet: ${count((o) => o.filerMatch === true)}, disagrees: ${count((o) => o.filerMatch === false)}`);
  console.log(`kind from heading disagrees with kind from description: ${count((o) => o.flags.some((f) => f[0] === "kind"))}`);
  console.log(`caption names a tracked docket missing from the record: ${count((o) => o.flags.some((f) => f[0] === "caption"))}`);
  console.log(`dated line found: ${pct(count((o) => o.dated))}; 2+ days from filed date: ${count((o) => o.flags.some((f) => f[0] === "dated"))}`);
  console.log(`signers found: ${pct(count((o) => o.signers.length))}; firm found: ${pct(count((o) => o.firm))}`);
  const byFlag = {};
  for (const o of out) for (const [k, v] of o.flags) (byFlag[k] ||= []).push(`${o.accession}  ${v}`);
  for (const [k, rows] of Object.entries(byFlag)) {
    console.log(`\n## ${k} (${rows.length})`);
    for (const r of rows.slice(0, args.includes("--all") ? Infinity : 15)) console.log("  " + r);
    if (rows.length > 15 && !args.includes("--all")) console.log(`  … ${rows.length - 15} more (--all)`);
  }
  const j = args.indexOf("--json");
  if (j >= 0) {
    if (!args[j + 1]) { console.error("--json needs a path"); process.exit(2); }
    writeFileSync(args[j + 1], JSON.stringify(out, null, 1) + "\n");
    console.log(`\nwrote ${args[j + 1]} (${n} entries)`);
  }
}

if (fileURLToPath(import.meta.url) === process.argv[1]) main();
