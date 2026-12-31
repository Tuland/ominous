# Design

## Context

See `proposal.md`, "Why". The way to write a language nobody here speaks is `docs/contributing/translations.md`, with
the steps of the `ominous-i18n` skill; it was used once, for Spanish, French and German, and its lessons are already
there. This change follows it, and says below only what is new or particular to the four languages.

Measured on 2026-12-31:

| What | Result |
|---|---|
| Length of Omarchy's own short labels against the English, median (nine in ten are under) | da 1.00 (1.50), nl 1.13 (1.57), pl 1.12 (1.67), uk 1.15 (1.73); de, the longest so far, 1.20 (1.75) |
| Texts of a language | 132 labels, 8 of them for a person only, and 9 lines of the characters |
| Plural forms Omarchy asks for | da and nl `one`, `other`; pl and uk `one`, `few`, `many`, `other`; its rules and those of node give the same form for every count from 0 to 200 |
| Texts with plural forms | `ui.panel.file.days`, `ui.panel.value.changes`, `ui.panel.tip.fileDays` |
| Row of the switch, with "Reset" beside it | 25 of 35 characters with "Full tense animation" |

## Goals / Non-Goals

**Goals:** an English that no longer misleads who starts from it; four languages whole, each text written, the labels
read by two checkers; what cases, many plural forms and another alphabet teach, written in the notes where the next
writer finds it.

**Non-Goals:** releasing a language; finding who reads the four; a layout or a tool made for one of them; a new round of
readers for the languages of today.

## Decisions

### 1. The soldier is in barracks

A soldier who warns of shells is no joke for a card that everybody sees. In barracks the same three moods work, and the
angry line was already there: a sergeant looking for who is missing.

| Text | English | Note |
|---|---|---|
| `theme.marine.relaxed` | All clear. | "A sentry's report: nothing to report, no superior in sight." |
| `theme.marine.tense` | Look sharp. | "The moment before an inspection: an officer is about to walk in, be ready. Here the officer is the meeting." |
| `theme.marine.angry` | YOU'RE AWOL, MARINE! | as today, with "the drill sergeant of a film about recruits" in place of "of a war film" |

`theme.marine` gets one more `must`: "He is in barracks, never in battle: what is coming is an inspection, a superior or
trouble, never an attack. What people understand counts, not a single word: a saying everybody uses for trouble on the
way is fine, even when it names a weapon." Its note becomes: "Speaker: a soldier in a worn helmet, on guard at the
barracks, who fears an inspection more than anything. Clipped, no pleasantries. Use the barracks words everybody in your
country knows, from military service or from films about it; leave out the ones that belong to one army or one time."

The `must` is new, so what exists is searched for what breaks it (rule 4 of "Rules about the rules"). The maintainer has
decided: every line of today stays, in the five languages. None warns of an attack; the Brazilian one names a weapon in
a saying for bad news, which the `must` allows.

"Nothing to report." was considered for the relaxed line; the maintainer keeps "All clear.". The drawing stays: the
flames are his temper, as the smoke is the boss's.

### 2. The same characters for everybody

The characters are the same in every language. What was weighed, and left out:

| Alternative | Why not |
|---|---|
| Leave the soldier's lines in English in one language | the English was the harshest text, and the drawing stays anyway |
| Keep him out of the pool in one language | the characters are the same for everybody |
| A new strategy without him | `exclude` and the menu of the pool do it already |
| A mark "delicate" that users see | for who writes and reads there is one: the strict level of `never-evoke.md` |
| Out of the pool by default, for all | one character of three lost, for a risk that decision 1 takes away |

What is left is a limit written for each character, the same in every language. The three of today have theirs in
`i18n/themes/reference.json`. For the next ones, step 1 of "Change the English" in the guide asks for it: "with who
speaks, the scene, and how far the joke goes, the same in every language". If a reader or a user says that the drawing
of the soldier disturbs, the last row of the table is the one to look at again.

### 3. "Full tense animation"

What is whole is the animation. "Intro" beside "tense" reads as a full tension in Italian, was contested in Spanish,
French and German, and turned down in three of the four. The key of the text, the key `fullTenseIntro` and the command
stay: people have them in their files. "Full tense intro" goes under "Retired terms" of the glossary and in the list of
`tests/docs.test.mjs`. "Intro" alone stays a term: it is the part of an animation that plays once. The note of the text
loses its advice, which the English now gives by itself.

No evidence is gathered again: no other project had the old label, so nothing in `i18n/evidence/` is out of date.

### 4. What the two English changes open, and how it closes

Both texts become `open` in Italian and Brazilian Portuguese, which are released, and the switch also in French and
German; in Spanish it is `open` already, contested. The maintainer keeps every translation but one as it is, and said
so on 2026-12-31: `tools/i18n.mjs same-meaning theme.marine.tense ui.panel.row.fullTenseIntro`. They are not the new
English word for word. The soldier's say that something is about to arrive, not to look sharp. That is why the command
waits for a person's yes, and why the texts are shown when it runs.

