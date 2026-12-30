# Tasks

## 1. The evidence

- [x] 1.1 In `tools/i18n.mjs`: `plain`, `tally` and `measure <code>` (design 1 and 2), with the usage line and
  the header. Verify, in `tests/i18n-folder.test.mjs`, with a made-up `fetch` and no wait:
  - what is asked: the address of design 2 for "dismiss", "MEETING" and "Next monitor"; `pt_BR`; redirects
    refused; no label with a name, a value, a line break or a fourth word;
  - what is written: today's date; two spellings of one word added together, the sum of the rows kept as
    `sources`, three translations at most, equals in alphabetical order; a row left out for a control
    character, a text too long, empty or not a text, a wrong count, another source;
  - what fails, with the label named and the old file unchanged: a 429 three times, no answer within the
    time, an answer over the size, one that is not JSON, one that is not a list; a 429 once and then an
    answer is not a failure;
  - what is refused before any question: an unknown code, and `../card/it`.
  `tests/run.sh --no-writes` still passes.
  Done: 13 tests; the answers are read in parts, so one over the size is never held whole.
- [x] 1.2 Run `measure` for `it` and `pt-BR`. Verify: both files are there, and the number of labels in
  each is written here; a new test in `tests/i18n.test.mjs` holds every evidence file of the repository to
  what `tally` accepts (three translations at most, valid counts that add up to no more than `sources`, no
  hidden character, a date); the entries where our word is not among the three are listed here.
  Done, 2026-12-30: 55 questions for the 60 labels (some share their English); 42 labels with an answer in
  `it` (38 entries), 41 in `pt-BR` (37). Ours is not among the three in 15 for `it`:
  `card.headline.started`, `card.mode.playful`, `card.button.back`, `card.key.enter`, `card.test.place`,
  `panel.file.unknownAge`, `panel.section.character`, `panel.section.timing`, `panel.section.card`,
  `panel.row.dim`, `panel.value.allCalendars`, `panel.choice.characters`, `panel.choice.strategies`,
  `panel.choice.theme`, `panel.button.resetSettings`; in 13 for `pt-BR`: the same without
  `card.key.enter`, `card.test.place`, `panel.section.timing` and `panel.button.resetSettings`, and with
  `card.button.dismiss` and `card.hint.dismiss`.
- [x] 1.3 Docs: the evidence in `docs/contributing/translations.md` (what it is, the command, when to run
  it again: a new language, and a short label whose English changed), the Layout rows of
  `docs/contributing/development.md`, and the "Translations" row of `docs/contributing/security.md` (a
  source outside the project, by hand, what `tally` refuses, never read by the plugin, though it is in
  `i18n/`). Verify: `tests/docs.test.mjs` passes, and the documented command runs as written.
  Done.

## 2. The weight and the status

- [x] 2.1 The mark `"calculable": false` on the keys of design 4. Verify: a test names the marked keys, and
  that a mark holds for the keys below; `tools/i18n.mjs --check` finds every `en.json` unchanged.
  Done: nine keys.
- [x] 2.2 `WEIGHTS`, the weight of a text (design 3) and the status of a language (design 7). Verify, on
  copies of `i18n/`: one test for each scenario of "The weight of a text" and "The status of a language" in
  the spec that needs no check by reviewers, with a label just under and just at each threshold; on the real
  files, the labels of weight 0.8 or more are listed here, and a difference from the 17 of design 3 is
  explained by the evidence of 1.2.
  Done. At 0.8 or more, 18 in each language: the 8 declared; in both `card.mode.playful`,
  `card.button.back`, `card.hint.dismiss`, `panel.section.character`, `panel.section.timing`,
  `panel.section.card`, `panel.choice.characters`, `panel.choice.theme`, `panel.button.resetSettings` (the
  9 measured of design 3); and one more from its own evidence, `card.key.enter` in `it` ("Enter", where
  projects write "invio") and `card.test.previewCalendar` in `pt-BR`.
- [x] 2.3 `status` prints the status, the lines read, the share of the labels' weight, how many common
  labels are among the three most used translations (or that there is no evidence), and the texts to read
  with their weight, the heaviest first. Verify: a test on the text it builds, for a language with and
  without evidence; run on the real files, `it` and `pt-BR` are `reviewed` with 9 of 9 lines and 100%.
  Done: `it` and `pt-BR` are `reviewed`, 9 of 9 lines, 100%, 20 of 20 common labels.
