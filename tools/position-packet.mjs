#!/usr/bin/env node
// Print a capped reading packet per filing for whoever writes its position in
// sources/filings/perspectives.json: the sheet row, then the passages that carry a filing's position
// (the conclusion, the paragraphs asking for relief, then the opening), each with its page. Reading
// agents that printed whole filings spent ~235K tokens on 14 filings (notes/agent-runs.md, Nov 29 and 30).
// The packet is a starting point: open the full text when the excerpts do not settle the stance.
//
//   node tools/position-packet.mjs ACC [ACC ...] [--words N]    (default cap 900 words per filing)
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TEXT = join(ROOT, "sources", "filings", "text");
const ASK = /respectfully (request|urge|submit|ask|move)|WHEREFORE|should (reject|deny|accept|direct|require|condition)|urges? the Commission|asks? the Commission|requests? that the Commission|(reject|accept)(s|ing)? the (filing|proposal)|protest|in support of|supports?\b|opposes?\b/i;
const END = /Respectfully submitted|CERTIFICATE OF SERVICE/i;
// Captions, service-list designations and footnote citations carry no position.
const SKIP = /UNITED STATES OF AMERICA|BEFORE THE FEDERAL ENERGY|communications.{0,60}(should|be) (be )?directed|^\d{1,3} (See |Id\.|[A-Z][^.]{0,80}Docket No\.)|available on FERC|Accession (Document )?No\./i;

/** Split a text file into paragraphs that remember their page. */
export function paragraphs(text) {
  const out = [];
  let page = 1;
  for (const block of text.split(/(--- PAGE \d+ ---)/)) {
    const m = block.match(/^--- PAGE (\d+) ---$/);
    if (m) { page = Number(m[1]); continue; }
    for (const p of block.split(/\n\s*\n|(?<=[.:;])\n(?=[A-Z0-9(])/)) {
      const t = p.replace(/\s+/g, " ").trim();
      if (t.split(" ").length >= 8 || END.test(t)) out.push({ page, text: t });
    }
  }
  return out;
}

/** Choose, in priority order within a word cap, the paragraphs asking for relief, the end of the body, then
 * the opening; print them in page order. Captions, service lists and footnotes are skipped. */
export function packet(paras, cap = 900) {
  const endAt = paras.findIndex((p) => END.test(p.text));
  const body = (endAt > 0 ? paras.slice(0, endAt) : paras).map((p, i) => ({ ...p, i })).filter((p) => !SKIP.test(p.text));
  // The request for relief first, then the tail of the body read backwards from the signature, then
  // the opening. No single paragraph may take more than a third of the cap.
  const relief = body.filter((p) => /WHEREFORE|^(V+I*\.|[A-Z]\.)?\s*CONCLUSION/.test(p.text) || ASK.test(p.text));
  const tail = body.slice(-3).reverse();
  const opening = body.slice(0, 2);
  const per = Math.max(40, Math.floor(cap / 3));
  const clip = (p) => { const w = p.text.split(" "); return w.length > per ? { ...p, text: w.slice(0, per).join(" ") + " …" } : p; };
  const chosen = new Map();
  let words = 0;
  for (const p of [...relief, ...tail, ...opening].map(clip)) {
    if (chosen.has(p.i)) continue;
    const n = p.text.split(" ").length;
    if (words + n > cap) {
      const room = cap - words;
      if (room >= 40) { chosen.set(p.i, { page: p.page, text: p.text.split(" ").slice(0, room).join(" ") + " …" }); words = cap; }
      continue;
    }
    chosen.set(p.i, p); words += n;
  }
  const out = [...chosen.entries()].sort((a, b) => a[0] - b[0]).map(([, p]) => ({ page: p.page, text: p.text }));
  return { paras: out, words, total: paras.reduce((s, p) => s + p.text.split(" ").length, 0) };
}

if (fileURLToPath(import.meta.url) === resolve(process.argv[1] || "")) {
  const args = process.argv.slice(2);
  const cap = args.includes("--words") ? Number(args[args.indexOf("--words") + 1]) : 900;
  const accs = args.filter((a) => /^\d{8}-\d{4}$/.test(a));
  if (!accs.length || !(cap > 0)) { console.error("Usage: node tools/position-packet.mjs ACC [ACC ...] [--words N]"); process.exit(2); }
  const tier = JSON.parse(readFileSync(join(ROOT, "sources", "filings", "record-tier.json"), "utf8"));
  const rows = new Map((Array.isArray(tier) ? tier : Object.values(tier).find(Array.isArray)).map((r) => [r.accession, r]));
  let missing = 0;
  for (const acc of accs) {
    const files = existsSync(TEXT) ? readdirSync(TEXT).filter((f) => f.startsWith(acc + "_")).sort() : [];
    const r = rows.get(acc);
    console.log(`\n=== ${acc} · ${r?.filer ?? "not in record-tier.json"} · ${(r?.dockets || []).join(", ")} · filed ${r?.filed ?? "?"}`);
    if (r?.description) console.log("Sheet: " + r.description);
    if (!files.length) { console.log("NO TEXT: run tools/ingest-record-tier.py first"); missing++; continue; }
    // The main document is the first file; attachments are listed, not excerpted.
    const p = packet(paragraphs(readFileSync(join(TEXT, files[0]), "utf8")), cap);
    console.log(`Text: sources/filings/text/${files[0]} (${p.total} words; packet ${p.words})` + (files.length > 1 ? `; attachments: ${files.slice(1).join(", ")}` : ""));
    for (const x of p.paras) console.log(`[p. ${x.page}] ${x.text}`);
  }
  if (missing) process.exit(1);
}
