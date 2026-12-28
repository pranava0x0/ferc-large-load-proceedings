# REFRESH.md — the news refresh loop

How to bring this site current. Written for the `data-refresh` skill and for a human doing it by hand.
The design behind it is `notes/news-tracks-plan.md` Part 4; this file is the runbook.

**The site is static and baked.** There is no runtime fetching, no RSS, no cron. Freshness comes from
running this loop and committing the result. That is deliberate (plan Part 7).

## Quick path (scripts, added 2026-11-30)

Each mechanical step has a script; the sections below explain the judgment calls between them.

1. `node tools/refresh-status.mjs`: git state, environment, coverage date, staleness, the reading queue, the
   comment worklist and the next dated rows of the table below, in one report.
2. `sh tools/refresh.sh --sweep`: finds Playwright with `tools/preflight.sh` (no `NODE_PATH` to type), sweeps
   every baseline sheet, reconciles, and prints `tools/refresh-worklist.mjs`'s list: new rows, documents to fetch,
   doc-less rows, and any sheet that did not read completely, with the re-sweep command.
3. `node tools/fetch-filing-originals.mjs --out DIR ACC ...` with the worklist's accessions, then
   `python3 tools/ingest-record-tier.py SHEETS_DIR DIR`. A filing whose every file is privileged goes in
   `pipeline/filings/not-public.json` so the worklist stops listing it.
   Private people's emails, phone numbers and street addresses are masked as the text is written
   (`tools/mask_contacts.py`, and `tests/mask-contacts.test.mjs` fails on any that got through). When eLibrary
   lists a company's filing under "Individual No Affiliation", add it to `FILED_BY_ORGANIZATIONS` there;
   when a private filer uses their own email domain, add the domain to `OWN_DOMAIN`.
4. `node tools/update-coverage.mjs SHEETS_DIR --note "..." --write`: moves `refresh-coverage.json`'s `asOf` and
   row floors to the sweep. Skipping this leaves the next sweep starting from the old date. It refuses a sweep
   that missed any docket; for a re-sweep of a few dockets, `--partial` raises their floors and leaves `asOf`.
5. Positions: `node tools/curation-queue.mjs` lists unread replies; `node tools/position-packet.mjs ACC ...`
   prints each one's relief request, conclusion and opening with pages (about 900 words where whole filings ran
   3,000). Give a reading agent the packets, and let it open the full text only when a stance is unclear.
6. `node tools/bump-asof.mjs --to YYYY-MM-DD --tracks sc6,e2,context` (dry run first, then `--write`): moves
   `newsCapture`, the "Where it stands" lead, the procedural stamps and the named tracks, then lists the lines
   that still say the old date with a state word ("not", "still", "pending") for you to restate. Name only
   the tracks you re-read.
7. `node tools/filing-comments.mjs corpus`, then `worklist`; write any missing summary, `fix`, `build`.
8. `sh tools/refresh.sh`: rebuild, validate, verify quotes, test.

## When to run

Driven by real dates, not a calendar interval:

| Date | What lands |
|---|---|
| ~~2026-09-30 to 2026-10-21~~ | ~~PJM's backstop auction window~~. FERC suspended the procurement to Feb 28, 2027 on Sep 29 (196 FERC ¶ 61,245). In its Nov 9 refiling (ER27-454, pp. 61–63), PJM proposed a March 1, 2027 start and a four-week offer window. |
| ~~2026-10-21~~ | ~~Answers on PJM's abeyance motion~~. Only NOVEC answered. FERC's Oct 23 notice (20261023-3114, read) did not grant abeyance; it moved the EL26-108 briefs to Jan 11 and Jan 26, 2027. |
| ~~2026-10-22~~ | ~~PJM special MC consultation on the backstop refiling~~. Held; ER27-330 cites it. |
| ~~2026-10-28~~ | ~~PJM MC; CAISO Board~~. The MC agenda had **no** large-load item or vote (the Aug 14 order expected an advisory vote). CAISO's Board advanced its Large Loads proposal; CAISO says it files by Nov 16. |
| ~~2026-10-29~~ | ~~PJM's backstop refiling~~. Filed as a NEW docket, **ER27-330-000** (20261029-5227, read; errata ER27-330-001 Oct 30). Seven rehearing/clarification requests of the Sep 29 order sit in **ER26-3380-001**. |
| ~~2026-11-05~~ | ~~PJM special MC~~ on "a suite of section 205 filings". No minutes or materials found as of Nov 9; the backstop spacing would put PJM's filings on or after Nov 12. |
| ~~2026-11-09~~ | PJM filed registry compliance in ER26-3515-002 (20261109-5217); Ohio sought rehearing in -001 (20261109-5209). PJM separately recoded its Oct 29 backstop proposal as a §205 filing in ER27-454-000 (20261109-5216). |
| ~~2026-11-12~~ | ~~NEPOOL vote on ISO-NE's large-load filing~~. ISO-NE filed Nov 13 in a NEW docket, **ER27-484-000** (20261113-5007, read): NEPOOL supported everything except the Large Load Cost Recovery Agreement. Nothing was added to the EL26-72 sheet itself. |
| ~~2026-11-18~~ | ~~PJM Members Committee vote on the governance package~~. Met; no voting result posted as of Nov 21 (guessed `mc-voting-results` URLs 302; do not guess, read the MC page in a browser). |
| ~~2026-11-28 sweep~~ | 65 sheets, 124 new accessions, 21 read. FERC granted Dec 16 on SCE/PG&E/SDG&E (20261125-3002). Pending motions: ER27-484 to Jan 14 (20261124-5062), ER27-527 to Jan 15 (MISO's own, 20261124-5163), SPP's three to Jan 15 (NRDC et al.) or Dec 21 (DCC, 20261125-5153), EL26-68 answers to Jan 15, and the earlier ER27-526 request. |
| ~~2026-11-30~~ | ~~Comments due in ER27-454 and ER26-3515-002~~. Eleven comments and protests came in on the two filings (read). No ruling on the ER27-484 or ER27-527 extension motions was on either sheet. |
| ~~2026-11-30 sweep~~ | 70 sheets, 108 new accessions (93 doc-less), 14 read. FERC staff found MISO’s LARS deficient (ER27-25, 20261130-3027): MISO has 60 days, to Jan 29, 2027, and its answer sets a new filing date. The ER26-3380-001 rehearing requests were deemed denied by operation of law with an order to follow (20261130-3007). Filings dated Nov 30 after the sweep (comments were due 5 pm ET) may not be indexed yet: re-sweep ER27-454, ER26-3515-002 and ER27-330 first next time. |
| ~~2026-12-01 to 12-04~~ | ~~Rulings on the extension motions~~. Dec 1: ER27-484 denied (stays Dec 4), ER27-527 granted (Jan 15), ER27-559 set to Jan 5 (all read). ER27-577/-578 notices (20261201-3093, -3095) were listed but would not download. |
| ~~2026-12-03 sweep~~ | All 70 sheets, in two passes: eleven failed with HTTP 503 and timeouts on the first four attempts and read cleanly later the same day. 44 documents, all read; 20 new positions, one comment summary. FERC moved all three SPP filings to Jan 5, 2027 and dropped Valley Electric from EL26-71 (Dec 1). MISO's IRR (ER26-3650) got a deficiency letter Dec 1: answer due in 45 days, Jan 15, 2027. **Next run: check for FERC rulings on the eight smaller California TOs' Dec 7 date (answers were due Dec 3), NYISO's ER27-529 ask (ruling wanted by Dec 7), MISO's ER27-526 ask and the EL26-68 ask (ruling wanted by Dec 4).** |
| ~~2026-12-04~~ | ~~ER27-484 comments due~~. Closed: 20 filings with a document from Dec 3 to Dec 8 (captured, unread). |
| ~~2026-12-09 to 12-15~~ | ~~PJM base capacity auction for 2029/30~~. The advocates' complaint is **EL27-21-000** (20261127-5060; PJM's copy is `20261127-el27-21-000.pdf`, pages 1 to 5 read). FERC's Dec 3 notice (20261203-3090, read) denied a shortened comment period and PJM's ask for Jan 8, and set answers for Dec 17. No order on postponement by Dec 13. EL27-21 is not in the 70-sheet baseline (backlog). |
| ~~2026-12-13 sweep~~ | All 70 sheets on the first pass, rows through Dec 11: 303 new rows (201 doc-less), 101 documents captured as page text, one restricted (PG&E's 20261207-5180, refiled publicly as -5286). FERC notices read (five of six; the staff-attendance notice 20261208-3037 was not): Dec 4 denial for six smaller California TOs (20261204-3066) and grant to Dec 16 for ER27-512 and ER27-523 (20261204-3068); ER27-529 set to Dec 14 (20261207-3045); ER26-3515-001 rehearing deemed denied (20261210-3007). No ruling on the ER27-526 or EL26-68 asks, nothing on CAISO's ER27-506 withdrawal, and SPP's Nov 20 response is still not on the EL26-68 sheet. **The 72 replies and 79 comment summaries from this window are unread: see the reading queue before the next sweep.** |
| ~~2026-12-14~~ | ~~Comments due on NYISO's ER27-517 and the New York TOs' ER27-529~~. Closed; protests from DCC, Vistra, EPSA et al., Bayonne and a NYS PSC limited protest (from sheet descriptions, unread at the Dec 17 sweep). |
| ~~2026-12-16~~ | ~~Comments due on MISO's ER27-526, CAISO's ER27-532 and the California TOs~~. Closed; FERC never ruled on the ER27-526 ask. The EL26 answer date passed with only cross-listed filings on the show cause sheets. |
| 2026-12-17 | Answers and comments on the auction complaint (EL27-21); comments on NERC's computational load standards (RD27-3). Dec 17 sweep (mid-day): no FERC order in EL27-21, auction results not posted, FERC voted open-meeting item E-1 (EL25-49-003): per the Dec 17 summaries page it rules on rehearing and clarification of the April and June 2026 orders and accepts PJM's third compliance filing; the order text was not posted by about 1 p.m. ET. Evening pass (about 7:40 p.m. ET): the E-1 order is read (197 FERC ¶ 61,193, 20261217-3080); PJM, P3/EPSA and Duquesne answered in EL27-21; five comment sets in RD27-3. Dec 18 afternoon pass (about 12:20 p.m. ET): all 70 sheets read on Dec 18 (seven returned no records or a partial count on the first pass and read on retry: EL25-49-000, ER26-3515-000, ER27-521-000, ER27-533, -534, -535, ER27-577), plus EL27-21, EL27-27, EL26-68 and EL27-11 by hand for Dec 15 to 18. One new document: the Market Monitor's EL27-21 comments (20261217-5498, read), filed after 5 p.m. Dec 17; it backs postponement and asks FERC to stop PJM posting results on Dec 22. Every Dec 18 row was an EL27-27 intervention (PA PUC, PA OCA, P3, Talen and others). No FERC order or notice on Dec 18; no answer date in EL27-27. 20261217-5462 timed out again in this pass; PR #58 captured it separately (the Colusa tribes' ER27-532 comments). **Next run: the 2029/30 auction result (press reports say Dec 22 after 4 p.m. ET; PJM has not confirmed), any FERC ruling in EL27-21 before then.** |
| ~~2026-12-21~~ | ~~Answers in SPP's show cause docket (EL26-68)~~. Closed; eight filings read. SPP's Nov 20 response is on the public sheet as 20261120-5436 and was read in part (pages 13 to 37). |
| ~~2026-12-21~~ | ~~EL27-11 (Exelon complaint): PJM's answer, comments and interventions~~. Closed; about 25 filings came in on the day. Exelon wants an order by Jan 31, 2027. |
| ~~2026-12-22~~ | ~~PJM's 2029/30 auction results~~. Posted that afternoon and read: `rpm-auction-info/2029-2030/2029-2030-bra-results-report.pdf` on pjm.com. Other report names answer 200 with an HTML page, so check the content type. |
| 2027-02-01 | PJM posts planning parameters for the May 2027 auction (2030/31), per the Pennsylvania consumer advocate's EL27-11 comments. The price cap and floor end with 2029/30 under current rules. |
| ~~2026-11-30~~ | ~~ER26-3515-002, ER27-454-000 and ER27-330 comments~~ (merged into the Nov 30 rows above). FERC's rehearing notice in ER26-3380-001 came the same day. |
| 2026-12-19 | Dockets and backlog pass. Seven dockets joined the sheet baseline (EL27-21-000, EL27-27-000, ER27-520-001, ER27-529-001, ER26-3531-001, ER26-3650-001, ER27-815-000), each read in full; 23 documents captured. ER27-815 (SPP ULD charges for CHILLs, 20261215-5232) is in scope because it adapts the ULD charge in SPP's PALS filing (ER27-578). AD26-8: three post-conference comments ingested (PJM 20261203-5134, Digital Power Network 20261204-5020, Joint Storage Parties 20261203-5175); the docket stays out of the baseline because the conference covered mixed topics and is over. |
| 2027-01-04 | Comments on ATC's amendment (ER26-3531-001, threshold moved to 50 MW). |
| 2027-01-05 | Comments on SPP's ER27-815 (ULD charges for CHILLs), plus the three SPP filings; and on the PJM states' governance complaint (EL27-27; notice 20261221-3102, read). |
| 2027-01-08 | Comments on MISO's IRR deficiency response (ER26-3650-001). |
| 2027-01-11 | Comments on the New York TOs' amendment (ER27-529-001, effective date April 1, 2027; errata 20261218-3029). |
| 2027-01-15 | Comments on the PJM TOs' amendment (ER27-520-001; errata 20261215-3013 corrected the date). |
| 2027-01-11 | EL26-108 backstop paper-hearing initial briefs (reply briefs Jan 26), per FERC's Oct 23 notice. |
| 2027-01-29 | MISO's answer to the LARS deficiency letter (ER27-25), 60 days from Nov 30. A new filing date follows, then a new comment date. |
| open | PJM governance: the states filed a complaint on Dec 16 in **EL27-27-000** (20261216-5179, read) anticipating the Members' package "in the coming weeks". Watch EL27-27 for FERC's answer date and AD26-7 for PJM's filing. EL27-27 joined the sheet baseline on Dec 19. |
| 2027-03-03 | BAAJA (Pub. L. 119-155, enacted Dec 3) sec. 2107: FERC's 90 days to revise the 1994 transmission pricing policy statement for computational load and issue a NOPR. Watch for a FERC policy statement or NOPR docket. |
| **2026-11-16** | **The reset deadline (first check after it: look for NEW ER27 dockets, not only the EL26 sheets).** Show-cause responses in five of the six §206 dockets, AND PJM's and the PJM TOs' full co-location compliance filing in EL25-49. PJM, CAISO and others have said they will instead make FPA §205 filings by this date, which suspends the obligation to respond. |
| ~~2026-11-20~~ | ~~SPP's show-cause response~~. Filed Nov 18–19 as three §205 filings in NEW dockets ER27-559, ER27-577, ER27-578 (read). The letters also promise a response in EL26-68 itself on co-location rates; not on that sheet through Nov 20, so check EL26-68 first on the next run (likely indexed Nov 23). |
| 2026-12-07 | Comments: ER27-506, ER27-518, ER27-522, ER27-527, ER27-529 and most CA TO dockets (Nov 16/18 notices). Constellation asked for 9 more days on ER27-508/-513/-521. |
| 2026-12-09 / 12-10 | SPP comments: ER27-559 Dec 9; ER27-577, ER27-578 Dec 10. |
| ~~2026-12-14~~ | ~~NYISO ER27-517 comments~~ (see the Dec 14 row above). |
| ~~2026-12-16~~ | ~~MISO ER27-526, CAISO ER27-532 and CA TO comments~~ (see the Dec 16 row above). |
| 2027-01-15 | PJM ER27-531 and PJM TOs ER27-520 comments (errata 20261118-3051 moved ER27-520 from Dec 7). |
| ~~2026-12-16~~ | ~~Answers to the show-cause responses~~. The five non-SPP respondents filed §205 dockets instead, so only cross-listed filings landed on the EL26 sheets. SPP's answers stay due 2026-12-21 (row above). |

