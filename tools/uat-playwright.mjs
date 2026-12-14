// Headless UAT sweep: the REFRESH.md console check, run at two viewports, plus measured reader depth.
//
//   python3 -m http.server 8131 --directory docs &      # serve first; 127.0.0.1, never localhost
//   node tools/uat-playwright.mjs                        # tables to stdout, exit 1 on any failure
//   node tools/uat-playwright.mjs --base URL --out DIR   # default base http://127.0.0.1:8131/
//   node tools/uat-playwright.mjs --json                 # the full result object on stdout instead
//
// Needs only `playwright` (resolved from Node's global path; the repo stays dependency-free). Writes
// one screenshot per viewport (the Now page above the fold) plus results.json to --out
// (default: <os tmpdir>/ferc-uat), so no binary lands in the repo.
//
// The site has four sections in the masthead (Now, Markets, Compare, Record) over seven panels. The sweep
// routes to every panel, every Comments sub-tab, every section address (each market in the home ledger,
// #compare, #compare/mw, #record, #record/other) and every docket page in sitemap.xml.
//
// What fails the run (exit 1): a panel, sub-tab or section address that never rendered (no panel, empty
// text, the route did not select it, or the masthead marks another section), the words "undefined"/"NaN"
// in rendered text or in an href/aria-label/title (a title that repeats a sentence from the data is
// excused), horizontal overflow, a docket page whose four section links differ from the app's, any console
// error or uncaught page error, any failed or >=400 request, and a reader goal whose target cannot be
// found or never comes into view. Every check reports how many things it looked at, and an empty set is a
// failure, never a pass.
//
// Interaction depth, per reader goal, from a fresh load of the Now page (base URL, no hash):
//   clicks  taps on real elements, each preceded by the scroll needed to bring that element into view
//   typed   keyboard entries (one per field filled)
//   hswipe  horizontal swipes inside an overflow-x container (the bar under Record at 375px)
//   scroll  total vertical scroll, in viewport heights, measured from window.scrollY before/after
// "In view" means the element's top edge sits below the bar under Record when it is stuck, and its first min(h, 40) px are
// above the viewport bottom, read from getBoundingClientRect after every step. Each goal has candidate
// paths; the reported one minimises clicks + typed + hswipe + scroll (one viewport of scroll costs the
// same as one tap). Clicks are dispatched with el.click() AFTER the measured scroll, so Playwright's own
// auto-scroll never hides a scroll the reader would have had to do.
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const require = createRequire(import.meta.url);
const { chromium } = require("playwright");

const argv = process.argv.slice(2);
const arg = (name, def) => { const i = argv.indexOf(name); return i >= 0 && argv[i + 1] ? argv[i + 1] : def; };
const BASE = arg("--base", "http://127.0.0.1:8131/");
const OUT = resolve(arg("--out", join(tmpdir(), "ferc-uat")));
const JSON_OUT = argv.includes("--json");
const WAIT = 700;


