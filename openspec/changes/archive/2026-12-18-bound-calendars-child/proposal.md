# Proposal

## Why

The full security audit of release 0.4.0 found that the calendar-list read
(`Logic.CALENDARS_COMMAND`, run for the panel's Calendars menu) lacks the `TERM` trap the agenda
read has. With GNU `timeout`, the kill 5 s after the deadline reaches the process group only
while `bash` is still alive; without the trap, `bash` dies on the first `SIGTERM` and an OmaCal
that ignores it keeps running. The security map says the calendar list is "killed 5 s later",
which does not hold. A finding left open stops the release, so it is fixed before 0.4.0. The
same audit found two map lines that no longer describe the code they cite; they are corrected
in the same change, since the map is edited here anyway.

## What Changes

- `Logic.CALENDARS_COMMAND` gets the agenda's `trap 'wait; exit 143' TERM`, so an OmaCal that
  ignores `SIGTERM` while listing calendars is killed 5 s after the 10 s deadline. Tests pin
  the trap text, run the command with a GNU `timeout` and stand-ins that do and do not ignore
  `SIGTERM` (the first as the agenda kill test does), and check that a failed read is logged and
  keeps the list.
- Security map (`docs/development.md`, "Security"), `Logic.safeUrl`'s doc comment and the hosts
  test's name: Omarchy 4.6's `omarchy-launch-browser` replaces only an argument that is exactly
  `--private`; older launchers replaced the first `--private` inside every argument. The
  refusal of `--private` anywhere in a link stays, for those older launchers.
- Security map, panel commands row: the `status` reply and a command's reply are collected
  whole, then a `status` reply over 256 KiB is refused and a command reply is cut to its first
  4 KiB; the map said they were read only up to those sizes. The two comments in
  `BarWidget.qml` say the same.
- Left out on purpose (the user's choice): a size cap on `ominous.json`, `state.json` and
  `themes.json` when they are read after a change. It is parked for after 0.4.0.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `untrusted-input`: "Calendar names from OmaCal" states the time limit (stopped at 10 s,
  killed 5 s later, also when OmaCal ignores the stop signal) and the agenda's memory limit;
  "A link has a host" gives the current reason for refusing `--private`.

## Impact

- `Logic.js` (`CALENDARS_COMMAND`, `safeUrl` doc comment), `BarWidget.qml` (two comments).
- `tests/agenda.test.mjs` (the calendars command's pattern, two GNU `timeout` tests, a `Service.qml` source check),
  `tests/hosts.test.mjs` (a test name).
- `docs/development.md` ("Security": the calendar list row, the panel commands row, the
  launcher paragraphs). A project-rule file (the security map), edited here because the code
  and the launcher changed.
- No new config key, command or file. No user-visible change on a working OmaCal.
