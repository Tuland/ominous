# Tasks

`status` below is `tools/i18n.mjs status`, and the unit tests are `tests/run.sh --unit`. Whoever does a task writes
under it, as soon as it happens, a row for what it taught: what went wrong | why | its one place | "written", or
"nothing" and the reason. 6.1 gathers them. No Portuguese text, new, Brazilian or of the earlier draft, is quoted here
before 2.8 is done (design 4).

## 1. Before the texts

- [x] 1.1 `tools/i18n.mjs` ends by itself, with the status in `process.exitCode`, as does `writeOrCheck` of
  `tools/generated.mjs` (design 1), and a test in `tests/i18n-folder.test.mjs`, "the command line": a list with a `note`
  of half a million letters, written in the copy of that test alone, arrives whole. Verify: the test fails before and
  passes after; `tools/i18n.mjs texts fr` read late through a pipe of 4 KiB gives as many bytes as written to a file; a
  refused command and wrong arguments have the status they had; `tools/i18n.mjs --check` still gives 1 with a derived
  file out of date, and without arguments it still writes the files; the unit tests pass.
  - Before the fix 16 lines of the long list arrived; after it the list is whole, and `texts fr` gives its 45,370 bytes
    through pipes of 4, 8 and 64 KiB. Refused 1, wrong arguments 2, `--check` 0 or 1, for both tools. Unit tests 1817 of
    1817.
  - Taught: a list arrived cut and the command said 0 | `process.exit()` drops what a full pipe has not taken | the
    comment at the end of `tools/i18n.mjs`, and the test | written.
- [x] 1.2 The examples that named Finnish (design 2): `tests/tools.test.mjs` asks for `xx`; the two checks of
  `tests/live.sh`, "Omarchy in a language Ominous lacks" and the one on its menus, take the files of that language out
  of their copy and run with `allowAiTranslations`, set for them alone as `language_asked` does. Verify, after telling
  the user, on a copy of the repository thrown away after that has made-up texts for `fi`: the unit test and
  `tests/live.sh --only language` pass, and the first of the two checks fails when the files are left in.
  - On a copy with the Spanish texts as `fi`: the unit test and the 31 checks of the block pass; with the files left in,
    the two checks fail, and so does the old unit test.
  - Taught: a test took a real language as one that Ominous lacks | the list of languages grows | the comment beside the
    two checks in `tests/live.sh` | written.
- [x] 1.3 The notes of `i18n/reference.json` and `i18n/themes/reference.json` name the new languages (design 3), and the
  three of `i18n/panel/reference.json` with a "Portuguese" word say "Brazilian Portuguese" (design 4), as does the
  `note` of `i18n/reference.json` that says "Brazilian" alone. Verify: `status` prints the same table as before; no
  `must` changed; the unit tests pass.
  - `status` prints the same table, and the diff touches no `must`.
  - Taught: three notes called "Portuguese" a word chosen for Brazil | the only Portuguese of Ominous was that one |
    `i18n/panel/reference.json` | written.

## 2. The labels

- [x] 2.1 The Swedish draft, `i18n/card/sv.json` and `i18n/panel/sv.json`: the 132 labels in the order of the skill, how
  Omarchy speaks the language first, no Danish text, no evidence, and no turned-down words of any language before 2.5.
  Verify: the unit tests pass, and `status sv` lists as not written only the nine lines; the texts about the same thing,
  read in a row, use one name; the percentage has a no-break space.
  - Unit 1823/1823; `status sv`: 141 open, 132 written. Read in a row by what they name: the alert, the character, the
    settings, the site, the monitor and the phases keep one name each.
  - The two tables of design 3 said ” ” for Swedish and Finnish; the three texts of Omarchy with quotes write “ ” in
    both, and so do the drafts. The design is corrected.
  - Four texts were too long at first, all with a path or a file name in them.
  - Taught: a sign was written in the plan from what is usual in the country | the `must` asks how Omarchy writes it,
    which is a search of one line | `.claude/skills/ominous-i18n/SKILL.md` already says how Omarchy speaks comes first |
    nothing to write.
- [x] 2.2 The Finnish draft, in the same way. Verify: as 2.1; no case ending is glued to a value or a name; the ten
  lines on the outcome of a save that name `ominous.json` fit their 55 columns, or the maintainer heard the forms tried.
  - Unit 1823/1823; `status fi`: 141 open, 132 written. No case ending follows a value or a name: a word of its own
    carries it, or the name stands in brackets or after a colon. The ten lines on a save fit their 55 columns, so
    nothing was asked.
  - Three texts were too long at first: the notice that names OmaCal now has the name in brackets.
  - Taught: nothing. The endings were foreseen in design 3, and the length is a test.
