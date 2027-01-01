# Tasks

`status` below is `tools/i18n.mjs status`, and the unit tests are `tests/run.sh --unit`. Whoever does a task writes
under it, as soon as it happens, a row for what it taught: what went wrong | why | its one place | "written", or
"nothing" and the reason (design 11). 6.1 gathers them.

## 1. Before the texts

- [x] 1.1 `width` and `wrappedLines` in `tests/language-checks.mjs`, with their comments and the two messages (design
  1). First measure, off screen and with Omarchy's own components, how wide a Chinese, a Japanese and a Korean character
  are beside a Latin letter, and note it here: more than two columns stops the task. Tests: in
  `tests/i18n-folder.test.mjs`, "a wrong language is named", the four new scenarios of "Translated texts fit", and the
  case that expects "200 characters"; in `tests/i18n.test.mjs`, beside the ones of `wrappedLines`, 27 Chinese letters on
  one line, and 55 on three. Verify: the new tests fail before and pass after; the unit tests pass; `status` prints the
  table of before for the fourteen languages.
  - Measured off screen with `Style.font` of Omarchy, in a process of its own, from 10 to 16 pixels: beside a Latin
    letter a Chinese or a Japanese one takes 1.67 columns, a Korean one 1.53, `ー` `・` `￥` `。` `「` 1.67, “ and … 1,
    half-width katakana 0.83. None takes more than two.
  - Four words of twenty letters on a line of 55: Chinese and Japanese on three lines, Korean on four, one for each
    word.
  - With the count of before, the new tests and the two changed ones fail (6); with the new one, 182 of 182 pass in the
    two files. `status` prints the same table.
  - Taught: the plan counted `ー`, `・` and `￥` as one | Unicode gives them to no script | the comment in
    `tests/language-checks.mjs` | written
  - Taught: the plan broke a Korean line between any two letters | it was taken for granted from Chinese | the same
    comment | written
- [x] 1.2 The name of Chinese in `tests/docs.test.mjs` (design 2). Verify: on a copy of the repository outside it,
  thrown away after, with `zh-CN.json` files that hold `{}` and `zh-CN` in the two lists, the test passes with "Chinese
  (Simplified)" and fails with the name of a country; in the repository it passes as before.
  - On a copy: 65 of 65 pass with "Chinese (Simplified)"; with "Chinese (China)" the test of the two lists fails. In the
    repository it passes.
  - Taught: nothing.
- [x] 1.3 The notes on capitals (design 5) and on the words of the barracks (design 7) in `i18n/themes/reference.json`,
  and the line of `CLAUDE.md` (design 9). Verify: `status` shows that the notes opened nothing; no `must` changed;
  nothing else gives other advice on a language without capitals or on the words of an army (what stays and says
  something else: "Capitals only if your script has them" on the headline, the `must` of the soldier, `never-evoke.md`);
  the line of `CLAUDE.md` says nothing that "What to write down" does not.
  - `status` prints the same table; in the diff no `must` changes. Capitals: besides the note, "Capitals only if your
    script has them" on the headline and "keep them" on the dog, which say something else. The words of an army: the
    `must` of the soldier and `never-evoke.md`, as the task says.
  - Taught: nothing beyond the two notes.
- [x] 1.4 The cold test in the `ominous-i18n` skill: step 4 of "Character lines" loses its words on films, series and
  songs, and step 5 begins with the rule; its brief in `review-brief.md` (design 3). The sentence of step 2 is not
  touched, and the two less known lines of this change are not in the skill. Verify: each rule is said once; the steps
  of the guide that point to "Character lines" still lead to the right one; an agent without context, given the skill
  and one made-up case for each outcome (one work first, one work after something else for the boss and for the soldier,
  a kind of person, a work whose author died more than a hundred years ago, a later translation of it, a meme, an
  everyday phrase that a meme made famous, a line that both say nobody says any more and one that only one of them does,
  a very famous line missed, a plain sentence given to a work), says for each the outcome of design 3; the brief, tried
  on ten made-up or plain lines in Italian, comes back with every part of every row, and with more than one answer on
  who says it for a line that has them.
  - The rule, given to an agent without context with thirteen made-up cases, the right answers written down before: 13
    of 13. It named three places that could be read in two ways, and they are written again: who calls the line an
    everyday phrase, what happens with the words of a later translation, and that a doubt of this test does not count in
    step 6.
  - The brief, on ten lines in Italian: every part of every row came back, with more than one answer on who says it for
    three lines.
  - Said once each in the skill, with the brief in `review-brief.md`; the guide points to "Character lines" from step 5,
    which is still the one of the two readers; the sentence of step 2 is as before.
  - Taught: a helper started from this session gets a part of its conversation, and one had already seen a line of the
    list | it was taken for a reader without context | the skill, step 5 of "Character lines" | to write in 6.3
