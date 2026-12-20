/* tools/extract-filing-details.mjs (what a filing's own text says) and ingest-record-tier.py's kind()
 * (what the description says). Each is pinned on descriptions and headings taken from the record. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { heading, kindOf, filerOf, sameFiler, datedOf, extract, compare } from "../tools/extract-filing-details.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

test("kind(): the document type decides, not what it answers", () => {
  const cases = {
    // Answers to rehearing requests and protests were filed as "rehearing request" and "protest".
    "Motion for Leave to Answer and Answer of Buckeye Power, Inc. to certain Comments and Protests re PJM": "answer",
    "Answer of Talen Energy Corporation in Opposition to Vistra Corp.'s Motion for Clarification and Request for Expedited Treatment under EL25-49, et al.": "answer",
    "Comments of the Organization of PJM States, Inc. in response to PJM Interconnection, L.L.C.'s 03/24/2025 Answer under EL25-49 et al.": "comments",
    "Notice of Denial of Rehearing by Operation of Law and Providing for Further Consideration re PJM Interconnection, L.L.C. et al. under EL26-67.": "order",
    "Notice Granting Extension of Time re Southern California Edison Company": "order",
    "Motion for Acceptance of Late-Filed Comments and Comments of the Virginia State Corporation Commission on the proposal": "comments",
    "Notice of Partial Withdrawal of the 11/30/2026 Limited Protest and Comments of Southern Maryland Electric Cooperative, Inc. re PJM": "notice",
    "Expedited Motion for a Nine-Day Extension of Comment Deadline of Constellation Energy Generation, LLC under ER27-508": "motion",
    "Motion for Leave to Reply and Reply of Clean Energy Advocates to the answer of MISO": "answer",
    // Unchanged cases must stay unchanged.
    "Protest and Comments of Eastman Chemical Company re PJM's compliance filing under ER26-1479": "protest",
    "Motion to Intervene and Comments of Neil P. Osnato o/b/o Persistence Analytics Group LLC in response to PJM": "comments",
    "Request for Rehearing of the Ohio Consumers' Counsel under ER26-3515": "rehearing request",
  };
  const code = `import importlib.util,json,sys,types
sys.modules.setdefault("fitz", types.ModuleType("fitz"))
s=importlib.util.spec_from_file_location("i","tools/ingest-record-tier.py");m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
print(json.dumps([m.kind(d) for d in json.load(sys.stdin)]))`;
  const r = spawnSync("python3", ["-c", code], { cwd: ROOT, input: JSON.stringify(Object.keys(cases)), encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), Object.values(cases));
});

test("heading, kind and filer come from the filing's own first page", () => {
  const front = "UNITED STATES OF AMERICA\nBEFORE THE\nFEDERAL ENERGY REGULATORY COMMISSION\nPJM Interconnection, L.L.C.\nDocket No. ER26-3515\nMOTION FOR LEAVE TO ANSWER AND ANSWER OF THE\nINDEPENDENT MARKET MONITOR FOR PJM\nPursuant to Rule 213 …";
  const h = heading(front);
  assert.equal(h, "MOTION FOR LEAVE TO ANSWER AND ANSWER OF THE INDEPENDENT MARKET MONITOR FOR PJM");
  assert.equal(kindOf(h), "answer");
  assert.equal(filerOf(h), "INDEPENDENT MARKET MONITOR"); // "FOR PJM" trimmed as a relation
  assert.equal(filerOf("THE INDICATED PJM TRANSMISSION OWNERS’ ANSWER IN OPPOSITION TO CONSTELLATION’S MOTION"), "INDICATED PJM TRANSMISSION OWNERS");
  assert.equal(filerOf("MOTION FOR EXTENSION OF TIME AND COMMENTS OF ISO NEW ENGLAND’S EXTERNAL MARKET MONITOR"), "ISO NEW ENGLAND’S EXTERNAL MARKET MONITOR");
  assert.equal(filerOf("NOTICE OF DENIAL OF REHEARING BY OPERATION OF LAW"), null);
  assert.equal(heading("UNITED STATES OF AMERICA\nDocket No. ER26-1\nThis letter is written in lower case."), null);
});

test("sameFiler matches shared words and acronyms, and flags a real mismatch", () => {
  assert.equal(sameFiler("Tesla, Inc.", "TESLA, INC."), true);
  assert.equal(sameFiler("Data Center Coalition", "DCC"), true);
  assert.equal(sameFiler("EARTHJUSTICE", "PUBLIC INTEREST ORGANIZATIONS"), false);
  assert.equal(sameFiler("", "X"), null);
});

test("datedOf reads only a signature line; a date the filing cites is ignored", () => {
  assert.equal(datedOf("… PJM's answer filed March 24, 2025 was wrong.\nRespectfully submitted,\nDated: April 23, 2025"), "2025-04-23");
  assert.equal(datedOf("Dated at Washington, D.C., this 5th day of December 2026"), null); // no "Month d, yyyy": unread, not guessed
  assert.equal(datedOf("PJM filed its answer on March 24, 2025."), null);
});

test("compare flags a caption docket missing from the record and a wrong kind", () => {
  const rec = { accession: "x", dockets: ["ER26-1479-000"], filer: "Eastman Chemical Company", kind: "comments", filed: "2026-03-16" };
  const text = "--- PAGE 1 ---\nUNITED STATES OF AMERICA\nPJM Interconnection, L.L.C. ) Docket Nos. ER26-1479-000\nEL25-49-000\nPROTEST AND COMMENTS OF EASTMAN CHEMICAL COMPANY\nBody.\nRespectfully submitted,\nDated: March 16, 2026\n";
  const x = extract(rec, text);
  assert.deepEqual(x.captionDockets, ["EL25-49", "ER26-1479"]);
  const c = compare(rec, x, new Set(["EL25-49", "ER26-1479"]));
  assert.equal(c.filerMatch, true);
  assert.deepEqual(c.flags.map((f) => f[0]).sort(), ["caption", "kind"]);
  const clean = compare({ ...rec, kind: "protest", dockets: ["ER26-1479-000", "EL25-49-000"] }, x, new Set(["EL25-49"]));
  assert.deepEqual(clean.flags, []);
});

test("the CLI examines the whole record tier and fails on zero", () => {
  const r = spawnSync(process.execPath, [join(ROOT, "tools/extract-filing-details.mjs")], { cwd: ROOT, encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  const m = r.stdout.match(/with text: (\d+)/);
  assert.ok(m && +m[1] > 500, r.stdout.slice(0, 200));
});

test("filerNames: a placeholder sheet filer gives way to the party the title names", async () => {
  const { filerNames, partyFromTitle } = await import("../tools/build-record-data.mjs");
  assert.deepEqual(filerNames("Individual No Affiliation", "Comments of Olabanji John Ogunyemi in response to the 06/18/2026 Show Cause Order"), ["Olabanji John Ogunyemi"]);
  assert.deepEqual(filerNames("Individual No Affiliation", "Comments of Cebron E. O'Bier, Jr. on Southwest Power Pool"), ["Cebron E. O'Bier, Jr."]);
  assert.deepEqual(filerNames("Individual No Affiliation", "Comment of Andy Wall in Docket(s)/Project(s) AD26-7-000 Submission Date: 8/21/2026"), ["Andy Wall"]);
  assert.deepEqual(filerNames("EARTHJUSTICE", "Comments of Public Interest Organizations in response to PJM's Answer"), ["Public Interest Organizations"]);
  assert.deepEqual(filerNames("Earthjustice", "Reply Comments of Earthjustice in response to the stakeholder's comments"), ["Earthjustice"]);
  assert.deepEqual(filerNames("Individual No AffiliationPERSISTENCE ANALYTICS GROUP LLC", "Motion to Intervene and Comments of Neil P. Osnato o/b/o Persistence Analytics Group LLC"), ["Persistence Analytics Group LLC"]);
  assert.deepEqual(filerNames("Environmental Defense FundEARTHJUSTICEConservation Law Foundation ,", "Motion of Public Interest Organizations for 40-day extension"), ["Environmental Defense Fund", "Earthjustice", "Conservation Law Foundation"]);
  assert.deepEqual(filerNames("COMMISSIONERS AND IMMEDIATE STAFF (THE COMMISSION)SECRETARY OF THE COMMISSION - FERC", "Order Instituting Proceeding"), ["FERC"]);
  // A named filer is never replaced.
  assert.deepEqual(filerNames("Tesla, Inc.", "Comments of Tesla, Inc. re PJM"), ["Tesla, Inc."]);
  assert.equal(partyFromTitle("Supplemental Technical Comment of L.M. Marlowe on the Frequency-Response Absorption Standard"), "L.M. Marlowe");
  assert.equal(partyFromTitle("Combined Notice of Filings #1"), null);
});

test("ingest keeps eLibrary's own row fields and drops its 0001-01-01 placeholder dates", () => {
  const code = `import importlib.util,json,sys,types
sys.modules.setdefault("fitz", types.ModuleType("fitz"))
s=importlib.util.spec_from_file_location("i","tools/ingest-record-tier.py");m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
print(json.dumps([m.elibrary_fields(x) for x in json.load(sys.stdin)]))`;
  const rows = [
    { category: "Submittal", Affiliation_Organization: ["Southern California Edison Company", " San Diego Gas & Electric Company "], comments_due_date: "2026-12-07T00:00:00", FERC_CITE: "" },
    { category: "", Affiliation_Organization: [], comments_due_date: "0001-01-01T00:00:00", FERC_CITE: null },
    null,
  ];
  const r = spawnSync("python3", ["-c", code], { cwd: ROOT, input: JSON.stringify(rows), encoding: "utf8" });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), [
    { elibrary: { category: "Submittal", filers: ["Southern California Edison Company", "San Diego Gas & Electric Company"], commentsDue: "2026-12-07" } },
    {},
    {},
  ]);
});
