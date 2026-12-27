## MODIFIED Requirements

### Requirement: An open card follows the calendar
While a card opened by an agenda alert is on screen, each refresh SHALL compare its meeting with
the agenda and, when the meeting changed, update the card as the following requirements say. A
card closed by the user or by the shell SHALL NOT reopen, a card opened by `test` or `preview` SHALL NOT be
changed or closed by a refresh, and a card counting down to close SHALL NOT be followed any more.
A change of the user's own config SHALL NOT count as a calendar change.

#### Scenario: Nothing changes
- **WHEN** a card is open and a refresh brings its meeting unchanged, including right after the card was updated
- **THEN** the card stays as it is: the selection and the input guard are not reset

#### Scenario: The user dismissed the card
- **WHEN** the user dismisses a card and a refresh then brings its meeting with a changed link
- **THEN** no card opens until another alert is due

#### Scenario: The shell closed the card
- **WHEN** a card is open and the user runs Omarchy's Close all windows (Ctrl+Alt+Delete, Omarchy 4.6.2 or later)
- **THEN** the card closes and stays closed, and no card opens until another alert is due

#### Scenario: The config changes while a card is open
- **WHEN** a card is open and the user removes its calendar from `calendars` before the next refresh
- **THEN** the card stays as it is

#### Scenario: A test or preview card
- **WHEN** the card on screen was opened by `test` or `preview` and a refresh brings changes to the meeting of an earlier agenda card
- **THEN** the refresh does not change or close the test or preview card on that account; an alert that falls due replaces it, as before

### Requirement: A removed or declined meeting counts down and closes
When the card's meeting is no longer in the agenda or no longer alerts, and has not moved, the card SHALL keep the
meeting's last values, hide Join, select Dismiss, and show "Declined in your calendar" if declined, else
"Quiet in OmaCal" if its `quiet` is exactly `true`, else "Removed from your calendar", then
" - closing in N s", counting down from 15. At zero, or at the meeting's end if sooner, the card SHALL
close; Esc (while the card has the keyboard) and Dismiss SHALL close it at once.

#### Scenario: Cancelled
- **WHEN** a card is open and a refresh no longer holds its meeting
- **THEN** the card shows "Removed from your calendar - closing in 15 s", counts down, and closes 15 seconds later

#### Scenario: Declined
- **WHEN** a card is open and a refresh holds its meeting declined
- **THEN** the card shows "Declined in your calendar - closing in 15 s" without a Join button

#### Scenario: Declined and left out of the agenda
- **WHEN** a card is open, the user declines its meeting, and OmaCal leaves the meeting out of the next agenda
- **THEN** the card shows "Removed from your calendar - closing in 15 s" without a Join button

#### Scenario: Made quiet
- **WHEN** a card is open and a refresh holds its meeting with `"quiet": true`, because the user listed its title in OmaCal's Quiet events
- **THEN** the card shows "Quiet in OmaCal - closing in 15 s" without a Join button

#### Scenario: Declined and quiet
- **WHEN** a refresh holds the card's meeting declined and with `"quiet": true`
- **THEN** the card shows "Declined in your calendar - closing in 15 s"

#### Scenario: Closed early
- **WHEN** the countdown shows and the user presses Esc after the input guard
- **THEN** the card closes at once

#### Scenario: Countdown on a card set aside
- **WHEN** the countdown shows on a card set aside and the user presses Esc
- **THEN** the key goes to the focused window, and the card closes at a click on Dismiss or at zero

## ADDED Requirements

### Requirement: A closing card is logged
When a card starts counting down to close because its meeting was removed, declined, made quiet
or moved, the service SHALL log one line with the meeting's event id, quoted (`none` without a valid id), and the note's kind
(removed, declined, quiet or moved), and never the meeting's title or other calendar text.

#### Scenario: The closing is logged
- **WHEN** a refresh no longer holds the meeting of an open card titled "Budget review"
- **THEN** the log gets one line with the meeting's event id and "removed", and no line holds "Budget review"

#### Scenario: A moved meeting is logged
- **WHEN** a refresh moves the meeting of an open card to another start
- **THEN** the log gets one line with the meeting's event id and "moved"

#### Scenario: A changed meeting is not a closing
- **WHEN** a refresh brings the card's meeting with another title
- **THEN** no closing line is logged