const EXPECTED_TABS = ["overview", "dockets", "filings", "timeline", "comments", "news", "commissioners"];
const EXPECTED_SECTIONS = ["now", "markets", "compare", "record"];
// The section the masthead should mark for each panel's own address.
// A bare #filings opens the first pane, which is the comparison.
const TAB_SECTION = { overview: "now", filings: "compare" };
const VIEWPORTS = [
  { name: "mobile", width: 375, height: 812, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: "tablet", width: 768, height: 1024, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  { name: "desktop", width: 1280, height: 800, isMobile: false, hasTouch: false, deviceScaleFactor: 1 },
];

// ---- reader goals: candidate paths, each a list of steps and a target resolver (page-side source) ----
// Step kinds: { click: <resolver> }, { open: <resolver of a <details>> } (taps its summary only when
// closed), { type: <resolver>, text }. A resolver is a JS expression evaluated in the page that yields an
// Element or null. `label` is what the report prints for the step.
const Q = (sel) => `document.querySelector(${JSON.stringify(sel)})`;
// First match a reader can see. The filings panel keeps every market's pane in the DOM, so the first match
// in document order is often inside a pane that is not showing.
const V = (sel) => `__vis(${JSON.stringify(sel)})`;
// The steps a reader repeats: a section in the masthead, an operator in the home ledger, an entry in the
// Record index, a button in the bar under Record.
const SEC = (s) => ({ label: s[0].toUpperCase() + s.slice(1), click: Q(`.topnav a[data-sec="${s}"]`) });
const LEDGER = (m, name) => ({ label: `ledger: ${name}`, click: Q(`#panel-overview .lg-op[href="#markets/${m}"]`) });
const INDEX = (hash, name) => ({ label: `Record index: ${name}`, click: Q(`#panel-record .rec-index a[href="${hash}"]`) });
const BAR = (t, name) => ({ label: `Record bar: ${name}`, click: Q(`#tab-${t}`) });
const GOALS = [
  { id: "a", goal: "Where each operator stands (stage of every show cause proceeding)", candidates: [
    { steps: [], target: Q("#panel-overview .lg-row .lg-stage"), note: "home ledger" },
  ] },
  { id: "b", goal: "Next deadline", candidates: [
    { steps: [], target: Q("#panel-overview .lg-row .lg-date"), note: "first ledger row with a date" },
    { steps: [], target: Q("#panel-overview .now-next li"), note: "Deadlines list" },
  ] },
  { id: "c", goal: "Filing matrix (procedural board, what has been filed)", candidates: [
    { steps: [{ label: "open 'The 60-day clock'", open: "__accWith('#fm-h')" }], target: Q("#fm-h") },
    { steps: [SEC("record"), INDEX("#overview/clock", "The 60-day clock")], target: Q("#fm-h"), note: "Record index" },
  ] },
  { id: "d", goal: "Commissioner June 18 statements", candidates: [
    { steps: [SEC("record"), INDEX("#commissioners", "Commissioners"), { label: "sub-tab June 18 statements", click: Q("#st-commissioners-june") }], target: V(".commish-list .commish-rowcard") },
    { steps: [SEC("record"), BAR("dockets", "Orders"), { label: "sub-tab Dockets", click: Q("#st-dockets-dockets") }, { label: "open the EL26-67 card", open: "__docket('EL26-67')" },
      { label: "open its commissioner block", open: "(__docket('EL26-67')||document).querySelector('details.dcom')" }],
      target: "(__docket('EL26-67')||document).querySelector('details.dcom[open] .commish-row')" },
  ] },
  { id: "e", goal: "Newest timeline event (latest dated on or before today)", candidates: [
    { steps: [SEC("record"), INDEX("#timeline", "Timeline"), { label: "sub-tab So far", click: Q("#st-timeline-sofar") }], target: "__newestEvent()" },
    { steps: [SEC("record"), INDEX("#timeline", "Timeline")], target: "__newestEvent()", note: "dated today, so it is still under Ahead" },
  ] },
  { id: "f", goal: "EL26-67 order PDF link", candidates: [
    { steps: [LEDGER("pjm", "PJM"), { label: "What it required", click: Q('#stp-filings-pjm .mk-head a[href^="#dockets/"]') }],
      target: `(__docket('EL26-67')||document).querySelector('.order-link')`, note: "market summary opens the card" },
    { steps: [SEC("record"), INDEX("#dockets", "Show cause orders"), { label: "sub-tab Dockets", click: Q("#st-dockets-dockets") }, { label: "open the EL26-67 card", open: "__docket('EL26-67')" }],
      target: `(__docket('EL26-67')||document).querySelector('.order-link')` },
  ] },
  { id: "g", goal: "Comments by-issue policy map", candidates: [
    { steps: [SEC("record"), INDEX("#comments", "ANOPR comments"), { label: "sub-tab By issue", click: Q("#cmsub-issue") }], target: Q("#cmsec-issue .cm-pm-landing") },
    { steps: [SEC("record"), INDEX("#comments", "ANOPR comments"), { label: "policy-map promo card", click: Q(".cm-pm-promo") }], target: Q("#cmsec-issue .cm-pm-landing") },
    { steps: [{ label: "open 'The 60-day clock'", open: "__accWith('#fm-h')" }, { label: "procedural board 'record issues' link", click: Q("#panel-overview a.proc-lands") }], target: Q("#cmsec-issue .cm-pm-landing") },
  ] },
  { id: "h", goal: "A comment by organisation, found by name (Constellation)", candidates: [
    { steps: [SEC("record"), INDEX("#comments", "ANOPR comments"), { label: "tap 'Find a commenter'", click: Q("#cm-find") }, { label: "type 'Constellation'", type: Q("#cm-find"), text: "Constellation" }],
      target: `[...document.querySelectorAll('#panel-comments .cm-row:not([hidden])')].find(r=>r.offsetParent!==null&&/Constellation/i.test(r.querySelector('.cm-row-org')?.textContent||''))||null` },
  ] },
  { id: "i", goal: "Latest news / Discourse quote", candidates: [
    { steps: [SEC("record"), INDEX("#news", "Discourse"), { label: "By date", click: Q('.dx-views .who-chip[data-view="date"]') }], target: Q("#dx-view .dx") },
  ] },
  { id: "j", goal: "Newest spoken commissioner quote (video, timestamped)", candidates: [
    { steps: [SEC("record"), INDEX("#commissioners", "Commissioners")], target: V("#panel-commissioners .appear .sq") },
  ] },
  { id: "k", goal: "Everything one commissioner (Rosner) said on video", candidates: [
    { steps: [SEC("record"), INDEX("#commissioners", "Commissioners"), { label: "chip Rosner", click: Q('.who-chip[data-who="rosner"]') }],
      target: Q('#panel-commissioners .appear:not([hidden]) .sq[data-who="rosner"]:not([hidden])') },
  ] },
  { id: "l", goal: "Contents (chapter list) of the Oct 21 reliability conference video", candidates: [
    { steps: [SEC("record"), INDEX("#commissioners", "Commissioners"), { label: "open its Contents", open: "__vtoc('e-LMMOKOhcc')" }],
      target: "(__vtoc('e-LMMOKOhcc')||document).querySelector('ol li')" },
  ] },
  { id: "m", goal: "A protest's position in MISO LARS (Google), with its page", candidates: [
    { steps: [LEDGER("miso", "MISO"), { label: "open MISO LARS", open: Q("#fg-miso-lars") }, { label: "open Google's protest", open: Q("#fd-protest-er27-25-google") }],
      target: Q("#fd-protest-er27-25-google .pts .pq-pg") },
    { steps: [SEC("markets"), { label: "tap the document filter", click: Q("#fg-q") }, { label: "type 'Google LARS'", type: Q("#fg-q"), text: "Google LARS" }, { label: "open Google's protest", open: Q("#fd-protest-er27-25-google") }],
      target: Q("#fd-protest-er27-25-google .pts .pq-pg"), note: "found by search" },
  ] },
  { id: "n", goal: "What FERC held in the Oct 9 Large Load order (first holding)", candidates: [
    { steps: [LEDGER("pjm", "PJM"), { label: "open PJM Large Load registry", open: Q("#fg-pjm-large-load-definition") }, { label: "open FERC's order", open: Q("#fd-order-er26-3515-pjm-large-load") }],
      target: Q("#fd-order-er26-3515-pjm-large-load .pts li") },
  ] },
  { id: "o", goal: "What PJM proposed on Nov 16", candidates: [
    { steps: [LEDGER("pjm", "PJM")], target: Q("#stp-filings-pjm .mk-head .mk-dl"), note: "market summary: ordered, proposed, next" },
    { steps: [], target: Q('#panel-overview .lg-row:has(.lg-op[href="#markets/pjm"]) .lg-what'), note: "one line in the ledger row" },
  ] },
  { id: "p", goal: "PJM’s Nov 16 filing with a page citation", candidates: [
    { steps: [SEC("compare"), { label: "open the spotlight", open: Q("details.filing-brief") }, { label: "spotlight: PJM", click: Q('.filing-brief .fb-links a[href="#filings/pjm-large-load/filing-er27-531-pjm-large-loads"]') }],
      target: Q("#fd-filing-er27-531-pjm-large-loads .pq-pg"), note: "the spotlight link opens the filing in its proceeding" },
    { steps: [LEDGER("pjm", "PJM"), { label: "open PJM large loads", open: Q("#fg-pjm-large-load") }, { label: "open PJM's filing", open: Q("#fd-filing-er27-531-pjm-large-loads") }],
      target: Q("#fd-filing-er27-531-pjm-large-loads .pq-pg") },
  ] },
  { id: "p2", goal: "ISO-NE’s Nov 13 filing with a page citation", candidates: [
    { steps: [LEDGER("isone", "ISO-NE"), { label: "open its proceeding", open: `(${Q("#fd-filing-er27-484-isone-large-loads")}||document.body).closest('details.fgroup')` },
      { label: "open ISO-NE's filing", open: Q("#fd-filing-er27-484-isone-large-loads") }],
      target: Q("#fd-filing-er27-484-isone-large-loads .pq-pg") },
  ] },
  { id: "x", goal: "How PJM answered the June order on who pays (quote with page)", candidates: [
    { steps: [SEC("compare")], target: Q("#panel-filings .xw-t tbody tr:nth-child(2) td a"), note: "reform by market table" },
    { steps: [SEC("compare"), { label: "open 'Who pays'", open: Q("#xw-cost") }], target: Q("#xw-cost .xw-ans .xw-q a"), note: "reform rows" },
  ] },
  { id: "y", goal: "What DOE's ANOPR proposed on flexible service", candidates: [
    { steps: [SEC("compare"), { label: "open 'Flexible service'", open: Q("#xw-flex") }], target: Q("#xw-flex .xw-doe li") },
    { steps: [SEC("record"), BAR("dockets", "Orders"), { label: "sub-tab Five reforms", click: Q("#st-dockets-reforms") }, { label: "open the five reforms", open: "__accWith('.cat-doe')" },
      { label: "open the flexible-service card", open: "__catWith('Flexible')" }], target: "(__catWith('Flexible')||document).querySelector('.cat-doe li')", note: "Orders, five reforms" },
  ] },
  { id: "z", goal: "Megawatt figures in the filings", candidates: [
    { steps: [SEC("compare"), { label: "sub-tab Megawatts", click: Q("#st-filings-mw") }], target: Q("#stp-filings-mw .fc-sec") },
  ] },
  { id: "r", goal: "How a filing connects to the June orders (the order directive it bears on)", candidates: [
    { steps: [LEDGER("miso", "MISO"), { label: "open MISO LARS", open: Q("#fg-miso-lars") }, { label: "open MISO's LARS filing", open: Q("#fd-filing-er27-25-miso-lars") }],
      target: Q("#fd-filing-er27-25-miso-lars .fd-link .oa") },
  ] },
  { id: "s", goal: "Every filing on one theme (who pays for upgrades)", candidates: [
    { steps: [SEC("record"), INDEX("#record/other", "Other proceedings"), { label: "theme chip", click: Q('.th-chips .who-chip[data-theme="cost"]') }], target: V(".fdoc:not([hidden])") },
  ] },
  { id: "t", goal: "What the orders require, by reform and operator", candidates: [
    { steps: [SEC("record"), INDEX("#dockets", "Show cause orders")], target: V(".om-chips a") },
  ] },
  { id: "q", goal: "What Valley Electric asked FERC for", candidates: [
    { steps: [LEDGER("caiso", "CAISO"), { label: "open its proceeding", open: `(${Q("#fd-motion-el26-71-valley-electric-rescind")}||document.body).closest('details.fgroup')` },
      { label: "open the motion", open: Q("#fd-motion-el26-71-valley-electric-rescind") }], target: Q("#fd-motion-el26-71-valley-electric-rescind .fd-sum") },
    { steps: [SEC("markets"), { label: "tap the document filter", click: Q("#fg-q") }, { label: "type 'Valley Electric'", type: Q("#fg-q"), text: "Valley Electric" }],
      target: V('.fdoc:not([hidden])[id*="valley-electric"] .fd-tease'), note: "summary shows on the closed row" },
  ] },
  { id: "u", goal: "What one filer said, found by name (Google)", candidates: [
    { steps: [SEC("markets"), { label: "tap the document filter", click: Q("#fg-q") }, { label: "type 'google'", type: Q("#fg-q"), text: "google" }],
      target: V(".fdoc:not([hidden]) .fd-tease"), note: "summary shows on the closed row" },
  ] },
  { id: "w", goal: "A proceeding with one document (Duke NITSA), read", candidates: [
    { steps: [SEC("record"), INDEX("#record/other", "Other proceedings"), { label: "open the proceeding", open: Q("#fg-duke-nitsa") }],
      target: Q("#fg-duke-nitsa .fdoc[open] .fd-sum"), note: "its only document opens with it" },
  ] },
];

// Page-side helpers the resolvers above call. Installed on every page before any script runs.
const HELPERS = `
window.__vis = (sel) => [...document.querySelectorAll(sel)].find(e => e.offsetParent !== null) || null;
window.__docket = (id) => [...document.querySelectorAll('#panel-dockets details.docket')].find(d => d.querySelector('summary')?.textContent.includes(id) || d.textContent.includes(id + '-000')) || null;
window.__vtoc = (id) => [...document.querySelectorAll('#panel-commissioners .appear')].find(a => a.querySelector('a[href*="' + id + '"]'))?.querySelector('details.vtoc') || null;
window.__tenetBy = (g, filer) => [...document.querySelectorAll('#fg-' + g + ' .tenet:not([hidden])')].find(t => [...t.querySelectorAll('.tq-cite')].some(c => c.textContent.startsWith(filer))) || null;
window.__catWith = (word) => [...document.querySelectorAll('#panel-dockets details.cat')].find(d => d.querySelector('.cat-title')?.textContent.includes(word)) || null;
window.__accWith = (sel) => [...document.querySelectorAll('details.acc')].find(d => d.querySelector(sel) && d.offsetParent !== null) || null;
// The reader's own date, as the app reads it. toISOString() is UTC and names tomorrow on a US evening.
window.__newestIdx = () => { const D = window.FERC_DATA, n = new Date(), today = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); let best = -1;
  (D.timeline || []).forEach((e, i) => { const iso = String(e.iso || '').slice(0, 10); if (iso && iso <= today && (best < 0 || iso >= String(D.timeline[best].iso).slice(0, 10))) best = i; }); return best; };
window.__newestEvent = () => { const i = __newestIdx(); if (i < 0) return null; const iso = String(window.FERC_DATA.timeline[i].iso); return document.getElementById('tl-' + iso); };
window.__newestTrackLink = () => { const i = __newestIdx(); const t = i < 0 ? null : window.FERC_DATA.timeline[i].track; return t ? document.querySelector('.stand-link[href="#timeline/track/' + t + '"]') : null; };
window.__latestQuoteText = () => { const D = window.FERC_DATA; let best = null;
  (D.voiceThemes || []).forEach(t => (t.quotes || []).forEach(q => { const s = D.SOURCES[q.src] || {}; const d = s.published || s.captured || '';
    if (!best || d > best.d) best = { d, q: q.q }; })); return best; };
window.__latestQuote = () => { const b = __latestQuoteText(); if (!b) return null;
  return [...document.querySelectorAll('#panel-news blockquote')].find(x => x.textContent.includes(b.q.slice(0, 40))) || null; };
`;

// ---------------------------------------------------------------------------------------------------
const failures = [];
const fail = (vp, area, msg) => failures.push({ viewport: vp, area, msg });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch() {
  // Prefer the installed stable channel; a supplied Chrome path uses the same sandbox settings.
  const executable = process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : { channel: "chrome" };
  return chromium.launch({ ...executable, chromiumSandbox: true });
}

function watch(page, sink) {
  page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") sink.console.push({ type: m.type(), text: m.text() }); });
  page.on("pageerror", (e) => sink.console.push({ type: "pageerror", text: String(e.message || e) }));
  page.on("requestfailed", (r) => sink.failedRequests.push({ url: r.url(), reason: r.failure()?.errorText || "failed" }));
  page.on("response", (r) => { sink.responses++; if (r.status() >= 400) sink.failedRequests.push({ url: r.url(), reason: "HTTP " + r.status() }); });
}

async function freshPage(browser, vp, sink) {
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, isMobile: vp.isMobile, hasTouch: vp.hasTouch, deviceScaleFactor: vp.deviceScaleFactor });
  await ctx.addInitScript(HELPERS);
  const page = await ctx.newPage();
  watch(page, sink);
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForFunction(() => (document.getElementById("panel-overview")?.innerText || "").length > 0, null, { timeout: 10000 });
  await sleep(WAIT);
  return { ctx, page };
}

