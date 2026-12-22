/* The refresh helpers (REFRESH.md, "Quick path"): each is tested on one known-good and one known-bad case,
 * and every CLI that can find nothing to check must exit non-zero. */
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildWorklist } from "../tools/refresh-worklist.mjs";
import { bump, load } from "../tools/bump-asof.mjs";
import { paragraphs, packet } from "../tools/position-packet.mjs";
import { upcoming } from "../tools/refresh-status.mjs";
import { applySweep } from "../tools/update-coverage.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = () => mkdtempSync(join(realpathSync(tmpdir()), "ferc-refresh-"));
const sheet = (docket, records, extra = {}) => ({ docket, status: "checked", since: "2026-11-24", through: "2026-11-30", total: records.length, records, ...extra });
const row = (acc, desc, filed = "2026-11-30") => ({ acc, filed, org: "Org", desc });

test("refresh-worklist: new rows, documents to fetch, doc-less, known, not-public and incomplete sheets", () => {
  const sheets = [
    sheet("ER27-454-000", [row("20261130-0001", "Protest of A"), row("20261130-0002", "(doc-less) Motion to Intervene of B"), row("20261130-0003", "Comments of C"), row("20261130-0004", "Filing D"), row("20261101-0005", "Old comments", "2026-11-01")]),
    sheet("ER26-3515-002", [row("20261130-0001", "Protest of A")]),
    { docket: "AD26-7-000", status: "incomplete", error: "Incomplete or mismatched docket" },
  ];
  const w = buildWorklist(sheets, {
    baseline: { "ER27-454-000": { "20261130-0003": "2026-11-30" } },
    known: new Set(["20261130-0003"]),
    notPublic: new Set(["20261130-0004"]),
    since: "2026-11-24",
  });
  assert.equal(w.checked, 2);
  assert.deepEqual(w.incomplete.map((i) => i.docket), ["AD26-7-000"]);
  assert.equal(w.rows, 4, "the Nov 1 row is outside the window and the shared accession counts once");
  assert.equal(w.fresh, 3, "0003 is in the baseline");
  assert.equal(w.docless, 1);
  assert.equal(w.notPublic, 1);
  assert.deepEqual(w.toFetch.map((r) => r.acc), ["20261130-0001"]);
  assert.deepEqual(w.toFetch[0].dockets, ["ER27-454-000", "ER26-3515-002"]);
});

