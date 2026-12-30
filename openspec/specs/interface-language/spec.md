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
reported as to read again; that alone SHALL NOT fail the tests. The plugin SHALL NOT read the record.

#### Scenario: English changed after the reading
- **WHEN** an English text changes and its Italian was read before
- **THEN** the report names it as to read again in Italian

#### Scenario: Only a comma changed
- **WHEN** a person says that a changed text is still valid
- **THEN** it is no longer reported, and the date of its last reading stays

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

### Requirement: The weight of a text
Every text SHALL have a weight from 0 to 1 that says how much it needs a person: low when many projects
write it as Ominous does, high when they write it otherwise, one half when there is no evidence. A text
declared not calculable, or contested by a reviewer and not read by a person, SHALL weigh 1. The weight
SHALL be computed from the files each time, the same for everybody, and stored nowhere.

#### Scenario: A common label
- **WHEN** nearly all of several hundred projects write a label as Ominous does, in the languages people have read and in this one
- **THEN** its weight is close to 0

#### Scenario: Easy elsewhere, not here
- **WHEN** a label is light in the languages people have read, and in this one few projects use the word Ominous uses
- **THEN** its weight in this language is the higher of the two

#### Scenario: No evidence for a language
- **WHEN** the evidence of a language was never gathered
- **THEN** its labels weigh what they weigh in the languages people have read

#### Scenario: Few projects
- **WHEN** a single project translates a label, and as Ominous does
- **THEN** its weight stays near one half

#### Scenario: What a character says
- **WHEN** a character's line is weighed, a new character's included
- **THEN** its weight is 1

#### Scenario: The English of a label changes
- **WHEN** the English of a label changes after the evidence was gathered
- **THEN** the old evidence no longer counts for it

### Requirement: A check by two reviewers
For the labels no person has read, the repository SHALL record which ones two reviewers of different
makers have read, and which ones at least one of them contests. A label whose English or translation
changes after that SHALL count as not checked. The first check SHALL keep how many labels the language
had and how many were contested. This record SHALL be apart from the record of what a person has read.

#### Scenario: A contested label
- **WHEN** one of the two reviewers contests a label
- **THEN** the label weighs 1 in that language until its text changes or a person reads it

#### Scenario: A label corrected after the check
- **WHEN** a contested label is written again
- **THEN** it counts as not checked, and a second check reads only the labels that changed

#### Scenario: A person reads a contested label
- **WHEN** a person reads a contested label and leaves it as it is
- **THEN** it counts as read, and its weight is again the one of the evidence

#### Scenario: The list to check
- **WHEN** a contributor asks for the labels of a language to check
- **THEN** each label that no person has read and no check covers is listed with its key, its English, its translation, where and when it shows, its longest length and its rules, the ones it shares with others included

#### Scenario: Reading without the English
- **WHEN** a contributor asks for that list without the English
- **THEN** it has only the labels whose English has more than three words, a value or a line break, and the ones written again after being contested; each has the translation in all its forms, with the values filled in, and where it shows, without the key, the English or when it shows

#### Scenario: The first result stays
- **WHEN** a second check passes every label
- **THEN** the count of the labels contested the first time is still the one recorded then

### Requirement: The status of a language
Every language other than English SHALL have one status, computed from the records. In `reviewed` a
person has read every text of weight 0.8 or more and at least 90% of the labels' weight. In `partial` a
person has read every text of weight 0.8 or more, two reviewers have passed every label no person has
read, and the first check contested at most 20% of the labels the language had then. Any other language
is `ai`. The plugin SHALL NOT read the status.

#### Scenario: Read whole
- **WHEN** a person has read every text of a language
- **THEN** it is `reviewed`, with no check by reviewers

#### Scenario: The heavy texts and a check
- **WHEN** a person has read every heavy text, and two reviewers have passed the other labels, at the first check or at a later one
- **THEN** it is `partial`

#### Scenario: A character not read
- **WHEN** a person has read every label of a language but one line of a character, a new character's included
- **THEN** it is `ai`

#### Scenario: A heavy text changes
- **WHEN** the English of a heavy text changes in a `reviewed` or `partial` language
- **THEN** it is `ai` until a person reads that text again

#### Scenario: A new label in a language read whole
- **WHEN** a label of weight below 0.8 is added to a language that was read whole
- **THEN** it stays `reviewed`, and the report names the label