- [x] 2.3 The Bengali draft, in the same way. Verify: as 2.1, without the percentage; the digits of the values are not
  written in the texts; no Latin full stop ends a sentence of the language; where the two countries have two words, the
  one understood in both is there, or the doubt is noted here.
  - Unit 1823/1823; `status bn`: 141 open, 132 written. The only digit in the texts is the limit of 1 MiB, which is no
    value, in the digits of the language as the values are. A Latin full stop is only in the short form of the seconds,
    twice, and ends no sentence.
  - No word of one country alone was needed: where there were two, a loan word used in both was there. What the card
    says for the place of the test meeting is an old set phrase of the tales of both; the checkers say if it still
    works.
  - `ui.card.field.calendar` is at most 11 and not 10: the usual word has 11 letters, and the five words together are
    measured anyway in `ui.card.notice.changed`, at most 59. No text of another language changes, and no label was
    opened.
  - Seven texts were too long at first.
  - Taught: a `max` on one word refused the only word there is | the length that counts is the one of the line, and the
    line has its own test | `i18n/card/reference.json` | written.
- [x] 2.4 The European Portuguese draft, by a writer in a context of its own (design 4). Verify: the writer is told
  neither why it works apart nor that a comparison follows; the list of what its folder holds is here,
  `docs/glossary.md` included, and a search of it finds no file of `pt-BR`, no archived change and none of the
  Portuguese words that the notes of `i18n/reference.json` and `i18n/panel/reference.json` quote, searched one by one;
  what the writer opened is looked at, and no other Portuguese is among it; `i18n/card/pt.json` and `i18n/panel/pt.json`
  have the 132 labels, the unit tests pass, and the search of design 5 finds nothing. A text that fails a test went back
  to the writer with the name of the test alone.
  - The writer was told only what to write, what is in the folder and to open no other Portuguese texts of a program.
    The folder: the guide, the skill, `never-evoke.md`, `docs/glossary.md`, `i18n/reference.json`, and the `en.json` and
    `reference.json` of card, panel and themes. The quoted words, searched one by one: none. Of Brazilian Portuguese the
    folder holds the code in one note and one sentence in English in the skill.
  - What it opened, from the record of its session: the files of the folder and the four of Omarchy for `pt`; no web
    page, no other Portuguese.
  - 132 labels, same keys and order as the English; unit 1823/1823; the search of design 5 finds nothing. No text went
    back: the writer had its own count of the lengths.
  - Taught: nothing so far. What the separate context is worth is counted in 2.8 to 2.10.
- [x] 2.5 The turned-down words of every language, for Swedish, Finnish and Bengali, and for Portuguese all but the ones
  of `pt-BR`; then `tools/i18n.mjs measure` for the four, one after the other. Verify: `status <code>` says how many
  common labels are among the most used words; the ones that missed are noted here; when many are left, the maintainer
  hears which before 2.7.
  - The turned-down words read as questions: nine texts changed in Swedish, two in Finnish, seven in Bengali, none in
    Portuguese, which its own writer had already put in another way. Most were the two hosts texts (a site's name is not
    its address) and the characters that stay in the choice, which took three sentences and now take one name.
  - `measure`: 55 labels asked for each; of the 21 with enough sources, ours are among the three most used in 19
    (Swedish), 18 (Finnish), 20 (Bengali), 21 (Portuguese).
  - Missed, and kept: `ui.card.field.end` (sv, fi: the time of the end, where others mean any end),
    `ui.panel.choice.professional` (sv, fi: it agrees with the mode), `ui.panel.seconds.never` (fi: the usual form is 10
    letters, at most 8), `ui.card.hint.choose` (bn: the usual form makes the line of the keys one column too long).
  - Taught: nothing. The questions are the use the skill already gives to those words.
- [x] 2.6 Look at each language, with `OMINOUS_SHOOT_LANG` and after telling the user: with `tools/shoot-panel.sh` the
  panel in `basic`, `more` and `changed`; with `tools/shoot-card.sh` the card in `classic` tense, a link not recognized,
  one whose host has a letter outside ASCII, and the notice `changed`. For Bengali also the digits, the field where the
  user types included (design 3), the line its letters hang from in the headline, and the height of the three buttons.
  Verify: every picture is read with `.claude/skills/ominous-design/screen-checks.md`; nothing is cut; what fails is
  written again before 2.7; `status` of the plugin shows `holdSeconds` 0 and `demoSeconds` 0.
  - 28 pictures, seven for each language, read with the checks of the screen: nothing is cut, every warning is whole,
    the buttons of the card stay on one row in all four, and the longest notice fits on its line. In Finnish the warning
    on the letters of an address takes two lines, as it may.
  - Bengali: the countdown, the times and the counts show its digits; the field where the user types keeps 0 to 9, as it
    keeps what is typed (design 3); the letters of the headline hang from their line and none is cut. The button that
    holds a Latin name is as high as the others, or a pixel or two more.
  - `status` after: `holdSeconds` 0, `demoSeconds` 0.
  - Taught: nothing. No defect was seen that a text or the layout has to answer for.
