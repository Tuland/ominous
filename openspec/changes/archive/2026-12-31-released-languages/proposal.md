# Proposal

## Why

Many languages are about to be added. An agent will write them, and for most of them nobody who speaks the
language can be found soon. Today every file in `i18n/` reaches its users at once, so a wrong text would reach
people who never asked for it, and a wrong text is worse than a missing one.

The rules that say how far a language can be trusted do not help. They are hard to follow (a status from
three records, two limits and a weight), they cannot decide who sees a language, since one changed text takes
Italian from `reviewed` to `ai`, and they leave whoever changes an English text with failing tests they cannot
honestly close.

## What Changes

For who uses Ominous:

- **Released languages**: a list in the code says which languages show by themselves, Italian and Brazilian
  Portuguese from the start. A language is never taken away because one of its texts changed.
- **A language not released is off**, and everything is in English, until the new key `allowAiTranslations` in
  `ominous.json` is `true` (default `false`). It is set in the file only and told only in the docs: the bar panel
  has no control for it and no message about it.
- **README and docs** list the languages ready to use and, when there are any, the ones to unlock; they say how
  to update, and where to report a wrong word.

For who works on the texts:

- **One label for each text says who vouches for it**: `read` (a person who speaks the language), `checked` (two
  checkers), `fallback` (nobody could: the maintainer chose to show the English), `open` (nobody yet).
- **A language has the label of its weakest text**: `read`, `settled` or `open`. There is no limit, and nothing is
  stored; the weight of a text stays, only to say what to read first. The statuses `ai`, `partial` and `reviewed` go away, with `i18n/status.json` and the test on it.
- **One rule: a released language is not left `open`.** `tools/i18n.mjs status --check` fails while one is. It is a job
  of its own on GitHub and a step of the release, not a unit test: it is for the maintainer to close, and it must
  not stop the push of whoever changed the English.
- **The commands say decisions**: `read`, `checked`, `fallback`, `same-meaning`, `reopen`. `status` prints one row for
  each language; `texts` prints what to give to a checker, or to a person.
- **A removed or renamed text needs one edit**, in `reference.json`: the tool follows it everywhere.
- **The guide starts from who you are**: Developer, Speaker, Writer, Checker, Maintainer, each with what is theirs
  to do and where they stop. Two checkers are asked only for a language nobody here speaks.

For who uses Ominous in English, Italian or Brazilian Portuguese nothing changes on screen.

Not in this change: the new languages; languages written from right to left, other digits and lists in other
scripts; any control or message in the bar panel. It needs `language-tests-own-texts` first.

Project-rule files this change touches, for the user to know: `CLAUDE.md` (the rule on the statuses is replaced;
the texts of the languages need no OpenSpec), `.claude/skills/ominous-release/SKILL.md` (a step on the languages)
and `docs/contributing/security.md` (the "Translations" and "IPC payload" rows). Their new words are in
`design.md`, decision 12, and the user reads them before the edit.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface-language`: which languages show by themselves and which only on request; the labels of a text and of
  a language in place of the statuses; what a released language owes; removed and renamed texts.
- `configuration`: the key `allowAiTranslations`.
- `alert-themes`: a character's line may be in English in a language.

## Impact

- Shipped code: a new `logic/languages.mjs`; `logic/config.mjs`, `logic/payloads.mjs`, `view/texts.mjs` (a
  comment), `components/Texts.qml`, `Service.qml`, `Alert.qml`, `BarWidget.qml`. No new file is
  read, and no network.
- Texts: `i18n/reviews/` becomes `i18n/read/`; `i18n/status.json` goes away; `calculable: false` becomes
  `needsPerson: true`. No word of a language changes.
- Tools and checks: `tools/i18n.mjs`, `tools/still-payload.mjs`, `.github/workflows/tests.yml`, `mise.toml`; the
  example config and the schema are written again.
- Tests: `tests/i18n.test.mjs`, `tests/i18n-folder.test.mjs` and its `tests/i18n-sample/`, `tests/language-checks.mjs`, `tests/config.test.mjs`,
  `tests/payload.test.mjs`, `tests/demo.test.mjs`, `tests/themes.test.mjs`, `tests/docs.test.mjs`, and the language
  block of `tests/live.sh`.
- Docs: `README.md`, `docs/usage.md`, `docs/configuration.md`, `docs/glossary.md`,
  `docs/contributing/translations.md`, `docs/contributing/development.md`, `docs/contributing/security.md`,
  `CHANGELOG.md`; `.claude/skills/ominous-i18n/`, `.claude/skills/ominous-release/SKILL.md`, `CLAUDE.md`.
