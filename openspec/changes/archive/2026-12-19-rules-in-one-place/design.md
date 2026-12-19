# Design

## Context

See proposal.md, "Why". `Logic.js` is 151 top-level pure functions (median 7 lines, 90th
percentile 24) in 17 indexed sections; two are far longer: `panelModel` (157 lines, change B)
and `checkConfig` (84 lines, this change). Lists already drive several decisions as records plus
pure functions: `CONFIG_FIELDS` (defaults, printed config, example file and JSON Schema through
`tools/make-config-docs.mjs`), `ALERT_RULES` (why an event gets no card), the character
strategies. The tests load `Logic.js` whole in a `vm` (`tests/helpers.mjs`), `tsc` checks its
JSDoc strictly (`tools/lint.sh`), and `tests/style.test.mjs` sees only top-level
`function name(` declarations, each with a doc comment and an entry in the index.

Measured before writing this design (2026-12-19):
- the effective precedence is panel, then saved (state.json mode, themes.json), then
  `ominous.json`, then the default (`resolveMode`, `resolveThemes`, `withOverrides`);
  `configSources` follows it and `defaultsDiff` does not: with `setKeys` `["mode"]` and a saved
  mode, `kept` says `remove "mode" from ominous.json` while `sources.mode` is `saved`;
  `tests/characters.test.mjs:395-396` asserts that output for `themes.playful`;
- the config check and the payload check differ on purpose: `leadSeconds` 90.4 gives 90 in the
  config and 90.4 in the payload; `dim` `"0.5"` gives 0.5 in the config and `null` in the payload;
  an unknown `mode` is reported by the config and silently made `professional` by the payload;
- the JSON Schema's host pattern accepts `Zoom.US` and `zoom.us.`; the runtime trims,
  lower-cases and drops a trailing dot first, then applies a stricter pattern and a 253-character
  cap; the runtime pattern is written twice (`checkHostList`, `joinTarget`), identically;
- `Alert.qml`'s closing countdown end equals `Logic.closingUntil(p, drawMs)`, still cards
  included (20000 ms in the measured case);
- the panel model's `min`/`max` fields are read by no QML and no test;
- `OVERRIDE_KEYS`'s order reaches the `set` usage line, the `config` comment, `overrides.json`
  and the keys `save` adds; no test depends on it (all unit tests pass with the keys reordered).

## Goals / Non-Goals

**Goals:**
- Each rule named in the proposal is written once; the other places call it.
- Each list that must agree with another (keys, kinds, payload fields, docs) is tied to it by a
  test that fails when one is edited without the other.
- No function of this change's scope over about 30 lines.
- Output unchanged, except `defaults` in the case the spec delta describes.

**Non-Goals:**
- Splitting `Logic.js` into several files: its own explore, first item of the 0.6.0 plan.
- The rotation pool's rule (`nextCommand`, `excludeCommand`, the service's character list):
  change B, with the rest of the pool, so one rule lands in one change.
- Rewriting `panelModel` (one builder per row), the service's commands and anything in
  `Service.qml`: change B. This change only edits `panelModel` where a shared rule reaches it (the
  timing constant, the unused fields).
- `phase()` in milliseconds, a helper for the other mode, constants for the veil's 0-1 or the
  timing's 0, a constant for the calendar names' 80 characters (six places with different
  meanings).

## Decisions

### Records and pure functions, no classes and no schema-driven engine

Shared rules become named constants and top-level helper functions; lists stay plain records.
Classes would add an element `tsc`, the style test and the index do not see, and `CONFIG_FIELDS`
is read as data by the docs generator. A checker chosen from each field's JSON Schema was also
considered and refused: the schema is an editor hint and the runtime is the authority (hosts are
cleaned before the stricter runtime check; seconds accept numeric strings and are rounded;
calendars and themes have checks the schema cannot express), so one engine for both would either
refuse what the runtime repairs or accept what it refuses. `checkConfig` stays written by hand,
split into one helper per kind of value (seconds, the veil, a boolean, the mode, the themes, a
host list, the service names, the calendars), each returning the value to keep or a refusal (the
veil's helper keeps today's rule: a number or numeric string in 0-1, `null` in the file falling
back to the default without a report); `checkConfig`
keeps the reporting (`ignored`, `setKeys`) and the order of the reports.

### Shared predicates, two policies

The config check and the payload check share the timing range's constant (the payload check
also shares the date bound with the agenda's date checks, see "Small helpers"), and keep their
policies: the config reports a refused value and uses the
epoch's default; the payload falls back silently to its own defaults and keeps fractional
seconds. The rules only the panel has (at most 64 entries a list, `dim` `null` as a value) stay
in `checkOverride`.

### One order of sources

`defaultsDiff` takes "where a key's value comes from" from `configSources`, so the order is
written once. It turns the list of panel keys it already receives into the object
`configSources` expects; `defaultsCommand`'s context and `Service.qml` stay as they are.
`resolveMode`, `resolveThemes` and `withOverrides` still apply that order to values; a test ties
them: for each key and each combination of sources, the source `configSources` names is the one
whose value `inUseConfig` returns. Each layer gets a value of its own in the test, distinct from
the others and from the default, so a swapped order cannot pass by two layers agreeing; a layer a
key does not have (no panel for `mode` and `themes`, nothing saved for the panel keys) is
skipped.

### The timing range

