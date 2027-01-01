# Tasks

`status` below is `tools/i18n.mjs status`, and the unit tests are `tests/run.sh --unit`. Whoever does a task adds to 6.1,
in one line, what it taught.

## 1. A choice, not a hole

- [x] 1.1 `recordRead`, `reopen` and `listForPerson` in `tools/i18n.mjs` (design 2), with the line of `read` on the
  command line, the help at the top of the file, and the doc comments. Tests in `tests/i18n-folder.test.mjs`: the
  scenarios of `interface-language` that this change adds on `read`, on the list for a person and on `reopen`, in one
  language and in all. "Each command says what it did" expects today that `reopen` without a language erases a
  `fallback`: it is changed with them. Verify: the new tests fail before and pass after; `status` prints for the eleven
  languages the table of before, and `git status` shows no record changed.
- [x] 1.2 The words (design 2): in `docs/contributing/translations.md` the row of `fallback` in "The labels", "One
  text", the steps of "A new language" on a line that is missing on purpose, and "For the maintainer", where the two
  cases are a text nobody can write and one better left in English; in `i18n/themes/reference.json` the note of
  `theme.marine`; in `docs/usage.md`, in place of "A few texts may be in English until they are translated": that a few
  are not translated yet, and that in some languages `marine` speaks English on purpose, with no list of them. Verify: a
  search for "fallback", "until" and "not written" in `docs/`, the skills and `CLAUDE.md` finds no sentence that calls
  it a hole; `tests/docs.test.mjs` passes; the note names no language, and `status` is the one of 1.1.

## 2. The headline and the tests

- [x] 2.1 `hasJoinedLetters` in `logic/values.mjs` and the line of `Alert.qml` that uses it (design 3); `CHANGELOG.md`,
  under Fixed. Tests in `tests/i18n.test.mjs`: Hindi, Bengali, Punjabi, Arabic and Hebrew letters, also among Latin
  ones, say yes; Latin, Cyrillic, Thai, Tamil, Japanese, emoji and digits, those of the
  three scripts too, say no. Before
  `Alert.qml` is touched, and after telling the user, two pictures of an English card: one with a Hindi calendar name,
  one with a Latin one; after it, and after `omarchy restart shell`, the same two. Verify: the tests fail before and
  pass after; the line of the Hindi name is broken in the first picture and whole in the second; the two with the Latin
  name are the same, pixel for pixel; `holdSeconds` is 0.
  - Done 2027-01-01. The line over the Hindi name is cut in the first picture and whole in the second. With the Latin name
    the headline is the same, pixel for pixel; lower on the card 111 of 182,000 pixels differ by 1 level of 255, where
    nothing was changed: the shell was restarted between the two, and two pictures without a restart are equal.
- [x] 2.2 The tests that know who is released (design 4): `tests/i18n-folder.test.mjs` and `tests/view.test.mjs`.
  Verify: on a copy of the repository outside it, thrown away after, the unit tests with `da`, with a made-up `ar` of
  empty files and with both added to `RELEASED_LANGUAGES` fail only where `tests/docs.test.mjs` asks for the two lists;
  in the repository they all pass.

## 3. The labels

- [x] 3.1 The Arabic draft, `i18n/card/ar.json` and `i18n/panel/ar.json`: the 132 labels in the order of the skill, how
  Omarchy speaks the language first, no evidence and no turned-down words before the end (design 6). Verify: the unit
  tests pass, with none of the texts missing in `status ar` but the nine lines; a search finds no Latin `?` or `,` in
  the Arabic words; the six forms of each count read well with 0, 1, 2, 3, 11 and 100; the texts about the same thing,
  read in a row, use one name.
- [x] 3.2 The Hindi draft, the same two files. Verify: as 3.1, with `।` at the end of a sentence; what fits on the card
  and not in the count of the tests is listed here (design 6).
  - Done: nothing to list, every text fits the count too.
