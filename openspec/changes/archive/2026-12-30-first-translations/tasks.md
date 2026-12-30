# Tasks

The groups go in order, each finished before the next begins.

## 1. English texts to `i18n/`, every string the same

- [x] 1.1 Create `i18n/reference.json` and `i18n/{card,panel,themes}/reference.json` from the drafts,
  with the English exactly as it is now in `TEXTS` and in `tools/draw-themes.py`, and `names` in the
  common one; `tools/i18n.mjs` writes each `en.json`, `--check` compares, and gives the texts object for
  a language (design, decisions 1 and 2); `tests/helpers.mjs` exports `T`. Verify: the generated files
  hold the same keys and strings as `TEXTS` and the nine captions of `00cd96e`, compared by a script;
  the new test on stale files fails with one letter changed in an `en.json`.
- [x] 1.2 `components/Texts.qml`, and the parameter on every function of `view/card.mjs` and
  `view/panel.mjs` that gives a text; `view/texts.mjs` loses `TEXTS` and the choice of the plural form;
  `Service.qml`, `Alert.qml` and `BarWidget.qml` make the object and pass it on; weekdays come from it.
  The rules of `tests/view.test.mjs` and `tests/docs.test.mjs` read the generated files. Verify: the
  unit tests pass with only the argument added and no expected text changed; new ones cover a weekday
  for each of the seven days and the counts 0, 1 and 2; the test "every key used exists, every key is
  used" fails with an unknown key, an unused key and a character's line removed; lint is clean.
- [x] 1.3 The block `language` of `tests/live.sh`, offscreen in its own process (design, decision 8),
  with English and a language Ominous lacks for now. Verify: it finds a text of each area, a count, a
  weekday and the empty answer for an unknown key; it fails with a folder's name changed in `Texts.qml`;
  the session's `status` and language are the same before and after.
- [x] 1.4 Docs and rules for where a text lives: `docs/contributing/design.md` (the strong rule on
  texts, "Architecture"), `docs/contributing/development.md` (Layout, the exception on newer APIs with
  its reason), `CLAUDE.md`, `openspec/config.yaml`; `README.md` "Requirements" says Omarchy 4.5 or
  later, with its line under "Changed" in the changelog. Verify: the docs tests pass; a new check on the
  README's requirement fails without it.

## 2. The characters' lines

- [x] 2.1 Move `PHASES`, `isCharacterName` and its limit to `logic/config.mjs`; add `captions` to
  `CONFIG_FIELDS` and to the list of checks in `checkConfig`, with `checkCaptions` (design, decision 3);
  update the imports and the list of types in `tests/style.test.mjs`; regenerate the example and the
  schema. Verify: unit tests for each scenario of `configuration`, "Captions in the config file", for a
  name such as `__proto__`, a line of 200 characters and one with a direction override, for more names
  than the limit, and for `set captions` refused; `save` keeps the key as the file has it.
- [x] 2.2 `withCaptions`, `characterLines` and `shownTheme`, joined in `ThemeSlot`; the `caption` lines
  leave `tools/draw-themes.py` and, through it, `themes/*.json`; `tools/still-payload.mjs` gives the
  lines of the language it is told; the checks of `tests/themes.test.mjs` on the shipped captions read
  `characterLines` instead of the theme files. Verify: the unit tests and the art check pass; unit tests
  for each scenario of `alert-themes`, "Where a caption comes from", with a theme in professional mode
  too; `git diff` of the theme files shows only `caption` lines; with English, the still payload of each
  character and phase equals the one of `00cd96e`.
- [x] 2.3 The limit on a character's name, as a test over the shipped characters, and as a rule in the
  `ominous-theme` skill, whose "Captions" part now points to `i18n/themes/`. Verify: the test fails with
  a folder of 13 letters under `tools/art/`, then removed.