**Resolved 2026-11-17 (Nov 16 deadline):** five of six respondents filed, every one in a NEW ER docket, none in its EL26 show cause docket. A full-text eLibrary general search ("large load", Nov 16–17, 32 hits) plus a second query on "show cause" and the docket numbers (Nov 13–17) found them all; the six docket sheets would have shown none. Read and quote-locked: PJM ER27-531 (Fast Energization, new services, refiled co-location compliance) and ER27-522 (ride-through), the PJM TOs ER27-520, MISO ER27-526 and ER27-527 (GRITS), CAISO ER27-506 (refiled as ER27-532 under a different filing code), NYISO ER27-517. Known from descriptions only: NYTOs ER27-529, LS Power Grid NY ER27-518, fifteen California TO dockets (ER27-499 to ER27-535), PJM's ER26-1479-002 withdrawal motion, NERC's RD27-3 petition, Valley Electric's Nov 13 motion to rescind in EL26-71. Combined notice #1 (20261116-3055, a .docx) sets Dec 7 comments for ER27-506, -517, -518, -520 and the CA TOs through ER27-515; the later notice covering PJM's ER27-531/-522 and MISO's filings is unread. Open: SPP (due Nov 20), the new dockets' sheets in full, the second combined notice, the TO filings themselves.

- **The scheduled sweep can die silently on deadline day.** The Nov 17 scheduled task stopped after 5 turns and did nothing; Codex, not the sweep, flagged the gap. After any deadline, confirm the scheduled run actually produced rows before trusting its silence.
- **`tools/fetch-filing-originals.mjs` downloads every attachment of an accession**, tariff sheets and testimony included (the NYISO filing is 16 files). Commit only the transmittal letter as `<accession>_01.pdf` unless a reading quotes another attachment.
- **The filing matrix shows one row per docket and step** (`filingObs` takes the first match, and a test forbids duplicates). When a second filing lands in the same docket, fold it into the existing row's gist; do not add a row.

**Resolved 2026-11-15:** ISO-NE's §205 filing (Nov 13), PJM's motion to withdraw ER27-330 (Nov 12), the EL27-11 extension (Nov 13). As of Friday Nov 13 no §205 large-load filing by PJM, the PJM TOs, CAISO, MISO, SPP or NYISO was indexed.

**Verification queue (found Nov 15, not shipped; each needs its original):** the Market Monitor's Nov 12 statement with a "$29.4 billion" figure (eLibrary ZZ27-4, 20261112-5225, or Monitoring Analytics' own PDF); RTO Insider's NEPOOL and NYISO Management Committee pieces (paywalled); Latitude Media's analysis of SPP CHILLS.

**Resolved 2026-10-19:** Oct 16 (governance page-turn held; redlines posted Oct 13). Oct 9 brought the one FERC order of the window, in ER26-3515, which was never on this table because PJM's Aug 13 IRAS filing was never tracked: the lesson is below under gotchas.

**Resolved 2026-10-08:** Sep 1 (AD26-7 mediation began, per PJM's filing), Sep 16 (PJM stakeholder session, not separately confirmed), the Sep 30 to Oct 21 backstop window (suspended), end-of-September governance package (Members' sheet voted Sept 30).

**Resolved 2026-08-23:** every date above 2026-08-21 in the previous version of this table has landed.
All six abeyance motions were granted Aug 14; Silver Run's was granted with PJM's; the Aug 17 §206
deadline passed with the proceedings paused; the Aug 21 AD26-7 comments arrived (roughly 49 filings).

`node tools/check-staleness.mjs` tells you if you are overdue. Run it first; it is the cheapest signal.

### Record tier: every substantive filing as page text (added 2026-11-18)

Docket rows marked "(doc-less)" are interventions with no document. Every other row's files are fetched, and the
substantive ones enter the reading room as page text; the originals stay on eLibrary (a sha256 per file is recorded).

```bash
node tools/sweep-show-cause.mjs /tmp/sheets 2025-01-01 YYYY-MM-DD $(python3 -c "import json;print(' '.join(json.load(open('pipeline/filings/sheet-baseline.json'))))")
# list the accessions not yet in docs/reading/catalog.json, then:
node tools/fetch-filing-originals.mjs --out /tmp/capture ACC [ACC ...]
python3 tools/ingest-record-tier.py /tmp/sheets /tmp/capture   # prints ✓ kept · − unrelated · ✗ failed
python3 tools/index-filing-text.py && node tools/build-filing-readers.mjs   # then the usual GATES
```

A docket outside `sheet-baseline.json` is kept only when its filing's own text mentions large loads or the show cause
order (a swept ER range also holds market-rate applications). A new docket needs a `match` entry in
`sources/filings/proceedings.json` or `build-record-data.mjs` fails with "no proceeding for".

Since 2026-12-20 each swept record also carries `api`, eLibrary's own row (category, every filer it lists, comment
due date, FERC cite), and ingest keeps those as `elibrary` on the record-tier entry. A sheet whose records have no
`api` (`apiRows: 0` in its checkpoint) means the API response was not captured; the grid columns still work.
After an ingest, `node tools/extract-filing-details.mjs` compares each filing's heading, caption dockets and
filer with the sheet and lists disagreements; use it to check `kind` and filer names. Rebuild only with
`pymupdf==1.26.4` (requirements-ci.txt): another version re-extracts committed text differently.

## The loop

### 1. Sweep

Web-search per track since `meta.newsCapture` in `docs/js/data.js`. Produce the table format in
plan Part 1, flagging each finding **fetched** (article read end to end) or **snippet** (search result
text only). Snippet-only findings are leads, never publishable facts.

Tracks to sweep: `sc6` (EL26-67 to EL26-72), `e2` (EL25-49), `gov` (AD26-7), `rm264`, `context`.

### 2. Verify

This is the step that decides what ships. Known-good routes:

