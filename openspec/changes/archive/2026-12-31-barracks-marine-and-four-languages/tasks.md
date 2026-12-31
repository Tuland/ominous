# Tasks

`status` below is `tools/i18n.mjs status`, and the unit tests are `tests/run.sh --unit`.

## 1. The English first

- [x] 1.1 The soldier (design 1): the tense line, the `must` and the notes of `theme.marine` in
  `i18n/themes/reference.json`; `en.json` from the tool; the lines quoted in the row of `docs/themes.md`; in
  `tests/themes.test.mjs` the built-in line where it is quoted, not the made-up captions of a user's theme;
  `CHANGELOG.md`, under Changed. Verify: the unit tests fail before the test file changes and pass after; no note of
  `theme.marine` speaks of shells, enemies or a war film; the lines of the other five languages are the ones of before
  (`git diff`).
- [x] 1.2 "Full tense animation" (design 3): the text, its note and the `where` of its tooltip in
  `i18n/panel/reference.json`; `en.json`; `docs/panel.md`, the row of `docs/configuration.md`, the row and "Retired
  terms" of `docs/glossary.md`; the retired words in `tests/docs.test.mjs`; `tests/panel.test.mjs`; `CHANGELOG.md`,
  under Changed. Verify: the unit tests pass, and "Full tense intro" is only under "Retired terms", in that test, in
  the changelog, in this change and the archived ones, and in the main spec of `bar-panel`, which the archive updates;
  `fullTenseIntro` is written as before everywhere.
- [x] 1.3 `tools/i18n.mjs same-meaning theme.marine.tense ui.panel.row.fullTenseIntro` (design 4), after showing the
  maintainer the two texts beside their translations. Verify: `status --check` passes; `it` and `pt-BR` are `read`, 141
  of 141, and `es`, `fr` and `de` have the counts of before (122, 122 and 123 `checked`).
  Italian and Brazilian Portuguese are done in another way: on 2026-12-31 the maintainer said that a person has read
  every text of the two, so the soldier's line in both and the Italian switch are recorded with `read`, 141 of 141. The
  command ran for the switch in French and German alone, on the maintainer's yes: 122 and 123 `checked`, as before.
- [x] 1.4 The Brazilian switch (design 4): "Animação completa" in `i18n/panel/pt-BR.json`, "intro" in
  `i18n/rejected/pt-BR.json`, then `tools/i18n.mjs read pt-BR ui.panel.row.fullTenseIntro`, since a person who speaks
  the language has read the new words. Verify: the unit tests pass; `pt-BR` is `read`, 141 of 141, and `status --check`
  passes; the label is whole in the panel, scene `more`, with `lang=pt-BR`.
- [x] 1.5 The notes for who writes: `ui.card.link.lookalike` (design 7) and the languages with a single file (design 6);
  in `docs/contributing/translations.md`, what such a language is for (design 8) and how far a character's joke goes
  (design 2). Verify: the unit tests pass; `status` is the one of 1.4, so a note opened nothing; the
  checkers' list, `tools/i18n.mjs texts de`, prints the new note under `ui.card.link.lookalike`.
- [x] 1.6 Finnish as the language Ominous does not have (design 9): `tests/tools.test.mjs`, and in `tests/live.sh` the
  two checks on a missing language and the made-up Danish, which also empties the characters' file of its copy. Verify:
  the unit tests, and `tests/live.sh --only language` after telling the user; both pass now, and again in 6.1 with the
  real Danish in place.
- [x] 1.7 `docs/images/panel-more.png` and `docs/images/panel-strategy.png` (design 10), after asking the user. Verify:
  "Full tense animation" is whole in both and nothing else changed in them; `git status` shows no other picture;
  Omarchy's theme is the one of before, and the plugin's `status` shows `holdSeconds` 0 and `demoSeconds` 0.

## 2. The drafts

Each is the 132 labels of the card and the panel, in the order of the skill (the characters are group 4): how Omarchy
speaks that language first, the common labels first, no evidence before the end.

- [x] 2.1 Danish, `i18n/card/da.json` and `i18n/panel/da.json` (design 6). Verify: the unit tests pass, with none of the
  texts missing in `status da` but the nine lines; the texts about the same thing, read in a row, use one name.
- [x] 2.2 Dutch, the same two files (design 6). Verify: as 2.1; no word used only in the Netherlands or only in Belgium.
- [x] 2.3 Polish, the same two files (design 6). Verify: as 2.1; the three texts with a count read well with 1, 2, 5,
  12, 21 and 22, each in the form that `Intl.PluralRules("pl")` gives; every text with a value reads well with its
  example, with no ending on it; no text gives the reader a gender.
