# Tasks

`status` below is `tools/i18n.mjs status`, and the unit tests are `tests/run.sh --unit`.

## 1. The veil's default

- [x] 1.1 `ui.panel.choice.theme` and `ui.panel.tip.dim` as in design 1: the English in `i18n/panel/reference.json`,
  with the right note for the choice (the value of Omarchy's theme, not of the character's) and one that ties the two
  texts; `en.json` from the tool; the Italian and the Brazilian; then `tools/i18n.mjs read` on the two keys in `it` and
  `pt-BR`. Verify: `tests/panel.test.mjs` asks for "Default" and for the whole English tooltip, tried first against the
  old texts and failing; `status --check` passes, and `it` and `pt-BR` are `read`, 141 of 141, as before.
- [x] 1.2 The docs: `docs/panel.md`; the Veil, the row of the command and "Retired terms" in `docs/glossary.md`; the
  row, the sentence on the panel's "Theme" choice and the examples of `docs/configuration.md`; the comments on the veil
  in `Alert.qml`, `components/SettingsPanel.qml`, `logic/overrides.mjs` and `view/panel.mjs`; the description of `dim`
  in `logic/config.mjs`, and the two files `tools/make-config-docs.mjs` writes from it; `CHANGELOG.md`, under Changed.
  Verify: the unit tests pass, and a search for "theme's own", "theme's veil" and the choice "Theme" in the docs and the
  shipped code finds nothing on the veil that does not name Omarchy.
- [x] 1.3 `tools/i18n.mjs measure` for `it` and `pt-BR`, one after the other: the evidence of "theme" says nothing of
  "default". Verify: both files have "default" and not "theme", and `status it` and `status pt-BR` still find 20 common
  labels of 20, or the ones that miss are told to the maintainer.
- [x] 1.4 The count of a menu in English when the panel is, and the pictures without Omarchy in English (design 9):
  `components/Texts.qml`, `components/TickMenu.qml` and its three uses in `components/SettingsPanel.qml`;
  `OMINOUS_SHOOT_LANG=en` in `tools/make-doc-images.sh` and `tools/make-preview.sh`, their comments, and `need_english`
  out of `tools/capture.sh`; in `docs/contributing/development.md` the three rows of the scripts and what still follows
  Omarchy's language; `CHANGELOG.md`, under Fixed. Verify: in the block `language` of `tests/live.sh`, eleven ticks give
  "11 selected" with Omarchy in Danish, tried first against the code of before and failing, the same with English asked
  for and Omarchy in Italian, and "11 selezionati" with Omarchy in Italian; `tests/scripts.test.mjs` says that both
  scripts set the language, and that under another theme they still hold no alert and write nothing; `need_english` is
  nowhere in the repository but in the archived changes.
- [x] 1.5 Look at the panel, scene `more`, in Italian and in Brazilian Portuguese (`OMINOUS_SHOOT_LANG`), then
  `docs/images/panel-more.png` as in design 9, under `ethereal`, after asking the user, who sees it. Verify: "Default"
  and "11 selected" in the picture, and nothing else changed in it, with Omarchy's language never changed; `git status`
  shows no other picture of `docs/images/` changed; afterwards Omarchy's theme is the one of before, and `status` of the
  plugin shows `holdSeconds` 0 and `demoSeconds` 0.
  Outcome: only the choice changed, and the scroll bar is 7 px shorter: the picture was older than 755c781, which made
  the first line of the panel, out of this picture, wrap on two rows. The other three differ in the clock alone.

## 2. Ready for the three languages

- [x] 2.1 `dayLocale` in `components/Texts.qml` (design 3). Verify, in the block `language` of `tests/live.sh`, with a
  made-up Spanish, always written over the files of its own copy of `i18n/`, so that the real texts of group 3 do not
  count: `lang=es` gives "mar", and fails on the line of before; Omarchy in `es-MX` gives its texts and "mar" with
  `allowAiTranslations`, and English with "Tue" without it. In `tests/i18n-folder.test.mjs`, the same two answers of
  `textsOf("es-MX")`. The "Translations" row of `docs/contributing/security.md`, shown to the user before the edit
  (design 3).
- [x] 2.2 The words for who writes: the code to take when Omarchy has only a country's, in "A new language" of
  `docs/contributing/translations.md`; the notes of `i18n/reference.json` (Spanish among the languages with one file,
  the no-break space) and of `i18n/themes/reference.json` (`pt-BR` alone); in the `ominous-i18n` skill, the guide's
  order in "A new language" and the one of several languages in "The check" (design 4); the sentence of design 8 in both
  parts of `review-brief.md`. Verify: the unit tests pass, and no `must` changed in this task (`git diff` of the two
  `reference.json`).
