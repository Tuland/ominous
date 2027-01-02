# Proposal

## Why

Swedish, Finnish, European Portuguese and Bengali are the last four languages written with the whole method, before a
lighter one is tried on the rest of Omarchy's list. As with the languages before them, they are written **to learn, and
to leave contributors a base**; they show only to who asks for them in so many words.

European Portuguese is the first language Ominous adds whose other variant, the Brazilian one, a person has read from
end to end. It raises a question that comes back with other pairs: is it better to turn the texts of one variant into
the other, or to write it by itself and compare afterwards? The first way is shorter. It also carries over how the
people of another country speak, and above all how they address a stranger, in sentences that look right.

Preparing them has shown two gaps:

- the command that prints the list for the checkers can cut it, and still says that all went well: through a small pipe
  4,090 bytes arrive of 45,370. It is why the unit tests failed on GitHub on the last push, and passed here;
- a requirement, two live checks and a unit test take Finnish as their example of a language Ominous does not have.

## What Changes

For who sets `allowAiTranslations`:

- **Swedish (`sv`), Finnish (`fi`), European Portuguese (`pt`) and Bengali (`bn`)**: every text of the card and the
  panel, written by an AI and read by two others, with what the characters say. None is released: without the key
  nothing changes. `README.md` and `docs/usage.md` list them under "To unlock".

For who works on the texts:

- **European Portuguese is treated as a language of its own**, though it is one language with Brazilian Portuguese, in
  two variants. It is written by an agent that has not seen the Brazilian texts of Ominous, and compared with them only
  when the draft is finished.
- **Three questions more, for European Portuguese only**, once its labels are written: from which country a text seems
  to come, whom it addresses and how that sounds, and which of two versions is better, the new one or an earlier draft
  made by turning the Brazilian texts into European ones. The numbers are kept for the next languages.
- **`tools/i18n.mjs` prints every line before it ends**, however slowly it is read.
- The requirement and the tests that named Finnish no longer depend on which languages Ominous has.
- Notes of the reference files name the new languages where they already speak of a case they share: no capitals, one
  file for several countries, endings that change with the word. Three notes that gave a "Portuguese" word say
  "Brazilian Portuguese", which is what it is.

Not in this change: the release of any language; how languages are shown; the lighter method and the other languages; a
change of the Brazilian texts; a comparison of Swedish with Danish, which are two languages and not two variants of one;
the form of the times, which have a colon in every language.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface-language`: what a command of `tools/i18n.mjs` prints arrives whole; the example of a language that Ominous
  does not have names none.

## Impact

- Shipped code: none.
- Shipped texts: new `sv.json`, `fi.json`, `pt.json` and `bn.json` in `i18n/card/`, `i18n/panel/` and `i18n/themes/`;
  notes in the `reference.json` files, which open no text.
- `pt` becomes the base language of `pt-BR`: a text missing in Brazilian Portuguese would be taken from it, where it may
  show. None is missing today, and the Brazilian texts and their records stay as they are.
- Records: `i18n/checks/`, `i18n/evidence/` and `i18n/rejected/` of the four, and `i18n/read/` only for a line the
  maintainer leaves in English.
- Tools and tests: `tools/i18n.mjs`, `tools/generated.mjs`, `tests/i18n-folder.test.mjs`, `tests/tools.test.mjs`,
  `tests/docs.test.mjs`, `tests/live.sh`.
- Docs: `README.md`, `docs/usage.md`, `CHANGELOG.md`; for who works on the texts, the pages where a lesson goes.
