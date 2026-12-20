# Design

## Context

See proposal.md, "Why". `Service.qml` watches five files with Quickshell `FileView`s. Three
(`ominous.json`, `state.json`, `themes.json`) read through `ReadGate`, an inline component that
allows one read at a time and reads again when a change notice arrives mid-read; two
(`overrides.json`, `service.json`) call `reload()` directly. Own echoes are skipped in two ways:
`state.json` skips a text equal to one of its own saves still pending (`statePending`), because
the card's overlay writes the same file (`Alert.qml:337`); the other three skip any of the last
eight texts written or applied (`overridesSeen`, `themesSeen`, `serviceSeen`), and
`overrides.json` and `service.json` skip every other text while a save is on its way.
`state.json`, `themes.json`, `overrides.json` and `service.json` are written with `setText` on
the very view that watches them; `ominous.json` is written only by the save, through its own
blocking `saveFile`.

Measured on 2026-12-20 with a scratch harness in a separate `qs -p` instance (a watched
`FileView` with a copy of `ReadGate`, writers of each kind, a blocking reader to compare the
text applied with the text on disk after each write; 500 ms between writes):

- external writers (`mv` of a temporary file, or a write in place): 150 writes, 0 mismatches;
- a second in-process `FileView` writing (as the overlay does): 20 writes, 0 mismatches;
- **the gated view writing with its own `setText`**: the change notice arrives before
  `onSaved`, the `reload()` it starts never emits `loaded` or `loadFailed`, the gate stays
  `reading`, and every later change is only marked stale: 1 load for 20 notices, 10 of 20
  writes lost;
- a separate writer `FileView` (the watched view only reads) with the pending-save rule, own
  writes and external writes alternated: 60 writes, 0 mismatches. No read ever returned an
  older text than the one on disk (0 stale loads in every run).

Confirmed on the real session the same day: after `mode "professional"` over IPC, three writes
of `state.json` from outside over 10 seconds (by `mv` and in place) left `status` at
professional. State restored afterwards.

Other facts checked before this design:

- `themeCatalog` already drops names every object has (`__proto__.json`) and returns names
  sorted, so `characterList` filtered with `isCharacterName` gives the same list as today.
- The IPC handler cannot be generated from a table: Quickshell needs one typed function per
  command. `tests/docs.test.mjs:60` already parses its functions from `Service.qml`.
- `follow()` has no ready guard (`tick()` has one); `hold 0` before ready calls it with no
  card shown, which `Logic.followShown` turns into no action or a hide of nothing.
- `tests/live.sh` calls `hold` and `demo` right after a shell restart (around lines 128-157)
  and in its cleanup.
- `tests/agenda.test.mjs:290` already pins `AGENDA_COMMAND` as a literal.
- `ThemeFile.qml:40` checks the theme cap in QML; every other cap is in `Logic.js`.

## Goals / Non-Goals

**Goals:**
- After any change to a watched file the service applies the newest text (spec delta
  `configuration`); one echo rule, in `Logic.js`, with a test.
- Every file the service reads is parsed only within its cap (spec delta `untrusted-input`),
  every cap in `Logic.js`, tied by an invariant test.
- One table decides which commands the panel may send, which a demo refuses and which wait for
  the service; a test ties it to the IPC handler and to `command()`.
- The decisions named in the proposal leave QML for pure functions with tests.
- Everything else prints and behaves as today: characterization tests first where a refactor
  touches output.

