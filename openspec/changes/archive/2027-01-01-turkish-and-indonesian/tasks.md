# Tasks

`status` below is `tools/i18n.mjs status`, and the unit tests are `tests/run.sh --unit`.

## 1. The letter case

- [x] 1.1 `calendarKey` in `logic/values.mjs` (design 1), with its doc comment and the two that call its values
  lowercase (`calendars` of `Config` in `logic/config.mjs`, `parseCalendars` in `logic/agenda.mjs`); the row of `calendars`
  in `docs/configuration.md` says that the case of the letters does not count, and that the Turkish `İ`, `i`, `I` and `ı`
  are one letter; `CHANGELOG.md`, under Fixed, the same. Tests, in
  `tests/config.test.mjs` and `tests/agenda.test.mjs`: the four scenarios of `configuration`, the choice saved by an older
  version included, and a menu whose two calendars differ only for that letter. Verify: the new tests fail before the
  function changes and pass after; the same names give the same keys in Qt's own engine, off screen, without touching the
  running shell.
- [x] 1.2 `hasWords` and `plain` (design 2), with the callers of `plain` in `tools/i18n.mjs`. Tests in
  `tests/i18n-folder.test.mjs`: "iptal" found in "İptal" and "İPTAL", "ı" and "i" still two letters, "Kapalı" and "KAPALI"
  one translation with the sum of their projects, and the label of ours among them. Verify: they fail before and pass
  after; `status` prints the table of before for the nine languages, and `git status` shows no record changed.
- [x] 1.3 The note of `ui.card.mode.playful` (design 4), in `i18n/card/reference.json`. Verify: the unit tests pass;
  `status` is the one of 1.2, so the note opened nothing; the checkers' list, `tools/i18n.mjs texts de`, prints it under that key.

## 2. The drafts

Each is the 132 labels of the card and the panel, in the order of the skill (the characters are group 4): how Omarchy
speaks that language first, the common labels first, no evidence and no turned-down words before the end.

- [x] 2.1 Turkish, `i18n/card/tr.json` and `i18n/panel/tr.json` (design 4). Verify: the unit tests pass, with none of the
  texts missing in `status tr` but the nine lines; no ending and no apostrophe follows a value or a name (a search finds
  none); the capitals of the headline have `İ` and `I` where the small letters have `i` and `ı`; the texts about the same
  thing, read in a row, use one name.
- [x] 2.2 Indonesian, `i18n/card/id.json` and `i18n/panel/id.json` (design 4). Verify: the unit tests pass, with none of the
  texts missing in `status id` but the nine lines; each text with a count has `other` alone; the mode and the relaxed phase
  have two words, and the default has one everywhere; the notices say that the action is finished.
- [x] 2.3 The turned-down words (design 3), then `tools/i18n.mjs measure` for the two, one after the other. Verify:
  `status <code>` says how many common labels are among the most used words; when many are not, the maintainer hears which
  before 3.1.
  - Done: Turkish 21 of 21 common labels among the three most used translations, Indonesian 20 of 21. The one that
    missed is `ui.panel.seconds.never`: the three most used are longer than the 8 columns there, so it says "off".
  - To know when reading the numbers: the evidence of four labels (cancel, dismiss, reset, default) and the turned-down
    words of Filipino were seen while the change was explored, before the drafts.
- [x] 2.4 Look at each language, after telling the user: the panel in `basic`, `more` and `changed`; the card in `classic`
  tense, `marine` angry, a link not recognized, one whose host has a letter outside ASCII, and the notice `changed`.
  Verify: every picture is read with `.claude/skills/ominous-design/screen-checks.md`; nothing is cut or out of the frame,
  `ğ`, `ş`, `ı` and `İ` are of the font of the letters around them, and in `changed`, whose veil is 0.8, Turkish shows "%80"; what fails is
  written again before group 3; `status` of the plugin shows `holdSeconds` 0 and `demoSeconds` 0.
  - Done: nothing cut, nothing out of the frame, one font. The veil of `changed` is behind "More settings", closed in that
    scene: "Karartma · %80" was read from the tool's own texts instead. Nothing to write again.

## 3. The check

