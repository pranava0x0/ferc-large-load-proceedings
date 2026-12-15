// The four sections (Now, Markets, Compare, Record) sit above the seven panels. These checks pin the
// parts that fail silently: a nav link the router does not accept, a Record index entry that leads
// nowhere, and a section bar that hides a pane the router can still select.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(ROOT, "docs", "index.html"), "utf8");
const app = readFileSync(join(ROOT, "docs", "js", "app.js"), "utf8");
const css = readFileSync(join(ROOT, "docs", "css", "styles.css"), "utf8");

const TABS = JSON.parse(app.match(/var TABS = (\[[^\]]+\])/)[1]);
const SECTIONS = JSON.parse(app.match(/var section = "now", SECTIONS = (\[[^\]]+\])/)[1]);
const routable = (hash) => {
  const tab = hash.replace(/^#/, "").split("/")[0];
  return TABS.includes(tab) || SECTIONS.includes(tab);
};

test("the top nav has four links and the router accepts each", () => {
  const nav = html.match(/<nav class="topnav"[\s\S]*?<\/nav>/);
  assert.ok(nav, "no .topnav in index.html");
  const links = [...nav[0].matchAll(/<a href="(#[^"]+)" data-sec="([a-z]+)"/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(links.map((l) => l[1]), ["now", "markets", "compare", "record"]);
  for (const [href] of links) assert.ok(routable(href), `${href} is not a route`);
});

test("every Record index entry leads to a route or a file that exists", () => {
  const panel = html.match(/<section class="panel" id="panel-record"[\s\S]*?<\/section>/);
  assert.ok(panel, "no #panel-record in index.html");
  const hrefs = [...panel[0].matchAll(/<li><a href="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(hrefs.length >= 6, `only ${hrefs.length} Record entries`);
  for (const h of hrefs) {
    if (h.startsWith("#")) assert.ok(routable(h), `${h} is not a route`);
    else assert.ok(existsSync(join(ROOT, "docs", h, "index.html")), `${h} has no index.html`);
  }
  // The bar under Record hides two tab buttons, so the index has to reach every other panel.
  const hidden = ["overview", "filings"];
  for (const t of TABS.filter((x) => !hidden.includes(x))) assert.ok(hrefs.includes("#" + t), `Record index has no link to #${t}`);
  for (const t of hidden) assert.match(css, new RegExp(`\\.tabs #tab-${t}\\b`), `#tab-${t} should be hidden in the Record bar`);
});

test("each filings pane belongs to exactly one section", () => {
  const panes = [...app.match(/filings: (\[\["compare"[\s\S]*?\]\]),\n/)[1].matchAll(/\["([a-z]+)", "/g)].map((m) => m[1]);
  assert.ok(panes.length >= 9, `only ${panes.length} filings panes`);
  // Mirrors paneSection(): "other" is Record, the comparison panes are Compare, the rest are markets.
  const compare = ["compare", "mw"];
  for (const k of compare) assert.ok(panes.includes(k), `no ${k} pane`);
  assert.ok(panes.includes("other"), "no other pane");
  for (const k of compare.concat("other")) assert.match(css, new RegExp(`#st-filings-${k}\\b`), `no section rule names #st-filings-${k}`);
  assert.match(app, /function paneSection\(k\) \{ return isMarketPane\(k\) \? "markets" : k === "other" \? "record" : "compare"; \}/);
});

test("old addresses still resolve", () => {
  assert.match(app, /tab === "overview" && \/\^reform\\\/\[a-z\]\+\$\/\.test\(rest \|\| ""\)\) tab = "compare"/, "#overview/reform/<key> redirects to Compare");
  assert.match(app, /id="xwalk"/, "the reform rows are rendered somewhere");
});

// The footer sitemap, llms.txt and the docket pages each repeat the four sections outside the app.
// A link the router does not accept there fails silently, so each copy is read back and resolved.
const FG_MARKETS = [...app.match(/var FG_MARKETS = (\[\[[\s\S]*?\]\]);/)[1].matchAll(/\["([a-z]+)", "/g)].map((m) => m[1]).filter((k) => k !== "other");
const resolves = (hash) => {
  const [tab, rest] = hash.replace(/^#/, "").split(/\/(.*)/);
  if (tab === "markets") return !rest || FG_MARKETS.includes(rest);
  if (tab === "compare") return !rest || rest === "mw";
  if (tab === "record") return !rest || rest === "other";
  return TABS.includes(tab);
};

test("the footer sitemap names the four sections and reaches every market and panel", async () => {
  const { loadData, marketSlug } = await import("../tools/build-llms.mjs");
  const D = loadData();
  const map = html.match(/<nav class="sitemap"[\s\S]*?<\/nav>/);
  assert.ok(map, "no .sitemap in index.html");
  const hrefs = [...map[0].matchAll(/<a href="([^"]+)"/g)].map((m) => m[1]);
  const top = [...map[0].matchAll(/<li><a href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(top, ["#overview", "#markets", "#compare", "#record"]);
  for (const h of hrefs) {
    if (h.startsWith("#")) assert.ok(resolves(h), `${h} is not a route`);
    else assert.ok(existsSync(join(ROOT, "docs", h, "index.html")), `${h} has no index.html`);
  }
  assert.equal(D.dockets.length, FG_MARKETS.length, "one market pane per show cause order");
  for (const d of D.dockets) {
    assert.ok(FG_MARKETS.includes(marketSlug(d)), `${d.rto} has no market pane named ${marketSlug(d)}`);
    assert.ok(hrefs.includes("#markets/" + marketSlug(d)), `footer has no link to ${d.rto}`);
  }
  for (const t of TABS.filter((x) => x !== "filings")) assert.ok(hrefs.includes("#" + t), `footer has no link to #${t}`);
  assert.doesNotMatch(map[0], /\btabs?\b/i, "the footer still talks about tabs");
});

test("llms.txt lists the four sections with links the router accepts", async () => {
  const { loadData, buildLlmsTxt } = await import("../tools/build-llms.mjs");
  const D = loadData();
  const SITE = "https://pranava0x0.github.io/ferc-large-load-proceedings/";
  const read = buildLlmsTxt(D).split("## Read the site\n")[1];
  assert.ok(read, "llms.txt has no Read the site section");
  const lines = read.trim().split("\n");
  assert.deepEqual(lines.map((l) => l.match(/^- \[([^\]]+)\]/)[1]), ["Now", "Markets", "Compare", "Record"]);
  const hashes = [...read.matchAll(/\]\(([^)]+)\)/g)].map((m) => m[1]);
  assert.ok(hashes.length >= 4 + D.dockets.length, `only ${hashes.length} links`);
  for (const u of hashes) {
    assert.ok(u.startsWith(SITE), `${u} leaves the site`);
    const rel = u.slice(SITE.length);
    if (rel.startsWith("#")) assert.ok(resolves(rel), `${rel} is not a route`);
    else assert.ok(existsSync(join(ROOT, "docs", rel, "index.html")), `${rel} has no index.html`);
  }
  assert.doesNotMatch(read, /\btabs?\b/i, "llms.txt still sends readers to a tab");
});

test("every docket page carries the app's four section links", async () => {
  const { loadData, allDockets, slugFor, siteNav } = await import("../tools/build-docket-pages.mjs");
  const appNav = [...html.match(/<nav class="topnav"[\s\S]*?<\/nav>/)[0].matchAll(/<a href="(#[^"]+)"[^>]*>([^<]+)</g)].map((m) => [m[1], m[2]]);
  assert.equal(appNav.length, 4);
  assert.equal([...siteNav().matchAll(/<a /g)].length, 4);
  const pages = allDockets(loadData());
  assert.ok(pages.length >= 7, `only ${pages.length} docket pages`);
  for (const d of pages) {
    const page = readFileSync(join(ROOT, "docs", "dockets", slugFor(d), "index.html"), "utf8");
    const nav = page.match(/<nav class="topnav"[\s\S]*?<\/nav>/);
    assert.ok(nav, `${slugFor(d)} has no .topnav`);
    const links = [...nav[0].matchAll(/<a href="\.\.\/\.\.\/(#[^"]+)">([^<]+)</g)].map((m) => [m[1], m[2]]);
    assert.deepEqual(links, appNav, `${slugFor(d)} nav differs from the app's`);
    assert.equal([...page.matchAll(/<h1[ >]/g)].length, 1, `${slugFor(d)} needs exactly one h1`);
    assert.match(page, /<h1 class="dk-h1">[^<]*Docket /, `${slugFor(d)} h1 is not the docket title`);
    // "PJM Interconnection, L.L.C." ends in its own period; the line under the title once read "L.L.C.. 195".
    const sub = (page.match(/<p class="dk-sub">([^<]*)/) || [])[1];
    assert.ok(sub, `${slugFor(d)} has no line under its title`);
    assert.doesNotMatch(sub, /\.\./, `${slugFor(d)}: doubled period in "${sub}"`);
  }
  for (const cls of ["masthead-home", "dk-h1", "sitemap-sub"]) assert.ok(css.includes("." + cls), `no .${cls} rule in styles.css`);
});

test("Compare opens on the spotlight, drawn once, closed and without a card", () => {
  // build-seo.mjs and build-llms.mjs bake D.meta.spotlight, so the app has to draw it somewhere.
  assert.match(app, /class="cmp-sec" aria-labelledby="cmp-h">' \+ spotlightBrief\(\)/, "the Compare section does not open with spotlightBrief()");
  assert.equal(app.match(/spotlightBrief\(\)/g).length, 2, "spotlightBrief() should be defined once and called once");
  const fn = app.match(/function spotlightBrief\(\) \{[\s\S]*?\n  \}/);
  assert.ok(fn, "no spotlightBrief() in app.js");
  assert.match(fn[0], /D\.meta\.spotlight/);
  assert.match(fn[0], /#filings\//, "spotlight links should open the document in its proceeding");
  // Drawn open, the answer pushed the comparison table down and failed tools/nav-budget.mjs.
  assert.match(fn[0], /<details class="filing-brief">/, "the brief is a disclosure");
  assert.doesNotMatch(fn[0], /<details[^>]* open/, "the brief starts closed");
  assert.match(css, /\.filing-brief:not\(\[open\]\) > :not\(summary\) \{ display: none; \}/, "a closed brief must hide its flex link row");
  const rules = css.match(/^\.filing-brief \{[^}]*\}/gm) || [];
  assert.equal(rules.length, 1, "one base .filing-brief rule; four overlapping ones were folded into it");
  assert.doesNotMatch(rules[0], /background|border-radius|border-left/, "the brief is closed by a hairline and has no card");
});

test("a filter or a toggle never writes the bare #filings address", () => {
  // The bare address reloads onto Compare, whichever market the reader was on.
  assert.doesNotMatch(app, /replaceState\(null, "", "#filings"/, "use filingsAddr() or filingsHash()");
  assert.ok((app.match(/replaceState\(null, "", filingsAddr\(\)\)/g) || []).length >= 5, "filter writes go through filingsAddr()");
});

test("the ledger drops a withdrawn filing and keeps one that offers withdrawal service", () => {
  const re = new RegExp(app.match(/var live = rows\.filter\(function \(r\) \{ return r\.doc && !\/([^/]+)\/i\.test\(r\.what\)/)[1], "i");
  const data = readFileSync(join(ROOT, "docs", "js", "data.js"), "utf8");
  const what = (docket) => data.match(new RegExp('docket: "' + docket + '", what: "([^"]+)"'))[1];
  assert.ok(re.test(what("ER27-506")), "CAISO's first filing was withdrawn: " + what("ER27-506"));
  assert.ok(!re.test(what("ER27-517")), "NYISO's filing is live: " + what("ER27-517"));
});

test("a filter is shown under Markets, where its controls are drawn", () => {
  assert.match(app, /panel\.classList\.toggle\("fg-filtering", active\);\n[^\n]*\n[^\n]*\n\s+if \(!panel\.hidden\) setSection\(active \? "markets"/);
  assert.match(css, /body\[data-section="markets"\] #panel-filings:not\(\.fg-themed\) \.fg-themes \{ display: none; \}/);
});

test("a route left before its data loads is not replayed later", () => {
  // Found in review of PR 53: both were set by one route and consumed after the reader had gone elsewhere.
  const go = app.slice(app.indexOf("function goTab(tab, rest, focus) {"));
  assert.match(go.slice(0, 120), /xwPending = null;/, "goTab() drops a pending reform row before routing");
  assert.match(app, /if \(xwPending\) \{[^\n]*subtabPick\.filings === "compare"\) openAt\(/, "the row opens only while Compare is showing");
  const rec = app.slice(app.indexOf("function showRecord() {"), app.indexOf("function activate(name, focus) {"));
  assert.match(rec, /if \(!rendered\.comments\) pendingCommentsRoute = null;/, "showRecord() drops a pending Comments route");
});

test("Now's helpers are declared at the top level of the app, not inside another function", () => {
  // A merge once left newsFold() nested in marketHead(); renderOverview() threw and the home page was empty.
  for (const fn of ["ledger", "marketHead", "newsFold", "fpStory", "fpQuote", "fpCite", "stageTrack", "marketState"]) {
    assert.match(app, new RegExp("\\n  function " + fn + "\\("), fn + "() is declared at the IIFE's own indent");
  }
  assert.match(app, /newsFold\(\) \+/, "renderOverview() draws the news fold");
});