- [x] 1.5 The turned-down words with something glued to them: the sentence of the guide, and two tests beside "a
  language that writes no spaces" in `tests/i18n-folder.test.mjs` (design 10). Verify: the Korean word is not found with
  a particle, and is when recorded with it; the Chinese one is found inside a longer word; the unit tests pass.
  - Three tests on Korean (alone, with a particle, recorded with it) and one on Chinese, in
    `tests/i18n-folder.test.mjs`.
  - Taught: nothing beyond the sentence of the guide.
- [x] 1.6 `rulesProblems` in `tests/language-checks.mjs`, its test on `i18n/` in `tests/i18n.test.mjs` and the ones on
  spoiled copies in `tests/i18n-folder.test.mjs` (design 11, point 1). Verify: each of the four mistakes that design
  measured is named with its file and its key, and the tests pass on the files as they are, 1.3 included.
  - On a copy with the four mistakes of the design, the test names each with its file and its key; on the files as they
    are, and on the sample of the tests, there is nothing to say. A rule in the file of another area is found too.
  - `isUnder` of `tools/i18n.mjs` is exported, and replaces the copy of it that `tests/language-checks.mjs` had.
  - Taught: nothing beyond the test.
- [x] 1.7 In the guide, step 1 of "A new language": Omarchy's way to address the reader is for the labels, a character
  speaks as he would (design 6). Verify: said once, and nothing in the notes of `i18n/themes/reference.json` says
  otherwise.
  - Said in step 1 of "A new language", in the brackets on how Omarchy addresses the reader. No note of
    `i18n/themes/reference.json` says otherwise: "be the character" and "Clipped, no pleasantries" agree with it.
  - Taught: nothing beyond the sentence.

## 2. The labels

- [x] 2.1 The Chinese draft, `i18n/card/zh-CN.json` and `i18n/panel/zh-CN.json`: the 132 labels in the order of the
  skill, how Omarchy speaks the language first, no evidence, and no turned-down words of any language before 2.4 (design
  6). Verify: the unit tests pass, with none of the texts missing in `status zh-CN` but the nine lines; a search finds
  no Latin `?` or `,` among the words of the language; each text with a count has the one form `other`; the texts about
  the same thing, read in a row, use one name.
  - 132 labels; the only texts of `status zh-CN` not written are the nine lines. No Latin mark beside a Chinese letter;
    the three counts have the one form `other`. Each word for the card, the calendar, the character, the settings, the
    reset, the monitor and the sites was read in a row: one name each, and "the monitor it was on" made the same in the
    button and in the tooltip.
  - Two things were seen only now: `write.py`, a tool of the round, had written the forms of the languages before, and
    the test does not mind a form too many.
  - Taught: nothing.
- [x] 2.2 The Japanese draft, the same two files, without opening the Chinese ones, and no turned-down words before 2.4.
  Verify: as 2.1, with 「 」 around the names of controls.
  - 132 labels, 「 」 around the names of controls, the one form `other`, one name for each thing. Two notices were over
    the length with the seconds after them, and were written again.
  - Taught: nothing.
- [x] 2.3 The Korean draft, the same two files, in the same way. Verify: as 2.1, with Korean's own punctuation; no
  particle that changes with the word before it stands after a value or a name.
  - 132 labels, Korean's own punctuation, the one form `other`. The search for particles finds one after a name, "URL",
    which never changes; after the values there are only the ones that do not change.
  - Taught: nothing.
- [x] 2.4 The turned-down words of every language, then `tools/i18n.mjs measure` for the three, one after the other.
  Verify: `status <code>` says how many common labels are among the most used words; the ones that missed are noted
  here, apart the ones whose English means something else in other programs (design 6), which are not changed for it;
  when many are left, the maintainer hears which before 2.6.
  - Read after the three drafts: 88 turned-down words, 15 languages. One label was written again for them: in the
    Chinese tooltip of the file, "here" stood beside "in the file", as in three languages before.
  - Common labels among the most used words: 20 of 21 in Chinese, 19 of 21 in Japanese and in Korean. "End" misses in
    all three, because ours says the time a meeting ends, as its note asks; "confirm" in Japanese, where ours is the
    word of the Enter key; "Professional" in Korean, over 17 projects that agree on nothing. None was changed.
  - Taught: nothing.
- [x] 2.5 Look at each language, after telling the user: the panel in `basic`, `more` and `changed`; the card in
  `classic` tense, a link not recognized, one whose host has a letter outside ASCII, and the notice `changed`; and the
  picture of Chinese off screen (design 8). Verify: every picture is read with
  `.claude/skills/ominous-design/screen-checks.md`; nothing is cut, and no line starts with a full stop or a comma; the
  three buttons have one height; what fails is written again before 2.6; `status` of the plugin shows `holdSeconds` 0
  and `demoSeconds` 0.
  - Seven pictures for each language, and the Chinese texts off screen in a process with a Chinese session, beside one
    with a Japanese one: the letters and the marks have their own shapes in each. Nothing is cut, no line starts with a
    mark, the three buttons are 35 px high in all twelve pictures of the card, and nothing was written again.
  - `holdSeconds` and `demoSeconds` were 0 before and after.
  - Taught: nothing.
