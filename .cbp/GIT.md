# GIT.md: Git & Shipping Discipline

> Load before any commit, push, branch, merge, PR, or history-cleanup operation.

> Extends [AGENTS.md](../AGENTS.md), whose table lists the companion files and when to load each.

---

## Git discipline

- **Commit often** at natural checkpoints, small and focused: per module/feature, per bug fix (with its regression test), per doc update. There is now a measured economic argument for this, not just a hygiene one — see below.
- **A commit issued as its own turn costs the whole session's context, and almost none of it is the commit.** Measured across 20 commit/ship/merge turns over 21 days: **10.35M weighted tokens, averaging 517K per commit turn** — and only **3.8%** of that was output.
- **The cost is `round-trips × context size`, and both are yours to control.** The cheapest commits were 1–4 round trips at 43–280K.
- **Batch the git commands into one shell call.** `git add -A && git commit -m "..."` in a single invocation, not status → diff → add → status → commit as five turns.
- **Commit before the session gets large, not after.** This makes "commit at natural checkpoints" the cheap path as well as the safe one, and it pairs with the ~200K restart rule in [AGENTS.md](../AGENTS.md) — commit, `/clear`, reopen.
- **Cache staleness is *not* the driver here — session size is.** The intuition that "committing after a break is the expensive case" is wrong; the expensive case is committing late in a big session, whenever that happens.
- **Weigh the full `/ship` ritual against where the session already is.** Running the ritual earlier, or splitting it (commit now, PR after a `/clear`), costs a fraction of the same work done at the end.
- **An unmerged sibling branch is where a prior session's finished work may sit.** (2026-09-07) Run `git branch -a` and `git log main..<branch>` before creating anything, and fast-forward the branch in when main has not moved.
- **Messages explain *what* and *why***: "fix off-by-one in pagination when filter is empty," not "fix bug."
- **Never commit large binaries, downloaded data, or keys.**
- **Don't amend pushed commits**, and don't `--no-verify`. Fix the hook's underlying issue.
- **`git push` and opening a PR need their own explicit go-ahead — a general "keep going" is not consent for them.** (2026-08-29, a research/citation dataset project) Ask directly ("push and open a PR?"), or wait for the user's message to name the action itself (contains "ship", "push", "PR", or "merge") in that turn.
- **`git fetch` and integrate onto the latest remote before pushing to a shared branch.** Check `git rev-list --left-right --count origin/main...HEAD`; if diverged with overlapping edits, re-apply onto the new structure rather than force-pushing (a force-push destroys the parallel work).
- **Don't gate a commit on a piped filter.** `pytest … | grep passed && git commit` silently skips the commit when grep matches nothing (it exits non-zero). Run the tests, read the summary, then commit as a separate step.
- **Write save/restore, never an unconditional reset, for any re-entrant flag or context.** Always `const prev = flag; flag = true; try { … } finally { flag = prev; }`.
- **Your own review of your own diff is the weakest review you'll get — push early and let a cold reader (PR bot, teammate) read it before you merge on green.** **Reproduce every finding before fixing and re-verify after** — it converts a plausible comment into a fact, and it catches your own half-fixes.
- **When a field's population varies across your data, a test that exercises one subset proves nothing about the rest.** Before trusting a field-level test, count how many records actually populate that field (`sum(1 for r in data if r.get(f))`), and pick the fixture that *lacks* the field the code happens to read.
- **An idempotence/skip guard keyed on a coarse marker skips a finer required update.** Key the skip on the *specific new content* you are adding (`"regional office details" not in career`), not a broad marker that predates it.
- **An early-return "nothing changed" guard will hide the bug from your tests.** When a function is guarded by an idempotence check, test the state where the guard *doesn't* hold; otherwise the tests assert the guard, not the logic.
- **Verify the files you think you committed are actually in the commit — `git log -1 --stat`.** `git add -A` obeys `.gitignore` **silently**: no warning, no error, exit 0.
- **A validation gate that only runs on `push` lets `main` silently freeze for weeks.** Run the identical gate on `pull_request`, not just `push`.
- **No agent co-authors and no machine fingerprints.** **The working switch is the `attribution` setting; see the co-author switch entry below.**
- **Verify local vs. remote before any multi-branch sync, cleanup, or merge.** `git fetch --prune`, then check `git status` / `git branch -vv` for divergence; don't assume local tracks remote.
- **The global `claude.coauthor false` fix doesn't reach cloud-hosted Claude Code sessions.** There's no config-level fix for the cloud side yet; catch it at PR-merge time (edit the merge-commit message) or with a post-merge cleanup pass, since the trailer is otherwise invisible until someone reads `git log`.
- **The same sandbox gap corrupts the actual commit *author*, not just the message trailer — and it recurs daily if the automation doesn't self-configure.** Add `git config user.name "<username>"` / `git config user.email "<id>+<username>@users.noreply.github.com"` — **local, not `--global`** — immediately before `git add`/`git commit` in the skill's own instructions, so it's correct in any environment (local machine or a fresh sandbox) without depending on ambient config.
- **Set commit identity deliberately.** Author with the account's noreply address, `git config --global user.email "<id>+<username>@users.noreply.github.com"`, and set `user.name "<username>"` too, or git falls back to the OS full name and leaks it. The human runs this; agents don't touch git config.
- **A session-start git snapshot is a point-in-time claim, not current state. `git fetch` before you measure, plan, or build against it.** Corollary, and the cheaper of the two checks: **before implementing a plan or spec, look for it on the remote** — `git ls-tree -r origin/main --name-only | grep -i <plan-dir>` — because the work you're about to do may already be done.
- **`gh pr merge --delete-branch` fails inside a worktree when the target branch is checked out elsewhere — but the merge already happened.** Confirm with `gh pr view <N> --json state,mergedAt` before reacting, then finish the cleanup by hand with `git push origin --delete <branch>`.
- **Poll CI with `until ! gh pr checks <N> 2>&1 | grep -q pending; do sleep 15; done`.** Extracting a single status field (`awk '{print $2}'`) works until the PR has more than one check, then the comparison sees several lines at once and the loop exits immediately or errors. Grep for the state you're waiting to *leave*, and let it match anywhere in the output.
- **Don't delete an unmerged branch just because its PR was closed as superseded** — closing and deleting are different decisions, and only one is reversible. Verify with `git merge-base --is-ancestor <branch> origin/main` before any delete; if it isn't an ancestor, the branch holds the only copy of that work.
- **Fold a parallel background-session branch into the active PR with `git cherry-pick`, not a merge or a second PR.** A spawned background task (a separate worktree/branch) that fixes something unrelated to the main branch's work still usually shares the same base commit — confirm with `git merge-base`, then `git cherry-pick <sha1> <sha2>...` onto the active branch.