- [x] 2.4 `i18n/status.json`, `status --record`, `status <key>...` and the line that names a change with
  its reason (design 15). Verify, in `tests/i18n-folder.test.mjs`, on copies: one test for each scenario
  of "A change of status is never silent"; the line comes from `reviewed`, `valid`, `reread`, `measure`
  and the script with no arguments, up and down, and for a change caused by a mark; only `--record`
  writes; an unknown key is refused. In `tests/i18n.test.mjs`: the record is the computed status, or the
  test fails with those lines. On the real files: the record says `reviewed` for `it` and `pt-BR`; after
  an edit of `ui.card.button.join` in its reference the test fails and names both, and passes again once
  the edit is undone.
  Done. After the edit of `ui.card.button.join` the test failed and named both languages; undone, it
  passed.
- [x] 2.5 Docs: the weight, the mark with its three reasons, the three statuses and the record of the
  status in `docs/contributing/translations.md`, naming `WEIGHTS` for the numbers and correcting "no test
  or release waits for it"; the Layout rows of `i18n/` and `tools/i18n.mjs` in
  `docs/contributing/development.md`; the rule for the agent in `CLAUDE.md` (design 15). Verify:
  `tests/docs.test.mjs` passes; the rule is written in one place.
  Done.

## 3. The check by two reviewers

- [x] 3.1 `checked <code> [<key>...]` (design 6), and its part in the weight and the status. Verify, on
  copies of `i18n/`: one test for each scenario of "A check by two reviewers" that is not about the list
  (3.2), and for those of "The status of a language" that need a check, 26 and 27 contested of 132
  included, also with a label added later; one test that follows a language from `ai` to `partial` through
  a check, a correction, a second check and a person's reading, and back to `ai` when a heavy text
  changes; a key that is not a label, or an unknown language, refused with nothing written; `checked`
  prints the change of status it causes and leaves `i18n/status.json` as it is; `problems()` of
  `tests/language-checks.mjs` names a check of a text that is gone, proven by a case in
  `tests/i18n-folder.test.mjs`.
  Done.
- [x] 3.2 `texts <code> [--blind]` (design 11). Verify, on copies of `i18n/`, the scenarios "The list to
  check" and "Reading without the English": each label has the fields of the spec, and each shared entry
  is printed once, before its first label; after a correction only the changed labels are there. With
  `--blind`: a label whose English has four words, one with a mark, one with a line break, one with plural
  forms (all shown) and a short one written again are in, any other short one is not; each has `where`; no
  key, no English, no `when` and no mark left as `%1`. An unknown language is refused.
  Done.
- [x] 3.3 In `status`, the labels a person changed after the reviewers (design 12). Verify, on copies: 3
  changed of 20; a label contested, written again, passed by a second check, then changed by a person is
  counted, and is left out when its English changes after the check, and after the person's reading;
  `checked` leaves alone the labels a person has read; no line when there is nothing to count.
  Done.
- [x] 3.4 `.claude/skills/ominous-i18n/review-brief.md` (design 11), and in `SKILL.md`: the common labels
  first, then `measure`, `status`, the whole draft, the two reviewers with the brief, one of them blind
  first, a second check of what changed, the contested texts to a person, the case over the limit. "An
  agent's review records nothing" becomes "nothing in `i18n/reviews/`"; step 2 of "Labels" asks for two
  readers. In `docs/contributing/translations.md`: "Add a language" from the first draft to the status,
  where the draft lives and when it may reach `main` (design 14), and the check with its strict rule (two
  reviewers of different makers, or none). No page names a product. Verify: `tests/docs.test.mjs` passes;
  a rule written in the guide is not copied in the skill.
  Done.

## 4. What was learned

- [x] 4.1 `i18n/rejected/<code>.json` and its check in `problems()` (design 13). Verify, in
  `tests/i18n-folder.test.mjs`: one test for each scenario of "Rejected words"; in `tests/i18n.test.mjs`,
  every file there is well written (a known key or start of keys, a word or a phrase, a reason, `person` or
  `reviewers`).
  Done. `Intl.Segmenter` is in `hasWords` of `tests/language-checks.mjs`.
