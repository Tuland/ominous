# Spec Delta

## MODIFIED Requirements

### Requirement: A preview holds its phase
`preview "<phase> [mode] [lang=<code>] [title...]"` SHALL open a synthetic card in the phase it names,
whatever the user's `tenseSeconds` and `fullTenseIntro`: a relaxed preview SHALL never turn
tense (it turns angry at its synthetic start, ten minutes later), a tense preview SHALL never
turn back to relaxed, and an angry preview SHALL start after its meeting's start.

#### Scenario: Relaxed with a long tense threshold
- **WHEN** `tenseSeconds` is 900 and the user runs `preview relaxed`
- **THEN** the card opens relaxed and is still relaxed five minutes later

#### Scenario: Relaxed with the full tense intro
- **WHEN** `tenseSeconds` is 600, `fullTenseIntro` is true, and the user runs `preview relaxed`
- **THEN** the card opens relaxed and never plays the tense intro

#### Scenario: Tense with the default threshold
- **WHEN** `tenseSeconds` is 15 and the user runs `preview tense`
- **THEN** the card opens tense and is still tense five minutes later

#### Scenario: A language and a title
- **WHEN** the user runs `preview "tense lang=it Weekly sync"`
- **THEN** the card opens tense, in Italian, with the title "Weekly sync"

#### Scenario: The same word inside a title
- **WHEN** the user runs `preview "tense Notes on lang=it"`
- **THEN** the card opens in Omarchy's language with the title "Notes on lang=it"
