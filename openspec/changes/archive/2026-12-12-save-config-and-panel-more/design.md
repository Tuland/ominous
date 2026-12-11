# Design

## Context

See proposal.md for why. The relevant state today:

- `ominous.json` is read by a watched `FileView` in `Service.qml`, which keeps its text in
  `configText`. `Logic.parseConfig(text, epoch)` strips comments (`stripJsonc`) and checks it
  (`checkConfig`): the config, `ignored` (refused values), `setKeys`. Unknown keys keep only
  their names. Without an epoch it uses the latest defaults (epoch 2: playful, `shuffle`); epoch
  1 has professional and `marine` (`EPOCH_DEFAULTS`).
- The panel's values sit in `overrides.json`, the mode in `state.json` (the overlay writes it
  too), the theme choice in `themes.json`, the pool, pin and epoch in `service.json`. The service
  writes the first three with `FileView` and `atomicWrites: true`. `saveMode` always writes a
  mode; `themes.json`'s `onLoaded` has no guard against a read that started before a write.
- `Logic.withOverrides` and `Logic.resolveThemes` layer them; `configSources` names the source
  of each key. The Join hosts row has no single source: it is `resettable` over its three keys.
- `BarWidget.send()` drops what a command replies: the service path ignores `command()`'s
  return value, and the IPC process reads no stdout.
- The panel model is `Logic.panelModel(status)`; `SettingsPanel.qml` draws it with `qs.Ui`
  controls, and the model is rebuilt on every 5 s status tick. The panel has no key catcher of
  its own: keys go to the focused control. Omarchy's own panels put their content in a
  `PanelKeyCatcher` given to `KeyboardPanel` as `focusTarget`, and the clipboard panel calls
  `ConfirmDialog.handleKey` from it.
- `bar-widget` decision 4 ruled out writing `ominous.json`, and decision 12 records two reviews
  against it. Both weighed the plugin writing the file on every panel change. A design review of
  this change (Cursor, 2026-12-11) found their objections do not hold for one explicit save, and
  that the earlier plan of printing the effective config with `config` would have frozen
  `joinHosts` and the epoch defaults into the file. `config` stays as it is.

## Goals / Non-Goals

**Goals:**
- Every decision of the save and of the reset in `Logic.js`, as pure functions with unit tests.
- One save function, reached from the panel and the IPC alike, whose reply both show.
- The settings in use are the same before and after a save, checked, not assumed.

**Non-Goals:**
- Keeping the user's own comments in `ominous.json` across a save: they stay in the backup.
- Moving the pool, pins or exclusions into `ominous.json`: they have no key there.
- Merging an editor's unsaved buffer: the save refuses a file that changed, and the
  confirmation tells the user to close the editor.
- A clipboard button: `omarchy-shell ominous config` already prints the file layer, and the
  saved file itself can be copied.
- Translations. Omarchy's plugin guide asks for `i18n/` catalogs; the whole plugin is English
  by project rule, and these strings follow the rest in `PANEL_TEXT`.

## Decisions

### 1. The saved document is built from the file's own object
`Logic.saveDocument(text, fileConfig, inUse)` takes `configText`, reads its object
(`stripJsonc`, then `JSON.parse`; an empty file is `{}`), and returns `{ object, changed }`.
`fileConfig` is `parseConfig(text, epoch).config`, so the epoch's defaults are already in it;
`inUse` is `Logic.inUseConfig(config, overrides, state, themes)`, the panel's values with the
mode and themes in use:
- start from the file's object, so the file's keys, unknown keys included, keep their values and
  order;
- for each key of `OVERRIDE_KEYS`, plus `mode` and the two `themes` modes, compare the value in
  use with what the file and the epoch's default give. When they differ, write the value in use,
  even when it equals the default (the file's `leadSeconds` 120 set back to 60 in the panel
  writes 60). When they agree, leave the key as the file has it, or absent;
- never add `joinHosts`, and never rewrite one the file has: the three difference keys carry the
  panel's join-host choices, as `joinDifferences` computes them;
- `themes` is merged per mode into the file's object.

`Logic.savedConfigText(object)` is `JSON.stringify(object, null, 2)` under a header comment that
names the save and the backup, with no date, so two saves of the same values give the same
text. Alternative: reuse `formatConfig`. Rejected: it prints every key, `joinHosts` with the
full default list among them, which ends the join-host differences and the epoch defaults.

### 2. Refusal first, comparison with the user's epoch
`Logic.saveRefusal(parsed)` returns the reason to refuse, or "": a parse error, a non-empty
`ignored`, a file that is not an object. The save calls it before any write.
`Logic.settingsDiff(a, b)` lists the keys that differ between two configs in use (`inUseConfig`):
the join hosts through `resolveJoinHosts`, every other key by value; empty means the same. The
read-back parses the written text with **the service's epoch** (`parseConfig(text, epoch)`),
with no overrides and no saved mode or themes, and compares it with the config in use before
the save. A user on epoch 1 who never chose a mode then keeps professional and `marine` absent
from the file, and the comparison passes.

