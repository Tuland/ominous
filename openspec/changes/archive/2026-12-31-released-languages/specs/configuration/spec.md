# Spec Delta

## ADDED Requirements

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