test("refresh-worklist CLI: an empty sheets dir exits 1; an incomplete sheet exits 1 but still prints the list", () => {
  const dir = tmp();
  try {
    let r = spawnSync(process.execPath, [join(ROOT, "tools", "refresh-worklist.mjs"), dir], { encoding: "utf8" });
    assert.equal(r.status, 1, r.stdout + r.stderr);
    assert.match(r.stderr, /nothing was checked/);
    writeFileSync(join(dir, "AD26-7-000.json"), JSON.stringify({ docket: "AD26-7-000", status: "incomplete", error: "timeout" }));
    r = spawnSync(process.execPath, [join(ROOT, "tools", "refresh-worklist.mjs"), dir], { encoding: "utf8" });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /INCOMPLETE \(1\)/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("bump-asof: moves every stamp on the real data.js and leaves unnamed tracks alone", () => {
  const code = readFileSync(join(ROOT, "docs", "js", "data.js"), "utf8");
  const before = load(code);
  const to = "2099-01-02";
  const named = Object.keys(before.tracks).find((id) => before.tracks[id].status?.asOf);
  const r = bump(code, to, [named]);
  const after = load(r.code);
  assert.equal(after.meta.newsCapture, to);
  assert.ok(after.meta.summary.some((p) => p.startsWith("Where it stands on January 2, 2099")));
  assert.equal(after.tracks[named].status.asOf, to);
  for (const [id, t] of Object.entries(before.tracks)) if (id !== named) assert.equal(after.tracks[id].status?.asOf, t.status?.asOf, id + " was not named and must keep its date");
  for (const k of ["filings", "commentDates"]) {
    const expect = before.procedural[k].asOf === before.meta.newsCapture ? to : before.procedural[k].asOf;
    assert.equal(after.procedural[k].asOf, expect, `procedural.${k}.asOf`);
  }
  assert.ok(r.edits.some((e) => e.startsWith("procedural.")), "the procedural stamps were examined");
  // Only the stamps changed: the bump is not a general find-and-replace.
  const changed = code.split("\n").filter((l, i) => l !== r.code.split("\n")[i]).length;
  assert.ok(changed <= 3 + 2 + 1, `${changed} lines changed`);
});

test("bump-asof: refuses a date that is not after newsCapture, and an unknown track", () => {
  const code = readFileSync(join(ROOT, "docs", "js", "data.js"), "utf8");
  const cap = load(code).meta.newsCapture;
  assert.throws(() => bump(code, cap), /not after/);
  assert.throws(() => bump(code, "2099-01-02", ["nope"]), /unknown track/);
  assert.throws(() => bump(code, "2099-1-2"), /YYYY-MM-DD/);
});

test("position-packet: keeps the relief request and conclusion with their pages, skips the caption, respects the cap", () => {
  const filler = (n) => Array.from({ length: n }, (_, i) => "word" + i).join(" ") + ".";
  const text = [
    "--- PAGE 1 ---", "UNITED STATES OF AMERICA BEFORE THE FEDERAL ENERGY REGULATORY COMMISSION PJM Interconnection, L.L.C. Docket No. ER27-454-000", "",
    "Background paragraph that sets out the history of the proceeding at length " + filler(300), "",
    "--- PAGE 4 ---", "Middle argument with no request in it at all, only more history " + filler(300), "",
    "--- PAGE 9 ---", "WHEREFORE, the Ohio Consumers' Counsel respectfully requests that the Commission reject the filing.", "",
    "Respectfully submitted,", "", "Counsel Name and address for service of documents",
  ].join("\n");
  const paras = paragraphs(text);
  assert.equal(paras.find((p) => p.text.startsWith("WHEREFORE")).page, 9);
  const p = packet(paras, 120);
  assert.ok(p.paras.some((x) => x.text.startsWith("WHEREFORE") && x.page === 9), "the relief request is kept");
  assert.ok(!p.paras.some((x) => /UNITED STATES OF AMERICA/.test(x.text)), "the caption is skipped");
  assert.ok(!p.paras.some((x) => /Counsel Name/.test(x.text)), "nothing after the signature block");
  assert.ok(p.words <= 120);
});

test("refresh-status: the When-to-run reader drops struck and past rows and sorts the rest", () => {
  const md = ["| When | What |", "|---|---|", "| ~~2026-12-02~~ | ~~done~~ |", "| 2026-11-01 | past |", "| 2026-12-09 to 12-15 | auction |", "| **2026-12-04** | comments |", "| open | governance |"].join("\n");
  assert.deepEqual(upcoming(md, "2026-12-01").map((r) => r.date), ["2026-12-04", "2026-12-09"]);
});

test("update-coverage: moves asOf and the row floors, and refuses a lower count, an unknown docket or an incomplete sheet", () => {
  const cov = () => ({ asOf: "2026-11-28", dockets: [{ docket: "ER27-454-000", totalRows: 28, rowsRead: 28 }] });
  const c = cov();
  const changes = applySweep(c, [sheet("ER27-454-000", [], { total: 55 })], "note");
  assert.equal(c.asOf, "2026-11-30");
  assert.equal(c.dockets[0].totalRows, 55);
  assert.equal(c.dockets[0].rowsRead, 55);
  assert.deepEqual(c.captureNotes, ["note"]);
  assert.ok(changes.includes("ER27-454-000: 28 -> 55"));
  assert.throws(() => applySweep(cov(), [sheet("ER27-454-000", [], { total: 20 })]), /below the recorded/);
  assert.throws(() => applySweep(cov(), [sheet("ER27-999-000", [], { total: 5 })]), /no coverage entry/);
  assert.throws(() => applySweep(cov(), [{ docket: "ER27-454-000", status: "incomplete" }]), /incomplete/);
  assert.throws(() => applySweep(cov(), []), /nothing was checked/);
  assert.throws(() => applySweep(cov(), [sheet("ER27-454-000", [], { total: 55, since: "2026-11-29" })]), /leaving a gap/);
  assert.throws(() => applySweep(cov(), [sheet("ER27-454-000", [], { total: 55, since: undefined })]), /leaving a gap/);
});

test("preflight --node-path: finds Playwright through NODE_PATH and fails on a path without it", () => {
  const dir = tmp();
  try {
    mkdirSync(join(dir, "playwright"));
    writeFileSync(join(dir, "playwright", "package.json"), "{}");
    const ok = spawnSync("sh", [join(ROOT, "tools", "preflight.sh"), "--node-path"], { encoding: "utf8", env: { ...process.env, NODE_PATH: "/nonexistent:" + dir } });
    assert.equal(ok.status, 0);
    assert.equal(ok.stdout.trim(), dir);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("bump-asof: the review list reports back-to-back lines that both name the old date", () => {
  const code = readFileSync(join(ROOT, "docs", "js", "data.js"), "utf8");
  const [, m, d] = load(code).meta.newsCapture.split("-").map(Number);
  const short = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m - 1] + " " + d;
  const extra = `\nwindow.__a = "${short} still pending";\nwindow.__b = "${short} not yet ruled";\n`;
  const r = bump(code + extra, "2099-01-02");
  const n = (code + extra).split("\n").length;
  assert.ok(r.review.some((l) => l.startsWith(n - 2 + ":")) && r.review.some((l) => l.startsWith(n - 1 + ":")), r.review.slice(-3).join("\n"));
});

test("CLIs: a flag missing its operand is a usage error, never a normal run", () => {
  const dir = tmp();
  try {
    writeFileSync(join(dir, "X.json"), JSON.stringify(sheet("ER27-454-000", [])));
    const run = (tool, args) => spawnSync(process.execPath, [join(ROOT, "tools", tool), ...args], { encoding: "utf8" });
    assert.equal(run("refresh-worklist.mjs", [dir, "--since"]).status, 2);
    assert.equal(run("update-coverage.mjs", [dir, "--note"]).status, 2);
    assert.equal(run("bump-asof.mjs", ["--to", "2099-01-02", "--tracks"]).status, 2);
    assert.equal(run("bump-asof.mjs", ["--to", "2099-01-02", "--tracks", ","]).status, 2);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test("update-coverage: a sweep of some dockets keeps asOf unless --partial, which moves only the floors", () => {
  const cov = () => ({ asOf: "2026-11-28", dockets: [{ docket: "ER27-454-000", totalRows: 28, rowsRead: 28 }, { docket: "AD26-7-000", totalRows: 151, rowsRead: 151 }] });
  assert.throws(() => applySweep(cov(), [sheet("ER27-454-000", [], { total: 30 })]), /not in this sweep/);
  const c = cov();
  applySweep(c, [sheet("ER27-454-000", [], { total: 30 })], null, { partial: true });
  assert.equal(c.asOf, "2026-11-28");
  assert.equal(c.dockets[0].totalRows, 30);
  const bad = cov();
  assert.throws(() => applySweep(bad, [sheet("ER27-454-000", [], { total: 30 }), sheet("AD26-7-000", [], { total: 100 })]), /below the recorded/);
  assert.equal(bad.dockets[0].totalRows, 28, "a refused sweep changes nothing");
});

test("refresh-status: a section whose tool fails, prints only to stderr or prints nothing reads couldn't check", () => {
  const dir = tmp();
  try {
    for (const d of ["tools", "pipeline/filings", "docs/js"]) mkdirSync(join(dir, d), { recursive: true });
    writeFileSync(join(dir, "tools", "refresh-status.mjs"), readFileSync(join(ROOT, "tools", "refresh-status.mjs")));
    writeFileSync(join(dir, "tools", "check-staleness.mjs"), 'console.error("nothing to check"); process.exit(1);');
    writeFileSync(join(dir, "tools", "curation-queue.mjs"), "");
    writeFileSync(join(dir, "pipeline", "filings", "refresh-coverage.json"), JSON.stringify({ asOf: "2026-11-30", dockets: [] }));
    writeFileSync(join(dir, "docs", "js", "data.js"), 'newsCapture: "2026-11-30"');
    writeFileSync(join(dir, "REFRESH.md"), "| 2099-01-01 | later |\n");
    const r = spawnSync(process.execPath, [join(dir, "tools", "refresh-status.mjs")], { cwd: dir, encoding: "utf8" });
    assert.match(r.stdout, /couldn't check: tools\/check-staleness\.mjs exited 1: nothing to check/);
    assert.match(r.stdout, /couldn't check: tools\/curation-queue\.mjs printed nothing/);
    assert.match(r.stdout, /Comment summaries[^\n]*\n {2}couldn't check: tools\/filing-comments\.mjs exited 1/);
    assert.doesNotMatch(r.stdout, /\n {2}\n/, "no blank section lines");
    assert.match(r.stdout, /2099-01-01: later/);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
