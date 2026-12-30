# calendar-file Specification

## Purpose

Lets Ominous alert without OmaCal, from a calendar file the user exports, with fewer features:
when the file is read, within which bounds, what it gives and what it does not.

## Requirements

### Requirement: The calendar file is read only without OmaCal
The service SHALL read meetings from `~/.config/omarchy/ominous.ics` only while the last agenda
read could not find the `omacal` command (exit code 127). Whenever OmaCal runs, its agenda SHALL
be the only one used and the calendar file SHALL NOT be read. Any other OmaCal failure SHALL keep
the meetings read before, as without a calendar file. No setting and no command SHALL choose the
source, and Ominous SHALL never write the calendar file.

#### Scenario: OmaCal installed and a calendar file present
- **WHEN** `omacal` runs and `~/.config/omarchy/ominous.ics` exists
- **THEN** only OmaCal's meetings alert, and `status` says the calendar file is not in use

#### Scenario: No OmaCal, a calendar file
- **WHEN** the `omacal` command is not found and the calendar file holds a meeting starting in 2 minutes
- **THEN** the meeting's card opens at its usual time

#### Scenario: Neither
- **WHEN** the `omacal` command was never found and there is no calendar file
- **THEN** no meeting alerts, and the panel says "OmaCal not found" as before

#### Scenario: OmaCal hangs
- **WHEN** OmaCal is installed and an agenda read times out
- **THEN** the meetings read before stay in use, and the calendar file is not read

#### Scenario: OmaCal installed later
- **WHEN** the calendar file is the source and OmaCal gets installed
- **THEN** from the next agenda read that works, only OmaCal's meetings are used

### Requirement: A new export is used without a restart
The calendar file SHALL be read again when it changes, and its meetings SHALL be used from the
next check of the alert window. A meeting added to the calendar after the last export SHALL NOT
alert until the file is exported again. A calendar file that is removed SHALL give no meetings.

#### Scenario: Exported again
- **WHEN** the calendar file is the source and the user saves a new export over it
- **THEN** the new export's meetings are used within a minute, without a restart

#### Scenario: Exported twice in one second
- **WHEN** the calendar file is replaced twice within the same second, or by a copy that keeps the old change time
- **THEN** the last copy's meetings are used within a minute

#### Scenario: The file removed
- **WHEN** the calendar file is the source and the user deletes it
- **THEN** its meetings no longer alert, and the panel says "OmaCal not found"

#### Scenario: A meeting added after the export
- **WHEN** a meeting is added in the calendar app after the last export
- **THEN** it does not alert until the file is exported again

### Requirement: A bounded read of the calendar file
The service SHALL read at most 8 MiB (8388608 bytes) of the calendar file and stop after one
more byte. A larger file, a file that cannot be read, a file that is not an iCalendar calendar,
and a file cut short (no end of the calendar) SHALL be refused: the error SHALL be named in
`status` and the log, and the meetings read before SHALL stay in use until a read works.

#### Scenario: At the limit
- **WHEN** the calendar file is exactly 8388608 bytes of valid iCalendar text
- **THEN** it is read and used

#### Scenario: One byte over
- **WHEN** the calendar file is 8388609 bytes
- **THEN** `status` shows `lastError` "calendar file too large", and a meeting read before still alerts when it is due

#### Scenario: Cut short
- **WHEN** the calendar file stops before its end, as a copy still being written does
- **THEN** it is refused as unreadable and the meetings read before stay in use

#### Scenario: Text outside ASCII
- **WHEN** the calendar file is over 8388608 bytes but under 8388608 characters
- **THEN** it is refused as too large

### Requirement: Bounded work on the calendar file
A read of the calendar file SHALL be stopped after 30 seconds and killed 5 seconds later, as the
agenda read is. A file with more than 20,000 events, or more than 20,000 excluded dates, SHALL be
refused as too large.

