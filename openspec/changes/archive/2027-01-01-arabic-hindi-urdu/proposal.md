# Proposal

## Why

Arabic, Hindi and Urdu are the next three languages, and the first ones Ominous ships in scripts other than the Latin
and the Cyrillic: two are written from right to left, and one hangs its letters from a line. As with the languages before
them, they are written **to learn, and to leave contributors a base**; they show only to who asks for them in so many
words.

Preparing them has already shown three faults of ours:

- the headline of the card puts space between letters. In Hindi it cuts the line that holds a word together, for a
  calendar's name on an English card too, and it is so in 0.5.0;
- a text left in English **on purpose** is treated as a hole to fill: the guide invites to write it, the list for a person
  calls it "not written", and one command without a language erases the choice;
- the day any language is released, tests that know only Italian and Brazilian Portuguese fail.

## What Changes

For everybody:

- **The headline of the card keeps Hindi, Bengali and Punjabi words whole**, in a calendar's name too.
- `README.md` says that a character can be left out of the ones each card picks from. The characters, and which ones play
  by default, stay as they are.

For who sets `allowAiTranslations`:

- **Arabic (`ar`), Hindi (`hi`) and Urdu (`ur`)**: every text of the card and the panel, written by an AI and read by two
  others, with what the characters say. None is released: without the key nothing changes. `README.md` and
  `docs/usage.md` list them under "To unlock".
- **In Arabic and Urdu the soldier speaks English**, by the maintainer's choice; in Hindi his lines are written. The dog
  and the boss are written in all three.

For who works on the texts:

- **A `fallback` is a choice, not a hole.** The label means that the maintainer chose the English for a text, whether a
  translation was there or not. The guide says to ask before writing one; the list for a person says that it is in English
  on purpose; recording a whole language as read leaves it out and says so; reopening a text in every language leaves it
  as it is and says so.
- The tests of the tool and of the card no longer depend on which languages are released.
- What the three languages teach goes, each thing, in its one place. The guide gets a short table that says which place is
  for what; then the pages on the languages are read together, so that none repeats or contradicts another.

Not in this change: the release of any language; a font chosen by language (Urdu shows in the letters Omarchy's own menus
use); Tamil and Thai; the drawing of the characters, the default ones and the bar icon; the lengths the tests allow.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface-language`: scripts that hang their letters from a line stay whole; a `fallback` is the maintainer's choice
  of the English, written before or not, and the commands on many texts leave it as it is.

## Impact

- Shipped code: one function in `logic/values.mjs` and the line of `Alert.qml` that spaces the headline;
  `components/ActionButton.qml` only if the real card shows buttons of two heights (design 5). No key, no command of
  Ominous and no file format changes.
- Shipped texts: new `ar.json`, `hi.json` and `ur.json` in `i18n/card/`, `i18n/panel/` and `i18n/themes/`; notes in the
  `reference.json` files, which open no text.
- Records: `i18n/read/` for Arabic and Urdu (the choice of the English), `i18n/checks/`, `i18n/evidence/` and
  `i18n/rejected/` of the three. The records of the other eleven languages stay as they are.
- Tools and tests: `tools/i18n.mjs` (`read`, `reopen`, `texts`), `tests/i18n-folder.test.mjs`, `tests/i18n.test.mjs`,
  `tests/view.test.mjs`, and a comment in `tests/language-checks.mjs`.
- Docs: `README.md`, `docs/usage.md`, `CHANGELOG.md`; for who works on the texts, `docs/contributing/translations.md`,
  `docs/contributing/development.md` and the `ominous-i18n` and `ominous-design` skills.
