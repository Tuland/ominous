# Design

## Context

`Logic.AGENDA_COMMAND` is `timeout -k 5 30 bash -c "set -e -o pipefail; ulimit -d …; trap 'wait;
exit 143' TERM; omacal agenda … | head -c …"`. The trap was added by `bound-agenda-child`
(0.3.3) after a measurement: GNU `timeout` sends its `-k` kill to the process group only while
the process it waits on (`bash`) is still alive, so without the trap `bash` dies on the first
`SIGTERM`, `timeout` exits 124, and an OmaCal that ignores `SIGTERM` keeps running.
`tests/agenda.test.mjs` holds that with a stand-in OmaCal (`trap '' TERM; sleep 8`) run under a
GNU `timeout` (`gnutimeout` on the CI runner), expecting `SIGKILL` after about 2 s.

`Logic.CALENDARS_COMMAND`, added later for the bar panel (`bar-widget`), copied the limits but
not the trap: `timeout -k 5 10 bash -c "set -e -o pipefail; ulimit -d …; omacal calendars --json
| head -c …"`. `Service.qml` runs it at start, on `calendars` and when the panel opens, refuses a
start only while one is running, and on a non-zero exit logs "omacal calendars exited with
<code>" and keeps `calendarList` as it was. Its only test matches the command text.

On this machine (Omarchy 4.6.0-1), `/usr/share/omarchy/bin/omarchy-launch-browser` builds
`launch_args`, turning only an argument equal to `--private` into the browser's private flag,
and passes `"${launch_args[@]}"` to `omarchy-cmd-browser-handoff` and to `systemd-run … uwsm-app
--`. The map, `Logic.safeUrl`'s doc comment and a hosts test name still describe the 4.5 form
`"${@/--private/$private_flag}"`. `BarWidget.qml` collects the `status` reply and a command's
reply with `StdioCollector { waitForEnd: true }`, then refuses a `status` text over 262144
characters and slices a reply to 4096; the map and two comments say "read only up to".

## Goals / Non-Goals

**Goals:**
- The calendar list read ends within 15 s even when OmaCal ignores `SIGTERM`, held by a test
  that runs the real command string.
- The map, the doc comment and the test name say what the code and the launcher do today.

**Non-Goals:**
- No change to `Logic.safeUrl`'s behavior: `--private` stays refused (older launchers).
- No bound on the collectors: Quickshell's `StdioCollector` has no size limit to set, and the
  replies come from Ominous's own service; only the wording changes.
- No size cap on the watch path of `ominous.json`, `state.json` and `themes.json` (parked by the
  user's choice for after 0.4.0).

## Decisions

- **The same trap text, written in `CALENDARS_COMMAND`.** The command string becomes
  `set -e -o pipefail; ulimit -d …; trap 'wait; exit 143' TERM; omacal calendars --json | head
  -c …`, the agenda's order. Alternative: a shared constant for the trap used by both commands;
  rejected as a refactor of the agenda command that the release does not need. The pattern test
  is updated to require the trap, so dropping it again fails.
- **A GNU `timeout` test for the calendar list beside the agenda's.** It lives in the agenda
  `describe` that already has the `run` helper and the `gnuTimeout` lookup, and runs
  `[...L.CALENDARS_COMMAND]` with a 1 s deadline and a 1 s grace and the same stand-in OmaCal:
  it expects `SIGKILL` and a run of about 2 s (1900 to 5000 ms), and is skipped only locally
  without a GNU `timeout`, failing on CI, as the agenda test is. A second run with a stand-in
  that obeys `SIGTERM`, under the same lookup and skip rule, ends at the deadline (124), and a source check holds that `calendarsProc`
  logs a failed read and keeps the list. The pattern test requires the exact trap text, so an
  ignore trap (`trap '' TERM`, inherited by OmaCal) does not pass.
- **Map and comment wording.** Calendar list row: "stopped at 10 s and killed 5 s later (a `TERM`
  trap keeps `bash` waiting, so the kill also reaches an OmaCal that ignores `SIGTERM`)", with the
  new test under "Held by". Launcher paragraph: the 4.6 form (`launch_args`, only an exact
  `--private` argument replaced) and the 4.5 form it replaced; the `--private` bullet says the
  refusal stays for launchers before 4.6. Panel commands row: "the `status` reply is collected
  whole and refused over 256 KiB", "a reply ... cut to its first 4 KiB". The two `BarWidget.qml`
  comments are reworded the same way.
- **No CHANGELOG entry.** The calendar list is part of the bar panel, new in 0.4.0's
  Unreleased section: no released version had the gap.

## Risks / Trade-offs

- [The new test is skipped locally without a GNU `timeout`] → Omarchy ships GNU coreutils, and
  CI fails rather than skips (`gnutimeout` on the runner).
- [The trap makes `bash` wait for the pipeline after `SIGTERM`] → Same as the agenda read since
  0.3.3; the kill 5 s later ends the group.
- [The launcher may change again] → `Logic.safeUrl` refuses `--private` whatever the launcher
  does; the next full audit reads the launcher on that machine.