#### Scenario: A read that hangs
- **WHEN** the calendar file is a named pipe that nothing writes
- **THEN** the read stops within 35 seconds, `status` names the error, and the meetings read before stay in use

#### Scenario: Too many excluded dates
- **WHEN** the calendar file's series exclude 20,001 dates
- **THEN** it is refused as too large and the meetings read before stay in use

#### Scenario: Too many events
- **WHEN** the calendar file holds 20,001 events within 8 MiB
- **THEN** it is refused as too large and the meetings read before stay in use

### Requirement: Bounded recurrences and time zones
These SHALL NOT be read, and SHALL be counted as not read: a series that needs more than 10,000
steps (days looked at), every series left once a read or a poll has used 100,000 steps, a series
that takes one window past 20,000 occurrences or has a rule part with more than 32 values, and
the events of time zones past 256 changes of offset described in the file.

#### Scenario: Too many changes of offset
- **WHEN** the file's time zones describe more than 256 changes of offset
- **THEN** the events of the zones past the bound do not alert, and are counted as not read

#### Scenario: A series too long to walk
- **WHEN** a daily series starts 40 years ago with a `COUNT` of 20,000
- **THEN** none of its occurrences alerts, it is counted as not read, and the file's other meetings alert

### Requirement: Times in the calendar file
A time with a time zone SHALL be read with that zone's definition in the file itself, a time in
UTC as UTC, a time with neither as local time, and a date alone as an all-day event. An event
whose time zone the file does not define SHALL be skipped, and counted in `status` among the
events the calendar file could not read; no zone name SHALL reach the log. An end or a duration
more than 100 years after the start SHALL read as none.

#### Scenario: Across the change to summer time
- **WHEN** a weekly meeting at 10:00 in `Europe/Rome`, defined in the file, falls in the weeks before and after the change to summer time
- **THEN** it alerts before 10:00 local time in both weeks

#### Scenario: A time zone named by Outlook
- **WHEN** an Outlook export gives a meeting at 15:00 in `W. Europe Standard Time` and defines that zone in the file
- **THEN** the meeting alerts before 15:00 of that zone

#### Scenario: No end
- **WHEN** a timed event has neither an end nor a duration
- **THEN** it alerts as a meeting that ends when it starts

#### Scenario: A zone the file does not define
- **WHEN** an event names a time zone the file has no definition for
- **THEN** the event does not alert, and `status` counts it as not read

### Requirement: Recurring meetings from the calendar file
A recurring event SHALL alert on each occurrence in the alert window, computed again on every
poll, for daily, weekly, monthly and yearly rules with interval (at most 1,000), count, end date, weekdays (with
their place in the month), month days, months, set positions and week start. A removed
occurrence SHALL NOT alert; a changed one SHALL alert as changed. Any other rule part, added
dates (`RDATE`), or a change to an occurrence and all the following ones SHALL skip the series,
counted as not read.

#### Scenario: Every week without a new export
- **WHEN** a weekly meeting was exported once, weeks ago
- **THEN** it alerts each week

#### Scenario: A cancelled series
- **WHEN** a series is marked cancelled and one of its occurrences was moved before that
- **THEN** neither the series nor the moved occurrence gets a card

#### Scenario: One occurrence removed
- **WHEN** a weekly series excludes this week's date
- **THEN** no card opens this week, and next week's occurrence alerts

#### Scenario: One occurrence moved
- **WHEN** this week's occurrence of a weekly 10:00 meeting is moved to 11:00
- **THEN** it alerts before 11:00, and not before 10:00

#### Scenario: The last Friday of the month
- **WHEN** a monthly rule says the last Friday
- **THEN** it alerts on the last Friday of each month

#### Scenario: A rule out of reach
- **WHEN** a series repeats every hour
- **THEN** none of its occurrences alerts, and `status` counts the series as not read

#### Scenario: Added dates
- **WHEN** a series adds dates with `RDATE`
- **THEN** none of its occurrences alerts, and `status` counts the series as not read

