# Tasks

## 1. Log lines from `logic/log.mjs`, written as events

- [x] 1.1 `checkConfig`, `parseConfig` (which passes it on, as it passes `ignored`) and
  `parseOverrides` return `ignoredKeys` (design, decision 6); `saveRefusal` reads it instead of
  splitting `ignored` (`keysSet` keeps its match on the whole `<key>: <value>` entry: it must
  tell a value refused whole from one bad list entry, and splits nothing); every caller passes it, the
  made-up parsed object of `cmdSave` in `Service.qml` included (`ignoredKeys: []`, until G4
  replaces it in 8.1). Tests: `{"themes": {"a:b": "x"}}` gives a save reply naming
  `themes."a:b"` whole; `ignored` in `status` unchanged. Verify: unit run passes.
- [x] 1.2 Create `logic/log.mjs` (opening comment; exported from `logic/index.mjs`) with a
  builder for each line `Service.qml` and `Alert.qml` write today, each returning
  `{ line, warn }` (design, decisions 2 and 3): alert and summon failed, no-alert refusal,
  shell cannot summon, unknown keys, ignored values of `ominous.json` and `overrides.json` (by
  `ignoredKeys` only), config error, theme error, the start-up steps, the saves, the mode save
  of the card, and the closing line (moved from `closingLogLine` in `logic/card.mjs`, which
  keeps no copy; its tests in `tests/agenda.test.mjs` move with it). Other texts stay as today,
  the paths of the service's own folders included. Unit tests in a new `tests/log.test.mjs`:
  each builder's line and level, an outside key or id quoted on one line, and no title, place,
  calendar name or refused value in any line (`{"calendars": "Family"}` and an overrides list
  of 65 names give a line without a name). Verify: unit run passes.
- [x] 1.3 In `Service.qml`, replace `log(msg)` with `event(e)` (design, decisions 1 and 3; the
  builder gives the level, so no separate `log` and `warn` writers are needed): skip a line equal to `lastEvent`, set `lastEvent` and `lastEventAt`,
  write `"ominous: " + line` with `console.log` or `console.warn`. Every log call passes a
  `Logic.` builder's result; no string is put together in QML. In `Alert.qml`, the mode-save
  line comes from its builder, at warning level. Verify: unit run passes, and
  `grep -n 'root.log(\|root.warn(\|root.event(\|console\.' Service.qml Alert.qml` shows only
  builder calls and the two writers.
- [x] 1.4 In `tests/style.test.mjs`, widen the log checks to `root.warn(`, `root.event(` and
  `console.warn(`, and add one: in `Service.qml` and `Alert.qml`, the argument of every log call
  is a `Logic.` call or a local holding one. Prove it with a deliberate break (a string literal
  in a `root.warn` call fails it; restored, it passes). Verify: unit run passes.
- [x] 1.5 Pointers to the moved builder and the new module: the "Layout" row of `logic/` in
  `docs/contributing/development.md` lists `log`; the log rule's example in its "Design"
  section names the builder in `logic/log.mjs`, and the sentence about the two known breaks
  (`Service.qml:167`, `:178`) goes; `docs/contributing/security.md`: the journal row names
  `logic/log.mjs`, the levels, the closing builder's new home and its test, and the shell's own
  log file under `/run/user/<uid>/quickshell/by-id/` holding the same lines (`lastEvent` joins
  the map in 4.1, when `status` gets it). Tell the user before writing: both are project-rule
  files. Verify: every pointer of `docs/` and `tests/` to the closing line names the builder
  that holds it after decision 7 (`grep -rn "closingLogLine\|followLogLine" docs/ tests/
  logic/`); `tests/docs.test.mjs` passes.

## 2. The new lines

- [x] 2.1 `followLogLine` in `logic/log.mjs` (design, decision 7), with `CLOSING_KINDS` in
  `logic/card.mjs` read by `NOTICES` and by the builder, and an invariant test proven by a
  break. `follow()` in `Service.qml` logs every outcome but keep. Tests: forget, close, update,
  refused update, closing kinds, no title in any line. Verify: unit run passes.
