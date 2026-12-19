# Spec Delta

## ADDED Requirements

### Requirement: Quiet meetings do not alert
An agenda event whose `quiet` field is exactly `true` SHALL NOT alert, whatever the config; OmaCal
sets it for the titles the user lists under its Quiet events. A missing field or any other value
SHALL count as not quiet. The `status` counts of upcoming alerts and the panel's next meeting
SHALL apply the same rule, and a quiet event SHALL NOT take part in the grouping of
invitations. No setting of Ominous SHALL turn this rule off.

#### Scenario: A quiet hold
- **WHEN** an event titled "Unavailable" starts in one minute and the agenda marks it `"quiet": true`
- **THEN** no card opens for it, and it is not counted as upcoming in `status`

#### Scenario: An OmaCal without the field
- **WHEN** an event has no `quiet` field, as OmaCal before 6.10.0 sends it
- **THEN** it alerts as before

#### Scenario: A value that is not true
- **WHEN** an event's `quiet` is `false`, `"true"`, `1` or `null`
- **THEN** it alerts as before

#### Scenario: A quiet event beside an invitation
- **WHEN** a quiet event and an unanswered invitation both start at 10:00
- **THEN** the invitation gets its own card at its usual time

#### Scenario: The next meeting in the panel
- **WHEN** a quiet event starts at 13:00 and the next meeting that is not quiet at 14:30
- **THEN** the panel and `status` give 14:30 as the next meeting

### Requirement: The journal says why a meeting gets no card
When an event's alert window opens and the event does not alert, the service SHALL log one
line, once for that event and start, with its id, quoted, and the name of the first rule that
refused it, in this order: `declined`, `quiet`, `allDay`, `badStart`, `noLink`, `calendar`. The
line SHALL NOT hold the title or any other text from the calendar. An entry that is not an
event, or whose start is not a date, SHALL NOT be logged.

#### Scenario: A quiet hold
- **WHEN** a quiet event's alert window opens and the next ticks run
- **THEN** the journal has one line `no alert for event "<id>": quiet`, and no other for it

#### Scenario: A calendar not listed
- **WHEN** a meeting in a calendar missing from `calendars` reaches its alert window
- **THEN** the journal says `calendar` for it, once

#### Scenario: Two reasons
- **WHEN** an all-day event is also quiet
- **THEN** the journal says `quiet`

#### Scenario: A meeting that alerts
- **WHEN** a meeting gets its card
- **THEN** no refusal line is logged for it
