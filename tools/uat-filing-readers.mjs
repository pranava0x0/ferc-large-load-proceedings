// Reader UAT for the static reading room (docs/reading/), at three screen sizes.
//
//   python3 -m http.server 8131 --directory docs &     # serve first; 127.0.0.1, never localhost
//   node tools/uat-filing-readers.mjs http://127.0.0.1:8131/ [ARTIFACT_DIRECTORY]
//
// Starts at reading/ (the document list), which is static HTML, so the check does not depend on how the
// app's home page is laid out. Until 2026-12-18 it started at the app's Overview and waited for
// `#panel-overview .reader-leads a`, which the four-section redesign removed, so it could not pass.
//
// Per viewport (375, 768, 1280 wide) it fails on: fewer than three reader leads in the list, a lead whose
// finding is missing, duplicated or lands outside the viewport, horizontal overflow, a finding without a
// `cite` link to `text.html#p-N`, a page anchor with no text under it, a request for source.json (machine
// data the HTML reader should not need), any >=400 response or page error, the "Who said what" state
// roll call losing its abstentions, and the JavaScript-free keyboard route (list, finding, source page,
// footnote reference, footnote text) breaking, and the home page fetching anything under reading/ before
// a reader is opened. Static first-load weight is tests/page-weight.test.mjs; tap depth is tools/nav-budget.mjs.
//
// Chrome: the installed stable channel, or PW_CHROME=/path/to/chrome (cloud: /opt/pw-browsers/chromium).
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const { chromium } = createRequire(import.meta.url)("playwright");
const [baseArg, out = "/tmp/ferc-reading-uat"] = process.argv.slice(2);
if (!baseArg) throw Error("Provide the served site URL, e.g. http://127.0.0.1:8131/, and optionally an output directory.");
const base = baseArg.endsWith("/") ? baseArg : baseArg + "/";
const list = new URL("reading/", base).href;
const LEADS = 'main nav.contents a[href*="/#read-"]';
const FOOTNOTE = { page: "reading/order-el26-69-001-nyiso-rehearing/text.html", id: "note-fn-8",
  text: "NYISO could propose Tariff revisions establishing its own definition" };

const executable = process.env.PW_CHROME ? { executablePath: process.env.PW_CHROME } : { channel: "chrome" };
// Chrome refuses its sandbox as root, which is how cloud containers run; everywhere else keep it on.
const browser = await chromium.launch({ ...executable, chromiumSandbox: process.getuid?.() !== 0 });
const results = [];
mkdirSync(out, { recursive: true });

function watch(page, sink) {
  page.on("response", (r) => { if (r.status() >= 400) sink.push(`${r.status()} ${r.url()}`); });
  page.on("pageerror", (e) => sink.push(e.message));
}

try {
  for (const [width, height] of [[375, 812], [768, 1024], [1280, 800]]) {
    const viewport = { width, height }, record = { width, height, paths: [] }, errors = [], requests = [];
    const ctx = await browser.newContext({ viewport, hasTouch: width < 1000 });
    const page = await ctx.newPage();
    watch(page, errors);
    page.on("request", (r) => requests.push(r.url()));
    // The app's home page must not fetch any reader before a reader is opened. page-weight.test.mjs only
    // reads the static tags in index.html, so a runtime prefetch from app.js would pass it.
    await page.goto(base, { waitUntil: "networkidle" });
    const early = requests.filter((u) => u.startsWith(new URL("reading/", base).href));
    assert.deepEqual(early, [], "the home page downloaded reader files before navigation");
    record.homeRequests = requests.length;
    await page.goto(list, { waitUntil: "load" });
    const hrefs = (await page.locator(LEADS).evaluateAll((as) => as.map((a) => a.getAttribute("href")))).slice(0, 3);
    assert.equal(hrefs.length, 3, `expected at least 3 reader leads on ${list}, found ${hrefs.length}`);

    for (const href of hrefs) {
      await page.goto(list, { waitUntil: "load" });
      await page.locator(`${LEADS}[href="${href}"]`).first().click();
      await page.waitForLoadState("load");
      const id = decodeURIComponent(new URL(page.url()).hash.slice(1));
      const section = page.locator(`[id="${id}"]`);
      assert.equal(await section.count(), 1, `${href}: finding #${id} is missing or duplicated`);
      const pos = await section.evaluate((e) => ({ top: e.getBoundingClientRect().top, overflow: document.documentElement.scrollWidth > innerWidth }));
      assert.ok(!pos.overflow, `${href}: horizontal overflow at ${width}px`);
      assert.ok(pos.top >= -1 && pos.top < height, `${href}: finding landed outside the viewport (top ${pos.top})`);
      const cite = section.locator("cite a").first();
      const target = await cite.getAttribute("href");
      assert.ok(target?.startsWith("text.html#p-"), `${href}: first cite links to ${target}`);
      if (!record.paths.length && width !== 768) await page.screenshot({ path: join(out, `finding-${width}.png`) });
      await cite.click();
      await page.waitForLoadState("load");
      const pageId = new URL(page.url()).hash.slice(1);
      assert.ok((await page.locator(`[id="${pageId}"] pre`).innerText()).length > 20, `${href}: #${pageId} has no text`);
      record.paths.push({ lead: href, page: pageId });
    }

    await page.goto(new URL("reading/positions.html#state-commissions", base).href, { waitUntil: "load" });
    assert.ok((await page.locator("#state-commissions").innerText()).includes("abstained"), "state roll call lost its abstentions");
    assert.ok(await page.locator(".position").count() > 0, "positions page has no positions");
    const x = await page.evaluate(() => [innerWidth, document.documentElement.scrollWidth]);
    assert.ok(x[1] <= x[0], `positions page overflows at ${width}px`);

    assert.ok(!requests.some((u) => u.endsWith("source.json")), "an HTML reader fetched source.json");
    assert.deepEqual(errors, [], "failed requests or page errors");
    await ctx.close();

    // The same route with JavaScript off, by keyboard only.
    const staticCtx = await browser.newContext({ viewport, javaScriptEnabled: false });
    const sp = await staticCtx.newPage();
    const staticErrors = [];
    watch(sp, staticErrors);
    await sp.goto(list);
    await sp.locator(`${LEADS}[href="${hrefs[0]}"]`).first().focus();
    await sp.keyboard.press("Enter");
    await sp.waitForURL("**/#read-*");
    await sp.locator("section:target cite a").first().focus();
    await sp.keyboard.press("Enter");
    await sp.waitForURL("**/text.html#p-*");
    assert.ok(await sp.locator("section:target pre").isVisible(), "no-JS route did not show the source page");
    await sp.goto(new URL(FOOTNOTE.page, base).href);
    await sp.locator(`a[href="#${FOOTNOTE.id}"]`).first().focus();
    await sp.keyboard.press("Enter");
    await sp.waitForURL(`**/text.html#${FOOTNOTE.id}`);
    assert.ok(await sp.locator(`#${FOOTNOTE.id}`).evaluate((e, t) => (e.nextSibling?.textContent || "").includes(t), FOOTNOTE.text),
      "footnote reference did not land on its note text");
    assert.deepEqual(staticErrors, [], "failed requests on the no-JS route");
    record.noJs = true;
    await staticCtx.close();
    results.push(record);
    console.log(`${width}x${height}: ${record.paths.length} leads to source page, positions, no-JS route: ok`);
  }
} finally {
  await browser.close();
}
writeFileSync(join(out, "results.json"), JSON.stringify(results, null, 2) + "\n");
console.log(`uat-filing-readers: ${results.length} of 3 viewports passed. Results in ${join(out, "results.json")}`);
