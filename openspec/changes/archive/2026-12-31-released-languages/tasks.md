# Tasks

`language-tests-own-texts` is done and committed before this one starts: "on copies" below means on its sample.

## 1. The list and the key

- [x] 1.1 `logic/languages.mjs` (design 1 and 2), exported by `logic/index.mjs`. Verify: a unit test of
  `showsLanguage` for `en`, a released code, one not released with the key off, on, and not a true or false; one of
  `englishForm` for a text, and for a plural with 0, 1, 2 and no count.
- [x] 1.2 `allowAiTranslations` in `logic/config.mjs` (design 3): the field in `CONFIG_FIELDS`, its line in the checks
  of `checkConfig`, the type `Config`, and the sample of `tests/config.test.mjs` that names every key;
  `tools/make-config-docs.mjs` writes the example and the schema again. Verify, in `tests/config.test.mjs`: default
  `false`; `true` kept; `"yes"` gives `false` and is named in `ignoredValues`; `set "allowAiTranslations true"` is
  refused with the same reply as `captions`; a save from the panel leaves it in the file. `tools/make-config-docs.mjs
  --check` passes.
- [x] 1.3 The key in the payload: `look()` and `normalizePayload` in `logic/payloads.mjs`. Verify, in
  `tests/payload.test.mjs`: it goes from the config to the card; anything but `true` is `false`; an open card gets the
  new value with an update; in `tests/demo.test.mjs`: a demo has the key at its default.
- [x] 1.4 Docs: the row of the key in `docs/configuration.md` ("—" in the Panel column), with the sentence that no
  language waits for it yet; `docs/contributing/security.md`, the "IPC payload" row (shown to the user before the
  edit). Verify: `tests/docs.test.mjs` passes, with a new test that asks for that sentence
  as long as the README lists no language to unlock, and for its absence otherwise.

## 2. The gate

- [x] 2.1 `allowAi` in `components/Texts.qml` with the choice of design 2, `weekday()` included, and set in
  `Service.qml`, `Alert.qml` and `BarWidget.qml` (design 3). Verify: `tools/lint.sh`, and the live test of 2.3.
- [x] 2.2 The same choice in `textsOf(code, allowAi, folder)` of `tools/i18n.mjs`, and `true` in
  `tools/still-payload.mjs`, in the texts and in the payload. Verify, on copies: a language not released gives English
  with the key off and its own texts with it on; a text missing from a released regional language gives English while
  its base is not released, and the base's text with the key on. On the real files `it` and `pt-BR` give what they
  give today.
- [x] 2.3 The block `language` of `tests/live.sh`: `logic/` copied to `$LANGUAGE_DIR/logic`, where
  `components/Texts.qml` looks for it; the key given both to the `Texts` of the test's shell and to `textsOf`, which
  reads the same copy of `i18n/`; and, before the case that breaks a file, three new ones: a made-up language not
  released with the key off, on, and `pt-BR` with a text taken out and a made-up `pt`. Tell the user before the run.
  Verify: `tests/run.sh --live --restart --only language` passes; in the new cases the text expected is also written
  out, so that two equal mistakes do not pass.
- [x] 2.4 The "Translations" row and the file table of `docs/contributing/security.md`: which languages show, and that
  the list is code (shown to the user before the edit). Verify: `tests/docs.test.mjs` passes, and the row names no
  file the plugin does not read.

## 3. The labels and the records

`tests/i18n-folder.test.mjs` is written again as this group and the next go on, each task with its own part: the tests of
a rule, a command or a file that goes away go with it, and the ones of what stays use the new names. Two of today's
faults become cases that pass: a text missing, and a language with no record.

- [x] 3.1 The new entries of the two records, `i18n/reviews/` renamed `i18n/read/` and converted with its days (design
  5), `needsPerson` in the references, and `labelOf` with the label of a language (design 4). `i18n/status.json`, the
  statuses and their limits go away. The describes "the status of a language" and "a change of status is never silent"
  go with them. Verify, on copies: one test for each row of the table of design 4, and one for each scenario of "The
  label of a text" and "The label of a language"; on the real files, `it` and `pt-BR` are `read`, with the days they
  had.
- [x] 3.2 `read`, `checked --contested`, `fallback`, `same-meaning`, `reopen` (design 6), with the usage lines.
  Verify, on copies: one test for each scenario of "English in place of a translation", "The maintainer's word on a
  label", "A record of what a person has read" and "A check by two checkers"; every refused command writes nothing;
  `fallback` leaves the rest of the language's file byte for byte.
- [x] 3.3 `texts`: the whole list at each check, and the numbered one for a person. Verify, on copies: the scenarios
  "The list to check", "Reading without the English" and "The list for a person".
