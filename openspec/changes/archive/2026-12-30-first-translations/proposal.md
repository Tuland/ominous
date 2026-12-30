# Proposal

## Why

Omarchy can be used in many languages, and Ominous speaks only English whatever language is set.
The previous change moved every text to one place, so the card and the bar panel can now follow
Omarchy's language, starting with two languages whose texts are already written and read by people
who speak them: Italian and Brazilian Portuguese.

## What Changes

- **The card and the bar panel follow Omarchy's language**, in English, Italian and Brazilian
  Portuguese. A text missing in a language is shown in English. There is no setting for it.
- **What stays in English**: the replies in the terminal, the log, the comments of `ominous.json`
  and the plugin's description. Names are never translated: characters, strategies, Ominous,
  OmaCal, file names. A key is written as Omarchy writes it in that language ("Enter" in Italian).
- **The characters' lines leave the theme files** and follow the language as the other texts do.
- **A new key in `ominous.json`, `captions`**, changes a character's lines without copying its
  theme: `{ "marine": { "angry": "You are late!" } }`, only the phases to change, `""` for no line.
  It wins over every translation. It has no control in the panel.
- **BREAKING, small**: a user's theme file named `marine`, `shiba` or `boss` shows our lines, not
  its own `caption`. The remedy is in the changelog: put the lines in `captions`, or rename the file.
  A theme with any other name keeps its `caption`.
- **BREAKING**: Omarchy 4.5 or later is required. The object that reads translations does not exist
  before it, and the plugin would not load.
- **English corrections**: "Possible fake URL: unusual letters." for a link that imitates another
  site; the name of a button inside a sentence is in quotation marks and is always the button's own
  text; "70%" in place of "70 %"; the tooltip of "Open config" says how to change from the file a
  setting made in the panel, where "win over" was not understood.
- **Fewer tooltips in the panel**: the seven that only repeated their label or their line are gone,
  in every language.
- **For who translates**: a new folder, `i18n/`, where each English text has its context, its strict
  rules and its longest length; tests that check every language against it; a record of which texts a
  person has read (`i18n/reviews/`); the page `docs/contributing/translations.md`; and an agent
  skill, `ominous-i18n`.
- **A rule for new characters' names**: permanent, one short word in Latin letters, original.

Not in this change, and planned for the next one: other languages; translations written by an AI
and not yet read by a person, with their key `allowAiTranslations` (a name still to confirm); lists
joined in other scripts, other digits, and languages written from right to left.

Project-rule files this change touches, for the user to know: `CLAUDE.md` and `openspec/config.yaml`
("everything in English" gets its exception), `docs/contributing/security.md` (the map gets the
translations and `captions`), `docs/contributing/design.md` (where a text is written and how it
reaches `view/`) and the `ominous-release` skill (`i18n/` among the shipped files).

## Capabilities

### New Capabilities

- `interface-language`: which language the card and the panel use, what falls back to English, what
  is never translated, and what every shipped translation must respect.

### Modified Capabilities

- `alert-themes`: where a character's line comes from, and in which order; the built-in themes carry
  no caption of their own, and a user's file with one of their names changes the look, not the lines;
  what a built-in character's name is like.
- `configuration`: the key `captions`.
- `bar-panel`: the veil's percentage is written as the language writes it; a button named in a
  sentence is in quotation marks, with the button's own text.
- `panel-demo`: the scene that shows a percentage writes it as the panel does.
- `untrusted-input`: the warning for a host that imitates another says first that the URL may be
  fake; translations are the plugin's own files, of a bounded size and shown as plain text.
- `plugin-packaging`: the README names the oldest Omarchy that works.

## Impact

- Shipped code: `logic/config.mjs`, `logic/themes.mjs` and
  `logic/characters.mjs` for `captions`; every function of `view/card.mjs` and `view/panel.mjs` that
  gives a text gains a first argument, and `view/texts.mjs` no longer holds the texts; the new
  `components/Texts.qml`; `Service.qml`, `Alert.qml`, `BarWidget.qml`,
  `components/SettingsPanel.qml`, `components/ThemeSlot.qml`; the new `i18n/`; `themes/*.json`, only
  the `caption` lines.
- IPC: every command and argument stays the same. `status` names `captions` among the settings.
- Tools: the new `tools/i18n.mjs`; `tools/draw-themes.py`, `tools/still-payload.mjs`,
  `tools/shoot-card.sh`, `tools/capture.sh`, `tools/make-doc-images.sh` and `tools/make-preview.sh`
  (the pictures of the docs are made only with Omarchy in English).
- Tests: the new `tests/i18n.test.mjs`; about 130 calls of `view/` functions in the others gain the
  argument; `config`, `themes`, `view`, `docs`, `panel`, `hosts`, `style` and
  `tools` get new or changed checks.
- Docs: `README.md` (Requirements, languages), `docs/configuration.md`, `docs/themes.md`,
  `docs/custom-themes.md`, `docs/usage.md`, `docs/panel.md`, `docs/glossary.md`, the generated
  example and schema, `docs/contributing/development.md` and the pages above; the `ominous-theme`
  and `ominous-design` skills.
- Pictures: the panel pictures that show a changed text.
- `CHANGELOG.md`: under "Added" and "Changed".
