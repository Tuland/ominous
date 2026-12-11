# Tasks

## 1. Writing files from the save (spike, decides design decisions 3 and 4)

- [x] 1.1 In the scratchpad, never in `~/.config`: a minimal Quickshell file with `FileView`s
  using `atomicWrites`, `blockWrites` and `blockAllReads`. Record:
  - whether a write to a path that is a symbolic link keeps the link and writes its target;
  - whether a write to a link on the backup path replaces the link or follows it;
  - whether a write to a link whose target does not exist creates the target, for an absolute
    and for a relative link (created beside the link, not in the shell's working folder);
  - whether `setText` with `blockWrites` (and `waitForJob()`) returns only after the write, and
    whether a failed write (a read-only folder) signals `saveFailed` before it returns.
  Verify: the results, with the commands and their output, are written under decisions 3 and 4
  in `design.md`, and each decision says which branch the code takes.

## 2. The save and the reset (Logic)

- [x] 2.1 `Logic.saveDocument` (design decision 1). Unit tests: a panel value; a key the file
  lacks at its default stays absent; the file's `leadSeconds` 120 set back to 60 writes 60; a
  service turned off saved as `joinServicesRemove`, no `joinHosts` added; the file's own
  `joinHosts` kept as is; a saved mode and character; an epoch 1 user with no choice writes no
  `mode` or `themes`; an unknown key with its value; an empty file. Verify:
  `mise exec -- tests/run.sh --unit` is green.
- [x] 2.2 `Logic.savedConfigText` and `Logic.saveRefusal` (design decisions 1 and 2). Unit tests:
  the text parses back through `parseConfig` to the same config; two saves of the same values
  give the same text; each refusal and its reason. Verify: unit run green.
- [x] 2.3 `Logic.settingsDiff` and `Logic.inUseConfig` (design decision 2) and the round trip: for panel values, saved
  mode and themes, at epoch 1 and epoch 2, the saved text read back with that epoch and nothing
  else saved gives the config in use. Unit tests for both. Verify: unit run green.
- [x] 2.4 `Logic.resetCommand("all", ...)` (design decision 5) and the usage text naming `all`.
  Unit tests: `all` clears every value; a key still resets alone. Verify: unit run green.
- [x] 2.5 `Logic.HELP_TEXT` (design decision 9). A unit test that it names `status`, `config`,
  `save`, `mode`, `theme`, `set`, `reset` and `test`, and no meeting field. Verify: unit run green.

## 3. The service

- [x] 3.1 `cmdSave` in `Service.qml` (design decisions 3 and 4, as task 1.1 settled them): its two
  blocking `FileView`s, read and compare with `configText`, `saveRefusal`, backup, write, read
  back with the epoch and compare, restore on a difference or a failed write, `loadConfig` on
  every text the save puts on disk, the watcher reading through a `ReadGate`, then
  `clearSaved()`; the asynchronous form only if task 1.1 requires it. Reached through
  `command("save", "")` and an IPC `save()`. Verify: `mise exec -- tools/lint.sh` is clean.
- [x] 3.2 `clearSaved()` (design decision 5: memory first, guarded, the guard on `themes.json`),
  used by `cmdSave` and by `reset "all"` in `cmdReset`; the IPC `help()`. The check in
  `tests/docs.test.mjs` that every command `Logic.HELP_TEXT` names is an IPC function. Verify:
  lint clean, unit run green; a temporary unknown command in the help text makes the check fail,
  and is reverted.
- [x] 3.3 Live checks in `tests/live.sh`, each backing up and restoring `ominous.json`,
  `overrides.json`, `state.json` and `themes.json`, and checking they are restored: `save` moves
  a `set` value into the file and `status` then shows its source as `ominous.json`; `save`
  refuses a file with an out-of-range value, and a file changed on disk since read, writing no
  backup and no file; `reset "all"` clears a `set` value and a saved mode and leaves the pin;
  `help` answers. Tell the user before running: the checks rewrite these files for a few
  seconds. Verify: `mise exec -- tests/run.sh --live --restart` is green.

## 4. The panel

- [x] 4.1 `Logic.PANEL_ALWAYS`, the `always` mark, section titles dropped from the closed view
  when they have no always-visible row, and `moreHint` in `panelModel` (design decision 6); the
  new `PANEL_TEXT` strings (the line about the file, "More settings", the hint, the three
  buttons, the two confirmations); "Back from another monitor at start" with its tooltip, and
  a tooltip on every row. Panel unit tests: the always
  rows with and without a strategy; no Card title when closed; the hint for a hidden "Turns
  tense", for Webex turned off in Join hosts and for a pool exclusion, none otherwise. Verify:
  unit run green.
- [x] 4.2 `components/SettingsPanel.qml` (design decisions 6 and 7): the line under the header,
  the panel as `focusTarget` with its own `Keys` handler (design decision 6), the "More settings" expander (`moreOpen`, reset in
  `forget()`, hidden rows not created), the three buttons inside it, the reply line under the line about
  the file, one `ConfirmDialog` laid over the panel with keys sent to `handleKey`.
  `tests/style.test.mjs` also checks `message` (the dialogs' text) for literals. `BarWidget.send()` keeps
  the reply on both paths. Verify: lint clean and unit run green (`tests/style.test.mjs`: no
  string of its own in `SettingsPanel.qml`); with the user, the panel closed and open, by mouse
  and keyboard, the focus never on a hidden row, `Esc` on a dialog cancels it and leaves the
  panel open, `Enter` confirms.
- [x] 4.3 `BarWidget.qml`: the terminal launch (`execDetached`, a fixed argument list) of design
  decision 8, from a `terminalCommands()` signal of the panel. Verify: `tests/style.test.mjs`
  (argument lists only) passes; pressing the button opens the floating terminal on the cheat
  sheet, with a prompt under it.
- [x] 4.4 Read the new wording with the user in the open panel (design decision 10), apply their
  changes, and update the spec scenarios that quote the texts. Verify: the user approves the
  labels, the tooltips, the line, the hint, the confirmations and the replies.

## 5. Docs and rules

- [x] 5.1 `docs/configuration.md`: a "Where settings live" section (file, panel, saved mode and
  character, pool), saving to the file and its backup, `reset "all"`; the sentence "Ominous
  never writes `ominous.json` itself" and the "never in `ominous.json`" of "Settings from the
  panel" rewritten, and its table of files updated. `docs/usage.md`: the panel's new layout and
  buttons, `save`, `help`. `README.md`: the line on never writing the configuration. Verify:
  `tests/docs.test.mjs` passes (keys, commands, links).
- [x] 5.2 `docs/glossary.md`: "More settings", "Save to config file", "Reset settings",
  "Terminal commands", "Back from another monitor at start", and "Come back when it starts"
  under "Retired terms"; the panel's sections described with the expander. In
  `tests/docs.test.mjs`, add "Come back when it starts" to the retired terms, and check the
  panel's button labels and the line under the header from `PANEL_TEXT`, not only `PANEL_ROWS`.
  Verify: the docs tests pass; a temporary "Come back when it starts" in `docs/usage.md` makes
  them fail, and is reverted.
- [x] 5.3 `docs/development.md`, "Security": a map row for the save (sources `ominous.json`,
  `overrides.json`, `state.json`, `themes.json`; sinks `ominous.json` and its backup; the
  refusals, the read-back with the epoch, the link handling) and the terminal argument list in
  the panel commands row. `CLAUDE.md`: the layout note on `ominous.json` ("never written")
  rewritten for the save; the same note in the comment above the state file in `Alert.qml`.
  `CLAUDE.md` and the Security section are project rule files, changed in this change. Verify:
  unit run green; `grep -n "never touched\|never written\|never writes" README.md CLAUDE.md docs/*.md Alert.qml Service.qml Logic.js`
  finds no stale claim about `ominous.json` (the release notes in `CHANGELOG.md` and the specs'
  "The user's file is never touched", still true of `set`, stay).
- [x] 5.4 `CHANGELOG.md` under `## [Unreleased]`: the save, the reset, the shorter panel, the
  terminal commands. Verify: the entries use the panel labels of the glossary.

## 6. Integration

- [x] 6.1 Full checks: `mise exec -- tests/run.sh --restart`. Verify: green, one line in
  `tests/results.log`.

## 7. Review

- [x] 7.1 Run the code review and the security review of the change's diff (`git diff` plus new
  untracked files), read against the proposal, the specs, the design and the "Security" section
  of `docs/development.md`. The untrusted inputs are `ominous.json`, `overrides.json`,
  `state.json` and `themes.json`; the sinks are `ominous.json`, its backup and the terminal
  launch.
  - Two Cursor reviewers start together in herdr, `diff-review` and `security-review`, each in
    its own pane, with their re-check rounds. A blocker, or a fix that rewrites a large part,
    gets a fresh full round.
  - The diff review also checks that the panel and the IPC reach the same `cmdSave` and
    `cmdReset`, that nothing is cleared before the read-back passes, and that no write happens
    after a refusal.
  - Fix what holds, and take decisions to the user.

  Verify: neither verdict leaves a should-fix or a blocker.

## Workflow follow-up

- Archive the change (the changelog entries are task 5.4, not repeated here), and say whether
  0.4.0 is due: it still waits for the docs and images change.
