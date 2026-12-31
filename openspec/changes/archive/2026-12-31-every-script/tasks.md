# Tasks

The made-up Persian and Japanese of design 8 are never committed: `git status` shows no `fa.json` and no `ja.json`
at the end of a task that used them.

## 1. A language for one preview or one demo

- [x] 1.1 The pictures of today, before any edit, for the comparison of 5.2: with Omarchy in the user's language, the
  card in `classic` and `marine`, each in its three phases, one with the notice `changed`, and the panel in `basic`,
  `more` and `changed`. Tell the user before the run. Verify: ten pictures in `drafts/every-script/before/`, and
  `status` shows `holdSeconds` 0 and `demoSeconds` 0.
- [x] 1.2 `askedLanguage` in `logic/languages.mjs`; `previewCommand` and `previewPayload` in `logic/payloads.mjs`;
  `demoCommand` and `demoStatus` in `logic/panel.mjs`; the kind `language` in `OUTCOMES` and its replies and usages in
  `view/terminal.mjs` (design 2); every caller of `previewPayload`, `tools/still-payload.mjs` included. Verify, in
  `tests/payload.test.mjs`, `tests/demo.test.mjs` and `tests/view.test.mjs`: the scenarios of the deltas of
  `alert-phases` and `panel-demo`; `lang=` with nothing after it and `lang=reference` are refused; every argument
  accepted today gives what it gives today, and so does `stillPayload` in `tests/tools.test.mjs`.
- [x] 1.3 `isLanguageCode` in `logic/languages.mjs` and `language` in `normalizePayload` (design 3). Verify, in
  `tests/payload.test.mjs`: `it`, `pt-BR`, `zh-CN` and `fil` pass; `../../secrets`, `IT`, `it/../en`, `reference`, "",
  a number and an object give ""; `look()` and the payload of an agenda card have none.
- [x] 1.4 `asked` in `components/Texts.qml` (design 1), and the same choice in `textsOf` of `tools/i18n.mjs`. Verify:
  new cases of the block `language` of `tests/live.sh`: `asked` in a language not released, in `en` with Omarchy in
  Italian, in a code with no file, with a text missing (English, and not the base language), and cleared again.
  Without `asked` the cases of today pass as they are. All of them pass too with the `Translations.qml` and `I18n.qml`
  of Omarchy 4.5.0 in place of the installed ones, run once by hand on a copy.
