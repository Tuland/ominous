# Tasks

## 1. Settings saved from the panel (Logic)

- [x] 1.1 In `Logic.js` add the functions of design decision 4: `OVERRIDE_KEYS`,
  `parseOverrides`, `withOverrides`, `setCommand`, `resetCommand`, `configSources` and
  `modeCommand`, with typed JSDoc, each listed in the index at the top. Then add unit tests to
  `tests/config.test.mjs`. They cover every scenario of the configuration delta:
  - panel value over the file; other keys keep the file's value; `dim: null` as the theme's veil;
  - out-of-range values and keys that are not one of the six, in `ignoredOverrides`;
  - broken JSON, and a file that is not an object;
  - `set` with each value type, `set "dim theme"`, refused values and unknown keys;
  - `reset`, and `mode` accepted and refused.

  Verify: `mise exec -- node --test tests/config.test.mjs` passes.
- [x] 1.2 Extend `formatConfig` so a top comment names the keys `overrides.json` sets, with
  their values and the `reset` command. Extend `defaultsDiff` and `defaultsCommand` so a key
  set from the panel is kept "by the panel", with `reset` as the undo. Add unit tests: the
  output still reads back to the file's configuration; it is unchanged without overrides; a
  fake epoch difference lists a panel key as kept. Verify:
  - `mise exec -- node --test tests/config.test.mjs tests/characters.test.mjs` passes;
  - `tools/make-config-docs.mjs` leaves `docs/ominous.example.jsonc` unchanged.
- [x] 1.3 In `docs/configuration.md`, document `overrides.json`, the per-key order (panel, then
  `ominous.json`, then the default), the `ignoredOverrides` and `sources` fields of `status`,
  and the new `config` comment. Verify: `mise exec -- node --test tests/docs.test.mjs` passes.

## 2. Service: overrides file, mode writer, commands, status

- [x] 2.1 In `Service.qml`:
  - add the `overrides.json` `FileView` with `atomicWrites` and the echo guard copied from
    `service.json` (design decision 4, with its `ponytail:` comment), and make it part of `ready`;
  - add `effectiveConfig` and split the call sites as design decision 4 lists them
    (`pickTime`, `claimDue`, `look`, `shownFor`, `statusSnapshot` and `status.config` on it;
    `resolveMode`, `resolveThemes`, `defaultsContext` and the `config` command on the file);
  - keep the timing and veil of the card on screen for `follow()` (`shownTiming`, laid over the
    current look by `Logic.followLook`), so a timing or veil changed in the panel waits for the next card and a mode
    switched with `M` stays; unit tests for `followLook` in `tests/payload.test.mjs`;
  - a missing or unreadable `overrides.json` still sets `overridesLoaded`, and a failed save
    only logs;
  - add `atomicWrites` to the service's `state.json` `FileView`, with the guard of design
    decision 5: skip only its own texts whose save is pending, apply the overlay's, and keep one
    read in flight (a change notice during a read drops its result and reads again).

  Verify: `mise exec -- tests/run.sh --unit` is green (lint included).
- [x] 2.2 Turn each `IpcHandler` function into a one-line call to a root-level function. Add
  `command(verb, spec)` (design decision 3) and the new commands `set`, `reset` and `mode`. Add
  `statusObject()` with the new fields `sources`, `ignoredOverrides`, `overrides`, `characters`,
  `calendars` and `joinHosts`; `status` prints it. Document `set`, `reset` and `mode` in
  `docs/usage.md`'s command list. Verify: `tests/docs.test.mjs` passes, since it requires every
  IPC command in `usage.md`.
- [x] 2.3 In `CLAUDE.md`'s layout notes: `state.json` is written by the overlay and the
  service, and `overrides.json` only by the service. Mention `BarWidget.qml` and
  `components/SettingsPanel.qml`. This is a project-rule file, edited inside this change. Verify
  by reading the diff.
