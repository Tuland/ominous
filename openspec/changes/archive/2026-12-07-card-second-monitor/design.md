# Design

## Context

See proposal.md for the problem. What the code does today:

- `Alert.qml` has one `PanelWindow` anchored on all four edges of `targetScreen`, on
  `WlrLayer.Overlay`, with `WlrKeyboardFocus.Exclusive`. It holds a full-size veil `Rectangle`, a
  full-size `MouseArea` that dismisses on any click, and the card centred in it. The card's width
  is computed from `panel.width`.
- `open()` runs for a new card and for an update (a payload with a notice, `Logic.isNewCard`).
  Both set `targetScreen = focusedScreen()`, reset `openedAtMs` and call
  `keyCatcher.forceActiveFocus()`: this is the jump to the focused monitor whenever the service
  sends an update (the followed meeting changed), not at every refresh.
- `followScreens()` (on `Quickshell.screensChanged`) handles a removed monitor: it sets
  `targetScreen` to null, then on the next event loop to `focusedScreen()`, so Quickshell closes
  the old window before the new one appears. `panel.onVisibleChanged` starts the input guard and
  takes the keyboard each time the card appears; `keyCatcher.onActiveFocusChanged` restarts the
  guard whenever the keyboard comes back.
- `Logic.pickScreen` takes `{name, width, height}` per screen and skips placeholders
  (`Logic.isRealScreen`).
- `root.started` is `phase === "angry"`.
- The meeting "moved" notice already uses the word: the new state is called **aside** in code,
  docs and specs, never "moved".

## Goals / Non-Goals

**Goals:**
- The monitor choice as a pure, unit-tested function in `Logic.js`; the QML stays glue.
- One path for every return to a normal card: Back, a removed monitor, `returnWhenStarted`, and a
  new card arriving.

**Non-Goals:**
- No move from an aside card to a third monitor: Back, then Move again.
- No compact layout and no position other than centred.
- No change to the `status` output or to the IPC commands.
- No change to what an update resets besides the monitor and the keyboard (the guard restart on
  updates stays as it is).

## Decisions

### D1. `Logic.nextScreen` picks the monitor

`Logic.nextScreen(screens, currentName)` takes `{name, x, y, width, height}` per screen
(`screenInfo` and the `ScreenInfo` typedef gain `x` and `y`; `ShellScreen` has both, `x` may be
negative) and returns the index of the next real screen after `currentName` in order of `x`, then
`y`, then name, wrapping. When `currentName` is not among the real screens it returns the first in
that order; -1 only when fewer than two real screens exist. A normal card's Move button shows while
`nextScreen(...) >= 0`; a card set aside always shows Back. Alternatives:
the shell's list order (depends on the connection order, not on where the monitors stand) and a
chooser (more UI for a case the author cannot test with hardware). Unit tests cover one to four
monitors, placeholders, an unknown current name, negative `x`, and equal `x` (stacked monitors).

### D2. Aside keeps the full window, with an input mask

The window stays anchored on all four edges; while aside, the veil and the dismissing
`MouseArea` are hidden, `mask: Region { item: card }` lets every click outside the card through,
and `WlrLayershell.keyboardFocus` is `None`. Alternative: a window the size of the card. Rejected:
the card's width depends on `panel.width`, so it would need a second sizing path, and a
centred, unanchored layer surface is placed by the compositor, not by the card.

### D3. Move, Back and monitor removal share one path

