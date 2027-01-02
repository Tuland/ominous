# Patterns: how past changes applied the rules

The rules are in `docs/contributing/design.md` ("Design" from here on) and in the map of
`docs/contributing/security.md`; this file states none of its own. Each entry is a lesson paid
for in an archived change: what the code did first, what was adopted, the recipe, and the
change folders it came from (archived, `ls openspec/changes/archive/`, or still open under
`openspec/changes/`), with n the number of changes.

- A recipe alone is guidance, never a Review finding. An `In:` line names the rule's home, and
  so its grade.
- A `Checked by:` line names a unit test that fails when the lesson is broken. An entry without
  one is caught only by a review.

Read only the sections that `SKILL.md`'s index names for what you are writing.

## Untrusted input

### Check the entry before reading its fields
- Did: read an agenda entry's fields (`eventKey`, `startMs`) before checking the entry, so a
  `null` row threw; a start had no upper bound.
- Better: the predicate first (`isAlertable`, `isDueNow`), then a start that is a number a
  `Date` can hold, in one shared predicate (`isDateMs`); a candidate whose start is not a date
  is skipped.
- Recipe: call the check before reading any field of an untrusted entry; write the bound once,
  as a named predicate; skip a bad entry and keep the others.
- Precedent: 2026-10-08-fix-release-findings, 2026-11-13-fix-0-3-1-review-findings,
  2026-11-22-fix-0-3-1-manual-review, 2026-12-19-rules-in-one-place, n = 4
- Checked by: `tests/agenda.test.mjs`, "an entry that is not an object is skipped, the others still alert"; `tests/agenda.test.mjs`, "a start a Date cannot hold is not alertable, and status still answers"

### Lookups and maps keyed by outside names
- Did: plain `{}` maps and `obj[name]` lookups keyed by outside names: `__proto__.json`
  polluted `Object.prototype`, a `__proto__` palette value threw, a parsed `status` gave names
  every object has.
- Better: own-key lookups after a string check, and maps without a prototype.
- Recipe: check that the key is a string, then look it up with
  `Object.prototype.hasOwnProperty.call`: `["quiet"]` and `{ toString: ... }` turn into a known
  key once used as a property name. Build a map from outside names (file names, theme names)
  with `Object.create(null)`, so `__proto__` or `constructor` is an ordinary entry. Test with
  `__proto__`, `constructor` and `toString`.
- Precedent: 2026-12-07-grid-inspect, 2026-12-08-random-characters,
  2026-12-19-rules-in-one-place, 2026-12-20-service-files-and-commands, n = 4
- Checked by: `tests/characters.test.mjs`, "a theme file named like an object's own key is skipped, and pollutes nothing"

### A size cap on every read, in the right unit
- Did: `service.json`, `ominous.json`, `state.json`, `themes.json`, theme files and `set`
  arguments were read with no cap; OmaCal's calendar list was measured with `s.length` (UTF-16
  units) against a byte bound.
- Better: a cap on every read, checked before `stripJsonc` or `JSON.parse`; OmaCal's output
  measured in UTF-8 bytes (`utf8Over`) before its exit code is read, and the child's read cut
  with `head -c` one byte past the cap.