- [x] 2.7 The first check, started for the four languages together: two checkers of different makers for each, eight in
  all and none on two languages, with the brief as it is; the first of the two reads the blind list before. The answers
  on Portuguese are not opened before 2.8 is done. Verify: each says it has read 132 labels; `tools/i18n.mjs checked
  <code> --contested` records the first answers of both before any correction.
  - Eight checkers, two of different makers for each language, each started in an empty folder. All eight say they have
    read 132 labels. Recorded before any correction: Swedish 8 contested, Finnish 10, European Portuguese 1, Bengali 12.
  - The blind answers beside the English: no label understood in another way that was not contested too. The Swedish
    countdown was read as a time of the day as well, and was contested for that.
  - In the question on what the app never brings to mind, every doubt was of few people and after the plain sense; one
    says it is a real slogan, and is in 2.12.
- [x] 2.8 The comparison of Portuguese with the Brazilian texts, label by label (design 4), while the checkers work, and
  the search for the words of one country on the draft. Verify: here, before the answers of 2.7 on Portuguese are
  opened, how many labels have another sense, other words or the same text, with each one of another sense and who
  misread the English; the files and the records of `pt-BR` have no difference in git.
  - Before any answer on Portuguese was opened. Of the 132 labels, 43 are the same text in the two variants and 89 are
    other words; of another sense, none. Each of the 89 was read beside its English and its `note`.
  - Looked at twice, and kept as the same sense: the headline once the meeting has begun (under way, and begun); the
    button that brings the card back (the name of the monitor in one, the act in the other: three languages before use
    the name); the title of the section on times (how long before, and time); the outcome of a save put back (one says
    an error, the other the check that failed).
  - No text of Brazilian Portuguese looked wrong, and its files and records have no difference in git.
  - The search for the words of one country, trained on the 57,784 strings that the programs of a machine have in both:
    2 of the 89 are taken for Brazilian, against 59 of the 89 in the Brazilian file. What it names in the new texts is
    the word for a link, the word for a site and "next" before its noun. The first two go to the readers of 2.10, who
    see those labels anyway; the third is right in both.
- [x] 2.9 The answers on Portuguese are opened; the question of step 4 of "The check" on every objection; then what was
  contested in the four languages side by side, and beside the records of the languages before, to find the English
  words with two readings; then the corrections, the turned-down words, the notes and the `disambiguation`. The
  turned-down words of `pt-BR` are read here for Portuguese: of each, whether the problem exists there too. Verify:
  every contested label has its row here (for `never-evoke.md`, "political echo" and no more); for Portuguese, how many
  labels only the comparison of 2.8 found, how many only the checkers, and how many both; the words with two readings
  are listed, or "none"; a change of the English was asked to the maintainer first; the unit tests pass; the labels
  whose length changed are looked at again.
  - Asked what supports each: of 31, 12 withdrawn (the quotes, four in Swedish and four in Finnish, written as Omarchy
    writes them; the length of the closing notice in Finnish; in Bengali the notice of a meeting declined, the keyboard
    and the choice of OmaCal). The other 19 were corrected:
  - sv `ui.card.countdown.before`: reads as a time of the day | "om %1" became "börjar om %1".
  - sv `ui.panel.row.fullTenseIntro`: an article is missing, and with it the row is one column too long | "Spänd
    animation från start".
  - sv `ui.panel.host.add`: the example reads as part of the order | "t.ex.".
  - sv `ui.panel.tip.returnWhenStarted`: "the first monitor" reads as the main one | the monitor where the alert was
    first shown.
  - fi `ui.panel.tip.fileToday`, `fileDays`: the endings do not agree, so it reads as taken out of the file | a clause
    of its own.
  - fi `ui.panel.tip.openConfig`: a comma is missing | added.
  - fi `ui.panel.result.ignoredMore`: wrong when one more is left | the number goes after a colon.
  - fi `ui.panel.result.restored`: does not say what is old | the file is as it was.
  - bn `ui.card.notice.closing`, `ui.panel.seconds.before`: a cut word for the seconds | the sign s.
  - bn `ui.panel.seconds.appears`: the name of the alert alone does not say what happens, and the tooltip of the test
    then reads as if alerts were for real meetings only | "let me know".
  - bn `ui.panel.row.fullTenseIntro`: what is whole seems to be the restlessness | the word goes last.
  - bn `ui.panel.host.bad`: false for a whole link | "write only the address of the site".
  - bn `ui.panel.tip.joinHosts`: reads as joining the alert | the button for joining the meeting.
  - bn `ui.panel.tip.resetSettings`, `ui.panel.ask.reset`, `ui.panel.result.reset`: the word for "to the value" is also
    "the meaning of" and "that is" | "the value comes back".
  - pt `ui.card.test.place`: one of the two read "partly uncertain", the other the set phrase it is | the plainer
    wording that the writer had put beside it.
  - For Portuguese: found by the comparison of 2.8 alone 0, by the checkers alone 1, by both 0. None of the turned-down
    words of `pt-BR` is in the new labels; two name problems that could be there too (one thing with two names, a word
    for emptying a cache) and are not.
  - English words with two readings: none new. `ui.panel.row.fullTenseIntro` was contested in Swedish and in Bengali, as
    in four languages before: its `disambiguation` is there already, and the two drafts did not follow it in the order
    of the words.
  - No change of the English. The turned-down words are in `i18n/rejected/` for the three languages; unit 1828/1828.
  - Taught: a label that was right word for word said the wrong thing beside another that quotes it | a name of a
    setting is also read inside the tooltips that quote it | to be written with the lessons (group 6).