A function `place(screen, aside)` sets `aside`, then moves the card the way `followScreens()`
already does (null, then the screen on the next event loop), so the window is recreated and
`onVisibleChanged` starts the input guard. It takes the keyboard only when not aside. Move
remembers the monitor it leaves (`originScreen`) and calls it with `nextScreen` and `true`; Back
and `returnWhenStarted` call it with `originScreen` and `false` (place falls back to the focused
monitor when that screen is gone or no longer real); an arriving card (D4) calls it with
`focusedScreen()` and `false`. Back goes to the origin, not to the focused monitor, because the
focus follows the mouse in Hyprland: clicking Back focuses the card's own monitor, so "the focused
monitor" would leave the card where it is (live check). `followScreens()` calls it, as Back for a
card set aside and with the focused monitor otherwise, only when the card's screen is gone or no
longer real; any other `screensChanged` (another monitor removed or added) leaves the screen and
`aside` as they are. Every change of `aside` or of the screen goes through `place`, even to the
same screen, so the surface is recreated with the right keyboard mode (a new card replacing an
aside one on the same monitor included). The Move/Back handler checks `guardedNow()` itself, as the
mode switch does. While aside the card has no keyboard: a closing countdown closes by its timer or
a click on Dismiss, not by Esc.

### D4. `open()` keeps the monitor on updates

An arriving card goes through `place(focusedScreen(), false)`. An update (a summon with a notice,
which the service sends when the followed meeting changes, not at every refresh) keeps the screen
and `aside`, and calls `forceActiveFocus()` only when not aside.

### D5. `returnWhenStarted` through the config declaration

The key goes into the config declaration in `Logic.js` like `fullTenseIntro`, so the JSON schema,
the example file and the `config` output follow; then into `Logic.look` and
`Logic.normalizePayload` (anything but `true` becomes `false`), which are written by hand.
`Service.qml` needs no change: `withLook` copies what `look` returns. The card reads the key from
each summon, like the rest of the look. `Alert.qml` reacts in `onStartedChanged`:
`started && aside && returnWhenStarted` and no closing countdown (`closesAtMs` 0) calls Back. A
closing notice keeps the old start, so without that check the card would come back, veil and
keyboard included, for a note about to close. A card set aside when already angry gets no change
of `started`, so it stays aside.

### D6. Move is outside the selection cycle

Like the mode switch, Move is reached by click or `N`, not by Tab or the arrows: `Logic.nextSelection`
and `Logic.activation` stay as they are, and Enter keeps its meaning.

### D7. The keyboard-free hint is a Nerd Font glyph

The hint uses `nf-md-keyboard` (U+F030C) in `Style.font.family`, followed by "Keyboard free", in
`signalColor` and at the body size (the hints use the caption size: in the live check it read too
small to catch the eye), in place of the key hints. On a normal card the key hints gain `N next` while Move
is shown (`N` for "next", the way `M` is the mode; `O` was proposed first and replaced in the plan
review). The shell draws its own icons the same way (glyphs in the `monospace` family, a Nerd Font
on Omarchy). Alternatives: U+2328 from a fallback font (its shape varies), a crossed keyboard
(reads as "keyboard disabled"), a pixel-art icon (a new asset in three themes).

## Risks / Trade-offs

- [Changing `keyboardFocus` on a live layer surface may not apply in Quickshell or Hyprland] ->
  D3 recreates the window on every change of state, so the value is set before the surface maps;
  the live check verifies that typing reaches another window while the card is aside.
- [`mask` on a `PanelWindow` might not pass clicks through on Hyprland] -> live check: a click
  beside the aside card must focus the window under it (`hyprctl activewindow`), not only leave the
  card open; fallback is a card-sized window (D2's alternative).
- [`tools/shoot-card.sh` and `tests/theme-check.sh` summon a card on an opaque veil and cannot show
  the aside state] -> aside shots with `grim -o <monitor>` of the card's monitor only.
- [A font that is not a Nerd Font shows a box for the glyph] -> the same as the shell's own icons;
  the text beside it still says it.
- [Three monitors cannot be tested with hardware] -> `nextScreen` unit tests; a live try with a
  headless output (`hyprctl output create headless`) if Hyprland still allows it, else only the
  two real monitors.
- [The aside card covers the middle of that monitor] -> accepted: the user moved it there to see it.

## Migration Plan

None: a new key defaulting to `false`, and the card behaves as before until Move is used, except
that an update no longer moves it to the focused monitor.
