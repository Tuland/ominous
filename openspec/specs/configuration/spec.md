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
Keys in `ominous.json` that Ominous does not use, except `$schema` (for editors), SHALL be
ignored: `status` SHALL list them in `unknownKeys`, and the shell log SHALL name them when the
file is read, unless that line equals the last one logged. A value of a known key that Ominous
ignores SHALL be listed in `ignoredValues` with its value, and in the shell log by key only. A
file that exists but cannot be read SHALL give the defaults and set `configError`; an absent
file SHALL not set it. Nothing of this SHALL show on the card. Names and values, a key under
`themes` included, SHALL be printed escaped, one line each.

#### Scenario: A misspelt key
- **WHEN** `ominous.json` holds `{ "leadsecond": 30 }`
- **THEN** the lead time keeps its default, `status` lists `leadsecond` in `unknownKeys`, and the shell log names it

#### Scenario: A value out of range
- **WHEN** `ominous.json` holds `{ "leadSeconds": 9999 }`
- **THEN** the lead time keeps its default, `ignoredValues` in `status` names `leadSeconds` and `9999`, and the shell log names `leadSeconds` without `9999`

#### Scenario: A refused calendar name stays out of the log
- **WHEN** `ominous.json` holds `{ "calendars": "Family" }`
- **THEN** `ignoredValues` names `calendars` and `"Family"`, and no shell log line holds `Family`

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
user's value when `ominous.json` sets it, else the default. When the file has unknown
keys or ignored values, comments at the top SHALL list them, escaped so that each stays on its
comment line. The command SHALL NOT write or change any file. Its output SHALL read back to the
configuration of `ominous.json`.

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
No alert SHALL open before the epoch is known and `ominous.json`, `overrides.json`, the saved
mode and the saved theme choice have been read with it, so a card never shows defaults the user
does not have.

#### Scenario: The config is read first
- **WHEN** a user at epoch 1 without `ominous.json` restarts the shell and `ominous.json` is read before `service.json`
- **THEN** the first card opens in professional mode, not with the latest defaults

#### Scenario: Panel values read first
- **WHEN** `overrides.json` sets `leadSeconds` 30 and the shell restarts
- **THEN** no card opens before the file is read, and the first card uses 30

### Requirement: Moving to newer defaults
`omarchy-shell ominous defaults` SHALL print, changing nothing, the user's epoch, the latest one,
each key whose value would change by moving to the latest (current and new value), and each key
whose default changed but that the user chose, naming where and how to undo it; where is the
layer whose value the card uses.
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

#### Scenario: A mode both saved and in the file
- **WHEN** the user switched the card to professional with `M`, `ominous.json` also sets `mode`, and the user runs `defaults` from an epoch whose default mode differs
- **THEN** `mode` is listed as kept by the mode switch with how to change it, not as kept by `ominous.json`, and `status` shows `mode` with the source `saved`

#### Scenario: A theme both saved and in the file
- **WHEN** the `theme` command saved `shiba` for the playful mode, `ominous.json` also sets `themes.playful`, and the user runs `defaults` from an epoch whose default playful theme differs
- **THEN** `themes.playful` is listed as kept by the `theme` command with `omarchy-shell ominous theme reset playful`, not as kept by `ominous.json`

#### Scenario: Only the file sets it
- **WHEN** `ominous.json` sets `mode` and `themes.playful`, nothing is saved by the switch or the `theme` command, and the user runs `defaults` from an epoch whose defaults for them differ
- **THEN** both are listed as kept by `ominous.json`, with removing the key from the file as the undo

### Requirement: Status reports the defaults epoch
`omarchy-shell ominous status` SHALL include the user's epoch and the latest one, so a user on
older defaults can see that newer ones exist.

#### Scenario: An older epoch
- **WHEN** a user at epoch 1 runs `status`
- **THEN** the JSON shows epoch 1 and latest epoch 2

