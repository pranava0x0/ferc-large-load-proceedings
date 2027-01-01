/* Private people's contact details stay out of the published text (tools/mask_contacts.py).
 * Every name, address and number below is invented. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const mask = (text, individual = false) => {
  const run = spawnSync("python3", ["-c",
    "import sys, json; sys.path.insert(0, 'tools'); from mask_contacts import mask; a = json.load(sys.stdin); once = mask(*a); assert mask(once, a[1]) == once; print(json.dumps(once))"],
  { cwd: ROOT, encoding: "utf8", input: JSON.stringify([text, individual]) });
  assert.equal(run.status, 0, run.stderr);
  return JSON.parse(run.stdout);
};

test("a private person's signature block is masked in anyone's filing", () => {
  assert.equal(mask("Pat Example\n12 Sample Lane\nSpringfield, OH\npat.example@gmail.com\n555-010-1234"),
    "Pat Example\n[street address removed]\nSpringfield, OH\n[email removed]\n[phone removed]");
});

test("firm and agency contacts stay", () => {
  const firm = "Sam Sample\nSample & Sample LLP\n12 Sample Street\nsam@samplelaw.com\n(555) 010-1234";
  assert.equal(mask(firm), firm);
  const agency = "888 First Street, NE\nopp@ferc.gov";
  assert.equal(mask(agency, true), agency);
});

test("a firm's lawyer with a personal mailbox loses only that address", () => {
  assert.equal(mask("Sam Sample, Attorney\n12 Sample Street\nsamsample@yahoo.com\n(555) 010-1234"),
    "Sam Sample, Attorney\n12 Sample Street\n[email removed]\n(555) 010-1234");
});

test("service lists: a private filer's own domain and eLibrary's \"Person or Counsel\" heading", () => {
  assert.equal(mask("PAT EXAMPLE\n12 SAMPLE AVE\npat@mtyche.com\nExample Analytics LLC\n555-010-1234"),
    "PAT EXAMPLE\n[street address removed]\n[email removed]\nExample Analytics LLC\n[phone removed]");
  assert.equal(mask("12 SAMPLE AVE\npat@aol.com\nPrimary Person or Counsel\nof Record to be Served"),
    "[street address removed]\n[email removed]\nPrimary Person or Counsel\nof Record to be Served");
});

test("in a private person's own filing every contact detail is masked, and data is left alone", () => {
  assert.equal(mask("I live at 12 Sample Road North in Springfield. Call 555.010.1234 or pat@example.org.", true),
    "I live at [street address removed] in Springfield. Call [phone removed] or [email removed].");
  assert.equal(mask("Pat Example\nP.O. Box 12\nSpringfield, Missouri 00000\nDated: 1/1/2026", true), "Pat Example\n[street address removed]\nDated: 1/1/2026");
  const data = "Docket No. EL26-67-000, 195 FERC ¶ 61,211; 102 Gas CT units; $176 billion drawn by State Street; accession 20260126-5075";
  assert.equal(mask(data, true), data);
});

test("no committed filing text carries a private contact detail", () => {
  const run = spawnSync("python3", ["tools/mask_contacts.py"], { cwd: ROOT, encoding: "utf8" });
  assert.equal(run.status, 0, run.stdout + run.stderr);
  const checked = Number(run.stderr.match(/(\d+) files checked, 0 with/)?.[1]);
  assert.ok(checked > 1400, `checked ${checked} files`);
});

test("both DOCX checkers keep paragraphs apart, so a firm named elsewhere does not stop the masking", () => {
  const run = spawnSync("python3", ["-c", `
import pathlib, runpy, sys, tempfile, zipfile
sys.path.insert(0, "tools")
from mask_contacts import mask
lines = ["Example Utility LLC", "a", "b", "c", "d", "e", "Pat Example", "12 Sample Lane", "pat.example@gmail.com", "555-010-1234"]
w = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
with tempfile.TemporaryDirectory() as d:
    p = pathlib.Path(d) / "x.docx"
    with zipfile.ZipFile(p, "w") as z:
        z.writestr("word/document.xml", f'<w:document xmlns:w="{w}"><w:body>' + "".join(f"<w:p><w:r><w:t>{x}</w:t></w:r></w:p>" for x in lines) + "</w:body></w:document>")
    want = mask("\\n".join(lines)).split()
    assert "555-010-1234" not in want and "LLC" in want
    for tool in ("revalidate-archive", "extract-abeyance-docs"):
        got = mask(runpy.run_path(f"tools/{tool}.py")["docx_text"](p)).split()
        assert got == want, (tool, got)
`], { cwd: ROOT, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
});

test("a named filing loses the passage about the filer's family and keeps its page marker", () => {
  const run = spawnSync("python3", ["-c",
    "import sys; sys.path.insert(0, 'tools'); import mask_contacts as m; acc = next(iter(m.PRIVATE_PASSAGES)); first, last = m.PRIVATE_PASSAGES[acc]; t = f'Before. {first} x\\n--- PAGE 5 ---\\ny {last} After.'; print(m.drop_private_passage(t, acc)); print(m.drop_private_passage(t, '20000101-0000') == t)"],
  { cwd: ROOT, encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  assert.equal(run.stdout, "Before. [personal circumstances removed]\n--- PAGE 5 ---\n After.\nTrue\n");
});
