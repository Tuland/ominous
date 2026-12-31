# Spec Delta

## MODIFIED Requirements

### Requirement: English when a translation is missing
A text that Omarchy's language does not have SHALL be shown in its base language when Ominous has
that one and may show it, else in English. A language Ominous does not have SHALL show everything in
English. A missing or broken translation file SHALL NOT stop an alert.

#### Scenario: A language Ominous does not have
- **WHEN** Omarchy's language is Danish and Ominous has no Danish
- **THEN** the card and the panel are in English

#### Scenario: The count of a menu
- **WHEN** in the same case a menu of the panel has eleven ticks
- **THEN** it says "11 selected", though Omarchy's own menus say it in Danish

#### Scenario: One text missing
- **WHEN** Omarchy's language is Italian and one text has no Italian
- **THEN** that text is in English and the others are in Italian

#### Scenario: A broken translation file
- **WHEN** the Italian texts of the card are not valid JSON
- **THEN** the card opens on time, with those texts in English

#### Scenario: Omarchy has only the language of a country
- **WHEN** Omarchy's language is Mexican Spanish, Ominous has one Spanish for every country, not released, and
  `allowAiTranslations` is `true`
- **THEN** the card and the panel are in Spanish, with the weekdays of Mexican Spanish

#### Scenario: The same without the key
- **WHEN** in the same case `allowAiTranslations` is not set
- **THEN** the card and the panel are in English, weekdays included

### Requirement: A language for one preview or one demo
`preview` and `demo` SHALL take `lang=<code>`, a language Ominous has texts for, released or not, and SHALL show that
card or that panel in it, over "The card and the panel follow Omarchy's language". Its weekdays and the words of
Omarchy's menus SHALL be in it too. What is missing in it SHALL be in English.
No setting, file or other card SHALL change. Any other code SHALL be refused with a line naming the codes there are.

#### Scenario: A card in another language
- **WHEN** Omarchy's language is Italian and the user runs `preview "angry playful lang=pt-BR"`
- **THEN** the card, its made-up meeting and the character's line are in Brazilian Portuguese, and Omarchy, the bar
  panel and `ominous.json` are as before

#### Scenario: The next card
- **WHEN** a preview with `lang=pt-BR` was shown and a real alert opens
- **THEN** its card is in Omarchy's language

#### Scenario: A language not released
- **WHEN** Ominous has a Danish that is not released, `allowAiTranslations` is not set, and the user runs `demo "more 20
  lang=da"`
- **THEN** the panel is in Danish until the demo ends, then in the language it had

#### Scenario: The menus of the panel
- **WHEN** Omarchy's language is Italian, a menu of the panel has eleven ticks, and the user runs `demo "more 20
  lang=de"`
- **THEN** it says "11 ausgewählt", the word a user of Omarchy in German sees

#### Scenario: A count Omarchy no longer has
- **WHEN** an update of Omarchy takes away its text for that count, and a menu of the panel has eleven ticks
- **THEN** it says "11"

#### Scenario: English asked for
- **WHEN** Omarchy's language is Italian and the user runs `preview "relaxed lang=en"`
- **THEN** the card is in English, weekdays included

#### Scenario: A language Ominous does not have
- **WHEN** the user runs `preview "angry lang=xx"`
- **THEN** no card opens, and the command prints that there is no text in "xx" and the codes it takes, `en` included

#### Scenario: A language Omarchy does not list
- **WHEN** Ominous has a Spanish for every country, Omarchy lists only the Mexican one, and the user runs `preview
  "relaxed lang=es"` shortly before midnight, so that its made-up meeting is on the next day, a Tuesday
- **THEN** the card is in Spanish, and that day is "mar", as Spanish writes it