As done: the command closed the switch in French and German alone. In Italian and Brazilian Portuguese the maintainer
said the same day that a person has read every text, so `read` closed both. In Spanish the switch stays `open`.

The one that changes is the Brazilian switch. "Intro completa da tensão" has the flaw of the old English, so it becomes
"Animação completa", as the Italian one, and "intro" goes in the turned-down words. Its tooltip speaks of the animation
already. A person who speaks the language has read the new words, so the label is recorded as `read`, and Brazilian
Portuguese stays `read` as a whole.

### 5. Four languages, two pairs

The order is the skill's: every draft, every first check recorded, then the contested labels side by side, then the
corrections and the second check. New here are the pairs, Danish with Dutch and Polish with Ukrainian. A label
contested in both languages of a pair may only show what the two grammars share; in one of each pair, the English or
its note is the suspect. Eight checkers and eight readers, all different: nobody reads two languages, and no reader was
a checker. No language waits for another: a draft that needs a person ("many contested", step 3 of "The check") stops
alone, and the maintainer hears it.

### 6. How each language is written

As Omarchy speaks to its reader, in the `shell.json` of each:

| | Reader | Quotation marks | To watch |
|---|---|---|---|
| Danish | "du" | “ ” | compounds are one word |
| Dutch | "je" | “ ” | one file for the Netherlands and Belgium: words both use |
| Polish | "ty", in the verb: "Wpisz" | „ ” | cases, gender in the past tense |
| Ukrainian | "ви": "Введіть" | « » | the same, the apostrophe ’, the letters і, ї, є, ґ |

- **A value keeps its form.** `%1` is a name, a time or a file: no ending can be added to it. The sentence is built so
  that the value stands after a colon, after a noun that takes the case ("w pliku %1"), or in quotation marks.
- **The reader has no gender.** The Polish and Ukrainian past tense shows one, so a text about the reader uses the
  present, an impersonal form or a noun. A character's line follows the note of `theme`.
- **The meeting has one noun**, chosen first: its gender decides the agreement of `ui.card.countdown.started`, the
  headline and the notices, where the words agree with something. The Ukrainian notices take the form in -но/-то, which
  has no subject, as Omarchy's own texts do ("Гру видалено").
- **Names stay in Latin letters** inside Ukrainian, "Wow" included, as its `must` says.
- **The turned-down words** of the nearest language are read after the draft: German for Dutch and Danish. For Polish
  and Ukrainian, written together, those of every language: only the reasons can hold.

`i18n/reference.json` names Dutch among the languages with a single file for several countries.

### 7. "Unusual letters", in another alphabet

`ui.card.link.lookalike` warns that the name of a site has letters outside plain ASCII, such as a Cyrillic "а" in place
of the Latin one. For who reads Cyrillic that letter is the usual one, and the warning would say nothing. The text gets
a `note`: "Where your language has another alphabet, its own letters are not unusual: say that the name of the site has
letters that are not Latin." The English is not touched, so nothing opens. The label stays for a person only.

### 8. What such a language is for

The guide, at the start of "Write a language nobody here speaks": "Such a language is for learning, and a base for
whoever speaks it: writing it shows what the English and its notes get wrong, and the next contributor corrects instead
of starting." Who sees it is said already under "The labels", and is not said twice. It is the reason why four more
languages may stay `open` for as long as it takes.

### 9. Danish was the language Ominous does not have

`tests/tools.test.mjs`, two checks of `tests/live.sh` and two scenarios of `interface-language` use Danish as a
language without texts. They take Finnish. The made-up Danish of `tests/live.sh` stays, always written over the three
files of its own copy, as the made-up Spanish is, so the real texts do not count.

### 10. The pictures

`docs/images/panel-more.png` and `docs/images/panel-strategy.png` show the old label. `tools/make-doc-images.sh panels`
writes the four pictures of the panel, in English whatever Omarchy's language, under the Omarchy theme `ethereal` and with
real alerts held: on the user's yes. The other two go back to the committed ones, since only the time of the made-up
meeting changed in them. The filmstrip of the soldier has names of moods and not his lines, so it stays.

## Risks / Trade-offs

- [Four languages at once are more than anybody has checked here] -> each stops alone; the lines and the contested
  labels reach the maintainer in one list, with what each says word by word.
- [Two checkers can share a mistake about cases or gender] -> the language stays `open` and not released; the texts with
  a value or a count are named to both by the list they read, with every plural form.
- [A line of the soldier still has a doubt that counts] -> the strict level: one doubt that counts drops it. If both
  readers drop all of a phase, one more round, then the maintainer.
- [`same-meaning` hides a difference] -> the two texts, with their translations, are shown to the maintainer when it
  runs.