### Requirement: Settings saved from the panel
These keys SHALL be settable from the bar panel and the `set` command: `onlyWithLink`,
`leadSeconds`, `tenseSeconds`, `fullTenseIntro`, `dim`, `returnWhenStarted`, `calendars`,
`joinServicesRemove`, `joinHostsAdd` and `joinHostsRemove`. Their values SHALL be saved in
`~/.local/state/ominous/overrides.json`, which only the service writes. `ominous.json` SHALL stay
unchanged, except through the `save` command.

#### Scenario: The user's file is never touched
- **WHEN** the user sets "Card appears" to 90 in the panel
- **THEN** `overrides.json` holds `leadSeconds` 90, and `ominous.json` is byte-for-byte unchanged, or still absent

#### Scenario: Survives a restart
- **WHEN** the user sets `leadSeconds` to 90 and the shell restarts
- **THEN** the next card appears 90 seconds before its meeting

### Requirement: Each setting resolves on its own
For each of these keys, Ominous SHALL use the first of these that holds a valid value:
`overrides.json`, then `ominous.json`, then the default of the user's epoch. A key that
`overrides.json` does not hold SHALL fall through to the next source. For `dim`, a saved `null`
SHALL be a value: the veil of Omarchy's theme.

#### Scenario: Panel over file
- **WHEN** `ominous.json` sets `leadSeconds` 120 and `overrides.json` sets it to 30
- **THEN** the card appears 30 seconds before the meeting

#### Scenario: Other keys keep the file's value
- **WHEN** `ominous.json` sets `leadSeconds` 120 and `tenseSeconds` 20, and `overrides.json` sets only `leadSeconds` 30
- **THEN** `tenseSeconds` is 20

#### Scenario: Theme veil chosen over the file
- **WHEN** `ominous.json` sets `dim` 0.4 and `overrides.json` holds `"dim": null`
- **THEN** the card uses the veil of Omarchy's theme

### Requirement: A broken settings file is reported, not obeyed
`overrides.json` SHALL be read as untrusted input with the same checks as `ominous.json`. A value
that fails them, an unknown key, or a key that is not one of them SHALL be ignored for that
key and listed in `status` under `ignoredOverrides`, with its value; the shell log SHALL name the
key only. A file that is not a JSON object SHALL be ignored whole. Nothing of this SHALL show on
the card.

#### Scenario: A value out of range
- **WHEN** `overrides.json` holds `{ "leadSeconds": 9999, "tenseSeconds": 20 }`
- **THEN** `leadSeconds` comes from `ominous.json` or the default, `tenseSeconds` is 20, `ignoredOverrides` names `leadSeconds` and `9999`, and the shell log names `leadSeconds` without `9999`

#### Scenario: A key the panel does not set
- **WHEN** `overrides.json` holds `{ "joinHosts": ["x.example"] }`
- **THEN** the join hosts are unchanged and `ignoredOverrides` names `joinHosts`

#### Scenario: Broken JSON
- **WHEN** `overrides.json` is not valid JSON
- **THEN** every key comes from `ominous.json` or the default, and `ignoredOverrides` says the file was ignored

### Requirement: The set and reset commands
`omarchy-shell ominous set "<key> <value>"` SHALL save one of these keys, and `reset "<key>"`
SHALL remove it from `overrides.json`. A value follows the key's type in `ominous.json`:
`true` or `false`, whole seconds, or for `dim` a number from 0 to 1 or `theme`. A command with
an unknown key or a refused value SHALL save nothing and reply with the reason. A value equal to
the one `ominous.json` or the default gives SHALL remove the key from `overrides.json` instead.

#### Scenario: Setting a value
- **WHEN** the user runs `set "tenseSeconds 20"`
- **THEN** the reply confirms it, `overrides.json` holds `tenseSeconds` 20, and the next card turns tense 20 seconds before the start

#### Scenario: The theme's veil
- **WHEN** `ominous.json` sets `dim` 0.6 and the user runs `set "dim theme"`
- **THEN** `overrides.json` holds `"dim": null`

#### Scenario: The same value as the file
- **WHEN** `ominous.json` has no `dim`, `overrides.json` holds `dim` 0.3, and the user runs `set "dim theme"`
- **THEN** `dim` is gone from `overrides.json`, and the panel offers no Reset for the Veil

