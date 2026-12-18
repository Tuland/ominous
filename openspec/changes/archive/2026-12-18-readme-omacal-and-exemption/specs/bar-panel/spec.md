# Spec Delta

## MODIFIED Requirements

### Requirement: Panel header
The panel SHALL open with a header that holds the icon, the name "Ominous" and the start time
of the next meeting that alerts, or a line saying that none is ahead. When no meeting is ahead
because the last agenda read did not find the `omacal` command, that line SHALL say "OmaCal not
found", with a tooltip that says Ominous reads meetings from OmaCal and names omacal.app as
plain text, never a link or an install command. The header SHALL never show a meeting's title,
place, calendar or link.

#### Scenario: No meeting ahead
- **WHEN** the panel is ready, the last agenda read did not end with exit code 127 (command not found), and no meeting in the agenda will alert
- **THEN** the header shows the icon, "Ominous" and a line saying no meeting is ahead

#### Scenario: OmaCal missing
- **WHEN** the panel is ready, the `omacal` command is not on the PATH, so the last agenda read could not run it, and no meeting read earlier will alert
- **THEN** the header line and the icon's tooltip say "OmaCal not found", and hovering the line shows that Ominous reads meetings from OmaCal, available from omacal.app

#### Scenario: OmaCal installed afterwards
- **WHEN** OmaCal is installed while the panel says "OmaCal not found"
- **THEN** after the next agenda read that works, the line shows the next meeting's time or that none is ahead, and the header line has no hover tip

#### Scenario: OmaCal missing during start
- **WHEN** the last agenda read could not run `omacal` and the service is not ready yet
- **THEN** the header says Ominous is starting, and the header line has no hover tip

#### Scenario: Meetings read before OmaCal went missing
- **WHEN** the `omacal` command disappears and a meeting read before still alerts
- **THEN** the header still shows that meeting's start time
