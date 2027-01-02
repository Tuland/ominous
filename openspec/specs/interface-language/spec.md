# interface-language Specification

## Purpose

Lets a user read the card and the bar panel in the language chosen for Omarchy, and says what stays
in English, what is never translated and what every shipped translation must respect.

## Requirements

### Requirement: The card and the panel follow Omarchy's language
The card and the bar panel, tooltips and confirmations included, SHALL be in the language set in Omarchy
when it is English or released, or when Ominous has it and `allowAiTranslations` is `true`; else in English.
No setting SHALL choose a language, and the panel SHALL say nothing of one that is not released. Other
capabilities quote the English texts, and by Omarchy's language they mean the one shown.

#### Scenario: Omarchy in Italian
- **WHEN** Omarchy's language is Italian and a card opens
- **THEN** its headline, countdown, buttons, key hints and the character's line are in Italian

#### Scenario: The language changes
- **WHEN** the user runs `omarchy language pt-BR`, which restarts the shell
- **THEN** the next card and the bar panel are in Brazilian Portuguese, with nothing to set in Ominous

#### Scenario: What the user wrote
- **WHEN** Omarchy's language is Italian and a meeting's title and calendar name are in English
- **THEN** the card shows them as they are

#### Scenario: A language not released
- **WHEN** Omarchy's language is Danish, Ominous has a Danish that is not released, and `allowAiTranslations` is not set
- **THEN** the card and the panel are in English, weekdays included, and nothing on them speaks of Danish

#### Scenario: Asked for
- **WHEN** in the same case the user sets `allowAiTranslations` to `true`
- **THEN** the panel and the next card are in Danish

#### Scenario: Released later
- **WHEN** Danish is released in a new version, and the shell runs that version
- **THEN** the card and the panel are in Danish, with nothing to set

### Requirement: English when a translation is missing
A text that Omarchy's language does not have SHALL be shown in its base language when Ominous has
that one and may show it, else in English. A language Ominous does not have SHALL show everything in
English. A missing or broken translation file SHALL NOT stop an alert.

#### Scenario: A language Ominous does not have
- **WHEN** Omarchy's language is one that Ominous has no texts for
- **THEN** the card and the panel are in English

#### Scenario: The count of a menu
- **WHEN** in the same case a menu of the panel has eleven ticks
- **THEN** it says "11 selected", though Omarchy's own menus say it in that language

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
The names of characters, themes and strategies, Ominous, OmaCal, file names, sites and setting keys SHALL be the same in
every language. A keyboard key SHALL be written as the keyboards of that language's country have it.

#### Scenario: The character menu
- **WHEN** Omarchy's language is Italian and the user opens the menu of playful characters
- **THEN** it lists `marine`, `shiba`, `boss`, `shuffle` and `daily`

#### Scenario: The Enter key
- **WHEN** Omarchy's language is Italian and a card is open
- **THEN** the key hints say "Invio" and "Esc"

### Requirement: Days, counts and percentages as the language writes them
A short weekday SHALL be the one of Omarchy's language and region, or the English one when Ominous
does not show that language. A text with a count SHALL use the
form the language's plural rules give for it. A percentage SHALL be written as the language writes
it. Each of these SHALL follow the language the text is shown in. Times SHALL stay in the 24-hour form.

#### Scenario: A meeting on another day
- **WHEN** Omarchy's language is Italian and the next meeting is on Tuesday at 09:00
- **THEN** the panel shows "mar 09:00"

#### Scenario: A meeting on Sunday
- **WHEN** Omarchy's language is Brazilian Portuguese and the next meeting is on Sunday at 09:00
- **THEN** the panel shows "dom. 09:00"

#### Scenario: One day
- **WHEN** Omarchy's language is Italian and the calendar file was exported one day ago
- **THEN** the panel's text uses the singular form

#### Scenario: A language not shown
- **WHEN** Omarchy's language is one Ominous has not released, `allowAiTranslations` is not set, and the next meeting is on Tuesday at 09:00
- **THEN** the panel shows "Tue 09:00", and counts and percentages are written as in English

### Requirement: Every translation has the form of its English
Each translation, in a released language or not, SHALL have the same places for values as its English, the plural
forms its language asks for and the fixed names unchanged, and SHALL belong to a text the English has. No text SHALL
hold a line break the English does not have, a control character or a text-direction mark. The unit tests SHALL
name each one that does not. A missing translation is not a fault of form.

#### Scenario: An English text is added
- **WHEN** a text is added in English and not in Italian
- **THEN** the unit tests pass, and the text is `open` in Italian

#### Scenario: A value lost in translation
- **WHEN** an Italian text drops the place of a value that the English has
- **THEN** the unit tests fail and name it

#### Scenario: A hidden character
- **WHEN** a translation holds a right-to-left override, in a language that is not released too
- **THEN** the unit tests fail and name the text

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