#### Scenario: A refused value
- **WHEN** the user runs `set "leadSeconds soon"` or `set "calendars work"`
- **THEN** the reply names the problem and `overrides.json` is unchanged

#### Scenario: Resetting
- **WHEN** `overrides.json` holds `leadSeconds` 30 and the user runs `reset "leadSeconds"`
- **THEN** `leadSeconds` is gone from `overrides.json`, and the value of `ominous.json`, or the default, applies

### Requirement: Status reports where each setting comes from
`omarchy-shell ominous status` SHALL report, for every key that `ominous.json` reads, where its
effective value comes from, in `sources`:
- `panel` for a value from `overrides.json`;
- `saved` for the mode or a theme saved by the card, the panel or the `theme` command;
- `ominous.json` for a value from the file;
- `default` for the rest.

`config` in `status` SHALL hold the effective values. During a demo, `sources` and `config` SHALL
be the demo's (`panel-demo`).

#### Scenario: Mixed sources
- **WHEN** `overrides.json` sets `leadSeconds`, `ominous.json` sets `tenseSeconds`, and nothing sets `dim`
- **THEN** `sources` shows `leadSeconds` `panel`, `tenseSeconds` `ominous.json` and `dim` `default`

#### Scenario: During a demo
- **WHEN** `overrides.json` sets `leadSeconds` 30 and a demo of the scene `basic` runs
- **THEN** `status` shows the demo's fixed values (`panel-demo`): `leadSeconds` at its default, with the source `default`

### Requirement: Panel values in the printed config
`config` SHALL keep printing the values of `ominous.json` and the defaults, so its output reads
back to the configuration of `ominous.json` alone. A comment at the top SHALL name each key that
`overrides.json` sets, with its value and the `reset` command that removes it.

#### Scenario: Keys set from the panel
- **WHEN** `ominous.json` sets `leadSeconds` 120, `overrides.json` sets it to 30, and the user runs `config`
- **THEN** the key shows 120, and a comment at the top names `leadSeconds` 30 and `omarchy-shell ominous reset "leadSeconds"`

#### Scenario: Nothing from the panel
- **WHEN** `overrides.json` is absent or empty and the user runs `config`
- **THEN** the output is the same as before this change

### Requirement: A panel value is the user's choice
`defaults` SHALL list a key saved in `overrides.json` as kept by the user, naming the panel and
`omarchy-shell ominous reset "<key>"` as the way to undo it. `adopt` SHALL leave
`overrides.json` unchanged.

#### Scenario: A panel value is kept
- **WHEN** a key whose default differs between two epochs is saved in `overrides.json`, and the user compares them with `defaults`
- **THEN** the key is listed as kept by the panel, with `omarchy-shell ominous reset "<key>"`, and `adopt` leaves `overrides.json` as it is

### Requirement: Join hosts by difference
Three keys SHALL change the join hosts without restating them: `joinServicesRemove` (service
names, such as `Zoom`, removing all hosts of that service), `joinHostsAdd` and `joinHostsRemove`
(hosts). The hosts in use SHALL be the base (`joinHosts` if set, else the defaults) minus the
removed services and hosts, plus the added hosts. The keys work in `ominous.json` and from the panel.

#### Scenario: Removing one service by hand
- **WHEN** `ominous.json` has only `"joinServicesRemove": ["FaceTime"]`
- **THEN** the hosts in use are the default list without facetime.apple.com

#### Scenario: A host added in a later version
- **WHEN** the user removed `Webex` and a later version adds a service to the defaults
- **THEN** the new service's hosts are recognized, and webex.com still is not

### Requirement: Lists in the set command
`set` SHALL take the key and then the rest of its argument as the value. A list value SHALL be a
JSON array, such as `set 'joinHostsAdd ["acme.example"]'`, checked as the same key in
`ominous.json`; a refused entry SHALL refuse the whole command.

#### Scenario: A service name with a space
- **WHEN** the user runs `set 'joinServicesRemove ["Proton Meet"]'`
- **THEN** `overrides.json` holds `joinServicesRemove` with `Proton Meet`