- [x] 3.4 `problems()` and `tests/i18n.test.mjs` (design 8): form for every language, nothing on a missing text or
  record; an entry of a record not written as the tool writes it is named; each code of the list is one of
  `languages()`; `person` or `checkers` in the rejected words, and the 15 entries of today changed.
  `tests/themes.test.mjs` for the English lines. Verify, on copies: the scenarios of "Every translation has the form
  of its English", "Translated texts fit", "Rejected words" and "A language with no texts".
- [x] 3.5 Removed and renamed texts (design 9). Verify, on copies: one test for each scenario of the requirement.

## 4. The report and the check

- [x] 4.1 `status` and `status <code>` (design 7). Verify, on copies: one test for each scenario of "The report on the
  languages"; on the real files the output is the table of design 7.
- [x] 4.2 `status --check`, the job of `.github/workflows/tests.yml` and the task of `mise.toml`. Verify, on copies:
  the scenarios of "A released language is not left open"; on a copy of the repository with one English text changed,
  `tests/run.sh --unit` passes and `tools/i18n.mjs status --check` exits 1 and names it in `it` and `pt-BR`.
- [x] 4.3 `docs/contributing/development.md`: the Layout rows of `i18n/` and `tools/i18n.mjs`, "Checks" with what the
  new job is and who closes it. Verify: `tests/docs.test.mjs` passes, and no page names a command or a file that is
  gone (`reviewed`, `valid`, `reread`, `--record`, `status.json`, `reviews/`, `calculable`), archived changes aside.

## 5. The words for users and contributors

- [x] 5.1 `README.md` ("Languages", "Update"), `docs/usage.md` ("Languages") and `docs/glossary.md` ("ready to use",
  "to unlock"), with the texts of design 10. Verify: the tests of design 10 in `tests/docs.test.mjs` replace "names
  the languages of i18n/", and fail for a released code missing, one too many, an empty "To unlock" and one that is
  released (tried by hand, and undone).
- [x] 5.2 `docs/contributing/translations.md` written again (design 11), and "See your language" in
  `docs/contributing/development.md`. Verify: `tests/docs.test.mjs` passes; each command of the page runs as written
  on a copy, for a made-up language too; the commands of "See your language" and the way back are run once, after
  telling the user.
- [x] 5.3 `.claude/skills/ominous-i18n/`: `SKILL.md` with the labels, the commands and the roles of the guide, and
  `review-brief.md` for the checkers; the list they get no longer has the sentence that sends them to other files (it
  was in the `note` of `i18n/reference.json`, and the guide says it). Verify: neither states a
  rule that the guide does not have.
- [x] 5.4 The project rules of design 12, in `CLAUDE.md` and `.claude/skills/ominous-release/SKILL.md`: show the user
  the text before the edit. Verify: the commands of the release step run as written against `v0.5.0`, which has no
  `tools/i18n.mjs`, against 755c781, whose `status` prints no line that starts with `language label released`, and
  against a made-up tag, in a copy of the repository, with one released language more.
- [x] 5.5 `CHANGELOG.md`, Unreleased: the two entries on the languages written again (they show by themselves when
  ready to use; the key for the others; what a contributor finds in the guide now). Verify: no internal word in them,
  and nothing in them that the new rules make false.

## 6. The whole

- [x] 6.1 Verify: `mise exec -- tests/run.sh --unit` and `tools/i18n.mjs status --check` pass; then, after telling the
  user, `mise exec -- tests/run.sh --live --restart` passes, and `status` shows `holdSeconds` 0 and `demoSeconds` 0.
  Nothing the card draws changes in the shipped languages, so no picture is needed.

## 7. Review

- [x] 7.1 A code review and a security review of the whole diff, by two reviewers in separate contexts, started
  together: against the proposal, the specs and the design of this change, `docs/contributing/security.md` and
  `docs/contributing/design.md` ("Grading a copy", "Complexity"). Fix what holds, take decisions to the user, and have
  the same reviewers check again until no blocker or should-fix is left. Verify: each finding and each Design finding
  has its outcome written here.

  Outcome (2026-12-31; two reviewers in separate contexts, read-only; one re-check of the code review)
  - Security review: no finding. The new sentences of the map were checked against the code.
  - Code review, should-fix: the key and "To unlock" were said to be about a language written by an AI, while they are about
    every language that is not released, one written by a person too. Fixed in `docs/glossary.md`, `docs/configuration.md`,
    the description in `logic/config.mjs` with the two files made from it, and `CHANGELOG.md`. The README line of
    design 10, for the first language to unlock, now has the words of the glossary, with the maintainer's yes. Resolved.
  - Code review, should-fix: with an `en.json` missing, `tools/i18n.mjs` wrote it again and left behind the texts that were
    gone. Fixed in `followEnglish`: it fails, names the file and writes nothing; a case more in its test. Resolved.
  - Code review, nit: `languages` missing from the row of `logic/` in `docs/contributing/development.md`. Resolved.
  - Code review, nit: the map said that a text a language lacks shows in English, without its base language. Resolved.
  - Design findings: none.
