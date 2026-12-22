---
name: ferc-uat
description: UAT for the FERC Large Load Proceedings microsite. Runs the data gates and the two headless harnesses, adds a few exploratory checks, logs bugs to issues.md and ideas to backlog.md, and appends the run to uat.md. Use when the user asks to run UAT, QA, test the UI, or find bugs on this site.
---

# ferc-uat: user acceptance testing for this microsite

A UAT pass here checks what the test suite cannot: rendering, interaction, layout at three screen sizes,
and whether a guarantee the tests enforce reads correctly to a person. `uat.md` is this skill's memory:
every run reads it first and appends to it last.

## 0. Load context

Run `git rev-parse --show-toplevel` and `git branch --show-current` first; the checkout may be a worktree.
Then read `uat.md` (the newest run is at the top of "Learned pathways log"), the open entries in `issues.md`,
and `git log --oneline -10`. Areas changed since the last run date in `uat.md` get extra attention.

## 1. Serve the site

```bash
python3 -m http.server 8131 --directory docs
```

Load `http://127.0.0.1:8131/`, never `localhost`: the server sends no cache headers and the browser serves
stale `app.js` and `data.js` on `localhost`.

## 2. Baseline (every run; a failure is a regression for issues.md)

```bash
sh tools/refresh.sh --check                                # generated files current, gates and tests pass
node tools/check-staleness.mjs                             # nothing overdue
node tools/uat-playwright.mjs                              # every panel, section address and docket page
node tools/uat-filing-readers.mjs http://127.0.0.1:8131/   # the reading room at 375, 768 and 1280 wide
node tools/nav-budget.mjs http://127.0.0.1:8131/ "${TMPDIR:-/tmp}/ferc-nav" --check   # tap depth against tools/nav-baseline.json
```

Each script's header comment says what fails it. Run each on its own line and read its last line; a pipe
into `tail` hides a failed exit. In a cloud container, Chrome is `PW_CHROME=/opt/pw-browsers/chromium`.

## 3. Exploration (pick 3 to 5)

Choose from the newest entries in `uat.md`, recently changed areas, and these standing checks:

- Open three cited quotes from different markets; each `text.html#p-N` link lands on a page that holds the quoted text.
- Type a filer's name in a market's document filter; the list narrows, and clearing it restores the list.
- A reader page for a record-tier filing shows its filer as a named party, never "Individual No Affiliation"
  where the title names one, and "Also captioned in …" only for a tracked docket the sheet row lacks.
- Resize from desktop to phone without reloading; open disclosures stay open, nothing overflows.
- Keyboard only: the masthead sections, a market page and a reader page are reachable, with visible focus.

## 4. Write up

- `issues.md`: one dated entry per new bug with area, description, root cause (code bug, test bug or data bug)
  and status, in the file's existing format. Mark fixed entries with the date and the fix.
- `backlog.md`: new ideas with a priority, in the section they belong to; no duplicates.

## 5. Update uat.md

Add a dated run at the top of "Learned pathways log": what ran, at which sizes, the counts from each harness,
new paths worth repeating, and any check promoted to the baseline or dropped after three clean runs. Set
`_Last run:` to today's date.

## 6. Report

What was tested, each harness's pass and fail counts, new bugs (one line each), bugs fixed since the last run,
and the one fix to do first.
