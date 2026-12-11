# Proposal

## Why

Settings chosen in the bar panel live in `~/.local/state/ominous/` (`overrides.json`,
`state.json`, `themes.json`), so `ominous.json` stays almost empty. "Open config" then opens a
near-empty file, users think it mirrors the panel, and nobody learns what can go in it. The
panel has also grown to twelve rows in four sections, most of them set once. Both need fixing
before 0.4.0, the release that makes Ominous easy to pick up.

## What Changes

- **Save to config file.** A panel button, behind a confirmation, and the matching IPC command
  move the panel's choices into `ominous.json`:
  - it first copies the current file to `ominous.json.bak`;
  - it writes only the choices that change something compared with the file and the defaults,
    even a choice that puts a key back to its default. A key the file lacks and that is still
    at its default stays absent, so a later version's new defaults still arrive. Join hosts
    stay as the three difference keys, never a full `joinHosts`;
  - it refuses when `ominous.json` does not parse, holds values that were ignored as invalid,
    or changed since Ominous read it;
  - it writes through a symbolic link when `ominous.json` is one, and never replaces the link;
  - it reads the written file back, and only when that gives the same settings does it clear
    the panel's choices and the saved mode and character;
  - the confirmation says: the old file is kept as `ominous.json.bak`, the only copy of its
    comments, replaced by the next save; close the file in an editor without saving; the mode
    chosen on the card moves into the file and stays in use; the character pool stays;
  - the panel shows what the save did, or why it wrote nothing.
  **BREAKING (rule):** Ominous no longer "never writes `ominous.json`". It writes the file only
  on this explicit request.
- **Reset settings.** A panel button, behind a confirmation, and `reset "all"` clear the same
  set that Save moves: the panel's choices, the saved mode and the saved characters. Everything
  then comes from `ominous.json` or the defaults. The character pool, pins and exclusions
  (`service.json`) stay.
- **Terminal commands.** A panel button opens Omarchy's floating terminal on a new `help`
  command: a fixed cheat sheet of the useful `omarchy-shell ominous` commands. It is started
  with a fixed list of arguments, through no shell.
- **A shorter panel.** Always visible: Only meetings with a link, Calendars, Mode, Playful
  character, Next character (with a strategy) and Card appears, in their sections. One "More
  settings" expander at the bottom holds the other rows, under their section titles, and the
  three actions above. It shows a hint when a hidden row holds a panel choice or the pool has
  exclusions. "Test card" and "Open config" stay outside it.
- **What `ominous.json` is.** A fixed line under the header says that panel choices cover the
  file until they are saved. "Come back when it starts" gets a label that names the monitor,
  and the rows get tooltips where the label alone is not enough, as does every action button
  ("Test card" says its meeting is always one minute away). The pool becomes "Picked from", a
  menu of ticks with a count, as Calendars, so it stays one line however many characters
  there are. The open panel scrolls past a set height. The docs gain a section on
  where settings live, and the glossary the new terms.
- `config` is unchanged: it still prints the file layer, with the panel's keys named in a
  comment at the top.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `bar-panel`: the panel's layout (always-visible rows, "More settings", the line about the
  file), the Save to config file, Reset settings and Terminal commands buttons, the `help`
  command, the label of "Come back when it starts", and "Open config" no longer promising that
  Ominous never writes the file.
- `configuration`: `ominous.json` written on an explicit save, with its checks, backup and
  read-back; `reset "all"`; "Settings saved from the panel" no longer saying the file is never
  touched.
- `untrusted-input`: the panel starts the floating terminal with a fixed list of arguments,
  through no shell.

## Impact

- Code: `Logic.js` (the saved document, the reset of everything, the help text, the panel model
  with its hidden rows and hint), `Service.qml` (the save, the reset, the `help` command),
  `components/SettingsPanel.qml` (the expander, the confirmations, the new buttons),
  `BarWidget.qml` (the terminal process).
- Files: `~/.config/omarchy/ominous.json` and `ominous.json.bak` written on request;
  `overrides.json`, `state.json` and `themes.json` cleared on save or reset.
- Docs: `docs/configuration.md` (where settings live, saving), `docs/usage.md` (commands),
  `docs/glossary.md`, `docs/development.md` (security map), `README.md` and `CLAUDE.md`, which
  today say Ominous never writes `ominous.json`. `CLAUDE.md` holds project rules.
- Tests: unit tests for every new `Logic.js` function, `tests/docs.test.mjs` for the new terms
  and commands, live checks for the save and the reset.
- Release: the marketplace's bots are run locally on the save code before 0.4.0.
