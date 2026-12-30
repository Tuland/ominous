# Spec Delta

## ADDED Requirements

### Requirement: Translations are shipped files of a bounded size
The plugin SHALL read translations only from its own folder. Each shipped translation file SHALL be
at most 64 KiB. A translation SHALL reach the user only as plain text, and nothing SHALL be decided
by reading one.

#### Scenario: A translation file too large
- **WHEN** a shipped translation file is larger than 65536 bytes
- **THEN** the unit tests fail and name it

#### Scenario: Markup in a translation
- **WHEN** a translation holds `<b>` or `<img src="https://example.com/x.png">`
- **THEN** the card and the panel show those characters as they are, and nothing is loaded

## MODIFIED Requirements

### Requirement: Warning about an unrecognized link
For an unrecognized link, the card SHALL show a warning right over the buttons from the moment it
opens: that the site is not recognized and its URL is to be checked or, when the host contains
characters outside ASCII, that the URL may be fake, first, and then that its letters are unusual.
The warning SHALL be plain text from a fixed vocabulary, never the host, which is on the Join
button. It SHALL be whole and cover nothing. It SHALL NOT invite the user to add the host to the recognized ones.

#### Scenario: From the start
- **WHEN** the card opens for a link whose host is `evil.example`
- **THEN** the warning over the buttons says that the site is not recognized and to check the URL below, and stays the same when the selection moves

#### Scenario: A host that imitates another
- **WHEN** the host of the link is `m\u0435et.google.com`, with a Cyrillic letter
- **THEN** in English the warning says "Possible fake URL: unusual letters."

#### Scenario: A very long host
- **WHEN** a meeting link's host is 2000 characters long
- **THEN** the warning is the same as for a short host, and the countdown and the caption stay in view

### Requirement: Files read within a size cap
Every file the service reads, except the plugin's own translations, SHALL have a size cap, checked
before its text is parsed: 1 MiB (1048576 characters) for `ominous.json` and for a theme file, 64
KiB (65536 characters) for `state.json`, `themes.json`, `overrides.json` and `service.json`. A
file over its cap SHALL be read as a file that cannot be read: its text SHALL NOT be parsed, and
the service SHALL go on with what an unreadable file gives.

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
