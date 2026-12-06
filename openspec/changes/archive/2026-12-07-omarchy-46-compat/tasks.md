# Tasks

## 1. Lock behavior, checked live (design D5; needs the user)

- [x] 1.1 Tell the user first (the screen locks; they only unlock, with their password, whenever they like; a test card grabs the keyboard; the test card's link is `https://meet.google.com/` with Join as default, so an Enter that gets through opens that home page in the browser, no meeting). Temporary log lines in `Alert.qml` for the window's `closed` signal and visibility (timestamp and screen name only), `omarchy restart shell` (announced). A script in the scratchpad: arms a safety hide (`sleep 600; omarchy-shell shell hide io.github.tuland.ominous`, PID kept); locks with `omarchy-shell lock lock` and waits for `omarchy-shell lock isLocked` to answer `true`; 3 s later runs `omarchy-shell ominous test`, so the card opens under the lock, as in the "Limits" case; polls `isLocked` until the user unlocks; then, only if `hyprctl layers` lists the card's layer (`ominous-alert`, the check `tests/live.sh` uses), types one Enter with `wtype` at once (a key pressed right after the unlock); 20 s later hides the card and kills the safety hide. It prints only timestamps and those answers. Record only what happened: when the card opened and the unlock came, the phase on screen against the phase the clock gives, whether the Enter acted, whether `closed` fired on lock. Stop if the card is missing, its phase is not the clock's, or the Enter acted: update proposal, specs and tasks with a targeted fix and tell the user before going on. Otherwise record that `docs/usage.md` "Limits" holds on 4.6.
  Result (2026-12-06): locked 23:42:53.6; card opened under the lock 23:42:56.3 on HDMI-A-1 (phase relaxed, the test card's); no `closed` and no visibility change on lock; unlocked 23:43:00.40; the Enter typed 100 ms later joined (the test link opened) and the card closed. The guard had run out under the lock: "Limits" holds for the card being there, not for keys. Fix per D5 (tasks 1.2 to 1.4); proposal, specs and design updated, user told.
- [x] 1.2 Add a temporary log line on `keyCatcher`'s active focus (value and timestamp only), `omarchy restart shell` (announced), rerun the 1.1 script with the Enter left out (user told: they only unlock). Record whether the active focus goes false under the lock and true at the unlock. If it does not, tell the user before choosing another signal.
  Result (2026-12-06): locked 23:46:05.5; card shown under the lock 23:46:08.1 with no active focus (none logged); unlocked 23:46:11.602; `activeFocus true` at 23:46:11.615, 13 ms later; `false` only when the script hid the card. The signal holds.
- [x] 1.3 Per D5: `keyCatcher.onActiveFocusChanged: if (activeFocus) root.guardKeyMs = Date.now()`, with a comment; the panel's visibility comment says the guard also restarts when the keyboard comes back. `docs/usage.md` "Limits": a card that waited under the lock ignores keys for a second after the unlock. Verify: lint and unit checks clean.
- [x] 1.4 After `omarchy restart shell` (announced), rerun the 1.1 script (user told: they only unlock): the Enter typed right after the unlock does not act, the card is still open before the script hides it. Remove the 1.2 log line.
  Result (2026-12-06): locked 23:47:27.1; card shown under the lock 23:47:29.8; unlocked 23:47:32.881; `activeFocus true` 23:47:32.909; Enter typed 23:47:33.001 (120 ms after the unlock) did nothing (no join, no dismiss); the card was still open at 23:47:53.0, when the script hid it. All TEMP-46 lines removed afterwards (the guard line kept without its log).

## 2. Callbacks of a destroyed instance (design D1)

- [x] 2.1 Start every `onExited`, `onLoaded`, `onLoadFailed` and `onSaveFailed` handler in `Service.qml`, `Alert.qml` and `components/ThemeFile.qml` with the root guard (`if (!root) return`, `if (!tf) return`), turning one-line handlers into function bodies; doc comments stay. Verify: `mise exec -- tools/lint.sh` clean.
- [x] 2.2 Add a `tests/style.test.mjs` check: every such handler in the shipped QML starts with the guard of its file's root id, and each of the three files has at least one handler found. Verify: the test fails on a handler without the guard (tried once by hand, then restored) and passes on the tree.
- [x] 2.3 Tell the user first (open panels close). Run `omarchy-shell shell reloadPlugins` twice and save a plugin file once (no content change, e.g. `touch Service.qml`); `journalctl --user` since then has no `TypeError` from Ominous and `omarchy-shell ominous status` answers. Record it.
  Result (2026-12-06): two `reloadPlugins` 15 s apart, each rebuilt the service (its theme files read again); `touch Service.qml` rebuilt nothing (no log line in 15 s). The journal since the first reload has no `TypeError` and no theme error; `status`: `lastError` and `themeError` empty, `holdSeconds` 0.

## 3. No theme error at startup (design D2; spec alert-themes)

- [x] 3.1 Tell the user first (shell restart). Add a temporary log line in `components/ThemeFile.qml` on load failure (whether the path is empty, the theme name, and the `FileViewError` value; never the absolute path), `omarchy restart shell`, and record which files report a failure at startup: mode, user or shipped, empty path or not, error value. Remove the line. If the cause is not an empty path, tell the user before 3.2.
  Result (2026-12-06): three restarts and two `reloadPlugins`: only the user files report a failure, `FileViewError` 2 (`FileNotFound`, status `missing`, normal), never an empty path, never `invalid`, no theme error. Every theme error in the journal (2026-12-03 and 05) falls 25 to 30 s before a `live 35/35` line in `tests/results.log`: `tests/live.sh` breaks a user `marine.json` on purpose (`theme_broken`). Not a bug; the user was told.
- [x] 3.2 Per D2 (as measured in 3.1): no fix; the `alert-themes` delta is dropped and proposal and design say why. The 3.1 log line goes with the other TEMP-46 lines.

## 4. Placeholder screens (design D3; spec alert-display)

- [x] 4.1 `Logic.pickScreen` takes `{name, width, height}` and skips a screen with no name, the name `FALLBACK`, or a width or height of 0, as focused screen and as fallback; `Alert.qml` passes the screens in that shape and `followScreens()` treats such a screen as none. Unit tests: only a placeholder (-1), placeholder plus a real one, focused one is the placeholder with a real one listed, zero width, zero height, unnamed, a real monitor named like a connector. Verify: `mise exec -- tests/run.sh --unit` passes, lint clean.

## 5. A closed window on unplug (design D4; needs the user)

- [x] 5.1 Tell the user first (the card grabs the keyboard; the external monitor goes dark for about 15 s and its windows move to the laptop screen until it is back). Temporary log lines for `closed`, `screensChanged` and the chosen screen (timestamps and screen names only), shell restarted (announced). With the focus on the external monitor (`hyprctl dispatch focusmonitor` if needed), arm a timed hide (`sleep 120; omarchy-shell shell hide io.github.tuland.ominous`, PID kept); run `omarchy-shell ominous test`; remove the output as an unplug would, `hyprctl eval 'hl.monitor({ output = "<name>", disabled = true })'` (the mechanism `omarchy-hyprland-monitor-clamshell` uses; Quickshell sees the screen go away), wait about 15 s, then `hyprctl reload` brings it back. Record the order of events, and whether the spec scenarios "Monitor unplugged" and "Monitor plugged back" hold. Close the card, kill the timed hide, check `hyprctl monitors` lists the monitor again.
  Result (2026-12-06): card on HDMI-A-1; output disabled 23:49:40.3; window hidden 23:49:41.692 with no `closed`; `screensChanged` 41.705 (eDP-1 only); card shown on eDP-1 41.725 and focus back 41.948 (guard restarted); `hyprctl reload` brought HDMI-A-1 back (`screensChanged` 23:49:55.0) and the card stayed on eDP-1 until hidden. "Monitor unplugged" and "Monitor plugged back" hold; `hyprctl monitors` lists both again.
- [x] 5.2 Per D4: no `closed` handler (5.1 and 1.1 saw no `closed`); the outdated comment "as the shell's own overlays do" is already gone from `Alert.qml`. Verify: lint clean; after the TEMP-46 lines are removed, the live checks pass (the 7.2 run, `--restart --refresh`, includes them).
  Result (2026-12-06): lint clean; the 7.2 run passed its live checks (36/36).

## 6. Development docs (design D6)

- [x] 6.1 `docs/development.md`: name `omarchy-shell shell reloadPlugins` (rebuilds every plugin from fresh code without a shell restart; an open card is closed, the next summon runs new code) next to `rescanPlugins` and `omarchy restart shell`, and write the compatibility stance (D6). Verify: `tests/docs.test.mjs` passes and the text matches 2.3's observations.
  Result (2026-12-06): written at the top of `docs/development.md`, with 2.3's observation that saving a file reloads nothing; `tests/docs.test.mjs` passes.

## 7. Omarchy 4.6 checks (T2.4)

- [x] 7.1 `mise exec -- tests/run.sh --unit`: all green. Record the result line.
  Result (2026-12-06, TEMP-46 lines removed): `unit 464/464 | live - | OK`.
- [x] 7.2 Tell the user first (a test card grabs the keyboard for about a minute): `mise exec -- tests/run.sh --restart --refresh`. All green; `status` shows `holdSeconds` 0 afterwards.
  Result (2026-12-06): `unit 464/464 | live 36/36 | OK`; `status` shows `holdSeconds` 0.
- [x] 7.3 Tell the user first (the Omarchy theme changes and is restored): `tests/theme-check.sh <dir in the scratchpad>`; look at the screenshots, the mode switch drawn with 4.6's `ToggleSwitch` included. Record the result.
  Result (2026-12-06): 20 shots under Catppuccin Latte (light) and Gruvbox (dark), all four themes; the mode switch reads in both; "everything is back as it was" passed; `holdSeconds` 0.
- [x] 7.5 The mode switch at rest (found in 7.3, the user chose to fix it here): `components/ModeSwitch.qml` opacity at rest 0.45 to 0.65, with a comment. Verify: lint clean; after `omarchy restart shell` (announced), `tests/theme-check.sh` again; the knob measured against the card in the light and the dark shots is at least 3:1.
  Result (2026-12-06): lint clean; theme check passed and restored the theme; knob against the card 3.44:1 under Catppuccin Latte (was 2.27) and 4.68:1 under Gruvbox (was 3.12); `holdSeconds` 0.
- [x] 7.4 `omarchy-shell ominous status`: no `lastError`, no `themeError`, `holdSeconds` 0. `omacal agenda --days 2 --json` checked for shape only (top-level type and field names, no titles or links printed) against what `Logic.readAgenda` expects. Record both.
  Result (2026-12-06): `status`: `lastError` and `themeError` empty, `holdSeconds` 0. `omacal agenda --days 2 --json`: an object with `ok` and `data`; event fields `allDay, attendees, calendar, calendarId, conference, end, endMs, eventId, location, organizer, recurring, response, start, startMs, title`, every field `Logic.js` reads among them.

## 8. Review

- [x] 8.1 Code review and security review of the change's diff (`git diff` plus new untracked files), read against proposal, specs, design and the "Security" section of `docs/development.md`: two Cursor reviewers started together in herdr, `diff-review` and `security-review`, each in its own pane, with their re-check rounds (a fresh full round after a blocker or a fix that rewrites a large part). Fix what holds, take decisions to the user; verify no should-fix or blocker is left in either verdict.
  Result (2026-12-07): `diff-review` round 1: two should-fix (the security map row and a test for the focus restart; the `Card's monitor removed` requirement missing from the delta) and two nits (a saved file does not rebuild; the Service comment named every callback), all checked and fixed; re-check: all four resolved, nothing new, `components/ModeSwitch.qml` included. `security-review`: no finding, pass (it read the diff with the fixes and the opacity change). Both ran only read-only `git status`, `git diff` and `find`.

## Workflow follow-up

- Archive the change, add its user-visible items under `## [Unreleased]` in `CHANGELOG.md`, and say whether a release is worth it (0.4.0 line).
- Send work-ff the short summary (cause, fix, test results) for T2.4.
- Save in memory: the noted risks (WatchedFile, duplicate IpcHandler, card re-shown after reload, mixed scale, `sessionLocked` only for `bar` plugins).
- Before the next change, update OpenSpec (memory `update-openspec-before-next-change`).
