# Spec Delta

## MODIFIED Requirements

### Requirement: A removed or declined meeting counts down and closes
When the card's meeting is no longer in the agenda or no longer alerts, and has not moved, the card SHALL keep the
meeting's last values, hide Join, select Dismiss, and show "Declined in your calendar" when the
user declined it, else "Removed from your calendar", followed by " - closing in N s", counting
down from 15. At zero, or at the meeting's end if sooner, the card SHALL close; Esc (while the
card has the keyboard) and Dismiss SHALL close it at once.

#### Scenario: Cancelled
- **WHEN** a card is open and a refresh no longer holds its meeting
- **THEN** the card shows "Removed from your calendar - closing in 15 s", counts down, and closes 15 seconds later

#### Scenario: Declined
- **WHEN** a card is open and a refresh holds its meeting declined
- **THEN** the card shows "Declined in your calendar - closing in 15 s" without a Join button

#### Scenario: Closed early
- **WHEN** the countdown shows and the user presses Esc after the input guard
- **THEN** the card closes at once

#### Scenario: Countdown on a card set aside
- **WHEN** the countdown shows on a card set aside and the user presses Esc
- **THEN** the key goes to the focused window, and the card closes at a click on Dismiss or at zero