- [x] 2.3 What Ominous never evokes (design 11): the new page `docs/contributing/never-evoke.md`, with its line in the
  list of `README.md` and in `docs/themes.md`, and one sentence of it among the rules with one home in
  `tests/docs.test.mjs`; the `must` of the empty key in `i18n/reference.json`; the tighter `must` and the new note of
  `theme.marine` in `i18n/themes/reference.json`; the `ominous-i18n` and `ominous-theme` skills; the question in the
  checkers' brief; the line of `CLAUDE.md`, shown to the user before the edit; and the guide's "A pull request with a
  language", "You want to ask a person", "Turned-down words" and rule 4 of "Rules about the rules". Verify: the unit
  tests pass; the list of what is not evoked is the same in the spec, in the page and in the `must`; the question and
  the two levels are in the page alone, and the two briefs take the list and the question from there; no real slogan
  is in the diff; the list that `tools/i18n.mjs texts es` prints in 4.1 has the new `must` at its top.
- [x] 2.4 How a character's lines are written (design 7 and 8): the skill's "Character lines", the readers' brief in
  `review-brief.md`, and in the guide the three roles and "Write a language nobody here speaks". Verify: the unit tests
  pass; an agent that gets only the guide, the skill and the files they name, as the Writer of a language of its choice,
  says what it does with the lines, in which order and when it stops, and it is what design 7 says; what it misreads is
  written again.
- [x] 2.5 What exists is read with the rule (design 11): every text in Italian and in Brazilian Portuguese, with its
  English beside it (`tools/i18n.mjs texts <code> ui theme`), by two readers who get the list and the question of the
  page, without the levels; the drawings of the three characters by who does the task. Verify: a doubt not explained was
  asked once more; every doubt that counts at its level is told to the user in the conversation, with its explanation,
  and the user decides whether the text stays; here are noted only the keys, with how many doubts did not count; one
  written again is open, and is closed before 7.1 with `read`, by who can read it, or with `fallback`, on the user's
  yes.
  Outcome: 37 doubts from the two readers. The 16 on the labels, the boss and the shiba do not count at their
  level. The other 21 are on `theme.marine`; five of them named nothing when asked once more. At the strict level as it
  is written, eight of its nine lines have one that counts (not `theme.marine.relaxed` in Italian), many of them called
  far by the reader. The user made the strict level count only what many people would think of by themselves (a real
  slogan always counts), and keeps every line of today.

- [x] 2.6 The trial on a list whose answers are known (design 12), after 2.4: the copy of `i18n/` outside the repository
  with the seven words back, its list and its blind list, read by two checkers in an empty folder, as in 4.1, then the
  second message, then the question. Verify: the list has 132 labels and the seven words, and `trial.md` has their
  table, before the checkers start; each says it has read 132 labels; the two numbers of each of the three measures are
  in `trial.md` and are told to the user, who decides whether the second list goes in the brief, with the step of the
  skill that records it, before 4.1, and whether the trial is run again; `git status` shows no change in `i18n/`.
  Outcome: the second list stays out of the brief: it found one word more, for 37 false alarms more, the question then
  lost that word again, and one of the two makers refuses the message. The trial is not run again.

## 3. The drafts

Each is the 132 labels of the card and the panel, written in the order of the skill (the characters are group 5): how
Omarchy speaks that language first, the common labels first, no evidence before the end.

- [x] 3.1 Spanish, `i18n/card/es.json` and `i18n/panel/es.json` (design 2 and 6). Verify: the unit tests pass; none of
  the words design 2 stays away from is in the two files; one thing has one name (the texts about the same thing read in
  a row).
- [x] 3.2 French, the same two files (design 6). Verify: as 3.1, and no plain space before `: ; ? ! % »` or after «.
- [x] 3.3 German, the same two files (design 5 and 6). Verify: as 3.1; a label with no good form that fits is shown to
  the user with the forms tried, and none is missing without their yes.
- [x] 3.4 The turned-down words of `it` and `pt-BR`, read for each of the three; then `tools/i18n.mjs measure` for `es`,
  `fr` and `de`, one after the other. Verify: `status <code>` says how many common labels are among the most used words;
  when many are not, the maintainer hears which before 3.5.