### Requirement: Saving the settings into the config file
`omarchy-shell ominous save` SHALL move the panel's values, the saved mode and the saved themes
into `ominous.json`, then clear `overrides.json`, the mode in `state.json` and `themes.json`.
The settings in use SHALL be the same before and after. `service.json` SHALL stay unchanged.
The reply SHALL say what was saved, or why nothing was.

#### Scenario: Saving a panel value
- **WHEN** `overrides.json` holds `leadSeconds` 90 and the user runs `save`
- **THEN** `ominous.json` sets `leadSeconds` 90, `overrides.json` holds nothing, and the next card appears 90 seconds before its meeting

#### Scenario: Saving the mode and the character
- **WHEN** the card's switch saved `professional` and the panel chose `shiba` as playful character, and the user runs `save`
- **THEN** `ominous.json` sets `mode` and the playful theme, `state.json` and `themes.json` hold no choice, and both still apply

#### Scenario: No config file yet
- **WHEN** `ominous.json` does not exist and the user runs `save`
- **THEN** `ominous.json` is created with the saved values, and no backup is written

### Requirement: The save writes only real choices
The save SHALL keep the file's own keys and values, unknown keys included. It SHALL write a key
only when its value in use differs from what the file and the epoch's default give, even when
that value is the default. A key the file lacks and whose value is the default SHALL stay
absent. The join hosts SHALL be saved as `joinServicesRemove`, `joinHostsAdd` and
`joinHostsRemove`: the save SHALL never add `joinHosts`, and SHALL keep the file's own as it is.

#### Scenario: A service turned off in the panel
- **WHEN** the panel turned off Webex and the user runs `save`
- **THEN** `ominous.json` holds `joinServicesRemove` with Webex and no `joinHosts`, and a service added to the defaults later still arrives

#### Scenario: Nothing differs from the defaults
- **WHEN** `ominous.json` is absent, nothing was set from the panel, and the user runs `save`
- **THEN** `ominous.json` holds no setting key

#### Scenario: A file value set back to the default
- **WHEN** `ominous.json` sets `leadSeconds` 120, the panel set it to 60 (the default), and the user runs `save`
- **THEN** `ominous.json` sets `leadSeconds` 60

#### Scenario: Older defaults kept
- **WHEN** the user is on the first epoch's defaults (professional, `marine`), never chose a mode or a character, and runs `save`
- **THEN** `ominous.json` sets neither `mode` nor `themes`, the save succeeds, and the card is still professional

#### Scenario: An unknown key
- **WHEN** `ominous.json` holds `"myNote": "x"` and the user runs `save`
- **THEN** the saved file still holds `"myNote": "x"`

### Requirement: The save keeps a backup
Before writing, the save SHALL copy the file as it was to `ominous.json.bak` beside it, comments
included, replacing an older backup, and SHALL read the backup back. When the backup does not hold
the old text, the save SHALL leave `ominous.json` as it is, clear nothing, and say that the backup
could not be written. A missing or empty `ominous.json` has nothing to keep: no backup is written, an
older one stays, and the reply names none.

#### Scenario: Comments in the file
- **WHEN** `ominous.json` holds a comment the user wrote and the user runs `save`
- **THEN** `ominous.json.bak` holds the file as it was, comment included

#### Scenario: A second save
- **WHEN** the user runs `save`, changes a setting in the panel and runs `save` again
- **THEN** `ominous.json.bak` holds the file the first save wrote

#### Scenario: The backup cannot be written
- **WHEN** `ominous.json.bak` is a folder, the panel set `leadSeconds`, and the user runs `save`
- **THEN** `ominous.json` and `overrides.json` are unchanged, and the reply says that `ominous.json.bak` could not be written

#### Scenario: An empty file
- **WHEN** `ominous.json` exists and is empty, `ominous.json.bak` holds the backup of an earlier save, the panel set `leadSeconds`, and the user runs `save`
- **THEN** `ominous.json` holds the value, `ominous.json.bak` is unchanged, and the reply names no backup