- [x] 3.1 The first check: for each language two checkers of different makers, four in all and none on both languages, in
  separate contexts, with the brief as it is; the first of the two reads the blind list before. Verify: each says it has
  read 132 labels; `tools/i18n.mjs checked <code> --contested` records the first answers of both before any correction.
  - Done: Turkish 7 contested of 132, Indonesian 5; every checker read 132. Two of the four had left the question of
    `never-evoke.md` unanswered, and answered it when asked once more.
- [x] 3.2 The question of step 4 of "The check" on every objection, then the contested labels beside those of the seven
  languages checked before (design 3), then the corrections, the turned-down words and the notes. Verify: every contested
  label has an outcome here with its reason (for `never-evoke.md`, "political echo" and no more); the ones that failed in
  another language too are named; a change of the English was asked to the maintainer first; the unit tests pass; the
  labels whose length changed are looked at again.
  - Withdrawn by who had contested them, so left as they are: in Turkish `countdown.started`, `header.noOmacalFix`,
    `row.onlyWithLink`, `seconds.appears`, `tip.joinHosts`, `result.restored`; in Indonesian `row.playful`,
    `header.noOmacalFix`, `seconds.before`.
  - Corrected: `ui.panel.note.resetGives` in Turkish, which did not say that the value comes back;
    `ui.panel.choice.added` in Indonesian, a clause cut in two; `ui.panel.result.demo` in Indonesian, dropped, political
    echo.
  - Beside the seven languages before: `countdown.started` was contested in French, and turned down for a near reason in
    German and Italian; `tip.joinHosts` has turned-down words in Dutch and Polish. `header.noOmacalFix` was contested in both
    languages of this change for the same reason, that it does not say what to install, and withdrawn in both: the line
    over it names OmaCal. No change of the English. The Turkish line of `note.resetGives` was photographed again: whole.
- [x] 3.3 The second check: the same checkers, the whole corrected list, the same question, recorded. Verify: in `status
  <code>` every label is `checked` but the ones that need a person and the ones still contested, each named to the
  maintainer with both reasons; no third round; noted here how the eight labels for a person went.
  - Done: no label contested, in neither language; each checker read 132 again. Of the eight labels for a person, which stay
    `open`, only the Turkish `ui.panel.seconds.appears` was contested in the first check, and then withdrawn.

## 4. What the characters say

- [x] 4.1 For each language, the type of the boss and of the soldier in barracks, and what such people say (steps 1 and 2
  of "Character lines", design 5). Verify: noted here, one sentence for each type and about ten expressions with their
  sources; for the Indonesian soldier, what a superior shouts at who is late has a source, or this says where it was
  looked for; what to stay away from is told to the maintainer, in private.
  - **The Turkish boss**: the manager of a glass tower, who puts English into every sentence and stretches every verb to sound
    important. Expressions: "konuşuyor olacağız" for "konuşacağız", "toplantı set etmek", "aksiyon alalım", "finalize
    edelim", "feedback döneceğiz", "push edelim", "deadline yaklaşıyor" (people who complain about it: indigodergisi.com,
    eksiseyler.com, berlitz-istanbul.com, all on "plaza dili").
  - **The Turkish soldier**: a conscript on guard at night, who waits for the officer on duty to walk in. Expressions: "koğuş
    kalk", "içtima" (uludagsozluk.com, "askerlikte ilk sabah"), "nöbetçi amiri", "teftiş" (normalsozluk.com, "askerlikte nöbet
    tutmak"), "vukuat yoktur komutanım", "Dikkat!" when an officer walks in (askertakvimi.com, the page on the report),
    "dikkat: komutan geliyor" (eksisozluk.com, a list of barracks words, read in the search results: the site does not open
    to a script).
  - **The Indonesian boss**: the one of a Jakarta office, in love with meetings, who mixes in English. Expressions: "noted",
    "follow up", "on progress", "make sure" (mojok.co, on the "bahasa korporat Jakarta"), "kamu atur ajalah", "kamu di mana?
    ke ruangan saya sekarang!", the boss "maniak meeting" (payrollbozz.com, seven kinds of boss), "jam karet"
    (batamnewsasia.com).
  - **The Indonesian soldier**: a guard at the gate. There is no service for everybody, so his words are the ones of roll calls at
    school, in offices and in training: "apel" (a page on the training of a civil servant), "piket"
    (kbbi.web.id), "aman terkendali" (the report of guards, scribd.com). What a superior shouts at who is late was found
    with a plain search: "Tidak ada yang lamban, cepat, cepat", a trainer to journalists asleep in the barracks
    (cnnindonesia.com, 2015), and late at the roll call because still asleep (tirto.id).
  - To stay away from: told to the maintainer in private; here, "political echo" and no more.
