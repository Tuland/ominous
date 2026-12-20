# Tasks

## 1. Watched files follow every change (the fix)

- [x] 1.1 Add to `tests/live.sh` the checks of the `configuration` delta that fail today. They
  go after the existing checks of each block, and each restores what it changes whether it passes
  or fails (the restore runs on both paths, so a failure does not spill into later checks):
  - `mode "professional"`, then `{ "mode": "playful" }` written to `state.json` from outside:
    `status` reports playful within two seconds;
  - `theme "shiba"`, then `themes.json` written from outside choosing `boss` for playful: `status`
    reports `boss`;
  - `set "leadSeconds 90"`, `set "leadSeconds 30"`, then the first command's `overrides.json`
    written back: the lead time in use is 90;
  - `exclude "boss"`, then the `service.json` from before written back: `excluded` is empty;
  - two `set` in the same second: `status` and `overrides.json` give the second value;
  - `save`, then `ominous.json` edited from outside: `status` gives the new value (inside the
    existing `save` block, which restores the file, and skipped with it when `ominous.json` is a
    link);
  - in the `--keys` block, under its rule (a preview card, `wait_for overlay_open`, and no key
    typed when the card is not up): `mode "professional"` over IPC, then `M`: `status`
    (not only `state.json`) reports playful within two seconds, as the "Last choice wins"
    scenario of `alert-themes` asks.

  After telling the user (the live run uses the real session), run
  `mise exec -- tests/run.sh --live --restart --keys`. Verify: the new checks fail on today's
  code, at least the `state.json`, `themes.json` and `M` ones (the run exits 1 for them), and
  every older check passes; `status` shows `holdSeconds` 0 afterwards, and the state files match
  their backups.
- [x] 1.2 Add `Logic.isOwnEcho(text, current, pending)` (design, Decision 2), with its entry in the
  index at the top of `Logic.js`, and its unit tests:
  an own pending text that differs from memory is skipped; the text in memory, an outside text
  and an earlier own text no longer pending are applied. Verify:
  `mise exec -- tests/run.sh --unit` passes.
- [x] 1.3 In `Service.qml`, split each of `state.json`, `themes.json`, `overrides.json` and
  `service.json` into a watched view that only reads, through its own `ReadGate`, and a writer
  `FileView` (design, Decision 1). Every watched view skips a read with `Logic.isOwnEcho`
  and the file's pending queue. Remove `overridesSeen`, `themesSeen`, `serviceSeen` and the
  "skip any text while saving" checks. Move the logs, `clearFailures` and the epoch handling of
  `service.json` to the writers, and `blockWrites: root.clearing` to the writers of the three
  files that have it today (not `service.json`'s). Give
  `themesFile.onLoadFailed` the save guard the others have. Every new callback starts with
  `if (!root) return`. Verify: `mise exec -- tests/run.sh --unit` and `mise exec -- tools/lint.sh`
  pass.
- [x] 1.4 Add a style test in `tests/style.test.mjs`: every `FileView` with `watchChanges` in
  `Service.qml` reads on `onFileChanged` through a gate and has no `setText` call on its id;
  no writer `FileView` watches. Extend `unguardedCallbacks` to `onSaved`, which the new writers
  have. Verify: it passes. Then break it three times (a watched view's
  `onFileChanged: reload()`, a `setText` on a watched id, an `onSaved` without the guard), see it
  fail each time, and restore.
- [x] 1.5 Update `docs/contributing/security.md`: the `save` row says every watched file reads
  one read at a time (`ReadGate`), not only `state.json` and `themes.json`; the
  `overrides.json` and `service.json` rows name the pending-save rule instead of the skipped
  texts, if they mention it. Verify: `mise exec -- tests/run.sh --unit` passes (the docs tests).
- [x] 1.6 After telling the user, run `mise exec -- tests/run.sh --live --restart --keys`.
  Verify: every check passes, the group 1.1 checks included, and the `--keys` checks of `M`;
  `status` shows `holdSeconds` 0 afterwards.

## 2. Size caps on every file read

- [x] 2.1 Pin today's outputs in the unit tests, as literals: `parseConfig`, `savedMode` and
  `parseThemeOverrides` on a normal text, a broken one, an empty one and a non-object. For the
  theme read, which is QML today, write by hand into the test what `ThemeFile.qml` gives for the
  same four texts (theme or none, emoji, status), as its source reads; group 2.2 tests
  `parseThemeText` against them. Verify: the Logic tests pass on today's code; all stay untouched
  until the end of this group.
- [x] 2.2 Add `MAX_CONFIG_CHARS` and `MAX_STATE_CHARS` (design, Decision 3):
  - `parseConfig` checks the first before `stripJsonc`, and over it gives the defaults with an
    error naming the size;
  - `saveRefusal` reads `MAX_CONFIG_CHARS`;
  - `savedMode` and `parseThemeOverrides` check the second before `JSON.parse`;
  - `Logic.parseThemeText(text)` holds the theme cap and the parse, and returns
    `{ theme, emoji, status }`; `ThemeFile.qml` calls it and parses nothing itself;
  - the style test "a theme file is parsed only under the size cap" (`tests/style.test.mjs`
    around line 540) checks that `ThemeFile.qml` calls `Logic.parseThemeText`, and the cap moves
    to the unit tests;
  - each new name gets its entry in the index at the top of `Logic.js`.

  Add one unit test per scenario of the delta's "Files read within a size cap" (the calendar
  scenarios belong to task 4.3). The "within the cap" scenario
  uses `formatConfig`'s output with every key. Verify: `mise exec -- tests/run.sh --unit` and
  `mise exec -- tools/lint.sh` pass, with the 2.1 tests unchanged.