### Requirement: The save refuses a file it cannot carry over
The save SHALL write nothing and say why when `ominous.json` cannot be read as JSON, holds a
value that was ignored as invalid, or changed since Ominous last read it. The reply SHALL name
each key whose value was ignored whole, as `status` names it. A write that fails SHALL stop the
save, put the old file back, clear nothing, and say why.

#### Scenario: A value out of range
- **WHEN** `ominous.json` sets `leadSeconds` to 9999 and the user runs `save`
- **THEN** nothing is written, and the reply asks to fix `leadSeconds` in `ominous.json` first

#### Scenario: A themes key with a colon
- **WHEN** `ominous.json` holds `{ "themes": { "a:b": "x" } }` and the user runs `save`
- **THEN** nothing is written, and the reply names the key `themes."a:b"` whole

#### Scenario: Broken JSON
- **WHEN** `ominous.json` is not valid JSON and the user runs `save`
- **THEN** nothing is written, and the panel's values stay

#### Scenario: Edited since read
- **WHEN** `ominous.json` changed on disk after Ominous last read it, and the user runs `save`
- **THEN** no backup and no file are written, and the reply asks to try again

### Requirement: The save keeps a linked file linked
When `ominous.json` is a symbolic link, the save SHALL write the file it points to and leave the
link in place. A link to a file that does not exist yet SHALL be saved as a missing file: the
file it points to is created.

#### Scenario: Config kept in a dotfiles folder
- **WHEN** `ominous.json` is a link to a file in another folder and the user runs `save`
- **THEN** that file holds the saved values, and `ominous.json` is still the same link

#### Scenario: A link to a missing file
- **WHEN** `ominous.json` is a link to a file that does not exist yet and the user runs `save`
- **THEN** the file it points to is created with the saved values, and the link stays

### Requirement: The save clears only after a check
After writing, the save SHALL read the file back with the user's epoch. Only when it gives the
same settings in use SHALL the save clear the panel's values, the saved mode and the saved
themes. Otherwise it SHALL put the old file back, clear nothing, and say so. A clear that fails
part way SHALL be named in the reply.

#### Scenario: The written file does not read back
- **WHEN** the written file reads back with different settings
- **THEN** the old file is back, `overrides.json`, `state.json` and `themes.json` are unchanged, and the reply says the save failed

### Requirement: Resetting every panel setting
`reset "all"` SHALL clear `overrides.json`, the mode in `state.json` and `themes.json`, so every
setting comes from `ominous.json` or the default. It SHALL leave `ominous.json` and
`service.json` unchanged, and a clear that fails SHALL be named in the reply.

#### Scenario: Resetting
- **WHEN** the panel set `leadSeconds`, the card saved `professional`, a character is pinned, and the user runs `reset "all"`
- **THEN** `leadSeconds` and the mode come from `ominous.json` or the default, and the pinned character is still next

### Requirement: Every save reaches its file
Every mode, theme, setting and character choice saved by the service or the card, and every clear of
`save` and `reset "all"`, SHALL be written to its file, whatever Ominous last wrote there or read from
it and whatever changed the file meanwhile. Afterwards the file SHALL be followed as after any other
change.

#### Scenario: The panel, the card, the panel again
- **WHEN** the user picks professional in the panel, presses `M` on a card to go playful, then picks professional in the panel again
- **THEN** `state.json` holds professional, and the mode is professional after a shell restart

#### Scenario: The same value after a hand edit
- **WHEN** the user runs `mode "professional"`, writes `{ "mode": "playful" }` to `state.json` by hand, then runs `mode "professional"` again
- **THEN** `state.json` holds professional

#### Scenario: The same value after a deletion
- **WHEN** the user runs `set "leadSeconds 90"`, deletes `overrides.json`, then runs `set "leadSeconds 90"` again
- **THEN** `overrides.json` exists and holds 90

#### Scenario: A deletion after a repeated save
- **WHEN** the user saves a value, deletes its file, saves the same value and deletes the file again
- **THEN** the value of `ominous.json` or the default is in use within two seconds, without a shell restart

#### Scenario: Three changes in a row
- **WHEN** the mode is set to professional, playful and professional within the same second
- **THEN** `status` and `state.json` both give professional once the writes have landed

