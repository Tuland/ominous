# Spec Delta

## ADDED Requirements

### Requirement: The calendar file in the header
While the calendar file is the source, the header SHALL show right under its line, before the
line about the config file, a caption with the age of the file's last change, taken as its
export, in calendar days
("Calendar file, 3 days old"), or the error of a read that failed ("Calendar file too large").
Hovering the line SHALL give the same age in a sentence ("From your calendar file, exported 3
days ago"). While OmaCal is the source, the header SHALL show neither.

#### Scenario: Exported today or yesterday
- **WHEN** the calendar file last changed today, or yesterday
- **THEN** the caption says "Calendar file, from today", or "Calendar file, 1 day old", and the line's tooltip "From your calendar file, exported today", or "exported 1 day ago"

#### Scenario: A file that cannot be read
- **WHEN** the calendar file is the source and its last read was refused as unreadable
- **THEN** the caption says "Calendar file unreadable"

#### Scenario: Exported three days ago
- **WHEN** the calendar file is the source and was last changed three calendar days ago
- **THEN** the header shows the next meeting's time or "No meeting ahead", and under it "Calendar file, 3 days old"

#### Scenario: A file too large
- **WHEN** the calendar file is the source and its last read was refused as too large
- **THEN** the caption says "Calendar file too large", and the line still shows the next meeting read before

#### Scenario: OmaCal in use
- **WHEN** OmaCal is the source and a calendar file exists
- **THEN** the header has no caption and the line has no hover tip, as before

### Requirement: Calendars while the calendar file is the source
While the calendar file is the source, the Calendars row SHALL show "All calendars", SHALL offer
neither "All", "Choose" nor its Reset, and SHALL show the calendar file's calendar name, when the
file gives one, as plain text that cannot be ticked. OmaCal's calendars SHALL NOT be listed. When
`calendars` is not empty, the row SHALL say "Your OmaCal calendar choice is kept". The panel SHALL
NOT change `calendars` from this row.

#### Scenario: The calendar file's calendar
- **WHEN** the calendar file is the source, names its calendar `work@example.com`, and `calendars` is empty
- **THEN** the row shows "All calendars" and `work@example.com`, with no menu and no tick

#### Scenario: An OmaCal choice kept
- **WHEN** the calendar file is the source and `calendars` lists `Personal`
- **THEN** the row shows "All calendars" and "Your OmaCal calendar choice is kept", and `status` still lists `Personal` in `calendars`

#### Scenario: Saved with an OmaCal choice
- **WHEN** the calendar file is the source, `calendars` was set from the panel to `Personal`, and the user presses "Save to config file"
- **THEN** `ominous.json` gets `calendars` `["Personal"]`, as the saved settings are the ones in use

## MODIFIED Requirements

### Requirement: Panel header
The panel SHALL open with a header that holds the icon, the name "Ominous" and the start time
of the next meeting that alerts, or a line saying that none is ahead. When none is ahead, the
`omacal` command was not found and there is no calendar file, that line SHALL say "OmaCal not
found", with a tooltip naming omacal.app and the calendar file's path as plain text, never a link
or an install command. The header SHALL never show a meeting's title, place, calendar or link.

#### Scenario: No meeting ahead
- **WHEN** the panel is ready, the last agenda read did not end with exit code 127 (command not found), and no meeting in the agenda will alert
- **THEN** the header shows the icon, "Ominous" and a line saying no meeting is ahead

#### Scenario: OmaCal missing
- **WHEN** the panel is ready, the `omacal` command is not on the PATH, so the last agenda read could not run it, there is no calendar file, and no meeting read earlier will alert
- **THEN** the header line and the icon's tooltip say "OmaCal not found", and hovering the line shows that Ominous reads meetings from OmaCal, available from omacal.app, or from a calendar file saved as `~/.config/omarchy/ominous.ics`

#### Scenario: OmaCal missing and a calendar file
- **WHEN** the `omacal` command is not on the PATH and the calendar file holds no meeting that will alert
- **THEN** the header line says no meeting is ahead, not "OmaCal not found"

#### Scenario: OmaCal installed afterwards
- **WHEN** OmaCal is installed while the panel says "OmaCal not found"
- **THEN** after the next agenda read that works, the line shows the next meeting's time or that none is ahead, and the header line has no hover tip

#### Scenario: OmaCal missing during start
- **WHEN** the last agenda read could not run `omacal` and the service is not ready yet
- **THEN** the header says Ominous is starting, and the header line has no hover tip

#### Scenario: Meetings read before OmaCal went missing
- **WHEN** the `omacal` command disappears, there is no calendar file, and a meeting read before still alerts
- **THEN** the header still shows that meeting's start time