- [x] 2.2 `errorChangeLine(source, previous, error)` (design, decision 4); the agenda's
  `onExited` logs through it (previous = `lastError` before the read), and so does the calendar
  read. Tests: same error twice gives one line, a new error a line, recovery a plain line,
  nothing to nothing no line. Verify: unit run passes.
- [x] 2.3 `parseCalendars` returns `{ list, error }` (design, decision 5): `list` is `[]` with
  an error, as today, and null for a failed command (it takes the exit code, as `readAgenda`
  does, so QML puts no reason together); `calendarsProc` uses `list` and logs `error` through 2.2. Update its
  tests in `tests/agenda.test.mjs` and `tests/panel.test.mjs`, and the source test of
  `calendarsProc` (`tests/agenda.test.mjs`, "a failed read logged and the list kept"). Verify:
  unit run passes; what the panel shows for each case is unchanged.
- [x] 2.4 State files, hold, demo (design, decision 8): the four `FileView`s log applied and
  own write skipped; `cmdHold`, the hold's end in `tick`, `cmdDemo` and `endDemo` log their
  line. Verify: unit run passes; the builders' tests cover each line.
- [x] 2.5 `Alert.qml`: `guardLogged`, reset wherever the guard starts (open, move, the key
  item's focus back), not when an ignored key extends it; the first ignored input logs the
  guard line. Verify: unit run passes (the builder's test); a style test that every place
  that sets `openedAtMs` or `guardKeyMs` (`open`, `onVisibleChanged` for a move, the key
  item's focus handler) also resets `guardLogged`, except the extension by an ignored key in
  `Keys.onPressed`, proven by a break.
- [x] 2.6 `tests/live.sh`: in the block that opens the preview with `SECRET_TITLE_QQ`, also
  check that `status` has a non-empty `lastEvent` and that the journal since the block started
  (`journalctl --user -t omarchy-shell --since`) holds no `SECRET_TITLE_QQ`. Refused values are
  not exercised live (it would mean editing the user's files): the unit tests of 1.2 and the
  style test of 1.4 hold them. Verify: `bash -n tests/live.sh`; `tests/live.sh --dry-run` lists
  the block; it runs in 12.2.
- [x] 2.7 `docs/usage.md`: where the logs are described, say that the service writes one line
  per change (examples: a card forgotten, a hold, the agenda error once and its recovery),
  failures as warnings, how to read them (`journalctl --user -t omarchy-shell --grep
  "ominous:"`), and that `status` shows the last one as `lastEvent`. Verify:
  `tests/docs.test.mjs` passes.

## 3. Changelog

- [x] 3.1 `CHANGELOG.md` under Unreleased: refused values no longer reach the log, the agenda
  error once instead of every minute, new lines for the card, state files, hold and demo,
  `lastEvent` in `status`, and the `save` reply fix. Verify: the entry is under Unreleased.

## 4. The `status` shape (E1)

- [x] 4.1 `STATUS_KEYS` in `logic/panel.mjs` (design, decision 9); `demoStatus` returns those
  plus `demo`, with `lastEvent` "" and `lastEventAt` null; `statusObject` in `Service.qml` adds
  both keys; the journal row (or the `status` row) of `docs/contributing/security.md` adds
  `lastEvent`, built from the log lines (project-rule file: tell the user first). A unit
  test checks `demoStatus`, and a style test compares the keys of the object literal in
  `statusObject` with `STATUS_KEYS`; each proven by a break. Verify: unit run passes.

## 5. Closed sets of strings (A)

- [x] 5.1 A1: literal-union typedefs for the closed sets listed in design, decision 11, each
  derived from its list (decision 11) or tied to it by a test. Verify: `mise exec -- tools/lint.sh` (tsc)
  clean, unit run passes.
- [x] 5.2 A2: `formatDefaults`, `formatNext` and `defaultsCommand` as guard clauses; a test that
  every reason has its text. Before the edit, record their outputs on the fixtures of
  `tests/characters.test.mjs` with `logicAt("HEAD")`, and compare after. Verify: same outputs,
  unit run passes.
- [x] 5.3 A3: a test tying `STRATEGIES` to `STRATEGY_NAMES`, proven by a break; the fall back to
  `shuffle` goes (an unknown strategy is a caller error, and the callers pass checked names).
  Verify: unit run passes.
- [x] 5.4 A5: `MENU_PREFIXES` (or two constants) with `menuValue` and `parseMenuValue` in
  `logic/panel.mjs`, read by the menus and their handlers; a round-trip test. Verify: unit run
  passes.
- [x] 5.5 A6: `PREVIEW_PHASES` tied to `PHASES` by a test; `previewPayload` reads it and keeps
  its own meeting. Verify: unit run passes; `previewPayload` outputs equal to
  `logicAt("HEAD")` for every phase.

## 6. One rule in one place (B)

- [x] 6.1 B1, B2: `CALENDAR_TEXT_MAX`, `MEETING_TEXT_MAX` with `meetingPart()`, and the veil
  bound constants, read by every place that writes them today. Verify: `grep -n "80\b\|200\b"`
  in `logic/` shows only other meanings; unit run passes.
- [x] 6.2 B3: `parseCappedJson` used by `savedMode`, `parseThemeOverrides`,
  `parseServiceState`. Verify: unit run passes.
- [x] 6.3 B4, B5: `SETTING_KEYS` with `settingValue` for the `themes.<mode>` special case in
  `keysSet`, `configSources`, `defaultsDiff`, `saveDocument`; `THEME_NAME_PATTERN`, the schema
  enum from `MODES` (moved above `CONFIG_FIELDS`). Verify: `tools/make-config-docs.mjs --check`
  and the unit run pass.
- [x] 6.4 B6, B7: `JOIN_DIFF_KEYS` read by the five lists; `upcomingStarts()` read by
  `statusSnapshot` and `pickTime`. Verify: unit run passes.
- [x] 6.5 B8: `setSpec()` builds every `set` argument (the nine `panel.command("set", ...)`
  calls of `components/SettingsPanel.qml`), with the veil rounding and the Join hosts "only changed keys" decision
  moved to `logic/`. `setCommand` gets its inverse out of line: `parseSetValue(key, word)`
  (true/false, the veil's `theme`, a number, a JSON list), and a round-trip test ties the two
  (`parseSetValue` of `setSpec`'s word gives the value). The veil's word is `VEIL_THEME_WORD`,
  read by `overrideLabel`, `parseSetValue`, the panel's veil options and `SettingsPanel.qml`;
  the "applies from the next alert" ending of the four replies is one constant. Verify: unit
  run passes, `setCommand`'s replies unchanged (its tests in `tests/config.test.mjs`); the live
  panel block passes in 12.2.
- [x] 6.6 B9: `hasOwn`, `sameJson`, `pad2` in `logic/values.mjs`, used at every site that
  writes the long form today (`logic/themes.mjs` included); `Object.assign` for the for-in
  copies. Verify: a read-only node scan of `logic/*.mjs` (whole files, so a comparison split over
  lines counts) finds `hasOwnProperty.call` and two `JSON.stringify` calls compared with
  `===`/`!==` only inside the helpers; tsc clean; unit run passes.
- [x] 6.7 B10, B11: readonly properties for the parsed saved mode and theme choice in
  `Service.qml`; `Logic.modeStateText()` used by `saveMode` in `Service.qml` and by `Alert.qml`
  (both write `JSON.stringify({ mode }) + "\n"` today). Verify: unit run passes;
  `grep -n "Logic.savedMode(\|Logic.parseThemeOverrides(" Service.qml` finds them only in the
  readonly properties' definitions.

## 7. `panelModel` (C1)

- [x] 7.1 Characterization first: a script in the scratch folder records `panelModel` for the
  fixtures of `tests/panel.test.mjs` and every demo scene, under `L` and `logicAt("HEAD")`;
  they match before the edit.
- [x] 7.2 Split it as design, decision 10 says. Verify: 7.1's comparison still matches, `panelModel`
  is under about 60 lines (`node tools/code-metrics.mjs`), unit run passes.

## 8. Tidyings (G)

- [x] 8.1 G1 to G9 from design, decision 11, one commit-sized edit each: the `ActionButton`
  comment, the names (`sec2`, `j`, `base`, `withLook` not mutating its argument),
  `summonSynthetic`, `sizeRefusal`, the current-path test of `ThemeFile.qml`, `stringEnd`, the
  shared escaper of `quoted` and `displayHost`, `clone`, and the `defaultsDiff` table over the
  typed source. Verify: unit run and lint pass after each.

## 9. Lessons

- [x] 9.1 Add this change's lessons to `.claude/skills/ominous-design/patterns.md` in its fixed
  entry form (at least: logs on the shell's event model, and a reopened decision whose premise
  changed), with the change's name as precedent (renamed to the archive folder at archive).
  Verify: `tests/docs.test.mjs` passes.

## 10. The measure and the rules (decisions 13 and 14)

- [x] 10.1 `tools/code-metrics.mjs`: branches, nesting depth and returns per `function`, as
  decision 13 defines them, listed over absolute thresholds kept as constants of the tool, beside
  the size list; update the tool's header comment. Set the thresholds by measuring:
  `formatDefaults`, `normalizeSprite` and `panelRow` are listed (they are not split yet); write
  the values and the command into decision 13, and the full list it prints into decision 12,
  beside the list from the design reading (added, not replacing it). Tests in
  `tests/code-metrics.test.mjs`: a function over each threshold is listed and one under is not;
  an `else if` counts once; `&&`, `||`, `?`, object literals, comments and strings count for
  nothing; a nested function is measured alone and left out of its parent; the "prints three
  sections" test follows the new output. Verify: `node --test tests/code-metrics.test.mjs`, the
  unit run and lint pass; the tool still writes no file.
- [x] 10.2 Tell the user which rule files change, then edit them as decision 14 says: the
  "Design" section and the Layout row of `docs/contributing/development.md`; the Review rule of
  `openspec/config.yaml`; the `ominous-refactor` skill (both measures, the smells in the brief,
  splits judged by questions, the closing step, the "Rejected" entry on row builders removed and
  each entry's premise named); step 3 of the `ominous-design` skill. Verify: `tests/docs.test.mjs`
  passes; `openspec instructions tasks --change logic-quality-and-logs` shows the new Review
  wording.
- [x] 10.3 `.claude/skills/ominous-design/patterns.md`: correct the group 9 entry ("one switch,
  no builder table"); add a line target met by moving code, and the complexity measure as the
  check of one responsibility per function. Verify: `tests/docs.test.mjs` passes.

## 11. Structure (decision 12)

- [x] 11.0 Copy `logic/` to the scratch folder before any edit of this group: the baseline every
  comparison below loads with `logicFrom` of `tools/logic.mjs`, given a reader that maps each
  `logic/...` path to the copy.
- [x] 11.1 `formatDefaults`: the set/show wording as one table keyed by the action; the report
  reads it and tests no action in its body; the two one-return outcomes stay. If the measure still
  lists it, write the keep reason of decision 12 there. Verify: the A2
  comparison of 5.2 (`defaultsCommand` and `formatDefaults`) against the baseline gives the same
  outputs; unit run passes.
- [x] 11.2 The `status` shape from parts that compute their own keys, and one join in
  `STATUS_KEYS` order, read by `statusObject` in `Service.qml` and by `demoStatus`. Record
  `demoStatus` for every scene against the baseline and compare after. Replace the literal-key
  style test of 4.1 with one that `statusObject` returns the join's result and holds no key,
  proven by a break; the unit test of 4.1 on `demoStatus` stays. Verify: same outputs; unit run
  and lint pass; the live run of 12.2 reads `status`.
- [x] 11.3 `normalizeSprite`: the palette and a phase's frames as two functions, the shared size
  checked over all frames once they are read, by a small function. Record `normalizeSprite` and
  `normalizeTheme` against the baseline on the shipped themes and on broken inputs (a two-letter
  palette key, a non-string and an over-long color, a frame of another size, too many frames, a
  phase with no `frames` key and one with `frames: []`); compare after. Verify: same outputs; no
  nested loop in one body; unit run passes.
- [x] 11.4 `panelRow`: `PANEL_CONTROLS` with its literal-union type, and `ROW_BUILDERS` keyed by
  it, one `function` declaration per control returning the row and whether its value shows
  beside the label, or null; `panelRow` gives null for an unknown control. An invariant test ties
  `PANEL_CONTROLS`, the controls of `PANEL_ROWS` and the table's keys, proven by a break.
  Verify: the comparison of 7.1 against the baseline matches; unit run passes.
- [x] 11.5 The rest of the list written in decision 12 by 10.1, and the functions of `logic/`
  named in decision 12 from the design reading: each split as decision 12 says or kept with its reason
  written there (any function of the skill's "Kept as they are" list as decision 12 says, the user
  told before its list entry is reworded); QML functions as named steps that call `Logic`, or kept with a reason. Verify:
  each `logic/` split compared with the baseline; unit run and lint pass; the measure lists only
  functions kept with a reason.

## 12. Checks

- [x] 12.0 A reader in a separate context, who did not write the code, reads every function
  group 11 touched and names the questions each answers. Verify: each is one of the cases
  decision 12 accepts, or its task is reopened and fixed, and the reading runs again on it.
- [x] 12.1 `mise exec -- tests/run.sh --unit` and `mise exec -- tools/lint.sh` pass;
  `node tools/code-metrics.mjs` lists no function over the complexity threshold except the
  ones decision 12 keeps with a reason.
- [x] 12.2 Tell the user first (it restarts the shell, refreshes the agenda, and the keys block
  injects keys while its own card is open), then
  `mise exec -- tests/run.sh --live --restart --refresh --keys`. Verify: every live check
  passes (the journal check of 2.6 and the panel block after 11.4 included), `status` shows `holdSeconds` 0 and `demoSeconds`
  0, and the journal since the start of the keys block holds one guard line for each opening
  or move in which the block presses keys early, and none for an opening whose keys come
  after the guard.

## 13. Review

- [x] 13.1 Review of the change's own diff, read against its proposal, specs and design,
  against `docs/contributing/security.md`, and against the "Design" section of
  `docs/contributing/development.md`, graded as that section says (the complexity rule included).
  How it runs:
  - Two reviewers in separate contexts start together, one for code and one for security, with
    their re-check rounds. A blocker, or a fix that rewrites a large part, gets a fresh full
    round. No other code review of the same diff.
  - Fix what holds, and take decisions to the user.
  - Note here the outcome of every Design finding: fixed, closed by an argued exception, or
    decided by the user.

  Verify: neither verdict leaves a should-fix or a blocker; `mise exec -- tests/run.sh --unit`
  passes after the fixes.

  Outcomes: security, no finding. Code: A1 (closed sets with no list, compared against
  loose literals), should-fix, fixed by deriving each type from a const list (decision 11);
  the unknown refusal reason, nit, fixed (no text, and a test); `normalizeSprite`'s size check,
  nit, fixed by aligning decision 12 and 11.3 to the code; the guard and demo lines of the user
  docs, nit, fixed; a stale test comment, nit, fixed; long functions against the file's median,
  nit, left (each answers one question, "Complexity").
- [x] 13.2 Closed-set values written by hand in QML, found during 13.1 (53 lines, outside the
  reviewed diff): QML compares through `Logic.MODE`, `Logic.PHASE`, `Logic.THEME_STATUS`,
  `Logic.FOLLOW_ACTION` and `Logic.PANEL_CONTROL` (`valuesByName`), and the two decisions QML
  took move to `logic/` (`themeReadFailure`, `otherMode`); decision 11. Verify: two style tests,
  each proven by a break (a hand-written value, a name not in the list) and by fixed cases of
  the check; unit and lint pass; the
  live blocks that read these values (`status`, `mode`, `themes`, `preview`, `demo`, `keys`)
  pass, run after telling the user; a re-check of the diff by the reviewer that weighed the options.

## Workflow follow-up

- Archive the change after the Review group is ticked, on the user's explicit request.
- After archiving, read "When a release is worth it" in `.claude/skills/ominous-release/SKILL.md`.