// ---- 1. panel sweep + performance ----
async function sweep(browser, vp, sink) {
  const { ctx, page } = await freshPage(browser, vp, sink);
  const perf = await page.evaluate(() => {
    const nav = performance.getEntriesByType("navigation")[0];
    const res = performance.getEntriesByType("resource").map((r) => ({ name: r.name.replace(location.origin, ""), type: r.initiatorType, transferSize: r.transferSize, bodySize: r.encodedBodySize }));
    const total = (nav ? nav.transferSize : 0) + res.reduce((a, r) => a + r.transferSize, 0);
    return { loadMs: nav ? Math.round(nav.loadEventEnd - nav.startTime) : null, dclMs: nav ? Math.round(nav.domContentLoadedEventEnd - nav.startTime) : null,
      documentBytes: nav ? nav.transferSize : null, resources: res, totalBytes: total, requests: 1 + res.length, domNodes: document.getElementsByTagName("*").length };
  });
  mkdirSync(OUT, { recursive: true });
  await page.screenshot({ path: join(OUT, `overview-${vp.width}x${vp.height}.png`) });

  const tabs = await page.$$eval('.tabs [role="tab"][data-tab]', (els) => els.map((e) => e.getAttribute("data-tab")));
  if (!tabs.length) fail(vp.name, "tabs", "no tabs found in the tablist");
  for (const t of EXPECTED_TABS) if (!tabs.includes(t)) fail(vp.name, "tabs", `expected tab #${t} missing from the tablist`);

  const secs = await page.$$eval(".topnav a[data-sec]", (els) => els.map((e) => e.getAttribute("data-sec")));
  if (JSON.stringify(secs) !== JSON.stringify(EXPECTED_SECTIONS)) fail(vp.name, "sections", `masthead sections are [${secs}], expected [${EXPECTED_SECTIONS}]`);

  const views = [];
  for (const t of tabs) views.push({ tab: t, hash: "#" + t, sel: "#panel-" + t, section: TAB_SECTION[t] || "record" });
  // Section addresses. The markets come from the home ledger, so a seventh operator is swept without an edit here.
  const markets = await page.$$eval("#panel-overview .lg-op", (els) => els.map((e) => (e.getAttribute("href") || "").replace("#markets/", "")));
  if (markets.length < 6) fail(vp.name, "sections", `the home ledger links ${markets.length} markets, expected 6`);
  for (const m of markets) views.push({ name: "markets/" + m, hash: "#markets/" + m, sel: "#stp-filings-" + m, section: "markets" });
  views.push({ name: "compare", hash: "#compare", sel: "#stp-filings-compare", section: "compare" },
    { name: "compare/mw", hash: "#compare/mw", sel: "#stp-filings-mw", section: "compare" },
    { name: "record", hash: "#record", sel: "#panel-record", section: "record" },
    { name: "record/other", hash: "#record/other", sel: "#stp-filings-other", section: "record" });
  if (tabs.includes("comments")) {
    const subs = await page.evaluate(() => (window.CommentsRoute && window.CommentsRoute.SUBS) || []);
    if (!subs.length) fail(vp.name, "comments", "CommentsRoute.SUBS is empty: no sub-tabs to check");
    for (const s of subs) views.push({ tab: "comments", sub: s, hash: "#comments/" + s, sel: "#cmsec-" + s, section: "record" });
  }
  const panels = [];
  for (const v of views) {
    await page.evaluate((h) => { location.hash = h; }, v.hash);
    await sleep(WAIT);
    const m = await page.evaluate(({ sel, tab, sub }) => {
      const p = document.querySelector(sel);
      const tabSel = tab ? document.getElementById("tab-" + tab)?.getAttribute("aria-selected") === "true" : true;
      const section = document.body.getAttribute("data-section");
      const navSec = document.querySelector('.topnav a[aria-current="page"]')?.getAttribute("data-sec") || null;
      // A title can repeat a sentence from the data that uses the word ("three undefined terms"). That is
      // prose, so a hit is excused only when its surrounding words appear verbatim in the data.
      const src = JSON.stringify(window.FERC_DATA || {}) + JSON.stringify(window.FERC_RECORD || {});
      const authored = (val) => [...val.matchAll(/\b(undefined|NaN)\b/g)].every((x) => {
        const ctx = val.slice(Math.max(0, x.index - 12), x.index + x[0].length + 12);
        return ctx.length > x[0].length + 8 && src.includes(ctx);
      });
      const subSel = sub ? document.getElementById("cmsub-" + sub)?.getAttribute("aria-selected") === "true" : true;
      if (!p) return { missing: true, tabSel, subSel, section, navSec };
      const text = p.innerText || "";
      const holes = [];
      p.querySelectorAll("[href],[aria-label],[title]").forEach((el) => ["href", "aria-label", "title"].forEach((a) => {
        const val = el.getAttribute(a); if (val && /\b(undefined|NaN)\b/.test(val) && !(a !== "href" && authored(val))) holes.push(a + "=" + val.slice(0, 80));
      }));
      const de = document.documentElement;
      // The spotlight brief belongs to Compare alone, with one link per entry in D.meta.spotlight.links,
      // each naming a document the filings panel holds.
      const fb = document.querySelector(".filing-brief"), fbLinks = fb ? [...fb.querySelectorAll(".fb-links a")] : [];
      const brief = { shown: !!(fb && fb.getClientRects().length), links: fbLinks.length,
        want: ((window.FERC_DATA.meta || {}).spotlight || { links: [] }).links.length,
        dead: fbLinks.map((a) => a.getAttribute("href") || "").filter((h) => { const d = h.split("/")[2]; return !d || !document.getElementById("fd-" + d); }) };
      return { missing: false, tabSel, subSel, section, navSec, brief, hidden: p.hidden || p.offsetParent === null, len: text.length,
        undef: /\bundefined\b/.test(text), nan: /\bNaN\b/.test(text), attrHoles: holes, overflowX: de.scrollWidth - de.clientWidth,
        nodes: p.getElementsByTagName("*").length, docNodes: document.getElementsByTagName("*").length,
        heightVh: +(de.scrollHeight / innerHeight).toFixed(1), panelPx: Math.round(p.getBoundingClientRect().height) };
    }, v);
    const name = v.name || (v.sub ? `comments/${v.sub}` : v.tab);
    panels.push({ name, ...m });
    if (m.missing) { fail(vp.name, name, `panel ${v.sel} not in the DOM`); continue; }
    if (!m.tabSel || !m.subSel) fail(vp.name, name, `route ${v.hash} did not select its tab/sub-tab`);
    if (m.section !== v.section || m.navSec !== v.section) fail(vp.name, name, `route ${v.hash} shows section ${m.section} and the masthead marks ${m.navSec}; expected ${v.section}`);
    if (m.brief) {
      // A bare #filings opens the Compare pane, so the brief shows there too.
      const onCompare = name === "compare" || name === "filings";
      if (m.brief.shown !== onCompare) fail(vp.name, name, `the spotlight brief is ${m.brief.shown ? "showing" : "not showing"} on ${v.hash}; it belongs to the Compare pane alone`);
      if (onCompare && (m.brief.links !== m.brief.want || !m.brief.want)) fail(vp.name, name, `the spotlight brief has ${m.brief.links} links, the data has ${m.brief.want}`);
      if (onCompare && m.brief.dead.length) fail(vp.name, name, `spotlight links to documents not in the filings panel: ${m.brief.dead.join(", ")}`);
    }
    if (m.hidden) fail(vp.name, name, "panel is hidden after routing to it");
    if (!m.len) fail(vp.name, name, "panel rendered no text");
    if (m.undef) fail(vp.name, name, "rendered text contains 'undefined'");
    if (m.nan) fail(vp.name, name, "rendered text contains 'NaN'");
    if (m.attrHoles.length) fail(vp.name, name, `${m.attrHoles.length} attribute(s) contain undefined/NaN: ${m.attrHoles[0]}`);
    if (m.overflowX !== 0) fail(vp.name, name, `horizontal overflow ${m.overflowX}px`);
  }
  if (!panels.length) fail(vp.name, "panels", "no panels were checked");
  const afterSweepRequests = await page.evaluate(() => 1 + performance.getEntriesByType("resource").length);

  // Docket pages are static files outside the app. Each must carry the app's four section links, and
  // one of those links must land on its section. The list comes from sitemap.xml, the same registry
  // tools/build-seo.mjs writes, so a new docket page is checked without an edit here.
  const appNav = await page.$$eval(".topnav a[data-sec]", (els) => els.map((e) => [e.getAttribute("href"), e.textContent.trim()]));
  const xml = await (await fetch(new URL("sitemap.xml", BASE))).text();
  const docketUrls = [...xml.matchAll(/<loc>[^<]*?\/(dockets\/[^<\/]+\/)<\/loc>/g)].map((x) => x[1]);
  if (docketUrls.length < 7) fail(vp.name, "docket pages", `sitemap.xml lists ${docketUrls.length} docket pages, expected at least 7`);
  const dockets = [];
  for (const rel of docketUrls) {
    await page.goto(new URL(rel, BASE).href, { waitUntil: "load" });
    const d = await page.evaluate(() => {
      const de = document.documentElement, text = document.body.innerText || "";
      return { nav: [...document.querySelectorAll(".topnav a")].map((a) => [a.getAttribute("href").replace("../../", ""), a.textContent.trim()]),
        h1: [...document.querySelectorAll("h1")].map((h) => h.textContent.trim()), overflowX: de.scrollWidth - de.clientWidth,
        len: text.length, undef: /\b(undefined|NaN)\b/.test(text), home: !!document.querySelector('.masthead-home a[href="../../"]') };
    });
    dockets.push({ page: rel, ...d });
    if (JSON.stringify(d.nav) !== JSON.stringify(appNav)) fail(vp.name, rel, `section links are ${JSON.stringify(d.nav)}, the app's are ${JSON.stringify(appNav)}`);
    if (d.h1.length !== 1 || !/Docket /.test(d.h1[0] || "")) fail(vp.name, rel, `expected one h1 naming the docket, found ${JSON.stringify(d.h1)}`);
    if (!d.home) fail(vp.name, rel, "the masthead has no link back to the site");
    if (!d.len || d.undef) fail(vp.name, rel, d.len ? "rendered text contains undefined/NaN" : "page rendered no text");
    if (d.overflowX !== 0) fail(vp.name, rel, `horizontal overflow ${d.overflowX}px`);
  }
  if (docketUrls.length) {
    await page.evaluate(() => document.querySelector('.topnav a[href$="#markets"]').click());
    await page.waitForFunction(() => document.body.getAttribute("data-section") === "markets", null, { timeout: 10000 })
      .catch(() => fail(vp.name, docketUrls[docketUrls.length - 1], "its Markets link did not open the Markets section"));
  }
  await ctx.close();
  return { perf: { ...perf, requestsAfterSweep: afterSweepRequests }, panels, dockets };
}

