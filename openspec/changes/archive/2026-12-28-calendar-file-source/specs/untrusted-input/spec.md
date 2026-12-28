# Spec Delta

## ADDED Requirements

### Requirement: The calendar file is calendar data
The title, place, calendar name and links read from the calendar file SHALL follow every rule of
this capability that holds for OmaCal's agenda: plain text, one bounded line, `https://` links
only, the recognized join hosts, no title, place or link in the log or `status`, and the
calendar's name in `status` only as OmaCal's calendar names are.

#### Scenario: Markup in a title
- **WHEN** an event of the calendar file is titled `<b>Budget</b>`
- **THEN** the card shows those characters literally

#### Scenario: A link that is not https
- **WHEN** an event's `X-GOOGLE-CONFERENCE` holds `http://example.com/call`
- **THEN** its card has no Join button

### Requirement: A change of source leaves the open card alone
When the source in use changes (OmaCal found or lost) while an agenda card is open, the card
SHALL stay as it is and SHALL NOT be followed any more: no other source's agenda SHALL update it,
close it or count it down, also when a hold that kept the card ends after the change.

#### Scenario: OmaCal installed while a card is open
- **WHEN** a card from the calendar file is open and the next agenda read comes from OmaCal
- **THEN** the card stays as it is, with no closing note

#### Scenario: The source changes during a hold
- **WHEN** a hold runs while a card from the calendar file is open, OmaCal gets installed, and the hold ends
- **THEN** the card stays as it is, with no closing note

## MODIFIED Requirements

### Requirement: An open card follows the calendar
While a card opened by an agenda alert is on screen, each refresh from the card's own source
SHALL compare its meeting with the agenda and, when the meeting changed, update the card as the
following requirements say. A card closed by the user or by the shell SHALL NOT reopen, a card
opened by `test` or `preview` SHALL NOT be changed or closed by a refresh, and a card counting
down to close SHALL NOT be followed any more. A change of the user's own config SHALL NOT count
as a calendar change.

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

### Requirement: A moved meeting counts down and closes
When the card's meeting moved to another start (the same meeting, not of a recurring series)
and still alerts, the card SHALL keep its last values, hide Join, select Dismiss, and show
"Moved to HH:MM" (with the weekday when not today), then " - closing in N s", counting down from
15; at zero, or at the meeting's end if sooner, it SHALL close. The meeting SHALL alert again for
its new start, if that start is still ahead. Moved but no longer alerting, it closes as
cancelled, declined, quiet or removed, in that order.

#### Scenario: Moved later
- **WHEN** a card is open at 9:59:30 for a 10:00 meeting with `leadSeconds` 60 and a refresh moves it to 15:00
- **THEN** the card shows "Moved to 15:00 - closing in 15 s" with the old title and time and no Join button, closes 15 seconds later, and a new card opens at 14:59

#### Scenario: Moved by one minute
- **WHEN** a card is open at 9:59:30 for a 10:00 meeting with `leadSeconds` 60 and a refresh moves it to 10:01
- **THEN** the card shows "Moved to 10:01 - closing in 15 s", and a card for 10:01 opens at 10:00

#### Scenario: Moved to another day
- **WHEN** a refresh moves the meeting to tomorrow at 9:00
- **THEN** the note reads "Moved to <weekday> 09:00 - closing in 15 s"

#### Scenario: Moved and declined
- **WHEN** a refresh moves the meeting and it is declined
- **THEN** the card shows "Declined in your calendar - closing in 15 s"

#### Scenario: Moved and quiet
- **WHEN** a refresh moves the meeting and it now has `"quiet": true`
- **THEN** the card shows "Quiet in OmaCal - closing in 15 s"

#### Scenario: Moved, declined and quiet
- **WHEN** a refresh moves the meeting, declined and with `"quiet": true`
- **THEN** the card shows "Declined in your calendar - closing in 15 s"

#### Scenario: Moved and cancelled
- **WHEN** a new export of the calendar file moves the card's meeting and marks it cancelled
- **THEN** the card shows "Cancelled in your calendar - closing in 15 s"

#### Scenario: A recurring meeting
- **WHEN** a card is open for a meeting of a recurring series and a refresh no longer holds that occurrence at its start
- **THEN** the card shows "Removed from your calendar - closing in 15 s", never "Moved"

### Requirement: A removed or declined meeting counts down and closes
When the card's meeting is gone from the agenda or no longer alerts, and has not moved, the
card SHALL keep its last values, hide Join, select Dismiss, and show the first that holds:
"Cancelled in your calendar", "Declined in your calendar", "Quiet in OmaCal" (`quiet` exactly
`true`) and "Removed from your calendar", then " - closing in N s", from 15 down. At zero, or at
the meeting's end if sooner, the card SHALL close; Esc (while the card has the keyboard) and
Dismiss SHALL close it at once.

#### Scenario: Cancelled
- **WHEN** a card is open and a refresh no longer holds its meeting
- **THEN** the card shows "Removed from your calendar - closing in 15 s", counts down, and closes 15 seconds later

#### Scenario: Marked cancelled
- **WHEN** a card from the calendar file is open and a new export marks its meeting cancelled
- **THEN** the card shows "Cancelled in your calendar - closing in 15 s" without a Join button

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

### Requirement: A closing card is logged
When a card starts counting down to close because its meeting was removed, cancelled, declined,
made quiet or moved, the service SHALL log one line with the meeting's event id, quoted (`none`
without a valid id), and the note's kind (removed, cancelled, declined, quiet or moved), and
never the meeting's title or other calendar text.

#### Scenario: The closing is logged
- **WHEN** a refresh no longer holds the meeting of an open card titled "Budget review"
- **THEN** the log gets one line with the meeting's event id and "removed", and no line holds "Budget review"

#### Scenario: A moved meeting is logged
- **WHEN** a refresh moves the meeting of an open card to another start
- **THEN** the log gets one line with the meeting's event id and "moved"

#### Scenario: A cancelled meeting is logged
- **WHEN** a new export of the calendar file marks the meeting of an open card cancelled
- **THEN** the log gets one line with the meeting's event id and "cancelled"

#### Scenario: A changed meeting is not a closing
- **WHEN** a refresh brings the card's meeting with another title
- **THEN** no closing line is logged
