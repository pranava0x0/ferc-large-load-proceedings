# The data

Everything here is for reading and reuse. Files the build needs to keep track of itself are in
[`pipeline/`](../pipeline/README.md), and the scripts are in `tools/`. The paths in this folder are linked from the
live site, so keep them stable.

To download one file, open it on GitHub and choose "Download raw file". To take the whole folder without the
website and its history:

```bash
git clone --depth 1 --filter=blob:none --sparse https://github.com/pranava0x0/ferc-large-load-proceedings
cd ferc-large-load-proceedings && git sparse-checkout set sources
```

## Start with these

| You want | File |
|---|---|
| Every document on the site, with docket, filer, date, type, source link, page count and SHA-256 hash | [`docs/reading/catalog.json`](../docs/reading/catalog.json) |
| The filings kept as text only (most of them), with eLibrary's own description and the file list | [`filings/record-tier.json`](filings/record-tier.json) |
| Who holds which position, in summary, with a source link and page | [`filings/perspectives.json`](filings/perspectives.json) |
| What each operator proposed, reform by reform | [`filings/reform-matrix.json`](filings/reform-matrix.json) |
| The numbers in those proposals (thresholds, deadlines, deposits) | [`filings/response-parameters.json`](filings/response-parameters.json) |
| What the June 18, 2026 orders direct, quoted by page | [`orders-extract.json`](orders-extract.json) |
| The RM26-4 public comments: who filed, when, and what kind of organization | [`comments/rm26-4-comments.json`](comments/rm26-4-comments.json) |

## Everything else

| Folder or file | What it holds |
|---|---|
| `filings/text/` | Page text of each collected filing, named `<accession>_<file number>.txt`. |
| `filings/documents/` | One reading per document: a summary, what the filer asks, and key points with page numbers. |
| `filings/comment-summaries/` | Model-read summaries of comments and protests. The fields are explained in [`comment-analysis-spec.md`](filings/comment-analysis-spec.md). |
| `filings/proceedings.json`, `themes.json`, `tenets.json`, `order-anchors.json` | How dockets are grouped, the theme list, key tenets per proceeding, and each order directive with its link. |
| `comments/` | The RM26-4 comment letters, their text and summaries. See [its README](comments/README.md) and [the summary schema](comments/summarization-spec.md). |
| `originals/` | PDFs and Word files as downloaded from eLibrary or the publisher. |
| `text/orders/`, `text/abeyance/` | Full text of the June 18 orders, and of later orders, motions, notices and rehearing requests. |
| `commissioners/`, `videos/` | Commissioner statements, the open meeting transcript, hearing transcripts and video captions. |
| `discourse/index.json` | Press and expert commentary, tagged by theme and proceeding. |
| `news-evidence.json`, `voices-evidence.json` | The captured source passage behind each quoted news item or commentator. |
| `manifest.json`, `abeyance-manifest.json` | Where each source came from and when it was captured. |
| `archived/`, `pdf/` | Saved copies of the FERC web pages and the DOE letter that started the rulemaking. |

## Before you rely on it

- Private people's emails, phone numbers and street addresses are masked in the text files, as in `[email removed]`.
  The original PDFs are as FERC published them.
- An **accession number** such as `20261123-5061` is eLibrary's ID for one filing, and it joins these files together.
- eLibrary is the official record. This collection covers selected dockets up to its last refresh, and some
  filings are privileged or could not be read. [The coverage page](https://pranava0x0.github.io/ferc-large-load-proceedings/reading/coverage.html)
  lists the gaps.
- Quotes are checked against the source text by script. Summaries and positions are readings of a filing, so check
  the cited page before you quote one.
