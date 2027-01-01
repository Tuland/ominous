# Proposal

## Why

Turkish and Indonesian are the next two languages, and each brings a grammar that Ominous has not met: Turkish puts the
verb last and glues its endings to the word before, Indonesian has one plural form and no tenses. As with the languages
before them, they are written **to learn, and to leave contributors a base**; they show only to who asks for them in so
many words.

Turkish has already shown a fault of ours. Its alphabet has two letters, `İ`/`i` and `I`/`ı`, where Ominous sees one:

- a user who writes `"iş"` in `calendars` for a calendar named "İş" ("work") gets no alert from it, though the
  specification promises that letter case does not count. It is so in 0.5.0 too;
- a word turned down in Turkish as "iptal" is not found in "İptal", so the test that should stop it passes;
- the evidence from other projects counts "KAPALI" and "Kapalı" as two translations.

## What Changes

For everybody:

- **A calendar is found whatever the case of its letters, the Turkish ones included**: "İş", "İŞ" and "iş" are one
  name, and so are "Işık", "IŞIK" and "ışık".

For who sets `allowAiTranslations`:

- **Turkish (`tr`) and Indonesian (`id`)**: every text of the card and the panel, what the characters say included,
  written by an AI and read by two others. Neither is released: without the key nothing changes. `README.md` and
  `docs/usage.md` list them under "To unlock".

For who works on the texts:

- The test on the turned-down words and the evidence from other projects use the letter case of the language they read.
- The word for the playful mode gets a note: it is not the one for the relaxed phase, which in Indonesian is the same.
- What the two languages teach goes in the notes, the guide or the skill, on the maintainer's yes; then those pages are
  read together, so that each rule has one home and none contradicts another.

Not in this change: any other language; the release of any language; a text or a character treated differently for one
language; how languages are shown to who did not ask; the drawings.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `configuration`: calendar names are compared without regard to case, in every alphabet that has it.
- `interface-language`: the turned-down words and the evidence follow the letter case of their language.

## Impact

- Shipped code: one function, `calendarKey` in `logic/values.mjs`, and the comments that describe its values in
  `logic/config.mjs` and `logic/agenda.mjs`. No key, no command and no file format changes.
- Shipped texts: new `tr.json` and `id.json` in `i18n/card/`, `i18n/panel/` and `i18n/themes/`; notes in
  `i18n/reference.json` and in the three `reference.json` of its folders, which open no text.
- Records: `i18n/checks/`, `i18n/evidence/` and `i18n/rejected/` of the two languages. The records of the other nine stay
  as they are: none of their 1308 texts reads differently with its language's own letter case.
- Tools and tests: `tools/i18n.mjs`, `tests/language-checks.mjs`, `tests/config.test.mjs`, `tests/agenda.test.mjs`,
  `tests/panel.test.mjs`, `tests/i18n-folder.test.mjs`, `tests/i18n.test.mjs`.
- Docs: `docs/configuration.md` (the row of `calendars`: letter case, and the Turkish letters counted as one), `README.md`,
  `docs/usage.md`, `CHANGELOG.md`; for who works on the texts, `docs/contributing/translations.md` and the `ominous-i18n` skill
  with its briefs; `docs/contributing/security.md` (the row of OmaCal's calendars: the value is `calendarKey`'s).