- [x] 2.4 In `tests/live.sh`, save and restore `overrides.json` and `state.json` as it already
  does for `service.json`. Add these checks:
  - `set "leadSeconds 90"`: `status` shows 90 with source `panel`, and `config` shows the file's
    value plus the comment;
  - `reset "leadSeconds"`: the source goes back;
  - `set "dim theme"`, and a refused `set`, after which the file is unchanged;
  - `mode "professional"` and `mode` back to the user's value;
  - `status` holds no title.

  Tell the user first: the shell restarts, and a test card grabs the keyboard. Then run
  `mise exec -- tests/run.sh --live --restart`. All checks are green, the result line is
  recorded, and `status` shows `holdSeconds` 0.

## 3. Character emoji

- [x] 3.1 In `Logic.js` add `themeEmoji(raw)` and the strategy groups (🎲 for the random ones) and 👤
  (fallback), as in design decision 7. Add unit tests in `tests/themes.test.mjs`:
  - single emoji, ZWJ sequences and variation selectors are accepted;
  - text, markup, two emoji and over-long values are refused;
  - non-strings are refused.

  Verify: `mise exec -- node --test tests/themes.test.mjs` passes.
- [x] 3.2 Add an `emoji` output to `components/ThemeFile.qml`. In `Service.qml`, build one
  `ThemeFile` per catalog entry with a `Repeater` (ThemeFile is an Item), and fill `status.characters` with
  `{ name, emoji, source }`, the professional theme left out. Verify:
  `mise exec -- tests/run.sh --unit` is green, and `omarchy-shell ominous status` lists the
  characters after `omarchy restart shell`. Tell the user before the restart.
- [x] 3.3 Make `tools/draw-themes.py` write `emoji` for `marine` (🪖), `shiba` (🐕) and `boss`
  (👔), and rerun it. Add 💼 to `themes/classic.json` by hand. Add a test that every shipped
  theme has a valid emoji. Document the optional `emoji` field in `docs/custom-themes.md`. Add
  one line to the `ominous-theme` skill: a new character gets its `emoji` in
  `tools/draw-themes.py` and its entry in the glossary. Verify: `mise exec -- tests/run.sh
  --unit` is green, art check included.

## 4. The bar icon and the panel

- [x] 4.1 In `Logic.js` add `PANEL_ROWS` and `PANEL_TEXT` (design decision 6) and `panelModel(status, nowMs)`
  (design decision 2). Add unit tests in a new `tests/panel.test.mjs`:
  - the section order;
  - each row's value, source and reset offer;
  - the choices, with emoji, without the professional theme;
  - the pool, with the two-character floor;
  - the header with and without a next start;
  - the not-ready model;
  - calendar names through `cleanText` (U+202E, a line break, markup);
  - no title anywhere in the model.

  Verify: `mise exec -- node --test tests/panel.test.mjs` passes.
- [x] 4.2 Update `manifest.json` as in design decision 10. In `tests/packaging.test.mjs`, check
  the three kinds, their entry files and the `barWidget` metadata, and add `BarWidget.qml` to
  the files that must name the plugin ID. Verify: `omarchy plugin validate .` succeeds and
  `mise exec -- node --test tests/packaging.test.mjs` passes.
- [x] 4.3 Write `BarWidget.qml` and `components/SettingsPanel.qml` as in design decisions 1, 2,
  3 and 8:
  - `BarWidget.qml` extends `BarWidget`; the `md-bomb` icon with its tooltip in a `WidgetButton`;
  - a static `KeyboardPanel` child holding `SettingsPanel`, no `Loader`: header, the four
    sections from `PANEL_ROWS`, the reset per panel row, and "Test card" and "Open config";
  - the `serviceFor` path and the IPC fallback, both with argv-list processes only;
  - the not-ready state.

  Add both files to `tools/lint.sh` and to the QML lists of `tests/style.test.mjs`. Add style
  tests:
  - every `Text` in the panel is PlainText, elided and one line;
  - `SettingsPanel.qml` holds no UI string literal (all come from `PANEL_ROWS` and `PANEL_TEXT`);
  - no `Process` command is built from a string.

  Verify: `mise exec -- tests/run.sh --unit` is green.