- [x] 1.5 `Service.qml` (the folder's list, `cmdPreview`, `demoLanguage`), `Alert.qml` and `BarWidget.qml` (design 3).
  Verify: `tools/lint.sh`; new cases of the blocks `preview` and `demo` of `tests/live.sh`: a code refused opens
  nothing and leaves a running demo as it is, `demo "basic 5 lang=en"` shows `en` in `status.demo.language`, and after
  both `ominous.json` and the state files are the ones of before.
- [x] 1.6 `OMINOUS_SHOOT_LANG` in `tools/shoot-card.sh` and `tools/shoot-panel.sh`, with `language` in the payload of
  `tools/still-payload.mjs` (design 8). Verify: `tests/tools.test.mjs` for the payload; `shellcheck` through
  `tools/lint.sh`; a card and a panel in `pt-BR` with Omarchy in Italian, looked at.
- [x] 1.7 Docs: the two commands in `docs/usage.md`, with what a look with `lang=` does not show; the rows "Preview"
  and "Demo" of `docs/glossary.md`; "See your language" and the tools in `docs/contributing/development.md`, with
  `lang=` as the whole look, and what still follows Omarchy's language; step 3 of "A new language" in
  `docs/contributing/translations.md`, if its words change; the "IPC payload" row of `docs/contributing/security.md`,
  shown to the user before the edit (design 9); `CHANGELOG.md`, Unreleased. Verify: `tests/docs.test.mjs` passes, and
  each command written in the docs runs as written.

## 2. The lines

- [x] 2.1 `hasRightToLeft` in `logic/values.mjs`; `withDigits` and `listSeparator` in `logic/languages.mjs` (design 4
  and 5). Verify, by unit tests: letters of Hebrew, Arabic, Persian and of the higher planes are found, Latin, Greek,
  Thai, digits and emoji are not; `withDigits` with "0" gives its text back; the separators agree with
  `Intl.ListFormat`, with Arabic as the written exception.
- [x] 2.2 `isolate` and `line` in `view/texts.mjs`, and `text()` through them (design 5). Verify, in
  `tests/view.test.mjs`: in English, Italian and Brazilian Portuguese no line of the card or the panel holds a
  direction character while its values are in Latin letters; with a Hebrew value, only that value is isolated.
- [x] 2.3 `view/card.mjs` and `view/panel.mjs` with the same functions, `texts` first in `clockTime` and `timeLine`,
  digits and separators; `resultLine` cleans its values and `showReply` only the reply by IPC. Verify: a test runs
  every line of the card and every text of the panel's model in a made-up right-to-left language with its own digits,
  and fails for a value not isolated, a line that opens the other way, or a digit of Ominous left in Latin, the clock
  and the countdown included (each tried by hand, and undone); an unknown key of `ominous.json` with a direction
  override still shows cleaned in the panel's line.
- [x] 2.4 `rightToLeft`, `digits` and `separator` in `components/Texts.qml` and in `textsOf` (design 4). Verify: the
  lookups of the block `language` of `tests/live.sh` ask for the three in `en` and `it`, and in `fa`, `bn`, `he` and
  `ja`, for which the block writes a made-up file in its own copy of `i18n/`, as it does for the Danish; the shell and
  node agree; with a language that may not show, all three are the English ones; a language asked for with `lang=`
  gives the same answers as Omarchy set to it, but for the texts with a count, so that an update of Omarchy cannot
  part the two unseen; the same with the two files of Omarchy 4.5.0, by hand as in 1.4.
- [x] 2.5 The "OmaCal agenda" and "Panel commands" rows of `docs/contributing/security.md`, shown to the user before
  the edit (design 9), and the fault of the times in `CHANGELOG.md`, under Fixed. Verify: `tests/docs.test.mjs`
  passes.

## 3. The card

- [x] 3.1 `Alert.qml` and `components/ProgressLine.qml` (design 6). Verify: `tools/lint.sh`; `tests/style.test.mjs`
  asks every `Text` of `Alert.qml` and `SettingsPanel.qml` for its `horizontalAlignment`, and fails for one without it
  (tried by hand, and undone).
- [x] 3.2 The pictures of the card, after telling the user, with the made-up Persian and Japanese in `i18n/`: in
  Persian, `classic` relaxed with an English title and place, `marine` tense and angry, a title too long for its three
  lines, a link not recognized, the notice `changed`; in Japanese, `marine` angry with a title of two lines and the
  notice `changed`; in English, a Hebrew title and place. Verify: each is looked at against the scenarios of
  `interface-language`, `alert-themes` and `untrusted-input`, and the user sees them.

## 4. The panel

- [x] 4.1 `BarWidget.qml` and `components/SettingsPanel.qml` (design 7). Verify: `tools/lint.sh`, and the test of 3.1.
- [x] 4.2 The pictures of the panel, after telling the user: in Persian the scenes `basic`, `more`, `changed` and
  `file`, in Japanese `more`. Verify: each is looked at against the scenarios of `interface-language`, the scroll bar
  and the mark of "More settings", closed and open, included, and the user sees them.
- [x] 4.3 What this change means for who writes a language, in `docs/contributing/translations.md` (no direction
  character in a text, the digits and the separator come by themselves) and in `CHANGELOG.md`; what the pictures
  showed, in `.claude/skills/ominous-design/screen-checks.md`. Verify: `tests/docs.test.mjs` passes, and
  `.claude/skills/ominous-i18n/` says nothing against it.

## 5. The whole

- [x] 5.1 Verify: `mise exec -- tests/run.sh --unit` and `tools/i18n.mjs status --check` pass; then, after telling the
  user, `mise exec -- tests/run.sh --live --restart` passes, and `status` shows `holdSeconds` 0 and `demoSeconds` 0.
- [x] 5.2 The pictures of 1.1 again, with the same commands and the same Omarchy language and theme, after telling the
  user. Verify: the pictures of the card are the same pixel for pixel, and those of the panel too, but for the line of
  the next meeting, whose time changes with the hour. Outcome: about a hundred pixels in each picture differ by 1 in
  255, as two pictures of the same code do after two starts of the shell; beyond that, only the time of the next
  meeting.

## 6. Review

- [x] 6.1 A code review and a security review of the whole diff, by two reviewers in separate contexts, started
  together: against the proposal, the specs and the design of this change, `docs/contributing/security.md` and
  `docs/contributing/design.md` ("Grading a copy", "Complexity"). Fix what holds, take decisions to the user, and have
  the same reviewers check again until no blocker or should-fix is left. Verify: each finding and each Design finding
  has its outcome written here.

  Round 1, no blocker. Security:
  - should-fix, `components/Texts.qml` made a path of `asked` without checking its form: fixed there
    (`Logic.isLanguageCode`), with a live check that fails without it.
  - should-fix, the "Translations" row of the security map says that only a released language shows: true in
    normal use, so the sentence stays; the trial with `lang=` has one of its own (design 9).
  - nit, the map does not say that `components/Texts.qml` reads Omarchy's list of languages: said in the same row.

  Code, four nits, all fixed: "comma" for a separator that can be a space (`CHANGELOG.md`, `translations.md`); the
  language of `stillPayload` without texts; the sides of a row in `components/SettingsPanel.qml`; the line of
  `languages` in `logic/index.mjs`. Design: no finding open; the copy of Omarchy's right-to-left codes and zeros in
  `tools/i18n.mjs` is the exception of design 4, held by the live block `language`.

  Round 2, by the same two reviewers: every finding of round 1 resolved but one, on the "Translations" row (should-fix
  for one, nit for the other): it still said that a missing text comes from the base language, which a trial with
  `lang=` does not do. A nit: its "Held by" did not name the new live checks. Both fixed, with the user's yes.

  Round 3, on that row alone, by the security reviewer: resolved, nothing false left. No blocker or should-fix is open.
