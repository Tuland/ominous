# Spec Delta

## ADDED Requirements

### Requirement: Cancelled meetings do not alert
An event the calendar marks cancelled SHALL NOT alert, whatever the config. The `status` counts
of upcoming alerts and the panel's next meeting SHALL apply the same rule, and a cancelled event
SHALL NOT take part in the grouping of invitations. OmaCal leaves cancelled meetings out of its
agenda; the calendar file marks them.

#### Scenario: A cancelled meeting in the calendar file
- **WHEN** the calendar file is the source and a meeting due in one minute is marked cancelled
- **THEN** no card opens for it, and it is not counted as upcoming in `status`

#### Scenario: Cancelled beside an invitation
- **WHEN** a cancelled meeting and an unanswered invitation both start at 10:00
- **THEN** the invitation gets its own card at its usual time

### Requirement: The calendars setting names OmaCal's calendars
The calendars named in `calendars` SHALL filter OmaCal's meetings only. A meeting from the
calendar file SHALL pass the calendar rule whatever the list holds, and the list SHALL be kept
as it is while the calendar file is the source.

#### Scenario: An OmaCal choice and the calendar file
- **WHEN** `calendars` lists `work@example.com`, OmaCal is not found, and the calendar file names its calendar `Personal`
- **THEN** the calendar file's meetings alert, and `calendars` still lists `work@example.com`

#### Scenario: OmaCal back
- **WHEN** OmaCal is installed again
- **THEN** only meetings of `work@example.com` alert, as before

## MODIFIED Requirements

### Requirement: The journal says why a meeting gets no card
When an event's alert window opens and the event does not alert, the service SHALL log one
line, once for that event and start, with its id, quoted, and the name of the first rule that
refused it, in this order: `cancelled`, `declined`, `quiet`, `allDay`, `badStart`, `noLink`,
`calendar`. The line SHALL NOT hold the title or any other text from the calendar. An entry that
is not an event, or whose start is not a date, SHALL NOT be logged.

#### Scenario: A quiet hold
- **WHEN** a quiet event's alert window opens and the next ticks run
- **THEN** the journal has one line `no alert for event "<id>": quiet`, and no other for it

#### Scenario: A calendar not listed
- **WHEN** a meeting in a calendar missing from `calendars` reaches its alert window
- **THEN** the journal says `calendar` for it, once

#### Scenario: Two reasons
- **WHEN** an all-day event is also quiet
- **THEN** the journal says `quiet`

#### Scenario: Cancelled and declined
- **WHEN** a meeting of the calendar file is both cancelled and declined
- **THEN** the journal says `cancelled`

#### Scenario: A meeting that alerts
- **WHEN** a meeting gets its card
- **THEN** no refusal line is logged for it