- [x] 2.10 The three questions on the corrected Portuguese labels, to the two readers of the variant (design 6); the
  earlier draft is asked to the maintainer before, if it is not at hand. Verify: for each reader, here, how many of the
  twelve known strings it placed right ("both" is wrong); how many labels went back for the first question and how many
  for the second, each with its row; of the third, how many times each reader chose the new text, the earlier draft or
  "no difference", with two groups counted apart and listed, the labels where the earlier draft uses the familiar form
  and the ones rewritten in 2.9; the corrected labels passed the first two questions again, from the same readers.
  - Each of the two readers placed twelve known strings of twelve. For the first question no label was given to Brazil
    alone or to neither, by either of them: none went back.
  - For the second, one reader named 11 labels and the other 13. Asked what supports it, the first withdrew all 11: the
    text does not say who did it, and nobody takes it as done by somebody else. The other withdrew 9, called 2 a matter
    of style, and kept 2, for another reason than the verb. The writer agreed on both and wrote them again:
  - `ui.panel.ask.save`: "until the next save" may be taken for a save in the editor | the next save from the panel
    replaces the copy.
  - `ui.panel.result.notRestored`: does not say that the file is damaged and that the user has something to do | it is
    damaged, get it back from the copy.
  - The third question, on the 79 labels that differ from the earlier draft:
  - 27 where the earlier draft uses the familiar form (`card.notice.removed`, `cancelled`, `declined`,
    `card.link.unknown`, `panel.header.noOmacalFix`, `panel.file.tooLarge`, `unreadable`, `panel.unsaved`,
    `panel.seconds.appears`, `panel.note.pool`, `panel.choice.added`, `panel.host.add`, `panel.tip.playful`, `tense`,
    `returnWhenStarted`, `file`, `fileToday`, `fileDays`, `terminal`, `test`, `openConfig`, `panel.ask.save`, `reset`,
    `panel.result.changed`, `ignored`, `ignoredMore`, `notReady`): the new text 27 times of 27 for both readers, mostly
    for the form.
  - 1 rewritten in 2.9 (`card.test.place`): the new text for both.
  - The other 51: one reader chose the new text 43 times and the earlier 8; the other the new text 29 times, the earlier
    4, "no difference" 18. Both the new text 27 times, both the earlier one once: `ui.card.notice.closing`, which now
    says it in the earlier draft's words, with another mark so that it fits.
  - The three corrected labels passed the first two questions with the same readers.
  - The English has the same two doubts in `ui.panel.ask.save` and `ui.panel.result.notRestored`: said to the
    maintainer, not changed here.
  - Taught: "could the verb be taken as said of somebody else" gets every text that does not say who did it, 24
    objections for 2 real ones | ask whether who reads would take a wrong meaning | the question is of this change alone
    (design 6), so it goes in the numbers of 5.1 if the maintainer keeps anything on variants.
- [x] 2.11 The words that no Portuguese label may have, in `i18n/rejected/pt.json` under `ui` (design 5). Verify: on a
  copy, a label with each of them fails the unit tests; in the repository they pass.
  - `i18n/rejected/pt.json` has the eleven words of design 5 under `ui`. On a copy, a tooltip with each of them at its
    end fails with "has the rejected" and the reason; the same tooltip with a plain word at its end passes. In the
    repository the search finds none.
  - Taught: the first try put the words in a label that has to keep a file's name, and it failed with any word at all |
    a test that must fail needs one beside it that must pass | nothing to write: one check, done once.
- [x] 2.12 The second check: the same eight checkers, the whole corrected list, the same question, recorded. Verify: in
  `status <code>` every label is `checked` but the eight that need a person and the contested ones, which the maintainer
  hears with both reasons; the search for the forms of design 5 finds nothing in the Portuguese file; no third round.
  - The same eight checkers, 132 labels read by each. Contested: Swedish 2, Finnish 0, European Portuguese 0, Bengali 1.
  - sv `ui.card.countdown.before`, "börjar om %1": one checker still reads the time of the day when the meeting starts,
    and would say "%1 kvar" (left); the other contests nothing.
  - sv `ui.panel.row.fullTenseIntro`, "Spänd animation från start": one checker reads "tense from the beginning", and
    would say "Hel animation i spänd fas"; the other contests nothing.
  - bn `ui.panel.value.changes`: political echo, of few people and after the plain sense: does not count at the normal
    level; the word is the plain one for changes.
  - In Portuguese the search for the forms of design 5 finds nothing. No third round: the three go to the maintainer
    with both reasons. The question of step 4 was not asked again on these three, as the skill says to: the two Swedish
    texts were changed in 3.5 on the maintainer's word, and the Bengali doubt does not count whatever the answer.
  - Taught: nothing.

