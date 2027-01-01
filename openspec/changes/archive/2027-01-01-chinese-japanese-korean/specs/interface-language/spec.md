# Spec Delta

## MODIFIED Requirements

### Requirement: Translated texts fit
Each text SHALL respect, in every shipped language, the longest length declared beside its English, alone or for the
line it shares with others. Lengths SHALL be in columns: a Chinese, Japanese or Korean letter, their own punctuation and
any full-width form take two, any other character one. A text a language lacks SHALL count in those lines as it shows,
in English. A panel text about something still to do SHALL take two lines at most.

#### Scenario: A button too long
- **WHEN** the labels of the card's three buttons together are longer in one language than their line allows
- **THEN** the unit tests fail and name the line and the language

#### Scenario: The longest changed notice
- **WHEN** Omarchy's language is Brazilian Portuguese and all five details of a meeting change
- **THEN** the notice fits its line on the card

#### Scenario: An English button among translated ones
- **WHEN** one of the three buttons is a `fallback`, and with its English the line is too long
- **THEN** the unit tests fail and name the line and the language

#### Scenario: Wide characters
- **WHEN** a Japanese text of 30 characters, all Japanese, has a longest length of 59
- **THEN** the unit tests fail, and say that it takes 60 columns

#### Scenario: Wide and narrow characters together
- **WHEN** a Korean text has ten Korean characters, two spaces and the name `ominous.json`
- **THEN** it counts as 34 columns

#### Scenario: A sign that other languages use too
- **WHEN** a Chinese text of four Chinese letters stands between “ and ”
- **THEN** it counts as 10 columns

#### Scenario: Two lines without a space
- **WHEN** a Chinese text of the panel about something still to do has 55 Chinese letters, no space, and a longest
  length of 110
- **THEN** the unit tests fail and say that it takes too many lines: a line breaks beside a Chinese letter too, and 27
  fit in one

### Requirement: Rejected words
For each language the repository SHALL be able to record the words or phrases that were turned down for a text, or for
every text whose key starts with a given one, each with the reason and whether a person or the checkers said it. A
language whose text has one of those words or phrases SHALL fail the unit tests. What counts is a whole word, as the
language divides its text. The plugin SHALL NOT read this record.

#### Scenario: A rejected word comes back
- **WHEN** somebody writes in a text a word rejected for it, with other capitals too
- **THEN** the tests fail and name the language, the text, the word and the reason

#### Scenario: A phrase, a plural
- **WHEN** what was rejected is a phrase, or the text has plural forms
- **THEN** the phrase is found where its words follow each other, and every form of the text is looked at

#### Scenario: Another accent
- **WHEN** a text has the rejected word with another accent, as "nao" for "não"
- **THEN** it is another word, and the tests pass

#### Scenario: The same word elsewhere
- **WHEN** the word is rejected for one text, and another text uses it, or, in a language that writes spaces, a longer
  word contains it
- **THEN** the tests pass

#### Scenario: A particle glued to the word
- **WHEN** a Korean word is rejected for a text, and the text has it with a particle
- **THEN** the tests pass, since it is another word, and they fail when the word is recorded with that particle too

#### Scenario: A longer word in a language without spaces
- **WHEN** the Chinese word for "meeting" is rejected for a text, and the text has the one for "meeting room"
- **THEN** the tests fail: they see two words there, and a person looks

#### Scenario: A language not shipped yet
- **WHEN** words are recorded for a language that has no texts in the repository
- **THEN** the tests check only how the record is written

#### Scenario: The capitals of the language
- **WHEN** "iptal" is rejected for a Turkish text, and somebody writes "İptal" or "İPTAL" in it
- **THEN** the tests fail, as Turkish writes "i" in capitals with its dot

### Requirement: Names are not translated
The names of characters, themes and strategies, Ominous, OmaCal, file names, sites and setting keys SHALL be the same in
every language. A keyboard key SHALL be written as the keyboards of that language's country have it.

#### Scenario: The character menu
- **WHEN** Omarchy's language is Italian and the user opens the menu of playful characters
- **THEN** it lists `marine`, `shiba`, `boss`, `shuffle` and `daily`

#### Scenario: The Enter key
- **WHEN** Omarchy's language is Italian and a card is open
- **THEN** the key hints say "Invio" and "Esc"

## ADDED Requirements

### Requirement: The form of the rules
The rules of the texts SHALL use only the attributes that the tests list, each under the key of a text or the start of
one; the list of the names that stay as they are is not a rule. Each word of a `disambiguation` SHALL be in an English
text that it holds for. The unit tests SHALL fail otherwise, and name the file and the key.

#### Scenario: An attribute with a wrong name
- **WHEN** somebody writes `notes` in place of `note` under a text
- **THEN** the unit tests fail and name the key and the attribute

#### Scenario: A word that no text has
- **WHEN** a `disambiguation` explains a word that is in none of the English texts under its key
- **THEN** the unit tests fail and name the key and the word

#### Scenario: A rule for nothing
- **WHEN** a `note` is under a key that is neither a text nor the start of one
- **THEN** the unit tests fail and name the key
