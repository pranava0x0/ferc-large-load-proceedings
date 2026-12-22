// The show cause response analysis: the status line and parameter table in the comparison view, and the
// quote-centric comment analysis for filings on those dockets (tools/filing-comments.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { buildCorpus, buildRollup, validateAll } from "../tools/filing-comments.mjs";

const root = new URL("../", import.meta.url), read = (f) => readFileSync(new URL(f, root), "utf8"), json = (f) => JSON.parse(read(f));
const MARKETS = ["PJM", "MISO", "SPP", "CAISO", "ISO-NE", "NYISO"], REFORMS = ["study", "cost", "colo", "flex", "proximate"];
const norm = (s) => s.replace(/\s+/g, " ").trim();
// The reader's text.html holds each PDF page in <section id="p-N"><pre>…</pre>.
function page(slug, pg) {
  const m = read("docs/reading/" + slug + "/text.html").match(new RegExp('<section id="p-' + pg + '">[\\s\\S]*?<pre>([\\s\\S]*?)</pre>'));
  return m ? norm(m[1].replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")) : null;
}

test("every market and reform has a status from the vocabulary, resting on that cell's bullets", () => {
  const m = json("sources/filings/reform-matrix.json");
  assert.ok(m.statusNote && Object.keys(m.statusKeys).length >= 3, "the status vocabulary and its note exist");
  let n = 0;
  for (const mk of MARKETS) for (const k of REFORMS) {
    const s = m.status[mk] && m.status[mk][k];
    assert.ok(s, mk + " " + k + ": no status");
    assert.ok(m.statusKeys[s.k], mk + " " + k + ': status "' + s.k + '" is not in the vocabulary');
    assert.ok(s.why && s.why.split(/\s+/).length <= 14 && !/[—–]/.test(s.why), mk + " " + k + ": the reason is a short plain phrase");
    assert.ok((m.cells[mk][k] || []).length >= 2, mk + " " + k + ": a status needs cited bullets under it");
    n++;
  }
  assert.equal(n, 30);
  const used = new Set(MARKETS.flatMap((mk) => REFORMS.map((k) => m.status[mk][k].k)));
  for (const k of Object.keys(m.statusKeys)) assert.ok(used.has(k), 'status "' + k + '" is defined but never used');
});

// A dollar, MW or percent figure in a displayed line must be in the quote it rests on. Durations are left
// out: filings spell them ("one year and six months").
function figuresInQuote(text, quote, where) {
  const q = quote.replace(/,/g, "");
  for (const num of text.match(/\$[\d,]+|\d+(?= MW)|\d+(?=%)/g) || []) {
    const bare = num.replace(/[$,]/g, "");
    assert.ok(q.includes(bare) || (bare === "0" && /zero/i.test(q)), where + ": " + num + " is not in the quote: " + quote.slice(0, 70));
  }
}

test("a figure in a comparison bullet is in the quote under it", () => {
  const m = json("sources/filings/reform-matrix.json").cells;
  let n = 0;
  for (const mk of MARKETS) for (const k of REFORMS) for (const b of m[mk][k]) { figuresInQuote(b.t, b.quote, mk + " " + k); n++; }
  assert.ok(n >= 60, "bullets were checked (" + n + ")");
});

test("every parameter value quotes its reading's page verbatim", () => {
  const p = json("sources/filings/response-parameters.json");
  assert.ok(p.rows.length >= 6, "the parameter table has rows (" + p.rows.length + ")");
  let cells = 0;
  for (const r of p.rows) {
    assert.deepEqual(Object.keys(r.cells), MARKETS, r.key + ": one column per market, in order");
    for (const [mk, xs] of Object.entries(r.cells)) for (const x of xs) {
      assert.ok(x.v && x.v.split(/\s+/).length <= 16 && !/[—–]/.test(x.v), r.key + " " + mk + ": value is a short plain phrase: " + x.v);
      // A three-word quote ("for 15 years") passes a verbatim check without supporting the value.
      assert.ok(norm(x.quote).split(" ").length >= 6, r.key + " " + mk + ": quote too short to support the value: " + x.quote);
      const pg = page(x.slug, x.pg);
      assert.ok(pg, r.key + " " + mk + ": no page " + x.pg + " in " + x.slug);
      assert.ok(pg.includes(norm(x.quote)), r.key + " " + mk + ": quote not on p. " + x.pg + ": " + x.quote.slice(0, 50));
      figuresInQuote(x.v, x.quote, r.key + " " + mk);
      // A limit the filing lets run longer is not a cap: "no more than seven years ... whichever is longer".
      if (/whichever is (?:longer|greater|later)/i.test(x.quote)) assert.ok(/longer|greater|later|at least/i.test(x.v), r.key + " " + mk + ": the value drops the quote's exception: " + x.v);
      cells++;
    }
  }
  assert.ok(cells >= 40, "the table is nearly empty (" + cells + " values)");
});

test("the comparison data on the site carries the status and parameters from their sources", () => {
  const a = json("docs/data/answers.json"), m = json("sources/filings/reform-matrix.json"), p = json("sources/filings/response-parameters.json");
  assert.deepEqual(a.status, m.status);
  assert.deepEqual(a.statusKeys, m.statusKeys);
  assert.deepEqual(a.params, p.rows);
});

test("every filing in the comment corpus has a summary that validates, and the corpus is current", () => {
  const corpus = json("pipeline/filings/comment-corpus.json");
  assert.ok(corpus.length >= 30, "the corpus is not empty (" + corpus.length + ")");
  assert.deepEqual(buildCorpus(), corpus, "comment-corpus.json is stale: run node tools/filing-comments.mjs corpus");
  const res = validateAll(), byAcc = new Map(res.map((r) => [r.acc, r]));
  assert.ok(res.length >= corpus.length, "summaries were checked (" + res.length + ")");
  for (const c of corpus) {
    const r = byAcc.get(c.accession);
    assert.ok(r, c.accession + " (" + c.filer + ") has no summary");
    assert.deepEqual(r.errs, [], c.accession + ": " + r.errs.join("; "));
  }
});

test("the comment roll-up matches its sources, and every quote in it carries a page of its own filing", () => {
  const out = json("docs/data/comment-analysis.json");
  assert.deepEqual(out, JSON.parse(JSON.stringify(buildRollup())), "comment-analysis.json is stale: run node tools/filing-comments.mjs build");
  let quotes = 0, positions = 0;
  const paged = new Map(json("docs/reading/catalog.json").map((c) => [c.slug, c.pages != null]));
  for (const [id, r] of Object.entries(out.rounds)) {
    assert.ok(r.filings.length && r.issues.length, id + " has filings and issues");
    for (const f of r.filings) assert.ok(out.types[f.org_type], id + ": no label for filer type " + f.org_type);
    for (const i of r.issues) for (const p of i.positions) {
      positions++;
      assert.ok(p.quotes.length, id + " " + i.key + " " + p.filer + ": a position with no quote");
      assert.ok(existsSync(new URL("docs/reading/" + p.slug + "/text.html", root)), p.slug + " has no reader page");
      // A filing lodged as plain text has no pages; every other quote carries the page it sits on.
      for (const q of p.quotes) { assert.ok(paged.get(p.slug) ? Number.isInteger(q.pg) && q.pg >= 1 : q.pg == null, p.slug + ": a quote with no page"); quotes++; }
    }
  }
  assert.ok(positions >= 100 && quotes >= 200, "the roll-up is nearly empty (" + positions + " positions, " + quotes + " quotes)");
  // A text filed twice is counted once: the duplicate's positions are not in the issues.
  const dups = Object.values(out.rounds).flatMap((r) => r.filings.filter((f) => f.duplicateOf));
  assert.ok(dups.length >= 1, "the corpus holds a filing lodged twice; none is marked a duplicate");
  for (const d of dups) assert.ok(!Object.values(out.rounds).some((r) => r.issues.some((i) => i.positions.some((p) => p.slug === d.slug))), d.accession + " is a duplicate but still counted");
});

test("the record marks which proceedings have a comment analysis", () => {
  const out = json("docs/data/comment-analysis.json"), rec = read("docs/js/record-data.js");
  const marked = (rec.match(/"ca":\{/g) || []).length;
  assert.equal(marked, Object.keys(out.rounds).length, "record-data.js is stale: run node tools/build-record-data.mjs after the roll-up");
});

// The roll-up check must say how many filings it covers. A check that compared an empty roll-up to an
// empty file used to print "matches" and exit 0.
test("the roll-up check reports its coverage, and each summary file is named for its filing", () => {
  const out = execFileSync(process.execPath, ["tools/filing-comments.mjs", "build", "--check"], { encoding: "utf8" });
  const m = out.match(/^(\d+) of (\d+) filings summarized/m);
  assert.ok(m && +m[1] > 0 && m[1] === m[2], "build --check did not report full coverage: " + out.trim());
  const res = validateAll();
  assert.ok(res.length > 0, "no summaries were validated");
  for (const r of res) assert.equal(r.file, r.acc + ".json", r.file + " holds " + r.acc);
});