- [x] 3.5 Look at each language, after telling the user: the panel in `basic`, `more` and `changed`; the card in
  `classic` tense, `marine` angry, a link not recognized, and the notice `changed`. Verify: every picture is read with
  `.claude/skills/ominous-design/screen-checks.md`; nothing is cut or out of the frame, the three buttons and the line
  of keys in German and French included; what fails is written again before group 4.

## 4. The check

- [x] 4.1 The first check: for each language, two checkers of different makers, in separate contexts, with the brief as
  it is; the first of the two reads the blind list before. Verify: each says it has read as many labels as the list has;
  `tools/i18n.mjs checked <code>` records the contested ones of the three languages before any correction, and after
  the question of design 12 if the user has put the second list in the brief.
  Outcome. Each of the six read 132 labels. Contested, by at least one of the two: 6 in Spanish, 15 in French, 6 in
  German, recorded before any correction. The second list was not in the brief. No doubt for design 11 counted.
- [x] 4.2 The contested labels of the three side by side (design 4), then the corrections, the turned-down words and the
  notes. Verify: every contested label has an outcome with its reason (for design 11, "political echo" and no more); a
  change of the English was asked to the maintainer first; the unit tests pass; the labels whose length changed are
  looked at again.
  Outcome. The three languages side by side showed four texts that had gone wrong in more than one: the countdown after
  the start, the quiet notice, "from the file" after a colon, and the whole animation. Their notes say so now; the
  English did not change. The words left behind are in `i18n/rejected/`. Kept as it was: the French "Rétablir", because
  the longer word does not fit its row. Unit tests pass, and the labels whose length changed were looked at.
- [x] 4.3 The second check: the same checkers, the whole corrected list, recorded. Verify: in `status <code>` every
  label is `checked` but the ones that need a person and the ones still contested, each named to the maintainer with
  both reasons; no third round.
  Outcome. Each of the six read 132 labels again. Contested: 5 in Spanish, 3 in French, 2 in German. The question of
  design 12 was asked after the corrections, late: five of the ten were withdrawn. Of the seven texts already corrected
  three, all Spanish, went back to what both had read; four stay corrected and are `open`, as nobody has read them
  since: `ui.panel.row.fullTenseIntro` and `ui.panel.result.resetUncleared` in Spanish, `ui.card.countdown.started` in
  French, `ui.card.test.place` in German. No third round. One is still contested, and named to the maintainer:
  `ui.card.notice.quiet` in French, where one reader hears a muted microphone and the other accepts it; the maintainer
  kept the same words in Italian.

## 5. What the characters say

- [x] 5.1 For each language, the type of the boss and of the soldier, and what such people say (design 7, steps 1 and
  2). Verify: noted here, one sentence for each type and about ten expressions with their sources; what to stay away
  from is noted by its kind, never by its words.
  Outcome. Found by searches and by reading the pages; the expressions give the tone, and none is a line of ours as it
  is unless everybody says it.
  - Spanish. Boss: agrees with everything, decides nothing, and wants it for yesterday. "Lo quiero para ayer", "Lo voy
    a tener en cuenta" (it means no), "Llegas tarde" said at 8:01, "¿En qué reunión has estado?"
    (anecdotasdesecretarias.com); "Recuperando el tema de…" (welcometothejungle.com/es); "estar hasta arriba"
    (chatlanga.app). Soldier: the corporal of the military service every father talks about. "Escaquearse", "¡Los
    últimos en formar, a pelar patatas!" (amigosdelamili.com); "holgazán", "gandul" (dle.rae.es).
  - French. Boss: the petty chief who holds a review about everything and jokes about other people's hours. "On se fait
    un point ?", "C'est noté", "J'ai un call" (10h26.com); "T'as pris ton après-midi ?" (10h26.com,
    welcometothejungle.com/fr); "C'est dans le pipe" (ladn.eu); "On revient vers toi" (sudradio.fr). Soldier: the gruff
    warrant officer who sees a slacker everywhere. "Tire-au-flanc" (lesexpressions.fr), "Rien à signaler"
    (dictionnaire-academie.fr), "Et que ça saute !" (expressio.fr), "Au rapport !" (boutique-militaire.fr).
  - German. Boss: takes every request "with him", and nothing happens. "Das nehme ich mal mit.", "Hört ihr mich?",
    "Können alle meinen Bildschirm sehen?", "Ich melde mich zeitnah." (drweb.de); "Wer schreibt Protokoll?"
    (yougov.com). Soldier: the dry instructor who only talks about speed. "Hackengas!", "Lassen Sie die Haxen
    rotieren!" (agabund.de); "die Beine in die Hand nehmen" (plainspell.com); "Schlafmütze" (de.wiktionary.org); the
    report of a guard with nothing to report, which police and army use today.
  - To stay away from: in all three, mottos and songs of real units and the films about the great wars; in Spanish,
    shouts and reports tied to the civil war; in French, calls to rise that open a political song; in German, words for
    a slacker or for hurry tied to the two world wars.