## 3. What the characters say

- [x] 3.1 For each language the type of the boss and of the soldier in barracks, and what such people say (steps 1 and 2
  of "Character lines"); for Portuguese, by the writer of 2.4 in the same context, which still has seen no text of
  `pt-BR`, looked for in Portugal. Verify: noted here, one sentence for each type and about ten expressions with their
  sources, or where they were looked for; what to stay away from is told to the maintainer, in private.
  - Swedish, the boss: the middle manager who wants everybody to agree, full of office English and of coffee breaks.
    Expressions: ta det offline, parkera bollen, stämma av, på nästa möte, återkomma, ta en fika, ser ni min skärm,
    någon har micken på, hela teamet väntar, fikarast.
  - Swedish, the soldier: the young man of the military service ("lumpen"), who fears the officers' round of the rooms.
    Expressions: befäl, uppställning, skärpning, bäddad säng, låst skåp, grinden, logement, upp och hoppa, rör på
    påkarna, inget befäl i sikte. Looked for in the forums where people tell of their service, with the ways of speaking
    of the officers.
  - Finnish, the boss: the one who talks like a consultant. Expressions: palataan asiaan, laittaa hautumaan, ottaa
    offline, ottaa koppi, jumpata, olla linjoilla, näkyykö mun näyttö, aika on rahaa, kahvitauko, koko tiimi. From a
    broadcaster's page on that jargon and blogs of consultants.
  - Finnish, the soldier: the conscript ("intti"). Expressions: kapiainen, alokas, punkka, kaappi, tupatarkastus,
    päällikkö, napit kiinni, lomat paloi, liikettä niveliin, ei ilmoitettavaa. From forums on the service and a
    dictionary's entry for two of them.
  - Bengali, the boss: the head in a suit who mixes English in and has heard every story about the traffic. Expressions:
    অফলাইনে বসা, দেখছি কী করা যায়, পরে দেখা যাবে, সময় করে একদিন, এক কাপ চা, জয়েন করা, মাইক অন, স্ক্রিন দেখা যাচ্ছে,
    মামার বাড়ি, জ্যামের গল্প.
  - Bengali, the soldier: the guard at the gate and the drill of the school. Expressions: স্যার আসছেন, সোজা হয়ে
    দাঁড়াও, নাম ডাকা, রোল কল, হাজিরা, লাইনে এসো, এক্ষুনি, গেটে সব ঠিকঠাক, বুট পালিশ, দৌড়ে এসো. From a page for
    teachers on the commands of the drill.
  - Portuguese, by the writer of 2.4, from what it knows, since it had no search tool: the boss, a head of department in
    his late fifties who puts everything off after a coffee and counts the minutes of the others; the soldier, a
    conscript of "a tropa", on guard, afraid of an inspection and of losing his weekend. Expressions of the boss: ponto
    de situação, é para ontem, vestir a camisola, tirar a tarde, boa tarde, quem está mal muda-se, alinhar, marcar uma
    call, estão a ver o meu ecrã, não me venhas com. Of the soldier: sem novidade, desenfiar-se, encher, passar revista,
    faltar à chamada, ficar sem fim de semana, maçarico, o rancho, o oficial de dia, sorna.
  - Searched for afterwards by who runs the change, in Portuguese pages and dictionaries: the meeting of the "ponto de
    situação" (Infopédia), the bark (Infopédia, Ciberdúvidas) and "desenfiar-se" (memories of soldiers) were found; the
    others were not, and no page says that they are not used.
  - What to stay away from, in the four languages, was told to the maintainer and is not here.
  - Taught: a writer that waits for a permission stops, whatever its message says | give it the searches' results, or
    the permission, before it starts | `docs/contributing/translations.md` or the skill: to be decided with the list of
    group 6.
- [x] 3.2 Three proposals for each of the twenty-four lines of the boss and the soldier and one for each of the twelve
  barks, with one more for each of the twenty-four, which takes the place of one that falls; the filter (steps 3 and 4).
  For Portuguese also the line of the earlier draft for each of the six (design 7), through the same filter, added by
  who runs the change and not shown to the writer. Verify: each proposal respects every `must` and the `max`; one of the
  three has no reference; each was said aloud and searched on the web, and one with a doubt that counts was replaced
  before 3.3.
  - For each of the twenty-four lines three proposals and one more, and one for each bark: all within 59 letters, each
    against its `must`. One of the three is plain everywhere.
  - Three replaced by the writer of Portuguese before anybody saw them: two of the soldier and one of the boss, dropped,
    political echo.
  - Searched on the web as they are written: nothing that counts was found for any.
  - The earlier draft's lines are beside the writer's for Portuguese in the same list with no mark: five, since its
    tense line of the boss is the same as one of the writer's.
  - Taught: nothing. The lists are in the skill already.
