# Design

## Context

See proposal.md, "Why". The code was read on `00cd96e`. The calendar file is read by a fixed shell
script (`CALENDAR_FILE_SCRIPT`) that prints a stamp first, and `readCalendarFile` checks its form.
A command gives an outcome, a kind with its values: most come from a function of `logic/`, some are
written by `Service.qml`. `view/` puts them into words.

## Goals / Non-Goals

**Goals:**
- The unit tests pass whole in Italian and in English.
- Every field a reply reads is checked, whoever writes it.

**Non-Goals:**
- Translating anything, or changing the words of a reply.

## Decisions

### 1. The calendar file: `LC_ALL=C` on `stat`

The script compares a stamp, `stat -L -c '%.9Y %s %i'`. In a locale with a decimal comma `stat`
writes `1767052800,123456789`, and `readCalendarFile` accepts only a dot, so every read is refused.
The line becomes `LC_ALL=C stat -L -c '%.9Y %s %i'`, and nothing else in the script changes. The unit
tests under `it_IT.UTF-8` gave four failures, all here.

Alternative: accept a comma as well. Rejected: the format of a stamp the script makes itself should
not depend on the system.

### 2. What a reply may read of an outcome

The replies took their outcome as `*`, so `tsc` accepted any field. `CommandOutcomes`, beside
`OUTCOMES` in `logic/panel.mjs`, says what each command's outcome holds, taken from the return types
in `logic/` where there is one.

`tsc` does not read `Service.qml`, which writes some fields itself (`failed`, `file`, `playful`). For
those, a test says every reply and refuses "undefined", and looks for each such field in the function
that writes it.

Alternative: one type for each kind of outcome. Rejected: the functions in `logic/` return one shape
for all their kinds, so they would all have to change; the test covers a field read in the wrong kind.

## Risks / Trade-offs

- [No installed locale writes a decimal comma, as on a small CI image] → the new test on the script is
  skipped and says why; the test that holds the whole script still fails if `LC_ALL=C` goes away.
- [A new field written by `Service.qml` and not added to the test] → `tsc` fails first, because
  `CommandOutcomes` lacks it as soon as a reply reads it.
