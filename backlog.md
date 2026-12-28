# backlog.md

- **Collect RM26-4 comments filed after June 24 (2026-09-24, medium; carried from closed PR #21).** The analyzed
  corpus ends June 24. September accessions `20260908-5076` and `20260914-0001` were seen on the docket sheet
  and are not in `sources/`. Reconcile the whole period since, download bodies, assign manifest buckets, then
  extract in batches of at most five. Keep new unreviewed records out of the existing stance denominator.
- **Human review of RM26-4 comment summaries (2026-09-24, medium; carried from closed PR #21).** Quote and style
  checks cannot prove completeness or stance. Start with conditions and objections that would change policy.
- **Comment analysis, next chunks (2026-11-29, medium).** Chunk 1 is done: 36 filings across the six show cause
  dockets, three response dockets and NERC RR27-1, about 707K agent tokens. Sized and waiting for a go-ahead:
  MISO LARS (24 filings, 107K body tokens), MISO ZGIA (11, 45K), MISO IRR (14, 76K), ATC (5, 19K); then the PJM
  rounds, which are an order of magnitude larger: co-location (161 filings, 1.07M), large load definition
  (73, 475K), backstop (63, 386K), governance AD26-7 (108, 453K). Add each id to `ROUNDS` in
  `tools/filing-comments.mjs`. Comments on the November response filings are mostly due Dec 7 to mid-January;
  rerun `corpus` and `worklist` after each ingest.
- **A person should review the 36 comment summaries (2026-11-29, medium).** They are model-read with
  `verified: false`. Quotes are checked against the text by code; stance and bin choice are not.
- **Parameter table gaps (2026-11-29, low).** MISO's behind-the-meter rule is "None read". PJM's Readiness
  Deposit amount and NYISO's security terms were not found in the transmittal pages searched and may sit in the
  tariff sheets.

- **`core-data.js` is the largest blocking asset (107 KB gzip, 374 KB raw; checked 2026-11-23).** (medium)
  `build-delivery-data` already split the News bodies into lazy `news-data.js`, and comments and the record tier
  load lazily. Every tab still reads `D.SOURCES` from the core file, so a further cut (timeline bodies, sources
  per tab) needs a design, not a move. Measure with the throttled pass in uat.md before and after.

- **Comment-date board, next steps (2026-11-28, medium).** The board shipped on Timeline (`#timeline/dates`,
  `procedural.commentDates`) for the 29 dockets filed in answer to the show cause orders. Still to do: carry it
  into `llms.txt` and the docket pages; add the dated steps outside those filings (ER27-454 on Nov 30, EL27-11 on
  Dec 21, the EL26-108 briefs on Jan 11); add RD27-3's Dec 17 date (now a Timeline deadline only). Done 2026-11-29: the Nov 13 notice is committed and
  ER27-484's date is tested.
- **NERC lane (2026-11-29, medium).** The registry (RR27-1) and standards (RD27-3) are on the Timeline and in
  Filings as context. Worth a card on the Now tab if FERC acts: it is the first time end-use customers would be
  registered, and data center groups contest the authority. The Dec 17 comments on the standards were read 2026-12-27; nine have positions.
- **Unread from the Nov 16 week (2026-11-29, low; was medium).** LS Power Grid New York, the smaller California owners,
  SPP's deficiency response (20261119-5176), PJM's EL25-49 withdrawal motion, Rep. Spartz's Nov 10 comment
  (20261110-4002), three short RR27-1 comments. As of 2026-12-19 LS Power (20261116-5286), SPP's deficiency response and
  Rep. Spartz's comment are in the reading room; the rest were not checked.
- **Retail agreements filed at FERC out of caution (2026-11-29, low).** Cheyenne Light filed Microsoft's three
  facility agreements citing the PJM order. Search for other utilities doing the same; it would show the orders
  reaching past the six RTOs.
- **Intervenor matrix (2026-11-28, medium).** Who intervened where: Google in about 17 regional dockets, API in 6,
  SEIA in every California owner docket. The doc-less intervention rows are already in `sheet-baseline.json`.
- **Read SPP's EL26-68 response when it posts,** and run the SPP applicant search skipped on Nov 28.

- **Theme chips on market pages (2026-12-14, low; carried from the redesign plan).** They are hidden there because they
  filter every market at once, and still show at `#record/other`. Decide whether they belong on a cross-market search page.
- **idea (2026-07-14, LOW) — let the "from record to rule" strip collapse.** UAT: the strip is always
  expanded (~260px, ~0.3 viewport) above the stance groups, so a reader who just wants the letters scrolls
  past it every time. It is intentionally the expert's first read, but a remembered collapse toggle (or
  auto-collapse on repeat visits within a session) would cut scroll for browse-heavy use. Low priority.
- **planned 2026-07-14 (medium; was HIGH, partly built) — policy-options layer + record-to-rule crosswalk: see [policy-analysis-spec.md](notes/policy-analysis-spec.md).**
  Status 2026-12-19: phase C shipped (`policyMap` in `data.js`, the "from record to rule" strip in `app.js`), and
  the camp heatmap covers part of H. Phase B (option cards from the clustered quotes) and the camp profiles are
  not built. Demoted because the site's center moved to the November filings; RM26-4 is now one track of several.
  The next comment-analysis increment, aimed at SMEs and regulatory experts: the current analysis stops at
  topic × stance (69% of bins read "support"), while ~1,200 concrete policy asks already sit extracted in the
  summaries-v2 quotes with no surface. The spec: (B) cluster each issue's quotes into auditable **policy
  options** (proposal / condition / objection, backers by camp, implementation vehicle) with deterministic
  validators and a gated audit; (C) a hand-authored, cite-backed **policyMap crosswalk** per issue — what DOE
  proposed, what the record said, what the June 18 orders did (directed / briefed / resolved in E-2 / silent,
  verbatim order quote + page), and where it can still land (Aug 17 show-cause filings, Section IV briefs,
  E-2 paper hearing, RM26-4); (D) the By-issue reader gains a "from record to rule" strip + "what's on the
  table" option cards, and its empty landing pane becomes the one-screen **policy map**; (H) **camp profiles**
  per stakeholder bucket — computed footprint, "in their words, what's at stake" (own-quotes only), and a
  curator industry-context line, plus a camp filter in the reader — so respondent-type impact is a surface,
  not a reader exercise. Also: normalize the 673-slug emergent-topic tail behind a committed canon. Quality
  bar binding throughout (2026-07-14): cite accuracy, auditability, quote-in-context fidelity (extraction
  always carries the letter's own framing), descriptive option names, three visibly distinct lanes. Start
  with phase C (curator-only, zero LLM). Upgrades rather than duplicates the ux-plan roadmap: absorbs P1
  #10a, replaces P2 #11, extends P1 #6; P1 #10 (OCR + Haiku re-author) becomes its gating phase A.
  Sequences and supersedes several open items below (issue-outline navigation, multi-select token filter,
  procedural status board, Discourse freshness filter, comments-tool benchmark ideas) into one prioritized
  P0/P1/P2 roadmap with specs. (That July 2026 roadmap, `ux-improvement-plan.md`, was deleted 2026-12-22 after the December redesign; it is in git history.)
- **low — re-fetch the ETI holdout** (`20251121-5225`, Energy Trading Institute): renders + clicks but won't download
  (served inline). Inventoried + re-downloadable; the corpus reads 272/273. See `issues.md`.
- **requested 2026-06-26 / medium — explore a multi-select / token search on the All-comments filter.** Today
  the search box holds one substring and the tag bar replaces it on click. Explore letting several tags stack
  as removable tokens (AND/OR) so you can compose "PJM + Cost + opposes". Design question: token chips in the
  input vs. a multi-select facet model; AND vs OR semantics; how it interacts with free-text. Spec before build.
- **medium — add published-date discipline to Discourse sources.** Discourse now aims to show reaction to the
  June 18 orders, not pre-order background. Add a `published_at` (or `source_date`) field to every `SOURCES`
  record used by `D.reception`, `D.media`, and `D.voices`, then add a test that rejects any Discourse source
  dated before 2026-06-18 unless it is explicitly marked as background and rendered in a separate context lane.
- **medium — give Discourse a source-type/freshness filter.** The tab now mixes trade press, law-firm alerts,
  social posts, public reaction, operator voices, and long-form context in one surface. Split or filter by
  post-order source type (press/law, social, industry, advocacy, public reaction), with visible source dates so
  readers can tell fresh reaction from slower background analysis.
- **low — rebalance the Discourse voice roster.** The post-order scan made the voice section broad enough that
  some cards feel more like context than live reaction. Trim to the strongest 20 to 25 voices, or add a
  "show more" pattern per group so the first screen carries the clearest post-order arguments.
- **partially done / low** — Respondent lists are now captured **in full** per docket (done 2026-06-24)
  and a compact per-docket Section IV "what FERC presses this system on" ships. What remains: the deeper
  verbatim enumeration of every Section IV briefing question per order (PJM's were read in full; the other
  five were distilled from the verified directive set, not read end-to-end).
- **medium** — Add the FERC "Items E-7–E-12: RTO/ISO Show Cause Orders" presentation deck and the
  Quick Reference one-pager once retrievable (both currently Cloudflare-gated / not archived).
- **low** — Dark theme token set (palette is defined; wire the toggle + JS re-paint).

- **low — `procedural.filings` rows that cover several filers carry one `accession`** (from the 2026-08-04
  PR #17 review; its other three items were fixed 2026-11-21). EL26-67's abeyance step covers both PJM and the
  Indicated PJM Transmission Owners. The prose is honest about it, but it is lossy against one record, one
  origin; consider an `accessions: []` array if this recurs.

### Critique / analysis leads (from the 2026-06-24 news refresh)

- **medium** — Develop the **non-RTO coverage gap** into an explicit "what's *not* covered" note:
  environmental advocates flag that utilities outside an RTO (Southeast — NC, TN, AL, GA) face only
  voluntary, not mandatory, compliance even amid heavy data-center buildout (pairs with Devin Hartman's
  non-RTO critique already in Discourse).
- **medium** — Vet and possibly surface the **demand-side / hyperscaler** framing (NVIDIA's June 18
  blog) and its **LBNL** claim that a 10% rise in state electricity consumption correlates with ~6¢/kWh
  lower retail prices. AI-industry PR plus a striking empirical claim — audit against the LBNL primary
  and label as contested before any use; do not ship the stat as fact.
- **low** — ~~Add the **DOE statement applauding FERC** (energy.gov)~~ **done (2026-06-28)** — added the
  June 18 DOE applause statement as the `doeApplaud` source and a **Secretary Chris Wright** voice (the
  directing agency declaring victory; adds the executive-branch / right-leaning perspective). Still open:
  **E&E/Politico** coverage as reaction sources. ~~Bloomberg Law read ("Energy Regulator Staves Off Critique…") on how the orders
  were drafted to pre-empt the jurisdictional challenge~~ **done (2026-06-27)** — added as the
  `bloomberglaw` source, a Jennifer Danis voice (litigation-durability), and a "Built to survive appeal"
  consensus line in Discourse.
- **low** — Capture the **state consumer-advocate** stranded-asset / timing-mismatch concern (PA, DE,
  NJ): near-term large-load need vs. the decades-long life of the gas plants and pipelines built to serve it.

### Improvement leads (from the 2026-06-27 discourse scan: X, trade press, consumer/academic voices)

Each idea is tied to what the FERC/energy discourse is actually doing right now, not a guess. The scan ran
across trade/law press, X (Ari Peskoe, Travis Kavulla, Sec. Wright, Ramez Naam, Art Berman, @FERC),
analyst pieces (Bloomberg Law) and consumer coverage (Consumer Reports). Reddit/Bluesky returned little
indexable thread-level signal; the lay concern they carry ("who pays on my bill?", "is this federal
overreach?") is folded into ideas 2 and 5.


- **medium (was high; demoted 2026-12-19, no work since June) — a "who pays" cost-shift explainer that lands the bill stakes.** Cost allocation is the single
  most-discussed angle, but the public frame is the household bill, not the tariff. Ground the existing
  transmission-vs-retail bifurcation in the concrete story the discourse runs on: the March 2026 tech
  "ratepayer protection pledge" (Microsoft, Anthropic and others to build/buy and pay for their own
  infrastructure), reported residential spikes (a Virginia ~$281 bill, Jan 2026), 30+ states with 300+
  data-center bills, demand ~80→150 GW by 2028, and Ari Peskoe's argument that FERC's 1994 transmission-
  pricing policy lets utilities socialize data-center upgrades. Pairs with the new "affordability backstop
  is split" friction line. Label estimates/contested claims as such; audit each figure to a primary before
  shipping (do not ship the LBNL price-correlation stat or PR figures as fact — see the existing lead).

---

## Comments-tab UX ideas — from a scan of public-comment-processing tools (2026-06-30)

Surveyed how dedicated comment-analysis platforms present mass public comment (DocketScope, SmartComment,
Konveio, the federal CDO Council "Comment Analysis" pilot, ICF/CommentWorks, and the academic comment-viz
literature). Patterns worth borrowing for our read-only, static RM26-4 Comments tab, ranked by value/effort
for a zero-dependency site:

- **MEDIUM — Form-letter / near-duplicate clustering with collapse + count.** The single biggest UX win in
  every federal tool: detect mass-campaign/identical submissions and collapse them into one row with an
  "N identical/near-identical" badge so they don't drown the unique substance. Our 273 are mostly distinct
  orgs, but worth a near-duplicate pass (shingled/MinHash on the extracted text) to confirm and to label
  any campaign clusters. Data-layer (build step) + a collapse affordance in the list.
- **MEDIUM — Top-phrases / keyword-frequency chips per lens.** Academic viz tools show a per-cluster phrase
  cloud. Lightweight version: top distinctive terms per reform/region computed from the keyword pass,
  rendered as a small chip row under each theme. Cheap, additive, no new data model.
- **LOW — "Similar filers" links.** Several tools surface "comments most closely related." Useful but heavy
  for a static site (needs a similarity matrix); defer.
- **LOW — Interactive geographic map of comments.** SmartComment maps comments by location. We have the six
  RTO-region tags, but a US map adds real page weight to a deliberately light site; a region-faceted list
  (already have region filtering) covers most of the value. Defer unless region geography becomes a focus.
- **Already have (parity check):** faceted search/filter by org/type/lens/position, drill-down to the
  audit trail (quotes → eLibrary), per-tag match counts, and a quote-centric extraction view. These match
  the table-stakes features of the commercial tools.

Sources: [DocketScope](https://www.docketscope.com/public-comment-software-comment-analysis-tool/) ·
[Federal CDOC Comment Analysis toolset](https://resources.data.gov/resources/cdoc_comment_analysis/) ·
[SmartComment](https://www.smartcomment.com/features/) ·
[Konveio analytics](https://www.konveio.com/features/analytics-reporting) ·
[ICF GenAI comment analysis](https://www.icf.com/clients/technology/regulations-gov-gen-ai-public-comment-analysis).

---

## Comment-summary model tier — normalize + verify (2026-06-30)

- **MEDIUM — human verification pass (feedback alignment).** All 268 are `verified:false`. Curate a
  sample, stamp `verified_at`, and feed each curator edit back as a few-shot example (the PNNL loop).
  No recall baseline exists yet (see `issues.md`); a small SME-selected gold set would let us measure it.
- **MEDIUM — fuller pass on the 8 large filings (>120 KB).** Page-windowed map-reduce over the whole
  body instead of the front-slice read, so a position buried in an exhibit isn't missed (`issues.md`).

State today: 268 audited summaries, all `provenance.verified:false`, split **Sonnet 4.6 ×183 / Haiku 4.5
×62 / Opus 4.8 ×22 (the flagships) / 1 unlabeled**. The flagships were deliberately re-authored on Opus
after starting as Haiku, i.e. Haiku quality was judged insufficient where it mattered most. Established
facts (agent-runs.md Runs 5–9): the full corpus cost **~13M tokens regardless of model** — token COUNT is
set by the per-agent floor (~25–30K) and the verbatim-quote validate→fix loop, not by the model; Haiku
even *loops more* (~25 tool calls/agent), so it's cheaper per token but not fewer tokens, and lower
quality. So model choice moves **$/token and quality, not token count.**

Recommended next steps, in order:

- **MEDIUM — Re-author the 62 Haiku summaries on Sonnet** (or Opus for any high-profile filer) to lift the
  whole corpus to at least the Sonnet floor and retire the weakest tier. Bounded job (~62 × ~50K ≈ 3.1M
  tokens); run in budget-sized, checkpointed chunks (commit per chunk) per the self-healing worklist —
  never a single fan-out (see the Run 8 budget blowup). Stamp `provenance.model` on the rewrite.
- **MEDIUM — Stamp `verified_at` via a sampled human/deterministic pass.** Everything is `verified:false`.
  The next real quality lever is not another model swap but verification: spot-check a stratified sample
  (by org type + by model tier), fix, stamp `verified_at`, and fold each human edit into a few-shot
  example for any future re-runs (the feedback-alignment loop in CLAUDE.md's AI-cost section).
- **LOW — Batch several short filings per agent** before any re-run. This is the only lever that actually
  cuts token COUNT (removes the per-agent floor); pair it with the Haiku→Sonnet rewrite so the rewrite is
  cheaper than the original pass, not just better.
- **Decision: drop Haiku for this task.** No token-count benefit, measurably more validate-fix looping,
  and a quality gap the flagship re-authoring already conceded. Default workhorse = **Sonnet**; reserve
  **Opus** for synthesis/judgment-heavy flagships; keep the deterministic keyword + linter gate in front
  of any LLM audit (that gate, not the model, is where the savings are).

---

---


- **LOW (2026-07-28)** — **Revisit the `none-observed` legend wording.** PJM's 30-day report was
  reported filed in trade press but could not be verified this pass, so its cell derives to
  `none-observed` ("our checks found nothing"). That is honest about our evidence but a reader could
  take the empty cell as "PJM did not file," which is probably false. Raised in the PR #14 self-review
  and deliberately left; the fix, if any, is the wording rather than the data. A third status for
  "reported but unverified by us" is the alternative, at the cost of vocabulary for one row.

- **LOW (2026-07-28)** — **AD26-7 has no committed primary document.** The governance track ships as
  timeline events plus a track card, with a pointer from the Dockets tab, because there is no order
  PDF to page-cite. If FERC issues its post-conference notice with the structured question set, that
  becomes a quotable primary source and the track earns a Dockets-grade card.

- **MEDIUM (2026-07-28)** — **`robots.txt` on a Pages project site is at the wrong path.** It is
  served at `/ferc-large-load-proceedings/robots.txt`, but crawlers read `pranava0x0.github.io/robots.txt`
  (the user-site root), which this repo does not control. The file documents intent and the `<meta
  name="robots">` tag does the actual work, so nothing is broken; worth knowing that the `Sitemap:`
  line in it is largely decorative. Submitting the sitemap directly in Google Search Console is the
  reliable path.

- **LOW (2026-07-28)** — **Consider `BreadcrumbList` / `Dataset` JSON-LD.** The page ships a `Report`
  entity. If per-docket pages land, each should carry its own `Report` or `Legislation` entity with
  `datePublished` and the FERC cite, and the comment corpus arguably qualifies as a `Dataset` (273
  filings, structured, openly licensed), which is a rich-result type worth testing.

- **LOW (2026-08-09; was medium, demoted 2026-12-19: rehearing requests now show as Filings rows by proceeding)** — **A "rehearing" column for the filing matrix.** `procedural.steps` already
  has a `rehearing` step (statutory 30-day deadline, Jul 20), but `procedural.filings.steps` only
  tracks `report` / `abeyance` / `showcause`. This sweep found real rehearing requests (PJM's docket
  and the E-2 docket, confirmed via Constellation's Aug 4 answer), which currently live only as
  timeline prose, not as a matrix row with an accession. Adding the column is a small schema change
  but touches the matrix's render logic and its tests; deserves its own pass rather than folding into
  a refresh. The underlying rehearing filings themselves are also still unconfirmed on eLibrary by
  direct accession (see `REFRESH.md`'s gotcha on multi-docket filings not cross-listing); a future
  session should also try to find their own accession numbers before adding the column.


## From the 2026-11-09 refresh (Filings and Commissioners tabs)

- **Low (was high; demoted 2026-12-19, six weeks stale; NERC's standards are on the Timeline since):** validate and ship the Nov 2 to Nov 9 news findings (Rosner at DERVOS Nov 5, NERC's computational-load
  standards Oct 26, ICF on the backstop refiling, the Nov 3 midterms) through the Sonnet validation pass.
- **Medium:** add tenets for documents already in the corpus but not on the Filings tab (the DOE §403 letter,
  the CEBA/DCC letter, PJM's Nov 5 MC materials once posted).

## From the 2026-11-15 refresh (interaction depth)

- **Medium:** a document inside a long proceeding still costs 3 clicks and about 2 screens of scroll on desktop (4 on a phone) when reached by browsing: MISO LARS has 14 rows. The find box gets there in 3 with no scroll. Options to measure: a per-proceeding filer index, or sorting the answering document first.
- **Low:** All comments search stays at 4 interactions (tab, sub-tab, tap, type). A global search box in the masthead would make it 2.
- **Low:** verify and ship the three queued items in REFRESH.md (Market Monitor Nov 12 statement, RTO Insider NEPOOL and NYISO pieces, Latitude on CHILLS).

- **Medium (2026-11-18): phone depth for documents found by browsing a long proceeding.** UAT goals m, n and r cost
  7 to 8 on a phone (open a proceeding, scroll its list, open the document). Options: a per-proceeding find box, or
  collapsing a proceeding's older documents behind "N earlier". The Overview links and the find box already reach
  the newest documents in 1 to 3.
- **Low (2026-11-18): tag reform keys on the remaining Nov 16 transmission owner filings** (NYTOs ER27-529, LSPGNY
  ER27-518, the 15 California TOs) once their readings exist, so the crosswalk counts them.
- **Medium (2026-11-21): read the remaining positional filings outside the watched proceedings.** `node tools/curation-queue.mjs`
  counts them: PJM co-location 147 of 148 unread, governance 75, registry 59, backstop 48, MISO IRR 8, ZGIA 5, ATC 5.
  Mostly settled history; work in chunks per proceeding with the same position format.
- **Low (2026-11-23): three positions need a human call on their stance.** Constellation's and FirstEnergy's
  rehearing requests of the Sep 29 backstop order (ER26-3380-001) seek rehearing of specific determinations,
  which reads as "opposes in part", but tenets.json labels both "against". Pick one and set both files. Rep.
  Spartz's moratorium letter fits none of the stances. 19 other unstanced entries are operators' own filings
  or point at FERC's document rather than the speaker's, and should stay unstanced.
- **Won't fix (2026-11-21): banning "unlock" and "comprehensive" in comment summaries.** About 30 summaries use
  them, nearly all in the commenter's own sense ("a comprehensive final rule", "unlock 76 GW"). The register
  lint in validate-summaries keeps its narrower list.

- **fetch-filing-originals reports a phantom failed file** (low). On 20261124-5257 it listed four files where
  eLibrary's file list has three, and reported the fourth as "no PDF, DOCX or text file captured". Find which row
  it reads as a file (likely the Document Info or Generate PDF control) and skip it.

- **Archive struck When-to-run rows** (medium). REFRESH.md is about 64 KB and every refresh reads it in parts;
  about 25 struck-through rows in the When-to-run table are history. A `tools/roll-when-to-run.mjs` could move
  rows older than the coverage `asOf` into a history file. (Session-history review, 2026-11-30.)
- **Draft the refresh PR body from the run** (low). PRs 29, 33, 44, 48 and 50 share one skeleton (sheets swept,
  new accessions, positions, checks). A script could fill it from the worklist, the diff stat and the refresh log.
- **Position packets on pleading paper** (low). `position-packet.mjs` keeps line numbers from numbered-line PDFs
  (Tesla, 20261130-5296) and splits their paragraphs poorly; strip the margin numbers when most lines start with one.
- **Read the Dec 8 consolidation motion (2026-12-13, low).** The motion to consolidate ER27-25, ER27-526 and
  ER26-3552 is in the reading room and not on the Timeline. (The two court petitions on the backstop order are
  on the Timeline since the Dec 11 refresh.)

## From the 2026-12-13 redesign (four sections)

- **Reading room header** (medium). `docs/reading/` pages carry their own header with a "Filings" link to
  `../#filings`. Give them the four section links the docket pages now copy from `docs/index.html`.
- **Compare is 9.2 screens on a phone** (medium). Reaching DOE's proposal on flexible service costs 8.79 from Now
  at 375 px, against 5.73 through Record, Orders, Five reforms (UAT goal y, 2026-12-13). A jump row or closed
  reform rows would shorten it.
- **Theme chips on a cross-market page** (low). They show only at `#record/other` and filter every market; UAT goal
  s reaches them in 4 steps on a phone.
- **A newest-documents list** (low). The redesign removed the Newest documents list from the filings panel, so UAT
  goal v (the newest document in two taps) was retired. The Record index could carry one.


## From the 2026-12-14 review of the four-section redesign

- **Overdue filing reads "Filing due" (low).** `marketState()` has no overdue state, and a market whose
  only open row is an answer deadline reads "Comments open". All six have filed, so nothing shows it today.
- **Spotlight heading inside a `summary` (low).** Some screen readers drop `role="heading"` on a child of
  a summary. Move the heading outside the disclosure or drop the role.
- **`#compare/reform/<key>` drops the key from the address (low).** The row opens, the URL becomes
  `#compare`, so the opened row cannot be shared.
- **Section tests read the source text (low).** Two tests in `tests/sections.test.mjs` assert that a
  rule or redirect is written, not that it works; `tools/uat-playwright.mjs` is the working check.

## Pruned 2026-12-19

Checked each open item against `docs/js/app.js`, `docs/js/data.js` and `sources/filings/`. Removed as done:

- EL27-21 and EL27-27 in the sweep baseline (two entries): added in this refresh, with ER27-520-001, ER27-529-001,
  ER26-3531-001, ER26-3650-001 and ER27-815-000.
- Procedural status board (high): the comment-date board (`procedural.commentDates`, `#timeline/dates`) and the
  masthead's next-deadline chip. The older 30-day report tracker it superseded went with it.
- Contract terms compared (high) and curtailment triggers compared (low): the `commit` and `flex` rows of
  `sources/filings/response-parameters.json`, filled for all six markets on Compare.
- Stance-by-reform visualization (high) and issue-outline navigation (high): "Where commenters land on each reform"
  stance bars and the By-issue reader on the Comments tab.
- Legislation lane (medium): BAAJA is traced to Pub. L. 119-155 and on the Timeline.
- Nov 30 comment watch: those filings were read in the Nov 30 and Dec 3 refreshes.
- OCR of the four image-only RM26-4 scans: done, with OCR sidecars (issues.md, 2026-06-24 entry).
- `og:image` card: `docs/og-card.png` and its meta tags ship.
- eLibrary verification queue (2026-07-28): the informational reports are in the record tier from the full sheet sweeps.
- ER26-3380 as its own track: it is a proceeding on Filings with its own group.
- Three struck items whose fixes are recorded (first-load budget twice, `D.meta.spotlight`).

Demoted: the policy-options layer (high to medium; phase C shipped), the "who pays" explainer (high to medium), the
Nov 2 to 9 news validation (high to low), the Nov 16 week reading (medium to low; three of its filings are now captured), the rehearing column
(medium to low).

## 2026-12-20: from `tools/extract-filing-details.mjs`
- ~~**Show the party a filing names where the sheet's filer is a placeholder** (medium).~~ Done 2026-12-20:
  `filerNames()` in `build-record-data.mjs` takes the party from the title for "Individual No Affiliation" and
  Earthjustice, and folds FERC's sheet aliases into "FERC". One lower-case title (20260803-5143) keeps the placeholder.
- **First real sweep with eLibrary's API row** (medium). The sweep now attaches each row's `DocumentsItem` as `api`,
  and ingest keeps `elibrary: {category, filers, commentsDue, fercCite}`. Check `apiRows` in the next sweep's
  checkpoints and that new record-tier entries carry `elibrary`. Then consider `elibrary.filers` as the filer list.
- **Cross-listing** (low). Reader pages say "Also captioned in …" on 40 filings, which still join one proceeding group
  by their first sheet docket. Decide whether a filing should join every captioned proceeding.

- **SPP competitive bidding complaint (EL27-7), considered 2026-12-27, small.** Read for the Dec 17 deep dive and left out: the case is about who may build urgent
  transmission projects. It has useful load figures if it is ever added: SPS reports nearly 21 GW of large load requests (accession 20261217-5373, PDF p. 10).

## 2026-12-27: focus list from a check of public commentary on the large load cases

Each item was checked against the filings first. Done in the same pass: readings of SPP's response and its three tariff filings, four
readings of comments on them, two comparison rows (what cuts non-firm service, and how often), and FERC's Jan 15 BAAJA date.

- **Is curtailment bounded? (high).** The trigger rows show the price or event that cuts service. A text search of the six operators' transmittal
  letters found no yearly limit on hours. Search the tariff sheets and affidavits for one, then add a row for limits on hours, notice and
  duration. Silverton (20261221-5383, p. 14) and Plus Power (20261209-5222, p. 4) both ask for limits.
- **Who pays if the data center leaves (high).** Compare security across the filings: amount, term, who posts it, parent
  guarantees, and what happens on early exit. The `commit` row has amounts and terms only. Two single-customer contracts belong beside it:
  AES Ohio (ER27-852) and PSE&G (ER27-868). PSE&G cites the PECO and ComEd agreements FERC accepted.
- **Read the Jan 5 comments on ER27-559, ER27-577 and ER27-578 (high).** They are the first round on SPP's $25/MWh cap and its upgrade
  cost limit.
- **Other December comments on SPP with no reading (medium).** NAM (20261207-5195, 44 pages), Crusoe (20261221-5369) and Invenergy (20261221-5454).
- **Netting for generation in front of the meter (medium).** The site covers behind-the-meter netting. Check which filings treat a
  nearby generator on the grid side the same way.
- **SPP's upgrade cost workbook (medium).** Attachment A to the Dec 1 supplement in ER27-577 (20261201-5176) is a spreadsheet the fetch tool did
  not capture. It should show how many past requests would have passed the proposed limit, and by how much.
- **CHILLS order in ER26-3685 (medium).** Commentary cites 197 FERC ¶ 61,155. Confirm it on eLibrary and decide whether to track it.
- **How the filings fit BAAJA section 2107 (high).** The `addon` row shows who charges only the gap between upgrade cost and regular
  charges. Update it when FERC revises its pricing policy, due about Mar 3, 2027.
- **Three leads from the Dec 27 commentary pass (low).** The split over CAISO's large load definition, the motion to consolidate MISO's
  cases (20261208-5081), and PJM's Dec 22 answer in ER27-454.
- **Load forecast scrutiny and falling demand response (medium).** PJM's 2029/30 auction report is on the Timeline. Trace what its
  demand response offers did and why before writing about it, and collect what each June 18 informational report says on forecasts.
- **What the June 18 rehearing order's baseline means outside PJM (low).** Commenters cite it in the SPP docket (Voltus, 20261221-5285, p. 5).
- **How long curtailments last (medium).** Modo Energy's Nov 19 count gives hours a year above each operator's price trigger and how long the stretches run.
  It is an outside estimate, so it sits with the voices and not in the operators' own row. Rerun it from public prices before charting it.
- **Read the Jan 8 comments on PSE&G's agreement (ER27-868) (medium).** The size, cost and customer are redacted; a protest may press for them.
