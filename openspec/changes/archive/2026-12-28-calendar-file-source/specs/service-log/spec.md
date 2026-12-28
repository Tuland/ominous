# Spec Delta

## MODIFIED Requirements

### Requirement: The changes logged
The log SHALL get a line for: what happened to the card on screen after a refresh (forgotten,
closed, updated, or an update the shell refused), a state file applied or the service's own
write recognized and skipped, a hold started and ended, a demo started and ended, the source of
meetings changed (OmaCal, the calendar file, or none), and the input the card ignored while its
input guard ran, once each time the guard starts (the card opens, moves, or gets the keyboard
back).

#### Scenario: A forgotten card
- **WHEN** the user closes an agenda card and the next refresh forgets it
- **THEN** the log gets one line naming the meeting's event id, quoted, and the word `forget`

#### Scenario: A hold
- **WHEN** the user runs `hold 30`, and it runs out
- **THEN** the log gets one line when it starts and one when it ends

#### Scenario: Keys pressed while the card ignores input
- **WHEN** the user presses three keys in the first second after a card opens
- **THEN** the log gets one line saying the card ignored input, not three

#### Scenario: The calendar file becomes the source
- **WHEN** OmaCal is not found and the calendar file is read, for a day of polls
- **THEN** the log has one line saying the meetings come from the calendar file, not one per poll

### Requirement: Read errors logged when they change
A failed read of the agenda, of the calendar file or of the calendar list SHALL be logged when
its error differs from the previous read's, and once more, as a plain line, when a read works
again. The same error on the next poll SHALL NOT be logged again. A calendar list that cannot be
used (over its cap, or not a list) SHALL be logged with that reason, as a failed command is; what
the panel shows for it does not change.

#### Scenario: OmaCal missing for a day
- **WHEN** `omacal` is not installed and the agenda is polled every 60 seconds for a day
- **THEN** the log has one line for the error, not one per poll

#### Scenario: OmaCal back
- **WHEN** the agenda read fails, then works again
- **THEN** the log gets one line for the error and one saying the agenda is read again

#### Scenario: A calendar list over its cap
- **WHEN** `omacal calendars --json` prints more than 64 KiB
- **THEN** the log names the list as too large, and no calendar from it reaches the panel

#### Scenario: A calendar file over its cap
- **WHEN** the calendar file is the source and grows over 8 MiB
- **THEN** the log names the calendar file as too large once, and no text from the file reaches the log