- [x] 5.2 Three proposals for each of the six lines of a language, and the bark; the filter (steps 3 and 4). Verify:
  each proposal respects every `must` and the `max`; one of the three has no reference, and none has more than one; each
  was said aloud and searched on the web, and one with a doubt that counts was replaced before 5.3, and people say it
  without thinking of one work.
  Outcome. Six lines with three ideas for each language, all within 59 characters, and the bark. A search of each line
  showed no work or slogan it is known for. One German line was first left out by the writer, then put back: the
  writer had judged from memory, and the police use it today
  (reports of November and December 2026, presseportal.de). Both readers chose it.
- [x] 5.3 Two readers for each language, with their brief (step 5). Verify: each answers for every line and every
  question, asked once more where a doubt is not whole; a line with a doubt that counts at its level (design 11) is out,
  noted here as "dropped, political echo" and no more; "none" from both had one more round.
  Outcome. Two new readers for each language, two messages for each character. All answered on every line. No doubt
  counted, at either level: nothing dropped. The same line from both: 7 of 18 (Spanish 3, French 2, German 2). Nobody
  answered "none". Eight of the other choices are lines written by a reader. The three barks stay; in German one
  reader finds another bark more usual, and says that this one is understood at once.
- [x] 5.4 The outcome (steps 6 and 7): `i18n/themes/es.json`, `fr.json` and `de.json`, after the user's choices, asked
  in one list. Verify: the unit tests pass; each line has the reason of its choice here; `status <code>` shows no text
  "not written".
  Outcome. The maintainer read one list, with every line word by word, the readers' reasons and the writer's advice, and
  took the advice for all eleven; the seven chosen by both readers stay. The reason of each choice:
  - Spanish. Boss: relaxed, both readers; tense, everybody has said it on a call, and it leads to the anger; angry, a
    reader's line, said aloud more than the one about a delivery. Soldier: relaxed, both; tense, the danger is near and
    not seen yet, like his eyes; angry, both: the punishment everybody knows from the military service.
  - French. Boss: relaxed, both; tense, a reader's line, what is said while waiting for the last one; angry, it puts the
    weight on the reader, and the proverb sounded like a comic. Soldier: relaxed, said every day; tense, both; angry,
    the slacker, as in Italian.
  - German. Boss: relaxed, the cliché people laugh at; tense and angry, a reader's lines: he is losing his patience, and
    the office is in the scene. Soldier: relaxed and tense, both; angry, a reader's line, the empty post, which is what
    the English one says.
  - Side by side (step 7): no scene went wrong in two languages, so no note changes.
- [x] 5.5 Look at the characters in the three languages, after telling the user: `marine` and `boss` in the three
  phases, `shiba` relaxed. Verify: each line is whole on its one row, with no "…" at the end, and the user sees them.
  Outcome. 21 cards, sent to the maintainer: every line is whole, on one row.

## 6. The lists

- [x] 6.1 "To unlock" with `de`, `es` and `fr`, and how to do it, in `README.md` ("Names, and how to unlock one") and
  `docs/usage.md` (the sentence above the tables, the table and the text after it), with the words of design 10; the
  sentence of `docs/configuration.md` that says that no language waits goes away; `CHANGELOG.md`, under Added: the three
  languages, written by an AI, read by no person, and the line of `allowAiTranslations` that says that none is waiting.
  Verify: `tests/docs.test.mjs` passes; `docs/usage.md` no longer says that any other language is in English and stops
  there; `RELEASED_LANGUAGES` is the one of before; what design 10 says of the key is tried in the block `language`, in
  its own process with its own language file, with the real Spanish files: Omarchy in `es-MX` gives them with
  `allowAiTranslations`, and English without it; that the bar panel follows at once is read in the code, where `allowAi`
  is bound to the settings (`BarWidget.qml`). Neither the user's `ominous.json` nor Omarchy's language is touched.
  Outcome. The real Spanish files were tried with a copy of the script, on 2026-12-31: 26 of 26. The block keeps two
  made-up Spanish texts, so a text written again does not break it.

