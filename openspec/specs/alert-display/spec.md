# alert-display Specification

## Purpose
Decides which monitor the card appears on, and how an open card follows monitors that are
removed or added, so it is on screen whenever a monitor is connected.

## Requirements

### Requirement: Monitor of a new card
When a new card opens (not an update of the open card), it SHALL appear on the monitor that has
the keyboard focus. When no monitor matches the focused one, it SHALL appear on the first real
monitor the shell lists. A placeholder screen, which the shell may list with the name `FALLBACK`,
no name or no size, SHALL never be chosen, even when it has the focus.

#### Scenario: Focused monitor
- **WHEN** two monitors are connected, the focus is on the external one, and an alert fires
- **THEN** the card appears on the external monitor

#### Scenario: Focused monitor unknown
- **WHEN** an alert fires while the compositor reports no focused monitor, or one the shell does not list
- **THEN** the card appears on the first real monitor the shell lists

#### Scenario: Focus on a placeholder screen
- **WHEN** an alert fires while the focused screen is a placeholder and a real monitor is listed
- **THEN** the card appears on the real monitor

### Requirement: Card's monitor removed
When the monitor showing the card is removed while the card is open, the card SHALL appear on
the real monitor that has the focus, or on the first real one listed, within a second; a
placeholder screen SHALL never be chosen. It SHALL keep its meeting, countdown, phase, selected
button and mode, take the keyboard again, and ignore input for the same time as a card that has
just opened. A card set aside SHALL come back as a normal card, as with Back.

#### Scenario: Monitor unplugged
- **WHEN** a card is on the external monitor and that monitor is unplugged, leaving only the laptop screen
- **THEN** the card appears on the laptop screen, and Enter and Esc act on it once the input guard is over

#### Scenario: Unplugged with two monitors left
- **WHEN** a card is on one of three monitors and that monitor is unplugged
- **THEN** the card appears on the monitor that has the focus, or on the first real one listed when the focused one is not known

#### Scenario: Typing when the card reappears
- **WHEN** the user is typing on the laptop and the card reappears there
- **THEN** the keys pressed during the input guard neither join nor dismiss the meeting

#### Scenario: Monitor plugged back
- **WHEN** the card moved to the laptop screen and the external monitor is plugged in again, under the same or another connector name
- **THEN** the card stays on the laptop screen

#### Scenario: Monitor of a card set aside unplugged
- **WHEN** a card set aside from the laptop screen onto the external monitor is there when that monitor is unplugged
- **THEN** the card appears on the laptop screen as a normal card, with the veil, the keyboard and the input guard

#### Scenario: Every monitor removed while aside
- **WHEN** a card is set aside, every monitor is removed, and then one is connected
- **THEN** the card appears on it as a normal card, with the veil, the keyboard and the input guard, unless its meeting ended meanwhile

### Requirement: No open card without a monitor
While no monitor is connected the card SHALL stay open but hidden, and it SHALL appear on the
focused monitor, or on the first real one listed, as soon as a monitor is connected. Adding a
monitor SHALL NOT move a card that is already on screen. A placeholder screen SHALL count as no
monitor.

#### Scenario: Every monitor removed
- **WHEN** a card is open and every monitor is removed, then one is connected
- **THEN** the card appears on the connected monitor, with the input guard, unless its meeting ended meanwhile

#### Scenario: A second monitor added
- **WHEN** a card is on the laptop screen and an external monitor is connected
- **THEN** the card stays on the laptop screen

#### Scenario: Only a placeholder screen left
- **WHEN** a card is open and the shell lists only a placeholder screen
- **THEN** the card is not shown on the placeholder, and appears on the first real monitor connected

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

### Requirement: Bringing the card back
Back SHALL bring a card set aside to the monitor it was set aside from, or, when that monitor is
no longer a connected real one, to the monitor that has the focus or the first real one listed,
as a normal card: veil, keyboard and the input guard, as a card that has just opened. Its meeting,
countdown, phase, selected button and mode SHALL be kept.

#### Scenario: Back to where it came from
- **WHEN** the card was set aside from the external monitor onto the laptop screen, and the user clicks Back on the laptop screen
- **THEN** the card appears on the external monitor with the veil and takes the keyboard

#### Scenario: Typing when it comes back
- **WHEN** the user is typing when the card comes back
- **THEN** the keys pressed during the input guard neither join nor dismiss the meeting

#### Scenario: Its monitor is gone
- **WHEN** the card was set aside from the external monitor onto the laptop screen, the external monitor is removed, and the user clicks Back
- **THEN** the card becomes a normal card on the laptop screen

### Requirement: Returning when the meeting starts
`ominous.json` SHALL accept `returnWhenStarted`, a boolean, default `false`, read from the latest
summon of the card. When `true`, a card set aside SHALL come back as with Back when its phase turns
angry, unless it shows a closing countdown. When `false`, it SHALL stay aside and only change
phase. A card set aside after its meeting started SHALL stay aside.

#### Scenario: Default
- **WHEN** `ominous.json` does not set `returnWhenStarted` and the meeting of a card set aside starts
- **THEN** the card stays aside and turns angry

#### Scenario: Returning at the start
- **WHEN** `returnWhenStarted` is true and the meeting of a card set aside starts
- **THEN** the card turns angry on the monitor it was set aside from, with the veil, the keyboard and the input guard

#### Scenario: Set aside after the start
- **WHEN** `returnWhenStarted` is true and the user sets an angry card aside
- **THEN** the card stays aside

#### Scenario: Closing countdown at the start
- **WHEN** `returnWhenStarted` is true and a card set aside shows a closing countdown when its old start time passes
- **THEN** the card stays aside and closes at the end of the countdown

### Requirement: Updates keep the card's monitor
An update of the open card SHALL keep its monitor and whether it is set aside. A card set aside
SHALL NOT take the keyboard on an update. Only a new card SHALL pick the monitor that has the
focus, as a normal card.

#### Scenario: Update with the focus elsewhere
- **WHEN** a card is on the external monitor, the focus moves to the laptop screen, and the service updates the card with a notice
- **THEN** the card stays on the external monitor

#### Scenario: Update of a card set aside
- **WHEN** a card is set aside and the service updates it with a notice
- **THEN** the card stays aside on the same monitor and the keyboard stays where it was

#### Scenario: A new card
- **WHEN** a card is set aside and a new alert, test or preview replaces it, on the same monitor or another
- **THEN** the new card opens on the monitor that has the focus as a normal card, with the veil and the keyboard

### Requirement: Buttons stay inside the card
The card's buttons SHALL stay inside the card whatever the length of the host on the Join button.
When they do not all fit on one line, Join SHALL stay on the first and the others SHALL go together
to a second one, and the card SHALL grow to hold it. A Join button wider than the card's text SHALL
wrap its label. The host on the button SHALL NOT be shortened further to make room.

#### Scenario: A long unrecognized host
- **WHEN** the card shows a link whose host is 2000 characters long, on a computer with two monitors
- **THEN** Join is on the first line, Dismiss and Next monitor on the second, all inside the card

#### Scenario: Room enough
- **WHEN** the card shows a recognized link
- **THEN** every button is on one line, and the card is as tall as before