- [x] 3.3 The first two questions of design 6 on the Portuguese proposals, from the same two readers as 2.10, with no
  mark on the ones of the earlier draft. Verify: a line given to Brazil or to neither is replaced, and noted here with
  "earlier draft" or "new"; the new one was asked about too.
  - Asked on 23 lines. To Brazil: one, `theme.marine.tense`, "earlier draft", by one reader and weakly: out, and the
    writer's spare took its place. To neither: none.
  - For how it addresses: both readers found the boss too familiar in one angry line, in the familiar form where his
    others are formal: changed to the formal one, "new". One found a relaxed line of the boss too familiar and a little
    foreign, "earlier draft": out, with the writer's spare in its place.
  - The three new ones passed both questions; one reader would say the Portuguese word for the English one in the line
    on the call.
  - Left for the readers of the characters: 23 lines, three of them of the earlier draft.
  - Taught: nothing.
- [x] 3.4 The cold test and the two messages for each character (step 5): two readers for each language, of different
  makers, eight in all, none on two languages, and none a checker or a reader of 2.10. Verify: for each reader, here,
  how many famous lines it named and how many plain sentences it gave to a work; each answers for every line and every
  question, asked once more where a doubt is not whole; a line with a doubt that counts at its level is out, noted as
  "dropped, political echo" and no more; a phase with no line left, or "none" from both, had one more round, then went
  to the maintainer. None of the famous lines, and no work, is named in the repository.
  - Eight readers, two of different makers for each language, none a checker or a reader of 2.10; each read three famous
    lines, three plain sentences and every proposal, with no mark.
  - Famous lines named, of three: Swedish 1 and 2, Finnish 2 and 3, Bengali 3 and 3, Portuguese 3 and 3. Plain sentences
    given to a work: none, by anybody. So one reader of Swedish and one of Finnish are not to be relied on for this
    test; in Swedish the other named two of three, and its answers are doubts only.
  - No proposal was taken for a line of a work, and none is said by nobody any more: none fell here.
  - The two messages for each character: every reader answered for every line. No doubt counts at either level: every
    one is of few people, after the plain sense. So no line is out for a doubt.
  - "None" from both in two phases, the relaxed boss in Swedish and the angry soldier in Bengali: one more round, with
    the lines the readers wrote. The phases where the two did not agree went in the same message, and in Portuguese two
    lines written by a reader, after the questions of 3.3 (both passed).
  - After it both chose the same line in fourteen of the twenty-four places: Swedish 4 (the boss three times, the tense
    soldier), Finnish 2 (the tense boss, the tense soldier), Bengali 3 (the angry boss, the relaxed and the tense
    soldier), Portuguese 5 (all but the relaxed boss). The other ten went to the maintainer.
  - The barks: one word for each language, the one its readers would write. One would write it twice in Portuguese, in
    the relaxed line; one Swedish reader finds another spelling more usual and keeps this one.
  - Taught: when the speech bubble has nothing before it, a line with "this" or "that" makes the reader ask which one:
    most readers said it of the office phrase with a pronoun in it, in Swedish, Finnish and Bengali | the note of
    `theme.boss.relaxed` says so already, and the proposals did not follow it | nothing to write.