### Requirement: The weight of a text
Every text SHALL have a weight from 0 to 1 that says how much it needs a person: low when many projects write it
as Ominous does, high when they write it otherwise, one half when there is no evidence. A text marked as one that
needs a person, or contested and not read by a person, SHALL weigh 1. The weight SHALL be computed from the files
each time, the same for everybody, and SHALL only order what to read first.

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

### Requirement: Removed and renamed texts
When a contributor writes the English files again, a text the English no longer has SHALL leave every language,
its records and its rejected words, and the command SHALL name it with each file. A text whose key changed and
whose English did not SHALL keep, under the new key, its translations, labels and rejected words. Every other
entry SHALL stay as it was. Comparing the files without writing them SHALL change nothing.

#### Scenario: A text is removed
- **WHEN** a text a person had read in Italian is taken out of `reference.json`, and the English files are written again
- **THEN** its Italian and its entries are gone and every other entry is as it was, the command names each, and the tests pass with no other edit

#### Scenario: A key is renamed
- **WHEN** a key is renamed in `reference.json` with the same English, and the English files are written again
- **THEN** each language has its translation under the new key with the label it had, and its rejected words follow it

#### Scenario: Two keys with the same English
- **WHEN** two removed keys and one new key have the same English
- **THEN** the new text is `open`, and the command says that it could not tell which one was renamed

#### Scenario: A key a translator misspelled
- **WHEN** a translation has a key that the English never had, and the English files are written again
- **THEN** the translation stays in its file, and the unit tests name the key

#### Scenario: A checked text is removed
- **WHEN** the removed text had been checked in a language
- **THEN** its entry is gone from that record, and the count of the first check is the one recorded then

#### Scenario: Nothing was removed
- **WHEN** the English files are written again and every recorded text is still in the English
- **THEN** no language and no record is written, and none is named

#### Scenario: The English of an area cannot be found
- **WHEN** the English files are written again and the file with the English of an area is missing, or a record cannot be read
- **THEN** the command fails, says which file or what is wrong, and nothing is written

#### Scenario: Only comparing
- **WHEN** a contributor compares the English files without writing them, after a text was removed
- **THEN** every file stays as it was

### Requirement: Released languages
The repository SHALL name the released languages in one list, `it` and `pt-BR` from the start. A language
SHALL enter it only by the maintainer's choice, and nothing else SHALL take one out: neither a changed text nor
a label. A language released in a published version SHALL stay in the next ones, unless the maintainer takes
it out on purpose. A code in the list SHALL be the one of a language with texts
in the repository.

#### Scenario: A text changes
- **WHEN** an English text changes and its Italian is still the old one
- **THEN** Italian still shows by itself, with the Italian it had, and a user who updates still has it

#### Scenario: Not released yet
- **WHEN** a language is added to the repository and not to the list
- **THEN** the unit tests and `status --check` pass with no text of it read by a person, and Ominous shows English for it

#### Scenario: A language with no texts
- **WHEN** the list names a language that has no texts in the repository
- **THEN** the unit tests fail and name it

#### Scenario: A language missing at a release
- **WHEN** a release is prepared, and a language released in the last version is no longer in the list
- **THEN** the release procedure stops and asks the maintainer before going on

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

### Requirement: The label of a language
A language other than English SHALL have one label, the one of its weakest text: `open` when a text is `open`,
`read` when every text is `read`, `settled` otherwise. It SHALL be computed from the files each time and stored
nowhere. It SHALL only describe: it never shows or hides a language.

#### Scenario: One text in English
- **WHEN** every text of a language is `read` but one, which is a `fallback`
- **THEN** the language is `settled`

#### Scenario: One text changes
- **WHEN** one text of a `read` language changes
- **THEN** the language is `open` until that text has another label

#### Scenario: Written by an agent and checked twice
- **WHEN** two checkers have passed every label of a language, and no person has read its characters' lines
- **THEN** it is `open`

### Requirement: A released language is not left open
`tools/i18n.mjs status --check` SHALL fail while a released language is `open`. It SHALL name each language, each open
text with the reason, and say that the maintainer closes them. It SHALL run on GitHub apart from the unit tests,
and before a release. The unit tests SHALL NOT fail for an `open` text.

#### Scenario: Somebody changes the English
- **WHEN** a contributor changes an English text, writes no translation, and pushes with the pre-push hook on
- **THEN** the push goes through, and on GitHub the unit tests pass and the check of the languages fails

#### Scenario: A new character
- **WHEN** a character is added with its English lines alone
- **THEN** the check names its three lines in each released language, until they are read or a `fallback`

#### Scenario: The same change in a language not released
- **WHEN** a text is `open` only in languages that are not released
- **THEN** the check passes

#### Scenario: At a release
- **WHEN** a release is prepared while a released language is `open`
- **THEN** it stops until the maintainer has closed each text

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