- [x] 2.4 Ukrainian, the same two files (design 6 and 7). Verify: as 2.3, with `Intl.PluralRules("uk")`; no Latin letter
  inside a Ukrainian word and no Cyrillic one inside a name (a search for words that mix the two finds none);
  `ui.card.link.lookalike` says that the letters are not Latin.
  Outcome of 2.1 to 2.4: 132 labels each, the nine lines missing. The German turned-down words were read before the
  Danish and Dutch drafts and not after, against the guide: the checkers know nothing of it, and it is noted for 7.2.
- [x] 2.5 The turned-down words (design 6), then `tools/i18n.mjs measure` for the four, one after the other. Verify:
  `status <code>` says how many common labels are among the most used words; when many are not, the maintainer hears
  which before 3.1.
- [x] 2.6 Look at each language, after telling the user: the panel in `basic`, `more` and `changed`; the card in
  `classic` tense, `marine` angry, a link not recognized, one whose host has a letter outside ASCII, and the notice
  `changed`. Verify: every picture is read with `.claude/skills/ominous-design/screen-checks.md`; nothing is cut or out
  of the frame, the Ukrainian letters are all of one font, and its warning about the host makes sense to who reads
  Cyrillic; what fails is written again before group 3.

Outcome of 2.5: common labels among the most used words, Danish 20 of 21, Dutch 21, Polish 18, Ukrainian 19. Polish
"Przywróć" on Reset says "bring back a copy", which the note of the panel advises against: now "Resetuj", with the texts
about it, and "potwierdź" in the last line of the card; 19 of 21. No word was turned down by anybody yet.
Outcome of 2.6: 32 pictures, nothing cut and nothing out of the frame. The host with foreign letters shows on Join with
their codes, so the Ukrainian warning has its proof beside it.

## 3. The check

- [x] 3.1 The first check: for each language two checkers of different makers, eight in all and none on two languages,
  in separate contexts, with the brief as it is; the first of the two reads the blind list before. Verify: each says it
  has read 132 labels; `tools/i18n.mjs checked <code> --contested` records the first answers of the four languages
  before any correction.
  Outcome. Each of the eight read 132 labels; one had first counted 133, and corrected it when asked. Contested by at
  least one of the two, recorded before any correction: 2 in Danish, 9 in Dutch, 10 in Polish, 12 in Ukrainian. No
  doubt for `never-evoke.md` counted: each came after something else, for few people.
- [x] 3.2 The question of step 4 of "The check" on every objection, then the contested labels of the four side by side
  (design 5), then the corrections, the turned-down words and the notes. Verify: every contested label has an outcome
  here with its reason (for `never-evoke.md`, "political echo" and no more); what came back in one language of each pair
  is named; a change of the English was asked to the maintainer first; the unit tests pass; the labels whose length
  changed are looked at again.
  Outcome. Asked what supports each objection, the checkers withdrew nine (Dutch 3, Polish 1, Ukrainian 5, all on the
  agreement of the notices): those labels stay as they were. The others are corrected, and the words left behind are
  in `i18n/rejected/`. Side by side:
  - in both pairs, the tooltip of the Join hosts said that "joining is selected", which reads as a ticked box or as
    taking part in the alert: its note now says that it is a button;
  - in both pairs, "previous screen" on Back is the usual phrase for the previous page of an app: the note now says when
    to write "monitor". Polish says "monitor" everywhere;
  - in Danish and Dutch, "from here in the file" put two places in a row: the tooltip of Open config has a note;
  - in one language only: words left hanging without what they govern (Polish "Picked from", the age of the
    calendar file and the seconds in Ukrainian), and a Dutch "again" that means "say it again".
  Three texts are not the checker's words: "Inny monitor" (the longer one did not fit the last line of the card), the
  Polish Join hosts, and the age of the file in Ukrainian, which now says "exported", as its tooltip does. The English
  did not change.
- [x] 3.3 The second check: the same checkers, the whole corrected list, the same question, recorded. Verify: in `status
  <code>` every label is `checked` but the ones that need a person and the ones still contested, each named to the
  maintainer with both reasons; no third round.
  Outcome. Each of the eight read 132 labels again. Contested: 1 in Danish, 1 in Dutch, 3 in Polish, 4 in Ukrainian;
  asked again, the checkers withdrew four, the Dutch one among them. The five left are recorded, then corrected, so they
  are `open` and nobody has read them since. No third round. For the maintainer, what one reader said and the other did
  not:
  - `ui.card.button.back`, Danish: "previous screen" is also the previous page of an app. Now "Flyt tilbage" (move
    back);
  - `ui.panel.tip.openConfig`, Polish and Ukrainian: which setting, and where "here" is. Now the panel is named;
  - `ui.panel.ask.save`, Polish: a verb that seems cut short. One word more;
  - `ui.panel.file.today`, Ukrainian: "today's" alone. Now "exported today", as beside it.
  The labels whose length changed were looked at again, in the panel and on the card: all whole.

