# DESIGN.md: FERC Large Load Proceedings

This site's visual and copy rules. The generic base file this replaced is in git history (before 2026-12-11) and in
the coding-best-practices repo; only the rules this site uses are kept here.

## 1. Identity

A newspaper front page for one regulatory fight. The first screen answers three questions: what just happened,
what happens next and when, and where each grid operator stands. Everything else is one tap away.

- **Reference:** a broadsheet front page. Serif headlines, a dated masthead, hairline rules between stories, one
  lead story larger than the rest.
- **Palette:** FERC's own (ferc.gov): deep teal `#0A6B63` for links and focus (`#08524C` for white-on-teal), slate
  `#323A45` for secondary text, gold `#F9D073` for the header rule and the next-deadline chip only. Red
  (`--deadline`) means a deadline date and nothing else. The colors are context, not a claim of affiliation; the
  footer says so.
- **Type:** `--font-display` (system serif: Iowan, Palatino, Georgia) for headlines and pull quotes. System sans for
  everything else. Mono for docket numbers, accessions and dates in tables. No web fonts.
- **Structure:** hairline rules (`--rule`), flat surfaces. No gradients, no glass, no drop shadows on cards.

## 2. Copy

- **Quote the source.** A pull quote from the filing, order or transcript beats a paraphrase. Every quote carries
  its citation (source, page or timestamp) and passes `tools/verify-quotes.mjs` or `tools/verify-record.mjs`.
- **No eyebrows.** No small uppercase label above a heading. If a heading needs a label to make sense, rewrite the
  heading.
- **No ledes that explain the interface.** No subtitle that says what a section contains, how to use a control, or
  what a color means when a legend already does. A heading plus the content is enough.
- **Headlines are news.** Subject, verb, object: "Microsoft protests PJM's ride-through rule", not "Ride-through
  developments".
- **Displayed copy:** no em-dashes, no "X, not Y" constructions, ranges as "to", dates as "Dec 16".
- **Implications come from someone on the record.** What a ruling or filing means is a quote from a party,
  commissioner or the order, never the site's own forecast.

## 3. Interaction budget

Measured with `tools/uat-playwright.mjs` at 375, 768 and 1280 px.

- Any leaf (a filing, a quote, a deadline, a commissioner remark) is at most **two taps** from the home page.
- No page needs more than **three screen-heights of scrolling** at 375 px to reach its last primary item. Past
  that, split it into sub-tabs or collapse it behind a `<details>`.
- A clickable thing looks clickable: underlined link text or a bordered chip. A row of plain text is not a link.

## 4. Layout

- Mobile first, breakpoints at 640 and 1024 px. Desktop front page: lead story in two thirds, "Coming up" rail in
  one third. Tablet and phone: one column, lead first, then the rail.
- Content width runs to the window (`--maxw: none`) with clamp padding; long prose caps at about 72ch.
- Touch targets are 44 px on coarse pointers only (`@media (pointer: coarse)`); desktop chips stay chip-sized.
- Tabs and sub-tabs: one tablist per level, underline style for sub-tabs, ARIA tab pattern, hash-routed so every
  view has a URL.

## 5. Radii, shadows, motion

- Radii: 4 (chips), 6 (inputs), 8 (cards, buttons), 999 (pills).
- Shadows: at most one soft at-rest shadow (`0 1px 2px rgba(0,0,0,.06)`) and one elevated
  (`0 4px 18px rgba(0,0,0,.08)`). Front-page stories use rules, not shadows.
- Motion: 90 to 200 ms color and transform transitions, never above 300 ms; honor `prefers-reduced-motion`.

## 6. Components in use

- **Story:** serif headline link, one factual sentence, an optional pull quote with its cite chip.
- **Date block:** mono date, countdown ("in 5 days"), what is due, a track pill. Past dates drop off the front page.
- **Operator card:** operator name, status pill, next date, one line from the filing matrix, link to the filing.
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
