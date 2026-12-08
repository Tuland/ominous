# Proposal

## Why

The card's button that sets it aside reads "Move", while its key is `N` and the key hints say
"N  next": two words for one action, and nothing ties `N` to "Move". The user found it confusing
on the first live test with a second monitor.

## What Changes

- The button that sets a normal card aside reads "Next monitor" instead of "Move".
- The key hints of a normal card list `N` as "N  next monitor" instead of "N  next", so the button,
  the key and the hint use the same words.
- "Back" on a card set aside stays as it is: it does more than change monitor (the veil, the
  keyboard and the input guard come back), so it is not renamed "Prev monitor".
- No change in behavior: same key, same order of the monitors, same states.

## Capabilities

### New Capabilities

(none)

### Modified Capabilities

- `alert-display`: "Order of the monitors" and "The card set aside" name the button "Next monitor".
  "Setting the card aside" is removed and added again as "Sending the card to the next monitor",
  with the same rules and scenarios, the button named "Next monitor" and the key hint text fixed:
  OpenSpec cannot rename a scenario inside a MODIFIED requirement ("Tab skips Move").

## Impact

- `Alert.qml`: the button label and the key hint line.
- `docs/usage.md` ("Set the card aside") and the `[Unreleased]` entry in `CHANGELOG.md`, which
  still names the button "Move" (not released yet, so the entry is corrected, not added to).
- The card's width: "Next monitor" is longer than "Move" and sits in the row with Join and
  Dismiss, so the row is checked with `tools/shoot-card.sh` under every shipped theme.