```bash
# Federal Register: the HTML pages bot-block automated fetch, but the API and full_text are open.
curl -s "https://www.federalregister.gov/api/v1/documents.json?conditions\[term\]=PJM+governance&conditions\[agencies\]\[\]=federal-energy-regulatory-commission&per_page=20&order=newest&fields\[\]=title&fields\[\]=publication_date&fields\[\]=docket_ids&fields\[\]=document_number"
```

Then read the notice body from `https://www.federalregister.gov/documents/full_text/text/YYYY/MM/DD/<doc-number>.txt`.
That is how AD26-7-000 and the July 23 conference date were confirmed.

- **ISO Newswire** (`isonewswire.com`) is open and first-party for ISO-NE.
- **PJM** release PDFs under `pjm.com/-/media/DotCom/about-pjm/newsroom/` are open and first-party.
- **eLibrary and ferc.gov are Cloudflare-gated** and will 403 any automated fetch. Docket confirmation
  is a deliberate manual browser step; see the retrieval notes in `issues.md` (2026-06-22). This is the
  step that flips `filed-reported` into `filed-verified` and stamps `accession` + `verified_at`.
- Trade press behind a paywall: if the only source for a claim is unfetchable, it ships as a labeled
  headline pointer or not at all. Never as a paraphrased fact.

**Open verification queue** (updated 2026-11-02; resolved items removed rather than left to rot):

**Nov 10 docket sweep.** The six §206 sheets and their -001s, co-location, governance, the backstop and ER26-3515 were checked against eLibrary. The Nov 9–10 PJM applicant search (9 results) found ER27-454, which the ER27-330 sheet did not. Watch both until a withdrawal is docketed. MISO answered the LARS protests Nov 9 (20261109-5205). The PJM applicant search and EL25-49-002 check below are complete. No new commentary or video sweep was published.

0000. **New 2026-11-02** (eLibrary cutoff Oct 29, `SOURCES.elibrary1102`; web, X and first-party back to Oct 19). (a) Not run this sweep: EL25-49-002 and the general eLibrary search by applicant; run both on Nov 10. (b) AD26-8: only PJM's Panel 1 statement was read. NERC's joint comments (20261021-4000), EEI/AEP (-4002) and Dominion (-4001) are unread, and the conference transcript and webcast were not reviewed, so no commissioner remark from Oct 21 is on the site. (c) Leads not shipped: AEP CEO Bill Fehrman's Q3 line on large loads bearing incremental costs (SEC 8-K exhibit; sec.gov refuses automated fetch, open it in Chrome); a White House spokesperson's statement that PJM has not implemented the Statement of Principles (Northeast Times, Oct 23, 403); Dominion's Q3 call (summary site only). (d) The President's Oct 21 post is quoted via Bisnow; the Truth Social post itself was not opened.

000. **New 2026-10-30** (eLibrary sweep, cutoff Oct 20, `SOURCES.elibrary1030`). (b) is RESOLVED 2026-11-02: AD26-8 is FERC's annual reliability conference (Oct 21), Panel 1 on large loads; see 0000(b). (a) Unread, description only: Tesla/Sunrun/Renew Home protest in EL26-108 (20261020-5159); five of seven ER26-3380-001 rehearing requests (AMP Oct 13 20261013-5514, FirstEnergy, Ohio OCC, Constellation, NOVEC); ER27-330 errata (20261030-5172); NCAI's moratorium comments in all six §206 dockets (20261026-4001); the Vistra and Exelon Third Circuit petitions on the co-location orders (20261022-5214, 20261027-0003); MISO's ZGIA deficiency letter (20261009-3000). (b) AD26-8-000, a FERC technical conference on operational challenges of integrating large loads (pre-conference statements Oct 21; PJM Inside Lines covered it): not read, not on the site. (c) CAISO's Board resolution and vote count not read; only APPA's account of CAISO's statement. (d) No commissioner or IMM statement on the refiling or the Oct 23 notice was found. (e) The first page of the "large load" keyword search (Oct 16-30, 593 hits) was read, not every page.

00. **New 2026-10-19; mostly resolved by the 2026-10-20 eLibrary sweep** (authenticated Chrome, `tools/elibrary-sweep.js`, cutoff Oct 8, every row of every sheet read; `SOURCES.elibrary1020`). The Oct 19 sweep ran from a cloud container with no authenticated browser. Status of each follow-up:
    (a) DONE Oct 20 for EL26-67-000 to EL26-72-000, all six -001 sub-dockets (EL26-68/-69/-70/-71/-72-001 read later the same day: 0, 3, 4, 3 and 4 rows, none since Oct 8), EL25-49-000/-002, ER26-1479-002, AD26-7-000, ER26-3380-000, EL26-108-000 and ER26-3515-000. The six §206 sheets are quiet (service-list updates, one out-of-time intervention in EL26-67).
    (b) RESOLVED. PJM's motion for abeyance (served Oct 12, docketed Oct 13, accession 20261013-5141) is read and extracted; NOVEC answered in support Oct 14 (20261014-5184, description only, not read); FERC's Oct 16 notice (20261016-3047) set answers due 5 pm ET Oct 21. No ruling yet.
    (c) LARS docket FOUND: MISO's Oct 2 filing (20261002-5074) is **ER27-25-000**, effective Dec 2, 2026 (docinfo page). RESOLVED Oct 30: the ER26-3552 sheet shows a FERC deficiency letter dated Oct 9 (20261009-3000; description only).
    (d) Open: read CAISO's draft final proposal PDF (posted Sep 24; the notice was read, the proposal was not).
    (e) RESOLVED. The four Sep 21 non-PJM dismissal orders were re-extracted on Oct 20 from their eLibrary DOCX originals (committed in `sources/originals/`) and matched the browser text word for word; see the manifest `provenance` field.
    (f) ER26-3515: no rehearing requests as of Oct 20 (deadline Nov 9). PJM's compliance filing is still due Nov 9.
    The eLibrary WebAPI is NOT a route around the browser: see gotchas.
