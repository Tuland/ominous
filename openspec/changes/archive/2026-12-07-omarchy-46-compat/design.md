# Design

## Context

See proposal.md, "Why". The facts the design rests on, all read on 2026-12-05/06 on this machine
(omarchy 4.6.0-1, Hyprland 0.57.2, Quickshell 0.3.2.r7, Qt 6.12.1) and in the upstream sources
of `v4.5.0` and `v4.6.0` (the installed shell is byte-identical to `v4.6.0`):

- The plugin API Ominous uses is unchanged: `summon`, `hide`, `isPluginOpen`, `env`, `screens`,
  `layer`, `keyboardFocus`, `namespace`, `execDetached`, every `Style`, `Util`, `Border` and
  `Commons.Color` member read, `Ui.PanelToolTip` and `Ui.BorderSurface`. `Ui.ToggleSwitch`
  changed its knob geometry only. `tools/lint.sh` is clean under Qt 6.12.1.
- `reloadPlugins` unloads panels, services and widgets and rebuilds them from fresh code
  (`shell.qml`, `reloadPlugins` and its IPC comment); an open card is closed by it, and the next
  summon runs the new code.
- 4.6 `Ui/OverlayWindow.qml` remaps once on `closed` while shown (the compositor closes the layer
  surface of a removed output) and treats a screen with no name, the name `FALLBACK`, or a zero
  size as no screen. It also leaves the placement to the compositor; Ominous cannot, because the
  planned second-monitor change must put the card on a chosen monitor.
- 4.6's `shell.sessionLocked` is bound only for plugins of kind `bar`. A lock gate was considered
  and dropped: `docs/usage.md` already promises that a card fired under the lock is there after
  the unlock until its meeting ends, in the phase its time gives, which is the wanted behavior;
  a gate with the 120 s grace would hide cards that today still show.

## Goals / Non-Goals

**Goals:**
- Every decision added here lives in `Logic.js` with a unit test; the QML stays glue.
- Each fix works on 4.5 as well: nothing here needs a 4.6-only API.
- Live checks that touch the user's session are announced, have a way out that does not depend
  on the card releasing the keyboard (a timed `omarchy-shell shell hide`), and log no meeting
  data (temporary log lines carry only timestamps, screen names, theme names, and status or error
  values, never an absolute path; tasks.md records nothing beyond those).

**Non-Goals:**
- A lock gate (hiding cards under the lock), `hyprctl`, or reading `sessionLocked`.
- Using `Commons.WatchedFile` (4.6 only) or `ShellIpc` (shell internal).
- Compositor-placed overlays or mixed-scale reveal handling.
- Keeping `shown` across a plugin reload.

## Decisions

### D1. Guard callbacks of a destroyed instance

Every `onExited`, `onLoaded`, `onLoadFailed` and `onSaveFailed` handler in the shipped QML
starts with `if (!<rootId>) return` (`root` in `Service.qml` and `Alert.qml`, `tf` in
`ThemeFile.qml`), the same idea as the shell's own `registry.destroying`. One-line handlers become
function bodies. `tests/style.test.mjs` finds every such handler in the shipped QML files and
fails when its body does not start with the guard of its file's root id. `onFileChanged: reload()`
and Timer `onTriggered` are left alone: they act on their own object, which dies with the
instance, and the journal never showed them firing late. Proof beyond the source check: after a
`reloadPlugins` and a plugin file save, the journal since then has no
`TypeError: Value is null` from Ominous (a race of milliseconds, so its absence over a few
reloads is evidence, not proof).

Alternative: `keepLoaded: true` in the manifest keeps the service across hot reloads, but then a
code change needs a shell restart, a marketplace update keeps running old code until the next
restart, and the overlay is still recreated. Rejected.

### D2. Theme startup error: measured, not a bug

Task 3.1 logged every `ThemeFile` failure (user or shipped, empty path or not, the theme name,
the `FileViewError` value) over three shell restarts and two plugin reloads: only the missing
user files (`FileNotFound`, reported `missing`, which is normal) and no theme error. Each theme
error in the journal falls 25 to 30 s before a `live 35/35` line in `tests/results.log`:
`tests/live.sh` writes a broken user `marine.json` on purpose (`theme_broken`). Nothing to fix;
the `alert-themes` delta was dropped.

### D3. Placeholder screens

`Logic.pickScreen` takes screens as `{name, width, height}` and skips any with no name, the name
`FALLBACK`, or a width or height of 0, both as the focused screen and in the fallback to the
first listed; when none is left it returns -1 (the card stays open and hidden). `Alert.qml`
passes the screens in that shape, and `followScreens()` treats a card on such a screen as having
none.

### D4. A closed window: checked live, no handler needed

Task 5.1 disabled the card's monitor with the card on it: Quickshell hid the window, emitted
no `closed`, listed the screens again 13 ms later, and the existing `screensChanged` path showed
the card on the laptop screen 20 ms after that, with the input guard; bringing the monitor back
did not move it. Task 1.1 showed no `closed` on lock either. So no `closed` handler is added
(Ominous keeps an explicit `screen:`, unlike the shell's overlay, so the shell's reason does not
apply).

### D5. Lock behavior: the guard restarts on keyboard focus

Task 1.1 locked the screen, opened a test card under the lock and had the user unlock. Result:
the card stayed visible to Qt the whole time (no `closed`, no visibility change), and an Enter
typed 100 ms after the unlock joined (the test link, `https://meet.google.com/`, opened). The
guard had started when the card appeared under the lock and ran out there.

Fix: the input guard starts again each time the card's key item gets the active focus
(`keyCatcher.onActiveFocusChanged` with `activeFocus` true sets `guardKeyMs`). Qt drops the
active focus when the window loses the keyboard (the lock takes it) and gives it back when the
compositor returns the keyboard, so this needs no lock state and covers any other thing that
takes the keyboard and gives it back. It reuses `Logic.isGuarded` unchanged: no new decision,
so no new Logic function. Task 1.2 checks live that the focus really changes around the lock
before the fix is written; if it does not, the user is told before another approach.

Alternative: restart the guard when `shell.sessionLocked` turns false. Rejected: the shell binds
it only for bar plugins, and it would need 4.6.

### D6. Compatibility stance

Target the current Omarchy release and test on it; read any newer shell API only after checking
it exists (`typeof`/`in`), falling back to the old behavior; no per-version branches; avoid shell
internals that change between releases. Omarchy documents no compatibility policy for third-party
plugins and the manifest has no minimum-version field, so this stance is the project's own. It is
written in `docs/development.md` next to the note on `reloadPlugins`.

## Risks / Trade-offs

- [Live checks touch the user's session] -> each is announced; a timed hide is armed before the
  user locks or unplugs; restarts and reloads are announced too.
- [A placeholder filter that drops a real monitor] -> the filter needs a missing name, the exact
  name `FALLBACK`, or a zero size; unit tests pin each case and a real monitor's.
- [The guard test misses a handler written another way] -> the test also counts the handlers it
  found per file, and fails when a file it expects to have them has none.

## Migration Plan

None: no config key, no file format, no IPC command, no external command.