- Recipe: give a new read a named cap in the unit its source is bounded in (bytes for a
  child's output, characters for a file the shell reads), check it first, and read a text over
  it as broken. Test at the cap and one over, with multi-byte text for a byte cap. The caps
  themselves: the map.
- Precedent: 2026-11-22-fix-0-3-1-manual-review, 2026-12-08-random-characters,
  2026-12-10-bar-widget, 2026-12-20-service-files-and-commands, n = 4
- Checked by: `tests/agenda.test.mjs`, "multi-byte text under the limit in characters but over it in bytes is too large"

### Outside text shown or logged
- Did: outside text shown or logged raw, or cut blindly: hosts with direction marks,
  zero-width characters or homoglyphs; keys with a line break or U+2028; cuts inside a
  `\uXXXX` escape; nested `themes` keys and refused names not escaped.
- Better: escape everything outside printable ASCII, then cut, never inside an escape
  (`quoted`, `displayHost`); calendar text as one bounded line without direction marks or
  zero-width spaces (`cleanText`).
- Recipe: an outside key or id goes through `quoted` before it reaches a log or a comment
  line, a host through `displayHost` before it is shown, calendar text through `cleanText`;
  never write another escaper. Test with a line break, U+2028, U+202E, U+200B and a homoglyph.
- Precedent: 2026-10-07-harden-join-and-config, 2026-10-08-fix-release-findings,
  2026-12-08-random-characters, n = 3
- Checked by: `tests/hosts.test.mjs`, "shortening never leaves half of an escape"

### Plain text in QML
- In: the map, "OmaCal agenda: title, place, calendar name, link".
- Precedent: 2026-10-07-fix-plain-text, 2026-10-07-harden-join-and-config, n = 2
- Checked by: `tests/style.test.mjs`, "shows every Text, Label, TextEdit and TextArea as plain text"

### The link check
- In: the map, "OmaCal agenda: link", and the notes on the browser launch below it.
- Precedent: 2026-10-07-harden-join-and-config, 2026-10-08-fix-release-findings, n = 2
- Checked by: `tests/hosts.test.mjs`, "a link with $ is no link: systemd would expand ${VAR} before the browser sees it"

### A regex on untrusted text
- Did: trailing dots were stripped with `/\.+$/`, which backtracks quadratically on a long
  input.
- Better: a loop (`hostOf` in `logic/links.mjs`).
- Recipe: on untrusted text, avoid a regex whose repeated part can fail late (a repeat at its
  end, nested repeats); write a loop, and add a timing test on a very long input.
- Precedent: 2026-10-07-harden-join-and-config, n = 1
- Checked by: `tests/hosts.test.mjs`, "a link longer than 2048 characters is no link, and a run of dots costs no time"

### The overlay checks its payload again
- In: the map, "IPC payload"; "Design", "Grading a copy".
- Precedent: 2026-10-07-known-join-hosts, 2026-10-08-fix-release-findings,
  2026-11-22-fix-0-3-1-manual-review, 2026-12-19-rules-in-one-place, n = 4
- Checked by: `tests/hosts.test.mjs`, "look carries the hosts, normalizePayload checks them again"

## Logs

### What the journal holds
- In: "Design", "Strong rules" (the log line rule); the map, "OmaCal agenda: title and link".
- Precedent: 2026-10-08-fix-release-findings, 2026-12-19-skip-quiet-events,
  2026-12-27-card-behavior-fixes, 2026-12-28-logic-quality-and-logs, n = 4
- Checked by: `tests/style.test.mjs`, "logs no title, place or calendar name" and "writes only lines built in logic/"

### One line per change of state, as the shell logs
- In: "Design", "Strong rules" (the log line rule).
- Did: lines put together in QML; an agenda error logged on every poll (1440 lines a day
  without OmaCal); a refused config value logged with its text, a calendar name among them;
  failures and normal events at one level.
- Better: the shell's own model: one line each time something changes, none on a poll that
  changes nothing, a failure as a warning, and the last line in `status` (`lastEvent`,
  `lastEventAt`), so a bug found later can be read back without debug lines.
- Recipe: a builder in `logic/log.mjs` returns `{line, warn}` (or no line) with a unit test;
  QML passes it to the service's one writer (`event`), which drops a line equal to the last
  one. A read error logs when it changes, and once when reads work again. A refused value is
  named by its key; `status` keeps the value.
- Precedent: 2026-12-28-logic-quality-and-logs, n = 1
- Checked by: `tests/style.test.mjs`, "writes only lines built in logic/"; `tests/log.test.mjs`

### A failed start-up step is logged, and start-up goes on
- Did: a failed `mkdir`, or a process that could not start, was silent or stopped start-up.
- Better: log it and go on, so the ready flag (`dirsReady`, then `ready`) is still reached.
- Recipe: every start-up step that can fail logs one fixed line and lets the next step run;
  nothing waits on a step that failed.
- Precedent: 2026-11-13-fix-startup-folder-reload, 2026-12-08-random-characters, n = 2

## QML glue: decisions and state

### Decisions out of QML
- In: "Design", "Architecture", and the strong rule on user-visible text.
- Precedent: 2026-10-05-add-phased-themes, 2026-11-23-fix-card-monitor-removed,
  2026-12-19-rules-in-one-place, 2026-12-20-service-files-and-commands,
  2026-12-25-tooling-and-release-run (a tool script's payload, moved into a node module built
  on the logic), 2026-12-27-card-behavior-fixes, n = 6
- Checked by: `tests/style.test.mjs`, "a theme file is parsed only by Logic.parseThemeText, which holds the size cap" (one decision; most have no check)

### Assignment order, and one clock reading per action
- Did: `open()` set `startMs` and `nowMs` before `closesAtMs`, so `onStartedChanged` ran on
  stale values and a card set aside could come back; an action read the tick's `nowMs`, up to
  250 ms old.
- Better: assign first the properties that change handlers read; read `Date.now()` once per
  action, into a local.
- Recipe: in a function that sets several properties, list the handlers each one fires and
  assign their inputs first; an action (a key, a mode switch) reads the clock once and passes
  the instant on.
- Precedent: 2026-12-05-phase-timing, 2026-12-07-card-second-monitor, n = 2
- Checked by: `tests/style.test.mjs`, "the drawing instant feeds what the card shows" (one clock reading; the order in `open()` has no check)

### Latch on arrival
- Did: a value was recomputed in a binding from what is on screen (the tense threshold from
  the current theme), or decided at the tick from `startMs - nowMs`, which missed an exact fit
  by up to 250 ms.
- Better: latch on arrival, keep it on updates, change it only on an explicit action
  (`latchedTenseThresholdMs`); a follow keeps the open card's timing (`followLook`).
- Recipe: a value that decides what the card does is computed once, when the card opens, by
  a function in `logic/`, and stored; a binding never recomputes it from what is on screen.
- Precedent: 2026-12-05-phase-timing, 2026-12-10-bar-widget, n = 2
- Checked by: `tests/payload.test.mjs`, "timing and veil from the card on screen, mode and hosts from now" (the logic only; the latch in `Alert.qml` has no check)

### Declarative start-up gates
- Did: start-up went through calls between objects; commands ran before the folders and files
  were ready, and their writes were lost.
- Better: paths empty until the folders exist (`dirsReady`), one `ready` flag, commands refused
  until ready with the exceptions named, and `guard(verb)` as the first line of every `cmd*`.
- Recipe: a new command starts with `guard(verb)` and gets its `ready` entry in `COMMANDS`
  (`logic/panel.mjs`); a new file path stays empty until its folder exists.
- Precedent: 2026-11-13-fix-startup-folder-reload, 2026-11-13-fix-0-3-1-review-findings,
  2026-12-08-random-characters, 2026-12-20-service-files-and-commands, n = 4
- Checked by: `tests/demo.test.mjs`, "every cmd* function guards the verbs it serves"

### Callbacks of a destroyed instance
- Did: asynchronous callbacks (`onExited`, `onLoaded`, `onLoadFailed`, `onSaveFailed`,
  `onSaved`) ran on a destroyed instance after `reloadPlugins`; `Qt.callLater` bodies trusted
  the old state.
- Better: `if (!root) return` as the first line; a `Qt.callLater` body checks the state again.
- Recipe: every new `Process` or `FileView` callback starts with the root guard; a deferred body
  reads again what it depends on.
- Precedent: 2026-11-23-fix-card-monitor-removed, 2026-12-07-omarchy-46-compat,
  2026-12-20-service-files-and-commands, n = 3
- Checked by: `tests/style.test.mjs`, "guards every Process and FileView callback"

### The input guard
- In: the map, "Keys while the card opens".
- Precedent: 2026-10-07-harden-join-and-config, 2026-10-08-fix-release-findings,
  2026-11-23-fix-card-monitor-removed, 2026-12-07-omarchy-46-compat, n = 4
- Checked by: `tests/style.test.mjs`, "every input handler of Alert.qml asks guardedNow()"

### State only on success
- Did: state was set before the action succeeded (`shown` before the summon returned), and an
  alert saved several times.
- Better: state set only on success (`if (ok)`; the closing hold only from a payload the shell
  accepted); one save per real alert; nothing cleared before the save's read-back passes.
- Recipe: run the action, test its result, then set the state; a sequence of writes clears
  nothing until its last read-back passes.
- Precedent: 2026-11-22-fix-0-3-1-manual-review, 2026-12-08-random-characters,
  2026-12-12-save-config-and-panel-more, n = 3
- Checked by: `tests/agenda.test.mjs`, "test and preview forget the agenda card after a successful summon"

### Snap back after a refusal
- Did: after a change refused during a demo, the panel kept the user's pick.
- Better: `snapBack()` rebuilds the rows from the scene, on both the service-call path and the
  IPC path.
- Recipe: a control whose change can be refused shows the source of truth again on a refusal,
  on every path that sends the change.
- Precedent: 2026-12-18-panel-demo, n = 1

## QML glue: the engine

### Pass the instant, restart the Timer
- Did: a plan called `PhaseSprite`'s `reset()` without its argument, which would have left
  `restartMs` NaN and skipped an intro; the frame `Timer` was not restarted on a reset.
- Better: pass the instant explicitly; restart the `Timer` by its id.
- Recipe: QML does not check a missing argument, so every call passes the instant; a function
  that resets an animation restarts its `Timer` by id.
- Precedent: 2026-12-05-phase-timing, 2026-12-10-bar-widget, n = 2
- Checked by: `tests/style.test.mjs`, "the drawing instant feeds what the card shows" (the instant only; the `Timer` restart has no check)

### Number types in QML
- Did: `pinnedFrame` (a still card's frame) was an `int`, which wraps negative past 2^31.
- Better: `property real pinnedFrame`.
- Recipe: a QML property that holds a number from outside is `real`, and `logic/` bounds it;
  `int` only for a value already bounded.
- Precedent: 2026-12-18-docs-and-images, n = 1
- Checked by: `tests/style.test.mjs`, "a pinned sprite has no frame timer and no jolt"

### A stricter engine
- Did: a bare `Color` (shadowed in Qt 6.12), `var` inside blocks (a qmllint 6.12 warning), and
  a module-level name (an `export var`) read before its declaration, which
  Quickshell warns about in modules.
- Better: `Commons.Color` (`CLAUDE.md`), `let` and `const` inside blocks, and a name declared
  above its first reader.
- Recipe: after an Omarchy or Qt upgrade, read the shell's journal and `tools/lint.sh` for new
  warnings before writing code; in a module, a name read at load time is declared above it.
- Precedent: 2026-11-13-fix-startup-folder-reload, 2026-12-03-qualify-commons-color,
  2026-12-27-logic-split, n = 3
- Checked by: `tests/style.test.mjs`, "reaches theme colors as Commons.Color" (`Commons.Color` only)

## State files

### A watched file: a reader behind a gate, a separate writer
- Did: one `FileView` both watched and wrote (`setText`); own echoes were skipped by
  remembering the last eight texts, or by skipping while saving; two files reloaded with no
  gate; a text comparison let a late read win. Measured: 10 of 20 writes lost.
- Better: a watched view that only reads, behind its own `ReadGate` (one read in flight, a
  stale read done again), and a separate writer; `isOwnEcho(text, current,
  pending)` skips only the own saves still pending.
- Recipe: copy an existing state-file block of `Service.qml` (watched view, gate, writer,
  pending list); never `setText` on the watched view, never watch the writer.
- Precedent: 2026-12-08-random-characters, 2026-12-10-bar-widget,
  2026-12-12-save-config-and-panel-more, 2026-12-20-service-files-and-commands, n = 4
- Checked by: `tests/style.test.mjs`, "every watched FileView reads through its gate"

### A write that always reaches the file
- Did: each writer was a bare `FileView`; `setText` skips a text equal to the last one the view read or
  wrote, with no signal, so a save after an edit from outside was lost, and the backup of `save` was never
  written while the reply named it.
- Better: `components/FileWriter.qml`, which makes the view forget that text before each write; and an answer
  that matters (`save`) reads the file back, whatever the writer reported.
- Recipe: write through a `FileWriter` and its `write`, never `setText`, and never from the writer's own
  `onSaved` or `onSaveFailed`. Test a save with the real `Service.qml` and a real file (the block `writes` of
  `tests/live.sh`): a fake `FileView` only repeats what we believe of it.
- The same holds for reads: a `reload` inside the view's own `onLoaded` or `onLoadFailed` starts nothing and
  gives no signal. `ReadGate` reads again through `Qt.callLater`.
- Precedent: 2027-01-02-skipped-writes, n = 1
- Checked by: `tests/style.test.mjs`, "only FileWriter.qml writes through a FileView"

### A long file that only people edit: read it once it is still
- Did: `ThemeFile` called `reload()` at each notice. An editor empties the file and then writes it: the read of
  the empty file was on its way, the notices of the text were lost, and the theme stayed broken.
- Better: `onFileChanged` restarts a short `Timer`, which reloads. No gate: it holds state, and it cannot see a
  text that lands between the start of a read and the new watcher, which a long file makes more likely.
- Recipe: measure single saves, one at a time, by a real editor and by a slow writer (many small
  writes), and look again a second later. Saves in a row hide the fault: each one gives the next a notice.
- Precedent: 2027-01-02-skipped-writes, n = 1
- Checked by: `tests/style.test.mjs`, "ThemeFile.qml reads a changed file once it is still, not at each notice"

### Restoring files in the test scripts
- Did: the live checks put back removed files and backups without checking, and followed
  symbolic and hard links.
- Better: back up before the cleanup trap is set; restore through a temporary file beside the
  target and `mv -Tf`; refuse links; keep the backup folder, with its path printed, on any
  failure.
- Recipe: a script that changes a user file copies it first (and stops when the copy fails),
  refuses a link, restores atomically, and never deletes its backup after a failure.
- Precedent: 2026-11-20-guard-live-test-tools, 2026-11-22-fix-0-3-1-manual-review, n = 2

## Child processes

### The agenda child's bounds
- In: the map, "OmaCal agenda: what OmaCal builds before printing" and "OmaCal agenda: size of
  the output".
- Precedent: 2026-11-22-fix-0-3-1-manual-review, 2026-12-03-bound-agenda-child, n = 2
- Checked by: `tests/agenda.test.mjs`, "fails closed: when the limit cannot be set, OmaCal never runs"

### One command builder
- In: "Design", "Strong rules" (one rule in one place).
- Precedent: 2026-12-18-bound-calendars-child, 2026-12-20-service-files-and-commands, n = 2
- Checked by: `tests/agenda.test.mjs`, "the calendar list's command: the agenda's bounds, 10 s and 64 KiB, and the service runs it"

### Argument lists, held by a test
- Did: launches were written as argument lists with no test to keep them so (the card's
  browser launch, until an audit nit of 0.5.0).
- Better: argument lists only, each held by a style test on `Process` and `execDetached`.
- Recipe: a new process takes an argument list, never a shell command built from values; a
  style test reads it, proven by a break.
- Precedent: 2026-12-10-bar-widget, 2026-12-26-dev-tooling, n = 2
- Checked by: `tests/style.test.mjs`, "the card starts the browser from an argument list only"

### Git and file paths in the tools
- Did: a child `git` of the tools inherited a hook's `GIT_DIR`, so under the pre-push hook it
  would have written to the checkout (found in a review); `new URL` on file paths cut `#`, `?`
  and `%`.
- Better: the child's environment without `GIT_*` (`showAt` and `checkRevision` in
  `tools/logic.mjs`), and `path.resolve` for file paths.
- Recipe: run git through `tools/logic.mjs`, and test with a fake `GIT_DIR`; build file paths
  with `node:path`, never with `URL`.
- Precedent: 2026-12-07-grid-inspect, 2026-12-26-dev-tooling, n = 2
- Checked by: `tests/grid-inspect.test.mjs`, "git reads the tool's own repository, whatever GIT_DIR a hook exports"

## Data shapes and one rule

### A closed set: the type derived from its list
- Did: a list and a literal union with the same strings, tied by a test; and sets with only a
  union, no list, that a review read as against the closed-set rule.
- Better: the list once, as a const, and the type derived from it:
  `export var MODES = /** @type {const} */ (["professional", "playful"])` and
  `@typedef {typeof MODES[number]} Mode`. `tsc` refuses a string outside the list.
- Recipe: a code path that needs `indexOf` on a string casts to `readonly string[]`; a set whose
  list is a table's keys (`NOTICE_KINDS`) keeps its written union and the test. QML, which reads
  no type, compares through the values by name (`Logic.MODE.playful`, `valuesByName`); a choice
  of a value moves to `logic/` (`otherMode`).
- Precedent: 2026-12-28-logic-quality-and-logs, n = 1
- Checked by: `tests/style.test.mjs`, "is derived from", "QML compares a closed set's values
  through Logic"

### Return a field, never an error string to parse
- Did: a caller searched an error string (`shownName` looked for "default theme
  unavailable").
- Better: the function returns a field (`pickTheme` returns `source`: `asked`, `fallback`,
  `none`).
- Recipe: when a caller must tell cases apart, add a field to the result; error text is for
  people only.
- Precedent: 2026-12-20-service-files-and-commands, n = 1
- Checked by: `tests/themes.test.mjs`, "pickTheme's sources"

### Outcomes in one table, their words in another
- Did: commands returned sentences, and callers read them back: the panel put its rows back after
  a refusal by comparing the reply with the demo's sentence, and one text served the terminal and
  a panel line too narrow for it.
- Better: a command returns an outcome, a kind with its values (`OUTCOMES`, in `logic/`), and each
  place that shows it has its own words by kind (`REPLIES` for the terminal, `RESULT_LINES` for
  the panel, in `view/`).
- Recipe: list a command's kinds once and derive its type from the list; give each reader its own
  table over the kinds; tie each table to the list with a test, and scan the code for the kinds it
  gives, so a kind no code gives fails too. A caller that must decide reads the kind or the state
  (`demoScene`), never the words.
- Precedent: 2026-12-29-texts-out-of-logic, n = 1
- Checked by: `tests/view.test.mjs`, "each kind has a reply, and no reply is left without a kind",
  "the kinds the code gives are the declared ones, all of them"; `tests/style.test.mjs` finds a
  comparison with a text of `view/` in QML

### A text is looked up when it is used
- Did: tables held finished sentences, read once as the module loaded.
- Better: a table holds keys (`JOIN_NOTE_TEXTS`, the labels of `PANEL_ROWS`), and `text(texts, key)`
  reads `i18n/` as the line is shown, so the words can change without touching the tables.
- Recipe: a table in `view/` that names a text stores its key; every key used is in
  `i18n/`, and every key of `i18n/` is used.
- Precedent: 2026-12-29-texts-out-of-logic, n = 1
- Checked by: `tests/view.test.mjs`, "every key used is in i18n/, and every key of i18n/
  is used"

### A table by kind, the empty value for an unknown kind
- Did: a chain over kinds with an `else` fallback (an unknown notice read "Removed"), and a
  separate check for each rule.
- Better: a table by kind, looked up by own keys, giving "" for an unknown kind; one ordered
  rule list (`ALERT_RULES`) from which `isAlertable` and `closingKind` derive; one command
  table (`COMMANDS`).
- Recipe: a decision per kind is a table with literal keys; an unknown kind gets the empty
  value, never the last branch; checks that share an order read one list.
- Precedent: 2026-12-19-rules-in-one-place, 2026-12-19-skip-quiet-events,
  2026-12-20-service-files-and-commands, n = 3
- Checked by: `tests/payload.test.mjs`, "every notice kind has its own text, and only the table's kinds pass"

### Copies that drifted
- In: "Design", "Strong rules" (one rule in one place) and "Grading a copy".
- Precedent: 2026-12-19-rules-in-one-place, 2026-12-25-tooling-and-release-run,
  2026-12-26-dev-tooling, n = 3
- Checked by: `tests/style.test.mjs`, "SettingsPanel.qml bounds the seconds field by Logic's longest timing"

### A decision reopened when its premise changed
- Did: a design kept one long switch in `panelModel` because its cases "share no code"; later
  changes added copies across the cases, and the switch grew to 165 lines.
- Better: reopen the decision by its premise, not by its conclusion: say what changed, and
  reopen the whole conclusion. Keeping half of it (one switch, no builder table) moved the
  switch into `panelRow`, still answering nine questions; the table of row builders by control
  came after.
- Recipe: in the new `design.md`, quote the old decision and its premise, show the facts that
  no longer fit it, and state what stays and why; characterize the outputs before the edit.
- Precedent: 2026-12-20-service-files-and-commands (the decision), 2026-12-28-logic-quality-and-logs, n = 2

### A target met by moving code
- Did: a refactor set a line target per function (60); the long function was cut by moving its
  switch into a new function, ternaries replaced if chains, and the outputs stayed the same.
  The tangle stayed: the user found it by reading the code.
- Better: judge a split by the questions each function answers, never by lines. One function
  per question, joined by one that only dispatches; a function that still answers several
  questions is not done.
- Recipe: before the split, list the questions the function answers; after it, have a reader
  who did not write the code name the questions of each touched function.
- Precedent: 2026-12-28-logic-quality-and-logs, n = 1

### One responsibility per function, measured
- In: "Design", "Strong rules" (new structure only with a named reason) and "Complexity";
  `tools/code-metrics.mjs` gives the branches, nesting and returns of each function
  against its thresholds. A flat assembler written twice (a shape built by hand in two places)
  does not pass a threshold: its reason is the copy.
- Precedent: 2026-12-28-logic-quality-and-logs, n = 1

### Two policies over one bound
- In: "Design", "Grading a copy".
- Precedent: 2026-12-19-rules-in-one-place, n = 1

### Merging checks that differ
- In: "Design", "Grading a copy", "Where the user decides".
- Precedent: 2026-12-19-rules-in-one-place, n = 1

## Tests

### Lists that must agree
- In: "Design", "Strong rules" (an invariant test per list), and step 4 of `SKILL.md`.
- Precedent: 2026-12-19-rules-in-one-place, 2026-12-20-service-files-and-commands,
  2026-12-25-tooling-and-release-run, 2026-12-26-dev-tooling, n = 4
- Checked by: `tests/demo.test.mjs`, "its verbs are the IPC functions" (one list; a new list with no test fails nothing)

### Characterization and an export check before a refactor
- Did: refactors were checked only by the existing suite.
- Better: literal characterization tests first, and every export of the old logic compared
  with the new one.
- Recipe: step 2 of `SKILL.md`; then compare `logicAt(<revision before>)` with `L`
  (`tools/logic.mjs`): the same names, the same source for each function, the same values.
- Precedent: 2026-12-19-rules-in-one-place, 2026-12-20-service-files-and-commands,
  2026-12-27-logic-split, 2026-12-28-logic-quality-and-logs, n = 4

### A scan as wide as its rule
- Did: source scans narrower than their rule: flat `*.mjs` only, `var` and `function` but not
  `export const`, double quotes only, elements at a line's start only, template literals
  stripped, and a test that could not fail.
- Better: the scan covers the rule's whole scope, and each check is proven by a break.
- Recipe: before writing a scan, list every form the rule covers (quotes, declarations,
  nesting, place on the line); test that the scan finds each form, and add an invariant that
  the code uses no form outside it.
- Precedent: 2026-10-07-harden-join-and-config, 2026-12-03-qualify-commons-color,
  2026-12-07-card-second-monitor, 2026-12-27-logic-split, n = 4
- Checked by: `tests/style.test.mjs`, "modules declare top-level names only with var and function"

### Exit statuses, not counts
- Did: the runner trusted the pass and fail counts, and a skipped test counted as passed.
- Better: fail on node's exit status too; on CI a missing prerequisite fails the test instead
  of skipping it, unless the skip is by design (a shallow checkout).
- Recipe: a new test that may skip checks `CI` and fails there; a runner reads the exit status
  as well as the summary.
- Precedent: 2026-10-07-commented-config, 2026-12-03-gate-gnu-timeout-test,
  2026-12-18-bound-calendars-child, n = 3

### Test the path the card runs
- Did: a test computed the phase without the threshold the card uses.
- Better: the test runs the card's whole path (`tenseThresholdMs`, then the phase).
- Recipe: a test of a card behavior calls the same `logic/` functions as `Alert.qml`, in the
  same order, with the same inputs.
- Precedent: 2026-12-27-card-behavior-fixes, n = 1
- Checked by: `tests/payload.test.mjs`, "tense stays tense, relaxed stays relaxed, angry stays angry"

### Values from another realm
- Did: arrays from `logicAt` compared with `assert.deepEqual`, which tells realms apart even
  when the contents are equal.
- Better: copy the other realm's values first.
- Recipe: in the tests, `L` is in the test's own realm; only `logicAt` gives objects from
  another realm (its `vm` context, `tools/logic.mjs`): spread its arrays
  (`[...old.NOTICE_KINDS]`) or copy them with `plain()` before `assert.deepEqual`.
- Precedent: 2026-12-19-rules-in-one-place, n = 1

## Live checks

### Races with the session
- Did: fixed waits after a restart (any answer counted), a value read before the card opened,
  a card already on screen standing in for the new one, shell quoting that split an argument,
  and an IPC call with no argument.
- Better: the restart's exit status checked, then a wait for `ready: true` by a `SECONDS`
  deadline; reads after the event; hold, hide and wait for the layer to go before a summon;
  every IPC function takes one string, even "".
- Recipe: a new live check holds real alerts, closes any card, waits for a state it can read,
  acts, then waits for the result with `wait_for`; it never sleeps a fixed time.
- Precedent: 2026-11-22-add-dev-alert-hold, 2026-11-22-fix-0-3-1-manual-review,
  2026-12-08-random-characters, 2026-12-10-bar-widget, 2026-12-25-tooling-and-release-run,
  n = 5

### The shell's stall after ready
- Did: the reachability check after a restart used `omarchy-shell`'s default IPC timeout and
  failed twice: Ominous was ready, but the shell then stalled for about 2 s while it compiled
  the other plugins' panels and bar widgets.
- Better: a longer IPC timeout for the whole run (`OMARCHY_SHELL_IPC_TIMEOUT`, set once in
  `tests/live.sh`), no retry, and `omarchy-shell`'s own message in the failure.
- Recipe: `ready: true` is the plugin's state, not the shell's. A check that must survive a busy
  shell gets a longer timeout, never a retry of a call that changes state. Read the journal for
  the cause before choosing a fix.
- Precedent: 2026-12-27-rules-skills-metrics, n = 1

## Time

### A bound checked on every read
- Did: a wait had no bound against the clock stepping back (the closing-card gate, before the
  hold): a step back would hold alerts for its whole length.
- Better: a digits-only parse, and the bound checked again on every read (`holdsAlerts`,
  `holdLeft`), with 0 after a step back; calendar days tested across the DST changes.
- Recipe: check a stored deadline against its maximum each time it is read, not only when it is
  set; test a clock stepped back and a deadline past the maximum; test day arithmetic across a
  DST change (`TZ=Europe/Rome`).
- Precedent: 2026-11-22-add-dev-alert-hold, 2026-12-08-random-characters, n = 2
- Checked by: `tests/agenda.test.mjs`, "holdLeft: rounded up, 0 when over, 0 after the clock stepped back"

### Group by start, and no new card during a countdown
- Did: alerts were grouped by open window (beaten by starts 5 s apart), and a tick replaced a
  closing card at once.
- Better: group by start, with its own card for a confirmed event; no new alert while a
  countdown runs (`closingUntil`, `holdsAlerts`).
- Recipe: a rule against a flood counts start times, not wall-clock windows; a card counting
  down holds the next one.
- Precedent: 2026-10-08-fix-release-findings, 2026-11-22-fix-0-3-1-manual-review, n = 2
- Checked by: `tests/agenda.test.mjs`, "invitations spread a few seconds apart give at most one card a minute"

### A still card keeps the real clock for input
- Did: the first plan froze the clock everywhere for still cards; a review found it would keep
  the input guard on forever.
- Better: the still clock drives only the drawing, and the input guard keeps the real clock.
- Recipe: a test or screenshot clock replaces only the clock of what it shows; safety timers
  read `Date.now()`.
- Precedent: 2026-12-18-docs-and-images, n = 1
- Checked by: `tests/style.test.mjs`, "the input guard keeps the real clock"
