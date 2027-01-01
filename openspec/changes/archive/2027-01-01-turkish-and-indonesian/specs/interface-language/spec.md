# Spec Delta

## MODIFIED Requirements

### Requirement: Evidence from other projects
The repository SHALL be able to record, for a language, how other free software projects translate the
short labels of Ominous: for each label the projects counted in the answers kept, and the three most
used translations with their counts, and one date for the whole language. It SHALL be gathered only when
a contributor asks for it, all of it or nothing. The plugin and the tests SHALL NOT gather it, and the
plugin SHALL NOT read it.

#### Scenario: Gathering for a language
- **WHEN** a contributor asks for the evidence of Italian
- **THEN** the labels of at most three words are looked up, and the answers are recorded with today's date

#### Scenario: Names and values are not sent
- **WHEN** a label holds a name that is never translated, a value put in at run time or a line break
- **THEN** it is not looked up, and it has no evidence

#### Scenario: The service fails halfway
- **WHEN** one lookup keeps failing, or its answer is too large or not in the expected form
- **THEN** the command fails, says which label, and the evidence already recorded stays as it was

#### Scenario: A language that does not exist
- **WHEN** the evidence is asked for a code that is no language of the repository, a path included
- **THEN** the command is refused, nothing is looked up and no file is written

#### Scenario: An answer that is not a label
- **WHEN** an answer holds a control or direction character, is longer than a label can be, or has no valid count
- **THEN** that answer is left out

#### Scenario: Capitals of another alphabet
- **WHEN** a contributor asks for the evidence of Turkish, and some projects write a label "Kapalı" and others "KAPALI"
- **THEN** they count as one translation, and as the one Ominous uses when its label is "kapalı"

### Requirement: Rejected words
For each language the repository SHALL be able to record the words or phrases that were turned down for
a text, or for every text whose key starts with a given one, each with the reason and whether a person
or the checkers said it. A language whose text has one of those words or phrases SHALL fail the unit
tests. The plugin SHALL NOT read this record.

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
- **WHEN** the word is rejected for one text, and another text uses it, or a longer word contains it
- **THEN** the tests pass

#### Scenario: A language not shipped yet
- **WHEN** words are recorded for a language that has no texts in the repository
- **THEN** the tests check only how the record is written

#### Scenario: The capitals of the language
- **WHEN** "iptal" is rejected for a Turkish text, and somebody writes "İptal" or "İPTAL" in it
- **THEN** the tests fail, as Turkish writes "i" in capitals with its dot