- [x] 2.6 The first check: for each language two checkers of different makers, six in all and none on two languages, in
  separate contexts, with the brief as it is; the first of the two reads the blind list before. Verify: each says it has
  read 132 labels; `tools/i18n.mjs checked <code> --contested` records the first answers of both before any correction.
  - Six checkers, each in an empty folder; each says it has read 132. First answers, recorded before any correction: 7
    contested in Chinese, 9 in Japanese, 7 in Korean. One more than the checkers named is in the Japanese count and one
    in the Korean: the blind lists read the line on OmaCal's calendars in another way than the English.
  - What the app must not bring to mind: nine labels with "few", all after something else. None counts at the normal
    level; the maintainer hears them in private.
  - Taught: nothing.
- [x] 2.7 The question of step 4 of "The check" on every objection; then what was contested in the three languages side
  by side, and beside the records and the turned-down words of the languages before, to find the English words with two
  readings (design 6); then the corrections, the turned-down words, the notes and the `disambiguation`. Verify: every
  contested label has its row here, whole and written as soon as it had an outcome (design 11, point 2; for
  `never-evoke.md`, "political echo" and no more); a turned-down word is recorded with the forms its texts use; the
  words with two readings are listed here, or "none"; a change of the English was asked to the maintainer first; the
  unit tests pass; the labels whose length changed are looked at again.
  - Asked how sure they were, the checkers withdrew four objections (one of them a wrong count of columns) and changed
    four replacements of their own. No English text was changed, so nothing was asked.
  - English words with two readings: "calendar choice" (made here, or in OmaCal) in all three, and the "name" of a site
    (its address, or its title) in Chinese and Japanese, where our own note said "the name of the site".
  - Rows: what went wrong | why | place | written.
    - `note.omacalChoice`, three languages: "chosen in OmaCal" | the English does not say where the choice is made |
      `disambiguation` of that label | written.
    - `link.lookalike` and `host.bad`: a site's title | "name" has two readings | `disambiguation` of `ui`, "site" |
      written, with the note of `link.lookalike` put right.
    - `countdown.started`, Chinese: reads as the hour of the start | third language with it | `note` of that label |
      written.
    - `seconds.appears`, `seconds.tense`, `seconds.before`, Japanese and Korean: counts back from the card, not from the
      meeting | the unit follows a name there | `note` of `ui.panel.seconds` | written.
    - `tip.joinHosts`, `tip.openConfig`, Chinese; `header.noOmacalFix`, `result.changed`, Japanese; `notice.declined`,
      `note.pool`, `result.savedUncleared`, `result.nothingUncleared`, Korean: wording of one language | no other has it
      | the turned-down words | written.
    - `seconds.tense`, Chinese: a verb that wants a noun after it | the word turned down is inside the right one |
      nothing: it would be seen in the good text.
    - Withdrawn (`test.place`, `tip.tense`, `result.nothingUncleared`, Japanese; `row.joinHosts`, Korean) | nothing.
  - `ja` and `ko` have a label more with the same correction, `link.lookalike` in Korean, so that one note holds for
    all.
  - The labels that changed length were looked at again on the card and in the panel, after the second check.
- [x] 2.8 The second check: the same checkers, the whole corrected list, the same question, recorded. Verify: in `status
  <code>` every label is `checked` but the ones that need a person and the ones still contested, each named to the
  maintainer with both reasons; no third round.
  - Chinese: nothing contested. Japanese: 4, `link.lookalike`, `header.noOmacalFix`, `seconds.before`,
    `seconds.appears`. Korean: 1, `host.bad`, which used another word than `link.lookalike` after its correction.
  - These five took the checkers' last replacement and stay `open`, since nobody has read them as they are now. With the
    eight labels that need a person: 8 open in Chinese, 10 in Japanese, 9 in Korean.
  - The reasons go to the maintainer with the list of 3.5.
  - Taught: a correction made for one language can part two labels of the same one | the Korean text was changed for a
    note, and its neighbour was not | nothing: step 2 of "Labels" in the skill says it already.

## 3. What the characters say