- [x] 3.5 The outcome (step 6): `i18n/themes/sv.json`, `fi.json`, `pt.json` and `bn.json`, after the maintainer's
  choices, asked in one list for the four that opens as the skill says and has every doubt, the faint ones too. Verify:
  the unit tests pass; each line has the reason of its choice here, and each one that fell its row; for Portuguese, how
  many of the six are of the earlier draft; `status <code>` shows no text "not written"; a `fallback` is there only on
  the maintainer's yes, who heard the label and the numbers of the language before and after.
  - The maintainer had one list with every doubt, and confirmed on 2027-01-02 the fourteen lines both readers chose and,
    of the ten where they differed, the one advised:
  - sv `marine.relaxed`: shows whom he fears, and leads to the tense line | the other one does not.
  - sv `marine.angry`: says that you are late | the other one does not.
  - fi `boss.relaxed`: stands by itself | the other one leaves one asking what it speaks of.
  - fi `boss.angry`: answers the relaxed line | the other one is right, and answers nothing.
  - fi `marine.relaxed`: the words of the service | the other one is plainer, and less his.
  - fi `marine.angry`: what a sergeant would shout | the other one has a word that reads badly.
  - bn `boss.relaxed`: puts it off, and the readers named no doubt on it | the other one had doubts, few.
  - bn `boss.tense`: the same | the other one had a doubt, almost nobody's.
  - bn `marine.angry`: people say it | the other one is half an imitation for one reader.
  - pt `boss.relaxed`: no doubt on it | the other one had doubts, few.
  - The others fell because both readers put another before them. In Portuguese none of the six is of the earlier draft
    alone; one is the same in the two.
  - The two contested labels of 2.12 in Swedish take the words of the checker who contested them, on the maintainer's
    word: `ui.card.countdown.before` "%1 kvar" and `ui.panel.row.fullTenseIntro` "Hel animation i spänd fas". Nobody has
    read them since, so they are `open`. bn `ui.panel.value.changes` stays.
  - No `fallback`: the soldier speaks the four languages. `status` shows no text "not written"; unit 1829/1829.
  - Taught (the maintainer's idea): a drink of the place, coffee or tea, says calm and puts things off without pointing
    at anything said before; all four bosses had one among their proposals and three took it | a spare idea for a
    relaxed boss that finds nothing | the note of `theme.boss.relaxed`.
- [x] 3.6 Look at the characters, after telling the user: `boss` and `marine` in the three phases, `shiba` relaxed, in
  the four languages. Verify: each line is whole on its one row; "Wow." stands well beside the bark; the user sees them;
  `holdSeconds` is 0.
  - 28 pictures of the characters, seven for each language, 12 of the panel and 4 of the card that is about to close. Of
    the labels that changed since the first pictures they show the countdown, the switch, the site to add, the seconds
    and the closing notice; the tooltips, the results and the question before saving are in no still scene, and have
    only the test of their length. Every line is whole on its one row; "Wow." stands well beside the bark in the three
    scripts; the two new Swedish labels fit, the switch's one on its row.
  - The user has the pictures. `holdSeconds` and `demoSeconds` are 0.
  - Taught: nothing.

## 4. The lists

- [x] 4.1 "To unlock" with the nineteen languages, by code, in `README.md` and `docs/usage.md`, with the two names of
  design 2 in `tests/docs.test.mjs`; `CHANGELOG.md`, under Added: the four beside the fifteen, and where the soldier
  speaks English if that changed. Verify: the docs test fails with "Portuguese" alone and passes with the names of
  design 2; what the two pages and the changelog say of languages with their own digits, of languages of several
  countries and of the soldier is still true.
  - "To unlock" has nineteen languages in `README.md` and `docs/usage.md`; `CHANGELOG.md` has the four beside the
    fifteen.
  - The docs test failed with the two names it makes by itself ("Bangla", "Portuguese") and passes with those of design
    2, which it now has in one small table with the name of `zh-CN`: 67 of 67.
  - Read again: Bengali is one for every country, so `docs/usage.md` says it beside Spanish and Arabic. Of the digits
    and of the soldier nothing changed: he speaks English only in Arabic and Urdu, to be read again after 3.5.
  - Taught: nothing: the two names were foreseen by design 2.
- [x] 4.2 The short list for a future reader of each language, kept with the maintainer and out of the repository: the
  lines of the characters, the bark and "Wow", and the labels that need a person, from `tools/i18n.mjs texts <code>
  <key>...`; for Portuguese, how it addresses the reader comes first. Verify: four lists exist, and no file of them is
  in `git status`.
  - Four lists, kept with the maintainer in a folder git ignores: the lines of the characters, the barks and "Wow", the
    eight labels that need a person, the two Swedish ones nobody has read since they changed and the contested Bengali
    one. The Portuguese one opens with how the program speaks to the reader. `git status` shows none of them.
  - Taught: nothing.

## 5. What comparing two variants is worth

- [x] 5.1 One table with the numbers of 2.8, 2.10, 3.3 and 3.5, and under it what they cannot say (design 8). Verify:
  every number can be found under its task.
  - Two Portuguese, in numbers:
  - Same text in the two variants (2.8): 43 labels of 132. Other words: 89. Another sense: 0. Mistakes that only the
    comparison found: 0.
  - Words of the other country, by the search trained on the programs of a machine (2.8): 2 of the 89 new texts, 59 of
    the 89 Brazilian ones.
  - Contested at the first check (2.7): 1, beside 8, 10 and 12 in the three other languages, which have no variant here.
  - Given to the other country by one of the two readers (2.10, 3.3): 0 of the 132 labels; of the lines of the
    characters 0 of the 18 new ones, 1 of the 5 of the earlier draft.
  - Labels that went back for the address (2.10): 2, for another reason than the address.
  - New text or earlier draft, on the 79 that differ (2.10): in the 27 with the familiar form, 27 to 0 for both readers;
    in the 51 others, 43 to 8 for one, and for the other 29 to 4 with 18 "no difference".
  - Lines of the characters chosen (3.5): of six, none of the earlier draft alone, and one that is the same in both.
  - What they cannot say: it is one pair, where one of the two was read by a person, and nothing tells what would happen
    without that. The earlier draft was never checked, so it met a text that had been. The two readers are agents, and
    no person from Portugal has read either text. That writing apart costs little is sure: a new language has a context
    of its own anyway.
  - Taught: nothing beyond 5.2.
- [x] 5.2 The maintainer decides whether the guide says anything on variants, with the table and an advice. Verify: the
  decision and its reason are here; what was decided is written in the one place the guide gives it, or "nothing".
  - Decided by the maintainer on 2027-01-02, with the table of 5.1 and an advice: one rule in the guide. A variant of a
    language Ominous has is written from nothing by an agent that has not seen the other one's texts, and compared when
    the draft is finished; a file with only the words that differ starts from the other one.
  - Reason: it costs little, since a new language has a context of its own anyway, and the texts came out with no word a
    reader gave to the other country. The numbers do not say that it is always needed.
  - Place: `docs/contributing/translations.md`, "Write a language nobody here speaks", step 1, after the sentence on the
    nearest language.

## 6. What was learned

- [x] 6.1 Gather the rows of every task in one list here, each with the mistake it avoids and its one place ("Where a
  lesson goes", in the guide). Verify: every task of groups 1 to 5 has its row or "nothing" and the reason; the user has
  read the list and decided what goes in, what goes to another change and what is dropped.
  - Every task of groups 1 to 5 has its row. The maintainer read the list on 2027-01-02 and said yes to all four:
  - A variant written by who has seen the other one leans on it | the guide, "Write a language nobody here speaks", step
    1 (5.2).
  - A relaxed boss with no idea that stands by itself | a drink of the country before the work, never alcohol | the note
    of `theme.boss.relaxed` (3.5).
  - A label right alone and wrong inside the tooltip that quotes it | read again the texts that show a setting's name |
    the skill, "Labels", step 2 (2.9).
  - A writer that stops at a permission | give it the web or the results before it starts | the skill, "A new language"
    (3.1).
  - Written already, in the place their rows name: 1.1, 1.2, 1.3, 2.3. In the guide or the notes before this change:
    2.1, 3.4. Of this change alone: 2.10, 2.11.
  - Not in this change: the English of `ui.panel.ask.save` ("until the next save") and of `ui.panel.result.notRestored`
    can be read in two ways, seen in Portuguese. The maintainer knows, and nothing was changed.
- [x] 6.2 Write each in its place, in place of the sentence it corrects where there is one; then read together the
  guide, the skill with its briefs, the `reference.json` files and the requirements of `interface-language`, with three
  questions: is a rule said twice; do two places say different things; is a sentence no longer true, or of use to
  nobody. Verify: each line of 6.1 has its file and section here; `status` shows that the notes opened nothing, or the
  user said yes to what they open; the unit tests pass.
  - `docs/contributing/translations.md`, step 1 of "Write a language nobody here speaks": the variants.
  - `i18n/themes/reference.json`, note of `theme.boss.relaxed`: the drink. `status` is the same before and after: the
    note opened nothing.
  - `.claude/skills/ominous-i18n/SKILL.md`: "Labels", step 2, the name of a setting inside other texts; "A new
    language", the permission to search.
  - Read together: the guide, the skill, its briefs, the three areas' `reference.json` with the common one, the
    requirements of `interface-language`. Said twice: nothing. Two places that differ: nothing; the rule on variants
    says itself that a file with only other words is another case, which step 1 of "A new language" names. No longer
    true: one sentence, in "For the maintainer", on `docs/configuration.md` saying that no language waits; nineteen wait
    and the page does not say it: taken out. Four notes of `i18n/panel/reference.json` said that a dot follows the name
    of a setting, but Bengali, which has digits of its own, shows a colon there: the sign is out of the notes, which now
    say only what follows.

## 7. Everything together

- [x] 7.1 `tests/run.sh --unit`, `tools/lint.sh` and the blocks `status`, `language`, `settings`, `preview` and `demo`
  of `tests/live.sh`, after telling the user. Verify: all pass; `openspec validate swedish-finnish-portuguese-bengali
  --strict` passes; `status` shows twenty-one languages, `it` and `pt-BR` `read` with 141 texts, the others `open` and
  not released, and no text "not written" but the ones in English on purpose; the rows of the seventeen languages of
  before are the same, or 6.2 says why not.
  - Unit 1829/1829, lint clean, the five live blocks 69 of 69, with the user told before; `holdSeconds` and
    `demoSeconds` 0 after. The four notes of 6.2 were corrected after the live run, which reads none of them; the unit
    tests and the lint ran again.
  - `status` has twenty-one languages: `it` and `pt-BR` `read` with 141 texts, the others `open` and not released; no
    text of the four is "not written". Beside the last commit, the only rows that differ are the four new ones.

## 8. Review

- [x] 8.1 Two reviewers in separate contexts, started together, on the change's own diff: a code review and a security
  review, against `proposal.md`, the spec and `design.md`, against `docs/contributing/security.md`, and against
  `docs/contributing/design.md` graded as that page says ("Grading a copy", "Complexity"). They read the texts of the
  four languages for their form and with the question of `docs/contributing/never-evoke.md`, not for their style, which
  the checkers have read; the code review reads the pages of 6.2 with its three questions, and the proposal, the design,
  the tasks and the docs against "What to write down" of that page. Who does this task applies the level. Verify: the
  outcome of every finding is noted here, those on Design included; the same reviewers read the fixes again until
  nothing above a nit is left; a finding that needs a decision goes to the user.
  - Two reviewers in separate contexts, started together, read only. Findings of the security review: none. Findings of
    the code review: none, those on Design included; the three questions on the pages of 6.2 found nothing else.
  - The question on the lines and the labels: "Nothing of the list" from both. Against "What to write down", nothing in
    the plan or in the docs.
  - They could not run the tests nor see the screen: 7.1 and 3.6 did. Before they started, the rows of 3.5 lost what the
    dropped lines said and kept the reasons.
