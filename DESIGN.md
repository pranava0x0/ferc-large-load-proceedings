# DESIGN.md: FERC Large Load Proceedings

This site's visual and copy rules. The generic base file this replaced is in git history (before 2026-12-11) and in
the coding-best-practices repo; only the rules this site uses are kept here.

## 1. Identity

A ledger for one regulatory fight. The first screen answers two questions: where each grid operator stands, and
what happens next and when. The news stories written for the Dec 11 front page sit under the ledger in one folded
section. Everything else is reached through four sections (§ 9).

- **Reference:** a docket sheet set like a broadsheet. Serif headlines and pull quotes, one masthead line, hairline
  rules between rows.
- **Palette:** FERC's own (ferc.gov): deep teal `#0A6B63` for links and focus (`#08524C` for white-on-teal), slate
  `#323A45` for secondary text, gold `#F9D073` for the header rule, the next-deadline chip and the rule beside a pull quote only. Red
  (`--deadline`) means a deadline date and nothing else. The colors are context, not a claim of affiliation; the
  footer says so.
- **Type:** `--font-display` (system serif: Iowan, Palatino, Georgia) for headlines and pull quotes. System sans for
  everything else. Mono for docket numbers, accessions and dates in tables. No web fonts.
- **Structure:** hairline rules (`--rule`), flat surfaces. No gradients, no glass, no drop shadows on cards.

## 2. Copy

- **Quote the source.** A pull quote from the filing, order or transcript beats a paraphrase. Every quote carries
  its citation (source, page or timestamp) and passes `tools/verify-quotes.mjs` or `tools/verify-record.mjs`.
- **Plain version first.** A summary opens with a short version for someone who does not know FERC, and the technical
  summary follows it. The rules are in REFRESH.md § 4c. On a phone the Now opener has to leave all six operators on
  the first screen; `tools/nav-budget.mjs` checks it.
- **No eyebrows.** No small uppercase label above a heading. If a heading needs a label to make sense, rewrite the
  heading.
- **No ledes that explain the interface.** No subtitle that says what a section contains, how to use a control, or
  what a color means when a legend already does. A heading plus the content is enough.
- **Headlines are news.** Subject, verb, object: "Microsoft protests PJM's ride-through rule", not "Ride-through
  developments".
- **Displayed copy:** no em-dashes, no "X, not Y" constructions, ranges as "to", dates as "Dec 16".
- **Implications come from a named source.** What a ruling or filing means is a quote from a party,
  commissioner or the order, never the site's own forecast.

## 3. Interaction budget

Measured with `tools/nav-budget.mjs` at 375×812, 768×1024 and 1280×800 against `tools/nav-baseline.json`; CI fails a
route that costs more than its baseline.

- A tracked question costs at most 6 (taps plus screens scrolled) at every size, and no more than 0.3 over its
  baseline. The questions are in `tools/nav-questions.json`; `notes/navigation.md` has the cost table.
- No page needs more than **three screen-heights of scrolling** at 375 px to reach its last primary item. Past
  that, split it into sub-tabs or collapse it behind a `<details>`.
- A clickable thing looks clickable: underlined link text or a bordered chip. A row of plain text is not a link.

## 4. Layout

- Mobile first, breakpoints at 560, 640, 700 and 1024 px. A ledger row is a three-column grid, `84px / 1fr / auto`;
  under 560 px the date drops under the middle column and the gist truncates to one line.
- Content width runs to the window (`--maxw: none`) with clamp padding; long prose caps at about 72ch.
- Touch targets are 44 px on coarse pointers only (`@media (pointer: coarse)`); desktop chips stay chip-sized.
- Tabs and sub-tabs: one tablist per level, underline style for sub-tabs, ARIA tab pattern, hash-routed so every
  view has a URL.

## 5. Radii, shadows, motion

