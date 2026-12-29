# Spec Delta

## ADDED Requirements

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
