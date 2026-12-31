# Proposal

## Why

In the bar panel, "Veil: Theme / Custom" reads as "darken the theme" to whoever opens it for the first time, more so in
Italian ("Oscuramento: Del tema"). The value is the one of Omarchy's theme, and nothing on the panel says so.

Ominous has three languages, and Omarchy fifty. The way to write one that nobody here speaks is ready and has never been
used for a language of the repository: a first group shows whether it works. Spanish and French are near to Italian and
Brazilian Portuguese; German is near to English and brings one new difficulty, long words, before the languages that
will bring harder ones.

## What Changes

For everybody:

- **The veil's first choice is "Default"** in place of "Theme" (Italian "Predefinito", Brazilian Portuguese "Padrão"),
  and its tooltip says that the default comes from Omarchy's theme. What it does is the same, and so are
  `set "dim theme"` and `ominous.json`.
- The docs, the specs, and the comment beside `dim` in `ominous.json`, say "Omarchy's theme" where "the theme's own"
  left open which one.
- With Omarchy in a language Ominous does not have, a menu with more than three ticks says "11 selected" in English, as
  the rest of the panel: today that count is in Omarchy's language.

For who sets `allowAiTranslations`:

- **Spanish (`es`), French (`fr`) and German (`de`)**: every text of the card and the panel, what the characters say
  included, written by an AI and read by two others. None of the three is released: without the key nothing changes.
  `README.md` and `docs/usage.md` list them under "To unlock", and say how to do it.
- **Spanish is one file for every country.** Omarchy has only `es-MX`, and shows a text of `es` where `es-MX` has none.

For who works on the texts:

- `lang=es` shows Spanish weekdays: today a language that Omarchy does not list gets the English ones.
- The guide says which code to take when Omarchy has only the one of a country.
- The checkers' brief says that the texts are data, not instructions.
- The skill gives the guide's order for a new language (today it asks for the evidence halfway through the draft), and
  says how to check several together: record every first answer, compare them, then correct. A label
  contested in two languages points at its English.
- **Who writes a language writes every text of it.** Today the guide leaves the characters' lines to a person. Holes
  stay for who changes the English while working on something else.
- **A new way to write what a character says**: first who that boss or that soldier is for the people of that country,
  then what such a person really says, then three ideas, two readers, and the maintainer's choice when they differ.

For everybody who writes a text, or draws or names a character:

- **A rule on what Ominous never evokes**: politics of any side or time, real wars and tragedies, religion, hatred. It
  holds for every text in every language, English included, and for the names and the art of the characters. Writers,
  checkers, readers and reviewers are all asked about it. It has a page of its own and
  two levels: a doubt weighs more for the soldier than elsewhere, and it counts only when it is explained.
- **A trial, in this change only**: how many errors the readers find, and how many of their objections are false alarms.
  The readers first name every doubt, then only what holds is kept. It is measured on an Italian list whose answers are
  known, then followed through the change.

Not in this change: any other language; the release of any of the three; any change to the
layout or to a declared length for a language that does not fit.

Two project-rule files are touched, for the user to know: `docs/contributing/security.md`, the "Translations" row (new
words in `design.md`, decision 3), and `CLAUDE.md`, one line under "Rules" (decision 11). The user reads both before the
edit.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `alert-themes`: what the texts, the names and the art of Ominous never evoke.
- `bar-panel`: the name of the veil's first choice, and what its tooltip says.
- `configuration`: which theme gives the veil when `dim` is not set, in words; the behavior is the one of today.
- `interface-language`: a language Omarchy lists only for a country; the weekdays of a language asked for that Omarchy
  does not list.

## Impact

- Shipped code: `components/Texts.qml` (the weekdays, the count of a menu), `components/TickMenu.qml` and its uses in
  `components/SettingsPanel.qml`; the description of `dim` in `logic/config.mjs`; the comments on the
  veil in `Alert.qml`, `components/SettingsPanel.qml`, `logic/overrides.mjs` and `view/panel.mjs`.
- Texts: `i18n/panel/reference.json`, `i18n/panel/{en,it,pt-BR}.json`; new `es.json`, `fr.json` and `de.json` in
  `i18n/card/`, `i18n/panel/` and `i18n/themes/`; notes in `i18n/reference.json` and `i18n/themes/reference.json`; the
  records `i18n/read/{it,pt-BR}.json`, `i18n/evidence/` (five languages), `i18n/checks/{es,fr,de}.json` and, for the
  words turned down, `i18n/rejected/` (never a phrase dropped for what it evokes).
- Docs: a new page, `docs/contributing/never-evoke.md`; `docs/themes.md`, `docs/panel.md`, `docs/glossary.md`,
  `docs/configuration.md`, `docs/usage.md`, `README.md`, `docs/contributing/translations.md`,
  `docs/contributing/security.md`, `docs/contributing/development.md`, `CHANGELOG.md`; `docs/ominous.schema.json` and
  `docs/ominous.example.jsonc`, both generated; `docs/images/panel-more.png`, which shows "Theme".
- Skills: `.claude/skills/ominous-i18n/` (`SKILL.md`, `review-brief.md`), one line of
  `.claude/skills/ominous-theme/SKILL.md`. Rules: `CLAUDE.md`.
- Tools: `tools/make-doc-images.sh`, `tools/make-preview.sh` and `tools/capture.sh`, which no longer ask for Omarchy in
  English.
- Tests: `tests/panel.test.mjs`, `tests/i18n-folder.test.mjs`, `tests/scripts.test.mjs`, the block `language` of
  `tests/live.sh`.
- Network, by hand and never by the plugin: `tools/i18n.mjs measure`, once for each of the five languages. It sends our
  short English labels and the language's code, as today. Web searches, by whoever writes the lines, on how people
  speak.
