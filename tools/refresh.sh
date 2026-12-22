#!/bin/sh
# One command for a deterministic refresh. Each step is a script whose output is committed and checked.
#
#   sh tools/refresh.sh            rebuild every generated file from sources/, then validate and test (offline)
#   sh tools/refresh.sh --check    verify generated files are current without writing (what CI would run)
#   sh tools/refresh.sh --sweep    first read the eLibrary docket sheets since the last capture (stable Chrome;
#                                  Playwright is found by tools/preflight.sh), then list accessions not yet in the catalog
#
# New documents still need capture (tools/fetch-filing-originals.mjs), text extraction, a catalog entry and a
# reading in sources/filings/documents/<slug>.json; `node tools/validate-documents.mjs --coverage` lists the gaps.
set -eu
cd "$(dirname "$0")/.."
mode="${1:---build}"
case "$mode" in
  --build|--check|--sweep) ;;
  *) echo "Usage: sh tools/refresh.sh [--build|--check|--sweep]" >&2; exit 2 ;;
esac
if [ "$mode" = "--sweep" ]; then
  out="${TMPDIR:-/tmp}/ferc-sheets"
  since=$(node -e 'console.log(require("./pipeline/filings/refresh-coverage.json").asOf || "2026-06-18")')
  # Sweep exactly the dockets that have a reconciliation baseline; a docket without one cannot be
  # reconciled. Add a docket to pipeline/filings/sheet-baseline.json (REFRESH.md) before sweeping it.
  dockets=$(node -e 'console.log(Object.keys(require("./pipeline/filings/sheet-baseline.json")).join(" "))')
  np=$(sh tools/preflight.sh --node-path) || { echo "Playwright not found; run sh tools/preflight.sh" >&2; exit 1; }
  export NODE_PATH="$np"
  # shellcheck disable=SC2086
  node tools/sweep-show-cause.mjs "$out" "$since" "$(date +%Y-%m-%d)" $dockets
  # The reconciler exits 1 when rows need review (the usual case after a sweep finds filings) and 2 on an
  # error, so its status is read here: the worklist must print exactly when there is new work.
  rc=0; python3 tools/reconcile-show-cause.py "$out" --output "$out/new-rows.json" --baseline-output "$out/candidate-baseline.json" || rc=$?
  [ "$rc" -le 1 ] || { echo "✗ reconcile-show-cause.py failed (exit $rc)" >&2; exit "$rc"; }
  wl=0; node tools/refresh-worklist.mjs "$out" --since "$since" || wl=$?
  if [ "$rc" -ne 0 ] || [ "$wl" -ne 0 ]; then
    echo "Review $out/new-rows.json and the worklist above, capture what it lists, then run sh tools/refresh.sh." >&2
    exit 1
  fi
  mode=--build
fi
sh tools/refresh-reading-room.sh "$mode"
# A pipe would report tail's exit status, so each check writes to a file and fails on its own status.
log="${TMPDIR:-/tmp}/ferc-refresh.$$"
run() { if "$@" >"$log" 2>&1; then tail -2 "$log"; else cat "$log"; rm -f "$log"; echo "✗ failed: $*" >&2; exit 1; fi; }
# Errors in a reading fail the run. Catalog documents without a deep reading are a standing backlog (546 on
# 2026-11-30), so the gap count is reported on the last line; --strict would stop every refresh here.
run node tools/validate-documents.mjs
run node tools/verify-quotes.mjs
run node --test tests/*.test.mjs
rm -f "$log"
