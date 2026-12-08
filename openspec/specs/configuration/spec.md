# configuration Specification

## Purpose
Defines how Ominous reads `ominous.json` (comments, unknown keys, refused values, unreadable files) and how the
user sees the complete effective configuration, with the example file and the JSON Schema that go
with it, without Ominous ever writing the user's file.

## Requirements

### Requirement: Comments and trailing commas in the config file
`~/.config/omarchy/ominous.json` SHALL be read as JSON that may also contain `//` line comments
and a trailing comma before a closing `]` or `}`. Text inside a string, including `//`, SHALL be
read as part of the string. A UTF-8 byte order mark at the start of the file SHALL be ignored.
A file without comments, trailing commas or a byte order mark SHALL read exactly as before. A
file that holds nothing but comments and white space SHALL read as an empty file.

#### Scenario: A commented-out option
- **WHEN** `ominous.json` holds `{ "leadSeconds": 120, // "dim": 0.5` on one line and `}` on the next
- **THEN** the lead time is 120 seconds and `dim` keeps its default

#### Scenario: A link inside a string
- **WHEN** a string value in `ominous.json` contains `https://example.com/a//b`
- **THEN** the value is read whole, `//` included

#### Scenario: A byte order mark
- **WHEN** `ominous.json` starts with the UTF-8 byte order mark and is otherwise valid
- **THEN** it is read as if the mark were absent

#### Scenario: A trailing comma
- **WHEN** the last element of a list or object in `ominous.json` is followed by a comma
- **THEN** the file is read as if the comma were absent

#### Scenario: Only comments
- **WHEN** `ominous.json` holds only `// nothing yet`, or only blank lines
- **THEN** every key has its default and `configError` is empty

### Requirement: Unknown and unreadable config reported
Keys in `ominous.json` that Ominous does not use SHALL be ignored and reported, except
`$schema`, which editors use and Ominous ignores silently: the `status`
command SHALL list them in `unknownKeys`, and the shell log SHALL name them each time the file
is read. A value of a known key that Ominous ignores (wrong type, out of range, an invalid list
entry) SHALL be reported the same way in `ignoredValues`, naming the key and the value. A file
that cannot be read SHALL give the defaults for every key, and `status` SHALL report why in
`configError`. None of these SHALL show anything on the alert card. Names and values SHALL be
printed escaped, each on one line, a key nested under `themes` included. A file that is absent
SHALL give the defaults without a `configError`; a file that exists but cannot be read SHALL set
it.

#### Scenario: A misspelt key
- **WHEN** `ominous.json` holds `{ "leadsecond": 30 }`
- **THEN** the lead time keeps its default, `status` lists `leadsecond` in `unknownKeys`, and the shell log names it

#### Scenario: A value out of range
- **WHEN** `ominous.json` holds `{ "leadSeconds": 9999 }`
- **THEN** the lead time keeps its default, and `ignoredValues` in `status` and the shell log name `leadSeconds` and `9999`

#### Scenario: A value that is normalized, not ignored
- **WHEN** `ominous.json` holds `{ "leadSeconds": 90.4, "calendars": ["Work@Example.com"] }`
- **THEN** the lead time is 90, the calendar is matched without regard to case, and `ignoredValues` is empty

#### Scenario: A calendar entry that is not text
- **WHEN** `ominous.json` holds `{ "calendars": [{ "toString": null }, "Work"] }`
- **THEN** the file is read, `work` is the only calendar, and `ignoredValues` names the other entry

#### Scenario: A key with a line break
- **WHEN** `ominous.json` has an unknown key whose name contains an escaped line break
- **THEN** the shell log names it on a single line, with the line break escaped

#### Scenario: A file that is not an object
- **WHEN** `ominous.json` holds `[]`, `5`, `null` or `{ "themes": [] }`
- **THEN** every key has its default, and `ignoredValues` in `status` names the file or `themes` and the value

#### Scenario: A misspelt mode inside themes
- **WHEN** `ominous.json` holds `{ "themes": { "Playful": "boss" } }`
- **THEN** the playful theme keeps its default and `ignoredValues` names `themes.Playful`

#### Scenario: A line break in a key under themes
- **WHEN** `ominous.json` holds `{ "themes": { "a\nb": "x" }, "leadSeconds": 30 }`, the key written with an escaped line break
- **THEN** `ignoredValues` and the shell log name it on one line, and the output of `config` reads back with `leadSeconds` 30

