# Spec Delta

## MODIFIED Requirements

### Requirement: English when a translation is missing
A text that Omarchy's language does not have SHALL be shown in its base language when Ominous has
that one and may show it, else in English. A language Ominous does not have SHALL show everything in
English. A missing or broken translation file SHALL NOT stop an alert.

#### Scenario: A language Ominous does not have
- **WHEN** Omarchy's language is Finnish and Ominous has no Finnish
- **THEN** the card and the panel are in English

#### Scenario: The count of a menu
- **WHEN** in the same case a menu of the panel has eleven ticks
- **THEN** it says "11 selected", though Omarchy's own menus say it in Finnish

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