- [x] 4.2 The entries for `it` and `pt-BR` from the archived changes and the working notes, and for `fil`
  from the reasons of the reviewers, with `reviewers`. Verify: the entries are listed here, the user has
  read them, no shipped text fails, and no entry has a name or other personal data.
  Done, and read by the user on 2026-12-30. By the reviewers: all of `fil`, "a rotazione" and
  "revezamento"; by a person: the others. Two more from the user's own decisions in the working notes,
  added after that reading: "configurazioni" and "restaurar" under `ui.panel`. No shipped text fails, nor
  does the Filipino draft; no name or other personal data. `it`: `ui.card.mode.playful` "divertente",
  "scherzoso"; `ui.card.button.nextMonitor` "schermo successivo", "prox", "succ"; `ui.card.link.lookalike`
  "potrebbe essere falso"; `ui.panel.section.character` "aspetto"; `ui.panel.seconds.appears` "appare";
  `ui.panel.choice.strategies` "casuale", "a rotazione"; `theme.marine.angry` "diserzione", "abbandono di
  posto", "soldato"; `theme.boss` "briffare". `pt-BR`: `ui.panel.unsaved` "alterações";
  `ui.panel.section.character` "aparência"; `ui.panel.seconds.appears` "aparece";
  `ui.panel.choice.strategies` "aleatório", "revezamento"; `ui.panel.result` "limpar";
  `theme.marine.tense` "a caminho"; `theme.marine.angry` "deserção", "soldado"; `theme.boss` "alinha",
  "follow-up", "meta". `fil`: `ui.card.field.end` "katapusan"; `ui.card.notice.quiet` "naka-mute";
  `ui.card.notice.closing` "sa %2"; `ui.card.button.back` "dito"; `ui.panel.file.today` "mula ngayong
  araw"; `ui.panel.unsaved` "i-save sa"; `ui.panel.section.timing` "tiyempo"; `ui.panel.choice.characters`
  "iisa lang"; `ui.panel.tip.mode` "napapalitan ito ng m"; `ui.panel.tip.playful` "paraan";
  `ui.panel.tip.test` "isang minuto na lang"; `ui.panel.result` "na-clear";
  `ui.panel.result.resetUncleared` "hindi na-reset lahat".
- [x] 4.3 The seven notes of design 13 in the `reference.json` files. Verify: `tools/i18n.mjs --check`
  finds every `en.json` unchanged, `status` still says `reviewed` for `it` and `pt-BR`, and no shipped
  text goes against a new note.
  Done.
- [x] 4.4 Docs: in `docs/contributing/translations.md`, the rejected words, where a lesson goes, and "Add
  a text" (design 14); in the skill, the words of the language before writing, those of a near language
  after the draft, and "An English text" that points to "Add a text" and says when to run `measure` again;
  the Layout rows, the "Translations" row of the security map, and the exception in `CLAUDE.md`. Verify:
  `tests/docs.test.mjs` passes; following "Add a text" with a made-up label on a copy of `i18n/` ends with
  no problem found and with the label named by `status`.
  Done: "Add a text" followed on a copy with a made-up label ended with no problem in the three languages
  and the label named by `status`.

## 5. Whole run

- [x] 5.1 `mise exec -- tests/run.sh --unit`. Verify: it passes, and `git status` shows no change to a
  file the plugin reads (`*.qml`, `components/`, `logic/`, `view/`, `themes/`, and `en.json` and
  `<code>.json` of `i18n/card/`, `i18n/panel/` and `i18n/themes/`), so no live run and no pictures are
  needed.
  Done: unit 1639/1639 after the fixes of the Review, lint clean; no file the plugin reads has changed.

## 6. Review

- [x] 6.1 Two reviewers in separate contexts, one for the code and one for security, on the whole diff, as
  `rules.tasks` in `openspec/config.yaml` says. The code review reads it against the proposal, the spec, this
  design and `docs/contributing/design.md` ("Grading a copy", "Complexity"); the security review against
  `docs/contributing/security.md`, above all what `measure` accepts from outside. Fix what holds, ask the same
  reviewers to check again, and take decisions to the user. Verify: no blocker or should-fix is left; the
  outcome of every finding, and of every Design finding by name, is written here; the unit tests pass after
  the last fix.
  Done, 2026-12-30: two rounds each, no blocker, no should-fix left; unit 1639/1639 after the last fix.
  Code, 4 should-fix and 2 nits, all fixed: the guide's `checked` and `texts` examples had nothing to
  check in Italian; the guide did not say to record the second check; no test noticed a list without
  `when`, nor a `checked` that does not print the change of status (each proven by removing it: a test now
  fails); the brief said that every label has a `when`.
  Security, 3 should-fix, all fixed: a first check without its counts, and an entry without `contested`,
  passed as good; the rejected words had no longest length and no refusal of control characters. Seven
  nits: fixed for the evidence's keys, the inherited keys of `status.json` and what the map says of a
  record written by hand; the limit of 64 KiB is a test on the records, and `readJson` still reads a
  larger one whole, since only a contributor's own tools do. Answered, and the answer held: an answer is
  refused over 256 KiB, though its last part may be larger in memory (the map now says so); the form of a
  language's code is a test; the keys of the evidence are our own labels.
  Design findings: none from the reviewers. Before the review, the additions to `problems` in
  `tests/language-checks.mjs` were moved to functions of their own: it was listed with 27 branches, and
  has 26.