- [x] 4.4 Look at the widget with `omarchy agent look plugin .`, which renders it without
  touching the running bar. Then, telling the user first, run `omarchy bar put
  io.github.tuland.ominous`. With the user, open the panel and check:
  - the section order;
  - a `set` from the panel shows in `status`;
  - "Test card" opens a card;
  - "Open config" opens the editor;
  - a reset returns the file's value.

  Then remove the icon again only if the user asks. Record the results.

  Result (2026-12-10): `look` renders the bomb in a bar strip; icon on the bar; with the user:
  section order, `set` 75 in `status`, Reset, Open config, and the calendars and join hosts menus
  (Choose, no ticks, a refused host, untick to remove) all as specified.
- [x] 4.5 Check the fallback path. Make the widget's service lookup return null through a
  temporary local edit that is never committed, change one setting, and check that `status`
  shows it with source `panel`. Revert the edit and verify with `git diff` that it is gone.
  Record the result.

  Result (2026-12-10): with `root.service = null`, the user set Card appears to 75 in the panel;
  `status` gave `75 panel` and overrides.json `{"leadSeconds":75}`. The file was restored from a
  copy (untracked, so checked by grep and the copy, not `git diff`); reset, shell restarted.
- [x] 4.6 Update the user docs:
  - `docs/usage.md`: a "Bar panel" section, citing the labels exactly;
  - `docs/configuration.md`: a "Panel" column with each key's label;
  - `README.md`: the icon, `omarchy bar put io.github.tuland.ominous` for existing installs,
    and the two cases of turning Ominous off.

  Verify: `mise exec -- node --test tests/docs.test.mjs` passes.
- [x] 4.7 Update the "Security" section of `docs/development.md`, adding rows for:
  - `overrides.json` as untrusted input;
  - the panel's text sinks;
  - the editor launch and the fallback `Process` calls (argv only).

  Verify: each row cites the test that enforces it, and `tests/docs.test.mjs` passes.

- [x] 4.8 Join hosts by difference (design decision 12) in `Logic.js`: `CONFIG_FIELDS` and
  `checkConfig` for `joinServicesRemove`, `joinHostsAdd`, `joinHostsRemove`; `resolveJoinHosts` (used by `look`); the three keys and
  `calendars` in `OVERRIDE_KEYS`; `setCommand` with the value as the rest of the argument and JSON
  lists; the overrides size cap measured for 64 hosts and 64 calendars. Unit tests for each.
  Verify: `mise exec -- tests/run.sh --unit` is green.
- [x] 4.9 Calendars from OmaCal: `Logic.CALENDARS_COMMAND` (fixed argv, `timeout`, `head -c`),
  `Logic.parseCalendars` (cleaned names, capped, deduplicated), the service's process on start
  and on the `calendars` command, `status.calendarList`. Unit tests with a hostile name.
- [x] 4.10 The panel: "Calendars" (All | Choose and a `MultiSelect`) and "Join hosts" (summary
  line, `MultiSelect` of `Logic.joinChoices`, an "Add host" field), saving through `set`
  (`Logic.joinDifferences`). Remove `complete`, its file and "+N more". Panel tests.
- [x] 4.11 Docs: `configuration.md` (the three keys, examples), `usage.md` (Bar panel), glossary,
  the Security rows (calendar names from OmaCal, typed hosts), the example config and schema
  regenerated, CHANGELOG. Live checks for `set` with a list and for the hosts in use.

## 5. Glossary and the rules that keep it