One constant, the longest timing in seconds (3600), used by the two timing fields' schema
`maximum` and description, the config and payload checks, the panel model, `previewPayload`'s
held phase and the panel's number field (`to: Logic.<constant>`: the panel already binds to
`Logic` values). The generated example and schema stay byte-identical (`make-config-docs
--check` runs in the unit tests); a docs test ties the range written in `docs/configuration.md`
to the constant, and a style test checks that the panel's field binds to it. The veil's 0-1 and
the timing's 0 are natural bounds and stay literals.

### Hosts

One runtime pattern for a cleaned host, used by `checkHostList` and `joinTarget`; only the
regular expression is shared (`joinTarget` gets an already cleaned host from `linkHost`, and
`checkHostList` keeps its cleaning and its 253-character cap). The schema's
pattern becomes its own constant, used three times, and stays wider on purpose. A test runs a
fixed sample through both and names the only differences allowed: surrounding spaces and a
trailing dot (the runtime repairs them), upper case (the runtime lower-cases it) and a length
over 253 characters (the runtime refuses it).

### Notices

One table from kind to the text builder of its card line, in today's order. `NOTICE_KINDS`
becomes its keys. Every lookup goes through own keys only (`hasOwnProperty`), so a payload kind
such as `__proto__`, `constructor` or `toString` stays refused; the payload test gains those
kinds. `noticeText` returns "" for a kind the table lacks instead of falling back to "Removed
from your calendar" (only normalized notices reach it, so nothing a user sees changes). The
per-kind checks (a non-empty field list for `changed`, a date for `moved`) stay in
`normalizeNotice`: two different checks for two kinds do not make a table column. The closing
countdown's upper bound is `HOLD_MAX_SECONDS`, as the comment beside it already says.

### Payload keys

No shared key list: each builder (`eventPayload`, `look`, `normalizePayload`) gives each key its
own transform, and a list could not drive them without the engine refused above. A test ties
them: the keys of `eventPayload` and `look` together are the keys `normalizePayload` returns,
less `notice` and `still`; `CARD_TIMING_KEYS` is a subset of `look`'s keys; every key
`normalizePayload` returns is assigned in `Alert.qml`'s `open()`. `Alert.qml` computes its
countdown end with `Logic.closingUntil`, and the style test that guards the still card's time
checks that call.

### Panel keys and file-only keys

`OVERRIDE_KEYS` stays the written list: its order is visible (see Context) and a property on
`CONFIG_FIELDS` from which to derive it was considered and dropped: it would reorder that output
and add nothing the tests below do not give. Tests: `OVERRIDE_KEYS` is a subset of the declared
keys; the panel keys are `OVERRIDE_KEYS` plus `mode` and `themes`; the file-only keys are the
other declared keys and are exactly the rows with "—" in the Panel column of
`docs/configuration.md`; the panel's rows map onto the panel keys through a written table (the
join hosts row stands for the three difference keys, `themes.playful` for `themes`, `next` and
`pool` are not keys). The comment calling the list's order "the panel's order" is corrected.

### Small helpers

A valid date: `isDateMs(n)` holds only the bound (a number in (0, 8.64e15]); each of its four
callers keeps how it reads the value, since they differ on purpose: `hasDateStart` and
`calendarFollow` convert with `Number()` (an agenda start given as a numeric string counts),
`normalizeNotice` takes only a number, `normalizeStill` only a whole number. A plain object:
`isPlainObject` (an object and not an array) replaces only the tests that already refuse arrays
(checkConfig, the themes in it, `parseConfig`'s unknown keys, the panel's override file,
`themes.json`, the save's `themes`, the palette, the emoji, a theme file, the service state; ten
places). The tests that accept an
array today (`alertRefusal`, `calendarFollow`'s event filter, `normalizeNotice`, `normalizeStill`,
`normalizePayload`, the panel model's status) keep their own test: making them stricter is a
behaviour change this change does not make. And one helper for
"professional never names a strategy" (the config and `themes.json` readers; the `theme` command
keeps its own refusal text). Each new function gets its doc comment and its entry in the index.

### What qualifies for this change

Small local tidyings in the code this change touches (dead fields, a wrong comment, a named
constant for a repeated limit) go in as their own tasks. A new structure (a table, a helper, a
test fixture) goes in only with a named reason: a bug, a rule already copied three times or more,
a planned change it makes easier (the 0.6.0 translations read the notice table), or a check of
untrusted input written in several places. Ideas with none of these were left out (Non-Goals).

## Risks / Trade-offs

- [Rewriting `checkConfig` changes an output by accident: the order of `ignored`, a rounding, a
  `setKeys` entry] → characterization tests first: for a fixed set of files (valid, refused,
  mixed, every key), the current `config`, `ignored` and `setKeys` are recorded as expected
  values before the split, and must hold after.
- [A table keyed by kind is reached through the prototype] → own-key lookups only, with tests on
  `__proto__`, `constructor` and `toString`.
- [A QML binding to a `Logic` constant fails at load and the panel shows no field] → `qmllint` in
  `tools/lint.sh`, and a live check of the panel (`tools/shoot-panel.sh`) after the edit.
- [The generated docs drift] → `make-config-docs --check` is already a unit test; the timing
  fields' description is built from the constant and must stay byte-identical.
- [The new tests pin too much and make later changes heavy] → each test checks agreement between
  lists, never a list's exact content, except the characterization tests, which are expected to
  change with intended behaviour.

## Migration Plan

None: no file format, key or command changes. Rollback is a revert of the commit.
