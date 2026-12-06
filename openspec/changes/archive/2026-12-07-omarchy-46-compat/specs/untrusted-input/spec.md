## ADDED Requirements

### Requirement: The input guard restarts when the keyboard comes back
When an open card gets the keyboard back from something that took it, such as the lock screen at
an unlock, keys and clicks SHALL be ignored for one second again, with the same rules as when
the card opens.

#### Scenario: Enter right after an unlock
- **WHEN** a card opens while the screen is locked, and the user unlocks and presses Enter within a second
- **THEN** the card stays open and no meeting is joined

#### Scenario: A key after the pause
- **WHEN** the user unlocks, waits a second without keys, and then presses Enter on a card with Join selected
- **THEN** the meeting is joined
