# Spec Delta

## MODIFIED Requirements

### Requirement: Order of the monitors
The next monitor SHALL be the next real monitor after the card's one, ordered by horizontal
position, then vertical position, then name, wrapping after the last. When the card's monitor is
not among them, it SHALL be the first in that order. Placeholder screens SHALL never be chosen.

#### Scenario: Three monitors
- **WHEN** three monitors are side by side, left, middle and right, and the card on the right one is moved
- **THEN** the card is set aside on the left monitor

#### Scenario: Monitors stacked vertically
- **WHEN** two monitors share the same horizontal position, one above the other, and the card on the upper one is moved
- **THEN** the card is set aside on the lower one

#### Scenario: Placeholder in between
- **WHEN** the shell lists a placeholder screen besides two real monitors
- **THEN** Next monitor alternates between the two real monitors only

### Requirement: The card set aside
A card set aside SHALL be the same card, centred on its monitor, with its meeting, countdown,
phase and mode, with no veil and without the keyboard. Only the card SHALL take clicks; the rest
of that monitor SHALL work as usual. It SHALL show "Back" instead of "Next monitor", whatever the number
of monitors, and a keyboard glyph with "Keyboard free" in the phase color instead of the key
hints. Join, Back and Dismiss SHALL stay clickable, after the input guard.

#### Scenario: Working beside the card
- **WHEN** the card is set aside and the user types and clicks in a window on the other monitor
- **THEN** the keys and clicks reach that window and the card stays open

#### Scenario: Clicking next to the card
- **WHEN** the card is set aside and the user clicks on its monitor outside the card
- **THEN** the click reaches the window under it and the card stays open

#### Scenario: Clicks right after the move
- **WHEN** the card has just been set aside and the user clicks Join within the input guard
- **THEN** nothing happens

#### Scenario: Joining from aside
- **WHEN** the card is set aside and the user clicks Join after the input guard
- **THEN** the meeting is joined as from a normal card

#### Scenario: Only one monitor left
- **WHEN** the card is set aside on the laptop screen and the external monitor is removed
- **THEN** the card stays aside on the laptop screen and still shows Back

#### Scenario: Closing countdown while aside
- **WHEN** a card set aside shows "Removed from your calendar - closing in N s"
- **THEN** a click on Dismiss closes it at once, Esc goes to the focused window, and the card closes at zero

#### Scenario: Lock and unlock
- **WHEN** the screen is locked and unlocked while a card is set aside
- **THEN** the card is still aside and does not take the keyboard

## REMOVED Requirements

### Requirement: Setting the card aside
**Reason**: Replaced by "Sending the card to the next monitor": the button is renamed from "Move" to
"Next monitor" and the key hint is fixed; the behavior is the same.
**Migration**: None for users: the `N` key and the behavior are unchanged; only the button label and
the key hint read differently.

## ADDED Requirements

### Requirement: Sending the card to the next monitor
While at least two real monitors are connected, a normal card SHALL show a "Next monitor" button,
its key hints SHALL list "N  next monitor", and the `N` key SHALL do the same as the button: set
the card aside on the next real monitor. The button SHALL NOT be part of the Join/Dismiss keyboard
cycle, and the input guard SHALL apply to it and to `N`. With one real monitor, a normal card
SHALL show no "Next monitor" button, no `N` hint, and `N` SHALL do nothing.

#### Scenario: Two monitors
- **WHEN** a card is on the external monitor, the laptop screen is also connected, and the user presses `N` after the input guard
- **THEN** the card is set aside on the laptop screen

#### Scenario: One monitor
- **WHEN** only one real monitor is connected, or the others are placeholders
- **THEN** a normal card shows no "Next monitor" button and no `N` hint, and `N` does nothing

#### Scenario: Guarded move
- **WHEN** the user presses `N` within the input guard
- **THEN** the card stays where it is

#### Scenario: Tab skips Next monitor
- **WHEN** the user presses Tab on a card with a meeting link
- **THEN** the selection moves between Join and Dismiss only
