# Design

## Context

See `proposal.md`, "Why". The way to write a language nobody here speaks is `docs/contributing/translations.md`, with
the steps of the `ominous-i18n` skill; it was used for nine languages. This change follows it, and says below only what
is new or particular to the three.

Measured on 2027-01-01, off screen, and on copies of the repository thrown away after:

| What | Result |
|---|---|
| Texts of a language | 132 labels, 8 of them for a person only, and 9 lines of the characters: 417 for the three, 6 of them in English |
| Urdu with Omarchy's own components, its language set to Urdu and the session to `ur_PK.UTF-8` | drawn in Naskh: its "Cancel" is 82 px high at 48 px, as in Naskh; in Nastaliq it is 120 |
| Space between the letters, as in the headline | breaks the line over the letters of Hindi; Thai and Tamil stand it |
| Real width of a character over the one the tests count | ar 0.73, hi 0.65, ur 0.78; th 0.71, ta 1.05 |
| Two buttons side by side, one with Latin letters and one without, in a Hindi mock-up | 37 and 35 px high |
| Plural forms | ar six, for three texts; hi and ur `one` and `other` |
| Digits that Omarchy gives | 0 to 9 in all three |
| An English line on a card laid out from right to left | reads in its own order, full stop and exclamation mark included |
| The eleven languages of today, with the three added at every stage | no number and no label changes |
| The three after a person has read all that is written | hi `read` (141); ar and ur `settled` (138 `read`, 3 `fallback`) |
| `RELEASED_LANGUAGES` with Danish added, or with Arabic | four tests of `tests/i18n-folder.test.mjs` fail; with Arabic one of `tests/view.test.mjs` too |

## Goals / Non-Goals

**Goals:** one meaning for `fallback`, the same in the guide, the specification and the tool; a headline right for every
script without a list of languages; three languages whole; each lesson written once, where the next writer looks.

**Non-Goals:** a new label, or a number for how complete a language is; a font chosen by Ominous; a rule or a control for
one language or one character; a change of what the length tests allow.

## Decisions

### 1. The soldier in three languages

His lines are written in Hindi and stay in English in Arabic and Urdu. It is the maintainer's choice, taken on
2027-01-01 before anybody wrote a proposal, with the measure `never-evoke.md` already has for `marine`: the strict level,
and one country is enough for a language of several. What is behind a doubt is not written here, as that page asks.

The drawing, the other two characters and the default ones are the same for everybody. The dog says no words: writing the
sound a dog makes is not a question of this kind, in any language.

`tools/i18n.mjs fallback ar theme.marine` and the same for `ur` record it, as soon as the files exist (task 4.1).

### 2. A `fallback` is a choice, and the tool treats it as one

The label exists, and works on a text never written. What is wrong is around it: the words say that a translation was
taken out and waits for somebody, and three commands take it for a hole.

| Command | Today | After |
|---|---|---|
| `texts <code> <key>` | "(not written: the English shows)" | "(in English on purpose)": the list goes to a reader, so what to do about it stays in the guide |
| `read <code> ui theme` | refused, nothing recorded | records the rest: "ur: 138 read, 3 in English on purpose". A name with nothing else under it is refused |
| `reopen <key>`, no language | the choice is erased, and the line says "open" | the `fallback` stays: "ur theme.marine.angry: still in English". `reopen <code> <key>` takes the choice back, as today |
| `status`, `fallback`, `same-meaning`, `checked` | right | the same |

`reopen` in every language is for a rule that changed: an English line has nothing to read again. When only `fallback`s
are left it is refused, "in no record", after the lines that name them. The guide says so in "For the maintainer".

- One rule for a contributor, whatever the reason of the choice: ask the maintainer first, then write it; it is `open`
  until somebody reads it.
- The note of `theme.marine` says that in some languages he speaks English on purpose, and that `status <code>` tells
  which. It names none: the record has them, and a list beside it would be a copy.

