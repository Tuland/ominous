# Design

## Context

See `proposal.md`, "Why". The way to write a language nobody here speaks is `docs/contributing/translations.md`, with
the steps of the `ominous-i18n` skill; it was used for seven languages, and its lessons are already there. This change
follows it, and says below only what is new or particular to the two.

Measured on 2026-12-31 and 2027-01-01:

| What | Result |
|---|---|
| Length of Omarchy's own short labels against the English, median (nine in ten are under) | tr 1.14 (1.67), id 1.11 (1.58); de, the longest so far, 1.25 (1.77) |
| Texts of a language | 132 labels, 8 of them for a person only, and 9 lines of the characters |
| Plural forms, by Omarchy and by node, counts from 0 to 1000 | tr `one` and `other`, id `other` alone; the tests ask for these and no more |
| A percentage with the sign first, `%%1` | `text()` gives "%70", and the test on the marks accepts it |
| `"İş".toLowerCase()` in Qt's engine and in node | "i", U+0307 (a dot by itself), "ş": not "iş"; the same in both |
| The 1308 texts of the nine languages in lower case, by `toLowerCase` and by their own language | 0 differ |

## Goals / Non-Goals

**Goals:** one rule for a calendar's name, right in Turkish too; a test on the turned-down words that does not go blind in
one language; two languages whole, each text written, the labels read by two checkers; what a verb at the end, endings
glued to a word and a language with no tenses teach, written where the next writer finds it.

**Non-Goals:** releasing a language; finding who reads the two; a layout or a tool made for one of them; the letter case
of hosts, which are ASCII, and of Omarchy's own search fields.

## Decisions

### 1. A calendar's name folds the two Turkish pairs

`calendarKey` is the only place where a name takes the form in which it is compared: the config, the menu, the calendar
file and the agenda all call it. There, after the lower case, `i` with U+0307 and `ı` both become `i`. It is done for
everybody and not by language: a name has no language, and a Turkish calendar may stand on an Omarchy in English.

- A choice saved before passes through the same function when it is read, so "i̇ş" in an old file is "iş" too. No
  migration.
- The cost: two calendars that differ only for that letter count as one, as two that differ only for a capital do today;
  and "Save to config file" writes "işik" for "Işık", where today it writes "işık", no more like the name.

| Alternative | Why not |
|---|---|
| Lower case by Omarchy's language | the same file would choose other calendars after a change of language, and "WORK I" would change in Turkish |
| Only the pair with the dot | "IŞIK" and "ışık" would stay two names, for the same line of code |
| `localeCompare`, or taking every accent off | "Café" and "Cafe" would become one: more than the promise |

### 2. The tools read each language with its own letter case

`hasWords` of `tests/language-checks.mjs` has the code already, and `plain` of `tools/i18n.mjs` gets it as a second
parameter, `en` when left out: `toLocaleLowerCase(code)` in place of `toLowerCase()`. `tally` gets the code from `measure`
in the same way, last and `en` when left out, so its tests of today stay as they are. In `tally`, `measured` and
`knownTexts` the English label is read as English and the translation as its language. Here the language is known, so the
rule of decision 1 is not needed: "ı" and "i" stay two letters, as another accent does. The evidence already recorded
needs no new round (the last row of the table).

### 3. Two languages that are not near

They were put together because each has one new grammar, not because they are alike. So nothing is learned from one
against the other: after the first check, each contested label is put beside the seven records of `i18n/checks/` and the
turned-down words of every language. One that failed there too points at the English or its note. The order is otherwise
the skill's: both drafts, both first checks recorded, then the comparison, the corrections and the second check. Four
checkers and four readers, all different: nobody reads two languages, and no reader was a checker. A draft that needs a
person ("many contested", step 3 of "The check") stops alone.

The turned-down words are read after the drafts: for Indonesian those of Filipino, its nearest, and for Turkish those of
every language, where only the reasons can hold.

### 4. How each language is written

As Omarchy speaks to its reader, in the `shell.json` of each:

| | Reader | Quotation marks | To watch |
|---|---|---|---|
| Turkish | "siz" in a sentence ("yapıştırın"), the bare verb on a button ("Ekle") | “ ” | the verb at the end, the endings, `İ` and `ı` in capitals, `%70` |
| Indonesian | "Anda", never "kamu" | “ ” | no tense: a finished action needs its word; loans beside local words |

- **A value keeps its form.** No Turkish ending can follow `%1`, with an apostrophe or without: it changes with the last
  sound of the value. The sentence is built so that the value stands after a colon, before a word of its own ("%1 önce"),
  or in quotation marks.
- **"Card appears [60] s before"** is read with the number in the middle, and Turkish wants the verb after it. The name
  of the setting is then a request or a noun that reads well before the number; its note asks for that already. The label
  is for a person only, so what the checkers say stays a remark.
- **After a number the Turkish noun stays singular**, so its two plural forms are usually the same text. Both are written:
  Omarchy asks for both.
- **One word, one thing, in Indonesian.** "Santai" is the usual word for an informal tone and for a relaxed mood: the mode
  and the first phase of the card would have one name. `ui.card.mode.playful` gets one more sentence in its note: "Not the
  word you use for the relaxed phase." Omarchy itself says "default" and "bawaan" for the same thing: one of the two is
  chosen, and used everywhere.
- **Names stay as they are**, with no Turkish ending after them either: "ominous.json dosyası", and not an ending on the
  file's name.

### 5. The characters

The same three for everybody, as decided for the languages before. What is particular:

- **The soldier** is at the strict level in every language. The everyday words of the barracks are looked up in the news of
  today before they are proposed. Indonesia has no general military service, so the ones that everybody knows come from
  elsewhere: school ceremonies, scouts, office training, the guard at the gate. The note of `theme.marine` names only the
  service and films: if this proves right, it gets those too (task 5.2).
- **The boss** exists already in both: the office talk that mixes English into every sentence, which people complain about
  in articles of their own. The note of `theme.boss` allows it, with words everybody understands.
- **The dog** only barks. The question of `never-evoke.md` covers it, at the normal level, and the brief already says to the
  readers who barks. A doubt that counts goes to the maintainer, since the dog is there already for everybody. Its bark is
  the usual word of the language even where a children's song has it.
- **The reader** is one person: the Turkish polite form is a plural too, so an angry line uses the form for one person, or
  words that say neither.

### 6. The pictures

Each language is looked at with `lang=` alone, never by changing Omarchy's language. No picture of the repository changes:
they are all in English.

## Risks / Trade-offs

- [A user has two calendars, "Kız" and "Kiz"] -> they count as one and both alert: no meeting is lost, which is the error
  to avoid. The menu lists the first, as for "Work" and "WORK" today.
- [Evidence is thin where Indonesian has two or three words for one thing] -> `measure` shows the split, and one word is
  chosen for all the labels; the maintainer hears the ones that missed, before the check.
- [Two checkers share a mistake on a Turkish ending or a missing tense] -> the language stays `open` and not released; the
  texts with a value are named to both by the list they read.
- [A line of the soldier has an echo that a writer from outside cannot hear] -> the strict level: one doubt that
  counts drops it. If both readers drop all of a phase, one more round, then the maintainer.
