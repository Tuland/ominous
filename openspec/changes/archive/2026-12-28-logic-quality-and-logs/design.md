# Design

## Context

The findings come from the research round of 2026-12-27 (shipped code only, two independent
readers, merged and checked on the files; the merged list is a git-ignored draft and is not
cited further). Areas: A closed string sets, B one rule in one place, C1 `panelModel`, E missing
invariants, F logs, G tidyings. C2 to C4 and D (card texts) are out: D goes to the translations
change, C2 and C3 wait for their own conditions, C4 is never done as one component (decision 1
of 2026-12-20-service-files-and-commands holds).

Added after groups 1 to 9 were applied: the user read `formatDefaults`, `demoStatus`,
`normalizeSprite` and `panelRow` and found them still tangled. Measured then: the research
round listed long functions only by lines against the file's median (`tools/code-metrics.mjs`;
the medians of `logic/` are 1 to 4 lines, so 36 functions were listed alike), it never counts
branches or nesting, and the "Design" section grades a long function as a signal (a nit). The
copies were found and removed; functions doing several things were not looked for. Decisions
12 to 14 cover that.

Today the service logs through `root.log(msg)` (`console.log("ominous: " + msg)`, about 20
calls in `Service.qml`), and `Alert.qml` has one direct `console.log`. The journal shows every
line as `DEBUG qml: ominous: ...`, because Qt files `console.log` at debug level. Most lines are
put together in QML from fixed words, paths and `Logic.quoted` ids.

Measured during the explore (a separate Quickshell process, offscreen, in a scratch folder; no
change to the running shell): a QML `LoggingCategory` named `ominous` with `defaultLogLevel:
Info` hides `console.debug` and prints `console.info` as `INFO ominous:`; `--log-rules` or
`QT_LOGGING_RULES=ominous.debug=true` shows the debug lines; two categories with the same name
raise no warning; the `.qslog` file Quickshell writes under `/run/user/<uid>/quickshell/by-id/`
keeps only the lines that passed the filter, so a debug line hidden at the time cannot be read
later. The running shell writes that `.qslog` too, with the same `ominous:` lines as the journal.
In `/usr/share/omarchy/shell` there are 0 `LoggingCategory`, 0 `console.debug`/`console.info`,
5 `console.log` and 47 `console.warn`; ten installed third-party plugins show the same
picture. Omarchy's `idle` and `lock` services log through one `logEvent` per state change and
put `lastEvent` and `lastEventAt` in their status.

## Goals / Non-Goals

**Goals:**
- Logs on the Omarchy model, every line built in `logic/`, no outside value in any line.
- The two log-rule breaks the Design section names (`Service.qml:167`, `:178`) fixed, and the
  section's sentence about them removed.
- The quality items A, B (B9 included), C1, E1, G1 to G9 done with no behavior change, each
  proven by the tests that exist plus the new invariants.
- One responsibility per function in the shipped code: the functions over a threshold of
  branches, nesting or returns split or kept with a reason written here, the `status` shape written once instead of twice, and the
  measure and rules that would have caught both.

**Non-Goals:**
- No log level switch, no debug lines (decided with the user after the measurement).
- No new card or panel text (D1, D2 belong to the translations change).
- No change to `ignoredValues` or `ignoredOverrides` in `status`: they keep key and value.

## Decisions

### 1. One event line per change, Omarchy's model

`Service.qml` gets two writers, `root.log(line)` and `root.warn(line)`. Each one skips a line
equal to `lastEvent`, sets `lastEvent` and `lastEventAt` (ISO time), and writes
`"ominous: " + line` with `console.log` or `console.warn`. Every other `console.*` call in
`Service.qml` goes. `Alert.qml` writes its own lines with `console.log`/`console.warn` (it has
no link to the service), so they do not reach `lastEvent`; the spec says so.

Alternatives: a `LoggingCategory` with debug lines (measured above: a debug line needs an env
change and a shell restart before the bug, and is lost otherwise; no Omarchy code uses one);
Omarchy's `logEvent(event, details)` with free text details (rejected: details built in QML is
what the log rule forbids).

### 2. Log lines come from one module, `logic/log.mjs`

A new module holds the builders of every line the service and the card write: the existing
ones moved from QML (alerts, refusals, saves, start-up steps, theme errors, the closing line)
and the new ones. Each takes keys, ids, numbers and fixed words, quotes what comes from outside
(`quoted`), and has a unit test that also checks no title, place, calendar or value reaches it.
The texts the docs tell the user to grep stay the same (`no alert for event`, `card for event`).
Named reason for the new file: the log rule's home (one place the security map and the style
test point at), and lines kept out of the card and panel modules that the translations change
will reshape. Log lines stay English: they are diagnostics, not UI.