// ---- 2. interaction depth ----
// Measured geometry of an element relative to the viewport and the bar under Record (hidden elsewhere).
async function geom(page, handle) {
  return page.evaluate((el) => {
    if (!el || !el.isConnected) return null;
    const r = el.getBoundingClientRect();
    if (!r.width && !r.height) return { visible: false };
    const tabs = document.querySelector(".tabs");
    const tr = tabs ? tabs.getBoundingClientRect() : null;
    const occ = tr && tr.height && tr.top <= 0.5 && !tabs.contains(el) ? tr.bottom : 0;   // a stuck bar covers the top
    return { visible: true, top: r.top, left: r.left, right: r.right, h: r.height, vh: innerHeight, vw: innerWidth, occ };
  }, handle);
}

async function resolveEl(page, expr) {
  const h = await page.evaluateHandle(`(() => { try { return ${expr}; } catch (e) { return null; } })()`);
  const el = h.asElement();
  if (!el) { await h.dispose(); return null; }
  return el;
}

// Bring `expr` into view as a reader would, counting the scroll. Returns {ok, scrollPx, hswipe}.
async function bringIntoView(page, expr) {
  let scrollPx = 0, hswipe = 0;
  for (let i = 0; i < 4; i++) {
    const el = await resolveEl(page, expr);
    const g = el && await geom(page, el);
    if (!g || !g.visible) { if (el) await el.dispose(); return { ok: false, scrollPx, hswipe, why: el ? "not visible" : "not found" }; }
    const need = Math.min(g.h, 40);
    let dy = 0;
    if (g.top < g.occ) dy = g.top - g.occ - 8;
    else if (g.top + need > g.vh) dy = g.top + need - g.vh;
    if (g.left < 0 || g.right > g.vw) {             // horizontally clipped: swipe the scroll container
      const moved = await page.evaluate((e) => {
        let c = e.parentElement;
        while (c && !(/(auto|scroll)/.test(getComputedStyle(c).overflowX) && c.scrollWidth > c.clientWidth)) c = c.parentElement;
        if (!c) return false;
        const r = e.getBoundingClientRect(), cr = c.getBoundingClientRect();
        c.scrollLeft += r.right > cr.right ? r.right - cr.right + 8 : r.left - cr.left - 8;
        return true;
      }, el);
      if (moved) hswipe++;
    }
    await el.dispose();
    if (Math.abs(dy) < 1) return { ok: true, scrollPx, hswipe };
    const before = await page.evaluate(() => scrollY);
    await page.evaluate((d) => window.scrollBy(0, d), dy);
    await sleep(120);
    const after = await page.evaluate(() => scrollY);
    scrollPx += Math.abs(after - before);
    if (Math.abs(after - before) < 1) return { ok: true, scrollPx, hswipe, note: "page end" }; // cannot scroll further; it is as visible as it gets
  }
  return { ok: true, scrollPx, hswipe };
}