---

- **`git diff main...branch` cannot tell you whether a branch is merged — and it reads like it can.** Verify by **substance**, not by diffstat: for each commit, grep main for the feature it claims to add (`grep -q "function parseHash" theme.js`), then `comm -23 <(git ls-tree -r --name-only $branch|sort) <(git ls-tree -r --name-only main|sort)` for files that exist only on the branch.

---

**2026-08-05**

- **When a PR is already open for a workstream, push the follow-on work to that PR's branch — do not open a second PR.** Check `gh pr list --state open` before opening anything; if an open PR already covers this workstream *including its planning stage*, commit to its branch.

**2026-08-09**

- **Backticks in a commit message passed with `-m` are command-substituted by the shell, and the message is silently shortened.** Any message containing backticks, `$`, or `!` goes in a file and is passed with `-F`; verify with `git log -1 --pretty=%B` before moving on.

**2026-08-10**

- **`.gitignore`'s `dir/` does not match a symlink named `dir`.** Either drop the trailing slash, or put the symlink in `.git/info/exclude` (which is per-clone and never committed, the right home for a local convenience).
- **Squash-merge detection needs two independent signals, because each one goes blind at a different moment.** Neither the ref comparison nor the content/patch-id check is correct alone: the first goes stale as `main` moves, the second goes blind when later commits touch the same lines. **Accept the branch as merged if *either* signal says so**, and emit a distinct `unreadable` state for refs neither can classify rather than skipping them — a ref silently omitted from a merge report reads exactly like a ref that was checked and found clean.

**2026-08-29**