### 3. One synchronous save
The save runs in one call, so its reply is the real outcome and nothing can interleave with it.
It uses one `FileView` of its own, not the watched one, for `ominous.json` and the backup in
turn, with `blockAllReads`, `blockWrites` and `atomicWrites` (`waitForJob()` after each
write). The files are a few KiB; the shell's thread blocks for that long. Order:
1. Read `ominous.json` again; a text different from `configText` refuses ("changed since read:
   try again").
2. `saveRefusal`; a reason refuses. Nothing is written in either case.
3. Write the old text to `ominous.json.bak`. No old file, no backup.
4. Write the new text to `ominous.json` (decision 4 for a link).
5. Read it back and compare (decision 2). On a difference, write the old text back, or `{}`
   when there was no file (which gives the same settings as no file), load that text, and stop.
6. Load the text read back into the service (`loadConfig`), so the config in use is the new
   file's before anything is cleared.
7. Clear the saved values (decision 5).

Every text the save puts on disk, the new one or the old one restored, is loaded with
`loadConfig` once on disk. The watched `FileView` reads one at a time through a `ReadGate`, as
`state.json` already did: a change notice during a read marks it stale and the file is read
again, so a read that started before the save's write never has the last word, and a real edit
(even back to the old text, as from `ominous.json.bak`) is applied. `themes.json` goes through
one too. (Found in review: a first form, which compared texts, either let a late read win or
would have skipped a restore from the backup.)

A write that fails (`saveFailed`) at any step stops there with the reason. A failed atomic write
leaves the old file as it was (measured below), so step 4 needs no restore; a failed restore in
step 5 says the old file is in the backup. When nothing differs from what the file gives, the
save writes nothing, no backup either, and only clears the saved values. The clears of decision
5 block too (`blockWrites` bound to a `clearing` flag on the three state files' `FileView`s), so a
failed clear is known before the reply.

Measured in task 1.1 (Quickshell 0.3.2, a scratch `shell.qml` run with `qs -p`, files in the
scratchpad): with `blockWrites`, `setText` returns only after the write. `saved` had already
fired when it returned, the file read back at once held the new text, and `waitForJob()` then
returned `false` (no job left). A write into a read-only folder fired `saveFailed` ("An unknown
error has occurred") before `setText` returned and left the old file as it was. **The code takes
the synchronous branch**: a flag set in `onSaveFailed` is read right after `setText`; no
`onSaved` steps, no `saving` flag, no `lastSave`.

The panel and the IPC both call `cmdSave`: `command("save", "")` and an IPC `save()` with no
argument.

### 4. Writing through a link
Measured in task 1.1 (same run): `atomicWrites` follows a symbolic link. A write to an absolute
link and to a relative link kept the link and wrote its target; a link whose target did not
exist, absolute or relative, created the target where the link points (beside the link for the
relative one; the shell's working folder stayed empty); a write to a link at a backup path
(`*.json.bak`) also followed it; a target with mode 600 kept it. **The code writes the path the
user knows** (`ominous.json`), and the save stays one synchronous call: no `realpath`, no
`Process`. A link whose target does not exist is read as no file, and the save creates the
target, as an editor would.

The backup is written at `ominous.json.bak` beside that path. A link the user placed there is
followed, as measured: only the same user can place one, and it only redirects their own backup.
`ponytail:` no link check on the backup; add one if a real setup needs it.

### 5. Clearing the saved values
`Service.clearSaved()` writes `{}` to `overrides.json`, `state.json` and `themes.json`, memory
first, through the same guarded path as `saveOverrides` and `saveMode` (a pending-write list that
a late read cannot undo), and gives `themes.json` the guard `state.json` already has. A clear
that fails is named in the reply. `reset "all"` (`Logic.resetCommand("all", ...)` returns
`{ ok, all: true, values: {} }`; no key is called `all`, and `reset(spec)` keeps one argument)
calls the same `clearSaved()` and reports the same way.

### 6. The panel model marks rows, the panel keeps the open state
`Logic.PANEL_ALWAYS` lists the always-visible row keys. `panelModel` marks each row `always`,
drops a section's title from the closed view when it has no always-visible row, and gives
`moreHint`: a short text when a hidden row is `resettable` or one of its keys has the source
`panel` (so Join hosts counts), or the pool has an exclusion; else "". `SettingsPanel.qml` keeps
`moreOpen` as its own property, set back to false in `forget()`, which `BarWidget` calls when
the panel opens: the model is replaced on every status tick, so a flag in it would be lost.
Hidden rows are not created. Opening changes only `implicitHeight`; `KeyboardPanel` already
animates the height.

Keys: `SettingsPanel` itself is the `KeyboardPanel`'s `focusTarget`, with a `Keys` handler
before its children. Not a `PanelKeyCatcher`: it takes the arrows, `Enter` and `Space` before
the controls, which here handle their own keys and move with `Tab`. The confirmation is one
`qs.Ui` `ConfirmDialog` laid over the panel (`anchors.fill`, above the rows), its text and
buttons for save or reset; while it is open the handler sends every key to its `handleKey`, so
`Esc` cancels the dialog and does not close the panel. Texts in `PANEL_TEXT`. What a row does is
the tooltip of its name (`PanelToolTip`), no longer a caption line under it.

Found in the walkthrough with the user (task 4.2): the open panel was taller than the screen.
`KeyboardPanel` caps the height at `Style.space(720)` and the content scrolls in a `Flickable`
(`WheelScroll`), with the scroll bar always shown while it scrolls, a fade (`EdgeMist`) at the
bottom while more is below, and a scroll that brings "More settings" to the top as it opens.
Tooltips are one `Tip` component (wrapped at 320 px) on names, lines and every action button
(`TipButton`, through the Button's `hovered`). The pool is a `MultiSelect` of ticks, as
Calendars and Join hosts, labelled "Picked from" with a count (`Logic.poolCommands`: include
first, then exclude, nothing below two).
The confirmation covers the part of the panel on screen (`viewTop` / `viewHeight` from the
scroll view), not the whole content, so it is centered where the user looks; tooltips stay
inside the panel's window (`margins`) and hide while it is open.

### 7. The panel shows the reply
`BarWidget.send()` keeps the reply: the return value of `command()` on the service path, the
command's stdout (`StdioCollector`, capped like `status`) on the IPC path. `SettingsPanel` shows
the last reply of `save` and `reset "all"` as one plain line under the line about the file,
outside "More settings", so closing the expander does not hide a refusal. It is cleared when the
panel opens.

### 8. The terminal is a fixed argument list
`BarWidget.qml` starts, with `Quickshell.execDetached` and an argument list as "Open config" does,
`["omarchy-launch-floating-terminal-with-presentation", "omarchy-shell", "ominous", "help;", "exec", "bash"]`.
Not `bar.run(string)`: that is `bash -lc` on a string (`Util.execDetached`), which the project
does not allow, and it does not exist on a replacement bar. Omarchy's plugin guide shows
`bar.run`; the argument list is the stricter form of the same launch. The launcher joins its
arguments into a `bash -c` line, `omarchy-shell ominous help; exec bash`: the list, then an
interactive shell in the same window to try the commands (its "Done" prompt would close the
window on the first key). The fixed tokens hold nothing to expand. A row in the security map records it.

### 9. The help text is data
`Logic.HELP_TEXT` holds the cheat sheet; `help()` returns it and reads nothing. `docs.test.mjs`
checks that every command it names is an IPC function, once the handlers exist (task 3.2).

### 10. Wording
The new labels, the line under the header, the hint, the confirmations and "Back from another
monitor at start" are drafts until the user reads them in the panel (task 4.4), which also
updates the spec scenarios that quote them. The glossary gains the new terms and retires "Come
back when it starts".

## Risks / Trade-offs

- [An editor holding the old text saves after the save] → the save refuses a file changed since
  read, and the confirmation says to close the file without saving; a later editor save still
  wins, and the backup holds the pre-save text, not the saved choices.
- [The user's comments are lost from `ominous.json`] → kept in `ominous.json.bak`, said in the
  confirmation; a second save replaces that backup.
- [A `joinHosts` with the full list slips into the document and still reads back the same] →
  the read-back cannot see it; unit tests of `saveDocument` pin that no `joinHosts` is added.
- [The shell's thread blocks during the save] → a few KiB, once, on a click.
- [A clear that fails part way leaves a saved theme winning over the file] → each clear is
  reported in the reply.
- [A link at `ominous.json.bak` redirects the backup] → followed, as measured in task 1.1 (decision
  4); only the user can place it, and it writes only where the user pointed it.
- [The marketplace's security bot flags a plugin writing in `~/.config`] → its checks run on the
  0.4.0 commit before the [Verify] request (moved out of this change: they need a commit and a
  GitHub token). Omarchy's built-in plugins write only under `~/.local/state`; the explicit,
  confirmed save is the difference.

## Migration Plan

Nothing to migrate: existing `overrides.json`, `state.json` and `themes.json` keep working, and
nothing moves until the user saves.
