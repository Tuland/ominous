# Spec Delta

## MODIFIED Requirements

### Requirement: A record of what a person has read
For each language other than English, the repository SHALL be able to record which texts a person who speaks it
has read, and the day. Only what a person has read as it is now SHALL count as read. A text the language does not
have SHALL NOT be recorded as read: a `fallback` among others named together SHALL be left out, and the command SHALL
say how many; any other SHALL have the command refused. The plugin SHALL NOT read the record.

#### Scenario: English changed after the reading
- **WHEN** an English text changes and its Italian was read before
- **THEN** the report lists it as `open` in Italian, because the English changed

#### Scenario: Only a comma changed
- **WHEN** the maintainer says that a `read` text whose English changed has the same meaning
- **THEN** it still counts as read, and the day of its reading stays

#### Scenario: Nobody has read a language
- **WHEN** a language that is not released has no record
- **THEN** the unit tests pass, and the report counts no text of it as `read`

#### Scenario: Reading a text that is not there
- **WHEN** a contributor records as read a text that the language does not have, and that the maintainer did not leave in English
- **THEN** the command is refused and names it, and nothing is written

#### Scenario: A whole language, with some texts in English on purpose
- **WHEN** a person has read all of Urdu, where the soldier's three lines are a `fallback`, and the command names every text
- **THEN** every other text is recorded as read, the three keep their label, and the command says that three are in English on purpose

#### Scenario: Only texts in English on purpose
- **WHEN** in the same case the command names the soldier's lines alone
- **THEN** it is refused and says that they are in English on purpose, and nothing is written

### Requirement: A check by two checkers
For the labels no person has read, the repository SHALL record which ones two checkers of different makers have
read, and which ones at least one of them contests. A label whose English or translation changes after that SHALL
count as not checked. The first check SHALL keep how many labels were read and how many contested; that number
decides nothing. This record SHALL be apart from the record of what a person has read.

#### Scenario: A contested label
- **WHEN** one of the two checkers contests a label
- **THEN** the label weighs 1 in that language until its text changes or a person reads it

#### Scenario: A label corrected after the check
- **WHEN** a contested label is written again
- **THEN** it counts as not checked until the next check

#### Scenario: A person reads a contested label
- **WHEN** a person reads a contested label and leaves it as it is
- **THEN** it is `read`, and its weight is again the one of the evidence

#### Scenario: The list to check
- **WHEN** a contributor asks for the labels of a language to check, the first time or again after the corrections
- **THEN** every label that is written and no person has read is listed, with its key, its English, its translation, where and when it shows, its longest length and its rules, the ones it shares with others included

#### Scenario: Reading without the English
- **WHEN** a contributor asks for that list without the English
- **THEN** it has only the labels whose English has more than three words, a value or a line break, and the ones contested before; each has the translation in all its forms, with the values filled in, and where it shows, without the key, the English or when it shows

#### Scenario: The list for a person
- **WHEN** a contributor asks for some texts by key, whatever their label
- **THEN** they are numbered, each with its translation, its English, and where and when it shows, with no rule for writers; the key of each number comes after the list
- **AND** in place of a translation that is not there, a `fallback` says that it is in English on purpose, and any other text that it is not written

#### Scenario: A contested key given by mistake
- **WHEN** a contributor records a check and names a key without saying that it is contested
- **THEN** the command is refused, and nothing is written

#### Scenario: The first result stays
- **WHEN** a second check passes every label
- **THEN** the count of the labels contested the first time is still the one recorded then

### Requirement: The label of a text
In a language other than English each text SHALL have one label. `read`: a person who speaks the language has
read it as it is now. `checked`: two checkers have passed it as it is now. `fallback`: the maintainer chose the
English for it. `open`: none of these. "As it is now" covers the English and the translation. A text that needs
a person, as every line of a character does, SHALL NOT be `checked`. The plugin SHALL NOT read the labels.

#### Scenario: The English changes
- **WHEN** the English of a text changes, and its translation was `read` or `checked`
- **THEN** it is `open` in every language

#### Scenario: The translation changes
- **WHEN** somebody corrects one word of a `read` text in Italian
- **THEN** it is `open` in Italian until a person reads it again, and keeps its label in the other languages

#### Scenario: Contested
- **WHEN** at least one of the two checkers contests a label
- **THEN** it is `open` until a check passes it or a person reads it, as it is or corrected

#### Scenario: Two checkers pass a text that needs a person
- **WHEN** two checkers pass the text of the Join button, which is marked as one that needs a person
- **THEN** it is still `open`

#### Scenario: Not written
- **WHEN** a language has no translation of a text, and the maintainer did not choose the English for it
- **THEN** it is `open`, and the unit tests pass

