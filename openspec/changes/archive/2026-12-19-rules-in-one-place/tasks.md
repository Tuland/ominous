# Tasks

## 1. Pin today's outputs

- [x] 1.1 Add characterization tests in `tests/config.test.mjs` for `checkConfig` before any
  edit: a fixed set of parsed files (empty, every key valid, every key refused, mixed, numeric
  strings, fractional seconds, `dim` `null`, unknown keys, a non-object), each with its current
  `config`, `ignored` (in order) and `setKeys` written as expected values. Verify: they pass on
  the unchanged code (`mise exec -- tests/run.sh --unit`).
- [x] 1.2 Add characterization tests in `tests/payload.test.mjs` for `normalizePayload` and
  `normalizeNotice` on the same kind of fixed inputs, including the measured differences from the
  config check (`leadSeconds` 90.4, `dim` `"0.5"`, unknown `mode`), a `still` given as an array
  that carries a valid `nowMs` and `frame`, and a `moved` notice whose `movedToMs` is a numeric
  string. Add to `tests/agenda.test.mjs` an event whose `startMs` is a numeric string (a valid
  start) and `alertRefusal([])`. Verify: they pass on the unchanged code.

## 2. One order of sources

- [x] 2.1 Make `defaultsDiff` take each key's source from `configSources` (panel, saved,
  `ominous.json`, default), turning the panel key list it receives into the object
  `configSources` expects inside `defaultsDiff` (the `defaultsCommand` context and `Service.qml`
  unchanged), and keep each source's undo text. Verify: the spec delta's new scenarios ("A mode both
  saved and in the file", "A theme both saved and in the file", "Only the file sets it") pass as
  tests in `tests/characters.test.mjs`, and the case at lines 395-396 now expects "the theme
  command".
- [x] 2.2 Add a test that, for every key and every combination of panel, saved and file values,
  the source `configSources` names is the one whose value `inUseConfig` returns; each layer holds
  a value distinct from the others and from the default, and a layer the key does not have is
  skipped. Verify: it passes, and fails when the order in `configSources` is swapped by hand
  (and in `defaultsDiff` too, if a branch of its own is left there).

## 3. The config check, smaller and sharing its rules

- [x] 3.1 Add the longest-timing constant (3600) and use it in the two timing fields' schema
  `maximum` and description, `checkConfig`, `normalizePayload`, `panelModel` and
  `previewPayload`. Verify: the group 1 tests pass; `make-config-docs --check` (in the unit run)
  finds the example and schema unchanged; a test in `tests/docs.test.mjs` checks that the range
  `docs/configuration.md` writes for the two timing keys matches the constant.
- [x] 3.2 Remove `panelModel`'s unused `min`/`max` fields and bind the panel's number field to
  the constant in `components/SettingsPanel.qml`. Verify: `mise exec -- tools/lint.sh` passes;
  a check in `tests/style.test.mjs` finds the field's upper bound bound to the `Logic` constant;
  after telling the user (it holds real alerts), `tools/shoot-panel.sh` shows the timing field
  unchanged, and `status` shows `holdSeconds` 0 afterwards.
- [x] 3.3 Add `isPlainObject` (an object, not an array) and use it only where the code already
  refuses arrays (the ten places design.md lists); the checks that accept an array today stay as
  they are. Add the "professional never names a strategy" helper and use it in `checkConfig` and
  `parseThemeOverrides`. Verify: the group 1 tests and the theme override tests pass; both
  helpers have a doc comment with types and an index entry (`tests/style.test.mjs`).
- [x] 3.4 Split `checkConfig` into one helper per kind of value (seconds, veil, boolean, mode,
  themes, host list, service names, calendars), keeping the report order and the veil's rule
  (`null` falls back without a report); `checkConfig` under about 30
  lines. Verify: the group 1 tests pass unchanged; each helper has a doc comment and an index
  entry (`tests/style.test.mjs`).

## 4. Hosts

- [x] 4.1 One runtime regular expression for a cleaned host, used by `checkHostList` and
  `joinTarget` (only the expression: `checkHostList` keeps its cleaning and 253-character cap); the
  schema's host pattern as its own constant, used by the three host fields. Verify: the host and
  Join tests pass (`tests/hosts.test.mjs`), and the generated schema is unchanged.
- [x] 4.2 Add a test running a fixed sample of hosts through the schema pattern and the runtime,
  allowing only the named differences (surrounding spaces, trailing dot, upper case, over 253
  characters). Verify: it passes, and fails if either pattern is edited alone.

## 5. Notices, dates and the payload

- [x] 5.1 Replace `NOTICE_KINDS` and the `noticeText` chain with one table from kind to text, in
  today's order, looked up by own keys only; `noticeText` returns "" for a kind the table lacks;
  `normalizeNotice` takes its countdown bound from `HOLD_MAX_SECONDS`. Verify: the notice tests
  pass, the payload test refuses `__proto__`, `constructor` and `toString` as kinds, and a test
  checks every kind has its own non-empty, distinct text.
- [x] 5.2 Add `isDateMs` (the bound only: a number in (0, 8.64e15]) and use it in
  `hasDateStart` and `calendarFollow` (after their `Number()`), `normalizeNotice` (after its
  number test) and `normalizeStill` (after its whole-number test). Verify: the group 1 tests,
  including the numeric-string cases, and the agenda tests pass; `isDateMs` has a doc comment
  with types and an index entry.
- [x] 5.3 Compute `closesAtMs` in `Alert.qml`'s `open()` with `Logic.closingUntil(p, drawMs)`,
  and update the still-card check in `tests/style.test.mjs` to require that call. Verify: unit
  run and lint pass; after telling the user (the live run restarts the shell and the test card
  takes the keyboard), `mise exec -- tests/run.sh --live --restart` passes (the closing countdown
  cases), and `status` shows `holdSeconds` 0 afterwards.
- [x] 5.4 Add the payload keys test: the keys of `eventPayload` and `look` together equal the
  keys `normalizePayload` returns less `notice` and `still`; `CARD_TIMING_KEYS` is a subset of
  `look`'s keys; every key `normalizePayload` returns is assigned in `open()`. Verify: it passes,
  and fails when a key is added to one builder only.

## 6. Lists kept in step

- [x] 6.1 Add a test that every `CONFIG_FIELDS` key, given a valid value other than its
  default, lands in `checkConfig`'s `config` and `setKeys` (`themes` through `themes.<mode>`),
  with a sample table whose keys must equal the declared keys. Verify: it passes, and fails for a
  declared key the check does not read.
- [x] 6.2 Add the panel key tests: `OVERRIDE_KEYS` is a subset of the declared keys; panel keys
  are `OVERRIDE_KEYS` plus `mode` and `themes`; the file-only keys are exactly the "—" rows of
  the Panel column in `docs/configuration.md`; `PANEL_ROWS` maps onto the panel keys through a
  written table (join hosts row to the three difference keys, `themes.playful` to `themes`,
  `next` and `pool` skipped). Correct the comment above `OVERRIDE_KEYS` that calls its order the
  panel's. Verify: the tests pass, and fail when a key is added to one list only.

## 7. Whole run

- [x] 7.1 After telling the user (the live part restarts the shell and the test card takes the
  keyboard), run every check: `mise exec -- tests/run.sh --restart` (unit, art, lint, live).
  Verify: one passing line in `tests/results.log`; `status` shows `holdSeconds` 0 afterwards.

## 8. Review

- [x] 8.1 Code and security review of this change's diff (`git diff` plus untracked files),
  read against the proposal, the spec delta, the design and the "Security" section of
  `docs/development.md`. The points to check: outputs unchanged except `defaults` (the group 1
  tests untouched after group 1); the source order written once and tied to the values by the
  test; the two check policies kept apart; the notice table reachable only by own keys; every
  host, date and plain-object check of untrusted input still as strict as before; the QML
  binding loads.
  - Two Cursor reviewers start together in herdr, `diff-review` and `security-review`, each in
    its own pane, with their re-check rounds. A blocker, or a fix that rewrites a large part,
    gets a fresh full round. No other code review of the same diff.
  - Fix what holds, and take decisions to the user.

  Verify: neither verdict leaves a should-fix or a blocker; `mise exec -- tests/run.sh --unit`
  passes after the fixes.

## Workflow follow-up

- Archive the change, then under `## [Unreleased]` in `CHANGELOG.md`, Fixed: `defaults` names the
  mode switch or the `theme` command, not `ominous.json`, for a mode or theme set in both.
- Commit when the user asks.
- Next in 0.5.0: the design-standards skill, then change B (`service-files-and-commands`).