- [x] 4.2 Three proposals for each of the six lines of a language, and the bark; the filter (steps 3 and 4). Verify: each
  proposal respects every `must` and the `max`; one of the three has no reference; each was said aloud and searched on the
  web, and one with a doubt that counts was replaced before 4.3.
  - Done: 36 proposals, the longest of 47 characters, and "Hav" and "Guk". The searches found no echo that counts; the lines
    with a doubt went to the readers as the skill says.
- [x] 4.3 Two readers for each language, four in all, none on both languages and none a checker of group 3, with their
  brief (step 5). Verify: each answers for every line and every question, the dog's included, asked once more where a
  doubt is not whole; a line with a doubt that counts at its level is out, noted here as "dropped,
  political echo" and no more; "none" from both had one more round.
  - Done: four new readers, two messages for each character; all answered on every line and every question, and no
    phase got "none" from both. Two lines dropped, political echo, both Indonesian: one of the
    boss, one of the soldier. The same line from both: 5 of 12 (the angry lines of both characters in both languages, and
    the relaxed line of the Indonesian soldier). "Hav" and "Guk" are the usual barks, and "Wow" means nothing improper.
    The lines written by a reader were searched on the web.
- [x] 4.4 The outcome (step 6): `i18n/themes/tr.json` and `i18n/themes/id.json`, after the maintainer's choices, asked in
  one list that opens as the skill says. Verify: the unit tests pass; each line has the reason of its choice here; `status
  <code>` shows no text "not written".
  - Done: the maintainer chose the seven lines on which the readers differed, as advised. The reason of each line:

    | Line | Turkish | Indonesian |
    |---|---|---|
    | marine, relaxed | the guard's report, cut short | both readers |
    | marine, tense | the inspection he fears, in a low voice | the word for a uniform, not for clothes |
    | marine, angry | both readers | both readers |
    | boss, relaxed | the verb stretched to sound important, the joke of every office | the usual way to put it off |
    | boss, tense | nobody answers him | patience held by force, with the "ya" of the line before |
    | boss, angry | both readers | both readers |

    Written or changed by a reader, and not seen by the other: in Turkish the first line of the soldier and the second of
    the boss, in Indonesian the second of the soldier.
- [x] 4.5 Look at the characters in both languages, after telling the user: `marine` and `boss` in the three phases, `shiba`
  relaxed. Verify: each line is whole on its one row, with no "…" at the end, and the user sees them; `status` of the
  plugin shows `holdSeconds` 0.
  - Done: 14 cards, every line whole on its row, the longest 47 characters of 59. Sent to the user. `holdSeconds` and
    `demoSeconds` are 0.

## 5. The lists, and what was learned

- [x] 5.1 "To unlock" with the nine languages, by code, in `README.md` and `docs/usage.md`; `CHANGELOG.md`, under Added: the
  two beside the seven. Verify: `tests/docs.test.mjs` passes; `RELEASED_LANGUAGES` is the one of before.
