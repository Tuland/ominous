# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
included, replacing an older backup.

#### Scenario: Comments in the file
- **WHEN** `ominous.json` holds a comment the user wrote and the user runs `save`
- **THEN** `ominous.json.bak` holds the file as it was, comment included

### Requirement: The save refuses a file it cannot carry over
The save SHALL write nothing and say why when `ominous.json` cannot be read as JSON, holds a
value that was ignored as invalid, or changed since Ominous last read it. A write that fails SHALL
stop the save, put the old file back, clear nothing, and say why.

#### Scenario: A value out of range
- **WHEN** `ominous.json` sets `leadSeconds` to 9999 and the user runs `save`
- **THEN** nothing is written, and the reply asks to fix `leadSeconds` in `ominous.json` first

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
