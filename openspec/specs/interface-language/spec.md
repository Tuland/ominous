# interface-language Specification

## Purpose

Lets a user read the card and the bar panel in the language chosen for Omarchy, and says what stays
in English, what is never translated and what every shipped translation must respect.

## Requirements

### Requirement: The card and the panel follow Omarchy's language
The card and the bar panel, tooltips and confirmations included, SHALL show their texts in the
language set in Omarchy, when Ominous has it: English, Italian (`it`) and Brazilian Portuguese
(`pt-BR`). There SHALL be no language setting in Ominous. A text of the card or the panel quoted in
another capability is the English one.

#### Scenario: Omarchy in Italian
- **WHEN** Omarchy's language is Italian and a card opens
- **THEN** its headline, countdown, buttons, key hints and the character's line are in Italian

#### Scenario: The language changes
- **WHEN** the user runs `omarchy language pt-BR`, which restarts the shell
- **THEN** the next card and the bar panel are in Brazilian Portuguese, with nothing to set in Ominous

#### Scenario: What the user wrote
- **WHEN** Omarchy's language is Italian and a meeting's title and calendar name are in English
- **THEN** the card shows them as they are

### Requirement: English when a translation is missing
A text that Omarchy's language does not have SHALL be shown in its base language when Ominous has
that one, else in English. A language Ominous does not have SHALL show everything in English. A
missing or broken translation file SHALL NOT stop an alert.

#### Scenario: A language Ominous does not have
- **WHEN** Omarchy's language is Danish
- **THEN** the card and the panel are in English

#### Scenario: One text missing
- **WHEN** Omarchy's language is Italian and one text has no Italian
- **THEN** that text is in English and the others are in Italian

#### Scenario: A broken translation file
- **WHEN** the Italian texts of the card are not valid JSON
- **THEN** the card opens on time, with those texts in English

### Requirement: What stays in English
The replies of `omarchy-shell ominous` commands, `status`, the shell log, the comments of the
printed and saved `ominous.json` and the plugin's description SHALL be in English in every language.
The panel of a bar that reaches Ominous only through its commands SHALL show their replies as they
are.

#### Scenario: A command in Italian
- **WHEN** Omarchy's language is Italian and the user runs `omarchy-shell ominous save` with nothing to save
- **THEN** the reply is the same English text as in any other language

#### Scenario: The same act in the panel
- **WHEN** Omarchy's language is Italian and the user presses the panel's button that saves to the config file
- **THEN** the panel says in Italian what the save did

#### Scenario: A bar without a direct link to the service
- **WHEN** Omarchy's language is Italian, the bar gives the panel no service, and the user saves to the config file
- **THEN** the panel's own texts are in Italian and the line about the save is the command's English reply

### Requirement: Names are not translated
The names of characters, themes and strategies, Ominous, OmaCal, file names, sites and setting keys
SHALL be the same in every language. A keyboard key SHALL be written as Omarchy writes it in that
language.

#### Scenario: The character menu
- **WHEN** Omarchy's language is Italian and the user opens the menu of playful characters
- **THEN** it lists `marine`, `shiba`, `boss`, `shuffle` and `daily`

#### Scenario: The Enter key
- **WHEN** Omarchy's language is Italian and a card is open
- **THEN** the key hints say "Enter" and "Esc"

### Requirement: Days, counts and percentages as the language writes them
A short weekday SHALL be the one of Omarchy's language and region, or the English one when Ominous
does not have that language. A text with a count SHALL use the
form the language's plural rules give for it. A percentage SHALL be written as the language writes
it. Times SHALL stay in the 24-hour form.

#### Scenario: A meeting on another day
- **WHEN** Omarchy's language is Italian and the next meeting is on Tuesday at 09:00
- **THEN** the panel shows "mar 09:00"

#### Scenario: A meeting on Sunday
- **WHEN** Omarchy's language is Brazilian Portuguese and the next meeting is on Sunday at 09:00
- **THEN** the panel shows "dom. 09:00"

#### Scenario: One day
- **WHEN** Omarchy's language is Italian and the calendar file was exported one day ago
- **THEN** the panel's text uses the singular form

### Requirement: Every shipped language is complete
Every shipped language SHALL have every text of the English, with the same places for values, the
plural forms its rules ask for, and the fixed names unchanged. No text SHALL hold a line break the
English does not have, a control character or a text-direction mark.

#### Scenario: An English text is added
- **WHEN** a text is added in English and not in Italian
- **THEN** the unit tests fail and name the text and the language

#### Scenario: A value lost in translation
- **WHEN** an Italian text drops the place of a value that the English has
- **THEN** the unit tests fail and name it

#### Scenario: A hidden character
- **WHEN** a translation holds a right-to-left override
- **THEN** the unit tests fail and name the text

### Requirement: Translated texts fit
Each text SHALL respect, in every shipped language, the longest length declared beside its English,
alone or for the line it shares with others. A panel text about something still to do SHALL take two
lines at most.

#### Scenario: A button too long
- **WHEN** the labels of the card's three buttons together are longer in one language than their line allows
- **THEN** the unit tests fail and name the line and the language

#### Scenario: The longest changed notice
- **WHEN** Omarchy's language is Brazilian Portuguese and all five details of a meeting change
- **THEN** the notice fits its line on the card

### Requirement: A record of what a person has read
For each shipped language other than English, the repository SHALL record which texts a person who
speaks it has read, and when. A text whose English or translation changed after that SHALL be
reported as to read again, without failing the tests. The plugin SHALL NOT read the record.

#### Scenario: English changed after the reading
- **WHEN** an English text changes and its Italian was read before
- **THEN** the report names it as to read again in Italian

#### Scenario: Only a comma changed
- **WHEN** a person says that a changed text is still valid
- **THEN** it is no longer reported, and the date of its last reading stays