| Alternative | Why not |
|---|---|
| A label of its own for a choice | every place that reads four labels would read five, and both would do the same: English, closed, ask first |
| Count a `fallback` as `read`, so that ar and ur can be `read` too | nobody read it; the language's label describes and gates nothing: a release asks only for not `open` |
| The English lines pasted in `ar.json` | they would be `open`, read by nobody, and would stay when the English changes |
| Only a sentence in the guide on the two commands | each reader would have to know it; the tool has the answer in its hands |
| `reopen` that erases it and says "it was in English" | among the lines of fourteen languages nobody sees it, and the next writer fills the hole |

### 3. Scripts that hang their letters from a line

`Alert.qml` spaces the headline unless it holds a letter written from right to left. The question becomes whether its
letters are joined: `hasJoinedLetters(text)` in `logic/values.mjs`, beside `hasRightToLeft`, which it uses, plus the
letters and signs of Devanagari, Bengali and Gurmukhi (U+0900 to U+0A7F, U+A8E0 to U+A8FF), without their digits, as
there: a digit hangs from nothing. It looks at the text and not at the
language, since a calendar's name has its own script. Omarchy has a language
in each of the first two, and the third lies beside them in Unicode; another script is added when its language comes.

No spacing for everybody would be simpler, but it changes the card of everybody else.

### 4. Tests that do not know who is released

- `tests/i18n-folder.test.mjs` works on a sample with Spanish, Italian and Brazilian Portuguese, and takes the released
  ones from the plugin. It sets its own list, `it` and `pt-BR`: in memory for the functions, in the copied file for the
  command line. No parameter is added to the tool for it.
- The test of `tests/view.test.mjs` on the lines without direction characters is for the languages written from left to
  right, and skips the others: the test after it covers those, with a made-up language.

`tests/docs.test.mjs` goes on failing until `README.md` and `docs/usage.md` list a released language: that is its job.

### 5. Buttons of two heights

A Hindi label with Latin letters in it ("Meet") is taller than one without, by the two fonts on its line. It is looked at
on the real card, in the three languages. If the two heights show there, `ActionButton` takes its height from its label
and from a hidden line with one Latin letter more, the taller of the two: in Latin letters nothing changes, pixel for
pixel. If they do not show, nothing is written.

### 6. How each language is written

As Omarchy speaks to its reader, in the `shell.json` of each. Quotation marks are “ ” in all three.

| | Reader | Punctuation | To watch |
|---|---|---|---|
| Arabic | one person, in the generic form | `؟` `،` `؛` and the full stop | words understood in every country; the article and "and" are glued to the word |
| Hindi | "आप" | `।` `?` `,` | English words that everybody uses, written as Omarchy writes them |
| Urdu | "آپ" | `؟` `،` `۔` | its own letters, never the Arabic ones that look the same |

- **A count in Arabic** has six forms, and some of them do not say the number, which every form must hold. The value goes
  after a colon ("age in days: 3"): the sentence is then right in all six, which may be the same text.
- **Order of the drafts: Arabic, Hindi, Urdu.** Hindi and Urdu are near when spoken, so a mistake of one may pass for
  right in the other. Urdu is written from its own sources; the words turned down in Hindi are read only after it, as the
  guide says of a near language, and no checker or reader sees two languages.
- **Evidence may come out low** where projects write one word in two spellings (Arabic with or without the hamza, Urdu
  with an Arabic letter). Before "many are not, stop", the words that missed are looked at: two spellings of one word are
  no doubt on the word.
- **The tests count a Hindi sign as a character of its own**, so they are stricter than the screen. A good text that
  fails only for that is looked at on the card and taken to the maintainer: the count is not changed here.

### 7. The characters

- **The boss.** His note gets one sentence, for every language: no formula that names God, however common. Everything else
  is as for the languages before; in Hindi and Urdu an angry line speaks to one person with the familiar plain form,
  never with the one that insults.
- **The dog.** The readers are asked which word they would write for the bark, not only whether ours will do, and whether
  that spelling is also another word. For Arabic it is one bark for every country. A doubt on the drawing changes
  nothing: it is there for everybody, and a character can be left out.