- [x] 2.4 Docs: `captions` in `docs/configuration.md`, "Change a phrase" in `docs/themes.md`, the rule
  by name in `docs/custom-themes.md`, "Caption" in `docs/glossary.md`; in the changelog `captions` under
  "Added", and under "Changed" what to do with a file that has one of our names. Verify: the docs tests
  pass, and the example in each page gives no `ignoredValues` when it is parsed.

## 3. English corrections

- [x] 3.1 The seven texts of design, decision 4, with the table that ties a text to the controls it
  names; the drafts change with them. Verify: `tests/panel.test.mjs`, `tests/hosts.test.mjs` and
  `tests/view.test.mjs` hold the new texts; the test on the table fails with an entry removed, and a
  button renamed in the reference changes the sentences that name it.
- [x] 3.2 The same words in `docs/panel.md`, `docs/configuration.md`, `docs/usage.md` and
  `docs/glossary.md` where they quote a changed text; WORDS-07 and the second fix of WORDS-03 in
  `screen-checks.md` of the `ominous-design` skill; the changelog. Verify: a search for each old text in
  `README.md`, `docs/`, `view/`, `components/`, `i18n/`, `tests/`, `.claude/skills/ominous-*` and the
  changelog's Unreleased section finds nothing.

## 4. Italian and Brazilian Portuguese

