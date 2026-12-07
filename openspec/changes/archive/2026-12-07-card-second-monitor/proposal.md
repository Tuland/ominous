# Proposal

## Why

With a second monitor, the user often wants to keep working and still see the countdown, instead
of dismissing the card and having to remember the meeting. Today the card always takes the whole
monitor with the keyboard focus (dimmed veil, exclusive keyboard, a click anywhere dismisses), so
the only way back to work is to dismiss it. And an open card jumps to the focused monitor whenever
the service updates it (a changed meeting), because each update picks the monitor again.

## What Changes

- **Set the card aside.** A new "Move" button and the `N` key send the open card to the next real
  monitor, left to right (then top to bottom), wrapping after the last. The button shows only
  while at least two real monitors are connected; like the mode switch, it is not part of the Join/Dismiss keyboard cycle,
  and the input guard applies to it.
- **The card set aside** is the same card, centred on that monitor, with no veil and without the
  keyboard: only the card itself takes clicks, the rest of the monitor works as usual. Its
  "Move" button becomes "Back", and the key hint line is replaced by a keyboard glyph and the text
  "Keyboard free", in the phase color. Join and Dismiss stay clickable on it.
- **Back** brings the card set aside to the monitor it was set aside from (the focused one if that
  monitor is gone), as a normal card: veil, keyboard and input guard. Not simply the focused
  monitor: with Hyprland the focus follows the mouse, so clicking Back would focus the card's own
  monitor (found in the live check).
- **Monitor removed.** When the monitor of a card set aside is removed, the card comes back as a
  normal card, the same way as Back (the existing rule for a removed monitor).
- **New config key `returnWhenStarted`** (boolean, default `false`). When `true`, a card set
  aside comes back, as with Back, when its meeting starts (the angry phase begins). By default it
  stays where it is and only changes phase.
- **Updates keep the monitor.** An update of the open card (a notice from the service when the
  meeting changes) keeps the card's monitor and whether it is set aside; a card set aside does not
  take the keyboard on an update. Only a new card picks the focused monitor.
- Docs: `docs/usage.md` (Move, Back, `N`), `docs/configuration.md` and the example and schema
  files (`returnWhenStarted`).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `alert-display`: new requirements for setting the card aside, the card set aside, bringing it
  back, the monitor order, and `returnWhenStarted`; "Card's monitor removed" covers a card set
  aside; a new requirement that updates keep the card's monitor.
- `untrusted-input`: "A removed or declined meeting counts down and closes": Esc closes the
  countdown only while the card has the keyboard; a card set aside closes by Dismiss or at zero.

## Impact

- `Logic.js`: the new key in the config declaration (so the JSON schema, the example file and the
  `config` output follow), `look` and `normalizePayload`, and a pure function choosing the next
  monitor; unit tests for one to four monitors and placeholders.
- `Alert.qml`: the aside state, the window's veil, input mask and keyboard focus by state,
  the Move/Back button, the `N` key, the hint line, the return on angry, and `open()` keeping the
  monitor on updates.
- `components/`: possibly a small piece for the keyboard-free hint, if it does not fit inline.
- `Service.qml`: unchanged (`withLook` copies what `Logic.look` returns).
- `docs/usage.md`, `docs/configuration.md`, the "Security" map in `docs/development.md` (the new
  boolean checked again in the payload), `docs/ominous.example.jsonc`,
  `docs/ominous.schema.json`, `CHANGELOG.md`.
- No change to themes, to the service's timing, or to the IPC commands.
