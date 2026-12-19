# Proposal

## Why

Several rules of `Logic.js` are written in more than one place, and the copies have started to
drift. `defaults` checks `ominous.json` before the mode and themes saved by the card's switch and
the `theme` command, while everything else (the card, `status`) puts the saved value first: a
user who has both is told to remove the key from `ominous.json`, which changes nothing. Adding
the `quiet` notice touched five places; the 0-3600 range of the two timing keys is written five
times, once as a literal in the panel's QML. Changes B and C of 0.5.0 and the translations of
0.6.0 work on the same code, so the rules should each live in one place first, with a test that
keeps every list in step.

## What Changes

- **Fix:** `defaults` names the layer whose value is really used: panel, then saved (mode
  switch, `theme` command), then `ominous.json`, then the default. A mode or theme both saved and
  set in `ominous.json` is listed as kept by the switch or the `theme` command, with that undo.
- **One place per rule**, behaviour unchanged:
  - the longest timing (3600 s) as one constant, read by the config check, the card's payload
    check, the panel and the preview command;
  - the runtime pattern of a cleaned host, shared by the config check and the Join button (only
    the pattern: the config check keeps its cleaning and its 253-character cap);
  - the bound of a valid date, shared by every check of an untrusted time (each keeps how it
    reads the value), and the test for a plain object (an object, not an array), shared by the
    readers that make that test today;
  - the notice kinds as one table of kind and text, read by the card's line and the payload
    check, which accepts only the table's own kinds; the line's function returns nothing for a
    kind outside the table instead of "Removed from your calendar" (the card only ever passes it
    a checked notice, so what it shows does not change);
  - the closing countdown's end computed by the same function in the service and the card;
  - the longest closing countdown taken from the hold's bound it already equals;
  - "professional never names a strategy" in one helper for the config and `themes.json`.
- **Smaller functions:** the config check is split into one helper per kind of value; its
  output (the config, the ignored values in their order, the keys set) stays the same.
- **Invariant tests:** every declared key is read by the config check; the panel keys, the
  file-only keys, the Panel column of `docs/configuration.md` and the panel's rows agree; the
  payload keys built by the service are the keys the card checks; every notice kind has its own
  text; the config sources match the layer whose value is used; the schema's host pattern and
  the runtime differ only where they are meant to.
- **Tidying:** the panel model's unused `min`/`max` fields go; a comment that calls the panel
  keys' order "the panel's order" is corrected.
- No new key, command, file or panel row; no change to what any command prints except the fix.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `configuration`: "Moving to newer defaults" says the place it names for a kept key is the
  source whose value the card uses, and gains scenarios for a mode or theme both saved and set in
  `ominous.json`, and for one set only in the file.

## Impact

- `Logic.js`: `defaultsDiff`, `checkConfig` and its new helpers, `normalizePayload`,
  `panelModel`, `previewPayload`, `checkHostList`, `joinTarget`, `noticeText`,
  `normalizeNotice`, `normalizeStill`, `hasDateStart`, `calendarFollow`, `parseThemeOverrides`,
  the readers that test for a plain object, the `CONFIG_FIELDS` schema and description of the
  timing keys.
- `Alert.qml`: the closing countdown's end from `Logic.closingUntil`. `components/SettingsPanel.qml`:
  the number field's upper bound from `Logic`.
- Tests: `tests/config.test.mjs`, `tests/characters.test.mjs` (the `defaults` case that
  asserted the bug), `tests/payload.test.mjs`, `tests/style.test.mjs` (the `open()` check of
  the countdown), `tests/hosts.test.mjs`, `tests/docs.test.mjs` if the Panel column check lives
  there.
- Docs: none required (no key, command or term changes); `CHANGELOG.md` under Unreleased after
  the archive, for the fix. `docs/configuration.md` keeps writing the 0-3600 range, tied to the
  constant by a docs test.
- Security: three checks on untrusted input (hosts, dates, notice kinds) move into shared
  functions with the same bounds; the notice table is read by own keys only, so `__proto__` or
  `constructor` from an IPC caller stays refused. No new name in the security map.
- Users: only someone with a mode or theme both saved and set in `ominous.json` sees a
  difference, in `defaults`.