- [x] 3.3 The Urdu draft, the same two files, without opening the Hindi ones. Verify: as 3.1, with `۔` at the end of a
  sentence; a search finds none of the Arabic letters that Urdu writes with its own (`ي`, `ك`, `ه`).
- [x] 3.4 The turned-down words, of every language for Arabic and Hindi and of Hindi too for Urdu, then `tools/i18n.mjs
  measure` for the three, one after the other. Verify: `status <code>` says how many common labels are among the most
  used words; the ones that missed are noted here, with the ones that differ only in spelling apart (design 6); when
  many are left, the maintainer hears which before 3.6.
  - Done: Arabic 21 of 21, Hindi 19 of 21, Urdu 17 of 21. Missed in Hindi: `field.end` (the others write it as the
    end, ours as the closing of a period), `button.more` (the plural). Missed in Urdu: `hint.choose` (a shorter verb, for
    the line of keys), `seconds.never` ("inactive": the usual words are 9 characters, and the `max` is 8), `choice.custom`
    (Omarchy's own word), `button.more` (the English word, as in the other labels). None differs only in spelling.
  - The turned-down words of the eleven languages changed three things before the check: in Arabic the countdown no longer
    says "since" or "after" with a time such as 12:34, which read as an hour (German, Italian); the tooltip on Join
    no longer uses the verb of a ticked box (Polish); in all three the tooltip on the character no longer speaks of a
    "method" (Filipino).
- [x] 3.5 Look at each language, after telling the user: the panel in `basic`, `more` and `changed`; the card in
  `classic` tense, a link not recognized, one whose host has a letter outside ASCII, and the notice `changed`. The
  buttons of decision 5 are measured here, and their fix made if it is needed. Verify: every picture is read with
  `.claude/skills/ominous-design/screen-checks.md`, SCREEN-09 and SCREEN-10 first; nothing is cut or out of the frame;
  the headline is whole in Hindi and joined in Arabic and Urdu; the three buttons have one height in each language, and
  in English the one of before; what fails is written again before 3.6; `status` of the plugin shows `holdSeconds` 0 and
  `demoSeconds` 0.
  - Done: twenty-one pictures, nothing cut or out of order. In Hindi the button with a Latin name was 34 px high and the
    other two 33, so the fix of design 5 was made: all three are 34. In English they are 33 as before, and the whole card
    differs by 1 level of 255 at most, as any two pictures with a restart between them (2.1). Arabic and Urdu: 38, with
    and without the fix.
- [x] 3.6 The first check: for each language two checkers of different makers, six in all and none on two languages, in
  separate contexts, with the brief as it is; the first of the two reads the blind list before. Verify: each says it has
  read 132 labels; `tools/i18n.mjs checked <code> --contested` records the first answers of both before any correction.
  - Done: Arabic 5 contested of 132, Hindi 5, Urdu 2; each of the six read 132, and each answered the question of
    `never-evoke.md`: no doubt that counts.
- [x] 3.7 The question of step 4 of "The check" on every objection, then what was contested in the three languages side
  by side and beside the records of the nine before, then the corrections, the turned-down words and the notes. Verify:
  every contested label has an outcome here with its reason (for `never-evoke.md`, "political echo" and no more); a
  change of the English was asked to the maintainer first; the unit tests pass; the labels whose length changed are
  looked at again.
  - Withdrawn by who had contested them, so left as they are: in Arabic `seconds.never`; in Hindi `aside.keyboardFree` and
    `seconds.appears`.
  - Corrected, in Arabic: `row.joinHosts` and `tip.joinHosts` (the word for a site is the one for a place: now the two words
    of the card), `seconds.tense` (a verb with no subject: now the noun of the other texts), `ask.save` ("changed here in the
    file": now the file comes first). In Hindi: `choice.characters` (the word alone hangs), `tip.openConfig` ("change the
    setting with the file" reads as replacing it), `result.restored` (a literal "is back"). In Urdu: `aside.keyboardFree`
    (the word also says useless), `seconds.tense` (as in Arabic: "you are restless").
  - Corrected with no objection: `tip.openConfig` in Urdu, the same words as in Hindi, and its blind reading had
    understood just that. The new texts of `tip.joinHosts` and `tip.openConfig` are not the
    checkers' own: one brought back the verb of a ticked box, turned down in 3.4; the other was made the same in Hindi and Urdu.
  - Side by side: `seconds.tense` is a noun or an adjective in all eleven languages before, and the two contested were verbs
    with no subject (Hindi has one too, in the future, and nobody contested it); `tip.openConfig` has turned-down words in Danish, Polish and Ukrainian too, `tip.joinHosts` in Dutch and Polish.
- [x] 3.8 The second check: the same checkers, the whole corrected list, the same question, recorded. Verify: in `status
  <code>` every label is `checked` but the ones that need a person and the ones still contested, each named to the
  maintainer with both reasons; no third round.
  - Done: each of the six read 132 again. Hindi none contested, Urdu none (an objection on `tip.openConfig`, withdrawn), Arabic
    one: `tip.joinHosts`, where a checker wants the relative pronoun after "sites" and the other one contests nothing. The
    noun before it is indefinite, and after one of those standard Arabic leaves the pronoun out. It stays `open`.
  - The eight labels that need a person stay `open` in each language, none contested in the second check.

## 4. What the characters say

- [x] 4.1 The soldier in English in Arabic and Urdu: `tools/i18n.mjs fallback <code> theme.marine` for the two, on the
  maintainer's yes of 2027-01-01 (design 1). Verify: `status ar` and `status ur` list the three lines as `fallback`; the
  maintainer hears the label and the numbers of the two languages before and after.
  - Done 2027-01-01: `open` before and after in both languages, from 141 open to 138 open and 3 `fallback`.
- [x] 4.2 For each language the type of the boss, and for Hindi the one of the soldier in barracks, and what such people
  say (steps 1 and 2 of "Character lines", design 7), with the note of `theme.boss`. Verify: noted here, one sentence
  for each type and about ten expressions with their sources, or where they were looked for; what to stay away from is
  told to the maintainer, in private; `status` shows that the note opened nothing.
  - **The boss, in Arabic**, plain and standard, which every country reads: the "failed manager" of the jokes, who loves
    meetings, changes his mind and puts everything off. Expressions: "ليه متأخر النهاردة؟", "فين التقرير اللي طلبته؟", "فكرة
    ممتازة! ركز عليها كويس… واعمل حاجة تانية تمامًا", "عندك أي استفسار؟" (i7lm.com, jokes on work), "المدير الفاشل"
    (albayan.ae, what employees write to him), the "urgent meeting of no more than ten minutes" and its "last point"
    (alriyadh.com, 2146023), "ليش دايماً متأخر؟" (a page of jokes on work). "الموضوع قيد الدراسة", for what nobody will do,
    was searched and no page explains it: from general use.
  - **The Hindi boss**: the "sir" of an IT or sales office, half of whose words are English. Expressions: "circle back", "take
    this offline", "do the needful", "keep me posted" (talkdrill.com, the phrases of Indian offices), "Dekho, difficult hai, but
    try karte hain" (trykaiwa.com), "कल देर क्यों हुई?" (amarujala.com, jokes), "तो फिर सैलरी भी कंप्यूटर को दे दूँ?", "अगली बार
    समोसा कम और काम ज़्यादा" (lovehindishayari.in, an office story).
  - **The Urdu boss**: the "seth" who owns the firm: nobody goes home while he is there, and the work waits for the meeting.
    Expressions: "باس جو کہتا ہے ٹھیک کہتا ہے", "سیٹھ" (a blog), "کام سارے رک گئے ہیں مگر میٹنگ برابر ہو رہی ہے"
    (a comic poem, zoneurdu.com: the idea only), "چمچہ گیری" (humsub.com.pk, on careers), "لیٹ" for late (jokes, urduweb.org).
    Fewer than ten: four searches, two of them deep, gave pages on humour in books and on the law, not on the office.
  - **The Hindi soldier**: a guard at the gate who answers to an "ustad" and fears the "sahab". Expressions: "उस्ताद", feared by every
    cadet (pressreader.com, a retired drill instructor; a cadet's story of a camp on medium.com: too slow with the laces, two
    rounds of push-ups), "रंगरूट" (rekhtadictionary.com), "तू", "तुम" from a superior, "पल्टन" (deccanherald.com, army
    parlance, read in the search results: the page does not open to a script), and "हाज़िरी", the roll call of every school.
    Fewer than ten: four searches, three of them deep, gave dictionaries and pages on the armies of other countries.
  - To stay away from: told to the maintainer in private; here, "political echo" and no more. The one rule it
    leaves to writers is in the note of `theme.boss`.
- [x] 4.3 Three proposals for each of the twelve lines (the boss in three languages, the soldier in Hindi), and the
  three barks; the filter (steps 3 and 4). Verify: each proposal respects every `must` and the `max`; one of the three
  has no reference; each was said aloud and searched on the web, and one with a doubt that counts was replaced before
  4.4.
  - Done: 36 proposals, the longest of 46 characters, and the three barks. Each searched on the web, several in one search;
    no echo that counts was found, and four ideas were dropped while writing for what they bring to mind.
- [x] 4.4 Two readers for each language, six in all, none on two languages and none a checker of group 3, with their
  brief, where the question on the dog is the new one (design 7). Verify: each answers for every line and every
  question, asked once more where a doubt is not whole; a line with a doubt that counts at its level is out, noted here
  as "dropped, political echo" and no more; "none" from both had one more round.
  - Done: six new readers, each answered on every line and every question. One line dropped, political echo: an angry one of
    the boss, in Arabic. The same line from both: 3 of 12 (in Arabic the relaxed line of the boss; in Hindi the relaxed line of the
    boss and the angry one of the soldier). No phase got "none" from both.
  - The dog: the three barks are usual ones, and "Wow" means nothing improper. In Hindi and Urdu the word alone is also
    "eyebrow", and the bark is mostly written twice.
- [x] 4.5 The outcome (step 6): `i18n/themes/ar.json`, `i18n/themes/hi.json` and `i18n/themes/ur.json`, after the
  maintainer's choices, asked in one list that opens as the skill says. Verify: the unit tests pass; each line has the
  reason of its choice here; `status <code>` shows no text "not written", and in Arabic and Urdu the soldier's three
  lines are still a `fallback`.
  - Done: the maintainer took the advised line in eight of ten places, asked for the other one in two, each to be checked once
    more, took the advised one there too after the check, and kept the three lines both readers had chosen. The reason of each line:

    | Line | Arabic | Hindi | Urdu |
    |---|---|---|---|
    | marine, relaxed | English on purpose | an idiom still alive, from a man who fears his superior | English on purpose |
    | marine, tense | English on purpose | goes on from the line before; the other one sounded like a civilian | English on purpose |
    | marine, angry | English on purpose | both readers | English on purpose |
    | boss, relaxed | both readers | both readers | what such a boss really says; the other one was a joke about him |
    | boss, tense | what everyone says on a call | what everyone says on a call | what everyone says on a call |
    | boss, angry | the shorter verb, easier to shout | only a boss can say it | only a boss can say it |
    | shiba | once, as the readers accept | once, as the readers accept | twice when alone: once is also "eyebrow" |

  - The check once more: two new readers for each of the two languages, in separate contexts, with the lines of that place and
    no word on which one was chosen. Hindi, tense: three readers of four hear a civilian in the word for the shoes, so the
    advised line stays. Urdu, relaxed: no doubt that counts, but three of four find the other line a joke about bosses more
    than something a boss says, and the maintainer took the advised one.
  - Written or changed by a reader: in Arabic the angry line of the boss, not seen by the other; in Hindi the tense one of
    the soldier and in Urdu the relaxed one of the boss, both seen later by the two new ones.
  - `status`: no text not written, and `fallback` on the soldier's three lines in Arabic and Urdu.
- [x] 4.6 Look at the characters, after telling the user: `boss` in the three phases and `shiba` relaxed in the three
  languages, `marine` in the three phases in Hindi and angry in Arabic and Urdu. Verify: each line is whole on its one
  row; on the cards from right to left the English line and "Wow" read in their order and every line starts at the
  right; the user sees them; `holdSeconds` is 0.
  - Done: 17 cards, and the one of the Urdu boss again with its new line; every line whole on its row, the longest 40
    characters of 59. In Arabic and Urdu the soldier's English line
    and "Wow" read in their order, and every line starts at the right. Sent to the user. `holdSeconds` and `demoSeconds`
    are 0.

## 5. The lists

- [x] 5.1 "To unlock" with the twelve languages, by code, in `README.md` and `docs/usage.md`; the sentence of
  `README.md`, "Characters", on leaving one out with "Picked from"; `CHANGELOG.md`, under Added: the three beside the
  nine, and that in Arabic and Urdu the soldier speaks English. Verify: `tests/docs.test.mjs` passes;
  `RELEASED_LANGUAGES` is the one of before; the sentence of the changelog on languages of any script is still true.
- [x] 5.2 The short list for a future reader of each language, kept with the maintainer and out of the repository: first
  whether the soldier should stay in English and, if not, what he would say; then the lines of the characters, the bark
  and "Wow", and the labels that need a person, from `tools/i18n.mjs texts <code> <key>...`. Verify: the user has the
  three lists; nothing of them is in `git status`.
  - Done: three lists, sent to the user and kept out of the repository; in the Arabic one also the label still contested.

## 6. What was learned

- [x] 6.1 Gather it: the lessons of design 8 with what the work changed in them, and the ones of every task of this
  change, in one list here, each with the mistake it avoids and its one place. Verify: every task of groups 1 to 5 was
  asked the question, and "nothing" is written where it is so; the user has read the list and decided what goes in, what
  goes to another change and what is dropped.
  - The list, for the maintainer. "Written" is already in its place, with the task that wrote it.

    | # | Lesson | The mistake it avoids | Its one place |
    |---|---|---|---|
    | 1 | A `fallback` is a choice; a line missing from a file may be one | writing a line the maintainer wants in English | the guide, "The labels" and "Write or correct your language": written (1.2) |
    | 2 | The maintainer may leave a character in English before anybody writes him; at the strict level, ask first | three proposals and two readers for lines that will not be used | the guide, step 4 of "Write a language nobody here speaks"; "For the maintainer": written (1.2) |
    | 3 | When the English of a `fallback` line changes, no label moves | a language that shows the new English, and nobody told | the skill, "An English text" |
    | 4 | A value after a colon, where a count changes the whole sentence | a form of Arabic that loses the number | the note of every text |
    | 5 | No formula that names God for the boss | a ready line that `never-evoke.md` does not allow | the note of `theme.boss`: written (4.2) |
    | 6 | Ask which bark, and whether its spelling is another word | a bark that reads "eyebrow" | the readers' brief: written (4.4) |
    | 7 | Where an article or "and" is glued to the word, a word turned down is written with it too | a turned-down word that comes back unseen | the guide, "Turned-down words" |
    | 8 | Two spellings of one word are no doubt on the word | a good draft stopped by `measure` | the guide, step 2 of "Write a language nobody here speaks" |
    | 9 | Omarchy's punctuation, beside its usual words | a Latin "?" in Arabic | the guide, step 1 of "A new language" |
    | 10 | Ominous picks no font: Urdu looks as in Omarchy's own menus | a font looked for here | `development.md`, "See your language" |
    | 11 | Space between the letters cuts the line of Hindi; that kind of script among the pictures to take | the headline broken again | `screen-checks.md`, a new entry |
    | 12 | A name in another script makes one button taller than the two beside it (3.5) | buttons of two heights | `screen-checks.md`, a new entry |
    | 13 | Two pictures with a restart of the shell between them differ by 1 level of 255 (2.1, 3.5) | looking for a change that is not there | `screen-checks.md`, SCREEN-07 |
    | 14 | Tamil is wider than the tests count; Arabic, Hindi and Urdu are narrower | a text cut that the tests pass | the comment of `width` in `tests/language-checks.mjs` |
    | 15 | It is the card that turns tense: a noun or an adjective stands well alone (3.7, contested in two languages) | a label that says the reader is tense | the note of `ui.panel.seconds.tense` |
    | 16 | "To change from the file" is to write another value in `ominous.json` (3.7, in two languages) | a tooltip that says to replace the setting with the file | the note of `ui.panel.tip.openConfig` |
    | 17 | No number of minutes or seconds in a character's line: a countdown is over it (4.4) | a second time beside the real one | the note of `theme` |
    | 18 | Compare the blind answers with the English: a label understood in another way is contested, even when nobody contests it (3.7) | a misreading that passes as `checked` | the checkers' brief, "After the answers" |
    | 19 | The list for the maintainer gives every doubt of the readers, the ones that do not count too (4.5) | a choice made without knowing one | the skill, step 6 of "Character lines" |
    | 20 | What a line recalls stays out of the plan, the tasks and the commit message too, not only the phrase | the reasons, listed in the archived changes | `never-evoke.md`, "What to write down"; the skill, step 2 of "Character lines" |

  - The maintainer asked for all of them, here. Row 20 came after the archive and before anything was published, from a
    question of the maintainer: this change and the two before it were corrected, and their reasons taken out.
  - Added after, on a question of the maintainer: `disambiguation` had the ten words of the first day, while the two-way
    words found since were in notes and among the turned-down words. Put side by side for all the languages, three were
    missing: "site" (a place, in Arabic), "here" (this panel or the file: Danish, Dutch, Polish, Ukrainian and
    Arabic) and "change from the file" (Hindi and Urdu, row 16). They are in the `disambiguation` of `ui`, `ui.panel` and
    `ui.panel.tip.openConfig`, whose note they replace; the table and the skill now say when a word goes there.
  - Nothing from 1.1, 2.2, 3.1 to 3.4, 3.6, 3.8, 4.1, 4.3, 4.6, 5.1 and 5.2.
- [x] 6.2 Write each in its place: first the table "Where a lesson goes" in `docs/contributing/translations.md`, in
  place of the sentences that say a part of it there and in the skill; then the lessons, each in place of the sentence
  it corrects, where there is one. Verify: each line of 6.1 has its file and its section here; `status` shows that the
  notes opened nothing, or the user said yes to what they open; the unit tests pass.
  - Done: each in the place of its row in 6.1. In `screen-checks.md`: "Pictures to take", SCREEN-07, and the new SCREEN-11
    and SCREEN-12. In the skill, "For both": its points 2 and 3, on where a note and a turned-down word go, are now one
    that points to the table; the guide's sentence on a lesson about the English is the first row of it.
  - `status` prints the table of before: the notes opened nothing.
- [x] 6.3 Read together all the pages on the languages: `docs/contributing/translations.md`, `never-evoke.md`, the
  `ominous-i18n` skill with its briefs, every `reference.json`, the parts on the languages of `development.md`,
  `design.md`, `docs/usage.md`, `docs/glossary.md`, `CLAUDE.md`, `screen-checks.md` and the other skills, and the
  requirements of `interface-language`. Three questions: is a rule said twice; do two places say different things; is a
  sentence no longer true, or of use to nobody. Verify: for each lesson of 6.1 its main words were searched in all of
  them, and the places found are listed here with what was done; each rule has one home and the others point to it; the
  steps of the guide and of the skill are in the same order; the length of the guide and of the skill before and after
  is noted here, with the reason of what grew; the code review of 8.1 reads them with the same three questions.
  - Done, with the main words of each lesson searched in all of them (fallback, colon, formula, bark, whole words, spelling,
    punctuation, font, space between the letters, restart, verb alone, blind, doubt, columns, countdown). Each has one home.
  - Said twice, now once: that a verb alone sounds cut short, in the note of `seconds.appears` and in the new one of
    `seconds.tense` (now the note of `ui.panel.seconds`, which both follow); where a lesson on the English goes, in the guide
    and in the skill (now the table).
  - No longer true: in `docs/usage.md`, "A few texts are not translated yet": no language misses one today, so the sentence says
    what happens to one that is missing; in `screen-checks.md`, trial texts for a script from right to left, which now has
    its languages.
  - Two places that differ: the notes count a Chinese, Japanese or Korean character as 2 columns, the tests as 1. Said beside
    `width` in `tests/language-checks.mjs`; the count itself is for the change that writes one of those languages.
  - The note of `theme.marine` said again what the guide says of every `fallback`: now it points there (8.1). The
    requirements of `interface-language`: none untrue.
  - The steps of the guide and of the skill are in the same order.
  - Length, in words: the guide from 2153 to 2537 (the table, and a `fallback` as a choice), the skill from 1805 to 1853, its
    briefs from 1077 to 1117 (the question on the bark, and the blind answers).

## 7. Everything together

- [x] 7.1 `tests/run.sh --unit`, `tools/lint.sh` and the blocks `status`, `language`, `settings`, `preview` and `demo`
  of `tests/live.sh`, after telling the user. Verify: all pass; `openspec validate arabic-hindi-urdu --strict` passes;
  `status` shows fourteen languages, `it` and `pt-BR` `read`, the other twelve `open` and not released, with three
  `fallback` in `ar` and `ur` and no text "not written"; the rows of the eleven languages of before are the same.
  - Done, on the code of after the review: unit 1774 of 1774, art and lint clean, live 71 of 71 in the five blocks with a
    restart of the shell, the change valid. Fourteen languages, no text "not written", three `fallback` in `ar` and `ur`;
    the rows of the eleven languages of before, and the list of each, are the same. `holdSeconds` and `demoSeconds` are 0.

## 8. Review

- [x] 8.1 Two reviewers in separate contexts, started together, on the change's own diff: a code review and a security
  review, against `proposal.md`, the specs and `design.md`, against `docs/contributing/security.md`, and against
  `docs/contributing/design.md` graded as that page says ("Grading a copy", "Complexity"). They read the texts of the
  three languages for their form and with the question of `docs/contributing/never-evoke.md`, not for their style, which
  the checkers have read; the code review reads the pages of 6.3 with its three questions. Who does this task applies
  the level. Verify: the outcome of every finding is noted here, those on Design included; the same reviewers read the
  fixes again until nothing above a nit is left; a finding that needs a decision goes to the user.
  - Done. Security review: no finding. Code review: one should-fix and five nits, closed in two rounds, nothing new in the
    second. No doubt that counts on the texts, from either.
  - Should-fix: the Arabic words turned down had no form with "and" glued to them, as the guide now asks. Added.
  - Nits taken: the note of `theme.marine` points to the guide; `-fuzz 0.5%` in SCREEN-07, where 1% hid more than the
    level measured; the comment of `latinLetter`. Left, and agreed: three dots in the Hindi line, as in the lines of seven
    other languages; the two counts of a Chinese, Japanese or Korean character, for the change that writes one.
  - Design: no finding beside the note said twice.
