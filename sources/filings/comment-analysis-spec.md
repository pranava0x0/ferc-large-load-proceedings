# Comment analysis for the show cause record: spec and schema

The same method as the RM26-4 summaries (`sources/comments/summarization-spec.md`), run over filings in
the record tier: comments, protests, answers and motions on the six show cause dockets, on the dockets
opened in answer to them, and on NERC's computational-load dockets. The verbatim quote is the unit.
Bins are built on quotes, and each bin's name, stance and description come only from its own quotes.

Which filings are in scope is generated, never hand-kept: `node tools/filing-comments.mjs corpus` writes
`pipeline/filings/comment-corpus.json` from the proceedings named in `ROUNDS` in that tool. Requests about
the schedule (extensions, abeyance, comment periods) are left out; the comment-date board holds them.

## Vocabulary (bin keys)

- `pr:<key>`: the five reforms in the June 18 orders: `study`, `cost`, `colo`, `flex`, `proximate`.
- `th:<key>`: issues the record keeps returning to: `registry` (load visibility, registration,
  forecasts), `adequacy` (capacity and resource adequacy), `retail` (state and federal authority,
  including FERC's or NERC's jurisdiction), `credit` (collateral and exit terms), `procedure` (schedule
  and process).
- `rg:<key>`: a region the filing addresses: `pjm`, `miso`, `spp`, `caiso`, `isone`, `nyiso`.
- `topic:<slug>`: anything substantive the keys above miss. Lower-case words joined by hyphens.

Labels and glosses for `pr` and `th` are in `sources/filings/themes.json`.

## What a reader writes: `sources/filings/comment-summaries/<accession>.json`

```json
{
  "accession": "20261120-5383",
  "filer": "Data Center Coalition",
  "org_type": "trade_assoc",
  "target": "NERC's petition to register computational load entities",
  "overall_summary": "One to three plain sentences on what the filing asks for and why.",
  "quotes": [
    { "id": 1, "text": "verbatim span from the filing", "concern": "one-line plain paraphrase",
      "bins": ["th:retail", "topic:section-215-user-definition"] }
  ],
  "bins": [
    { "key": "th:retail", "name": "Registration exceeds section 215", "stance": "oppose",
      "description": "One to three plain sentences built from this bin's quotes only." }
  ],
  "provenance": { "model": "<model id>", "generated_at": "YYYY-MM-DD", "method": "subagent, body text only", "verified": false }
}
```

`node tools/filing-comments.mjs fix <accession>` then fills what code can derive, so nobody writes it by
hand: `slug`, `proceeding`, `docket`, `filed` and `source_text` from the corpus, each quote's `page` from
the page markers, each bin's `quote_ids` from the quotes that name it, and `lenses` as the union of the
bins. It validates what it wrote by reading the file back from disk.

`org_type` is one of the RM26-4 filer types: `transmission_owner`, `generator_ipp`, `data_center`,
`trade_assoc`, `state_commission`, `clean_energy`, `consumer_advocate`, `individual`, `enviro`, `other`,
`industrial`, `think_tank`, `rto_iso`, `demand_flex`, `elected`, `oil_gas`, `state_assoc`, `reliability`,
`market_monitor`.

## Rules

- Read only the filing's own text, the `source_text` path the worklist prints. Never another filing's.
- Quotes are verbatim: copy exactly, one sentence or a clause. No captions, docket lines, signature
  blocks, certificates of service or throat-clearing. Do not join text across a page break or a footnote.
- Quote every major position. A two-page letter may have three quotes; a 25-page comment 10 to 18.
- A bin's `stance` is the filer's stance toward `target` on that issue: `support`, `oppose`, `mixed`,
  or `neutral` when the bin only describes. Never the curator's view.
- A bin `name` states the position taken ("Registration exceeds section 215"), in sentence case, three
  to seven words. A topic name is not a label like "Jurisdiction".
- Use a `pr:` or `th:` key when one fits. Add a `topic:` bin only for a substantive point they miss.
- Add an `rg:` bin only when the filing argues about that region's rules, with stance toward them.
- Plain language in `overall_summary`, `concern`, `name`, `description`: no em or en dashes, no
  "X, not Y" constructions, ranges written with "to".
- `verified` stays `false`. These are model-read and provisional until a person reviews them.

## Run

```sh
node tools/filing-comments.mjs corpus      # after adding a proceeding to ROUNDS or ingesting filings
node tools/filing-comments.mjs worklist    # what still needs a summary that passes, smallest first
node tools/filing-comments.mjs fix <acc>   # after writing or editing one summary
node tools/filing-comments.mjs validate    # every summary; exits non-zero on any hard error
node tools/filing-comments.mjs build       # docs/data/comment-analysis.json, the by-issue roll-up
```

A warning (a quote under 92% verbatim coverage, a quote with no page) is a note for review. A hard error
(a quote that is not in the filing, a key outside the vocabulary, a bin with no quote) re-queues the
filing on the worklist.
