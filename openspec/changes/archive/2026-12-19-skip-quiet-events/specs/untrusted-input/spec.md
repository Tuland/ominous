# Spec Delta

## MODIFIED Requirements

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

### Requirement: A moved meeting counts down and closes
When the card's meeting moved to another start (the same meeting, not of a recurring series)
and still alerts, the card SHALL keep its last values, hide Join, select Dismiss, and show
"Moved to HH:MM" (with the weekday when not today), then " - closing in N s", counting down from
15; at zero, or at the meeting's end if sooner, it SHALL close. The meeting SHALL alert again for
its new start, if that start is still ahead. Moved but no longer alerting, it closes as declined, quiet or
removed.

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

#### Scenario: A recurring meeting
- **WHEN** a card is open for a meeting of a recurring series and a refresh no longer holds that occurrence at its start
- **THEN** the card shows "Removed from your calendar - closing in 15 s", never "Moved"
