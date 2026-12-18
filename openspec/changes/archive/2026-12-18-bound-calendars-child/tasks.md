# Tasks

## 1. Calendar list: killed even when OmaCal ignores SIGTERM

- [x] 1.1 In `Logic.js`, add `trap 'wait; exit 143' TERM; ` to `CALENDARS_COMMAND` after the
  `ulimit -d` part, as in `AGENDA_COMMAND`, and say in its doc comment that the kill also reaches
  an OmaCal that ignores `SIGTERM`. In `tests/agenda.test.mjs`, the calendars pattern test
  requires the exact text `trap 'wait; exit 143' TERM; ` between the `ulimit -d` part and
  `omacal calendars` (an ignore trap `trap '' TERM` must not match). Verify: `mise exec --
  tests/run.sh --unit` passes, including `tsc`.
- [x] 1.2 In `tests/agenda.test.mjs`, beside "an OmaCal that ignores SIGTERM is killed after the
  grace period", the same test for `[...L.CALENDARS_COMMAND]` (1 s deadline, 1 s grace, the
  stand-in `trap '' TERM; sleep 8`, the same skip rule): `SIGKILL`, between 1900 and 5000 ms;
  and, under the same GNU `timeout` lookup and skip rule, a stand-in that does not ignore
  `SIGTERM` (`sleep 8`) ends at the 1 s deadline (code 124, under 1900 ms). A source check in the same file, as the agenda tests that read `Service.qml`:
  `calendarsProc`'s `onExited` logs "omacal calendars exited with" and returns before
  `calendarList = Logic.parseCalendars(`. Verify: they pass; the kill test fails when the trap is
  removed from `CALENDARS_COMMAND`, and the pattern test fails with `trap '' TERM` in its place
  (try each once, then restore).
- [x] 1.3 In `docs/development.md` ("Security"), the "OmaCal calendar list" row says the trap
  keeps `bash` waiting so the kill also reaches an OmaCal that ignores `SIGTERM`, and its "Held
  by" names the new tests in the agenda row's words (run with a GNU `timeout`, `gnutimeout` on
  the CI runner; skipped locally without one, failing on CI). Verify: `mise exec -- node --test tests/docs.test.mjs` passes and
  `grep -n "OmaCal calendar list" docs/development.md` shows the new text.

## 2. Map lines that fell behind

- [x] 2.1 Launcher: in `docs/development.md` ("Security"), the paragraph on
  `omarchy-launch-browser` describes the 4.6 form (`launch_args`, only an argument equal to
  `--private` replaced) and the 4.5 form it replaced, and the `--private` bullet says the
  refusal stays for launchers before 4.6; `Logic.safeUrl`'s doc comment and the name of the
  `--private` test in `tests/hosts.test.mjs` say the same. No change to `safeUrl`'s code.
  Verify: in `git diff Logic.js`, the only changed lines that are not comments are the
  `CALENDARS_COMMAND` string of 1.1; `grep -n 'launch_args' docs/development.md` finds the 4.6
  form; `grep -n -- '--private/\$private_flag' docs/development.md Logic.js` finds it only where
  the text names the older launchers; `mise exec -- node --test tests/hosts.test.mjs
  tests/style.test.mjs` passes, and `grep -n "every argument" tests/hosts.test.mjs` finds
  nothing.
- [x] 2.2 Replies: the "Panel commands" row says the `status` reply is collected whole and
  refused over 256 KiB, and a command's reply is cut to its first 4 KiB; the two comments above
  `statusProc` and `commandProc` in `BarWidget.qml` say the same. Verify: `mise exec --
  tools/lint.sh` clean; `grep -n "parsed only up to\|only its first 4 KiB are read"
  docs/development.md` and `grep -n "at most 256 KiB is read\|at most 4 KiB is read"
  BarWidget.qml` find nothing.

## 3. Live check

- [x] 3.1 Tell the user that the live checks restart the shell and open a test card, then
  `mise exec -- tests/run.sh --live --restart` (it restarts the shell itself). Verify: the live
  checks pass, including "calendars reads OmaCal's list again" (the real command still runs
  and answers), and `journalctl --user -o cat --since "<time of the run>" | grep "omacal
  calendars exited"` finds nothing.

## 4. Review

- [x] 4.1 Code and security review of this change's diff (`git diff` plus untracked files),
  read against the proposal, the specs, the design and the "Security" section of
  `docs/development.md`. The points to check: the calendars command keeps a fixed argument list
  with nothing from data; the trap matches the agenda's; the pattern test, the two GNU `timeout`
  tests and the `Service.qml` source check hold what the spec scenario says; every
  rewritten map line matches the code and the launcher on this machine.
  - Two Cursor reviewers start together in herdr, `diff-review` and `security-review`, each in
    its own pane, with their re-check rounds. A blocker, or a fix that rewrites a large part,
    gets a fresh full round. No other code review of the same diff.
  - Fix what holds, and take decisions to the user.

  Verify: neither verdict leaves a should-fix or a blocker; `mise exec -- tests/run.sh --unit`
  passes after the fixes.

## Workflow follow-up

- Archive the change. No CHANGELOG entry: the calendar list is part of the bar panel, new in
  0.4.0.
- Commit when the user asks; then the release-audit agent re-checks finding 1 and nits 2 and 4
  in its pane, and the release goes on (fast-forward `main`, step 3 of `ominous-release`).