- **Working in a worktree means never `cd`-ing to the original repo root — the mistake is silent and lands your work on `main`.** Check `git rev-parse --show-toplevel` + `git branch --show-current` before the first edit.
- **Never commit, push, open a PR, or open an issue without being asked — "work on this" is not "ship this."** Reaching a good stopping point is not permission — say what changed and offer the next step.
- **`Closes #N` in the PR body is what links an issue; a bare `#N` is only a cross-reference.** Verify with `gh api graphql` on `closingIssuesReferences` rather than trusting the rendered body.
- **An inline PR comment 422s unless its line is inside the diff.** Re-anchor the finding to the nearest changed line in the same function and say in the body which line it is really about.
- **A review bot re-anchors its existing comments onto the newest commit — same comment IDs, new line numbers.** Compare comment IDs before treating them as new findings, and verify the code at the flagged line rather than the line number.
- **A PR description describes every commit on the branch, not the state it was in when you wrote it.** **Update the body in the same step as the push that adds a commit**, and before merging diff it against `git log --reverse origin/main..HEAD`.
- **A scheduled job that opens one PR per run must reuse the PR that is already open (2026-09-24).** The fix that held: before creating a branch, `gh pr list` for an open `auto/<kind>-*` PR; if one exists, check out its branch and widen the lookback window to cover its age.
- **Merge after the review's fixes, and cut the next branch from `main` (2026-09-24).** Apply the review to the branch under review before merging it; start every next branch from `main`; retarget with `git rebase --onto` when the base merges.
- **The review-loop cap has to live where the session reads it (2026-09-24).** Default: one round; a second only when the first round's fixes changed logic; never a third; poll a bot at most ten minutes; a test run past five minutes means run the impacted subset.
- **Rehearse a publish in a clean copy before the first push (2026-09-24).** Also list what the public repo will contain (`git ls-files`) against what should be private: research notes, agent-instruction files, resume files.
- **"Merge everything from earlier sessions" needs a sweep, not a memory (2026-09-24).** Sweep with `git for-each-ref refs/heads --no-merged main` and `git worktree list`, compare each branch's tip with `git log main..<branch> --oneline`, and report what was merged, what was skipped and why.
- **`Closes #a, #b, #c` links only the first number (2026-09-24).** Give each issue its own keyword (`Closes #2`, `Closes #3`, one per line), and check `closingIssuesReferences` before merging, as the bare-`#N` rule above says.
- **The co-author switch this file used to prescribe is read by nothing; the real one is a Claude Code setting (2026-09-24).** The setting Claude Code reads is `"attribution": {"commit": "", "pr": ""}` in `~/.claude/settings.json` (its schema: "Empty string hides attribution"; the older `includeCoAuthoredBy` is marked deprecated).

---

## Git and PR mechanics (moved from CLAUDE.md, 2026-10-20)

- **Stacked-PR merge sequence:** merge the base PR first *without* deleting its branch (so the dependent PR's diff still resolves), then retarget the dependent PR's base to the trunk branch (`gh pr edit N --base main`) — it recomputes mergeability cleanly against the trunk's new HEAD as long as the base PR's branch still exists at retarget time. Only delete both branches after the dependent PR has also merged.
- **`gh api .../pulls/{n}/reviews` (or the equivalent GitHub REST call) rejects `event: "REQUEST_CHANGES"` / `"APPROVE"` when the authenticated user is the PR's own author** — 422 `"Review Can not request changes on your own pull request"`. Use `event: "COMMENT"` for a self-authored review submitted via the API.
- **`git merge-tree $(git merge-base A B) B A` surfaces real conflicts without attempting an actual merge** — use it to confirm a stale-looking branch conflicts with the trunk (not just "hasn't been touched in a while") before deciding to close it as superseded rather than merge it.
- **When several tools/scripts write the same data files, keep their serialization settings identical** (e.g. `json.dumps(..., ensure_ascii=False)`). Verify a normalization fix is semantically inert (`json.loads(before) == json.loads(after)`) before committing it.
- **Never merge a long-unmerged branch on the assumption its IDs are still free.** Triage first: re-derive the free ID range from the trunk file *at the moment you write*, not from a read taken earlier in the session, because a parallel session can claim an ID mid-triage.
- **Triage an old branch against the current code, not against its own descriptions.** Expect a mix: some findings still reproduce, some were silently fixed by unrelated work, some became documented-by-design.
- **Consolidate conflicting dependency PRs; don't cherry-pick them.** Apply every version constraint to the manifest together and regenerate the lockfile in one install — same destination, reviewable path.
- **A bounded queue sitting exactly at its bound is a ceiling, not a coincidence.** Raise or regroup before concluding you've seen the backlog.
- **A pinned dependency needs its version-locked siblings pinned too, or the pin leaks.** A pin expressed on one package name is not a pin on the constraint you meant.
- **Rank dependency upgrades by measured effect, not by how alarming the version jump looks.** Diff the audit before and after rather than reasoning from semver distance.

---

## Sweep additions (2026-10-20)

From the 2026-10-20 sweep: 2,170 review findings over 773 PRs and 2,003 typed messages, May to October 2026. Counts are findings and projects for PR lessons, days for typed corrections. Evidence rows: `~/.cache/cbp-sweep/lessons-*.jsonl` (local only).

- **"Review the PR" means inline comments on the GitHub diff,** as a senior teammate would leave them; a chat-only review does not count. (13 days, 11 projects)
- **Before ending a session, list open PRs, branches, worktrees and unreachable commits,** and merge or close each with a stated reason. (9 days, 7 projects)

## Moved from the AGENTS.md field notes (2026-10-20)

These fired on well under 1% of sessions, so they left the every-session file. The date is the LEDGER.md entry with the full context.

- Re-read your stated plan against the literal git command before running it. (LEDGER 2026-08-28)