- [x] 5.2 What the two languages taught: the English texts, notes and steps that went wrong, and what the next writer should
  find in their place (design 5 has one to look at, the note of the soldier). Verify: the user has read the list and decided
  what goes in the notes, the guide or the skill, here or in another change; what goes here is written, and `status` shows
  that it opened nothing, or the user said yes to what it opens.
  - Done: the maintainer asked for all of it here. Each in its one place:
    - `i18n/reference.json`: an ending or a particle that changes with the word before it stays off the values and the
      names. Turkish was written so, and no checker contested one.
    - `ui.panel.note.resetGives`: it says that a value comes back. `ui.panel.result.demo`: two other ways to say it.
      `ui.panel.header.noOmacalFix`, contested in both languages for the same reason: what "it" is, and a shorter form.
    - `theme.marine`: where few people serve, the barracks words come from guards and roll calls.
    - The brief of the checkers: a line to write when nothing comes to mind, since two of four left the question out. The
      brief of the readers: the notes of the lines go with their rules, since one reader in each language took a `must`
      too widely and turned down lines that did what the scene asks.
    - The skill: the agents start in an empty folder (the two checkers that started in the repository ran commands that
      had nothing to do with the brief, all of them reads; the readers, started apart, ran none), and the
      list for the maintainer gives the length of each line.
    - `status` counts the same texts in every language: nothing opened.
- [x] 5.3 The pages on the languages, read together: `docs/contributing/translations.md`, `never-evoke.md`, the
  `ominous-i18n` skill with its briefs, the notes of every `reference.json`, and what `CLAUDE.md`, `development.md`, `design.md` and the other
  skills say of them. Verify: each rule has one home and the others point to it; the steps of the guide and of the skill
  are in the same order; what was found is listed here; the code review of 7.1 reads them with the same question.
  - Done. Said twice, now once: the words of the soldier and the rule on a language of several countries (in the skill and in
    the notes: the notes keep them); how Omarchy speaks a language and the words turned down (in the skill and in the guide:
    the guide keeps them); what to do without capitals (in the notes of the dog and of the boss: the note of `theme`
    keeps it); the plural for everybody (in the notes of `theme` and of the boss: the first keeps it).
  - Out of order: the guide looked at the labels after the check, the skill before it. Before it, in both.
  - Looked at and left: `never-evoke.md` names songs in its list and not among the doubts that always count. A song shares
    everyday words with everybody, and the levels already decide on it.

## 6. Everything together

- [x] 6.1 `tests/run.sh --unit`, `tools/lint.sh` and the blocks `status`, `language`, `settings`, `preview` and `demo` of
  `tests/live.sh`, after telling the user. Verify: all pass; `openspec validate turkish-and-indonesian --strict` passes;
  `status` shows eleven languages, `it` and `pt-BR` `read`, the other nine `open` and not released, with no text missing.
  - Done: unit 1758 of 1758, lint clean, live 71 of 71 in the five blocks after a restart of the shell, the change valid.
    Eleven languages, no text missing. `holdSeconds` and `demoSeconds` are 0.

## 7. Review

- [x] 7.1 Two reviewers in separate contexts, started together, on the change's own diff: a code review and a security
  review, against `proposal.md`, the specs and `design.md`, against `docs/contributing/security.md`, and against
  `docs/contributing/design.md` graded as that page says ("Grading a copy", "Complexity"). They read the texts of the two
  languages for their form and with the question of `docs/contributing/never-evoke.md`, not for their style, which the
  checkers have read; the new notes too. Who does this task applies the level. Verify: the outcome of every finding is
  noted here, those on Design included; the same reviewers read the fixes again until nothing above a nit is left; a
  finding that needs a decision goes to the user.
  - First round. Security: nothing but one nit. Code: one should-fix and six nits. Both answered the question of
    `never-evoke.md` on the texts and the notes: no doubt counts.
    - Fixed: the rule on a language of several countries, still in the skill (should-fix, a copy); "Impact" of the proposal;
      the first sentence on `calendarKey`; a test that the panel ticks "Işık" for "ışık", which fails without the fold; the
      turned-down words of the nearest language, in the guide; the brief of the readers, which asks to say when nothing comes to
      mind; the row of OmaCal's calendars in `security.md`, which still said "lowercase".
    - Not taken: "s" and "detik" for the seconds, in Indonesian. The note of `ui` asks for the whole word first and allows the
      symbol where space is short: with "detik sebelumnya" the line of the number takes 29 columns, and it has 25.
  - Second round, the same reviewers: everything resolved, the reason for "s" holds. Two nits more, fixed: the readers' brief
    now asks for the same words as the checkers' when nothing comes to mind, and the count above is the one of the line.