#### Scenario: A second reset
- **WHEN** the user runs `reset "all"`, presses `M` on a card, then runs `reset "all"` again
- **THEN** `state.json` holds no mode, and the mode comes from `ominous.json` or the default after a shell restart

#### Scenario: The file changed while the card is open
- **WHEN** a professional card opens with playful in `state.json`, the file is changed to professional while the card is open, and the user presses `M`
- **THEN** `state.json` holds playful, and `status` reports playful within two seconds

#### Scenario: The first start of a new install
- **WHEN** Ominous starts with no state folder and picks its first character
- **THEN** `service.json` holds the latest defaults and the strategy's state, and a hand edit of it just after is followed

### Requirement: Saved files followed after every change
The service SHALL apply the newest content of `ominous.json`, `state.json`, `themes.json`,
`overrides.json` and `service.json` after every change, by the service, the card's overlay or
the user, also after the service wrote the file. A read that started before a later change
SHALL NOT have the last word, nor end the following. The only text skipped SHALL be one of the
service's own saves still on its way; a change back to an earlier text SHALL be applied once no
save of it is on its way.

#### Scenario: The card's switch after a mode chosen in the panel
- **WHEN** the user picks professional in the panel, then presses `M` on a card to go playful
- **THEN** `status` reports playful within two seconds, and the panel shows playful

#### Scenario: A hand edit after the mode command
- **WHEN** the user runs `mode "professional"`, then writes `{ "mode": "playful" }` to `state.json` by hand
- **THEN** `status` reports playful within two seconds, without a shell restart

#### Scenario: A hand edit after the theme command
- **WHEN** the user runs `theme "shiba"`, then writes `themes.json` by hand to choose `boss` for playful
- **THEN** `status` reports `boss` for playful within two seconds

#### Scenario: Back to an earlier text
- **WHEN** the user runs `set "leadSeconds 90"`, then `set "leadSeconds 30"`, then writes back by hand the `overrides.json` the first command saved
- **THEN** the lead time in use is 90 seconds

#### Scenario: A hand edit during the service's own save (known limit)
- **WHEN** the user writes by hand exactly the text of a save of the service that is still on its way (between the write and its end, typically milliseconds)
- **THEN** that read may be skipped as the save's echo, and the next change to the file is read

#### Scenario: Two saves in a row
- **WHEN** the user runs `set "leadSeconds 90"` and `set "leadSeconds 30"` within the same second
- **THEN** `status` and `overrides.json` both give 30 once the writes have landed

#### Scenario: A hand edit after a save of the config
- **WHEN** the user runs `save`, then edits `ominous.json` by hand to set `leadSeconds` 45
- **THEN** the lead time in use is 45 seconds within two seconds

#### Scenario: A hand edit after an exclusion
- **WHEN** the user runs `exclude "boss"`, then writes back by hand the `service.json` from before
- **THEN** `excluded` in `status` is empty within two seconds

#### Scenario: Many changes in a row
- **WHEN** another program writes `state.json` many times in a row, the last time with professional, and the user then writes playful to it by hand
- **THEN** `status` reports professional within two seconds of the first, and playful within two seconds of the second, without a shell restart

### Requirement: Captions in the config file
`ominous.json` SHALL accept `captions`: for each of at most 64 theme names, a line for any of the
phases `relaxed`, `tense` and `angry`, or `""` for no line. The default SHALL be empty. Each line
SHALL be cleaned and cut as a theme's caption is. The key SHALL be set only in the file: neither the
panel nor `set` changes it.

#### Scenario: One phase
- **WHEN** `ominous.json` holds `{ "captions": { "marine": { "angry": "You are late!" } } }`
- **THEN** `status` shows it in `config`, with the source `ominous.json`, and `ignoredValues` is empty

#### Scenario: A phase that does not exist
- **WHEN** `ominous.json` holds `{ "captions": { "marine": { "furious": "x", "angry": "You are late!" } } }`
- **THEN** the angry line is kept, and `ignoredValues` names `captions.marine.furious`