- [x] 2.3 Add an invariant test: each file parser (`parseConfig`, `savedMode`,
  `parseThemeOverrides`, `parseOverrides`, `parseServiceState`, `parseThemeText`) reads a valid
  text padded with spaces to exactly its cap, and reads it as unreadable one character over.
  Verify: it passes; raise one parser's cap check by one character, see it fail, and restore.
- [x] 2.4 Docs: the `ominous.json`, `state.json`, `themes.json` row and the user theme row of
  `docs/contributing/security.md` give the caps; the user theme row (around line 48) names
  `Logic.parseThemeText` instead of `ThemeFile.qml` as where the cap is checked. `docs/configuration.md` (around line 163) says
  that a file over 1 MiB is read as one that cannot be read. Verify: the docs tests pass.

## 3. One command table

- [x] 3.1 Pin today's behavior in the unit tests: `DEMO_REFUSED`'s verbs as a literal set, and
  `demoRefuses` for each IPC verb. Verify: they pass on today's code.
- [x] 3.2 Add `Logic.COMMANDS`, `Logic.commandOf(verb)` and `Logic.commandRefusal(verb, state)`
  (design, Decision 4), with their index entries. Derive `DEMO_REFUSED` from the table. Every
  reader of the table (`demoRefuses`, `commandRefusal`, the panel check) goes through
  `commandOf`. Unit tests cover:
  - the refusal order (demo, then ready, then nothing);
  - `ready: "card"`, and `hold` and `demo` before ready;
  - `__proto__`, `constructor`, `toString` and a non-string verb: no command, refused by the
    panel check, not refused by a demo.

  Verify: the 3.1 tests pass unchanged.
- [x] 3.3 In `Service.qml`, add `guard(verb)`, and start every `cmd*` with it instead of its
  `refused`/`ready` lines. `command()` refuses a verb the table does not mark `panel`, with
  today's "unknown command" reply. The `ready` comment names the commands that do not wait and
  why. Verify: `mise exec -- tests/run.sh --unit` and `mise exec -- tools/lint.sh` pass.