- **The soldier, in Hindi only**: two readers, three proposals for each line, the strict level.
- **Sources** are thin in Hindi and Urdu with a quick search: step 2 of "Character lines" asks for a deeper one.

### 8. Where each lesson goes

The guide, the skill, the notes and the tests each say today where some lessons go. One table in the guide, "Where a
lesson goes", takes their place, and the other pages point to it:

| What was learned | Its one place |
|---|---|
| what an English text means, a rule or advice on a text | `reference.json`, the shortest key where it holds |
| a word that is wrong in one language | `i18n/rejected/<code>.json` |
| a step or a label, for whoever works on the texts | `docs/contributing/translations.md` |
| how an agent does a step, or asks another | the `ominous-i18n` skill and its briefs |
| what no text may bring to mind, and who decides | `docs/contributing/never-evoke.md` |
| how a script looks on the screen | `.claude/skills/ominous-design/screen-checks.md` |
| a defect a machine can see, or a limit of what a test sees | the test, or the comment beside it |
| what a user has to know | `docs/usage.md` |
| a number that explains one decision | the design of the change |

What the exploration has already taught, and where it goes unless the work proves it wrong:

| Lesson | Place |
|---|---|
| A `fallback` is a choice: ask first; a line missing from a file may be one | the guide: the table of the labels, and "Write or correct your language" |
| The maintainer may leave a character in English in a language, before anybody writes him: with one of the strict level, ask first | the guide, "For the maintainer", and step 4 of "Write a language nobody here speaks" |
| When the English of a `fallback` line changes no label moves: who changes it names the languages that show it | the skill, "An English text" |
| A value after a colon, where a count changes the whole sentence | the note of every text, beside the one on endings |
| No formula that names God for the boss | the note of `theme.boss` |
| Ask which bark, and whether its spelling is another word | the readers' brief |
| Where an article or "and" is glued to the word, a word turned down is written with it too | the guide, "Turned-down words" |
| Two spellings of one word are no doubt on the word | the guide, step 2 of "Write a language nobody here speaks" |
| Omarchy's punctuation, beside its usual words | the guide, step 1 of "A new language" |
| Ominous picks no font: Urdu looks as in Omarchy's own menus | `development.md`, "See your language" |
| Space between the letters cuts the line of Hindi: an entry of its own, and that kind of script among the pictures to take | `screen-checks.md` |
| Tamil is wider than the tests count, Arabic, Hindi and Urdu narrower | the comment of `width` in `tests/language-checks.mjs` |

What the work teaches after that is noted under task 6.1 as it comes. A lesson is written only when the next writer would
otherwise make the same mistake; one that corrects a sentence takes its place, and is never added beside it.

### 9. The pictures

Each language is looked at with `lang=` alone, never by changing Omarchy's language, after telling the user. Beside the
usual ones: the soldier's English line and the dog's "Wow" on a card from right to left, and a Hindi calendar name on an
English card, before and after decision 3. No picture of the repository changes: they are all in English.

## Risks / Trade-offs

- [Who reads Arabic or Urdu meets an English line in the default `shuffle` and takes it for a fault] -> `docs/usage.md`
  says that in some languages `marine` speaks English on purpose, and `README.md` how to leave a character out.
- [The English protects from a bad sentence, not from the drawing] -> accepted: the drawing is the same for everybody,
  and the player chooses.
- [A new English line of the soldier reaches two languages with no label that moves] -> the skill names them in step 2 of
  "An English text"; no test, since nothing is wrong in the files.
- [`read ur ui theme` hides a line that should have been written] -> it names how many it left out, and a text not
  written, which is not a `fallback`, still has the command refused.
- [Two checkers share a mistake in a script the writer cannot hear aloud] -> the language stays `open` and not released.
- [The first count of contested labels is high in a language] -> that draft stops alone, and the others go on (step 3 of
  "The check").
