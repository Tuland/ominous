# Spec Delta

## ADDED Requirements

### Requirement: Panel text is plain text
Every text the bar panel and its tooltip show from a file SHALL be shown as plain text, never as
markup. This covers theme names, emoji, calendar names, join hosts and setting values. Each SHALL
stay on one line, cut to fit its row. Calendar names SHALL be cleaned as on the card: control
and direction-override characters SHALL NOT break or reorder the row. The panel SHALL never show a meeting's title, place,
calendar or link.

#### Scenario: Markup in a calendar name
- **WHEN** `ominous.json` lists the calendar `<img src="https://example.invalid/x">`
- **THEN** the panel shows those characters as they are, loads nothing, and keeps the row on one line

#### Scenario: A direction override in a calendar name
- **WHEN** `ominous.json` lists a calendar whose name holds U+202E or a line break
- **THEN** the panel shows the name on one line, in the order its characters were written

#### Scenario: Meeting text stays out
- **WHEN** a meeting titled "Salary review" is the next one that alerts
- **THEN** neither the panel nor the tooltip shows its title

### Requirement: The panel starts programs without a shell
Every program the panel starts SHALL get its arguments as a list that no shell reads: the
editor launcher for "Open config", with the path of `ominous.json` as its one argument, and on
the fallback path `omarchy-shell` with the `ominous` command and its argument.

#### Scenario: Launching the editor
- **WHEN** the user presses "Open config"
- **THEN** the launcher starts with the config path as its only argument, through no shell

#### Scenario: A command on the fallback path
- **WHEN** the panel has no service object and the user pins the character `boss`
- **THEN** `omarchy-shell` starts with the arguments `ominous`, `pin` and `boss`, through no shell

### Requirement: Calendar names from OmaCal
The calendar list the panel offers SHALL come from `omacal calendars --json`, read by the service
with a time limit and a size cap, never by the widget. Each name SHALL be cleaned to one line
(`Logic.cleanText`) and the list capped; a host typed in the panel SHALL pass the same check as
`joinHosts`.

#### Scenario: A name with a direction override
- **WHEN** OmaCal reports a calendar named with U+202E and a line break
- **THEN** the panel shows it as one line, without the override, and no control receives the raw name

