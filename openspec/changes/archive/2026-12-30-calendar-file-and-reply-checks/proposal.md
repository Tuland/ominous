# Proposal

## Why

Two faults, both found on 2026-12-30, that the coming translations would make worse:

- Where the system writes numbers with a decimal comma, as in Italian, the calendar file is always
  refused as unreadable, so no meeting of it ever alerts.
- The replies of the commands read the fields of an outcome that no check knows. A misspelt field
  passes every test, and the user reads "undefined was not set from the panel". No reply is wrong
  today, but the translations rewrite many of those functions.

## What Changes

- **The calendar file is read in every language of the system.**
- **A misspelt or missing field in a reply fails the checks**, in the terminal's replies and in the
  panel's line after a save or a reset. Nothing changes for users.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `calendar-file`: the file is read whatever language and number format the system uses.

## Impact

- Shipped code: `logic/sources/calendar-file.mjs`, one line. `logic/panel.mjs`, `view/terminal.mjs`
  and `view/panel.mjs`: types in comments, and no reply changes.
- Tests: `tests/calendar-file.test.mjs`, `tests/view.test.mjs`.
- `CHANGELOG.md`: the calendar file's item, under "Added", says that it is read whatever language
  the system uses. No line under "Fixed": the calendar file is not released yet, and the replies stay the same.
- No key, command, dependency or project rule changes.