- [x] 4.1 `tests/i18n.test.mjs` with every check of design, decision 5; the tests that write a temporary
  folder (these and 4.3's) go in a file of their own, named in `WRITING_TESTS` of `tests/run.sh`.
  Verify: each check fails on a wrong language made on purpose in a temporary folder (a key missing, a
  mark lost, a plural form missing, a name translated, a label too long, a group too long, a direction
  override, a file over 64 KiB); `tests/run.sh --no-writes` passes.
- [x] 4.2 Add `it.json` and `pt-BR.json` to the three areas, from the drafts with the changes of group 3
  and "Enter" for the key in Italian. Verify: 4.1 passes; a script shows that every text equals the
  draft but the ones this change rewrites, listed one by one for the user.
- [x] 4.3 The review commands of `tools/i18n.mjs` (design, decision 6), and the two records, with the
  dates the texts were read. Verify: unit tests for new, changed, `valid` and `reread`, on a temporary
  folder; `status` reports nothing to read for both languages.
- [x] 4.4 `docs/contributing/translations.md`: how to add or correct a language, the four rules on the
  rules, `must` and `note`, the review commands; and the `ominous-i18n` skill with the steps for labels,
  for character lines and for asking a review, which states no rule of its own. Verify: the docs tests
  cover the new page and skill; every command they show runs as written.
- [x] 4.5 For users: the languages, what stays in English and that there is no setting, in `README.md`
  and `docs/usage.md`; the changelog under "Added". Verify: the docs tests pass, and a test ties the
  languages the README names to the files in `i18n/`.
- [x] 4.6 Complete the block `language` with Italian, Brazilian Portuguese, Danish and a broken Italian
  file. Verify: it passes, with "mar" and "ter." for Tuesday, English for Danish and for the broken
  area.
- [x] 4.7 `docs/contributing/security.md` and the shipped files of the `ominous-release` skill, as in
  design, decision 9. Verify: every shipped path has its row, checked by the existing test or by a
  search written here with its output.

## 5. On the real card and panel

- [x] 5.1 `tools/capture.sh` reads Omarchy's language, from `OMARCHY_LANGUAGE_FILE` when it is set, as
  the shell does; `make-doc-images.sh` (`cards`, `panels`) and `make-preview.sh` stop unless it is
  English, before holding alerts; `shoot-card.sh` passes it on. Verify: with `OMARCHY_LANGUAGE_FILE`
  naming a temporary file that says `it`, both scripts write nothing, hold nothing and say why, whatever
  the user's language is; unit tests on the function with no file, a wrong code and `it`.
- [x] 5.2 In Italian, after telling the user (alerts are held): restart the shell, run `mise exec --
  tests/run.sh --live`, and take shots of the card in each phase, with the longest changed notice, with
  an unknown host and with a host that imitates another, and of the four panel scenes. Verify: the live
  checks pass, the journal has no new QML warning, and the shots pass `screen-checks.md`; `status` shows
  `holdSeconds` 0 and `demoSeconds` 0 at the end.
- [x] 5.3 In Brazilian Portuguese, after the user agrees to the change of language, which restarts the
  shell: the same shots, `omarchy-shell ominous save` still in English, and the menu of characters by
  hand. Verify: as 5.2; the user looks at the shots of both languages.
  Done: the user looked at the pictures of both languages and at the menu of characters. Their
  corrections are listed under 6.1; the Italian pictures were taken again after them.
- [x] 5.4 In English, under the Omarchy theme `ethereal`: regenerate the pictures of `docs/images/` that
  show a changed text. Then put the user's language and theme back. Verify: `git status` shows only the
  pictures expected, listed here; `omarchy language` and the theme are the ones found at the start.
  Changed: `docs/images/panel-basic.png` and `docs/images/panel-changed.png` (the quoted names); the
  other four came out the same but for less than three pixels, and were left as they were.

## 6. Review

- [x] 6.1 Two reviewers in separate contexts, one for the code and one for security, on the whole diff,
  as `rules.tasks` in `openspec/config.yaml` says. The code review reads it against the proposal, the
  specs, this design and `docs/contributing/design.md` ("Grading a copy", "Complexity"); the security
  review against `docs/contributing/security.md`. Fix what holds, ask the same reviewers to check again,
  and take decisions to the user. Verify: no blocker or should-fix is left; the outcome of every
  finding, and of every Design finding by name, is written here; the unit tests, lint and art checks
  pass after the last fix.

  Outcome, two rounds, no blocker and no should-fix left:
  - Code, should-fix: `docs/usage.md`, `docs/configuration.md` and the changelog gave the warning about a
    fake URL in the old order. Fixed.
  - Code, should-fix: the pictures in Brazilian Portuguese were not recorded. Taken (5.3); the user's look
    is that task's.
  - Code, nit: the map cited `Logic.cleanText` for the captions of theme files. Fixed.
  - Design, "Free, signals, avoid": `checkCaptions` (`logic/config.mjs`) is above its file's median size.
    Left: one question, as the reviewer says.
  - Design, "Complexity": `problems` (`tests/language-checks.mjs`, 27 branches). Left: one question, what
    is wrong with a language, and one line for each rule.
  - Design, "Complexity": `writeOrCheck` (`tools/generated.mjs`, nesting 4). Left: moved as it was from
    `tools/make-config-docs.mjs`.
  - Design, "Grading a copy": no finding. The two readers of `i18n/` are the exception argued in decision 2.
  - Security, should-fix: the map's table of shipped files lacked "Translations" for `Alert.qml`,
    `BarWidget.qml` and `ThemeSlot.qml`, and `captions` for the last one. Fixed.
  - Security, nit: what a missing or broken `en.json` shows, a character's line included; which sources
    are of `ThemeSlot.qml` alone. Fixed.
  - After the review, on the user's word: the boss's angry line has its shout in capitals in the three
    languages, with the rule in `i18n/themes/reference.json`. Texts only; unit, art and lint pass again.
  - After the review, on the user's word, from their look at the panel (5.3): the tooltips of "Only
    meetings with a link", "Calendars", "Next character", "Picked from", "Card appears" and "More
    settings", and of the line about settings not saved yet, are gone; "win over" is reworded in the
    three languages; the row "Card appears" is "Avvisami" in Italian and "Me avise" in Portuguese, as
    "Appare" alone sounded cut short.
  - A fresh code review of these late edits, two rounds, nothing left open. Should-fix: no test noticed a
    tooltip put back on "More settings" or on the line about the config file; added in
    `tests/style.test.mjs`. Nits, all fixed: two notes still told the old rule; the test of "Test card"
    read only half of its scenario; a test built the same model twice. No Design finding.
  - On the final code: unit 1574 of 1574, live 78 of 78 with the restart (after it only a comment, a note
    for translators and tests changed).