async function runCandidate(browser, vp, sink, cand) {
  const { ctx, page } = await freshPage(browser, vp, sink);
  const vh = vp.height;
  let clicks = 0, typed = 0, hswipe = 0, scrollPx = 0;
  const path = [];
  try {
    for (const st of cand.steps) {
      const expr = st.click || st.open || st.type;
      if (st.open) {
        const isOpen = await page.evaluate(`(() => { const d = ${expr}; return d ? !!d.open : null; })()`);
        if (isOpen === null) return { ok: false, why: `step '${st.label}': details not found`, path };
        if (isOpen) { path.push(st.label + " (already open)"); continue; }
      }
      const tapExpr = st.open ? `(${expr}).querySelector(':scope > summary')` : expr;
      const v = await bringIntoView(page, tapExpr);
      scrollPx += v.scrollPx; hswipe += v.hswipe;
      if (!v.ok) return { ok: false, why: `step '${st.label}': ${v.why}`, path };
      if (st.type) {
        await page.evaluate(({ e, text }) => { const el = eval(e); el.focus(); el.value = text; el.dispatchEvent(new Event("input", { bubbles: true })); }, { e: expr, text: st.text });
        typed++;
      } else {
        await page.evaluate((e) => eval(e).click(), tapExpr);
        clicks++;
      }
      path.push(st.label);
      await sleep(WAIT);
    }
    const v = await bringIntoView(page, cand.target);
    scrollPx += v.scrollPx; hswipe += v.hswipe;
    if (!v.ok) return { ok: false, why: `target ${v.why}`, path };
    const scroll = +(scrollPx / vh).toFixed(2);
    return { ok: true, clicks, typed, hswipe, scroll, cost: +(clicks + typed + hswipe + scroll).toFixed(2), path, note: cand.note || v.note || "" };
  } finally { await ctx.close(); }
}

