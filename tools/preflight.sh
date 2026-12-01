#!/bin/sh
# Check what a refresh needs before it starts, so a missing tool fails here and not mid-sweep.
#
#   sh tools/preflight.sh               report every check; exit 1 if a required one fails
#   sh tools/preflight.sh --node-path   print a NODE_PATH that resolves Playwright (exit 1 if none)
#
# Playwright is never installed in this repo (AGENTS.md). It is found, in order, through $NODE_PATH,
# then any sibling project under the parent of the repo's main checkout with a pnpm or npm install.
set -u
cd "$(dirname "$0")/.."

has_playwright() { [ -n "$1" ] && [ -f "$1/playwright/package.json" ]; }

find_node_path() {
  if [ -n "${NODE_PATH:-}" ]; then
    old_ifs=$IFS; IFS=:
    for d in $NODE_PATH; do if has_playwright "$d"; then IFS=$old_ifs; echo "$d"; return 0; fi; done
    IFS=$old_ifs
  fi
  # The main checkout's parent holds the sibling projects, also when run from a worktree.
  common=$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null) || common="$PWD/.git"
  projects=$(dirname "$(dirname "$common")")
  for d in "$projects"/*/node_modules/.pnpm/playwright@*/node_modules "$projects"/*/node_modules; do
    if has_playwright "$d"; then echo "$d"; return 0; fi
  done
  return 1
}

if [ "${1:-}" = "--node-path" ]; then find_node_path; exit $?; fi

fail=0
ok() { printf '  ok    %s\n' "$1"; }
bad() { printf '  FAIL  %s\n        fix: %s\n' "$1" "$2"; fail=1; }
warn() { printf '  warn  %s\n' "$1"; }

echo "Preflight"
echo "  repo  $(git rev-parse --show-toplevel 2>/dev/null)  branch $(git branch --show-current 2>/dev/null)"
command -v node >/dev/null && ok "node $(node --version)" || bad "node not found" "install Node 20+"
command -v python3 >/dev/null && ok "python3 $(python3 -c 'import sys;print(sys.version.split()[0])')" || bad "python3 not found" "install Python 3"
if python3 -c "import fitz" 2>/dev/null; then ok "PyMuPDF (fitz)"; else bad "PyMuPDF (fitz) missing" "python3 -m pip install --user pymupdf"; fi
if command -v pdftotext >/dev/null; then ok "pdftotext"; else warn "pdftotext missing (fitz covers extraction; brew install poppler to add it)"; fi
if np=$(find_node_path); then ok "Playwright at $np"; else bad "Playwright not found" "set NODE_PATH to a node_modules that holds playwright (do not npm install here)"; fi
if [ -d "/Applications/Google Chrome.app" ] || command -v google-chrome >/dev/null; then ok "system Chrome"; else bad "system Chrome not found" "the sweep launches channel=chrome; install Google Chrome"; fi
command -v gh >/dev/null && ok "gh" || warn "gh missing (only needed for PRs)"
exit $fail