### Requirement: Join links from the calendar file
The join link of an event SHALL be the first of these properties the event holds, in this
order: `X-GOOGLE-CONFERENCE`, `X-MICROSOFT-SKYPETEAMSMEETINGURL`, `CONFERENCE`; it then passes
the same checks as OmaCal's links. A link written only in the event's place, description or
`URL` SHALL NOT be a join link. No setting SHALL change this list.

#### Scenario: A Google export
- **WHEN** an event holds `X-GOOGLE-CONFERENCE:https://meet.google.com/abc-defg-hij`
- **THEN** its card offers Join on that link

#### Scenario: A Teams link
- **WHEN** an event holds only `X-MICROSOFT-SKYPETEAMSMEETINGURL` with a `https://teams.microsoft.com/` link
- **THEN** its card offers Join on that link

#### Scenario: A link in the description only
- **WHEN** an event's description holds a meeting link and no property of the list does
- **THEN** its card has no Join button, and with `onlyWithLink` it does not alert

### Requirement: Answers and cancellations from the calendar file
The calendar file's owner SHALL be the attendee whose address equals the calendar's name, case
ignored, when that name is an e-mail address (one `@`, no spaces). The owner's answer SHALL be the event's answer, and the event
SHALL count as organized by the user when its organizer is the owner. Without an owner, every
event SHALL count as not answered and not organized. An event marked cancelled SHALL count as
cancelled.

#### Scenario: Declined in a Google export
- **WHEN** the calendar is named `work@example.com` and that attendee declined a meeting
- **THEN** the meeting gets no card, and the journal says `declined`

#### Scenario: An attendee with parameters
- **WHEN** the calendar is named `Work@Example.com` and an attendee is written `ATTENDEE;CN=Work;PARTSTAT=DECLINED:mailto:work@example.com`
- **THEN** that attendee is the owner, and the meeting counts as declined

#### Scenario: No owner
- **WHEN** the calendar's name is not an e-mail address
- **THEN** each meeting alerts as an invitation not yet answered

#### Scenario: Cancelled
- **WHEN** an event of the calendar file is marked cancelled
- **THEN** it gets no card, and the journal says `cancelled`

### Requirement: What the calendar file does not give
Meetings from the calendar file SHALL never count as quiet: OmaCal's quiet events do not apply
to them. The file's calendar SHALL be the only calendar it gives, by the name the file states,
or no name.

#### Scenario: A meeting OmaCal would keep quiet
- **WHEN** the calendar file is the source and holds a meeting titled as one of OmaCal's quiet events
- **THEN** it alerts

#### Scenario: The calendar's name
- **WHEN** the calendar file names its calendar `work@example.com`
- **THEN** its meetings show `work@example.com` as their calendar on the card

### Requirement: The sources in status
`status` SHALL report the source in use (OmaCal, the calendar file, or none yet) and, for each
source, whether it is in use and the kind of its last read error. For the calendar file it SHALL
also report when the file last changed and how many events it could not read. It SHALL never
report a meeting's title, place or link; the calendar's name SHALL reach it only as OmaCal's
calendar names do.

#### Scenario: The calendar file in use
- **WHEN** the calendar file is the source, exported 3 days ago
- **THEN** `status` names the calendar file as the source, gives the file's change time, and OmaCal's error kind says it was not found

#### Scenario: OmaCal in use
- **WHEN** OmaCal is the source
- **THEN** `status` names OmaCal as the source, and the calendar file as not in use

### Requirement: The calendar file in any system language
The calendar file SHALL be read in the same way whatever language and number format the system uses.

#### Scenario: Decimals with a comma
- **WHEN** the system writes decimals with a comma, as in Italian, and a valid calendar file is the source
- **THEN** its meetings alert, and `status` reports no error

#### Scenario: A new export with a comma
- **WHEN** the system writes decimals with a comma and the user saves a new export over the file
- **THEN** the new export's meetings are used within a minute, without a restart
