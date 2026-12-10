# Spec Delta

## ADDED Requirements

### Requirement: Settings saved from the panel
These keys SHALL be settable from the bar panel and the `set` command: `onlyWithLink`,
`leadSeconds`, `tenseSeconds`, `fullTenseIntro`, `dim`, `returnWhenStarted`, `calendars`,
`joinServicesRemove`, `joinHostsAdd` and `joinHostsRemove`. Their values SHALL be saved in
`~/.local/state/ominous/overrides.json`, which only the service writes. `ominous.json` SHALL stay
unchanged.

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
SHALL be a value: the theme's own veil.

#### Scenario: Panel over file
- **WHEN** `ominous.json` sets `leadSeconds` 120 and `overrides.json` sets it to 30
- **THEN** the card appears 30 seconds before the meeting

#### Scenario: Other keys keep the file's value
- **WHEN** `ominous.json` sets `leadSeconds` 120 and `tenseSeconds` 20, and `overrides.json` sets only `leadSeconds` 30
- **THEN** `tenseSeconds` is 20

#### Scenario: Theme veil chosen over the file
- **WHEN** `ominous.json` sets `dim` 0.4 and `overrides.json` holds `"dim": null`
- **THEN** the card uses the theme's own veil

### Requirement: A broken settings file is reported, not obeyed
`overrides.json` SHALL be read as untrusted input with the same checks as `ominous.json`. A value
that fails them, an unknown key, or a key that is not one of them SHALL be ignored for that
key and listed in `status` under `ignoredOverrides`. A file that is not a JSON object SHALL be
ignored whole. Nothing of this SHALL show on the card.

#### Scenario: A value out of range
- **WHEN** `overrides.json` holds `{ "leadSeconds": 9999, "tenseSeconds": 20 }`
- **THEN** `leadSeconds` comes from `ominous.json` or the default, `tenseSeconds` is 20, and `ignoredOverrides` names `leadSeconds` and `9999`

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

`config` in `status` SHALL hold the effective values.

#### Scenario: Mixed sources
- **WHEN** `overrides.json` sets `leadSeconds`, `ominous.json` sets `tenseSeconds`, and nothing sets `dim`
- **THEN** `sources` shows `leadSeconds` `panel`, `tenseSeconds` `ominous.json` and `dim` `default`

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

## MODIFIED Requirements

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