**Non-Goals:**
- `ROW_BUILDERS` for `panelModel` (see Decision 9).
- Synchronous reads (the 4.6 shell's `WatchedFile` technique): nothing measured needs them.
- A cap on memory before a file is read (a `stat` first): the files are the user's own; the
  caps protect parsing on the shell's thread, as the existing ones do.
- `ThemeFile.qml`'s direct `reload()`: theme files are only read, never written by Ominous, and
  the measured fault needs a write through the watching view.

## Decisions

### 1. Watched views only read; writes go through separate writers

Each of `state.json`, `themes.json`, `overrides.json` and `service.json` gets a writer
`FileView` (`atomicWrites`, no `watchChanges`) next to its watched
view; the watched view keeps `watchChanges`, reads through its own `ReadGate`, and never calls
`setText`. The write callbacks (`onSaved`, `onSaveFailed`: pending queue, logs,
`clearFailures`, the epoch of `service.json`) move to the writer. `blockWrites: root.clearing`
moves to the writers of `state.json`, `themes.json` and `overrides.json`, the three files it is
on today; the `service.json` writer stays without it, as `serviceFile` is today (`clearSaved`
never writes it). `configFile` already reads
only, and keeps its gate.

Alternatives: one shared writer whose path changes per write (rejected: writes are
asynchronous, and a path change during a job is unmeasured); a component bundling watcher,
gate and writer (rejected in the explore with a reviewer: the four files differ in second
writer, epoch, clearing and failure handling, so a shared component becomes a bundle of flags);
synchronous reads (see Non-Goals). The measured harness is this decision, so the risk is in
porting it, which the live checks cover.

### 2. One echo rule, in `Logic.js`

`Logic.isOwnEcho(text, current, pending)`: a read is skipped only when its text differs from
the text in memory and equals one of the service's own saves still pending. Every watched
state file uses it, with its own pending queue (a save adds its text, `onSaved` or
`onSaveFailed` removes the oldest). The last-eight lists and the "skip any text while saving"
go: with the gate, a read that started before a later change never has the last word, so they
only hide real edits. This is `statePending`'s rule today, now for all four files, and the
behavior change of the spec delta: a hand edit back to an earlier text is applied once no save
of it is on its way (the window meanwhile is a known limit, see Risks).
`themesFile.onLoadFailed` gets the guard the others have: a failed read while a save is pending
is the save's swap, not a deleted file.

### 3. Size caps before parsing, in the parsers

`parseConfig` checks `MAX_CONFIG_CHARS` (1048576) before `stripJsonc`, and over it returns the
defaults with an error, as for broken JSON. `savedMode` and `parseThemeOverrides` check
`MAX_STATE_CHARS` (65536) on a text before `JSON.parse`, and over it return no saved mode and
no saved choice. `overrides.json` and `service.json` keep `MAX_OVERRIDES_CHARS` (measured to fit
the longest valid file) and `MAX_SERVICE_CHARS`. `saveRefusal` reads `MAX_CONFIG_CHARS` instead
of `MAX_THEME_CHARS`: the same rule (the largest `ominous.json` read on the shell's thread), now
in one place. `state.json` and `themes.json` share `MAX_STATE_CHARS`: one policy, two tiny files
only Ominous writes (one key, or two theme names); a cap that must change for one of them alone
gets its own constant then. The theme cap moves from `ThemeFile.qml` into
`Logic.parseThemeText(text)`, which returns `{ theme, emoji, status }` (`status` `"ok"` or
`"invalid"`), so `ThemeFile.qml` parses nothing itself and the emoji still comes from the same
parse. A cap counts characters, as the existing ones do: far above any real file, so the
difference from bytes does not matter.

An invariant test runs each file parser on a valid text padded with spaces to one character
over its cap (read as unreadable) and to exactly its cap (read normally).

### 4. A command table

`Logic.COMMANDS`, keyed by verb, for every IPC function: `panel` (whether `command()` accepts
it), `demo` (`"refuse"` or absent), `ready` (`"service"`, `"card"` or `"none"`), with the
values each command has today. `DEMO_REFUSED` becomes `Object.keys` of the verbs with
`demo: "refuse"`. Every reader of the table (`demoRefuses`, `commandRefusal`, the `panel` check
of `command()`) goes through one lookup, `Logic.commandOf(verb)`: a string first, then an own
key of the table, else null, so `__proto__`, `constructor` or a non-string is no command (the
panel's verb comes from outside on the IPC fallback path). `Logic.commandRefusal(verb, state)` returns the demo refusal, then "not ready yet, try again",
or "": the order of today's guards. In `Service.qml` every `cmd*` starts with one line
(`const no = root.guard("<verb>"); if (no !== "") return no`), and `command()` refuses a verb
the table does not mark `panel`. Tests: the table's verbs equal the IPC functions parsed from
`Service.qml`; its `panel` verbs equal `command()`'s cases; each `cmd*` calls `guard` with its
own verb(s); proven by breaking each list once.

`hold` and `demo` have `ready: "none"`: a written exception. They act only on memory (a timer
and a scene), write no file, and the live tests and capture tools call them right after a
restart and in cleanups, where waiting would leave a hold or a demo running. The `ready`
comment in `Service.qml` says so. `help`, `status` and `calendars` stay usable before ready, as
today.

### 5. One OmaCal command builder

`Logic.omacalCommand(args, timeoutSeconds, maxBytes)` returns the argument list both commands
share: `timeout -k AGENDA_KILL_AFTER_SECONDS <timeout> bash -c "set -e -o pipefail; ulimit -d
AGENDA_DATA_LIMIT_KIB; trap 'wait; exit 143' TERM; omacal <args> | head -c <max + 1>"`. New
constant `CALENDARS_TIMEOUT_SECONDS` (10). A literal test of `CALENDARS_COMMAND`, like the
agenda's, is added before the refactor; both stay unchanged. `parseCalendars` uses `utf8Over`,
as `readAgenda` does. Two outputs change, both meant: one of 65537 bytes (the cut marker) that
is valid JSON, and one between 65537 bytes and 65536 characters (multibyte names), which today
passes the character count; both are now refused, as the agenda's would be. The spec delta
adds "The calendar list's cap counts bytes".

### 6. Decisions out of QML

- `Logic.calendarsCommand(picked)`: the `set` argument for the ticked calendars, or "" when none
  is ticked (no tick would mean all calendars: nothing is saved, and the menu shows the ticks in
  use again).
- `Logic.returnsFromAside(card)`: whether a card set aside comes back now (started, open, aside,
  `returnWhenStarted`, not counting down to close); `Alert.qml` calls it in `onStartedChanged`.
- `Logic.testPayload(nowMs)`: the test card's meeting (title, start 60 s out, end 30 min out,
  place, calendar, link), beside `previewPayload`; `cmdTest` adds the look.
- `panelModel` gives each row `labelValue`: the text shown after its label, or "" (today the
  rule lives in `SettingsPanel.qml:442`: the veil with a percent, calendars, join hosts, pool).

### 7. One rotation pool rule

`characterList`'s filter moves into `Logic.characterChoices(catalog, professional, emoji)`,
which uses `isCharacterName` (same output: Context) and gets a unit test; `panelModel`'s `inPool`
is `rotationPool(characters, professional, excluded)`, the rotation's own rule (same order:
both sorted; stricter only for names every object has, which a parsed `status` reply may carry
on the IPC fallback path and which no theme file can be). `Logic.poolRefusal(name, ctx)` returns
the shared reason (`unknown`, `professional`, `excluded`) or ""; `nextCommand` and
`excludeCommand` call it and keep their own texts (`formatNext`, `formatExclude`): the words
differ on purpose ("include it first" against "already excluded").

### 8. The character on a test card

`pickTheme` also returns `source`: `"asked"`, `"fallback"` or `"none"`.
`Logic.shownCharacter(source, playful)` maps it to the playful name, `FALLBACK_THEMES.playful`
or "", and `shownName` calls it instead of searching the error text for "default theme
unavailable".

### 9. Not done: `ROW_BUILDERS`

`panelModel` (157 lines) stays one switch on `row.control`. The cases share no code, so a
table of builders moves them without removing a copy; the Design section asks for a named
reason before new structure, and a long function alone is a signal (a nit). Decision 6 already
takes the one decision that lived in QML. This is the exception for the size signal.

### Small tidyings

`PANEL_TEXT.pin`, `.exclude` and `.include` are read by nothing and go (after a `git grep` of
QML, tests and docs). The `ready` comment in `Service.qml` is corrected (Decision 4).

## Risks / Trade-offs

- [The writer split is only measured in a harness] → the first task group starts with live
  checks that fail today (a mode saved by the service, then `state.json` written from outside;
  the same for `themes.json`), and the full live run with `--restart` and `--keys` ends it. The
  live runs touch the user's session: said before each run; `tests/live.sh` restores the state
  files.
- [Removing the last-eight lists could let a stale read through] → none seen in any measured
  run (0 stale loads); the gate drops a read that a later notice overtakes. A live check writes
  two saves in a row and checks both `status` and the file.
- [The writer's `onSaved` order against the watcher's notice] → the pending rule does not
  depend on it: a read of an own text that is still pending equals the text in memory and is
  applied as a no-op; a read of an older own echo is skipped while pending, and the later
  save's own notice reads the file again. A hand edit of that pending text gets no later
  notice: the known limit below.
- [Known limit: a hand edit of a pending text] → a hand edit that writes exactly the text of one
  of the service's saves still on its way (between the writer's `setText` and `onSaved` or
  `onSaveFailed`, typically milliseconds) is skipped as that save's echo, and only the next
  change to the file is read. Kept on purpose. Rejected: reading the file again from `onSaved`
  once the queue is empty (the Review's first proposal), measured on 2026-12-20 on the live
  session: the reload started there never ended, the gate stayed `reading` and later hand edits
  were ignored (`tests/run.sh --live --restart --keys` 77/79, 79/79 without it); a deferred
  re-read could still race the save's rename, with the same failure, a stuck gate, which is the
  fault this change fixes. Agreed by the security reviewer and the user.
- [`clearSaved` with blocking writes] → `blockWrites: root.clearing` moves to the writers of the
  three files that have it today (Decision 1); the
  `save` and `reset "all"` live checks cover it.
- [A command table that drifts from the QML functions] → the invariant tests of Decision 4,
  each proven by a deliberate break.
- [`hold` and `demo` before ready] → an argued exception; `follow()` with nothing shown does
  nothing.
- [Characterization] → before each refactor of output (`omacalCommand`, `panelModel`'s
  `labelValue` and pool, `poolRefusal`, `testPayload`, `characterChoices`, `shownName`,
  `parseThemeText`), today's outputs are written as literals in a task of their own, before
  the task that changes the code, and stay untouched. Where today's rule is in QML, the literals
  are the values today's QML produces, read from its source and written by hand into the test.

## Migration Plan

No data migration: the files keep their format. Rollback is a revert; the old code reads the
same files.