#### Scenario: A file that cannot be read
- **WHEN** `ominous.json` exists but the user cannot read it
- **THEN** every key has its default and `status` reports a non-empty `configError`

#### Scenario: Broken JSON
- **WHEN** `ominous.json` is not valid even with comments and trailing commas allowed
- **THEN** every key has its default and `status` reports a non-empty `configError`

#### Scenario: A clean file
- **WHEN** `ominous.json` holds only known keys with valid values
- **THEN** `unknownKeys`, `ignoredValues` and `configError` are all empty

### Requirement: Printing the complete config
The `config` IPC command SHALL print a complete config file in the format above: every key
Ominous reads, in a fixed order, each with a one-line comment saying what it does, set to the
user's value when `ominous.json` sets it and to the default otherwise. When the file has unknown
keys or ignored values, comments at the top SHALL list them, escaped so that each stays on its
comment line. The command SHALL NOT write or change any file. Its output SHALL read back to the
same configuration.

#### Scenario: Seeing a key added by an update
- **WHEN** the user's `ominous.json` sets only `leadSeconds` and they run `omarchy-shell ominous config`
- **THEN** the output shows `leadSeconds` with their value and every other key with its default, each with its comment

#### Scenario: Round trip
- **WHEN** the output of `config` is saved as `ominous.json`
- **THEN** the effective configuration is the same as before

#### Scenario: Nothing is written
- **WHEN** the user runs `config`
- **THEN** `ominous.json` and every other file are unchanged

#### Scenario: Ignored values at the top
- **WHEN** `ominous.json` holds `{ "leadSeconds": 9999 }` and the user runs `config`
- **THEN** a comment at the top names `leadSeconds` and `9999`, and the key below shows the default 60

#### Scenario: An unknown key with a line break
- **WHEN** `ominous.json` has an unknown key whose name contains an escaped line break and the user runs `config`
- **THEN** the output still reads back to the same configuration, with no error

#### Scenario: The defaults of an older epoch
- **WHEN** a user at epoch 1 with no `ominous.json` runs `config`
- **THEN** the output shows `mode` `professional` and `themes.playful` `marine`

### Requirement: Example config file
The repository SHALL contain `docs/ominous.example.jsonc`, equal to the output of `config` for
an absent `ominous.json` at the latest epoch: every key at its latest default, with its comment.

#### Scenario: The example falls behind
- **WHEN** a key, a default or a comment changes in the code and the example file is not regenerated
- **THEN** the unit tests fail and say how to regenerate it

### Requirement: JSON Schema for editors
The repository SHALL contain `docs/ominous.schema.json`, a JSON Schema describing every key
Ominous reads: its type, its allowed values or range, its default and a one-line description.
The output of `config` and the example file SHALL start with a `"$schema"` key pointing to it.
The schema, the defaults Ominous applies and the comments of `config` SHALL come from one
declaration per key, so they cannot disagree.

#### Scenario: Editor help
- **WHEN** the user opens a config that starts with the `"$schema"` key in an editor with JSON Schema support
- **THEN** the editor completes the key names and flags a value of the wrong type or out of range

#### Scenario: The schema falls behind
- **WHEN** a key, a default, a range or a description changes in the code and the schema file is not regenerated
- **THEN** the unit tests fail and say how to regenerate it

### Requirement: Optional values in the printed config
A key with optional values SHALL show them in the output of `config` and in the example file as
commented-out lines inside its list, after the active values, so that removing `//` enables one.
Values already active SHALL NOT be repeated as comments. Reading the output back SHALL give the
same configuration as before.

#### Scenario: Optional join hosts
- **WHEN** the user runs `omarchy-shell ominous config` with `joinHosts` not set
- **THEN** the `joinHosts` list holds the default hosts and, below them, the optional hosts each on a line starting with `//`

#### Scenario: Enabling one
- **WHEN** the user copies the output to `ominous.json` and removes `//` in front of one optional host
- **THEN** that host is recognized in addition to the default ones

### Requirement: Versioned defaults
Every default SHALL belong to a numbered set of defaults, an epoch. A key left unset in
`ominous.json` SHALL take its default from the user's epoch, saved in
`~/.local/state/ominous/service.json`. Epoch 1 SHALL be the defaults up to 0.3.5 (`mode`
`professional`, `themes.playful` `marine`); epoch 2 SHALL be the latest (`mode` `playful`,
`themes.playful` `shuffle`). A key added later SHALL have, for each older epoch, the value that
keeps that epoch's behavior.