- [x] 3.1 For each language the type of the boss and of the soldier in barracks, and what such people say (steps 1 and 2
  of "Character lines"); for the boss also the second list, the one from works: here design 4 comes before the sentence
  of step 2, "never a line". The maintainer's yes to try the soldier is in design 7. Verify: noted here, one sentence
  for each type and about ten expressions of what people say, with their sources, or where they were looked for; of the
  second list, here only how many lines were collected and how many have their two places; what to stay away from is
  told to the maintainer, in private.
  - The boss. Chinese: a department head of middle age who loves meetings, "two words only", says the fashionable office
    words of the internet companies, and comes late himself. Japanese: a manager with the air of thirty years ago, who
    "takes it back to think about it" and has every patience but with who is late. Korean: the department head of "in my
    day", who gives advice nobody asked for and mixes two or three English words in.
  - The soldier. Chinese: the sentry of a barracks whom everybody knows from the weeks of training of the first year of
    university. Japanese: nobody does military service, so he takes his words from roll calls at school, from guards at
    a gate and from the checks said aloud while pointing. Korean: the private of a service that nearly every man has
    done.
  - What people say, about ten expressions for each language, with the pages they come from: office complaints and
    essays of people on their own boss, pages on manners at work, memoirs of the service, dictionaries for the two old
    sayings. The pages are with the maintainer. Many that would say more (forums, questions and answers) refuse to be
    read by a program: for those only the summary of the search was seen, and the words known from memory are marked so
    there.
  - The second list, from works: 14 lines collected; 6 with two places independent of the work, 3 in Chinese, 1 in
    Japanese, 2 in Korean. Two more turned out to be what people say, with no work behind, and went to the first list;
    six had one place or none and were left.
  - What to stay away from was written down for the maintainer, outside the repository.
- [x] 3.2 Three proposals for each of the eighteen lines and the three barks, with one more for each line of the boss
  and the soldier, which takes the place of one that falls; the filter (steps 3 and 4). Verify: each proposal respects
  every `must` and the `max`, in columns; one of the three has no reference; each was said aloud and searched on the
  web, and one with a doubt that counts was replaced before 3.3.
  - 72 lines, four for each of the eighteen places, and the three barks. In columns, all are under the ideal 40 but one
    (42, `max` 59).
  - Each was searched on the web, by itself or with its neighbour. Nothing that counts at its level was found. The
    search gives little on a whole spoken sentence: "nothing found" says that nothing came up, and no more.
  - Replaced before 3.3: eight lines. Four for want of a second place, three that said what their neighbour says, and
    one whose scene was harsh.
  - In each of the eighteen places at least one line has no reference.
- [x] 3.3 The cold test (design 3): two readers for each language, of different makers, six in all, none on two
  languages and none a checker of group 2. Each gets the lines of the boss and of the soldier with three very famous
  lines and three plain sentences, and in this change two more from works less known; nothing of the dog. Verify: for
  each reader, here, how many famous lines it named and how many plain sentences it gave to a work, and how many of the
  two less known, which decide nothing on the reader; how many lines only one reader, and how many both, called "nobody
  any more"; the ones of "the young" alone were looked for on pages with a date; for each language, how many lines
  entered and how many went out, the ones from works apart; a phase left with fewer than three has new ones, which the
  same readers get in the same way; none of the famous lines, and no work, is named in the repository.
  - Six readers, 32 lines each: 24 of ours, three famous, three plain, two less known. They answered every line.
  - The famous lines: five readers named all three, the first Korean one only one. The plain sentences: nobody gave one
    to a work. The less known, two for each language: the second reader of each language named both; the first ones
    none, and the Japanese one gave both to another work.
  - The first Korean reader is not to be relied on for what a line recalls: the second decided alone.
  - "Nobody any more": one line in Chinese and four in Japanese from one reader only, none from both. None is of "the
    young" alone.
  - Entered and went out, the ones from works in brackets: Chinese 24 (3) and 1 (1), Japanese 24 (1) and none, Korean 24
    (2) and 1 (none). Both went out because they recall one meme. No phase was left with fewer than three.
  - Both came back the same day: neither repeats the words of anything. The maintainer asked whether to recall a meme
    was enough to fall, and it was not what the rule is for. It now looks at the words of a work, and a meme is only
    reported (design 3), in the skill, the brief and here. No other line had gone out by it, so nothing else changes: 72
    of 72 go on.
  - One answer named a kind of person and a meme without saying which comes first. Asked once more: the kind of person,
    and the line is an everyday phrase too, so it is a doubt for the maintainer.
  - Taught: "many people there, or few" was read by two readers, of the same maker, as how many people are in the scene
    | "there" has nothing to hold on to | the brief, in this file's design and in `review-brief.md` | written. It
    changed no outcome: neither of them had named a work for a line of ours.
  - Taught: the readers of one maker named none of the six less known rightly, the others all six | with one maker alone
    a work can go by unseen | the skill already wants two makers | nothing to write.