Alternative: builders spread over the module of each area. Rejected: the map would point at six
modules, and the "no outside value" test would have to find them.

### 3. Warning or plain is decided by the builder

Each builder returns `{ line, warn }`, so the level is decided next to the text and tested with
it; QML calls `root.warn` or `root.log` from that field through one helper
(`root.event(e)`). Warnings: failed reads and saves, ignored files and values, theme errors, a
refused summon, an agenda or calendar error. Plain: alerts, refusal reasons, follow outcomes,
state files applied or skipped, hold and demo, recoveries.

### 4. Errors that repeat are logged on change

`Logic.errorChangeLine(source, previous, error)` gives the agenda's line when `error` differs
from `previous` (the last read's), a plain "read again" line when `error` is empty and
`previous` was not, and nothing otherwise. The dedupe of decision 1 is not enough: any other
line between two polls would let the same error through again. The calendar read uses the
same helper.

### 5. `parseCalendars` says why

It returns `{ list, error }` as `readAgenda` does: `error` is a fixed reason ("calendar list too
large", "calendar list not readable"), and `list` is `[]` then, as today, so what the panel shows
does not change (the untrusted-input spec keeps the old list only when the read ends in an
error). A non-zero exit code stays its own error ("omacal calendars exited with N") and keeps
the list, as today.

### 6. Ignored values: keys beside the text

`checkConfig` and `parseOverrides` return `ignoredKeys` (`parseConfig` passes it on, as it passes `ignored`) (the key of each entry, in the same
order, deduplicated) beside `ignored`. The log line names `ignoredKeys` (quoted when they come
from the file); `keysSet` and `saveRefusal` read `ignoredKeys` instead of splitting `ignored`
at `:`, which fixes the `themes."a:b"` reply. `status` keeps `ignored` as it is.

### 7. `follow` gets one line for every outcome but keep

`Logic.followLogLine(eventId, action, summoned, payload, nowMs)` gives the line: the closing
line as today for a summoned closing card, `card for event "<id>": <action>` for forget, close
and update, and a warning for an update the shell refused. `closingLogLine` becomes its inner
part, and the closing kinds become one list (`CLOSING_KINDS`) read by `NOTICES` and the line
builder, tied by an invariant test (A4).

### 8. State files, hold, demo, the card's input guard

- Each `FileView` of `state.json`, `overrides.json`, `themes.json` and `service.json` logs
  "<file> applied" when it takes a new text and "<file>: own write skipped" when
  `Logic.isOwnEcho` skips one. File names are fixed words.
- Hold: a line when `cmdHold` starts one, and one when it ends (by time in `tick`, or `hold 0`).
  Demo: a line with the scene name (a fixed word of `DEMO_SCENES`) when it starts, one when
  `endDemo` runs.
- Card: `Alert.qml` keeps `guardLogged`, reset wherever the guard starts (the card opens,
  moves, or its key item gets the focus back; not when an ignored key extends it); the first
  input the guard ignores logs one line and sets it.

### 9. `lastEvent` in `status`, and the shape tied by a test (E1)

Revised by decision 12: the shape is composed from parts, and `STATUS_KEYS` stays as the
order the parts are joined in.

`STATUS_KEYS` in `logic/panel.mjs` lists the keys of the `status` reply outside a demo,
`lastEvent` and `lastEventAt` included. `demoStatus` returns those keys plus `demo` (the scene
and look `BarWidget.qml` reads to open the demo's panel), with `lastEvent` "" and `lastEventAt`
null; a unit test checks that. A style test reads the object literal of `statusObject` in
`Service.qml` and compares its keys with `STATUS_KEYS` (another language that cannot read the
home: an invariant test ties them); after decision 12 that test is replaced by one that
`statusObject` returns the join's result and holds no key. The bar panel reads neither new key.

### 10. `panelModel` (C1), reopening decision 9

Decision 9 kept one switch because "the cases share no code". That premise no longer holds: the
calendar cleaning and the add-missing step are written twice, the join summary and "Never"
twice, the three join keys four times, the characters-without-professional filter twice, and
a second switch on `row.control` sits inside. Its conclusion still holds: no `ROW_BUILDERS`
table. The switch stays; the long cases become named helpers in `logic/panel.mjs`, the copies
become one helper each, and the inner switch folds into its case. Target: `panelModel` under
about 60 lines. Proven by a characterization step first: the outputs of `panelModel` on the
fixtures of `tests/panel.test.mjs` and the demo scenes, compared with `logicAt("HEAD")`.

Applied, this moved the switch into `panelRow` (61 lines): the line target was met by moving
code, not by splitting it. Decision 12 reopens the rest of decision 9: its other premise, "a
long function alone is a signal (a nit)", changes with decision 14, and the table of builders
by control is the split.

### 11. The other quality items

- A1: literal-union typedefs for the closed sets typed `string` today (`Follow.action`,
  `Notice.kind`, closing kind, phase parameters, `Config.mode`, `ThemeFileState.status`, the
  sources, refusal names, `CommandResult.action`/`reason`). Each type is derived from its
  list, so the strings are written once: `export var MODES = /** @type {const} */ (["professional",
  "playful"])` and `@typedef {typeof MODES[number]} Mode`, for `Mode`, `Phase`, `ThemeStatus`,
  `ClosingKind`, `FollowAction`, `PanelControl`, `ConfigSource`, `RefuseReason` and
  `CommandAction`; a style test checks each one is derived. `NoticeKind`, whose list is the keys of
  `NOTICES`, stays written out and tied to them by the test. QML reads no type, so for the five
  sets it compares (`MODES`, `PHASES`, `THEME_STATUSES`, `FOLLOW_ACTIONS`, `PANEL_CONTROLS`)
  `logic/` exports the values by name (`MODE = valuesByName(MODES)`), and QML writes
  `row.control === Logic.PANEL_CONTROL.veil`, never `"veil"`: a style test refuses a value
  written by hand in a comparison or a property's default, and one refuses a name not in the list
  (`Logic.PANEL_CONTROL.viel` would be undefined at run time, silently). Where QML chose a value
  of a set, the choice moves to `logic/` (`themeReadFailure`, `otherMode`). Command verbs, keys
  and log names are not these sets: `COMMANDS`, `SETTING_KEYS` and their tests cover them. Measured with the project's `tsc`: a
  comparison or an assignment with a string outside the list fails (TS2367, TS2322).
- A2: `formatDefaults`, `formatNext` and `defaultsCommand` as guard clauses over typed values;
  an unknown reason has no text, and a test ties every reason to its text.
- A3: `STRATEGIES` tied to `STRATEGY_NAMES` by a test; no silent fall back to `shuffle`.
- A5: the menu value prefixes `service:` and `host:` as constants with `menuValue` and
  `parseMenuValue`. A6: `PREVIEW_PHASES` tied to `PHASES`, `previewPayload` reads it;
  its meeting stays its own (start, title and calendar differ from `testPayload`'s).
- B1 to B8, B10, B11: one constant or helper per rule written more than once (text bounds 80
  and 200, the veil bound, `parseCappedJson`, `SETTING_KEYS` with `settingValue`,
  `THEME_NAME_PATTERN` and the schema enum from `MODES`, `JOIN_DIFF_KEYS`, `upcomingStarts`,
  `setSpec` with a round-trip test (the nine `set` calls of `components/SettingsPanel.qml`),
  `modeStateText` for the text `Service.qml` (`saveMode`) and `Alert.qml` both write to
  `state.json`; readonly properties for the saved mode and
  theme choice in `Service.qml`).
- B9: `hasOwn`, `sameJson` and `pad2` in `logic/values.mjs`, and `Object.assign` for the for-in
  copies. `Object.hasOwn` is not used: `tsc` checks `--lib es2017`.
- G1: the comment of `components/ActionButton.qml` says "two buttons"; the card has three.
- G2: names: `sec2` and `j` in `logic/panel.mjs`, `base` with three meanings, and `withLook`
  in `Service.qml` mutating its argument (it returns a new object).
- G3: `cmdTest` and `cmdPreview` end the same way: `summonSynthetic(p)`.
- G4: `cmdSave` passes a made-up parsed object to `saveRefusal` to reach the size check:
  `sizeRefusal(length)`, read by `saveRefusal`.
- G5: `components/ThemeFile.qml` writes its current-path test three times: one function.
- G6: the string-skip loop of `stripJsonc` is written twice: `stringEnd()`.
- G7: `quoted` and `displayHost` write the same `\uXXXX` escaper: one helper.
- G8: `JSON.parse(JSON.stringify(x))` four times: `clone()`.
- G9: `defaultsDiff`'s if-chain on the source becomes a table over the typed source (A1).
Each is a rule copied (G3 to G8), a wrong comment or name (G1, G2), or made easy by A1 (G9).

Every helper has a named reason (a rule already copied, or a check of untrusted input), as the
Design section asks.

### 12. One responsibility per function (structure)

A function that answers several questions becomes one function per question, joined by a short
function that only dispatches. A split moves no code for its own sake: each new function
answers one question the old body mixed. Each split is characterized first: the outputs of the
code before the group (a copy of `logic/` taken in the scratch folder before group 11 and loaded
with `logicFrom` of `tools/logic.mjs`) against `L` on the fixtures and the demo scenes, as in
decision 10; the same outputs are expected.

- `formatDefaults`: the tangle is the set/show wording chosen by ternaries inside the report. The
  wording becomes one table keyed by the action (`set`, `show`), and the report reads it, with no
  test of the action in its body. The two outcomes that are already one return each (an epoch
  saved by a newer version, an unknown epoch) stay as they are. If the measure still lists it
  after that, it is kept with this reason: the two outcomes stay, the report reads the table.
- The `status` shape: written twice by hand today (`statusObject` in `Service.qml`, `demoStatus`
  in `logic/panel.mjs`); the reason is that duplicated shape, not the threshold of decision 13.
  The parts become functions in `logic/` that compute their own keys from their inputs (the
  config part calls `configSources` and `fileValues`, the agenda part calls `statusSnapshot`,
  and so on), and one join builds the reply in `STATUS_KEYS` order. `statusObject` calls the join
  and holds no key; `demoStatus` calls the same parts with the scene's data and adds `demo`. A
  style test replaces the literal-key test of 4.1: `statusObject` returns the join's result and holds no key.
- `normalizeSprite`: two questions, the palette and the frames of a phase, as two functions; the
  size every frame shares is checked once all frames are read, by a small function over the
  list. No nested loop is left in one body.
- `panelRow`: `ROW_BUILDERS`, a table keyed by the controls of `PANEL_ROWS`, one `function`
  declaration per control (no arrow functions: the measure does not see them), each returning the
  row and whether its value shows beside the label, or null when the row is not shown (`next` and
  `pool` without a strategy). `panelRow` looks the builder up (an unknown control gives null) and
  adds the common fields. The controls become a closed set: `PANEL_CONTROLS` with a literal-union
  type, tied to `PANEL_ROWS` and to the table's keys by an invariant test.
- Every other function on the list that the measure of decision 13 gives, in `logic/` and in
  QML (the list and the command are written here when task 10.1 is applied), and the functions
  of `logic/` that an independent design reading of this change graded high (the reading ran
  before group 10, read-only, in a separate context): `panelModel` and `panelContext`,
  `joinChoices`, `joinDifferences` (`logic/panel.mjs`); `normalizeTheme`, `pickTheme`,
  `formatThemeList` (`logic/themes.mjs`); `defaultsCommand`, `defaultsDiff`, `nextCommand`,
  `excludeCommand` (`logic/characters.mjs`); `calendarFollow` (`logic/card.mjs`); `checkConfig`,
  `formatConfig`, `stripJsonc` (`logic/config.mjs`). Each is split as above, or kept with a reason
  written here (a parser loop that is one rule, a precedence the docs describe). A function the
  `ominous-refactor` skill lists as "Kept as they are" and that is on either list (`checkConfig`,
  `stripJsonc` and `calendarFollow` from the design reading; any other the measure lists, such
  as `themeEmoji` or `command()`) is kept with that list's reason, unless its split keeps what the
  list protects (for `checkConfig`, checks written by hand, no schema-driven checker); then the
  list's entry is reworded in the same task, and the user is told, since it is the skill's
  procedure. Any other QML
  function on the list is split into named steps that each call `Logic`, or kept with a reason;
  a split `cmd*` keeps `guard()` as its first line. User text
  built in QML (the card's lines) is not this change: it is the card-texts change that follows.
- The list the measure printed before group 11 (`node tools/code-metrics.mjs`, branches,
  nesting, returns), beside the design reading's list above: `normalizeSprite` (13, 5, 7),
  `calendarFollow` (12, 2, 7), `panelRow` (12, 2, 4), `themeEmoji` (11, 4, 5), `command` in
  `Service.qml` (11, 2, 12), `stripJsonc` (10, 3, 1), `tick` in `Service.qml` (10, 2, 5),
  `cmdSave` in `Service.qml` (9, 2, 10), `excludeCommand` (7, 2, 8), `pickTheme` (7, 2, 7),
  `setCommand` (6, 2, 7), `themeCommand` (6, 2, 6), `formatDefaults` (6, 2, 4),
  `normalizeNotice` (6, 2, 4), the `Keys.onPressed` handler of `Alert.qml` (6, 2, 1).
- Applied (group 11), each compared with the baseline of task 11.0 with the same outputs:
  - split: `formatDefaults` (`DEFAULTS_WORDING`, `defaultsReport`, two line helpers; the measure
    no longer lists it); the status parts (`statusRun`, `statusConfig`, `statusCharacters`,
    `statusAgenda`, `statusJoin`; with a demo started at epoch 0, never the case as a demo starts
    at `Date.now()`, `lastFetch` would now be null); `normalizeSprite` (`spritePalette`,
    `phaseFrames`, `frameSize`, `sharedSize`); `panelRow` (`PANEL_CONTROLS`, `ROW_BUILDERS`; the
    existing `calendarsRow`, `joinHostsRow`, `playfulRow` and `poolRow` return the row and
    whether it shows beside the label, so they are the table's builders with no wrapper);
    `panelModel` (`panelHeader`, `statusReady`, `PANEL_BUTTONS`, `PANEL_MORE_BUTTONS`);
    `panelContext` (`panelCharacters`); `joinChoices` (`joinEntries`); `joinDifferences`
    (`joinServicesRemoved`, `joinHostsRemoved`, `joinHostsAdded`); `normalizeTheme`
    (`phaseLook`); `pickTheme` (the file that answers for the name, then the fallback);
    `formatThemeList` (`themeRows`, `themeMarks`, `themeTable`); `themeCommand`
    (`themeRefusal`, `themeReset`, `themeChoose`); `nextCommand` (`pinName`); `excludeCommand` (`includeName`, `excludeName`,
    `excludeRefusal`); `defaultsCommand` (`adoptTarget`, `defaultsNewer`, `defaultsUnknown`, `defaultsMove`); `defaultsDiff` (two filters, no inner
    closure); `formatConfig` (`configHeader`, `configFieldLines`); `setCommand` (`setArguments`,
    `setValues`); in `Service.qml`, `cmdSave` (`savePlan`, `saveWrite`, `saveReadBack`) and
    `tick` (`endDemoIfDue`, `logNewRefusals`, `alertsHeld`, `holdOver`, `alertDue`; it keeps the
    ready guard); the Join service rules
    read once in `logic/values.mjs` (`hostsOfServices`, `isServiceHost`, `serviceHostsIn`), by
    the panel's menu and by `resolveJoinHosts`.
  - kept, from the skill's "Kept as they are": `calendarFollow`, `themeEmoji` and `stripJsonc`
    (character-level parsers and the follow decision the docs describe), `checkConfig` (checks
    written by hand), `command()` in `Service.qml` (one IPC function per verb).
  - kept with a reason: `normalizeNotice` (the check of one untrusted payload, each field once
    in order: split, the trust boundary would spread over several functions); the
    `Keys.onPressed` handler of `Alert.qml` (a key-to-action dispatch, one call per key, after
    the guard).
  - the measure after the group lists only these kept functions.
- After the group, a reader in a separate context who did not write the code reads every
  function the group touched and says, for each, the questions it answers. Accepted: one
  question; a dispatcher that only chooses which function answers; a function kept with its
  reason written here; `formatDefaults` as task 11.1 leaves it. Anything else reopens its task.

### 13. The measure: branches, nesting and returns

`tools/code-metrics.mjs` gets a second measure per `function` (arrow functions are not
measured, as today), on the text it already blanks:

- branches: `if` (an `else if` counts once), `case`, `for`, `while`, `catch`. `&&`, `||` and
  `?` are not counted: this code uses them for defaults and short texts;
- nesting: the deepest nesting of blocks (`if`, `for`, `while`, `switch`, `try` and the function
  body); object and array literals do not count;
- returns: the number of `return` statements.

A nested function is measured on its own and left out of its parent's numbers. A function is
listed when one value passes its absolute threshold, whatever its file's median. The thresholds
are constants of the tool, as `MIN_LINES` is, set by measuring: `formatDefaults`,
`normalizeSprite` and `panelRow` are listed before their split, and the values and the command
are written here. Measured with `node tools/code-metrics.mjs` before group 11: thresholds of 6
branches, nesting 4 and 7 returns; `formatDefaults` 6 branches, nesting 2, 4 returns;
`normalizeSprite` 13, 5, 7; `panelRow` 12, 2, 4; `demoStatus` 0, 1, 1. A flat assembler such as `demoStatus` is not expected on the list; its fault is
a duplicated shape (decision 12). The size list stays as a second view. The tool stays a
measuring aid: it fails nothing.

### 14. The rules that let it through

These are project rules (the "Design" section, the skills, `openspec/config.yaml`); the user
asked for them in this change, and is told before each file is written.

- "Design", "Strong rules", "New structure only with a named reason": a function that answers
  more than one question at or over a threshold of `tools/code-metrics.mjs` is a named reason to
  split it, with or without a copy; under the thresholds, a split needs another reason.
- "Design", a new subsection "Complexity", beside "Grading a copy" (revised after a reading of the
  draft for contributors, in a separate context, found the first wording too strict): a
  question is one decision the caller needs, with an example kept whole and one split; a listed
  function that answers more than one question and that the diff adds or makes worse (a count
  reaches its threshold, or one already there rises) is a should-fix; one that answers one
  question is a nit when the diff adds it or raises a count; a bug fix that raises no count, and
  a function kept with a reason in an archived change, give no finding; a reviewer unsure of the
  count grades should-fix and cites the questions, and a disagreement goes to the user. The
  numbers stay in the tool. "Free, signals, avoid" keeps the size signal as a nit, and "Avoid"
  refuses a table or helper with no copy and no listed function of several questions behind it.
- The Checks list gets `node tools/code-metrics.mjs`, and the tool's header says the Review
  grades its numbers while the tool fails nothing.
- The Layout row of `tools/code-metrics.mjs` in `docs/contributing/development.md` names the new
  measure.
- `openspec/config.yaml`, the Review task's rule: graded as the "Design" section says
  ("Grading a copy", "Complexity").
- The `ominous-refactor` skill: the round runs both measures; the readers' brief names the smells
  to look for beyond copies (a function answering several questions, if chains mixed with
  ternaries, nested loops doing several checks, an object literal of many keys written by hand
  twice, flag arguments, temporary fields, primitive pairs instead of named fields), each with
  an example of this code; a split is judged by the questions each function answers, never by
  lines; a last step after the change is applied runs the measure again and has a reader in a
  separate context read the functions the change touched. The "Rejected" entry on a table of row
  builders goes (decision 9 is reopened by its premise); each remaining entry names its premise,
  and an entry is reopened when its premise no longer holds.
- The `ominous-design` skill, step 3: before choosing between a tidying and new structure, list
  the questions the function answers and read its numbers in `tools/code-metrics.mjs`; whether
  that is a reason for new structure is the "Design" section's rule, which the step points to.
- `patterns.md`: the entry of group 9 that says "one switch, no builder table" is corrected, and
  the lessons of task 10.3 are added.

## Risks / Trade-offs

- [A large diff touches most of `logic/` and three QML files] → task groups each end with the
  unit run; behavior-preserving groups compare outputs with `logicAt("HEAD")` on fixtures (group
  11 with the baseline of task 11.0); the
  log group comes first, so the security-relevant part is reviewed while the diff is small.
- [The dedupe hides a real second occurrence, e.g. the same refusal for two events] → the line
  holds the event id, so two events give two lines; only a true repeat is skipped.
- [A log line built in QML slips through] → the style test's log check widens to `root.warn(`,
  `root.event(` and `console.warn(`, and the argument of every log call is a `Logic.` call or a
  local holding one.
- [The `.qslog` copy was not in the map] → the journal row of `docs/contributing/security.md`
  names it; it holds the same lines, so the same rule covers it.
- [B9 rewrites about 25 lines that work] → no output changes; the unit run and `tsc` prove it.
- [The structure group rewrites code already applied and checked] → each split is
  characterized against the baseline of task 11.0 first; the live run and the Review move after it,
  so they read the final code.
- [A threshold tuned on a few functions lists too much or too little] → it is set by measuring
  the code the user did not flag too, and the values are written with their command; `&&`, `||`,
  `?` and object literals are left out, so defaults and returned shapes are not noise.
- [A split only moves code again] → the reading by a separate reader after group 11 names the
  questions each function answers; one that is not a case decision 12 accepts (one question, a
  dispatcher, a function kept with its reason, `formatDefaults` as task 11.1 leaves it) reopens
  its task.

## Migration Plan

None: no file format or key changes. The `status` reply gains two keys; readers that parse it
(the bar panel, `tests/live.sh`) ignore unknown keys.