async function depth(browser, vp, sink) {
  const out = [];
  for (const g of GOALS) {
    const tried = [];
    for (const c of g.candidates) tried.push(await runCandidate(browser, vp, sink, c));
    const ok = tried.filter((t) => t.ok).sort((a, b) => a.cost - b.cost);
    if (!ok.length) fail(vp.name, `goal ${g.id}`, `no path reached the target: ${tried.map((t) => t.why).join("; ")}`);
    out.push({ id: g.id, goal: g.goal, best: ok[0] || null, candidates: tried });
  }
  if (!out.length) fail(vp.name, "goals", "no reader goals were measured");
  return out;
}

// ---- report ----
function table(rows, cols) {
  const w = cols.map((c) => Math.max(c.length, ...rows.map((r) => String(r[c] ?? "").length)));
  const line = (vals) => vals.map((v, i) => String(v ?? "").padEnd(w[i])).join("  ");
  return [line(cols), line(w.map((n) => "-".repeat(n))), ...rows.map((r) => line(cols.map((c) => r[c])))].join("\n");
}

async function main() {
  try { const r = await fetch(BASE); if (!r.ok) throw new Error("HTTP " + r.status); }
  catch (e) { console.error(`uat-playwright: ${BASE} is not reachable (${e.message}). Serve docs/ first: python3 -m http.server 8131 --directory docs`); process.exit(2); }
  const browser = await launch();
  const result = { browser: browser.version(), base: BASE, ranAt: new Date().toISOString(), viewports: {} };
  try {
    for (const vp of VIEWPORTS) {
      const sink = { console: [], failedRequests: [], responses: 0 };
      const s = await sweep(browser, vp, sink);
      const d = await depth(browser, vp, sink);
      const dedupe = (arr) => [...new Map(arr.map((x) => [JSON.stringify(x), x])).values()];
      const consoleMsgs = dedupe(sink.console), failed = dedupe(sink.failedRequests);
      consoleMsgs.filter((m) => m.type !== "warning").forEach((m) => fail(vp.name, "console", `${m.type}: ${m.text.slice(0, 160)}`));
      failed.forEach((f) => fail(vp.name, "network", `${f.reason}: ${f.url}`));
      if (!sink.responses) fail(vp.name, "network", "no responses observed: nothing was loaded");
      result.viewports[vp.name] = { size: `${vp.width}x${vp.height}`, ...s, depth: d, console: consoleMsgs, failedRequests: failed, responsesObserved: sink.responses };
    }
  } finally { await browser.close(); }
  result.failures = failures;
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, "results.json"), JSON.stringify(result, null, 2));

  if (JSON_OUT) console.log(JSON.stringify(result, null, 2));
  else {
    for (const [name, v] of Object.entries(result.viewports)) {
      const p = v.perf;
      console.log(`\n== ${name} ${v.size} · load ${p.loadMs} ms · DCL ${p.dclMs} ms · ${p.requests} req · ${(p.totalBytes / 1024).toFixed(0)} KB · ${p.domNodes} nodes · console ${v.console.length} · failed req ${v.failedRequests.length}`);
      console.log(table(v.panels.map((x) => ({ panel: x.name, len: x.len, undef: x.undef, nan: x.nan, attr: (x.attrHoles || []).length, overflowX: x.overflowX, nodes: x.nodes, heightVh: x.heightVh })),
        ["panel", "len", "undef", "nan", "attr", "overflowX", "nodes", "heightVh"]));
      console.log();
      console.log(table(v.depth.map((g) => ({ goal: g.id, clicks: g.best?.clicks ?? "-", typed: g.best?.typed ?? "-", hswipe: g.best?.hswipe ?? "-", scrollVh: g.best?.scroll ?? "-", cost: g.best?.cost ?? "FAIL",
        path: g.best ? (g.best.path.join(" > ") || "(none: on load)") + (g.best.note ? ` [${g.best.note}]` : "") : "" })), ["goal", "clicks", "typed", "hswipe", "scrollVh", "cost", "path"]));
    }
    const nPanels = Object.values(result.viewports).reduce((a, v) => a + v.panels.length, 0);
    const nDockets = Object.values(result.viewports).reduce((a, v) => a + v.dockets.length, 0);
    const nGoals = Object.values(result.viewports).reduce((a, v) => a + v.depth.length, 0);
    console.log(`\n${failures.length ? "✗" : "✓"} ${nPanels} panel checks · ${nDockets} docket page checks · ${nGoals} goal measurements · ${failures.length} failure(s) · results + screenshots in ${OUT}`);
    failures.forEach((f) => console.log(`  ✗ [${f.viewport}] ${f.area}: ${f.msg}`));
  }
  process.exit(failures.length ? 1 : 0);
}

main().catch((e) => { console.error("uat-playwright: crashed:", e); process.exit(2); });