- [x] 3.4 The same two readers, with their two messages for each character. Verify: each answers for every line and
  every question, asked once more where a doubt is not whole; a line with a doubt that counts at its level is out, noted
  here as "dropped, political echo" and no more; a phase with "none" from both, or with no line left, had one more
  round, then went to the maintainer.
  - Six readers, two messages for each of the three characters. Each answered for every line and every question.
  - No doubt counts at its level, for the boss, the soldier or the dog: nothing is out for this. All the doubts, the
    faint ones too, go to the maintainer in private, with the ones on the drawing of the soldier: one reader had named
    something for the flames without seeing it, so both Chinese readers were shown the drawing, and no doubt counts.
  - The two lines that came back (3.3) went to the same readers of their language after the others, with the same
    questions. In both languages one reader now takes the line in place of the one chosen before.
  - The same choice from both, of the eighteen places: six. Chinese: the boss angry, the soldier tense. Japanese: the
    boss angry, the soldier relaxed. Korean: the boss relaxed and angry. No place had "none".
  - Five lines are a reader's own, three in Chinese and two in Japanese, each made from one of ours with a word or an
    order added. Searched on the web like the others: nothing found against them. The other reader has not seen them.
  - The bark: both readers of each language would write the one that is here, and "Wow." is fine. In Korean one of them
    would double it; single is usual too.
  - Taught: a soldier's word that civilians use, and soldiers do not (the boots), passed the search and was caught by
    one reader | the search says whether a word exists, not who says it | nothing: this is what the two readers are for.
- [x] 3.5 The outcome (step 6): `i18n/themes/zh-CN.json`, `i18n/themes/ja.json` and `i18n/themes/ko.json`, after the
  maintainer's choices, asked in one list that opens as the skill says and has every doubt, the ones of the cold test
  too, and who says each line today. Verify: the unit tests pass; how many lines from works, and how many others, were
  in the list and were chosen is here; each line has the reason of its choice here, and each one that fell its row
  (design 11, point 2); `status <code>` shows no text "not written"; a `fallback` is there only on the maintainer's yes,
  who heard the label and the numbers of the language before and after.
  - The list had 29 lines for the eighteen places, each with its meaning, who says it today, the readers' choice and
    every doubt, and then three more, one of them a line of the list said in another way. Of these 32, 6 came from works
    (five phrases: Chinese 2, Japanese 1, Korean 2), 26 did not.
  - The maintainer doubted one line, the boss relaxed in Japanese: it seemed to answer something nobody had said. The
    readers of the three languages were asked whether such a line stands alone on the card. In all three the one advised
    did not, and another took its place, which both readers of its language call natural there.
  - Chosen: for the boss angry in Japanese the maintainer took the funnier of the two against both readers, who called
    the other safer; for the rest they left the choice to what was collected. Of the eighteen, 5 come from works and 13
    do not.
  - The reasons of the others. Both readers' choice: the boss angry and the soldier tense in Chinese, the soldier
    relaxed in Japanese, the boss relaxed and angry in Korean. Stands alone: the boss relaxed in the other two. Says it
    as a boss does, and leads to the angry line: the boss tense in all three. No doubt on it, and both take it as first
    or second: the soldier relaxed in Chinese. Says that you are missing, not only that you must run: the soldier angry
    in all three. Of his trade, and with a smile: the soldier tense in Japanese, relaxed and tense in Korean.
  - The ones that fell: what went wrong | why | place | written.
    - A line that answers what nobody said, in three languages | it was judged as talk in a meeting, and on the card the
      boss speaks first | `note` of `theme.boss.relaxed` | written.
    - Anybody could say it: the questions on the screen and on the sound, the plain reproaches | the English of that
      phase is such a question | nothing: step 3 already wants the character's voice, and a person chose.
    - Sounds written, or put together: three in Chinese and Japanese for the soldier | short reports are easy to overdo
      | nothing: the readers are there for this.
    - A word civilians use and soldiers do not, in Korean | see 3.4 | nothing.
    - Good, and one was enough: all the others | nothing.
  - No `fallback`: the soldier speaks the language in all three. `status` shows nothing not written. Open labels: 17 in
    Chinese, 19 in Japanese, 18 in Korean; the other languages are as before.
- [x] 3.6 Look at the characters, after telling the user: `boss` and `marine` in the three phases, `shiba` relaxed, in
  the three languages. Verify: each line is whole on its one row; "Wow." stands well beside the bark; the user sees
  them; `holdSeconds` is 0.
  - 21 cards on the real screen, the user told before: every line whole on its one row, the longest too; "Wow." stands
    well beside the bark in the three scripts. The user has the pictures. `holdSeconds` and `demoSeconds` are 0.

## 4. The lists

- [x] 4.1 "To unlock" with the fifteen languages, by code, in `README.md` and `docs/usage.md`; `CHANGELOG.md`, under
  Added: the three beside the twelve, and where the soldier speaks English if that changed; in `docs/usage.md`, that
  Chinese is the simplified one, and with `zh-TW` Ominous stays in English. Verify: `tests/docs.test.mjs` passes;
  `RELEASED_LANGUAGES` is the one of before; no list names a country for Chinese.
  - The three are in the lists, by code and by name, and the line on Chinese is in `docs/usage.md`. With `zh-TW` the
    language looked for is `zh`, which Ominous does not have, so it is English. The soldier's sentence in `CHANGELOG.md`
    stays: he speaks English in Arabic and Urdu only. `tests/docs.test.mjs` passes; `RELEASED_LANGUAGES` is as before.