- [x] 3.4 Add invariant tests:
  - the table's verbs equal the IPC functions parsed from `Service.qml`;
  - its `panel` verbs equal `command()`'s cases;
  - every `cmd*` calls `guard` with the verb or verbs it serves.

  Verify: they pass; break each list once (a verb dropped from the table, a case added to
  `command()`, a wrong verb in a `guard` call), see the test fail, and restore.
- [x] 3.5 Update the panel-commands row of `docs/contributing/security.md` to name
  `Logic.COMMANDS` as what decides which commands the panel may send. Verify: the docs tests
  pass.

## 4. OmaCal commands

- [x] 4.1 Add a literal test of `CALENDARS_COMMAND` in `tests/agenda.test.mjs`, beside the
  agenda's. Verify: it passes on today's code.
- [x] 4.2 Add `Logic.omacalCommand(args, timeoutSeconds, maxBytes)` and
  `CALENDARS_TIMEOUT_SECONDS` (design, Decision 5), with their index entries. Build `AGENDA_COMMAND` and
  `CALENDARS_COMMAND` with it. Verify: both literal tests pass unchanged, and so do the agenda
  tests under GNU `timeout`.
- [x] 4.3 Make `parseCalendars` check the cap with `utf8Over` (the delta's "The calendar list's
  cap counts bytes"). Verify with unit tests: a valid list of 65537 UTF-8 bytes is refused, also
  one with multibyte names that holds fewer than 65536 characters; a list of multibyte names
  under the cap is read.
- [x] 4.4 Update the OmaCal calendar row of `docs/contributing/security.md` to name the shared
  builder and the timeout constant, and to say the cap counts UTF-8 bytes. Verify: the docs
  tests pass.

## 5. Decisions out of QML

- [x] 5.0 Pin today's QML decisions as literals written by hand from the source, before any code
  changes:
  - the test card's meeting in `cmdTest` (title, start 60 s out, end 30 minutes out, place,
    calendar, link);
  - for every row of every demo scene, the label `SettingsPanel.qml` composes today (label,
    then the separator and `display` for the veil with a percent, calendars, join hosts and the
    pool), built in the test from `panelModel`'s `label` and `display` with that rule written
    once in the test.

  Verify: the tests pass on today's code, and stay untouched until the end of the group.
