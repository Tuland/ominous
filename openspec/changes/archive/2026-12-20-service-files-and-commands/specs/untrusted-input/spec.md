# Spec Delta

## ADDED Requirements

### Requirement: Files read within a size cap
Every file the service reads SHALL have a size cap, checked before its text is parsed: 1 MiB
(1048576 characters) for `ominous.json` and for a theme file, 64 KiB (65536 characters) for
`state.json`, `themes.json`, `overrides.json` and `service.json`. A file over its cap SHALL be
read as a file that cannot be read: its text SHALL NOT be parsed, and the service SHALL go on
with what an unreadable file gives.

#### Scenario: A config file over the cap
- **WHEN** `ominous.json` holds more than 1048576 characters
- **THEN** every key has its default, `status` reports why in `configError`, and alerts go on

#### Scenario: A state file over the cap
- **WHEN** `state.json` holds more than 65536 characters
- **THEN** no saved mode applies: the mode of `ominous.json`, or the default, is used

#### Scenario: A theme choice over the cap
- **WHEN** `themes.json` holds more than 65536 characters
- **THEN** no saved theme applies: the themes of `ominous.json`, or the defaults, are used

#### Scenario: A config file within the cap
- **WHEN** `ominous.json` is the file `config` prints, with every key and its comment
- **THEN** it is read as before, far below the cap

#### Scenario: Saving a config over the cap
- **WHEN** `ominous.json` holds more than 1048576 characters and the user runs `save`
- **THEN** nothing is written, and the reply says the file is over 1 MiB

#### Scenario: An overrides file over the cap
- **WHEN** `overrides.json` holds more than 65536 characters
- **THEN** no panel value applies, and `ignoredOverrides` in `status` says the file is over the cap

#### Scenario: A service file over the cap
- **WHEN** `service.json` holds more than 65536 characters
- **THEN** it is read as a broken file: no pin and no exclusions apply, and alerts go on

### Requirement: The calendar list's cap counts bytes
The size cap on the output of `omacal calendars --json` SHALL be 64 KiB counted in UTF-8 bytes,
as the agenda's cap is counted. No calendar from an output over it SHALL reach the panel; the
list the panel had SHALL stay when the read also ends in an error.

#### Scenario: A calendar list over the cap in bytes
- **WHEN** OmaCal prints a valid calendar list of 65537 UTF-8 bytes whose names are mostly multibyte, so it holds fewer than 65536 characters
- **THEN** the output is refused as too large, and the panel never shows a calendar from it (it keeps the list it had when the read also ends in an error)

#### Scenario: A calendar list within the cap
- **WHEN** OmaCal prints a valid calendar list of multibyte names under 65536 UTF-8 bytes
- **THEN** the panel offers every calendar in it, up to the list's cap
