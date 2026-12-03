# Tasks

## 1. Test and docs

- [x] 1.1 `tests/agenda.test.mjs`: the test "an OmaCal that ignores SIGTERM is killed after the grace period" links a GNU `timeout` as `timeout` in its stub PATH (the platform's when `--version` names GNU coreutils, else `gnutimeout` when it does) and is skipped with the reason only when there is none; a comment says why (uutils `timeout -k` kills only the direct child). Verify: `mise exec -- node --test tests/agenda.test.mjs` passes here (GNU coreutils 9.12), and in an `ubuntu:26.04` container (uutils `timeout`, GNU `gnutimeout`) the whole file passes with that test run, not skipped
- [x] 1.2 `Logic.js` comment on `AGENDA_COMMAND` and `docs/development.md` Security row on OmaCal's memory and time (the process-group clause, the kill 5 s later and the test cell): process-group signalling and the SIGKILL that also ends `timeout` are GNU `timeout`'s (Omarchy's); uutils `timeout` kills only `bash`; the SIGTERM test runs with a GNU `timeout`. Verify: `grep -n 'uutils' docs/development.md Logic.js` finds both, and `tests/docs.test.mjs` and `tests/style.test.mjs` pass
- [x] 1.3 `mise exec -- tests/run.sh --unit` passes

## 2. Review

- [x] 2.1 Code review and security review of this change's diff, in a context separate from the author's: two Cursor reviewers started together in herdr, `diff-review` (code review) and `security-review` (security brief), each in its own pane, against the proposal and the Security section of `docs/development.md`, with their re-check rounds until no should-fix is left. Fix the findings inside the change; decisions go to the user

- [x] 2.2 Review findings (Cursor `diff-review`: approve, no findings; `security-review`: approve with nits): a skipped test passes, so on CI (`CI` set) a missing GNU `timeout` now fails the grace-period test instead of skipping it, and the Security row says so. Checked with `node --test tests/agenda.test.mjs` (63/63, 0 skipped), `tests/run.sh --unit` (374/374) and `tests/docs.test.mjs`

## Workflow follow-up

- Archive, commit on `hotfix/0.3.3` when the user asks.
- Release 0.3.4 on `main`, not on the hotfix branch: `git switch main && git merge --ff-only hotfix/0.3.3`, then the `ominous-release` skill with the version already decided (0.3.4, chosen by the user although the change is tests and docs only); CHANGELOG `[0.3.4]` says there is no change for users. Tag only after CI is green on the pushed release commit (memory: tag after green CI).
- On the runner, the CI log shows "an OmaCal that ignores SIGTERM is killed after the grace period" as passed, not skipped; a skip there is a failed gate.
- Then #14910's Target commit moves to the release commit's SHA.
