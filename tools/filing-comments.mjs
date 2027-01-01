#!/usr/bin/env node
/* Quote-centric comment analysis for filings on the show cause dockets, the dockets opened in answer to
 * them, and NERC's computational-load dockets. Same method as the RM26-4 summaries (the verbatim quote is
 * the unit; bins are built on quotes), over the record tier's page text. Spec:
 * sources/filings/comment-analysis-spec.md.
 *
 *   node tools/filing-comments.mjs corpus            write pipeline/filings/comment-corpus.json
 *   node tools/filing-comments.mjs worklist          filings with no summary that passes validation
 *   node tools/filing-comments.mjs fix <accession>   fill derived fields (pages, quote_ids, lenses), then validate
 *   node tools/filing-comments.mjs validate [acc]    validate every summary, or one
 *   node tools/filing-comments.mjs build [--check]   write docs/data/comment-analysis.json (the by-issue roll-up)
 */
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { lintProse, verbatimCoverage, norm } from "./validate-summaries.mjs";
import { buildPageIndex, pageForQuote } from "./stamp-comment-pages.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIR = join(ROOT, "sources", "filings", "comment-summaries");
const CORPUS = join(ROOT, "pipeline", "filings", "comment-corpus.json");
const OUT = join(ROOT, "docs", "data", "comment-analysis.json");
const readJSON = (...p) => JSON.parse(readFileSync(join(ROOT, ...p), "utf8"));

// Proceedings whose comment rounds are analyzed. A round is added here, then `corpus` and `worklist`.
export const ROUNDS = ["sc-pjm", "sc-miso", "sc-spp", "sc-caiso", "sc-isone", "sc-nyiso", "sc-multi",
  "pjm-large-load", "pjm-tos-large-load", "miso-large-load", "spp-large-load", "caiso-large-load", "isone-large-load", "nyiso-large-load",
  "nerc-computational-load", "miso-lars", "atc-large-load", "miso-zgia", "miso-irr"];
const KINDS = new Set(["comments", "protest", "answer", "rehearing request", "brief", "motion", "limited protest"]);
// Requests about the schedule carry no position on the reforms; the comment-date board holds them.
// A bare motion to intervene ("Motion to Intervene [Out-of-Time] of X") carries none either; one that
// also protests, comments, answers or requests does.
const PROCEDURE = /extension|abeyance|shortened answer|comment period|comment deadline|denial of rehearing|errata|request the comm|^motion to intervene(?: out-of-time)? of (?!.*\b(?:protest|comment|answer|request))/i;
// Comments on the reforms whose eLibrary description only sounds like a schedule request.
const SUBSTANTIVE = new Set(["20261221-5455"]); // Clean Energy Advocates on SPP's show cause response, described as "related to abeyance"
// Short letters whose own text carries the requests, where the longer attachment is only background.
// Without this the body rule below would summarize the attachment.
const OWN_TEXT = new Set(["20261202-5030"]); // Holleron letter; the attachment is PJM correspondence

const themes = readJSON("sources", "filings", "themes.json").themes;
const PR = new Set(themes.filter((t) => t.reform).map((t) => t.key));
const TH = new Set(themes.filter((t) => !t.reform).map((t) => t.key));
const RG = new Set(["pjm", "miso", "spp", "caiso", "isone", "nyiso"]);
const NS = { pr: PR, th: TH, rg: RG };
const STANCES = new Set(["support", "oppose", "mixed", "neutral"]);
// The filer types the RM26-4 comment record uses, read from its manifest so the two never drift.
const ORG = new Set(readJSON("sources", "comments", "rm26-4-comments.json").comments.map((c) => c.bucket));
const BOILERPLATE = /UNITED STATES OF AMERICA|BEFORE THE FEDERAL ENERGY REGULATORY|CERTIFICATE OF SERVICE|Respectfully submitted|hereby certif/i;

function recordGroups() {
  const src = readFileSync(join(ROOT, "docs", "js", "record-data.js"), "utf8");
  return JSON.parse(src.slice(src.indexOf("{"), src.lastIndexOf("}") + 1)).groups;
}