#### Scenario: Labels nobody checked
- **WHEN** a person has read the heavy texts, and the other labels were not checked by two reviewers
- **THEN** it is `ai`

#### Scenario: Too many contested labels
- **WHEN** the language had 132 labels at the first check, and 27 were contested
- **THEN** the language is not `partial`, whatever later checks say; with 26 it can be

#### Scenario: The report
- **WHEN** a contributor asks for the status of the languages
- **THEN** each one shows its status, the characters' lines read out of all, the share of the labels' weight read by a person, how many common labels are among the three most used translations of that language, how many labels a person changed after the reviewers when there are any to count, and the texts to read, the heaviest first

#### Scenario: A person changes what the reviewers passed
- **WHEN** two reviewers have passed 20 labels, and a person then reads them and writes 3 again
- **THEN** the report says that a person changed 3 of 20

#### Scenario: The English changed after the reviewers
- **WHEN** the English of a label changed after two reviewers passed it, before or after a person read it
- **THEN** the label is not in that count

### Requirement: A change of status is never silent
The repository SHALL keep the recorded status of every language with texts, and of no other. While the
computed one is another, the tests SHALL fail, naming the language, the two statuses, or that it is new
or gone, and the reason. Only one command SHALL record the new status, for use after the user has been
told; every other command that can cause a change SHALL print it and leave the record as it is. The
plugin SHALL NOT read this record.

#### Scenario: A language goes down
- **WHEN** the English of a heavy text changes, and Italian and Brazilian Portuguese were recorded as `reviewed`
- **THEN** the tests fail, and say that each goes from `reviewed` to `ai`, with the text to read

#### Scenario: A language goes up
- **WHEN** a person reads the last heavy text of a language recorded as `ai`, two reviewers have passed its other labels, the first check contested at most 20% of the labels the language had then, and less than 90% of the labels' weight has been read
- **THEN** the command that records the reading says that the language goes from `ai` to `partial`, and why

#### Scenario: The change is recorded
- **WHEN** a contributor records the new statuses
- **THEN** the changes are printed once more, the tests pass, and nobody had to read a text first

#### Scenario: Writing the English files is not enough
- **WHEN** a contributor edits an English text and writes the generated files again, without recording the status
- **THEN** the change of status is printed, and the tests still fail for it

#### Scenario: Asked before an edit
- **WHEN** a contributor names the texts about to change
- **THEN** each language whose status would change is named with the two statuses, and nothing is written

#### Scenario: A language comes or goes
- **WHEN** a language is added, or its texts are removed
- **THEN** the tests fail, and say that it is new, with its status, or gone, with the one it had, until that is recorded

#### Scenario: A light text changes
- **WHEN** a text changes and every language keeps its status
- **THEN** the tests do not fail for it

### Requirement: Rejected words
For each language the repository SHALL be able to record the words or phrases that were turned down for
a text, or for every text whose key starts with a given one, each with the reason and whether a person
or the reviewers said it. A shipped language whose text has one of those words or phrases SHALL fail the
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

### Requirement: Removed texts leave the records
When a contributor writes the English files again, a text the English no longer has SHALL leave, in every
language, the record of what a person has read and the record of the checks, and the command SHALL name
it with its language and record. Every other entry, and the count of the first check, SHALL stay as they
were. Comparing the files without writing them SHALL change no record.

#### Scenario: A text is removed
- **WHEN** a text a person had read in Italian is taken out of the English and of every language, and the English files are written again
- **THEN** its entry is gone from the Italian record and every other entry is as it was, the command names the text, the language and the record, and the tests pass with no other command

#### Scenario: A checked text is removed
- **WHEN** the removed text had been checked by two reviewers in a language
- **THEN** its entry is gone from that language's record of the checks, and the count of the first check is the one recorded then

#### Scenario: Nothing was removed
- **WHEN** the English files are written again and every recorded text is still in the English
- **THEN** no record is written, and none is named

#### Scenario: The English of an area cannot be found
- **WHEN** the English files are written again and the file with the English of an area is missing, or a record cannot be read
- **THEN** the command fails, says which file or what is wrong, and no record and no English file is written

#### Scenario: Only comparing
- **WHEN** a contributor compares the English files without writing them, after a text was removed
- **THEN** the records stay as they were
