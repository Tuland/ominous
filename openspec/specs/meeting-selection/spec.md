# meeting-selection Specification

## Purpose
Decides which calendar events raise an alert, and how many cards a crowd of them may open, so
the card takes over the screen only for the meetings the user wants to be interrupted for.

## Requirements

### Requirement: Only meetings with a join link
`ominous.json` SHALL accept `onlyWithLink`, a boolean, default `false`; any value other than
`true` SHALL read as `false`. When it is `true`, an event SHALL alert only if it has a join link
the card can open: an `https://` URL in the event's conference link. A link that appears only in
the event's location, a non-`https` link and an empty one SHALL NOT count. The `status` counts of
upcoming alerts SHALL apply the same rule.

#### Scenario: Default keeps every meeting
- **WHEN** `onlyWithLink` is not set and a meeting has no conference link
- **THEN** the meeting alerts as before

#### Scenario: A meeting without a link is skipped
- **WHEN** `onlyWithLink` is `true` and a meeting has no conference link
- **THEN** no alert is shown for it, and it is not counted as upcoming in `status`

#### Scenario: A meeting with a join link alerts
- **WHEN** `onlyWithLink` is `true` and a meeting's conference link is `https://meet.google.com/abc-defg-hij`
- **THEN** the meeting alerts, with its Join button

#### Scenario: An insecure link does not count
- **WHEN** `onlyWithLink` is `true` and a meeting's conference link is `http://example.com/call`
- **THEN** no alert is shown for it

#### Scenario: A value that is not true
- **WHEN** `onlyWithLink` is `"yes"` or `1`
- **THEN** it reads as `false` and every meeting alerts

### Requirement: One card per group of meetings
When an alert fires for an event, every other alertable event that the user has not confirmed
(neither accepted nor organizes) and that starts at the same time or within the following 60
seconds SHALL be marked as alerted, so it SHALL NOT open a card of its own. An event the user
accepted or organizes SHALL always get its own card, and among events starting at the same time
it SHALL be alerted first. An event whose start is not a date (missing, not a finite number, or
beyond what a date can hold) SHALL NOT be alertable.

#### Scenario: A flood of invitations for the same time
- **WHEN** fifty unanswered invitations start at the same minute and the first alert fires
- **THEN** no other card opens for those fifty events

#### Scenario: Invitations spread a few seconds apart
- **WHEN** forty unanswered invitations start five seconds apart from each other
- **THEN** at most one card a minute opens for them

#### Scenario: An accepted meeting at the time of an invitation
- **WHEN** an unanswered invitation and an accepted meeting start at 10:00
- **THEN** the accepted meeting's card opens first, and it is not swallowed by the invitation's

#### Scenario: A late meeting and the next one
- **WHEN** an alert fires for a meeting that started 90 seconds ago and another starts in 40 seconds
- **THEN** the second meeting gets its own card

#### Scenario: A later meeting still alerts
- **WHEN** a card fired for a 10:00 meeting and another meeting starts at 10:30
- **THEN** the 10:30 meeting alerts when its own window opens

#### Scenario: A start out of range
- **WHEN** an event's start is `1e300`
- **THEN** it does not alert and `status` still answers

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