export function buildCorpus() {
  const catalog = readJSON("docs", "reading", "catalog.json");
  const out = [], seen = new Set(), sigs = new Map();
  for (const g of recordGroups()) {
    if (!ROUNDS.includes(g.id)) continue;
    for (const d of g.docs) {
      if (!KINDS.has(d.kind) || !d.accession || seen.has(d.accession) || /Secretary of the Commission|^FERC$/i.test(d.filer) || (PROCEDURE.test(d.title) && !SUBSTANTIVE.has(d.accession))) continue;
      // The text the quotes come from: the filing's own file, unless that is a cover letter with the
      // argument in an attached file.
      const textOf = (c) => (c && /\.txt$/.test(c.file || "") ? c.file : c && existsSync(join(ROOT, "sources", "text", "abeyance", c.slug + ".txt")) ? "sources/text/abeyance/" + c.slug + ".txt" : null);
      const own = catalog.find((c) => c.slug === d.slug);
      const kids = catalog.filter((c) => c.parent === d.slug && textOf(c)).sort((a, b) => (b.tokens || 0) - (a.tokens || 0));
      const body = own && !OWN_TEXT.has(d.accession) && (own.tokens || 0) < 600 && kids[0] && (kids[0].tokens || 0) > (own.tokens || 0) ? kids[0] : own;
      const text = textOf(body);
      if (!text || !existsSync(join(ROOT, text))) throw Error("no page text for " + d.slug);
      seen.add(d.accession);
      // The same text filed twice in one proceeding is read once; the later copy points at the first.
      const sig = g.id + "|" + createHash("sha256").update(norm(readFileSync(join(ROOT, text), "utf8").replace(/^[\s\S]*?(?=--- PAGE 1 ---)/, ""))).digest("hex"); // pages only, past our header line
      const first = sigs.get(sig); if (!first) sigs.set(sig, d.accession);
      out.push({ accession: d.accession, slug: body.slug, proceeding: g.id, docket: d.docket, filer: d.filer, filed: d.date, title: d.title, source_text: text, tokens: body.tokens || 0, ...(first ? { duplicate_of: first } : {}) });
    }
  }
  if (!out.length) throw Error("the comment corpus is empty");
  return out.sort((a, b) => a.proceeding.localeCompare(b.proceeding) || a.filed.localeCompare(b.filed) || a.accession.localeCompare(b.accession));
}
const corpus = () => JSON.parse(readFileSync(CORPUS, "utf8"));

export function fix(s, c) {
  Object.assign(s, { slug: c.slug, proceeding: c.proceeding, docket: c.docket, filed: c.filed, source_text: c.source_text });
  const idx = buildPageIndex(readFileSync(join(ROOT, c.source_text), "utf8"));
  for (const q of s.quotes || []) q.page = pageForQuote(q.text, idx);
  for (const b of s.bins || []) b.quote_ids = (s.quotes || []).filter((q) => (q.bins || []).includes(b.key)).map((q) => q.id);
  s.lenses = Object.fromEntries(Object.keys(NS).map((ns) => [ns, [...new Set((s.bins || []).map((b) => b.key.split(":")).filter((k) => k[0] === ns).map((k) => k[1]))].sort()]));
  return s;
}

export function validate(s, c) {
  const errs = [], warns = [];
  if (!c) return { errs: ["accession " + s.accession + " is not in comment-corpus.json"], warns };
  for (const k of ["accession", "slug", "proceeding", "filer", "org_type", "filed", "source_text", "target", "overall_summary", "quotes", "bins", "lenses", "provenance"]) if (s[k] == null) errs.push("missing " + k);
  for (const k of ["slug", "proceeding", "docket", "filed", "source_text"]) if (s[k] !== c[k]) errs.push(k + " differs from the corpus (run fix)");
  if (!ORG.has(s.org_type)) errs.push('org_type "' + s.org_type + '" is not one of ' + [...ORG].sort().join(", "));
  if (!(s.quotes || []).length) errs.push("no quotes");
  if (!(s.bins || []).length) errs.push("no bins");
  const src = norm(readFileSync(join(ROOT, c.source_text), "utf8"));
  const idx = buildPageIndex(readFileSync(join(ROOT, c.source_text), "utf8"));
  const keys = new Set((s.bins || []).map((b) => b.key));
  const ids = new Set();
  for (const q of s.quotes || []) {
    if (ids.has(q.id)) errs.push("quote id " + q.id + " used twice"); ids.add(q.id);
    const cov = verbatimCoverage(q.text || "", src);
    if (cov < 0.8) errs.push("quote " + q.id + " is not in the filing (coverage " + cov.toFixed(2) + ")");
    else if (cov < 0.92) warns.push("quote " + q.id + " coverage " + cov.toFixed(2));
    if (BOILERPLATE.test(q.text)) errs.push("quote " + q.id + " is caption or signature boilerplate");
    if (!(q.bins || []).length) errs.push("quote " + q.id + " is in no bin");
    for (const k of q.bins || []) if (!keys.has(k)) errs.push("quote " + q.id + " names unknown bin " + k);
    if (q.page !== pageForQuote(q.text, idx)) errs.push("quote " + q.id + " page is not the stamped page (run fix)");
    if (idx.hasMarkers && q.page == null) warns.push("quote " + q.id + " has no page");
    errs.push(...lintProse("quote " + q.id + " concern", q.concern));
  }
  errs.push(...lintProse("overall_summary", s.overall_summary), ...lintProse("target", s.target));
  for (const b of s.bins || []) {
    const [ns, k] = String(b.key).split(":");
    if (ns === "topic") { if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(k || "")) errs.push("bin " + b.key + ": topic slug must be lower-case words joined by hyphens"); }
    else if (!NS[ns]) errs.push("bin " + b.key + " has an unknown namespace");
    else if (!NS[ns].has(k)) errs.push("bin " + b.key + " is not in the vocabulary");
    if (!STANCES.has(b.stance)) errs.push("bin " + b.key + " has a bad stance " + b.stance);
    if (!b.name || !b.description) errs.push("bin " + b.key + " needs a name and a description");
    const want = (s.quotes || []).filter((q) => (q.bins || []).includes(b.key)).map((q) => q.id);
    if (!want.length) errs.push("bin " + b.key + " rests on no quote");
    if (JSON.stringify(b.quote_ids) !== JSON.stringify(want)) errs.push("bin " + b.key + " quote_ids differ from the quotes that name it (run fix)");
    errs.push(...lintProse("bin " + b.key + " name", b.name), ...lintProse("bin " + b.key + " description", b.description));
  }
  for (const ns of Object.keys(NS)) {
    const want = [...new Set((s.bins || []).map((b) => b.key.split(":")).filter((k) => k[0] === ns).map((k) => k[1]))].sort();
    if (JSON.stringify(s.lenses?.[ns]) !== JSON.stringify(want)) errs.push("lenses." + ns + " is not the union of the bins (run fix)");
  }
  if (s.provenance && s.provenance.verified !== false && !s.provenance.verified_at) errs.push("provenance.verified must be false until a person reviews it");
  return { errs, warns };
}

