# Spec Delta

## ADDED Requirements

### Requirement: Calendar text keeps to its place in a line
A place, a calendar name or a site SHALL NOT change the order in which the other parts of its line are read, whatever
letters it holds: the times of a meeting always read from start to end, and each part stays where the card puts it.

#### Scenario: A Hebrew place in English
- **WHEN** a card in English shows a meeting from 10:00 to 10:30 whose place is in Hebrew
- **THEN** the line starts on the left with "10:00 – 10:30", and the place follows it

#### Scenario: A Hebrew calendar with a number
- **WHEN** a card in English shows a calendar whose name is Hebrew letters followed by "(2)"
- **THEN** "MEETING" and the dot come first on the left, and the whole name follows them

#### Scenario: A site in Persian
- **WHEN** a card in Persian shows the Join button of `meet.example.com`
- **THEN** the site reads "meet.example.com", whole, inside the Persian words

#### Scenario: A path in Persian
- **WHEN** the panel in Persian tells where to save a calendar export
- **THEN** the path reads `~/.config/omarchy/ominous.ics`, starting from `~`

### Requirement: The language of a payload is checked
A payload SHALL be able to name a language for its card. Only a string with the form of one of Omarchy's language codes
SHALL be used, and only to choose among the translations Ominous ships. Any other value SHALL give the card the payload
gives without it. A code of that form with no texts SHALL give the card in English. The service SHALL name a language
only for `preview`.

#### Scenario: A path in place of a code
- **WHEN** a payload names the language `../../secrets`
- **THEN** the card opens in Omarchy's language, and no file outside the translations is read

#### Scenario: A code with no texts
- **WHEN** a payload names the language `xx`
- **THEN** the card opens on time, in English

#### Scenario: A real alert
- **WHEN** a meeting is due
- **THEN** its payload names no language
