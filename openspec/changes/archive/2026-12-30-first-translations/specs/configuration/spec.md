# Spec Delta

## ADDED Requirements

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