#### Scenario: Written after a fallback
- **WHEN** somebody writes the translation of a `fallback`
- **THEN** it is `open` until it is read or checked

#### Scenario: The English of a fallback changes
- **WHEN** the English of a `fallback` changes
- **THEN** it is still a `fallback`

#### Scenario: Left in English on purpose
- **WHEN** the lines of a character were never written in a language, and the maintainer chooses the English for them
- **THEN** each is a `fallback`, and no list calls it "not written"

### Requirement: English in place of a translation
`tools/i18n.mjs fallback` SHALL record, with the day, that the named texts of a language are in English, and take out
the translations there are, so that the card and the panel show the English. With no language it SHALL do so in each released one where the text is `open`. It is
for use on the maintainer's choice, and nothing else SHALL put a text in English. It SHALL print each translation
it takes out, and write nothing when it is refused.

#### Scenario: One text in every released language
- **WHEN** the three lines of a new character are read by nobody in two released languages, and the maintainer chooses the English
- **THEN** one command does it in both, the check of the languages passes, and the card shows those lines in English and everything else in the language

#### Scenario: A wrong text
- **WHEN** a `read` text of Italian turns out to be wrong, nobody can write it again, and the command names Italian and the text
- **THEN** its translation is taken out and printed, and the card shows it in English

#### Scenario: Before a language is released
- **WHEN** a language that is not released is `open` only for the lines of the characters, and the command names it and them
- **THEN** it is `settled`

#### Scenario: Nothing to do
- **WHEN** the command names no language, and the text is `open` in no released one
- **THEN** it is refused, and nothing is written

#### Scenario: The base language is not released
- **WHEN** a text of Brazilian Portuguese is a `fallback`, and the repository has a Portuguese that is not released
- **THEN** the card shows that text in English

#### Scenario: A character that speaks English in one language
- **WHEN** Urdu has no line of the soldier, the command names Urdu and his lines, and a card in Urdu shows him angry
- **THEN** the line under the countdown is "YOU'RE AWOL, MARINE!", it starts at the right edge as the other lines, and the rest of the card is in Urdu

### Requirement: The maintainer's word on a label
`tools/i18n.mjs same-meaning` SHALL keep the label of each named text whose English changed and whose translation did
not, in every language, for use when the meaning is the same. `tools/i18n.mjs reopen` SHALL make each named text
`open`, in one language or in all; in all, a `fallback` SHALL stay one, and the command SHALL name it. Both are for
use on the maintainer's choice.

#### Scenario: The meaning is the same
- **WHEN** the English of a text changes in its wording alone, and the maintainer runs `same-meaning` on it
- **THEN** it is `read`, `checked` or contested as before in every language

#### Scenario: The translation changed too
- **WHEN** the English of a text changed, and in one language its translation changed as well
- **THEN** `same-meaning` leaves it `open` in that language, and says so

#### Scenario: Languages at two different points
- **WHEN** Italian was read with one English, Danish with an older one, and `same-meaning` names no language
- **THEN** it is refused, nothing is written, and it says which languages were read with which

#### Scenario: A reading that was not true
- **WHEN** the maintainer reopens a `read` text in one language
- **THEN** it is `open` there, and keeps its label in the others

#### Scenario: A rule on a character changes
- **WHEN** the maintainer reopens the lines of the soldier in every language, and in Urdu they are a `fallback`
- **THEN** they are `open` where they are written, still a `fallback` in Urdu, and the command says that in Urdu they stay in English

#### Scenario: Nothing but texts in English on purpose
- **WHEN** no language has a named text in its records but as a `fallback`, and the maintainer reopens it in every language
- **THEN** the command is refused and names the languages where it stays in English, and nothing is written

#### Scenario: The choice is taken back
- **WHEN** the lines of the soldier are a `fallback` in Urdu, and the maintainer reopens them in Urdu
- **THEN** they are `open`, not written

### Requirement: Joined letters stay joined
No line SHALL add space between the letters of a script that joins them, or that hangs them from one line.

#### Scenario: The headline in Persian
- **WHEN** a card in Persian opens
- **THEN** the letters of its headline are joined as in any Persian text

#### Scenario: An Arabic calendar name in English
- **WHEN** a card in English shows a calendar whose name is in Arabic
- **THEN** the letters of the name are joined

#### Scenario: The headline in Hindi
- **WHEN** a card in Hindi opens
- **THEN** the line over the letters of each word of its headline is whole, as in any Hindi text

#### Scenario: A Hindi calendar name in English
- **WHEN** a card in English shows a calendar whose name is in Hindi
- **THEN** the line over the letters of each word of the name is whole

#### Scenario: Another script
- **WHEN** a card is in Ukrainian, or a calendar's name is in Thai
- **THEN** the headline is drawn as before