#### Scenario: An existing user upgrades
- **WHEN** a user at epoch 1 with no `ominous.json` gets the new version
- **THEN** the card still opens in professional mode, and the playful mode shows `marine`

#### Scenario: A new user
- **WHEN** a user at epoch 2 has no `ominous.json`
- **THEN** the card opens in playful mode with the `shuffle` strategy

#### Scenario: A value the user set
- **WHEN** a user at epoch 1 has `{ "mode": "playful" }` in `ominous.json`
- **THEN** the card opens in playful mode, as before

#### Scenario: An epoch from a newer version
- **WHEN** `service.json` names an epoch newer than this version knows (a downgrade)
- **THEN** the defaults of the latest epoch this version knows apply, and the saved epoch is not changed

#### Scenario: A broken state file
- **WHEN** `service.json` exists but holds no valid epoch
- **THEN** the epoch is 1, as for an upgrade, and it is saved

### Requirement: A new install and an upgrade are told apart
When `service.json` holds no epoch, the service SHALL check `~/.local/state/ominous/` before
creating it. An existing folder (Ominous 0.2.0 or later ran) SHALL give epoch 1. An absent
folder SHALL give the latest epoch only once the folder is created and `service.json` saved;
any failure SHALL give epoch 1 for this run, logged, with no epoch saved.

#### Scenario: First start ever
- **WHEN** the service starts and `~/.local/state/ominous/` does not exist
- **THEN** `service.json` is created with the latest epoch

#### Scenario: First start after an upgrade
- **WHEN** the service starts, `~/.local/state/ominous/` exists and holds no `service.json`
- **THEN** `service.json` is created with epoch 1

#### Scenario: The folder cannot be created
- **WHEN** the folder is absent and creating it fails
- **THEN** this run uses epoch 1, the shell log says why, and no epoch is saved

#### Scenario: Later starts
- **WHEN** a user at the latest epoch restarts the shell
- **THEN** the epoch stays the latest, although the state folder now exists

### Requirement: No card before the epoch is known
No alert SHALL open before the epoch is known and `ominous.json`, the saved mode and the saved
theme choice have been read with it, so a card never shows defaults the user does not have.

#### Scenario: The config is read first
- **WHEN** a user at epoch 1 without `ominous.json` restarts the shell and `ominous.json` is read before `service.json`
- **THEN** the first card opens in professional mode, not with the latest defaults

### Requirement: Moving to newer defaults
`omarchy-shell ominous defaults` SHALL print, changing nothing, the user's epoch, the latest one,
each key whose value would change by moving to the latest (current and new value), and each key
whose default changed but that the user chose, naming where and how to undo it.
`adopt "latest"`, or `adopt "<n>"` for a known epoch, SHALL save that epoch; any other
argument SHALL be refused, with nothing saved.

#### Scenario: Seeing what would change
- **WHEN** a user at epoch 1 with no `ominous.json` and no saved mode runs `defaults`
- **THEN** the output lists `mode` `professional` to `playful` and `themes.playful` `marine` to `shuffle`, and nothing is saved

#### Scenario: Applying them
- **WHEN** that user runs `adopt "latest"`
- **THEN** the epoch becomes 2 and the next card opens in playful mode with `shuffle`

#### Scenario: A choice is kept
- **WHEN** a user at epoch 1 has switched the card to professional with `M` and runs `defaults`
- **THEN** `themes.playful` is listed as changing from `marine` to `shuffle`, `mode` as kept by the mode switch with how to change it, and `adopt "latest"` leaves the saved mode as it is

#### Scenario: An unknown epoch asked
- **WHEN** the user runs `adopt "0"`, `adopt "99"`, `adopt "soon"` or `adopt ""`
- **THEN** the command refuses, listing the known epochs, and nothing is saved

#### Scenario: Already at the latest
- **WHEN** a user at the latest epoch runs `defaults`
- **THEN** the output says the defaults are the latest

#### Scenario: Back to the old defaults
- **WHEN** a user at epoch 2 runs `adopt "1"`
- **THEN** keys left unset take the epoch 1 defaults again

### Requirement: Status reports the defaults epoch
`omarchy-shell ominous status` SHALL include the user's epoch and the latest one, so a user on
older defaults can see that newer ones exist.

#### Scenario: An older epoch
- **WHEN** a user at epoch 1 runs `status`
- **THEN** the JSON shows epoch 1 and latest epoch 2