- [x] 4.2 The short list for a future reader of each language, kept with the maintainer and out of the repository: the
  lines of the characters, the bark and "Wow", and the labels that need a person, from `tools/i18n.mjs texts <code>
  <key>...`. Verify: the user has the three lists; nothing of them is in `git status`.
  - Three lists, kept with the maintainer in a folder git ignores: the lines of the characters, the barks and "Wow", the
    labels that need a person, and the five that nobody has read as they are now (2.8). `git status` shows none of them.

## 5. The trial

- [x] 5.1 The numbers of the trial (design 4), one table for the three languages: lines from works collected, with two
  places found, entered in the cold test, taken out by it, in the maintainer's list, chosen; and the same from the test
  on for the other lines. Verify: the table is here, and every number can be found in the tasks of group 3.
  - The lines from works and the others, all for `theme.boss` the first ones:

    | | Chinese | Japanese | Korean | Together |
    |---|---|---|---|---|
    | From works: collected | - | - | - | 14 |
    | with two places found | 3 | 1 | 2 | 6 |
    | entered in the cold test | 3 | 1 | 2 | 6 |
    | taken out by it, then back | 1 | 0 | 0 | 1 |
    | in the maintainer's list | 2 | 1 | 2 | 5 |
    | chosen | 2 | 1 | 2 | 5 |
    | The others, boss and soldier: entered | 21 | 23 | 22 | 66 |
    | taken out by it, then back | 0 | 0 | 1 | 1 |
    | in the maintainer's list | 8 | 10 | 8 | 26 |
    | chosen | 4 | 5 | 4 | 13 |

  - A phrase said in two ways in the list counts once in the first part. Of the nine places of the boss, five have a line
    from a work and four do not; he had 6 from works and 30 others in the test.
  - The readers, who did not know where a line came from, took one from works in 3 of their 18 first choices for the
    boss, one in six, which is the share such lines had in the test (6 of 36). Asked later which line stands alone,
    they took one in 3 of the 6 answers for the relaxed boss. So these lines are as good as the others, not better.
- [x] 5.2 What the cold test was worth: lines it took out that the web search had passed, and doubts it gave that the
  readers of the character did not; what "who says it today" added: lines it took out, and lines where the maintainer
  says it weighed on the choice. Verify: noted here, with "none" where it is so.
  - Lines it took out that the search had passed: two, and both came back when the rule was put right (3.3). In the end,
    none.
  - Doubts it gave and the readers of the character did not: four, each from one reader only: three lines that recall a
    meme and one that recalls one faintly. The second message asks for the list of `never-evoke.md` only, so nobody
    else would have said them. All four lines are among the chosen ones, and the maintainer had read the doubt on each.
  - Of the 6 lines from works, none was given to its work: two were called a meme, the others a kind of person or an
    everyday phrase, often both. That is what the two places asked for were meant to find.
  - "Who says it today": lines it took out, none. It weighed on one choice, the boss angry in Japanese: the maintainer
    asked how people of each age take the line, heard it, and took it.
- [x] 5.3 The maintainer decides whether the sentence of step 2 of "Character lines" changes, with the two tables and an
  advice; the sentence is written as decided. Verify: the decision and its reason are here; with fewer than five lines
  from works in the test, "no answer" and the sentence as before.
  - Yes, for the boss alone. Films and series may give him a line when it is found said in two places that depend neither
    on each other nor on the work; a name or a catchphrase never. The soldier's rule, no quotation from a film, stays.
  - Why: six lines from works entered the test, enough for an answer; five of the boss's nine places have one, and no
    reader gave any to its work. It is a permission and no duty: such lines were as good as the others, not better, and
    eight of fourteen fell for want of two places.

## 6. What was learned

