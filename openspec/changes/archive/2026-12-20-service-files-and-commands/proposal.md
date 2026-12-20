# Proposal

## Why

The service stops following `state.json` and `themes.json` after it writes them itself.
Measured on 2026-12-20, in a separate Quickshell instance and then on a real session: after
`mode "professional"`, three writes of `state.json` from outside over 10 seconds never reached
the service, and `status` kept the old mode until the shell restarted. So after a mode or theme
chosen from the panel, from `mode` or from `theme`, a later `M` on the card, or a hand edit,
is ignored. The bar panel's "Last choice wins" scenario (`alert-themes`) fails today. The same
code also reads its files without a common size cap, skips its own echoes in two different
ways, and spreads the rules of its commands over two registries and thirteen guard pairs: the
files and commands of `Service.qml` are where change B of 0.5.0 applies one rule in one place.

## What Changes

- **Fix:** each file the service watches (`ominous.json`, `state.json`, `themes.json`,
  `overrides.json`, `service.json`) is read through one read at a time, by a view that only
  reads; the service's own writes go through a separate writer. After any change, by the
  service, the card or a hand edit, the service applies the newest text on disk. A text is
  skipped only while it is one of the service's own saves still on its way; a hand edit back to
  an earlier text is applied once that save has ended (today it can be skipped for the last
  eight texts written). Known limit: a hand edit of exactly that text while the save is still
  on its way is skipped as its echo, until the next change to the file (design, Risks).
- **Size caps on every file read**, checked before parsing: `ominous.json` at 1 MiB (the bound
  the save already uses), `state.json` and `themes.json` at 64 KiB, as `overrides.json` and
  `service.json` already are. A file over its cap is read as an unreadable one: the defaults
  with a reported error for `ominous.json`, no saved mode, no saved theme choice.
- **One command table** in `Logic.js`: each command, whether the panel may send it, whether a
  demo refuses it, and whether it waits until the service is ready. The demo's refused list is
  derived from it; the service checks a command through one guard instead of thirteen copies;
  a test ties the table to the IPC handler and to the panel's commands. `hold` and `demo` stay
  usable before the service is ready, as a written exception (they act only in memory).
- **One builder** for the two OmaCal commands (agenda and calendars); the calendars' 10 s
  deadline becomes a named constant; the calendar list's size check counts UTF-8 bytes, as the
  agenda's does. The commands run stay byte-for-byte the same.
- **Decisions out of QML**, each a pure function in `Logic.js` with a test: what the calendar
  menu saves (no tick left saves nothing), when a card set aside comes back, the test card's
  meeting, and when a panel row shows its value beside its label.
- **One rotation pool rule:** the characters the service lists and the pool the panel shows use
  the same name check as the rotation; the refusal chain shared by `pin` and `exclude` lives in
  one helper, each command keeping its own words. The character shown on a test card comes from
  the theme the slot picked, not from parsing its error text.
- **Tidying:** unused panel strings removed; the `ready` comment says which commands wait.
- No new key, command, file or panel row.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `configuration`: a new requirement, "Saved files followed after every change": the service
  applies the newest content of its state files after any write, its own included, and a hand
  edit back to an earlier text once no save of it is on its way (a known limit meanwhile).
- `untrusted-input`: a new requirement, "Files read within a size cap": each file the service
  reads has a cap checked before parsing, and a file over it is read as unreadable; and "The
  calendar list's cap counts bytes", as the agenda's does.

## Impact

- `Service.qml`: the five watched `FileView`s and their writers, `ReadGate`, the echo lists,
  the `cmd*` guards, `command()`, `characterList`, `shownName`, `cmdTest`.
- `Alert.qml`: the return of a card set aside; its own writer of `state.json` is unchanged.
- `components/SettingsPanel.qml`: the calendar menu's save and the row label.
- `Logic.js`: `COMMANDS`, `DEMO_REFUSED`, `demoRefuses`, `omacalCommand`, `AGENDA_COMMAND`,
  `CALENDARS_COMMAND`, `parseCalendars`, `parseConfig`, `savedMode`, `parseThemeOverrides`,
  `saveRefusal`, new size constants, `calendarsCommand`, a return-from-aside predicate,
  `testPayload`, `pickTheme`, `nextCommand`, `excludeCommand`, `panelModel`, `PANEL_TEXT`, and
  the new helpers named in design.md (`isOwnEcho`, `parseThemeText`, `commandOf`,
  `commandRefusal`, `characterChoices`, `poolRefusal`, `shownCharacter`).
- Tests: unit tests for every new function, invariant tests (command table, size caps), a style
  test for the watched views, and the live checks of task 1.1, which fail today (a mode or theme
  saved by the service, then its file written from outside; `M` after `mode`; hand edits back
  to an earlier text).
- Docs: `docs/contributing/security.md` (file rows, the OmaCal command rows, panel commands),
  `CHANGELOG.md` (Fixed).