- [x] 5.1 Write `docs/glossary.md` (design decision 9) with the sections Card, Meetings, Modes
  and characters, Settings (label, key and command), Panel, Commands, and Retired terms. Link it
  from `README.md`. Replace the retired terms in `README.md` and the user docs (for example "the
  theme's menu scrim" and "0 skips the tense phase" in `docs/configuration.md`). Verify: `grep
  -inwE "sample|notification|scrim|skip|lead time" README.md docs/*.md` finds them only under the
  glossary's "Retired terms" and in `docs/development.md` / `docs/review-gates.md`, which are not
  user docs.
- [x] 5.2 Add the four glossary checks of design decision 9 to `tests/docs.test.mjs`. Verify:
  - they pass;
  - a temporary rename of one label in `PANEL_ROWS` makes them fail, naming it;
  - a temporary "lead time" in `docs/usage.md` makes them fail too;
  - both temporary edits are reverted, and `git diff` shows they are gone.
- [x] 5.3 Record the rules in the project files:
  - `openspec/config.yaml`, a `tasks` rule: a change that adds or renames a user-facing term
    updates `docs/glossary.md`;
  - `CLAUDE.md`: UI strings and docs use the terms of `docs/glossary.md`;
  - comments: the "Terms follow docs/glossary.md" line at the top of `Logic.js`, `Service.qml`,
    `Alert.qml` and `BarWidget.qml`, and the short notes where a code name differs from its term
    (`dim`, `menu.scrim`, `aside`, `leadSeconds`, `tenseSeconds`).

  `openspec/config.yaml` and `CLAUDE.md` are project-rule files, changed inside this change.
  Verify: `mise exec -- tests/run.sh --unit` is green.

## 6. Folded fix

- [x] 6.1 In `components/PhaseSprite.qml`, give the frame `Timer` an id and restart it in
  `reset()` (design decision 11). Verify: `mise exec -- tests/run.sh --unit` is green, the live
  checks open and close cards with the new code, and the review (8.1) reads the change. No
  screenshot: a still shot cannot show how long a frame lasts, and nothing the card draws changed.

  Result (2026-12-10): unit green; live 50/50 after the restart.

- [x] 6.2 Add the screenshot rule to the tasks rules of `openspec/config.yaml` (design decision
  13). Verify: `openspec instructions tasks --change bar-widget` shows it.

## 7. Integration

- [x] 7.1 Add the user-visible items under `## [Unreleased]` in `CHANGELOG.md`:
  - the bar icon and the panel;
  - `omarchy bar put io.github.tuland.ominous` for existing installs;
  - what removing the icon does: on a fresh install, dragging it off the bar or one
    `omarchy plugin disable` stops the alerts too; an install that had Ominous before keeps its
    older plugin record, so the drag or a first disable removes only the icon and a second
    disable stops the alerts;
  - the commands `set`, `reset` and `mode`;
  - the character emoji.

  Verify: `tests/packaging.test.mjs` passes.
- [x] 7.2 Tell the user first: the card grabs the keyboard for about a minute. Then run
  `mise exec -- tests/run.sh --restart --refresh`. Everything is green, the result line is
  recorded, every state file is restored, and `status` shows `holdSeconds` 0.

  Result (2026-12-10): unit 687/687, live 51/51 (the refresh check included); `holdSeconds` 0,
  overrides.json back to `{}`.

## 8. Review

- [x] 8.1 Run the code review and the security review of the change's diff (`git diff` plus new
  untracked files), read against the proposal, the specs, the design and the "Security" section
  of `docs/development.md`. The untrusted inputs are `overrides.json`, the theme `emoji` and the
  text the panel shows; the sinks are the `qs.Ui` controls, the `Process` argv lists and the
  editor launch.
  - Two Cursor reviewers start together in herdr, `diff-review` and `security-review`, each in
    its own pane, with their re-check rounds. A blocker, or a fix that rewrites a large part,
    gets a fresh full round.
  - The diff review also checks that the panel and IPC paths call the same functions, and that
    the call sites follow design decision 4 (`pickTime`, `claimDue`, `look`, `shownFor`,
    `statusSnapshot` and `status.config` on `effectiveConfig`; `resolveMode`, `resolveThemes`,
    `defaultsContext` and `config` on the file), with `follow()` keeping `shownTiming`.
  - Fix what holds, and take decisions to the user.

  Verify: neither verdict leaves a should-fix or a blocker.

  Result (2026-12-10): Cursor `diff-review` and `security-review` (grok-4.7-high), read-only
  commands only (git status/diff/log, a node check of `__proto__` assignment). Code review: 4
  should-fix and 1 nit, all fixed (added hosts over the base in the Join hosts menu, an empty IPC
  argument for `test` and `calendars`, "six keys" in the spec, the open card's mode and join hosts
  documented, `Logic.calendarKey`); closed after two re-check rounds. Security review: 4
  should-fix and 2 nits (caps on `set`, hosts, theme files and calendars; the map row; `ulimit -d`
  for the calendar list) fixed; the combining-mark nit is left as is, by decision. Unit 693/693,
  live 50/50 after the fixes.

## Workflow follow-up

- Archive the change, and say whether 0.4.0 is due: it still waits for the docs and images change.