## 7. Everything together

- [x] 7.1 `tests/run.sh --unit`, `tools/lint.sh` and the blocks `language`, `preview` and `demo` of `tests/live.sh`,
  after telling the user. Verify: all pass; `openspec validate veil-label-and-first-languages --strict` passes; `status`
  shows five languages, `it` and `pt-BR` `read`, and `es`, `fr` and `de` `open`, with no text missing, and not released.
  Outcome. Unit tests 1728 of 1728, lint clean, the plan valid. The three live blocks: 47 of 48 at first. The one that
  failed took English for the first language of the list, which is in alphabetical order and now starts with `de`: the
  check was wrong, not the reply, and it passes since. `status` shows five languages, as asked.

## 8. Review

- [x] 8.1 Two reviewers in separate contexts, started together, on the change's own diff: a code review and a security
  review, against `proposal.md`, the specs and `design.md`, against `docs/contributing/security.md`, and against
  `docs/contributing/design.md` graded as that page says. They read the texts of the three languages for their form and
  for design 11, with the question of the page, not for their style, which the checkers have read. Who does this task
  applies the level: a doubt that counts on a text of the three languages drops it, and another one goes through 4 or 5;
  on anything else the user decides, and hears the explanation in the conversation.
  Verify: the outcome of every finding is noted here, those on Design included; the same reviewers read the fixes again
  until nothing above a nit is left; a finding that needs a decision goes to the user.
  Outcome. Security: no finding but one nit, corrected, and nothing new at the second reading. Code: seven above a nit,
  all corrected, and one more at the second reading, corrected. In short:
  - the block `language` did not create the menu it checks: it does now, and with the menu broken on purpose it fails;
  - Design: the closed menu's label is built in `view/` (`ticksLabel`), with its unit test;
  - `docs/usage.md`, `docs/contributing/development.md`, `docs/contributing/security.md`: when Omarchy's words are in
    English, and whose veil it is;
  - German: the name of a time was the word of the whole section; it is another word now, `open`, as it needs a person;
  - the list of what is never evoked is the same in the page, the spec and the `must`;
  - nits: `CHANGELOG.md`, a comment, the check that went on after a failure. Left: two "Verify" (4.3 and 6.1) that ask
    for more than was done, since their outcomes say so.
  No doubt for design 11 counted. Nothing above a nit is left, for both.
- [x] 8.2 What the trial says (design 12): the conclusions in `trial.md`, after the last objection of 8.1. Verify: every
  objection of 2.6, 4.1, 4.3 and 8.1 was asked the same question and is in the table with its outcome, and so is every
  doubt for design 11, from 2.5 and 5.3 too; the page says what the numbers cannot show; the user has read it and
  decided what, if anything, goes in the skill, the brief or the guide, in another change.
  Outcome. The maintainer read the conclusions and agreed with them. One thing goes in now, on their word: how a word
  with several meanings is judged, in the brief and in two notes, tried on four new readers. Then, on their word too,
  the steps of the skill that the conclusions change, here and not in another change; `trial.md` lists them.
  The pages were then put in order, each thing in one place, and a new reviewer compared them before and after: one
  blocker and nine should-fix, conditions lost on the way or still said twice, and two more at the next readings; all
  corrected.
- [x] 8.3 The menus in the language asked for (design 9, on the maintainer's word after the pictures of 8.2):
  `Texts.qml` reads Omarchy's words for the language of `lang=`. Verify: the unit test of `listedLanguage`;
  `tests/live.sh --only language` with Danish and with Spanish asked for, and it fails with the change taken out; the
  panel photographed in German, French and Spanish after a restart has no word of another language; a code review and a
  security review of this part, in separate contexts, leave nothing above a nit.
  Outcome. The live block passes with 31 checks; without the change the two on Danish and Spanish fail. Also added, on
  the maintainer's question about where the words come from: a check that Omarchy has every one of them in every
  language of Ominous, and the number alone when it has not. After a restart the panel in Italian, Spanish, French and
  German has words of one language only. Security: no finding, twice. Code: one should-fix (a list in the guide that
  contradicted itself) and four nits, corrected; one nit is left, that the check reads the menu's label from its
  function and not from the screen, which the pictures cover.
