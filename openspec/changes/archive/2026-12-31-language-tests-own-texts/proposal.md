# Proposal

## Why

`tests/i18n-folder.test.mjs` shows that each rule on the languages bites, on a copy of the real `i18n/`. So it
counts on what is in there today: two languages, both read whole, and certain words. Many languages are about
to be added, and those tests would fail for reasons that are not mistakes.

Measured on 2026-12-30, on copies of 755c781, in that file alone:

| What is added to `i18n/` | Tests that fail |
|---|---|
| Spanish, read whole by a person | 26: the tests make up a Spanish of their own |
| one new English label, with no translation yet | 27 |

Outside that file only tests that must look at the real texts fail: the languages named in the docs, a label
with no translation, an English word the glossary has retired.

## What Changes

- The tests get a small `i18n/` of their own, `tests/i18n-sample/`: about thirty labels and nine lines, in
  English and two languages. They copy that one, never the real one.
- The records of the sample (what was read, the status) are written by the tool when the tests start, so no
  file of the sample goes stale with the format of a record.
- `tests/i18n.test.mjs` keeps checking the real `i18n/`, as today. No rule, no command and no text changes.

This comes before `released-languages`, which changes the rules those tests are about.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None: only tests change (`skip_specs: true`).

## Impact

- `tests/i18n-folder.test.mjs`, the new `tests/i18n-sample/`, and the `tests/` row of the Layout in
  `docs/contributing/development.md`.
- Nothing shipped changes.
