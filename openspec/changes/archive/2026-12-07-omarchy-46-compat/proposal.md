# Proposal

## Why

Omarchy 4.6 (shell 4.6.0, Qt 6.12.1, Quickshell 0.3.2) broke none of the shell APIs Ominous
uses, but checking Ominous against it turned up bugs that were already there and that 4.6 makes
more likely:

- The 4.6 shell rebuilds plugin instances on `reloadPlugins`, which every marketplace update
  now runs (`omarchy-plugin-update`); saving a plugin file rebuilds nothing (task 2.3). A Service instance destroyed while
  its `mkdir -p` runs gets `onExited` with `root` null and logs
  `TypeError: Value is null and could not be converted to an object` (`Service.qml:197`, seen
  twice in the journal on 2026-12-05). The same can happen to any `Process` or `FileView`
  callback.
- The journal shows `theme "marine" is not valid JSON or cannot be read` shortly after some
  shell starts. Measured (task 3.1): every one comes from `tests/live.sh`, which writes a broken
  user `marine.json` on purpose about 25 s before its run ends; plain starts and plugin reloads
  log none. Not a bug, nothing to change.
- 4.6 rewrote the shell's own overlay window for monitor changes: it remaps when the compositor
  closes the layer surface of a removed output, and it ignores Quickshell's placeholder screen
  (`FALLBACK`, or one with no name or no size) listed when no real output is left. `Alert.qml`
  follows the 4.5 pattern and has neither.
- `docs/usage.md` ("Limits") says that an alert fired while the screen is locked is waiting when
  the user unlocks, as long as the meeting has not ended. Checked live on 4.6 (task 1.1): the card
  is there, but its one-second input guard ran out under the lock, so an Enter 100 ms after the
  unlock joined the meeting. Not a 4.6 regression: the guard only ever started when the card
  appeared.

## What Changes

- **Callbacks of a destroyed instance do nothing.** Every `Process` and `FileView` callback in
  the shipped QML that touches the component's root (`onExited`, `onLoaded`, `onLoadFailed`,
  `onSaveFailed`) returns at once when the root is gone; a unit test checks them all.
- **The card never picks a placeholder screen**, neither for a new card nor when following
  monitors, even when the placeholder has the focus. The card keeps choosing its monitor itself
  (the planned second-monitor change needs that).
- **The input guard restarts when the card gets the keyboard back**, as at an unlock: a key
  pressed right after unlocking never joins or dismisses a card that opened under the lock. It
  needs no lock state, so it works on 4.5 too.
- **The mode switch reads on light themes**: at rest it shows at 0.65 opacity instead of 0.45,
  so its knob keeps about 3:1 contrast against the card (the 4.6 theme check measured 2.3:1 under
  Catppuccin Latte); it stays quieter than the rest of the card and full under the pointer.
- **Docs:** `docs/development.md` names `omarchy-shell shell reloadPlugins` (new in 4.6) next to
  `rescanPlugins` and `omarchy restart shell`, and states the compatibility stance.
- **Compatibility stance**, written in the design: target the current Omarchy release, use any
  newer shell API only after checking that it exists, and fall back to the old behavior on an
  older release. Nothing in this change needs 4.6.
- **4.6 check results** (the T2.4 list): unit, art and lint checks, the live run across an
  agenda refresh, the theme check under a light and a dark theme (4.6 redrew the shell's
  `ToggleSwitch`, used by the mode switch), `status`, and the shape of `omacal agenda --json`.

Noted, not changed: `FileView.reload()` can keep a replaced file's old text (4.6 shell added
`WatchedFile` for itself; using it would require 4.6); two `IpcHandler`s with target `ominous`
may coexist for a moment during a reload (never seen in the journal); a reload inside an alert
window shows the card again, as `omarchy restart shell` already did; mixed-scale monitors may
show a first frame at the wrong scale; 4.6's `shell.sessionLocked` reaches only plugins of kind
`bar`, so Ominous cannot read it.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `alert-display`: "Monitor of a new card", "No open card without a monitor" and "Card's monitor removed" exclude the
  placeholder screen.
- `untrusted-input`: a new requirement, the input guard restarts when the keyboard comes back.

## Impact

- Code: `Service.qml` and `Alert.qml` (guards), `components/ThemeFile.qml` (guards), `Logic.js`
  (`pickScreen` skips placeholder screens), `Alert.qml` (placeholder screens, the guard on
  keyboard focus), `components/ModeSwitch.qml` (opacity at rest).
- Tests: unit tests for `pickScreen`; a `tests/style.test.mjs` check for the callback guards.
- Docs: `docs/development.md`; `docs/usage.md` ("Limits": a card that waited under the lock
  ignores keys for a second after the unlock).
- No config key, no new IPC command, no new external command, no manifest change.
