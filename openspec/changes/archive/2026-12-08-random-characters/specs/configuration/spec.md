# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
