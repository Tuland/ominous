# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