## 4. What the characters say

- [x] 4.1 For each language, the type of the boss and of the soldier in barracks, and what such people say (steps 1 and
  2 of "Character lines"). Verify: noted here, one sentence for each type and about ten expressions with their sources;
  what to stay away from is told to the maintainer, in private.
  Outcome. Found by searches and by reading the pages; the expressions give the tone. Where a line of ours was found
  nowhere, the readers judge it.
  - Danish. Boss: listens to everybody, and nothing follows. "Jeg hører, hvad du siger", "Det skal vi kigge ind i"
    (djoefbladet.dk, the readers' vote); "ja-hatten", "Vi lægger sporene, mens vi kører" (dr.dk); "Hallo, kan I høre
    mig?" (dr.dk). Soldier: the guard who thinks of the inspection of his room. "Alt vel", the report of a guard, "på
    mærkerne", "Hvor bliver du af!", "syvsover", "dovenlars" (ordnet.dk); "stueeftersyn" (forsvaret.dk, a conscript's
    diary).
  - Dutch. Boss: takes everything "with him" and parks it. "We nemen het mee", "Het moet nog even landen", "We komen
    hier later op terug", "We parkeren dit even" (ebcamsterdam.nl, onzetaal.nl). Soldier: the guard
    of the years of military service, understood in Flanders too. "corvee" (militairespectator.nl), the inspection of
    the room with a finger for the dust (nos.nl), "luilak", "slaapkop" (kaikki.org).
  - Polish. Boss: the corporate one, everything for yesterday. "na wczoraj" (businessinsider.com.pl), "jesteśmy w
    kontakcie" (sjp.pwn.pl), "Słychać mnie?" (xyz.pl). Soldier: the corporal who hurries everybody. "ruchy, ruchy!"
    (wsjp.pl, whose example is a sergeant with recruits); "obibok", "śpioch", "maruda" (sjp.pwn.pl); "ani żywej duszy"
    (wsjp.pl).
  - Ukrainian. Boss: makes little of the work of others. "на вчора" (dou.ua), "Та тут роботи на п’ять хвилин"
    (work.ua), "Повернемося до цього згодом" (dou.ua). Soldier: routine alone, the wake-up, the kitchen, the buttons,
    the superiors. "підйом", "сонько", "ледар", "наряд" (goroh.pp.ua); "Де ти ходиш?" (osvita.ua).
  - To stay away from: told to the maintainer in private; here, "political echo" and no more.
- [x] 4.2 Three proposals for each of the six lines of a language, and the bark; the filter (steps 3 and 4). Verify:
  each proposal respects every `must`, the new one of the soldier included, and the `max`; one of the three has no
  reference; each was said aloud and searched on the web, and one with a doubt that counts was replaced before 4.3.
  Outcome. Six lines with three ideas for each language, all within 59 characters, and the bark: Vov, Woef, Hau, Гав.
  Each was searched, the replacements too; a search that finds nothing proves little, so the readers are asked the same
  question. Replaced before anybody read them: six dropped, political echo (Danish 1, Dutch 1, Polish 2, Ukrainian 2);
  one that is the title of a Flemish series; the others because nobody says them so. In one language the scene had to be
  narrower: the soldier speaks only of superiors, buttons and the kitchen.
- [x] 4.3 Two readers for each language, eight in all, none on two languages and none a checker of group 3, with their
  brief (step 5). Verify: each answers for every line and every question, asked once more where a doubt is not whole; a
  line with a doubt that counts at its level is out, noted here as "dropped, political echo" and no more; "none" from
  both had one more round.
  Outcome. Eight new readers, two messages for each character; all answered on every line and every question. Four
  lines dropped, political echo, all of the Ukrainian soldier; no other doubt counted. The same line from both: 6 of
  24 (the three of the Dutch soldier, one each for the Danish and the Polish soldier and the Ukrainian boss). Nobody
  answered "none". Eleven of the other choices are lines written by a reader; what is new in the ones advised to the
  maintainer was searched on the web, and nothing against them came out. The four barks are the usual ones, and "Wow"
  means nothing improper.
