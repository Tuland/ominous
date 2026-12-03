# Proposal

## Why

The marketplace maintainer's review of 5572a03 (#14910, one Low finding, no approval yet) points
out that the 1 MiB cap on the agenda read only limits what reaches the shell: OmaCal builds the
whole agenda first, from calendars whose publishers are untrusted, with no bound on its memory and
no deadline. A hostile feed (very large titles, dense recurrences) can exhaust the child's memory,
and a run that never ends also stops every later refresh, because the service starts a new read
only when the previous one has exited. This ships as 0.3.3, before the 0.4.0 work.

## What Changes

- The agenda command runs OmaCal under a writable-memory limit (512 MiB of private writable
  memory, `RLIMIT_DATA`) and a deadline (30 s, then a kill 5 s later), inside the same fixed
  `bash -c` command; a limit that cannot be set stops the read instead of running OmaCal
  without it.
- The values are fixed constants with an explanatory comment, so a reader of the command sees
  why it is there; no new `ominous.json` key.
- A read stopped by the deadline is reported as "omacal timed out" in the log and in `status`
  (`lastError`); one that needed the kill 5 s later keeps the generic message, "omacal exited with 9"
  (Quickshell reports a process killed by a signal with the signal's number); an OmaCal killed by the
  kernel's OOM killer reads as "omacal exited with 137" (`bash` reports its child's death). As for every failed read, the events read before stay
  in use.
- The 1 MiB cap on what reaches the shell is unchanged.
- `docs/development.md` (Security) and `CHANGELOG.md` describe the bound.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `untrusted-input`: a new requirement bounds OmaCal's time and memory during each agenda read,
  next to "A bounded agenda read" (which bounds only the bytes that reach the shell, unchanged).

## Impact

- `Logic.js` (the agenda command and `readAgenda`), `Service.qml` (a comment only),
  `tests/agenda.test.mjs`, `docs/development.md`, `CHANGELOG.md`, `openspec/specs/untrusted-input`.
- New runtime use of `timeout` (GNU coreutils, present on Omarchy) and the bash `ulimit`
  builtin; no new dependency to install.
- Released as 0.3.3 from the branch `hotfix/0.3.3` (from `main` 5572a03), without the 0.4.0 work.
