# Proposal

## Why

Two English texts lead every language astray. The marine's "Incoming." is what a soldier shouts under fire, and its note
says so to whoever writes a new language: no joke for a card that everybody sees. "Full tense intro", a switch of the
bar panel, was contested or turned down in Italian, Spanish, French and German, because what is whole is the animation,
not the tension.

With both put right, the second group of languages can start: Danish, Dutch, Polish and Ukrainian. Their purpose is
**to learn, and to leave contributors a base**: each new language shows what the English, its notes and the method get
wrong, and whoever speaks it finds every text written, to correct instead of to start. They are not for users: they
show only to who asks for them in so many words. The four are two pairs of near languages, so a doubt that comes back
in a pair points at the English; Polish and Ukrainian bring what no language of Ominous has yet, plurals of three forms
and more, cases, and Cyrillic.

## What Changes

For everybody:

- **The marine is in barracks, never in battle.** What is coming is an inspection or a superior, never an attack. In
  English his tense line becomes "Look sharp." in place of "Incoming."; "All clear." and "YOU'RE AWOL, MARINE!" stay.
  The rule is for every language written from now on: the lines of today stay as they are in Italian, Brazilian
  Portuguese, Spanish, French and German.
- **"Full tense animation"** in place of "Full tense intro" on the bar panel. What the switch does, its key
  `fullTenseIntro` and its command are the same. In Brazilian Portuguese it becomes "Animação completa", since the
  words of today have the same flaw.

For who sets `allowAiTranslations`:

- **Danish (`da`), Dutch (`nl`), Polish (`pl`) and Ukrainian (`uk`)**: every text of the card and the panel, what the
  characters say included, written by an AI and read by two others. None of the four is released: without the key
  nothing changes. `README.md` and `docs/usage.md` list them under "To unlock".

For who works on the texts:

- The guide for contributors says what such a language is for: to learn, and to leave a base to whoever speaks it.
- The warning about a possible fake address gets a note for the languages with another alphabet: their own letters are
  not "unusual", so the text says that the address has letters that are not Latin. The English stays as it is.
- Whoever adds a character writes how far its joke goes, the same in every language: the soldier is in barracks, the dog
  only barks, the boss is an office cliché.

Not in this change: any other language; the release of any language; a character left out, or a text left in English,
for the readers of one language (`design.md`, decision 2); the drawings.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `alert-themes`: where the soldier is, and what he may warn of.
- `bar-panel`: the name of the switch in the Timing section.
- `interface-language`: the example of a language Ominous does not have, which was Danish.

## Impact

- Shipped code: none. Shipped texts: `i18n/themes/reference.json`, `i18n/panel/reference.json` and their `en.json`; new
  `da.json`, `nl.json`, `pl.json` and `uk.json` in `i18n/card/`, `i18n/panel/` and `i18n/themes/`.
- Records: `i18n/read/{it,pt-BR}.json` (the two English texts, read by a person) and `i18n/checks/{fr,de}.json` (the
  switch, same meaning); `i18n/checks/`, `i18n/evidence/` and, for the words turned down, `i18n/rejected/` of the four
  languages; `i18n/panel/pt-BR.json` and its turned-down words. Notes in `i18n/card/reference.json`,
  `i18n/panel/reference.json` and `i18n/reference.json`.
- Docs: `docs/contributing/translations.md`, `README.md`, `docs/usage.md`, `docs/themes.md`, `docs/panel.md`,
  `docs/glossary.md`, `docs/configuration.md`, `CHANGELOG.md`; `docs/images/panel-more.png` and
  `docs/images/panel-strategy.png`, which show "Full tense intro".
- Skill: `ominous-i18n`, two steps of "Character lines" (what the four languages taught).
- Tests: `tests/panel.test.mjs`, `tests/themes.test.mjs`, `tests/docs.test.mjs`; `tests/tools.test.mjs` and
  `tests/live.sh`, which use Danish as a language Ominous does not have.