// Every summary opens with a version for a reader who does not know FERC. These checks cover the plain
// text that ships in data.js; tools/validate-documents.mjs runs the same rules on each document reading.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { plainErrors } from "../tools/validate-documents.mjs";
import { loadData } from "../tools/build-seo.mjs";

const D = loadData();
const DIR = new URL("../sources/filings/documents/", import.meta.url);

test("plainErrors catches jargon, docket numbers, abbreviations and figures that are not in the source", () => {
  const good = "SPP wants to limit how much of the cost of grid upgrades is shared among its customers, up to $25 million for each request.";
  assert.deepEqual(plainErrors(good, "good", "the lesser of $25 million or"), []);
  const bad = [
    ["docket number", good + " See ER27-577."],
    ["section number", good + " It was filed under section 205."],
    ["term of art", good + " The tariff changes."],
    ["unexplained abbreviation", good + " LARS is separate."],
    ["figure 26", good.replace("$25", "$26")],
    ["should run", "Too short to say anything."],
  ];
  for (const [why, text] of bad) assert.ok(plainErrors(text, "bad", "the lesser of $25 million or").some((e) => e.includes(why)), `missed: ${why}`);
});

test("Now opens with a plain introduction and every operator page has a plain version", () => {
  assert.deepEqual(plainErrors(D.meta.plainIntro, "plainIntro"), []);
  const rows = D.procedural.filings.rows.filter((r) => r.step === "showcause");
  assert.equal(rows.length, D.dockets.length, "one show-cause row per operator");
  for (const r of rows) assert.deepEqual(plainErrors(r.plain || "", r.docket), []);
});

test("every document reading has a plain version, and the built page data carries it", () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith(".json"));
  assert.ok(files.length >= 209, `found ${files.length} readings`);
  const built = readFileSync(new URL("../docs/js/record-data.js", import.meta.url), "utf8");
  for (const f of files) {
    const doc = JSON.parse(readFileSync(new URL(f, DIR), "utf8"));
    assert.ok(doc.plain, `${f} has no plain version`);
    assert.ok(built.includes(JSON.stringify(doc.plain)), `${f}: plain version is missing from record-data.js`);
  }
});
