# Spec Delta

## ADDED Requirements

### Requirement: Saved files followed after every change
The service SHALL apply the newest content of `ominous.json`, `state.json`, `themes.json`,
`overrides.json` and `service.json` after every change, by the service, the card's overlay or
the user, also after the service wrote the file. A read that started before a later change
SHALL NOT have the last word. The only text skipped SHALL be one of the service's own saves
still on its way; a change back to an earlier text SHALL be applied once no save of it is on
its way.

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