- [x] 6.1 Gather it: the rows of every task of this change, in one list here, each with the mistake it avoids and its
  one place ("Where a lesson goes", in the guide). Verify: every task of groups 1 to 5 was asked what it taught, and
  "nothing" is written where it is so; no row has an empty cell.
  - Each row: what went wrong | its one place | written, and where it was learned.
    1. Three Japanese signs counted as narrow | the comment beside `width`, in `tests/language-checks.mjs` | written,
       1.1
    2. A Korean line broken between any two letters | the same comment | written, 1.1
    3. A shout in a script without capitals | `note` of `theme` | written, 1.3
    4. Everyday words of the barracks where a country has one army | `note` of `theme.marine` | written, 1.3
    5. A helper started from the writer's session taken for a fresh reader | the skill, "The check" | written in 6.3, 1.4
    6. A turned-down word with a particle glued to it | the guide, "Turned-down words" | written, 1.5
    7. A misspelt attribute that passed every test | `rulesProblems`, in `tests/language-checks.mjs` | written, 1.6
    8. The system's way to address the reader taken for the characters too | the guide, step 1 of "A new language" |
       written, 1.7
    9. Where the calendar choice is made | `disambiguation` of `ui.panel.note.omacalChoice` | written, 2.7
    10. The name of a site taken for its title | `disambiguation` of `ui`, "site" | written, 2.7
    11. A length of time read as an hour | `disambiguation` of `ui.card.countdown.started` | written, 2.7
    12. Seconds counted from the card and not back from the meeting | `note` of `ui.panel.seconds` | written, 2.7
    13. Wordings of one language | its turned-down words | written, 2.7
    14. "Many people there, or few" read as the people in the scene | `review-brief.md` | written, 3.3
    15. A line thrown away because it recalls a meme | the skill, step 5 of "Character lines" | written, 3.3
    16. A line that answers what nobody said | `note` of `theme.boss.relaxed` | written, 3.5
    17. Chinese in its simplified form only | `docs/usage.md` | written, 4.1
    18. Japanese is no longer a trial text | `screen-checks.md` | written, 6.3
    19. How many lines from works have two places, and how the readers take them | this file, 5.1 | written
  - Nothing to write, with the reason under the task: readers of one maker who miss a work (3.3), a soldier's word only
    civilians use (3.4), a correction that parts two labels (2.7), a turned-down word inside the right one (2.7). Tasks
    1.2, 2.1 to 2.6, 3.1, 3.2, 3.6 and 4.2 taught nothing.
- [x] 6.2 The place, from a reader without context (design 11, point 3). Verify: how many places were the same and how
  many not is here, and each difference has its outcome: the lesson moved, the table made clearer, or the reason why
  not; then the user has read the list and decided what goes in, what goes to another change and what is dropped.
  - Eighteen lessons, the nineteen of 6.1 but the one on Japanese as a trial text and the one on Korean lines, with one
    that had nothing to write. The reader had no file and asked for none. A first reader was closed before it answered:
    the program asked whether to trust the folder, and the message was lost.
  - The same place: 12. Another place: 6.
    - A word with a particle glued to it: in the test, for the reader. It stays in the guide, which says how to write it
      down; the test has its own case.
    - Where the calendar choice is made: a `note`. The row of the table said "word" and this is a phrase: now it says
      "word or phrase".
    - A shout without capitals: the screen checks. The row said "how a script looks": now it says how its letters are
      drawn.
    - A meme, and the words of the barracks: `never-evoke.md`. They stay: a meme is not in that list, and that page
      says already that a soldier may talk like one.
    - The soldier's word only civilians use: the turned-down words, or nothing. Nothing: it never was a text.
  - The maintainer read the list: all nineteen go in, nothing to another change, nothing dropped.
- [x] 6.3 Write each in its place, in place of the sentence it corrects where there is one; then read together
  `docs/contributing/translations.md`, `never-evoke.md`, the `ominous-i18n` skill with its briefs, every
  `reference.json`, the parts on the languages of `development.md`, `design.md`, `docs/usage.md`, `docs/glossary.md` and
  `CLAUDE.md`, `screen-checks.md` (its trial texts for a script without spaces have a real language now) and the
  requirements of `interface-language`, with three questions: is a rule said twice; do two places say different things;
  is a sentence no longer true, or of use to nobody. Verify: each line of 6.1 has its file and its section here; its
  main words were searched in all those pages; `status` shows that the notes opened nothing, or the user said yes to
  what they open; the unit tests pass; the length of the guide and of the skill before and after is noted here.
  - Each lesson is in the file and section of 6.1. The main words of each were searched in all those pages.
  - The maintainer asked for a cleanup of the rules, the skill and what is about the characters. Found and put right:
    - **One kind of rule in three attributes.** An English word that can be read in two ways was a `note` or a `must` in twelve texts: Back, Keyboard free, from today,
      Timing, Full, one minute away, Not all, All clear, circle back; and, found by the review, the time of "started %1 ago",
      the seconds of "closing in %2 s", Default. All are
      a `disambiguation` now. The guide says which attribute is for what (rule 3 of "Rules about the rules"), the first
      note of `i18n/reference.json` says that the other meaning is wrong, and the brief of the characters gives the
      readers this attribute too.
    - **Said twice.** What the card is called (`ui.panel` and its section title); "clear before elegant" (now once, under
      `ui.card.link`); three names that the list `names` already keeps; "it wraps on a second line", six times (now once,
      under `ui.panel`); the tooltip's words, which `ui` already rules; "never the misreading to avoid", in the skill (now
      in the guide).
    - **Two places that disagreed.** The note of the false URL said "address", and the one above it "URL and not address":
      written in this change, now "URL". The note of Reset gave back "the value from before the change", and its
      disambiguation the value of the file. The title and the row of the character each sent to the other. The skill had no
      readers for the lines a person wrote, and the guide has them read before the merge: now both say so.
    - **No longer true.** `docs/themes.md` quoted old lines of the shiba and of the boss: a test compares them now. The
      requirement on the names had "Enter" in Italian, while the rule of the text and the text a person read have the key
      of the Italian keyboard: changed in the spec of this change.
    - Left as they are: a rule on two texts with no start in common short of `ui` or `ui.panel` ("does not say random",
      "no preposition that fits only a time", "the subject is the meeting").
  - `status` is the same as before, line by line: nothing was opened. The unit tests pass (1800).
  - Words, before this change and now: `translations.md` 2552 and 2617; the skill 1882 and 2376; its briefs 1117 and 1415;
    the four `reference.json` 7560 and 7651.