const files = () => (existsSync(DIR) ? readdirSync(DIR).filter((f) => f.endsWith(".json")).sort() : []);
const load = (f) => JSON.parse(readFileSync(join(DIR, f), "utf8"));
export function validateAll() {
  const byAcc = new Map(corpus().map((c) => [c.accession, c]));
  return files().map((f) => {
    const s = load(f), r = validate(s, byAcc.get(s.accession));
    // One summary per filing, named for it: a stray copy would count the filing twice in the roll-up.
    if (f !== s.accession + ".json") r.errs.push("file is named " + f + " but holds accession " + s.accession);
    return { acc: s.accession, file: f, ...r };
  });
}

// The by-issue roll-up the Filings tab reads: for each proceeding, each issue with every filer's
// position on it and the quotes it rests on. Issue labels come from themes.json; a topic bin keeps the
// filer's own bin name.
export function buildRollup() {
  const label = Object.fromEntries(themes.map((t) => [t.key, t.label]));
  const byAcc = new Map(corpus().map((c) => [c.accession, c]));
  const rounds = {};
  for (const f of files()) {
    const s = load(f), c = byAcc.get(s.accession);
    if (!c) throw Error(f + " is not in the corpus");
    const r = (rounds[s.proceeding] ||= { filings: [], issues: {} });
    r.filings.push({ accession: s.accession, slug: s.slug, docket: s.docket, filer: s.filer, org_type: s.org_type, filed: s.filed, target: s.target, summary: s.overall_summary, quotes: s.quotes.length, ...(c.duplicate_of ? { duplicateOf: c.duplicate_of } : {}) });
    if (c.duplicate_of) continue; // counted once, under the first copy
    for (const b of s.bins) {
      const [ns, k] = b.key.split(":");
      if (ns === "rg") continue;
      const issue = (r.issues[b.key] ||= { key: b.key, label: ns === "topic" ? null : label[k], reform: ns === "pr", positions: [] });
      issue.positions.push({ slug: s.slug, filer: s.filer, org_type: s.org_type, stance: b.stance, name: b.name, description: b.description,
        quotes: s.quotes.filter((q) => b.quote_ids.includes(q.id)).map((q) => ({ t: q.text, pg: q.page })) });
    }
  }
  const order = [...PR, ...TH];
  for (const r of Object.values(rounds)) {
    r.filings.sort((a, b) => a.filer.localeCompare(b.filer) || a.accession.localeCompare(b.accession));
    r.issues = Object.values(r.issues).sort((a, b) => {
      const ai = order.indexOf(a.key.split(":")[1]), bi = order.indexOf(b.key.split(":")[1]);
      const at = a.key.startsWith("topic:"), bt = b.key.startsWith("topic:");
      return at !== bt ? (at ? 1 : -1) : at ? b.positions.length - a.positions.length || a.key.localeCompare(b.key) : ai - bi;
    });
    for (const i of r.issues) i.positions.sort((a, b) => a.filer.localeCompare(b.filer));
  }
  // Labels for the filer types that appear, from the RM26-4 set, so the page needs no other data file.
  const all = readJSON("sources", "comments", "rm26-4-comments.json").bucket_labels || {};
  const used = [...new Set(Object.values(rounds).flatMap((r) => r.filings.map((f) => f.org_type)))].sort();
  for (const t of used) if (!all[t]) throw Error("no label for filer type " + t);
  return { note: "Built by tools/filing-comments.mjs from sources/filings/comment-summaries/. Model-read and not yet reviewed by a person.", types: Object.fromEntries(used.map((t) => [t, all[t]])), rounds };
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const [cmd, arg] = process.argv.slice(2);
  if (cmd === "corpus") {
    const c = buildCorpus();
    writeFileSync(CORPUS, JSON.stringify(c, null, 1) + "\n");
    console.log(c.length + " filings in the corpus across " + new Set(c.map((x) => x.proceeding)).size + " proceedings");
  } else if (cmd === "worklist") {
    const res = new Map(validateAll().map((r) => [r.acc, r]));
    const todo = corpus().filter((c) => !res.has(c.accession) || res.get(c.accession).errs.length).sort((a, b) => a.tokens - b.tokens);
    for (const c of todo) console.log([c.accession, c.proceeding, c.tokens, c.source_text, c.filer].join("\t"));
    console.error(todo.length + " of " + corpus().length + " filings still need a valid summary");
  } else if (cmd === "fix" && arg) {
    const c = corpus().find((x) => x.accession === arg), f = join(DIR, arg + ".json");
    if (!c) { console.error(arg + " is not in comment-corpus.json"); process.exit(1); }
    if (!existsSync(f)) { console.error("no file at sources/filings/comment-summaries/" + arg + ".json"); process.exit(1); }
    const s = fix(JSON.parse(readFileSync(f, "utf8")), c);
    writeFileSync(f, JSON.stringify(s, null, 2) + "\n");
    const r = validate(JSON.parse(readFileSync(f, "utf8")), c);
    console.log((r.errs.length ? "FAIL " : r.warns.length ? "WARN " : "ok ") + arg + (r.errs.length ? ": " + r.errs.join("; ") : "") + (r.warns.length ? " [" + r.warns.join("; ") + "]" : "") + " (" + s.quotes.length + " quotes, " + s.bins.length + " bins read back from disk)");
    process.exit(r.errs.length ? 1 : 0);
  } else if (cmd === "validate") {
    const res = validateAll().filter((r) => !arg || r.acc === arg);
    if (!res.length) { console.error("nothing to validate" + (arg ? " for " + arg : "")); process.exit(1); }
    let bad = 0, warn = 0;
    for (const r of res) { if (r.errs.length) { bad++; console.log("FAIL " + r.acc + ": " + r.errs.join("; ")); } else if (r.warns.length) { warn++; console.log("WARN " + r.acc + ": " + r.warns.join("; ")); } }
    console.log(res.length + " summaries checked, " + bad + " with errors, " + warn + " with warnings, " + (corpus().length - validateAll().filter((r) => !r.errs.length).length) + " of " + corpus().length + " corpus filings not yet done");
    process.exit(bad ? 1 : 0);
  } else if (cmd === "build") {
    const bad = validateAll().filter((r) => r.errs.length);
    if (bad.length) { console.error("not built: " + bad.length + " summaries fail validation"); process.exit(1); }
    const rollup = buildRollup(), text = JSON.stringify(rollup) + "\n";
    // Say what the roll-up covers every time, and refuse an empty one: nothing summarized is not a build.
    const have = new Set(files().map((f) => f.replace(/\.json$/, ""))), want = corpus().filter((c) => !c.duplicate_of);
    const missing = want.filter((c) => !have.has(c.accession));
    if (!Object.keys(rollup.rounds).length) { console.error("not built: no summaries in sources/filings/comment-summaries/"); process.exit(1); }
    console.log((want.length - missing.length) + " of " + want.length + " filings summarized" + (missing.length ? "; missing: " + missing.map((c) => c.accession).join(", ") : ""));
    if (process.argv.includes("--check")) {
      const same = existsSync(OUT) && readFileSync(OUT, "utf8") === text;
      console.log(same ? "comment-analysis.json matches its sources" : "comment-analysis.json is stale: run node tools/filing-comments.mjs build");
      process.exit(same ? 0 : 1);
    }
    writeFileSync(OUT, text);
    const r = JSON.parse(text).rounds;
    console.log(Object.keys(r).length + " rounds, " + Object.values(r).reduce((n, x) => n + x.filings.length, 0) + " filings, " + Object.values(r).reduce((n, x) => n + x.issues.length, 0) + " issues");
  } else {
    console.error("usage: node tools/filing-comments.mjs corpus | worklist | fix <accession> | validate [accession] | build [--check]");
    process.exit(2);
  }
}
