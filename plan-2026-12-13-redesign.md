# Redesign: four sections and a home ledger (2026-12-13)

Handoff for the branch `jam/laughing-heisenberg-27b8fb`. Nothing here is merged or pushed.

## Why

By mid-December every operator had answered its June 18 order with a section 205 filing, and the comment
windows were open. A reader asks what an operator proposed, who objects and when FERC rules. The site was
still arranged by document type: 7 tabs and 26 sub-tabs, with content starting 198 px down a 375 px phone.

## What shipped on this branch

| Section | Address | What it is |
|---|---|---|
| Now | `#overview` | A one-sentence status line, six ledger rows (operator, stage, next date), the next four deadlines, three folded background sections |
| Markets | `#markets/<pjm, miso, spp, caiso, isone, nyiso>` | The filings panel's market pane, opened by a summary: ordered, proposed, next dates |
| Compare | `#compare`, `#compare/mw` | The reform by market table, the reform rows that used to sit on Now, and the megawatts chart |
| Record | `#record` | An index page; the old tab bar sits under it and reaches ANOPR, Orders, Timeline, Discourse and Commissioners |

- The seven panels and their addresses are unchanged. `TABS` in `docs/js/app.js` is untouched.
- Markets and Compare are views of the filings panel. `paneSection()` maps a pane to its section, and CSS
  keyed on `body[data-section]` hides the sub-tab buttons that belong to another section.
- `#overview/reform/<key>` redirects to Compare. `#filings/<group>/<doc>` opens under Markets.
- The ledger reads `D.procedural.commentDates`, so a date that passes drops off its row with no edit. An
  operator with no open date reads "Awaiting FERC". No data file changed.
- `tests/sections.test.mjs` checks the nav links, the Record index links and the pane-to-section map.
- A search on a market page hides the six market summaries so the matches come first.

Measured on the local build at 375 × 812: content starts at 88 px (was 198), and Now is 1.9 screens (was 3.8).

## Left to do, in order

1. **Navigation budget: done.** Routes in `tools/nav-questions.json` follow the four sections and the
   baseline is re-recorded. Phone total went from 42.7 to 45.2; the table is in `navigation.md`.
2. **UAT scripts: done.** `tools/uat-playwright.mjs` walks the four sections: 63 panel checks (every panel,
   sub-tab and section address), 21 docket page checks and 78 goal measurements at three viewports, 0 failures.
   The run is logged in `uat.md`.
3. **Baked copy: done.** The footer sitemap and the "Read the site" block of `llms.txt` list the four sections
   and every destination under them. Three sentences in `data.js` that named a tab were reworded.
4. **Theme chips.** Hidden on market pages because they filter every market at once. They still show at
   `#record/other`. Decide whether they belong on a cross-market search page under Record.
5. **`D.meta.spotlight`: done, drawn on Compare (2026-12-14).** `tools/build-seo.mjs` and `tools/build-llms.mjs`
   still read it, so it was kept, and the user chose to draw it on Compare. `spotlightBrief()` in `docs/js/app.js`
   puts it at the top of the Compare section as a closed disclosure. Drawn open it moved the comparison table
   down 0.56 to 0.94 screens and `tools/nav-budget.mjs --check` failed; closed it costs 0.07 screens on a phone
   and nothing at the other two sizes.
6. **Docket pages: done.** `tools/build-docket-pages.mjs` copies the four section links and the icon from
   `docs/index.html`. The docket title moved from the masthead to an `h1` in the page body.
7. **Data refresh.** The docket sweep is from Dec 3. `node tools/check-staleness.mjs` flags 7 items.
8. **DESIGN.md: done.** Section 8.11 records the sections, the masthead, the ledger and the stage marks.

Found on the way and not done: the reading room (`docs/reading/`) has its own header that still links
"Filings" (`../#filings`), and Compare is 9.2 screens on a 375 px phone. Both are in `backlog.md`.

## How to check

```bash
node --test tests/*.test.mjs
```

```bash
sh tools/refresh.sh --check
```

Preview on `http://127.0.0.1:8131/` (launch config `ferc`), then open `#overview`, `#markets/pjm`,
`#compare`, `#record`, `#record/other`, `#filings/sc-miso` and `#overview/reform/cost`.

## Ship state (2026-12-14)

- **PR 53** is open from `jam/laughing-heisenberg-27b8fb` with four commits, the last being the review
  fixes (`cf1f62a4`). 236 tests and the navigation budget pass. Not merged.
- **Merge is waiting on one decision:** PR 52 (`jam/frosty-lichterman-9ffa6c`, a refresh to Dec 11 and a
  different front page) conflicts with this branch in 20 files. Decide which merges first. The second one
  needs its conflicts resolved by hand, and only one home page survives.
- **Data refresh to Dec 13** is committed on `jam/unruffled-nobel-47b17d` (seven commits, through
  `f3e0ef80`), cut from `main` without PR 52's data. It is not pushed and has no PR. It conflicts with
  PR 52 in 192 files. Its session reports 0 replies open and 0 summaries missing; its own
  `sh tools/refresh.sh --check` was still running when this was written.
- **Sub-sessions:** the redesign-leftovers session and the Dec 13 reading session are archived. The
  data-refresh session is left open until its branch has a PR.
- **Review state of PR 53 (2026-12-14):** CI `test` passes, `sh tools/refresh.sh --check` exits 0, and the
  Codex review of `cf1f62a4` reported no findings.

Next commands, in order:

```bash
gh pr checks 53
```

```bash
gh pr merge 53 --merge
```

Run the second only after the checks are green and the PR 52 order is decided. Then load the live site,
confirm the four-link masthead and the ledger are there, and report the merged commit.

## Merge order (2026-12-14, the user said "merge all, in order")

1. PR 52 (Dec 11 refresh, new front page): merged at `925a20d2`.
2. PR 53 (this branch): `main` merged in; the front page's stories and dais quotes are the folded "In the
   news" section on Now. Merge once CI passes: `gh pr merge 53 --merge`.
3. PR 54 (Dec 13 refresh, branch `jam/unruffled-nobel-47b17d`, worktree `../unruffled-nobel-47b17d`): its
   session was resolving conflicts with PR 52 when it hit a usage limit. After PR 53 merges, merge `main`
   into it again (never rebase), regenerate `docs/index.html` and the other generated files, run
   `sh tools/refresh.sh`, the tests and the quote verifiers, push, and merge. Its positions and summaries
   were read by a model and have not been reviewed by a person.
4. Then load the live site and check the masthead, the ledger, the news section and the dates; archive the
   refresh session.