#### Scenario: A line that is not text
- **WHEN** `ominous.json` holds `{ "captions": { "marine": { "angry": 5 }, "shuffle": { "angry": "x" } } }`
- **THEN** both are ignored, and `ignoredValues` names `captions.marine.angry` and `captions.shuffle`

#### Scenario: Not a list of lines
- **WHEN** `ominous.json` holds `{ "captions": [] }`, or `{ "captions": { "marine": "You are late!" } }`
- **THEN** no line changes, and `ignoredValues` names `captions`, or `captions.marine`, and the value

#### Scenario: Too many names
- **WHEN** `captions` names 65 themes
- **THEN** the first 64, in the order of the file, are kept, and `ignoredValues` names the last one

#### Scenario: Saving the panel's settings
- **WHEN** `ominous.json` holds `captions` and the user saves the panel's settings to the file
- **THEN** the file still holds the same `captions`

#### Scenario: Learning the key
- **WHEN** the user runs `omarchy-shell ominous config` with `captions` not set
- **THEN** the output shows `captions` empty, under a comment with an example

### Requirement: The key for languages not released
`ominous.json` SHALL accept `allowAiTranslations`, `true` or `false`, `false` by default. While it is `true`,
the card and the panel SHALL also use a language Ominous has and has not released, when it is Omarchy's. The
panel and the next card SHALL follow a change at once, an open card at its next update. The key SHALL be set
only in the file: neither the panel nor `set` changes it.

#### Scenario: Turned on
- **WHEN** Omarchy's language is one that is not released, and the user saves `{ "allowAiTranslations": true }` in `ominous.json`
- **THEN** the panel and the next card are in that language with no restart, and `status` shows the key in `config` with the source `ominous.json`

#### Scenario: Turned off again
- **WHEN** the user then takes the key out
- **THEN** the panel and the next card are in English

#### Scenario: A card is open
- **WHEN** the key changes while a card is open
- **THEN** at its next update the card's texts and the character's line change language together

#### Scenario: A released language
- **WHEN** Omarchy's language is Italian
- **THEN** the card and the panel are in Italian, whatever the key is

#### Scenario: Not a true or false
- **WHEN** `ominous.json` holds `{ "allowAiTranslations": "yes" }`
- **THEN** it counts as `false`, and `ignoredValues` names the key and the value

#### Scenario: Not from the panel or a command
- **WHEN** the user runs `set "allowAiTranslations true"`, or opens every part of the panel
- **THEN** the command is refused as for any key set only in the file, and the panel has no control for it

#### Scenario: Saved from the panel
- **WHEN** `ominous.json` holds `allowAiTranslations`, and the user presses **Save to config file** in the panel
- **THEN** the file still holds the key with the same value

### Requirement: Calendar names in any letter case
A name or an id in `calendars` SHALL match a calendar of OmaCal whatever the case of its letters. The Turkish pairs
`İ`/`i` and `I`/`ı` SHALL count as one letter, in every language of Omarchy. Two calendars whose names differ only in
this SHALL count as one: the bar panel lists the first, and both alert when it is ticked. An accent SHALL still tell two
names apart.

#### Scenario: A Turkish capital
- **WHEN** `ominous.json` holds `{ "calendars": ["iş"] }` and a meeting is in OmaCal's calendar "İş"
- **THEN** the meeting alerts, as it does with `"İş"` and `"İŞ"`, and `ignoredValues` is empty

#### Scenario: The letter without a dot
- **WHEN** `ominous.json` holds `{ "calendars": ["ışık"] }`, or `["IŞIK"]`, and OmaCal's calendar is "Işık"
- **THEN** its meetings alert, and the bar panel shows "Işık" ticked

#### Scenario: A choice saved before
- **WHEN** a version of Ominous before this one saved the choice of the calendar "İş", from the bar panel or in
  `ominous.json`
- **THEN** the calendar is still the one chosen, and its meetings alert

#### Scenario: Another accent
- **WHEN** `ominous.json` holds `{ "calendars": ["Cafe"] }` and OmaCal's calendar is "Café"
- **THEN** its meetings do not alert
