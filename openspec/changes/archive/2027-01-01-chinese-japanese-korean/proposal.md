# Proposal

## Why

Simplified Chinese, Japanese and Korean are the next three languages, and the first ones Ominous has whose characters
are as wide as two Latin letters. As with the languages before them, they are written **to learn, and to leave
contributors a base**; they show only to who asks for them in so many words.

Preparing them has shown some gaps:

- the tests count one of these characters as one column, while the rule given to who writes says two: a text that passes
  may be cut on the screen;
- the test of the two lists of languages would call `zh-CN` by the name of a country, where Omarchy names the script;
- the advice for who has no capitals to shout with is half a sentence, and does not say which scripts it is about;
- nothing tells whether a line written for a character recalls a film, a series, a comic or a meme, nor whether anybody
  still says it. The writer searches for it, and cannot see a catchphrase it does not know it knows;
- a turned-down word comes back unseen when a particle or an ending is glued to it, as Korean does;
- the note of the soldier says to leave out the words of one army, and where a country has only one these are the words
  everybody knows;
- what a language taught is put in a `note`, a `must` or a `disambiguation` by who writes, and nobody else looks at it.
  Tried on a copy: two attributes with a wrong name, a `disambiguation` of a word no text has and a `note` on a key that
  does not exist pass all the unit tests on the texts.

## What Changes

For who sets `allowAiTranslations`:

- **Simplified Chinese (`zh-CN`), Japanese (`ja`) and Korean (`ko`)**: every text of the card and the panel, written by
  an AI and read by two others, with what the characters say. None is released: without the key nothing changes.
  `README.md` and `docs/usage.md` list them under "To unlock", Chinese by its script.

For who works on the texts:

- **The tests count a wide character as two columns**, and break a line beside a Chinese or Japanese one, as the screen
  does.
- **A cold test for what the boss and the soldier say**, in every new language: before they hear of the character, the
  two readers say who says each line today and what it recalls, with famous lines and plain sentences among them. It
  takes out a line that repeats the words of a work, or that nobody says any more, and reports the rest, a meme and an
  everyday phrase that a work made famous included: a person decides. A work so old that it is nobody's takes nothing
  out.
- **The note on capitals** names the languages that have none, and says what carries a shout there.
- **The note of the soldier** leaves him the everyday words of the barracks, also where there is one army.
- **The guide** says to write down a turned-down word with what its language glues to it, and that Omarchy's way to
  address the reader is for the labels: a character speaks as he would.
- **Where a lesson goes is checked**: a unit test on the form of the `reference.json` files; for this change, a reader
  who places the lessons without knowing where they were put, and one who shows whether a note does what it is there
  for.
- `CLAUDE.md` says, as `never-evoke.md` does, that what a dropped phrase recalls is never written in the repository
  either.

- **The rules already written are put in order**: an English word that can be read in two ways is always a
  `disambiguation`, where it was a `note` or a `must` in twelve texts; a rule said twice stays in one place; `themes.md`
  quotes the lines of today, and a test looks; the requirement on the keys of the keyboard says what the texts and their
  rule already did.

For this change only, a **trial**: the boss of the three languages may also take lines heard in comics and series, when
they turn out to be everybody's. At the end the maintainer decides, with the numbers, whether the rule of the skill,
"never a line", changes.

Not in this change: Traditional Chinese (`zh-TW`), a language of its own; the release of any language; how languages are
shown; a font chosen by Ominous; the lines already written in the other languages; the drawing of the characters. Left
for when a language of several countries is touched again: whether its characters may be of one country, and which of
its varieties a line is said aloud in.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface-language`: the longest length of a text is in columns, and a Chinese, Japanese or Korean character takes
  two; what the test of the turned-down words sees in a language that glues words or writes no spaces; the form of the
  rules of a text; a keyboard key is written as the keyboards of the country have it.

## Impact

- Shipped code: none.
- Shipped texts: new `zh-CN.json`, `ja.json` and `ko.json` in `i18n/card/`, `i18n/panel/` and `i18n/themes/`; notes in
  the `reference.json` files, which open no text.
- Records: `i18n/checks/`, `i18n/evidence/` and `i18n/rejected/` of the three, and `i18n/read/` only for a line the
  maintainer leaves in English. The records of the other fourteen languages stay as they are.
- Tests: `tests/language-checks.mjs`, `tests/i18n.test.mjs`, `tests/i18n-folder.test.mjs`, `tests/docs.test.mjs`.
- Docs: `README.md`, `docs/usage.md`, `CHANGELOG.md`; for who works on the texts, `docs/contributing/translations.md`,
  the `ominous-i18n` skill with its briefs, `CLAUDE.md`, and the pages where a lesson goes.
