# Proposal

## Why

The release commit of 0.3.3 (2f6fa63) fails CI: the test "an OmaCal that ignores SIGTERM is
killed after the grace period" waits 8 s and sees no SIGKILL on the `ubuntu-26.04` runner. That
image ships uutils coreutils, whose `timeout -k` kills only its direct child, not the process
group as GNU coreutils does (checked in an `ubuntu:26.04` container: uutils `timeout` 0.10.0
leaves the child that ignores SIGTERM running, `gnutimeout` in the same image kills it). Omarchy
runs on Arch, with GNU coreutils, where the test and the plugin behave as designed. The
marketplace verification (#14910) needs a commit with green CI.

## What Changes

- `tests/agenda.test.mjs`: the test of the kill after the grace period runs with a GNU
  `timeout`: the platform's `timeout` when its `--version` names GNU coreutils, else `gnutimeout`
  when that one does (Ubuntu's GNU build, present on the runner image), linked as `timeout` in
  the test's stub PATH; it is skipped with the reason only when neither is GNU. So CI keeps
  checking the TERM trap. `AGENDA_COMMAND` still names `timeout`; the other agenda command tests
  stay on the platform's `timeout`.
- `Logic.js` comment on `AGENDA_COMMAND` and `docs/development.md` (Security row on OmaCal's
  memory and time, including its test cell): the process-group signalling, and the SIGKILL that
  also ends `timeout`, are GNU `timeout`'s behaviour, the one Omarchy ships; uutils `timeout`
  kills only `bash`. A comment only: the code does not change.
- No change to the plugin's code or behavior. Released as 0.3.4 (the tag `v0.3.3` stays on
  2f6fa63): its tag marks the commit submitted to #14910 and the end of the 0.3 line, so when
  the hotfix branch is merged into the 0.4.0 work, `git log v0.3.4..` holds only 0.4.0 changes
  and the 0.4.0 release review does not read this fix as new. The changelog entry says there is
  no change for users.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None: tests and docs only (`skip_specs: true`).

## Impact

- `tests/agenda.test.mjs`, `docs/development.md`, a comment in `Logic.js`. CI green on `ubuntu-26.04`.