### Requirement: The report on the languages
`tools/i18n.mjs status` SHALL print one row for each language other than English, always in the same form and with no
date: its label, whether it is released, and how many texts are `read`, `checked`, `fallback` and `open`. With a language it SHALL
also list every text that is not `read`, with its label, the reason and its weight, the heaviest first, and the
numbers of the checks. No number in it SHALL decide a label.

#### Scenario: A language nobody has read
- **WHEN** a contributor asks for the report and one language was read by nobody
- **THEN** it takes one row

#### Scenario: One language, some texts in English
- **WHEN** a contributor asks for a released language with two texts in `fallback`
- **THEN** both are listed, with the day

#### Scenario: Two versions compared
- **WHEN** the report is printed from the files of the last version and from the ones of today
- **THEN** the lines that differ are the languages whose numbers changed

#### Scenario: A person changes what the checkers passed
- **WHEN** two checkers passed 20 labels, and a person then reads them and writes 3 again
- **THEN** the report of that language says that a person changed 3 of 20

#### Scenario: The English changed after the check
- **WHEN** the English of a label changed after two checkers passed it, before or after a person read it
- **THEN** the label is not in that count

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

### Requirement: The direction of the language shown
The card and the bar panel SHALL be laid out from right to left when the language they are shown in is written so, and
from left to right in any other case, whatever Omarchy's own direction. Laid out from right to left, lines, buttons,
rows and the fill of the progress bar SHALL start from the right. The keys SHALL do the same in both.

#### Scenario: A card in Persian
- **WHEN** a card is shown in Persian
- **THEN** its lines start at the right edge of the text, Join is the rightmost button, and the progress bar fills from the right

#### Scenario: The panel in Persian
- **WHEN** the bar panel is shown in Persian with "More settings" open
- **THEN** each setting's name is on the right and its control on the left, and the scroll bar covers no row

#### Scenario: Arabic not shown
- **WHEN** Omarchy's language is Arabic and Ominous has no Arabic, or one it may not show
- **THEN** the card and the panel's rows are in English, from left to right

#### Scenario: The arrow keys
- **WHEN** a card in Persian has Join selected and the user presses the left or the right arrow
- **THEN** Dismiss is selected

### Requirement: Lines start on one side
Every line of the card and of the panel's own rows SHALL start on the side its language starts from, whatever the
letters it holds. A line that opens with a name, a key or a number SHALL still read in the direction of its language.

#### Scenario: An English title in Persian
- **WHEN** a card in Persian shows a meeting titled "Quarterly planning"
- **THEN** the title starts at the right edge, as the other lines, and reads "Quarterly planning"

#### Scenario: A Hebrew title in English
- **WHEN** a card in English shows a meeting whose title is in Hebrew
- **THEN** the title starts at the left edge, as the other lines, and its words read from right to left

#### Scenario: A line that opens with a file name
- **WHEN** the panel in Persian says that `ominous.json` is not valid
- **THEN** the file name is on the right and the Persian words follow it on its left

#### Scenario: Latin letters only
- **WHEN** the card and the panel are in English, Italian or Brazilian Portuguese and every value is in Latin letters
- **THEN** they are drawn as before this requirement, pixel for pixel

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

### Requirement: The language's digits
Times, countdowns, counts, seconds and percentages that Ominous writes SHALL use the digits Omarchy gives for the
language they are shown in. Digits inside a name, a site, a path or what the user wrote SHALL stay as they are, and so
SHALL the digits of a field where the user types.

#### Scenario: A countdown in Persian
- **WHEN** a card in Persian opens 9 minutes and 30 seconds before the start
- **THEN** the countdown has "۹:۳۰", and the time line has Persian digits

#### Scenario: A room number
- **WHEN** a card in Persian shows the place "Room 4"
- **THEN** the place reads "Room 4"

#### Scenario: Arabic
- **WHEN** a card is shown in Arabic, for which Omarchy gives the digits 0 to 9
- **THEN** its times have the digits 0 to 9

### Requirement: Lists as the language writes them
Between the items of a list, Ominous SHALL put the separator of the language the list is shown in: the Arabic comma in
Arabic, Persian and Urdu, "、" in Japanese and Chinese, a space in Thai, a comma and a space in every other.

#### Scenario: A changed meeting in Japanese
- **WHEN** a card in Japanese says that the title and the place changed
- **THEN** the two names have "、" between them

#### Scenario: A changed meeting in Italian
- **WHEN** a card in Italian says that the title and the place changed
- **THEN** the two names have a comma and a space between them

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

### Requirement: What the tool prints arrives whole
Every line that a command of `tools/i18n.mjs` prints SHALL reach who reads it before the command ends, however long the
list and however slowly it is read. The exit status SHALL stay the one of the command.

#### Scenario: A list longer than what the system holds
- **WHEN** a contributor sends the list of a language to another program, and the list is longer than the system keeps
  between the two
- **THEN** the other program gets the whole list, and the command ends with status 0

#### Scenario: A command refused
- **WHEN** a command is refused
- **THEN** it says why, and its status is not 0
