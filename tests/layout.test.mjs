/* sources/ is the data people take; pipeline/ is what the build tracks for itself. A branch cut before the
   split (2026-12-22) can re-create a moved file at its old path, where no tool reads it. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = (dir) => readdirSync(join(root, dir), { withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith(".")).map((e) => e.name);

test("no build bookkeeping file is back in sources/", () => {
  let checked = 0;
  for (const dir of ["filings", "comments"]) {
    for (const name of files(join("pipeline", dir))) {
      checked++;
      assert.ok(!existsSync(join(root, "sources", dir, name)), `sources/${dir}/${name} belongs in pipeline/${dir}/; merge its changes there and delete it`);
    }
  }
  assert.ok(checked > 0, "no pipeline files found");
});

test("the data guide and the bookkeeping guide name every top-level file beside them", () => {
  const guide = readFileSync(join(root, "sources", "README.md"), "utf8");
  const named = [...files("sources"), ...files("sources/filings"), ...readdirSync(join(root, "sources")).filter((n) => !files("sources").includes(n) && !n.startsWith("."))];
  // Dated write-ups are prose about the data, reachable from the root README.
  const prose = new Set(["README.md", "nov-10-brief.md", "perspective-coverage.md"]);
  for (const n of named) if (!prose.has(n)) assert.ok(guide.includes(n), `sources/README.md does not mention ${n}`);
  const pipe = readFileSync(join(root, "pipeline", "README.md"), "utf8");
  for (const dir of ["filings", "comments"]) for (const n of files(join("pipeline", dir))) assert.ok(pipe.includes(n), `pipeline/README.md does not mention ${n}`);
});