- Radii for new work: 4 (chips), 6 (inputs), 8 (cards, buttons), 999 (pills). Older rules still use 2, 3, 5 and 10.
- Shadows: one soft at-rest shadow (`0 1px 2px rgba(8, 82, 76, 0.06)`) is the only one in use. Ledger rows and
  news stories use rules.
- Motion: 90 to 200 ms color and transform transitions, never above 300 ms; honor `prefers-reduced-motion`.

## 6. Components in use

- **Story:** serif headline link, one factual sentence, an optional pull quote with a caption naming the speaker and
  linking the page or video second.
  Stories and dais quotes come from `D.meta.front` and are drawn by `newsFold()` on Now.
- **Date block:** mono date, countdown ("in 5 days"), what is due. Past dates drop off Now.
- **Ledger row (`.lg-*`):** the operator (a link to its market page), four stage marks with the stage in words, a
  one-line gist of its lead filing, and the next date with its docket. The first dated row takes `--deadline` red.
  Rows read `D.procedural.commentDates`, so a date that passes leaves its row with no edit.
- **Stage marks (`.stg`):** four bars for June order, filed, comments, FERC ruling. The group is `role="img"` with
  the stage in its `aria-label`, and the stage name is printed beside it.
- **Market summary (`.mk-head`):** a definition list of up to four rows (Ordered, Proposed, Next, Record) at the top
  of a market page. It hides while a search or theme filter is on.
- **Spotlight (`details.filing-brief`):** `D.meta.spotlight` as a closed disclosure at the top of Compare. Drawn
  open it moved the comparison table down most of a screen and seven navigation routes failed.
- **Source chip:** short source name, linked to the original (eLibrary accession, PDF page, or video timestamp).
- **Stance chip:** support, oppose, mixed, neutral colors from `--stance-*`, with the stance also in text.
- **`<details>`:** for anything secondary on a page. Keep the heading a real `<h2>`/`<h3>` inside the summary.

## 7. Traps this site has hit

- **`[hidden]` loses to an author `display:` rule.** `[hidden] { display: none !important }` is in styles.css; keep it.
- **`<details>` body with an author `display: grid|flex`** shows while collapsed. Put the layout on an inner wrapper.
- **Stale assets:** `?v=` tokens are content hashes from `tools/stamp-assets.mjs`. Preview on `127.0.0.1`.
- **Measure layout after it settles.** A height read right after a tab switch can be off by hundreds of pixels.
- **Enumerate from the registry.** Track lists, reform lists and operator lists iterate `D.tracks`, `D.categories`
  and `D.dockets`, never a hand-typed subset.
- **A legend entry for a state with no instances** advertises data that is not there. Render only states present.

## 8. Accessibility

Skip link first; landmarks (`banner`, `main`, `contentinfo`); `:focus-visible` outline in `--accent`; text and
background pairs at 4.5:1 or better; a glyph that carries a value keeps the value in `sr-only` text; color is never
the only signal.

## 9. Four sections over seven panels (2026-12-13)

- **The masthead links four sections:** Now (`#overview`), Markets (`#markets/<slug>`), Compare (`#compare`,
  `#compare/mw`) and Record (`#record`). Each answers one question: what is happening, what one operator did, how
  the six differ, where the source is. The seven panels and their addresses are unchanged.
- **Markets and Compare are views of the filings panel.** `paneSection()` in `docs/js/app.js` maps a pane to its
  section, and CSS keyed on `body[data-section]` hides the sub-tab buttons that belong to another section. A search
  or theme filter always shows under Markets, where its controls are drawn.
- **Record is an index page** (`.rec-index`), one hairline row per kind of material. It has to link every other
  panel; `tests/sections.test.mjs` checks that it does.
- **One masthead line:** site name on the left, the four links (`.topnav`) on the right, a 2 px gold rule under the
  bar. The current section carries `aria-current="page"`.
- **Docket pages carry the same bar.** `siteNav()` in `tools/build-docket-pages.mjs` copies the four links from
  `docs/index.html`, so a section added there reaches those pages on the next build.
