## MODIFIED Requirements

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
