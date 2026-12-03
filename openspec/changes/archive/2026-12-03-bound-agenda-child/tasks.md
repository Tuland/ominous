# Tasks

## 1. The bounded command

- [x] 1.1 `Logic.js`: add `AGENDA_DATA_LIMIT_KIB` (524288), `AGENDA_TIMEOUT_SECONDS` (30) and `AGENDA_KILL_AFTER_SECONDS` (5) next to `AGENDA_MAX_BYTES`, and build `AGENDA_COMMAND` from them as `timeout -k <kill> <timeout> bash -c "set -e -o pipefail; ulimit -d <kib>; trap 'wait; exit 143' TERM; omacal agenda --days 2 --json | head -c <max+1>"` (timeout outermost since the Review, see 5.1), with a comment above it naming the threat (untrusted calendar publishers), what each part bounds (private writable memory in KiB, wall clock under the 60 s poll, the bytes that reach the shell), that `set -e` stops the read when `ulimit` fails, that the deadline covers the whole read and the memory limit OmaCal and `head`, and a pointer to the Security table in `docs/development.md`. Update the one-line comment on the `agenda` Process in `Service.qml`. Verify: `tests/style.test.mjs` passes
- [x] 1.2 `tests/agenda.test.mjs`, "agenda command": the stub PATH links `timeout` too; the existing cases (2 MiB gives 1048577 bytes read as too large, exactly 1 MiB gives exit 0, no `omacal` or no `head` gives 127) still pass; a stub `omacal` printing `ulimit -d` and `ulimit -Hd` sees 524288 for both; the command is exactly `timeout -k 5 30 bash -c` with `set -e -o pipefail`, `ulimit -d 524288` before the pipeline; a 1 s variant ends with 124 when OmaCal leaves a child holding the pipe, and one with a 1 s grace kills an OmaCal that ignores SIGTERM; no `timeout` on the stub PATH gives 127; fail closed: the command started from a `bash` that first lowered its data limit to 64 MiB (`ulimit -d 65536`, soft and hard, then `exec` of the command through the absolute `bash` path the helper already resolves, since the stub PATH has no `bash`) exits non-zero and the stub `omacal` (which would print a marker) never runs, so a `set -e` placed after `ulimit` fails this test. Verify: `mise exec -- tests/run.sh --unit` passes

## 2. Reporting a stopped read

- [x] 2.1 `Logic.js` `readAgenda`: after the size check, exit 124 gives `{events: previous, error: "omacal timed out"}`; JSDoc updated. Unit tests: 124 with empty output keeps the previous events with that error; 124 with more than 1 MiB is still "agenda too large"; 137 and 134 stay "omacal exited with N"; 0 with valid JSON is unchanged. Verify: `mise exec -- tests/run.sh --unit` passes

## 3. Documentation

- [x] 3.1 `docs/development.md`, Security table: the "size of the output" row (or a new row next to it) says the agenda child runs under 512 MiB of private writable memory (`ulimit -d`) and a 30 s deadline with a kill 5 s later (`timeout`), that a timeout reads as "omacal timed out" (a kill as "omacal exited with 9", as Quickshell reports a SIGKILL), and the known limits (the `ignore_rlimit_data` boot option, a child that leaves the process group, a process in uninterruptible sleep, a hostile feed that keeps every read failing keeps the last good agenda). Verify: `grep -n 'ulimit -d' docs/development.md` and `grep -n 'omacal timed out' docs/development.md`, `grep -n 'exited with 9' docs/development.md` and `grep -n 'ignore_rlimit_data' docs/development.md` find the row (no test reads the Security table), and `tests/docs.test.mjs` still passes
- [x] 3.2 `CHANGELOG.md` `[Unreleased]`, Security: OmaCal's agenda read is bounded in memory and time, and a hung read no longer stops later refreshes. Verify: `sed -n '/## \[Unreleased\]/,/## \[0.3.2\]/p' CHANGELOG.md | grep -A3 '### Security' | grep -i 'omacal'` matches (no test reads `CHANGELOG.md`)

## 4. Checks

- [x] 4.1 `mise exec -- tests/run.sh --live --restart` passes after `omarchy restart shell`, and `omarchy-shell ominous status` shows an empty `lastError` with `lastFetch` moving on after a poll (the real agenda reads under the bounds; a non-empty `lastError` here means 512 MiB is too low for this OmaCal: stop and take it to the user)
- [x] 4.2 `mise exec -- tests/run.sh --unit` and `tools/lint.sh` pass on the whole diff

## 5. Review

- [x] 5.1 Code review and security review of this change's diff, in a context separate from the author's: two Cursor reviewers started together in herdr, `diff-review` (code review) and `security-review` (security brief), each in its own pane, against the proposal, the spec delta, the design and the Security section of `docs/development.md`, with their re-check rounds until no should-fix is left; a fresh full review only after a blocker or a fix that rewrites a large part. No other parallel review of the same diff. Fix the findings inside the change; decisions go to the user

- [x] 5.2 Review findings (Cursor `diff-review` and `security-review`, three rounds each, both verdicts "approve"): `timeout` moved outermost, so a descendant that keeps the pipe after OmaCal exits no longer holds the read past the deadline (asked to the user, who chose to close it rather than document it); `trap 'wait; exit 143' TERM` so the kill 5 s later reaches an OmaCal that ignores SIGTERM; wording of the memory limit (private mappings only), of the exit codes (deadline 124, kill as a signal, a refused allocation as OmaCal's own code) and of the changelog; known limits completed. Tests for both new cases. Checked with `tests/run.sh --unit` (374/374) and `tests/run.sh --live --restart` (37/37). Two live checks failed once each in runs in between, "a test card stays open across an agenda refresh" (2026-12-03 15:16, 36/37) and "a preview card stays open across an agenda refresh" (15:19, 35/36), and passed in the final run; the same checks failed before this change (tests/results.log: both on 97ab746 on 2026-11-21, the test-card one on 5572a03 on 2026-11-23): an earlier flake, not part of this change. After the check by a fresh reviewer (`final-check`): the kill reads as "omacal exited with 9", checked with a `quickshell -p` probe, in the spec, proposal, design, Security row and `readAgenda` JSDoc

## Workflow follow-up

- Archive the change, then commit on `hotfix/0.3.3` when the user asks.
- Release 0.3.3 with the `ominous-release` skill (manifest, `CHANGELOG.md` `[0.3.3]`), adapted to the hotfix branch.
- The user pushes `hotfix/0.3.3` to `main`; then #14910's Target commit moves to the new SHA.
- Later: merge the hotfix into `staging` and `releases/0.4.0`.
