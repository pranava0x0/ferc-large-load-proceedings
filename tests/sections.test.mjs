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