0. **Carried from 2026-10-08.** (a) No general eLibrary keyword search for §205 large-load filings by *other* applicants has been completed; "none observed" means the six docket sheets only. (b) Constellation's Sep 8 limited protest of PJM's Aug 17 co-location compliance filing (20260908-5326) is unread. (c) RESOLVED 2026-10-19: all five Sep 21 dismissal orders are now in the corpus (there were five, not four; ISO-NE's 20260921-3056 was the one the Oct 8 sweep missed). (d) Press on the governance vote and the postponed backstop window is snippet-only and not shipped. (e) Rep. Pallone's Sep 28 and Voltus's Sep 29 comments in ER26-3380 are unread.

1. CAISO's Aug 12 Large Loads straw proposal: CAISO's own notice (first-party, in `SOURCES.caisostraw`)
   confirms the posting date, the Aug 19 stakeholder meeting and the topic list. Secondary coverage
   (mgrid.org, Aug 18) attributes to the proposal document itself two named services, "FILI" and "FLIP",
   a 50 MW single-site large-load definition, and a decision to drop FERC's 69 kV and customer-type
   tests. None of that is confirmed against the proposal PDF, which was not located on caiso.com this
   sweep. Treat as a lead. Get the PDF from the Large Loads initiative page before quoting any of it.
2. RESOLVED 2026-10-20: EL26-67's Jul 17 ratepayer-advocate filing. Filers from Maryland OPC's own release (`mdopc0717`): OPC joined by the Ohio Consumers' Counsel, the Delaware Division of the Public Advocate and the Illinois Attorney General, with the Pennsylvania OCA filing separately (`udadvocates0721`). Procedural type from FERC's Sept 21 order, which dismissed them as rehearing requests. The filings themselves are still unread.
3. EL25-49: the Feb 2026 compliance filing's requested Jul 31 effective date. (Carried.)
4. RESOLVED 2026-10-08: the rehearing requests live in the **-001 sub-docket** (EL26-67-001: 20260717-5246, -5258; 20260720-5198, -5218, -5172), disposed of Sep 21 (20260921-3020). See the gotcha below.
5. Northern Virginia Electric Cooperative's Jul 29 motion for clarification of the June 18 E-2 order is
   newly known from Vistra's Aug 18 answer (20260818-5146). Its own accession has not been pulled.
6. Whether any of the six respondents makes its FPA §205 filing before Nov 16, which suspends its
   obligation to respond. PJM said early-to-mid November, the Indicated PJM TOs no later than Nov 16,
   CAISO Nov 16. This is the single most important thing to check on the next sweep.
7. No new statement from Commissioner Lindsay See or Commissioner Judy Chang on these orders, outside
   their June 18 concurrences, could be sourced in the Jul-Aug sweep. Both appear in the window (Chang at
   NARUC's Summer Policy Summit, Jul 19-22) but nothing verbatim was found. A real gap, not a null
   result: try conference video, NARUC materials and FERC open-meeting transcripts next time.
8. No commissioner reaction to the Aug 14 abeyance grant itself was found anywhere, and no dissent or
   separate statement is attached to any of the six orders. The grant was 9 days old at the sweep window's
   close, so this is probably coverage lag rather than silence. Re-check.
9. The three parties that filed unsolicited comments on the 30-day informational reports (NGSA across
   all six dockets Aug 10, Sparkfund Aug 12, the Organization of MISO States Aug 14) have not been read.
   Nobody was invited to comment on those reports; what they argue is not yet known.

Resolved this sweep: all six abeyance motions (granted Aug 14, all six orders downloaded and read);
Silver Run's separate PJM motion (granted, in the same order as PJM's); whether FERC would rule before
Aug 17 (yes, on Aug 14); whether anyone answered AMP's opposition (FERC did, in the order itself);
PJM's E-2 extension request (granted Aug 14, and the promised partial filing landed Aug 17 anyway).

### 3. Update `docs/js/data.js`

- `tracks.<id>.status.line` + `.asOf`, and `.next` if the clock advanced.
- `timeline`: add events chronologically, each with a required `track`.
  **Deadline-conversion rule:** when a dated `kind: "deadline"` event passes, either replace it with a
  dated sourced event describing what was observed, or append an explicit "window closed, nothing
  observed as of <date>" event. A passed deadline may never sit there in the future tense.
- `procedural.filings.rows`: **observations only.** `upcoming` and `none-observed` are derived at render
  time from the clock, so never store them. Status vocabulary and its evidence cost:
  `filed-verified` (needs `accession` + `verified_at`) · `filed-reported` (needs `src`) ·
  `signaled` (needs `src`).
- New `SOURCES` records need `published` (the outlet's own date) when cited from a track or filing
  surface. Never invent one: use `undated: true` if the source shows none.
- Any new displayed quote goes into `sources/news-evidence.json` with its captured snippet.
- Bump `meta.newsCapture` and `procedural.filings.asOf`.

### Refresh the filing reading room

1. Run `node tools/sweep-show-cause.mjs /tmp/ferc-sheets 2026-06-18 YYYY-MM-DD` for the six roots and their -001 subdockets. Append explicit docket numbers to check companion cases. This uses the installed Playwright and stable Chrome; set `NODE_PATH` to the installed modules if necessary. Each dated result records how many rows the portal reported and how many the browser read. A zero that contradicts an earlier count is a failure. Run `python3 tools/reconcile-show-cause.py /tmp/ferc-sheets --output /tmp/new-rows.json --baseline-output /tmp/candidate-baseline.json` and review all accession differences, including late-indexed filings dated before the last capture. Update the baseline and classification ledger only after that review.
2. Download each new *public* accession and its attachments: `node tools/fetch-filing-originals.mjs --out /tmp/ferc-originals 20261109-5216` (one or more accessions). Review the staged inventory, file signatures and SHA-256 hashes. Record the disposition of every public attachment, including duplicates; never substitute a related accession for an inaccessible original. Update `pipeline/filings/refresh-documents.json`, the attachment manifests and `refresh-coverage.json`. Preserve restricted and unavailable statuses.
3. Add cited section readings and any attributable responses to `sources/filings/`. Store the document, physical page, a verbatim quote and the speaker’s actual action. A vote on a coalition filing does not establish a vote on a later refiling. For video, use `python3 tools/fetch-video-transcripts.py --help`; keep caption source, original posting date, recording date and official hearing text separate.
4. Run `sh tools/refresh-reading-room.sh --build`, inspect the change in the catalog and archive report, then run `sh tools/refresh-reading-room.sh --check`. The latter re-extracts the sources and compares the generated output without changing it. Use `python3 tools/index-filing-text.py --only SLUG --check` for one original, `--tokens SLUG` for token/page/character offsets, or `python3 tools/revalidate-archive.py --comment ACCESSION` for a historical RM26-4 submission. `--check-ocr` also replays the image pages on macOS.
5. Run the test suite and the browser checks below. `node tools/uat-filing-readers.mjs SITE_URL /tmp/ferc-reading-uat` starts at `reading/` and tests all three screen sizes, reader leads landing on their findings, source page anchors, the state roll call on `positions.html`, and the JavaScript-free keyboard path through a footnote. In a cloud container set `PW_CHROME=/opt/pw-browsers/chromium` and `NODE_PATH=$(npm root -g)`. First-load weight is `tests/page-weight.test.mjs`. To measure how many taps, typed entries and screens of scrolling each reader question takes, run `node tools/nav-budget.mjs SITE_URL /tmp/nav --check` (see notes/navigation.md). CI runs the same check on every PR and fails on any regression against `tools/nav-baseline.json`. With the shared writing tools available, run `node tools/check-filing-prose.mjs --print | python3 .cbp/tools/slop_writing.py --stdin --profile public-copy --no-review` and `python3 .cbp/tools/slop_design.py --no-review docs/css/reading.css docs/reading/compliance-er26-3515-pjm/index.html`. Source quotes and official titles are not editorial copy.

### 4. Check, test, regenerate

`docs/js/data.js` is the source the browser never loads. `core-data.js` and `news-data.js` are built
from it, so **any edit to `data.js` needs `node tools/build-delivery-data.mjs` before the stamper**, or the
site keeps serving the old copy. The `--check` form fails loudly when the two have drifted, and
`tests/page-weight.test.mjs` runs it, so a skipped build fails the suite rather than shipping quietly.

```bash
node tools/check-staleness.mjs
node tools/build-delivery-data.mjs              # data.js -> core-data.js + news-data.js (then stamp)
node tools/build-llms.mjs
node --test tests/*.test.mjs
node tools/verify-quotes.mjs
python3 tools/extract-abeyance-docs.py --check   # committed order text still matches its source (originals in sources/originals/; needs PyMuPDF)
node tools/survey-summaries.mjs --brief          # comment corpus: the should-be-zero set
```

**The browser check, scripted.** `node tools/uat-playwright.mjs` (serve `docs/` on 127.0.0.1:8131 first)
runs the console check below at 375x812, 768x1024 and 1280x800, fails on `undefined`/`NaN`, horizontal overflow,
console errors or failed requests, and prints the reader-depth table (taps + swipes + screens of scroll
to the filing, comment, deadline and video goals). It needs Playwright and a Chromium, which the cloud container has
and a laptop may not; where it cannot run, do the manual version:

**The one check that is not a script.** The repo has no dependencies and no package.json, so there is no
jsdom and the renderers cannot be exercised headlessly. After a refresh, open the preview and run this
in the console; it is thirty seconds and it has caught real breakage:

```js
// every tab renders, and no data hole leaks into the copy
(async () => { const s = ms => new Promise(r => setTimeout(r, ms)); const out = {};
  for (const t of ['overview','timeline','reforms','dockets','comments','news']) {
    location.hash = '#' + t; await s(700); const p = document.querySelector('#panel-' + t);
    const x = p ? p.innerText : '';
    out[t] = { len: x.length, undef: /\bundefined\b/.test(x), nan: /\bNaN\b/.test(x) };
  } console.table(out); })();
```

Every `len` non-zero, every `undef`/`nan` false. Then check `document.documentElement.scrollWidth -
clientWidth === 0` at 375px, and read the console at all levels. Setting `location.hash` synchronously
and reading immediately returns an empty panel: the render is async, hence the wait.

If the sweep pulled new FERC documents, extract them BEFORE quoting from them: add a record to `DOCS`
in `tools/extract-abeyance-docs.py`, run it, and the text lands in `sources/text/abeyance/` where
`verify-quotes.mjs` can prove any quote you display. A quote from a document that is not in the
committed corpus cannot be verified and must not ship.

### Planning the search

`node tools/news-sweep-plan.mjs` builds the query matrix from the data itself (every docket, reporter
citation, commissioner and named voice on the site) crossed with curated topic, event and
elected-official terms, deduped and prioritized. P1 is what changed in the window and who said something
about it; P3 is the broad topical net. Use `--json` to hand the plan to a search agent, and
`--check <findings.json>` to validate what comes back before merging: every finding needs a URL, a
publisher, a published date inside the window, and either a verbatim quote with a named speaker or an
explicit `snippetOnly: true`. Findings from an outlet not already in `SOURCES` are flagged, not rejected.

**One agent, not a fan-out.** The search is a single background agent with the matrix in its prompt.
Two sweeps running now have found that press lags this docket by more than a week, so the search is
garnish: go to eLibrary first, and spend the search budget on statements by named people, which is the
one thing the docket sheet cannot give you.

### 4b. The record tabs: Filings and Commissioners

Both read `docs/js/record-data.js`, baked from three committed sources and loaded on first open of either tab:

- `sources/filings/tenets.json`: proceedings → documents (slugs of `sources/text/abeyance/*.txt`) → tenets, each a
  plain sentence of at most 16 words with verbatim quotes and the PDF page they sit on.
- `sources/videos/manifest.json` + `sources/videos/text/<id>.txt`: commissioner videos and their auto-caption transcripts.
- `sources/videos/chapters.json`: per video, a contents list and timestamped commissioner quotes.

```bash
# new FERC documents: download in Chrome, add DOCS records, extract (step 4 above), then add tenets for them
# new videos: find, add to the manifest, fetch (yt-dlp in a scratch venv; see the script's docstring)
YTDLP=<venv>/bin/yt-dlp python3 tools/fetch-video-transcripts.py --discover "FERC Rosner data center"
YTDLP=<venv>/bin/yt-dlp python3 tools/fetch-video-transcripts.py          # fetches what is missing, 10 s apart, backs off on 429
python3 tools/fetch-video-transcripts.py --check
node tools/verify-record.mjs          # every quote on its cited page / at its cited second; strict, no fuzzy match
node tools/build-record-data.mjs      # bake docs/js/record-data.js (then stamp-assets)
```

Tenets and video contents are written by extraction agents working from a brief (one proceeding or two or three
videos each) and a closed loop: the agent runs `tools/verify-record.mjs` on its own draft until it prints ✓. The
briefs used on 2026-11-09 are in `notes/agent-runs.md`. YouTube rate-limits caption requests (HTTP 429 after about
eight in a row) and some videos need a PO token the android/ios clients do not have; for those, read the
transcript panel in Chrome or try the same event's other upload.

### 4c. Plain versions

Every reading in `sources/filings/documents/<slug>.json` needs a `plain` field, shown first on its row and its
reading page with the technical `summary` under it. It is for a reader who has never heard of FERC. The six
operator pages take theirs from `plain` on the show-cause rows of `procedural.filings` in `data.js`, and Now opens
with `meta.plainIntro`; update those when an operator changes its proposal or FERC rules on one.

1. Say who wants what, then who would pay or what would change for people.
2. Leave out docket and section numbers, program names (LARS, CHILLS) and terms of art. "Large load" becomes "very
   large electricity users such as data centers"; "abeyance" becomes "more time"; a tariff filing is "proposed rules".
3. Write it from the document. Attribute claims ("MISO says"), and take every figure from the text.
4. 15 to 90 words, sentences a person would say aloud.
5. Have a second reader compare each new version with the reading's quotes. Look for a dropped condition or
   exemption, an increase written as a total, and the wrong payer.

`node tools/validate-documents.mjs` fails on a missing version, a term on its list, an unexplained abbreviation or a
figure that is not in the document. It cannot tell whether the sentence is right, so read it against the filing.
`tests/plain-versions.test.mjs` applies the same rules to the text in `data.js`.

### 5. Log

Append to `issues.md` anything found broken, and to `notes/agent-runs.md` a row for any sweep agent, with its
token usage. Update the progress log at the top of `notes/news-tracks-plan.md`.

## Scheduled sweeps

Six one-time local scheduled tasks run this loop after each dated event (they live in
`~/.claude/scheduled-tasks/ferc-sweep-<date>/` on the maintainer's Mac and need the app open and the logged-in
Chrome for eLibrary and X): **Oct 22** (Oct 21 answers, PJM special MC), **Oct 30** (Oct 28 MC and CAISO board,
Oct 29 backstop refiling), **Nov 10** (ER26-3515 compliance and rehearing deadline), **Nov 17** (the Nov 16
responses and co-location compliance), **Nov 21** (SPP), **Dec 17** (answers). Each run opens a PR and never
merges. The runbook every task follows:


SETUP: `git fetch && git checkout main && git pull --ff-only`, then `git checkout -b sweep-<YYYY-MM-DD>`. Run `node tools/check-staleness.mjs` first. If another sweep branch or PR is open and unmerged, stop and report instead of duplicating it.

COVER ALL SIX SOURCE TYPES, since `meta.newsCapture` in docs/js/data.js:
1. FERC documents (primary): read every docket sheet in the user's logged-in Chrome (Claude in Chrome tools) with tools/elibrary-sweep.js, CUTOFF = the last newsCapture: EL26-67-000..EL26-72-000 and their -001 sub-dockets, EL25-49-000/-002, ER26-1479-002, AD26-7-000, ER26-3380-000 and -001, EL26-108-000, ER27-330-000 (the Oct 29 backstop refiling), ER27-454-000 (Nov 9 recoding), ER26-3515-000/-001/-002, ER27-25-000 (MISO LARS), ER26-3552 (MISO ZGIA), plus any new docket a filing names. Also run the general eLibrary search by applicant (PJM, MISO, SPP, CAISO, ISO New England, NYISO and their TOs) for new §205 large-load filings. Download every order, notice and substantive filing you quote (click the `a.filedownloadlink` for the named file only), copy the originals into sources/originals/ (COMMITTED: the user wants docs and data in the GitHub repo), add a DOCS record in tools/extract-abeyance-docs.py, extract, and confirm `python3 tools/extract-abeyance-docs.py --check` compares every document.
2. Government press releases and statements: ferc.gov news releases and commissioner statements (Cloudflare-gated: use Chrome), the FERC open-meeting agenda/summary, energy.gov (DOE), PJM Inside Lines and newsroom PDFs, MISO/SPP/CAISO/ISO-NE/NYISO newsrooms, state PUCs and governors in the affected states, NARUC/OPSI/OMS, and members of Congress.
3. Web search for news and analysis: build the matrix with `node tools/news-sweep-plan.mjs --json` and give it to ONE Haiku search agent (model haiku) for trade press, law-firm alerts, think tanks and op-eds.
4. Social media: run X searches yourself in Chrome (queries pairing FERC/PJM/large load/data center/co-location/backstop/the docket numbers with the event of the day; plus timelines of known voices in data.js `voices`). Strip `? & = ; %` from collected text and write results into the page body, then read them with get_page_text (the javascript tool's output is capped and filtered).
5. Commentary from named people (experts, advocates, market monitors, former commissioners): a second Haiku agent focused on statements by named people not already in `voices`.
6. Interviews, videos and spoken statements: YouTube, podcasts (Catalyst, Volts, Energy Gang, Shift Key, Power Lines), conference panels, the FERC open meeting video, and hearings. Quote video only from a published transcript; auto-captions go in as SPOKEN and are labelled unverifiable.

VALIDATE: give every agent and X finding to ONE Sonnet agent (model sonnet) that reopens each page, checks the quote verbatim (X through https://publish.twitter.com/oembed?url=...), confirms speaker, role, headline and date, dedupes against data.js SOURCES/voices, and rejects paraphrases. Run `node tools/news-sweep-plan.mjs --check <file>`. Nothing snippet-only ships as fact.

INTEGRATE: give the validated set to ONE Opus agent (model opus) to place it (timeline with `track`, procedural.filings rows as observations only, tracks status lines, Discourse themes/media/voices roster) and to convert passed deadlines per the deadline-conversion rule. Bump `meta.newsCapture` only when the dockets were actually swept, `meta.commentaryCapture` when commentary was added. Every displayed quote needs its evidence entry.

GATES (all must pass): node tools/check-staleness.mjs; node tools/build-delivery-data.mjs; node tools/build-llms.mjs; node tools/build-seo.mjs; node tools/build-docket-pages.mjs; node tools/verify-record.mjs; node tools/build-record-data.mjs; node tools/stamp-assets.mjs; node --test tests/*.test.mjs; node tools/verify-quotes.mjs; python3 tools/extract-abeyance-docs.py --check; then serve docs/ on 127.0.0.1:8131 and run the REFRESH.md console check (or tools/uat-playwright.mjs).

FINISH: update REFRESH.md (queue, When-to-run table, Learned), issues.md and notes/agent-runs.md (agents and token use). Commit in small focused commits with plain messages, and never add Co-Authored-By or "Generated with" lines. Push the branch and open a PR. Do NOT merge; the user reviews. End with a short summary of what changed, what is still open, and the PR link.

## Search Console

The site is a verified URL-prefix property at
`https://pranava0x0.github.io/ferc-large-load-proceedings/` (Google account: the repo owner's).
`sitemap.xml` is submitted and regenerates from `data.js`, so a refresh that adds pages needs no
resubmission; Google re-reads the same URL.

**Do not delete `docs/google1a32de6a02a9a6e0.html` or the `google-site-verification` meta tag in
`docs/index.html`.** Both are ownership proofs. Google un-verifies a property when the artifact it
verified with disappears, and the failure is silent: reporting just stops.

After a refresh that adds URLs, optionally inspect one new URL in Search Console and hit **Request
indexing** to put it in the priority crawl queue (quota is roughly 10 per day).

### Positions on new replies (added 2026-11-21)

After every ingest, list the responses nobody has read yet:

```bash
node tools/curation-queue.mjs            # replies to the Nov 13–19 filings, LARS and the show cause dockets
node tools/curation-queue.mjs --all      # every proceeding
```

Each reply in a watched proceeding (`WATCH` in the tool) gets an entry in `sources/filings/perspectives.json`
before the refresh ships: `slugs` (the filing it responds to), `theme`, `title`, `speaker`, `kind`, `relation`,
`text` (two or three plain sentences on what it supports or opposes and its specific ask), `url` (the reply's own
eLibrary accession), `locator`, `stance` (`supports`, `supports with changes`, `opposes in part`, `opposes`,
`asks FERC to reject`, `procedural`) and `quote` + `quote_page` (one verbatim sentence from the reply).
`build-filing-readers` fails if the quote is not on that page of the reply's reading. `tests/positions.test.mjs`
fails while any watched reply is unread, so a refresh that ingests one is not done until it is read.
Requests for more time, errata, abeyance motions and FERC notices are procedure and never enter the queue.
The stance becomes the reply's side on the Filings row and leads its docket's discussion page.

### Comment analysis and the response comparison (added 2026-11-29)

Comments, protests and answers on the show cause dockets, the dockets opened in answer to them and NERC's
computational-load dockets get the same quote-centric reading as RM26-4. Spec:
`sources/filings/comment-analysis-spec.md`. Which proceedings are read is `ROUNDS` in `tools/filing-comments.mjs`.

```sh
node tools/filing-comments.mjs corpus     # after ingesting filings or adding a proceeding to ROUNDS
node tools/filing-comments.mjs worklist   # filings with no summary that passes; smallest first
# one reader per filing (or a small batch), body text only, then for each:
node tools/filing-comments.mjs fix <accession>
node tools/filing-comments.mjs validate
node tools/filing-comments.mjs build      # docs/data/comment-analysis.json
node tools/build-record-data.mjs          # AFTER the roll-up: it marks which proceedings have an analysis
node tools/stamp-assets.mjs
```

Order matters: `build-record-data` reads the roll-up to set each proceeding's `ca` count, and a test fails if
the two disagree. A text filed twice in one proceeding is hashed on its pages and counted once.

The comparison table (Now > By reform, Filings > Compare) has two hand-kept sources, both tested against the
reader pages: `sources/filings/reform-matrix.json` (bullets, plus a `status` per market and reform from
`statusKeys`) and `sources/filings/response-parameters.json` (thresholds, study time, fees, security,
behind-the-meter rules, flexible service, the nearby-generation test, effective dates). A dollar, MW or percent
figure in a bullet or value must appear in the quote under it. An empty parameter cell renders "None read".

## Gotchas learned the hard way

- **A green `verify-quotes` run does not mean YOUR quote was checked.** The sweep enumerates named
  surfaces; anything it does not enumerate passes by not being looked at. Track `status.line` quotes shipped
  unswept for weeks under an "OK — all 349 verified" line. After adding a quote to any surface, confirm it is
  in the sweep's output (`node tools/verify-quotes.mjs --list | grep "<your phrase>"`), not just that the run
  exited 0. When a surface turns out to be unswept, extend `tools/verify-quotes.mjs` and add a test that
  names the surface, rather than de-quoting the one sentence.

- **pjm.com answers a wrong URL with HTTP 200 and a 26,183-byte page.** Every bad guess at a committee or
  disclosure path returns that same soft 404, so `curl -o file.pdf` leaves a real file on disk and a
  status-only check records a source that does not exist. Three guessed paths passed a 200 check on
  2026-11-11 (`20261118/agenda.pdf`, `20261105/minutes.pdf`, an invented ACP letter name). Check the byte
  count, or `file` the result: a real PDF reports its page count, the soft 404 does not. This is the site's
  own "a 200 and a real file is not proof" rule, with a specific number attached.
- **Read PJM's Board Communications page every sweep, not just eLibrary and the committee pages.**
  `pjm.com/about-pjm/who-we-are/pjm-board/public-disclosures.aspx` carries the ex parte letters stakeholders
  send the Board and the Board's replies, and it has held large-load material all year. Three sweeps missed
  the Oct 2 CEBA and Data Center Coalition letter; the Nov 5 letters from ITI and from PJM's own chief
  executive sat there unread until 2026-11-11. The files are posted under the date they were POSTED, not the
  date on the letter (the Nov 5 letters both have Nov 6 file names), so take the date from page 1, not the
  filename. The listing page is JavaScript-rendered, so find entries by web search and curl the PDF directly.
- **A Microsoft sensitivity label in a PDF's metadata is not a confidentiality marking on the document.**
  PJM's Nov 5 CEO letter carries `MSIP_Label ... Name(Confidential - PJM Personnel Only)` whose `SetDate` is
  Nov 13 2025, a year before the letter: it is a stale Word template artifact, and PJM published the file on
  its own public disclosures page. A search agent flagged it as possibly non-public. Check the label's set
  date and where the file is published before treating it as a restriction.

- **YouTube's "en" auto-caption track can be a machine TRANSLATION.** When a video lists many `*-orig` tracks, plain
  `en` is translated text ("Novaya England", "the slaughterhouse case" for Trump v. Slaughter), and every quote from
  it is something nobody said. The strict verifier passed all 29 such quotes, because they were verbatim to the
  wrong text; an independent accuracy reviewer caught it. `fetch-video-transcripts.py` now takes `en-orig` and writes
  the track into each header; check the header before extracting from any transcript.
- **A verifier proves the quote is there, not that the tenet is true.** Round 1 found 11 tenets that overstated
  their quotes ("would expect to grant" as "promises", PJM citing reports as PJM's forecast, a supporter's quote
  under an against-tenet). Keep a reader who re-reads each quote in context in every refresh that adds tenets.

- **When a search agent reports a PDF as "unreadable", fetch it yourself before dropping it.** On 2026-11-02 the
  news agent flagged two pjm.com PDFs as snippet-only because WebFetch could not parse them; `curl` plus PyMuPDF
  read both in seconds, and they were the sweep's two best finds (the CEBA and Data Center Coalition letter of
  Oct 2, missed by three sweeps, and PJM's Members Committee legal report recording DOE's §202(c) orders). PJM's
  committee "regulatory report" PDF (`mc/<yyyy>/<yyyymmdd>/<yyyymmdd>-item-05c---pjm-regulatory-report.pdf`) is a
  monthly digest of every FERC and DOE action touching PJM; read it every sweep.
- **The eLibrary docket sheet is backed by an in-page API.** The Angular app POSTs to
  `/eLibraryWebAPI/api/Docket/GetSingleDocketSheet`, which succeeds inside the authenticated tab (it 401s from
  curl). The request body was not captured (XHR hooks installed after load see nothing until a new search runs),
  so the DOM extractor is still the route; capturing that body would let one in-page `fetch` read every docket.
- **X is a thin source for this docket.** The official FERC, PJM, MISO, SPP, CAISO, NYISO and ISO-NE accounts
  posted nothing substantive Oct 19 to Nov 2 beyond PJM's link to its own backstop release. The one elected
  official's statement came from a Top-tab search with `min_faves:100`, not from Latest. The bridge's output
  filter strips `& ? = ; %`, so re-read any quoted post on its own page before shipping (Van Hollen's `&` was
  lost in the search-list extraction).
- **Playwright without an install.** The repo has no dependencies; `NODE_PATH=<another project's
  node_modules/.pnpm/playwright@x/node_modules> node tools/uat-playwright.mjs` uses an existing copy and the
  cached Chromium, so no `npm install` (and no advisory sweep) is needed to run the harness on the laptop.

- **A promised refiling can land in a NEW docket, not the one it amends.** PJM's Oct 29 backstop refiling is ER27-330-000, not ER26-3380; the ER26-3380 sheet showed only FERC's notice, and rehearing requests went to ER26-3380-001. Only the general search by applicant (dates bracketing the promised day) found it. When a party promises "a section 205 filing", run the applicant search, and read the `-001` sheet of the order being challenged on its 30th day.
- **A "notice addressing" a motion is not a ruling on it.** FERC's Oct 23 notice on PJM's abeyance motion moved the brief dates (to Jan 11 and Jan 26, 2027) and granted nothing. Read the notice before writing "granted".
- **Check the published agenda before trusting a calendar a filing or order recites.** The Aug 14 abeyance order recorded an Oct 28 MC advisory vote; the Oct 28 agenda had no such item, and the consultation moved to a Nov 5 special MC. PJM's agenda PDFs are curl-able at `pjm.com/-/media/DotCom/committees-groups/committees/mc/<yyyy>/<yyyymmdd>[-special]/agenda.pdf` (the regular meeting also answers at `<yyyymmdd>-agenda.pdf`).
- **The eLibrary general search keeps its last query.** Re-navigating to `/eLibrary/search` showed the previous results with no form fields; click the "General Search" link first to get a fresh form, then fill it.
- **The Chrome bridge's javascript tool supports top-level `await`** (Oct 30), so the docket sweep can return its result in one call instead of stashing on `window`. Its output is truncated around 2-3K characters: drop `(doc-less)` intervention rows or shorten descriptions on busy sheets.

- **Track every PJM §205 filing the Board directs, not only the ones in the dockets you watch.** PJM's July 27 Board letter directed two filings, the backstop (ER26-3380) and the Interim Resource Adequacy Service package (ER26-3515, filed Aug 13). The site tracked the first and never the second, so FERC's Oct 9 order on it, the only FERC ruling on large-load tariff text since June 18, arrived with no filing event behind it. When a Board decisional letter or a press report names more than one filing, add each to the context lane the day it is filed. PJM's own FERC-filings page is JavaScript-rendered and useless to curl; the orders surface at `pjm.com/pjmfiles/directory/etariff/FercOrders/<n>/<yyyymmdd>-<docket>.pdf` (find `<n>` by web search for the filename) and the filings at `pjm.com/-/media/DotCom/documents/ferc/filings/<yyyy>/<yyyymmdd>-<docket>.pdf`, though not every filing is posted there (the Oct 12 abeyance motion was not, as of Oct 19).
- **The eLibrary WebAPI is not a back door.** The Angular shell loads from this container, and its config (`/eLibrary/assets/config/app-settings.json`) names a backend at `/eLibraryWebAPI/api/`, but `File/Login` returns 401 without a browser session and every data endpoint is behind it. Probed 2026-10-19; do not spend another sweep on it. The docket sheets still need the authenticated Chrome bridge and `tools/elibrary-sweep.js`.
- **A sweep without eLibrary must say so on every surface it touches.** The Oct 19 refresh shipped `signaled` rows in the filing matrix from the respondents' own documents and a window-check event that states the sheets were not read. "Nothing observed" from a sweep that could not observe is a different fact from "nothing filed", and the reader cannot tell them apart unless the copy does.

- **Sweep the `-001` sub-dockets, and the companion docket, not just `-000`.** Rehearing and clarification
  requests (and the orders that dispose of them) are docketed under `EL26-67-001`, not the `-000` sheet.
  The Aug 23 sweep of `-000` alone could not find them, which is the real cause of the "confirmed false
  negative" below: the filing was never on the sheet being searched. A Sep 21 order sat in `EL26-67-001`
  while the `-000` sheet showed one trivial filing. Likewise PJM's backstop sits on `ER26-3380-000` with
  a companion `EL26-108`. For each docket also read `-001` and check the docket sheet of any order that
  cites a new one. The general search (`textsearch`, `Affiliation`) needs its submit button located by
  text if `#submit` is null.
- **PJM hosts FERC's own orders and its filings on pjm.com, open to curl.** `pjm.com/pjmfiles/directory/etariff/FercOrders/…`
  and `pjm.com/-/media/DotCom/documents/ferc/{orders,filings}/…` return real PDFs, so a PJM-docket order
  needs no browser download once you know its accession from eLibrary (still take the accession from
  eLibrary: the extractor keys on it). Extraction needs PyMuPDF; there is none on the system python, so
  make a throwaway venv in the scratchpad rather than installing globally. Do not let the extractor
  rewrite `sources/abeyance-manifest.json` when the old source files are gone: it blanks `source_file`
  on every earlier record. Append the new records instead.

- **The browser caches `data.js` hard** on `localhost`. When a change does not appear, load
  `http://127.0.0.1:8131` instead of `localhost:8131`: a different host string is a separate cache entry.
  Verify against `window.FERC_DATA` in the console before debugging the render.
- **Adding a `const` to `data.js` is two edits.** The IIFE's `return {...}` at the bottom is an explicit
  list; a new section that is not added there is silently `undefined` in the app and every test that
  reads it passes vacuously.
- **A provision read in full in one order is not unique to it.** Grep all six texts in
  `sources/text/orders/` before shipping any "only region X" claim. That was the Phase 0 bug.
- **`published` is not `captured`.** The outlet's own date and the date we pulled it are different
  facts, and a test asserts `published <= captured`.
- **A confirmed false negative: a direct docket-sheet keyword search missed a real filing the docket
  sheet's own accession later cited by docket number.** Constellation's Aug 4 answer (accession
  20260804-5163) shows up in both the EL26-67 and EL25-49-000 docket sheets, and its own text captions
  the two rehearing requests it answers as filed in "Docket No. EL26-67-000" and "Docket No. EL25-49-000,
  et al." respectively. A direct `docketsheet?docket_number=EL26-67-000` keyword search for "rehearing"
  and "clarification," run against every row on that sheet, found zero matches for the underlying
  Transmission Owner and Exelon/FirstEnergy requests themselves, even though Constellation's own
  caption says one of them is filed there. We could not resolve why this session (a mismatched
  description string, a different lead-docket assignment despite the caption, or something else); don't
  assume a "nothing found" eLibrary search is proof of absence when a primary document you already hold
  cites, dates and names the thing you searched for. When a search result and a primary source conflict,
  the primary source wins and the search method is what's suspect, not the fact.
- **eLibrary paginates ascending by filed date, oldest first, and reading only the last page LOSES
  ROWS.** For a 100-row page size the newest filings are at the end, so the instinct is to click through
  to the final page and read it. That silently drops rows whenever recent activity is larger than the
  final page holds: with 135 total rows the last page is 35, and if 49 filings arrived on one day, 14 of
  them sit at the tail of page 1. Measured on 2026-08-23: last-page-only gave AD26-7 35 filings since
  Aug 9 where the true number was 67, and EL26-69 2 where it was 4. **Accumulate rows across every page
  into a map keyed by accession, then filter by date.** `Records Found` in the header gives the total and
  `Math.ceil(total / 100)` the page count; click `button[aria-label="Next page"]` and re-read the table
  after each click. The working extractor is committed at [`tools/elibrary-sweep.js`](tools/elibrary-sweep.js); paste it through the Chrome bridge rather than rewriting it.
- **The Chrome bridge does not await promises.** `execute_javascript` returns "JavaScript executed" for
  an async IIFE and throws the result away. Stash it on `window` (`window.__sweep = {...}`) from inside
  the async function and read it back in a second call.
- **Downloading a filing works.** On a filelist page, `document.querySelectorAll('a.filedownloadlink')`
  are Angular click handlers with `href="#"`, not real URLs; calling `.click()` on them downloads to
  `~/Downloads` as `<accession>_<filename>`. Notational orders are DOCX (`textutil -convert txt -stdout`),
  filings are PDF (`fitz`). This is how the six abeyance orders were read in full rather than trusted
  from their one-line descriptions.
- **A filing's docket-sheet description can be generic or reused boilerplate.** American Municipal
  Power's file-list description read "Answer... to abeyance motion under EL26-80-000" (a docket that
  doesn't exist in this matter; the actual docket is EL26-70) — apparently copy-pasted from a template.
  The docket-sheet row itself had the correct docket. Don't trust a filing's own internal description
  field over the docket sheet when they conflict; when a claim matters, open the PDF. Seen again on
  2026-08-23, and worse: the docket-sheet row for accession 20260813-3026 describes it as an erratum
  "re Midcontinent Independent System Operator, Inc. et al. under EL26-72. For order see accession
  number 20260618-3047." The document itself is captioned Docket No. EL26-70-000 and corrects
  195 FERC ¶ 61,212, the MISO order. Both the docket number and the parent-order accession in the
  description are wrong. Here the DESCRIPTION was wrong and the document right, the opposite of the AMP
  case, so the rule is not "trust the row over the filing" but "open the document".
- **"Answer... in Response to" a motion is not the same as opposing it.** Two respondents this sweep
  used identical procedural phrasing ("Answer of X in Response to the Motion...") for opposite
  positions: NESCOE's Aug 7 answer in EL26-72 supports ISO-NE's abeyance motion outright; American
  Municipal Power's Aug 7 answer in EL26-70 asks FERC to deny MISO's. The procedural title never says
  which; only the PDF body does. Download and read the actual filing before characterizing a stance.

### 2026-11-15

- **A respondent's answer to a show cause order can land in a docket that did not exist the day before.** ISO-NE's filing is in ER27-484-000, and the EL26-72 sheet shows nothing. The six-docket sweep alone would have reported "no filing". Run the eLibrary general search for the respondent's name over the window on every refresh near a deadline, then add the new docket to `pipeline/filings/sheet-baseline.json` and to `dockets` in `refresh-coverage.json` so `refresh.sh --sweep` picks it up. The baseline holds 31 dockets as of this date.
- **A docket added to the baseline needs its whole sheet listed once.** The reconciler diffs accessions against the baseline, so a new docket's first sweep must start at the docket's first filing date, and its coverage entry says the rows were listed in full and not individually reviewed.
- **FERC's combined notice sets the comment date, and it can differ from what the filer asked for.** ISO-NE asked for Dec 7; the notice says Dec 4. Ship the notice's date and say the request is pending.
- **An interview date is the day the person spoke.** Utility Dive published LaCerte's Q&A on Nov 11 and the text says "on Monday", which is Nov 9. Read the dateline sentence before stamping an event.
- **Three source-shape tests were pinned to exact lines of `app.js`.** A refactor of the Filings toggle broke them with no behavior change. They now match the behavior's distinguishing expression; expect to touch `tests/documents.test.mjs` and `tests/record.test.mjs` when that handler changes.
- **A timeline event can point at the document it reports.** `doc: "<group>/<slug>"` on a timeline entry links the event straight to the reading. `D.meta.spotlight` links carry the same key; the app draws the spotlight at the top of Compare, and `tools/build-seo.mjs` and `tools/build-llms.mjs` bake it. `D.meta.front` holds the news stories and dais quotes that Now draws in its folded "In the news" section. A test resolves every `doc` against `record-data.js`, so a renamed slug fails the build.

### 2026-11-21
- **Positions are read, not keyword-matched.** The discussion pages had shown only keyword excerpts, and an extension motion's "REQUEST FOR ACTION BY NOVEMBER 23" made the whole ER27-526 page. Procedure now stays off those pages; `tools/curation-queue.mjs` lists the replies to read. eLibrary's types mislead: FERC's errata notices are "comments" from the Secretary, and extension motions are "comments" too. Judge by filer and title.

- **A promised response can be split across dockets, and the letters say so.** SPP's three §205 transmittals each end with a "Directives Addressed in Separate Filings" section naming the others and a fourth piece, "SPP's response to the Show Cause Order in Docket No. EL26-68-000". Read that section before calling a respondent's answer complete. The applicant search (Southwest Power Pool, Nov 18–21, 16 results) found the three; the 65-sheet sweep could not, since the dockets were new.
- **Combined notices are not the last word on comment dates.** Two errata notices on Nov 18 (20261118-3050, -3051) moved NYISO's ER27-517 to Dec 14 and the PJM TOs' ER27-520 to Jan 15. Errata rows sit on the affected docket's sheet, not in the combined notice; scan for "Errata Notice Extending Comment Period".
- **The record-tier ingester's tariff-sheet filter missed SPP's file names.** `Clean8548-…pdf` and `Marked8548-…pdf` slipped past `\bclean\b` because a digit is a word character. Fixed to `(?<![a-z])(?:clean|redline[ds]?|marked)(?![a-z])`. After a wrong ingest, delete the orphan `docs/reading/<slug>/` folders or `build-filing-readers` refuses to run.
- **A new docket needs three ledger entries before the reconciler will write a baseline:** an (empty) key in `pipeline/filings/sheet-baseline.json`, an entry in `pipeline/filings/refresh-coverage.json` `dockets`, and a `match` in `proceedings.json`.
- **`timeout` is not on macOS.** A sweep wrapped in it exited instantly and left the previous run's checkpoint directory looking fresh; check file mtimes before trusting a sheets directory.
- **The eLibrary full-text box ORs words.** "large load" returned 361 rows and a quoted OR query 802; the applicant search plus the docket sweep is the reliable route.

### 2026-11-28
- **Playwright without an install.** The sweep ran with `NODE_PATH` pointed at another project's pnpm store (`…/node_modules/.pnpm/playwright@1.58.2/node_modules`) and the system Chrome. No `npm install` here.
- **Run the Python ingest tools under `-I` with a wrapper.** `python3 -I` drops the user site, so `fitz` will not import. A five-line wrapper that appends `site.getusersitepackages()` and `runpy`s the tool keeps downloaded PDFs away from the import path.
- **A docket description is not the document.** eLibrary calls four Nov 16 rows on EL26-71 a "Response to the Show Cause Order". Two are one-page pointers to the owner's ER docket, and Startrans's (filed twice) says its tariff needs no change. Open the file before writing that a party answered.
- **A response can be served and still not be on the public sheet.** A Nov 24 motion cites SPP's Nov 20 response in EL26-68 and says a copy went to the parties. The sheet showed nothing on Nov 28. Next sweep: read the EL26-68 sheet first, then run the SPP applicant search (not run this time).
- **The procedure rule stopped at the period in "et al." and "Inc.",** so four plain extension motions entered the reading queue. The regex is case-insensitive, so "a period before a capital" cannot be the test; it now allows a short list of abbreviations. Regression titles are in `tests/positions.test.mjs`.
- **`sources/news-evidence.json` keeps its entries under `items`.** Keys added at the top level are ignored and every new quote fails `verify-quotes`.
- **`tenets.json` docs need committed text under `sources/text/abeyance/`.** Do not add a record-tier (`rec-…`) slug there to fix a filer name; `verify-record` fails.
- **Three tests move with `newsCapture`:** the lead summary's "Where it stands on" date, `sources/discourse/index.json` (`build-discourse-index.mjs`), and any event naming ER27-25 must cite `misolars1002`.
- **Comment-date board (`procedural.commentDates`, Timeline → Comment dates).** A FERC ruling is one edit: add `moved: { date, to, how, src, doc }` to the row and set the request's `outcome`. The shown date, the status chip and the sort are derived. `asOf` must equal the filing matrix's, so re-check the board on every sweep: each open request against its docket sheet for a notice. Every noticed date is tested against the committed text of its combined notice, so fetch and ingest the notice (`fetch-filing-originals`, then `ingest-record-tier`) before adding a row.
- **Not verified, carried forward:** the Nov 18 Members vote tally (known only from Gov. Shapiro's statement); the advocates' auction letter itself; POWER, Latitude Media and Morgan Lewis pages were fetched and not used. `commentaryCapture` stays 2026-11-12 because the Discourse tab was not revised.

### 2026-11-29 (dockets around the Nov 16 filing date)
- **Find untracked dockets with the general search, then sweep them.** `tools/search-elibrary.mjs OUT.json START END '"phrase"'` posts to eLibrary's own search API from a loaded search page. Unquoted words are ORed, so quote the phrase. Phrases that worked for Nov 13 to Nov 25: "large load", "show cause", "computational load", "data center". The hits named five dockets the sweep did not hold: RR27-1, RD27-3, ER27-634, ER27-506-001 and ER26-3552-001.
- **A new docket needs three ledger entries before ingest will take its filings:** a key in `pipeline/filings/sheet-baseline.json`, an entry under `dockets` in `pipeline/filings/refresh-coverage.json`, and a `match` in `proceedings.json`. Without the first, `ingest-record-tier` skips comments as "not about large loads". Without the third, `build-record-data` stops at "no proceeding for". `sweep-show-cause.mjs` now accepts RD and RR dockets.
- **NERC made two filings.** RR27-1-000 (Oct 21) is the registry: Rules of Procedure revisions creating Computational Load Owner and Operator. RD27-3-000 (Nov 17) is the five reliability standards, with comments due Dec 17. Both sit in the `nerc-computational-load` proceeding.
- **Cap a filing whose exhibits dwarf its argument.** The RD27-3 petition is 66 pages followed by 4,840 pages of standards drafts and ballots (8.7 MB of text, a 17 MB reader). `BODY_PAGES` in `ingest-record-tier.py` keeps the petition only and the reader says so ("Pages 1 to 66 of 4,906"). Check `wc -c` on new text files before building readers.
- **A position's quote can sit in a filing's second file.** EdgeConneX filed a one-page cover letter and put its comments in the next file. Set `quote_slug` on the position to the reading that holds the quote; the readers, `record-data` and the app link there. It must be a reading of the same accession.
- **CAISO's first docket is being withdrawn.** ER27-506 was filed with a compliance filing code. CAISO refiled in ER27-532 and moved on Nov 18 to close ER27-506; the -001 amendment only changes the filing code so the withdrawal goes through. On the next sweep check for FERC's action and then drop or mark the board row.
- **`cmd | tail && next` hides a failed build.** The reader build threw, `tail` exited 0 and the chain went on to bake stale data. Run each build on its own line and read its last line.
- **Not read, carried forward:** LS Power Grid New York (20261116-5286), the eleven smaller California owners, PJM's EL25-49 notice and withdrawal motion, SPP's deficiency response (20261119-5176), Rep. Spartz's Nov 10 comment on EL26-71 (20261110-4002, on the sheet and not in the record tier), BlackFlare's and two individuals' RR27-1 comments. SPP's EL26-68 response still did not turn up in the phrase searches.

### 2026-12-03
- **eLibrary can be down for hours, sheet by sheet.** Eleven sheets failed the same way across four passes (timeouts, then a raw "HTTP Error 503. The service is unavailable." page), while 59 others read. Ship what read, run `update-coverage --partial` on a directory holding only the `checked` sheets (the tool refuses a directory with any incomplete one), and name every unread sheet and document in a dated `elibrary<mmdd>` source.
- **A deadline event can be load-bearing for a different track.** Re-dating SPP's Dec 9 comment event broke "every track's next date has a timeline entry": the context track's Dec 9 auction date had been resting on it. Give each track's `next` its own event.
- **Comment-date board: two new FERC outcomes.** `outcome: "denied"` with `ruling: { date, src, doc }` (the notice must be committed and say denied), and `moved.how: "set"` when FERC picks a date neither request asked for (asks then read `outcome: "FERC set <Mon D>"`). Both are tested in `tests/procedural.test.mjs`.
- **PJM's Board Communications page held the news again.** The Nov 25 Board reply to the advocates was the week's most consequential item and was found by web search for the PDF name, not on eLibrary. A web search summary said the Board's reply "does not commit to postponing"; the letter itself says it will proceed. Read the PDF.
- **A stakeholder PDF committed to `sources/originals/` must be registered** in `pipeline/filings/other-originals.json` with a reading in `sources/filings/documents/<slug>.json` (`throughLine`, 1 to 4 `themes`), or `index-filing-text.py` stops on "unindexed originals".
- **The Nov 18 MC voting-results file covers the reserve item, not governance.** `20261118-mc-voting-results---agenda-item-1.pdf` is the Reserve Certainty vote (passed). No governance tally was found; item-2 to -5 URLs return the soft 404. Do not guess further.
- **An outage can clear the same day.** The eleven sheets and sixteen documents that failed four times over two hours all read on one try about three hours later. Retry once late in the session before shipping a partial sweep.
- **The reconciler's candidate baseline is safe to adopt once every sheet reads.** Check it only adds (`dropped 0`) and write it with indent 2.
- **`refresh.sh` does not rebuild `comment-analysis.json`.** After editing a comment summary run `node tools/filing-comments.mjs build`, or the response-analysis tests fail as stale.
- **A short letter can carry the requests while its attachment is longer.** The corpus prefers an attachment when the filing's own text is under 600 tokens; list the accession in `OWN_TEXT` in `tools/filing-comments.mjs` when the letter is the substance (the Holleron filing).
- **A bare motion to intervene carries no position.** `tools/filing-comments.mjs` now drops "Motion to Intervene [Out-of-Time] of X" from the comment corpus; "Motion to Intervene and Comments" stays. Persistence Analytics' Dec 2 EL26-68 motion was filed with "REVIEW DRAFT - NOT FOR FILING" headers and unfilled placeholders.
- **Port 8131 may already be served from this worktree by an earlier session.** The preview tool then moves to 8132 but `launch.json` still passes 8131 to `http.server`, so nothing answers on 8132. Check `lsof -iTCP:8131` and use the existing server.

### 2026-12-13
- **`refresh.sh --sweep` leaves `new-rows.json` and `candidate-baseline.json` beside the sheets, and the ingester read them as sheets.** `ingest-record-tier.py` crashed on the list (`'list' object has no attribute 'get'`). It now skips any JSON that is not a `checked` sheet object.
- **A restricted filing is often refiled publicly the same day.** PG&E's 20261207-5180 has one file, marked restricted on the file list; 20261207-5286 is the public copy. Log the restricted accession in `not-public.json` with the refile's accession and move its capture directory out before re-running the ingester.
- **FERC can split one motion across two notices.** The Dec 1 motion covering eight California dockets was denied for six (20261204-3066) and granted for two (20261204-3068). Split the board row by outcome; a grouped row can carry `moved` or a denied ask, and the test now checks every docket in the group against the notice.
- **PJM's posted filename carries the docket.** The complaint's docket (EL27-21) was found from `20261127-el27-21-000.pdf` on pjm.com after a web search; the name guessed on Dec 3, without a docket number, was a soft 404. A docket outside the 70-sheet list can be read with `sweep-show-cause.mjs` and `fetch-filing-originals.mjs` into scratch, and cited by its eLibrary URL, without adding it to the ledgers.
- **The whole build takes about seven minutes now.** Run `sh tools/refresh.sh` in the background and read its log; a 400-second foreground timeout cut it off.
- **A ten-day sweep around three comment deadlines outruns one session's reading.** 95 filings with a document arrived in the window; 72 are replies in watched proceedings and 79 need comment summaries (about 380K body tokens). Commit the sweep and the FERC rulings first, then read in chunks with `tools/position-packet.mjs`; five tests (148, 150, 152, 204, 207) stay red until the queue is empty.
- **Sources that produced something this run:** eLibrary sheets (all five FERC notices), pjm.com filings (the complaint). Web search found the complaint's docket and nothing on a governance tally or an auction result.


### 2026-12-14 (clearing the reading queue)
- **Read once, write both.** One Sonnet reader per chunk wrote each filing's comment summary and its position in the same pass. 79 filings (72 positions) cost 732,463 reader tokens in four chunks of about 20 (about 95K body tokens each), two at a time, against an estimate of 2 to 3 million.
- **Gate by script before any audit.** Readers wrote positions to one scratch file per filing (never `perspectives.json` directly), and a script checked the quote against `docs/reading/<slug>/source.json` on the cited page, the stance vocabulary, the slugs and the copy rules. A merge step appended the passing entries.
- **A letter can be longer than it needs.** Sierra Club 20261208-5093 is a 3-page cover letter plus 93 form letters; pages 1 to 4 carry it.
- **eLibrary's titles can undersell a filing.** EEI filed one letter under NYISO, PJM and CAISO dockets (20261207-5201, -5204, -5230) with identical page text.
- **Not checked:** several Dec 7 filings say a federal law affecting these dockets was enacted on Dec 3 (readers saw it called BAAJA). Trace it to a primary source on the next run.

### 2026-12-17 (scheduled sweep after the Dec 14 and Dec 16 comment dates)
- **eLibrary failed 25 of 70 sheets on the first pass and all read on retry.** "Official row count 0 below prior verified" and "Incomplete or mismatched docket" are outage symptoms, not deletions. Re-sweep only the failed dockets into a second directory, then copy every `checked` sheet into one directory before reconciling (the reconciler refuses a directory with an incomplete sheet).
- **Downloads time out in bursts too.** 17 of 112 failed on the first pass, 13 on the second, one (20261214-5160) on the third. Delete the failed accession's capture directory before re-fetching.
- **zsh does not split `$L`.** A space-separated accession list in a scalar reached `fetch-filing-originals.mjs` as one argument and it printed its usage line. Use an array: `L=(a b c)`.
- **The open-meeting outcome lands on ferc.gov hours before eLibrary.** The Sunshine notice PDF (`ferc.gov/sites/default/files/<yyyy-mm>/CA..pdf`, curl works) lists the items a week ahead; the "Summaries | <Month> Commission Meeting" page posts during the meeting; the orders follow. On Dec 17 E-1 was the EL25-49 co-location order.
- **The biggest news was a new complaint docket outside the baseline.** The 13 PJM states' governance complaint (EL27-27) was found on X, then its eLibrary accession through `search-elibrary.mjs` with the complaint's title in quotes. The governor's press release linked the PDF.
- **Trace a statute through congress.gov's enrolled text.** `congress.gov/119/bills/hr2347/BILLS-119hr2347enr.htm` and `.pdf` answer curl; the `/text` page needs a browser. BAAJA is Pub. L. 119-155 (signed Dec 3); sec. 2107 (computational load transmission pricing, 90 days) and sec. 2116 (FERC jurisdiction over RTO governance) are the two that touch these dockets.
- **Sources that produced something:** eLibrary sheets and phrase search (the record tier, EL27-27), ferc.gov (Sunshine notice, meeting summaries, BAAJA advisor release), X (the states' complaint, Jeff Dennis, Ari Peskoe), a governor's newsroom, congress.gov, PJM Inside Lines. The two Haiku web agents found four RTO Insider pieces and one CGEP interview; neither found the complaint or the statute's text.

### 2026-12-17 (evening pass on the same branch)
- **ferc.gov posts an open-meeting order as `ferc.gov/sites/default/files/<yyyy-mm>/<DOCKET-SUB>.pdf` the same day, and curl reads it.** The E-1 order was `2026-12/EL25-49-003.pdf` (127 pp, page-numbered PDF), while eLibrary served the same order as DOCX. Take the PDF for page-cited quotes and name both in the source note.
- **A complaint docket outside the sweep baseline will break the build once its filings are ingested.** `build-record-data` throws "no proceeding for rec-… (EL27-21-000)" until `sources/filings/proceedings.json` has a group whose `match` covers the docket. Add the group before ingesting, and add the docket to `sheet-baseline.json` so the scheduled sweep reads it (EL27-21 and EL27-27 were read by hand with `sweep-show-cause.mjs` for Dec 16 to 17; adding them to the baseline needs a full-sheet read and is in backlog.md).
- **A new order in the reading room needs a reading before tests pass.** `tests/documents.test.mjs` fails until `sources/filings/documents/<slug>.json` exists; `node tools/validate-documents.mjs` checks every quote against its page.
- **A new proceeding's id decides its market.** Start the id with `pjm-`, `miso-`, `spp-` and so on, or Filings lists it under Other. Add `"decided": true` once
  FERC closes the case, so it lists after the open ones; the denied MISO portfolio complaint (EL25-109, 2026-12-27) had pushed LARS down and failed the nav budget.
- **A refresh can move a nav-budget leaf by adding a match.** ATC's reply in ER27-526 made a search for "ATC" match MISO's group too, and pushed ATC's own status below the phone fold. The filings search now lifts a proceeding whose title or docket matches the search to the top of its market.
- **The first-load budget was raised again (228 to 232 KB).** Every refresh adds timeline text to `core-data.js`; the structural fix in backlog.md is still open.
- **Sources that produced something:** ferc.gov's order PDF, the eLibrary sheets (70 baseline plus EL27-21 and EL27-27). pjm.com had no 2029/30 results report (the report URLs answer with an HTML page).


### 2026-12-18 (morning sweep, Dec 17 to 18)
- **The sweep dropped four sheets to zero rows** (ER26-1479-000, ER26-3515-002, ER27-330-001, ER27-484-000: "Official row count 0 below prior verified"). A re-sweep of just those four into a scratch folder read all four; copy them into `ferc-sheets`, then reconcile and run the worklist by hand.
- **eLibrary file lists flake in bursts.** Two of nine filings captured on the first try; seven more came after two to four retries, one accession at a time for the last ones. 20261217-5462 (the Cachil Dehe and Colusa tribes in ER27-532) showed no download link after five tries; a single-accession run the next day (Dec 18) captured it on the first try, so it was never privileged.
- **A protest refiled in a second docket needs its own position.** The queue counts a reply as read by the accession in a position's URL. Earthjustice's Dec 16 MISO protest (20261216-5393, ER27-526) came back as 20261217-5444 in EL26-70. The second entry carries the show cause slug (`e-8-miso-el26-70-000`) and the EL26-70 asks, so the ER27-526 page does not list the same protest twice.
- **After merging positions, rerun `filing-comments.mjs corpus` and `build`.** The corpus takes a filer's name from its position; two tests fail as "stale" until both are rerun.
- **Run `build-record-data` before `filing-comments.mjs corpus` for a newly ingested filing.** The corpus reads its filings from `docs/js/record-data.js`, so a corpus run before the bake leaves the new accession out and `fix` reports it "not in comment-corpus.json". Adding its position then renames the filer, so run `corpus` once more after that (20261217-5462 hit both).

### 2026-12-19 (cleanup)
- **`sweep-show-cause.mjs` now takes RM dockets.** `node tools/sweep-show-cause.mjs DIR 2025-10-01 2026-12-19 RM26-4-000` read all 453 rows; use it to re-date the `rm264` track instead of the landing page.
- **A capture staged outside the repo ingests with a one-docket sheet.** Sweep just that docket into scratch, then `ingest-record-tier.py SCRATCH_SHEETS CAPTURE_DIR` (20261214-5160, Svolgere in ER27-531). Then `refresh.sh` (builds the reader and catalog), `filing-comments.mjs corpus`, `fix`, `build`, `build-record-data`, and `refresh.sh` again.
- **Timeline bodies ship in `docs/js/timeline-data.js`.** `build-delivery-data.mjs` writes it; the Timeline tab loads it on open. Anything else that reads `e.body` must wait for that script.

### 2026-12-22 (sweep of Dec 18 to 22, after the Dec 21 comment dates)

- eLibrary timed out for long stretches, then recovered. Three readers at once plus retry rounds got all 77 sheets.
  Keep the round log, and count sheets on disk before calling a sweep complete.
- Write `reconcile-show-cause.py` outputs outside the folder of sheets. Inside it, the next run reads its own output
  as a sheet and stops with `KeyError: 'docket'`.
- A filing can reach a sheet weeks after its date: SPP's response carries a Nov 20 accession (20261120-5436). When a
  served filing is missing, sweep that docket again from the filing's date and not from the last capture.
- A description can hide substance: 20261221-5455 is described as "related to abeyance" and is a set of comments on
  the reforms. `SUBSTANTIVE` in `tools/filing-comments.mjs` holds such exceptions.
- Order that works after a capture: ingest the record tier, index the text, build the readers, build record data, then
  `filing-comments.mjs corpus`, `fix` and `build`.
- PyMuPDF 1.26.4 in a scratch virtual environment, first on PATH, reproduces the committed page text.
- 20261221-5337 (Pennsylvania Office of Consumer Advocate, EL27-11) timed out at mid-day and downloaded on the first try that evening. Retry failed downloads later the same day.
