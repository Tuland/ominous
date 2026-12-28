# service-log Specification

## Purpose

Defines what the service writes to the shell's log: one line per change of state, read errors
when they change, failures as warnings, never text that came from outside, and the last line
in `status` as `lastEvent`.

## Requirements

### Requirement: One line per change of state
The service SHALL write one line to the shell's log, prefixed `ominous:`, when its state
changes, and SHALL NOT write a line on a poll or a tick where nothing changed. It SHALL NOT
write the same line twice in a row.

#### Scenario: A card kept as it is
- **WHEN** a refresh brings the card's meeting unchanged
- **THEN** no line is logged for it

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

### Requirement: Failures are warnings
A line that reports something that failed or was refused (a read or a save that failed, a file
or value ignored, a theme that cannot be read, an alert the shell could not show) SHALL be
written at warning level; every other line SHALL be written at the plain level.

#### Scenario: A save that fails
- **WHEN** `overrides.json` cannot be written
- **THEN** the log line saying so is a warning

#### Scenario: An alert shown
- **WHEN** a card opens for a meeting
- **THEN** its line is at the plain level

### Requirement: Log lines hold no outside text
A log line SHALL hold only key names, event ids, the paths of the service's own folders and
files, numbers and fixed words. It SHALL NOT hold a meeting's title, place, link or calendar name, nor a value
read from `ominous.json`, `overrides.json`, a state file or a theme file. A key or id read from
outside SHALL be quoted and escaped, on one line.

#### Scenario: A refused calendar list
- **WHEN** `overrides.json` holds a `calendars` list of 65 names
- **THEN** the log names `calendars` and no calendar name

#### Scenario: A closing card of a titled meeting
- **WHEN** the meeting "Budget review" of an open card is removed
- **THEN** no log line holds "Budget review"

### Requirement: The last event in status
`status` SHALL report `lastEvent`, the last line the service logged without its prefix, and
`lastEventAt`, when it was logged as an ISO 8601 time; before the first line, `lastEvent` SHALL
be empty and `lastEventAt` null. Lines the card logs SHALL NOT change them. During a demo,
`status` SHALL report them empty and null, as it reports every other value of the user's.

#### Scenario: After an alert
- **WHEN** a card opened for event 211, and nothing was logged after
- **THEN** `status` shows `lastEvent` as the line naming event 211, and `lastEventAt` its time

#### Scenario: During a demo
- **WHEN** a demo runs
- **THEN** `status` shows `lastEvent` empty and `lastEventAt` null
