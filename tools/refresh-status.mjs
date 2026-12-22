#!/usr/bin/env node
// One report to start a refresh session from, in place of reading REFRESH.md, git state, the staleness
// check and the reading queue one at a time. Each section that cannot run says so instead of passing.
//
//   node tools/refresh-status.mjs
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const sh = (cmd, args) => spawnSync(cmd, args, { cwd: ROOT, encoding: "utf8" });
const last = (s, n = 1) => s.trim().split("\n").slice(-n).join("\n");
// A subprocess that could not start or printed nothing is "couldn't check", never an empty line.
const tool = (args, stream = "stdout") => {
  const r = sh("node", args);
  if (r.error) throw Error(`${args[0]}: ${r.error.message}`);
  if (r.status !== 0) throw Error(`${args[0]} exited ${r.status}: ${last(r.stderr || r.stdout || "no output")}`);
  const text = stream === "either" ? r.stderr || r.stdout : r.stdout;
  if (!(text || "").trim()) throw Error(`${args[0]} printed nothing`);
  return text;
};
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

/** Upcoming rows of REFRESH.md's When-to-run table: not struck through, first cell a date on or after today.
 * Undated rows ("open") are left out; they are standing items, not next steps. */
export function upcoming(md, today, n = 4) {
  return md.split("\n").filter((l) => /^\| /.test(l) && !/^\| ~~/.test(l))
    .map((l) => { const cell = l.split("|")[1].replace(/\*/g, "").trim(); const m = cell.match(/^(\d{4}-\d\d-\d\d)/); return { cell, date: m?.[1] ?? null, text: l.split("|").slice(2).join("|").replace(/\|\s*$/, "").trim() }; })
    .filter((r) => r.date && r.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date)).slice(0, n);
}

if (fileURLToPath(import.meta.url) === resolve(process.argv[1] || "")) {
  // Local date: toISOString() is UTC, which reads tomorrow every US evening and drops today's rows.
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const out = [`Refresh status, ${today}`];
  const section = (title, fn) => { out.push("", title); try { out.push(...fn().map((l) => "  " + l)); } catch (e) { out.push("  couldn't check: " + e.message); } };

  section("Git", () => {
    const branch = sh("git", ["branch", "--show-current"]).stdout.trim();
    const dirty = sh("git", ["status", "--porcelain"]).stdout.trim().split("\n").filter(Boolean);
    const ab = sh("git", ["rev-list", "--left-right", "--count", "origin/main...HEAD"]);
    if (!branch || ab.status !== 0) throw Error("git did not answer (" + (ab.stderr || "").trim() + ")");
    const [behind, ahead] = ab.stdout.trim().split(/\s+/);
    return [`${branch}: ${dirty.length} uncommitted path(s); ${ahead} ahead of and ${behind} behind origin/main (as of the last fetch)`];
  });
  section("Environment", () => {
    const r = sh("sh", ["tools/preflight.sh"]);
    if (r.error) throw r.error;
    const fails = r.stdout.split("\n").filter((l) => /FAIL|fix:/.test(l));
    return r.status === 0 ? ["preflight ok"] : fails.length ? fails : [`preflight exited ${r.status}: ${last(r.stderr || r.stdout || "no output")}`];
  });
  section("Coverage", () => {
    const cov = JSON.parse(readFileSync(join(ROOT, "pipeline", "filings", "refresh-coverage.json"), "utf8"));
    const data = readFileSync(join(ROOT, "docs", "js", "data.js"), "utf8");
    const cap = data.match(/newsCapture: "(\d{4}-\d\d-\d\d)"/)?.[1];
    return [`docket sweep through ${cov.asOf} (${days(cov.asOf, today)} day(s) ago); site newsCapture ${cap}`,
      `next sweep: sh tools/refresh.sh --sweep, then node tools/refresh-worklist.mjs <sheets dir>`];
  });
  section("Staleness (tools/check-staleness.mjs)", () => {
    const out = tool(["tools/check-staleness.mjs"]);
    const flags = out.split("\n").filter((l) => /^\s*•/.test(l)).map((l) => l.trim().slice(0, 160));
    return [...flags, last(out)];
  });
  section("Reading queue (tools/curation-queue.mjs)", () => [last(tool(["tools/curation-queue.mjs"]))]);
  section("Comment summaries (tools/filing-comments.mjs worklist)", () => [last(tool(["tools/filing-comments.mjs", "worklist"], "either"))]);
  section("Next dated steps (REFRESH.md, When to run)", () => upcoming(readFileSync(join(ROOT, "REFRESH.md"), "utf8"), today).map((r) => `${r.cell}: ${r.text.slice(0, 150)}`));
  console.log(out.join("\n"));
}