- [x] 4.4 The outcome (step 6): `i18n/themes/da.json`, `nl.json`, `pl.json` and `uk.json`, after the maintainer's
  choices, asked in one list. Verify: the unit tests pass; each line has the reason of its choice here; `status <code>`
  shows no text "not written".
  Outcome. The maintainer chose the 18 lines on which the readers differed. The reason of each line, Danish, Dutch,
  Polish, Ukrainian:

  | Line | da | nl | pl | uk |
  |---|---|---|---|---|
  | marine, relaxed | the guard's report | both readers | shorter, "for now" | the only one left; fears superiors |
  | marine, tense | both readers | both readers | both readers | an order before an inspection |
  | marine, angry | everyday, no rank | both readers | the barracks word for AWOL | closes the story of the superiors |
  | boss, relaxed | a worn-out office phrase | the usual form | nobody walks back | belittles the work, funnier |
  | boss, tense | he loses his calm | heard in every call | heard in every call | heard in every call |
  | boss, angry | clear that the reader is late | what a boss says | said aloud, not a caption | both readers |

  Written by a reader: `da` boss angry, `nl` boss relaxed, `pl` marine relaxed and boss angry, `uk` marine angry.
  Shortened after a reader's remark: `pl` marine angry (without the rank, which has a gender) and boss relaxed. The
  Polish boss, angry, speaks to a man: the note allows the generic form when only that one sounds natural, and both
  readers found the neutral one stiff. The relaxed lines of the boss put off or belittle, in a statement, with no hurry
  in them; the Ukrainian one names five minutes of work, which the countdown above it does not contradict: by default
  the card opens a minute before the start. `status` shows no text "not written" in the four languages.
- [x] 4.5 Look at the characters in the four languages, after telling the user: `marine` and `boss` in the three phases,
  `shiba` relaxed. Verify: each line is whole on its one row, with no "…" at the end, and the user sees them.
  Outcome. 28 cards: every line whole on its row, the longest 45 characters of 59. Sent to the user.

## 5. The lists

- [x] 5.1 "To unlock" with the seven languages, by code, in `README.md` and `docs/usage.md`; `CHANGELOG.md`, under
  Added: the four beside Spanish, French and German. Verify: `tests/docs.test.mjs` passes; `RELEASED_LANGUAGES` is the
  one of before.

## 6. Everything together

- [x] 6.1 `tests/run.sh --unit`, `tools/lint.sh` and the blocks `language`, `preview` and `demo` of `tests/live.sh`,
  after telling the user. Verify: all pass; `openspec validate barracks-marine-and-four-languages --strict` passes;
  `status` shows nine languages, `it` and `pt-BR` `read`, the other seven `open` and not released, with no text
  missing.
  Outcome. Unit tests 1746 of 1746, art and lint clean; live 53 of 53 in the three blocks, with nothing held and no demo
  left; `--strict` valid; `status` as asked, with no text missing in the nine languages.

## 7. Review

- [x] 7.1 Two reviewers in separate contexts, started together, on the change's own diff: a code review and a security
  review, against `proposal.md`, the specs and `design.md`, against `docs/contributing/security.md`, and against
  `docs/contributing/design.md` graded as that page says. They read the texts of the four languages for their form and
  with the question of `docs/contributing/never-evoke.md`, not for their style, which the checkers have read; the
  English line and the new notes too. Who does this task applies the level. Verify: the outcome of every finding is
  noted here, those on Design included; the same reviewers read the fixes again until nothing above a nit is left; a
  finding that needs a decision goes to the user.
  Outcome. Both read the whole diff and the texts of the four languages; no blocker, no finding on security, none on
  Design, and on the question nothing that counts at its level.
  - Both, should-fix: the Ukrainian notices do not agree with the feminine word for the meeting, as their `must` asks.
    Withdrawn on the texts by both, after reading Omarchy's own Ukrainian, which says a finished action in the same
    form, without a subject. One of the two would widen the `must`: for the maintainer, in 7.2.
  - Both, should-fix, on the five changes of 7.2: a wider `must` opens its texts in every language, by the guide. The
    `must` is the one of before again, and the `note` beside it says what Ukrainian does. One of the two finds the note in
    keeping with the `must`, the other still a little looser than its words. The maintainer keeps the note.
  - Code, nit: the proposal and design 4 said that `same-meaning` closed the two English texts everywhere. Corrected as
    1.3 tells it, and read again by the same reviewer: resolved.
- [x] 7.2 What the four languages taught: the English texts, notes and steps that went wrong, and what the next writer
  should find in their place. Verify: the user has read the list and decided what goes in the notes, the guide or the
  skill, here or in another change.
  Outcome. The maintainer read the list and wants all five here:
  - the `must` of the notices asks for an agreement; Ukrainian has a form with none, and one checker (withdrawn, 3.2)
    and two reviewers stopped there. The `note` now says so. The `must` stays: a wider one would open the notices in
    every language, the two released ones too, for a text that breaks nothing;
  - the `note` of the soldier's relaxed line gave a scene that drew doubts in all four languages: now it is "no superior
    in sight";
  - skill, step 6: the list for the maintainer opens by saying that its lines are all new and one stays for each place;
  - skill, step 6: it says which lines were shortened after the readers, who have not seen them so (two in Polish);
  - skill, step 2: search in the language itself, and deeper before writing "not found".
  Nothing to change for the German words read before the Danish and Dutch drafts (2.4): the skill has the right order,
  and this time it was not followed.