- [x] 5.1 Add `Logic.calendarsCommand(picked)` (with its index entry), and make the calendar menu of
  `components/SettingsPanel.qml` call it; on "" it restores the ticks in use, as today. Verify:
  unit tests (no tick gives "", ticks give today's `set` argument).
- [x] 5.2 Add `Logic.returnsFromAside(card)` (with its index entry), and make `Alert.qml`'s `onStartedChanged` call it.
  Verify: unit tests for each condition, including a card counting down to close, which stays.
- [x] 5.3 Add `Logic.testPayload(nowMs)` beside `previewPayload` (with its index entry), and make `cmdTest` use it.
  Verify: the 5.0 test of the meeting passes against `testPayload` unchanged.
- [x] 5.4 Make `panelModel` give each row `labelValue`, and make `SettingsPanel.qml` show the
  label followed by it. Verify:
  - the 5.0 labels equal `label` plus `labelValue` for every row, the 5.0 test unchanged;
  - after telling the user (it holds real alerts), a panel shot (`tools/shoot-panel.sh`)
    shows the same labels;
  - `status` shows `holdSeconds` 0 and `demoSeconds` 0 afterwards.

## 6. Pool and characters

- [x] 6.0 Pin today's outputs as literals, before any code changes:
  - the characters `characterList` gives today for a catalog with a strategy file, the
    professional theme and a theme with an emoji, written by hand from its source;
  - the three answers of `shownName` (no error: the playful name; an error: the playful
    fallback; "default theme unavailable": ""), written by hand from its source;
  - `pickTheme`'s current output for each branch.

  Verify: the Logic tests pass on today's code; all stay untouched until the end of the group.
- [x] 6.1 Add `Logic.characterChoices(catalog, professional, emoji)` with `isCharacterName`, and
  its index entry, and make `Service.qml`'s `characterList` call it. Make `panelModel`'s
  `inPool` use `rotationPool`. Verify:
  - the 6.0 characters equal `characterChoices`' output;
  - the panel tests pass unchanged, and a `status` reply carrying `__proto__` as a character
    gives no pool entry for it (the stricter check, design Decision 7).
- [x] 6.2 Add `Logic.poolRefusal(name, ctx)` (with its index entry), and make `nextCommand` and `excludeCommand` call
  it, each keeping its own texts. Verify: the existing `pin`, `exclude` and `include` tests pass
  unchanged, refusal texts included.
- [x] 6.3 Make `pickTheme` return `source` (`asked`, `fallback`, `none`), and make `shownName`
  read it through `Logic.shownCharacter(source, playful)` (with its index entry). Verify: the 6.0 answers
  hold for the three sources, and `pickTheme`'s other fields are unchanged; `git grep -n
  "default theme unavailable" -- Service.qml` finds nothing.
- [x] 6.4 Remove `PANEL_TEXT.pin`, `.exclude` and `.include`. Verify: `git grep` of their uses
  in QML, tests and docs finds none first, and the unit tests pass after.

## 7. Whole run

- [x] 7.1 After telling the user (the live part restarts the shell, and the test card takes the
  keyboard), run every check: `mise exec -- tests/run.sh --restart --keys --refresh`. Verify:
  one passing line in `tests/results.log`; `status` shows `holdSeconds` 0 and `demoSeconds` 0
  afterwards.

## 8. Review

- [x] 8.1 Code and security review of this change's diff (`git diff` plus untracked files),
  read against the proposal, the spec deltas, the design, `docs/contributing/security.md` and
  the "Design" section of `docs/contributing/development.md`. Groups in order:
  - group 1 first: the watched views only read, one echo rule, no write lost or stale text
    applied, the clearing path;
  - then the file caps (the security reviewer starts from the file reads);
  - then the command table and its guards;
  - then the OmaCal commands, unchanged byte-for-byte;
  - then the decisions moved out of QML and the pool.

  Also check that the characterization tests are untouched after their groups.

  How it runs:
  - Two reviewers start together, `diff-review` and `security-review`, each in its own
    separate context, with their re-check rounds. A blocker, or a fix that rewrites a large part,
    gets a fresh full round. No other code review of the same diff.
  - Fix what holds, and take decisions to the user.
  - Note here the outcome of every Design finding: fixed, closed by an argued exception (design,
    Decisions 4 and 9), or decided by the user.

  Verify: neither verdict leaves a should-fix or a blocker; `mise exec -- tests/run.sh --unit`
  passes after the fixes.

  Outcome (2026-12-20; two reviewers in separate contexts, read-only; one re-check round each):
  - diff-review: 1 should-fix (the `M` live check did not check that `mode` took effect) and 2
    nits (a doubled `/**`; `serviceLoaded` not set on a skipped echo), all fixed and resolved.
    Design findings: none (no new copy of a rule; Decisions 1, 4 and 9 argued in design.md).
  - security-review: 2 should-fix and 2 nits. The own-echo window: its proposed fix (a re-read
    from `onSaved`) was measured to leave the gate stuck (live 77/79) and removed; the window is
    a known limit, chosen by the user after the reviewer also recommended it (design, Risks; spec
    scenario; security.md `save` row). Names every object has from a parsed `status`
    (`panelModel`, `choiceEmoji`): fixed, with a test proven by a break. Both nits fixed; the
    re-check's two alignment nits on the known limit fixed.
  - After the fixes: unit 972/972, live 79/79 (`--live --restart --keys`).

## Workflow follow-up

- Archive the change, then add under `## [Unreleased]` in `CHANGELOG.md`, Fixed: after a mode
  or theme chosen from the panel, `mode` or `theme`, the card's `M` and hand edits of the state
  files are followed again without a shell restart.
- Commit when the user asks.
- Next in 0.5.0: change C (`tooling-and-release-run`).