- [x] 6.4 The effect, from another reader without context, for each lesson written in a `note`, a `must` or a
  `disambiguation`, the ones of 1.3 too (design 11, point 4). Verify: for each, here, what the right answer is, written
  before asking; the answer with the words of before and with the ones of now; what was written again, and its fresh
  reader. Then the user decides, with the numbers of 6.2 and 6.4, whether the two readers go in the skill.
  - Seven texts, the rules of before and then the ones of now, the right answers written down before. A first reader was
    closed: the first message was lost as in 6.2, and with the second it looked for the earlier answers in the folder of
    this work, the right ones included. The fresh one opened no file.
  - Wrong or in doubt with the words of before, right with the ones of now: where the calendar choice is made; the name
    of the site; the line of the relaxed boss, which said "this matter" before. The countdown was understood before too,
    but the Japanese written for it had the word that reads as an hour; now it has another.
  - Right also without the new words: the seconds of the settings (now it asks for the right unit as well), the shout
    without capitals, the words of the barracks. On the last one the same doubt is there before and after: whether a
    command sounds like one army.
  - None is wrong with the words of now, so none was written again.
  - The maintainer decided: the two readers do not go in the skill. They moved no lesson and had none written again.

## 7. Everything together

- [x] 7.1 `tests/run.sh --unit`, `tools/lint.sh` and the blocks `status`, `language`, `settings`, `preview` and `demo`
  of `tests/live.sh`, after telling the user. Verify: all pass; `openspec validate chinese-japanese-korean --strict`
  passes; `status` shows seventeen languages, `it` and `pt-BR` `read`, the others `open` and not released, and no text
  "not written"; the rows of the fourteen languages of before are the same; `holdSeconds` and `demoSeconds` are 0.
  - Unit tests 1800 of 1800, lint clean. Live, after a restart of the shell: 71 of 71. `status`: seventeen languages, the
    same rows for the fourteen of before, nothing "not written" in the three new ones; `holdSeconds` and `demoSeconds`
    0. The plan is valid.
  - Before the restart one check of `settings` failed each time, "mode professional saves the mode as the switch does".
    The shipped code is the one of the last commit, so it is not of this change: when `state.json` changes from outside
    and the user picks the mode the service wrote last, the mode is used but not written. Reproduced step by step. It is
    left for a change of its own.

## 8. Review

- [x] 8.1 Two reviewers in separate contexts, started together, on the change's own diff: a code review and a security
  review, against `proposal.md`, the spec and `design.md`, against `docs/contributing/security.md`, and against
  `docs/contributing/design.md` graded as that page says ("Grading a copy", "Complexity"). They read the texts of the
  three languages for their form and with the question of `docs/contributing/never-evoke.md`, not for their style, which
  the checkers have read; the code review reads the pages of 6.3 with its three questions, and the proposal, the design,
  the tasks and the docs against "What to write down" of that page, the works and the famous lines included. Who does
  this task applies the level. Verify: the outcome of every finding is noted here, those on Design included; the same
  reviewers read the fixes again until nothing above a nit is left; a finding that needs a decision goes to the user.
  - Security review: no finding. The warnings about a link say the same danger as the English, no button reads as another,
    no hidden character and no personal data, and each `must` taken out or moved is still held elsewhere.
  - Code review, first answer: no blocker, four should-fix and three nits, all true in the files, all closed at the second
    reading.
    - "Many people there" in the skill and in design 3, which two readers had misread: "of that country", as in the brief.
    - Design 3 still had the sentence of step 2 that 5.3 changed: now it says so.
    - The note of "started %1 ago" named the wrong reading: a `disambiguation` now, and two more of the same kind with it.
    - Japanese said "site name" in the panel and "host name" on the card: "host name" in both. The turned-down word holds
      for every label now. Nobody has read the new text: `open`, 20 in Japanese, and in the list for a person.
    - The nits: three comments in the tests.
  - Second answer, two should-fix and a nit: rule 3 of the guide, written in 6.3, was too strict, and to the letter it
    forbade every "not" in a note. Now a note may say what to leave out, and a wrong reading of the English goes in a
    `disambiguation`. "here" and "change from the file" name both readings; the advice on the card's name is in the note.
  - Third answer, two notes of the characters: what AWOL means, and that the relaxed boss does not ask. Neither was a
    wrong reading of the English; both are said in clearer words.
  - Design: nothing found. Never-evoke question: "Nothing of the list" from both, each time. The commands they ran were
    all reads.
