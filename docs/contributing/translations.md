# Translations

The card and the bar panel are written in Omarchy's language. This page is for whoever adds a
language, corrects one, or changes a rule. You need no code: only text files.

## Where the texts are

`i18n/` has a folder for each part of Ominous: `card`, `panel`, and `themes` (what the characters
say). In each one:

- `reference.json` has every English text with what a translator needs: where it shows, when, what
  each `%1` stands for, how long it may be, and the rules it follows;
- `<code>.json` has the texts of one language, such as `it.json`: the same keys, nothing else;
- `en.json` is written by `tools/i18n.mjs`. Never edit it: change the `en` of `reference.json` and run
  the script.

`i18n/reference.json` holds the rules for every text and the names that stay as they are. Read it
first: it also says how to read the others.

A text with a count has one form for each plural category of the language
(`"one"`, `"few"`, `"many"`, `"other"`...); the test below names the ones that are missing.

## Correct a text

1. Change it in `i18n/<area>/<code>.json`.
2. Run `node --test tests/i18n.test.mjs`: it names a text that lost a value or a name, or that does
   not fit.
3. Look at it on the card or the panel (below).
4. Record that you read it (below).

## Add a language

1. Take the code Omarchy uses for it: the folders of `/usr/share/omarchy/default/i18n/`.
2. Read how Omarchy itself speaks that language, in `shell.json` of that folder: how it addresses the
   reader, its usual words, its quotation marks.
3. Write `i18n/card/<code>.json`, `i18n/panel/<code>.json` and `i18n/themes/<code>.json`, each with every
   key of the `en.json` beside it. The lines of the characters are written again, not translated: the
   scene and the mood are in the reference.
4. Test, look, and record as for a correction. A person who speaks the language reads every text:
   no test can tell that two buttons were swapped.
5. Name the language in `README.md` and `docs/usage.md` (a test asks for it), and in the changelog.

To look at a language, set it in Omarchy (`omarchy language <code>`, which restarts the shell; set
yours again when you finish). Then open the panel, and run `omarchy-shell ominous test`.
`tools/shoot-card.sh` and `tools/shoot-panel.sh` take pictures ([development.md](development.md)).

## Record what a person has read

`i18n/reviews/<code>.json` says which texts a person who speaks the language has read, and when. When
the English or the translation changes, that text is to be read again. The script writes the record,
never a person; Ominous does not read it, and no test or release waits for it.

```bash
tools/i18n.mjs status                                # what is left to read, in every language
tools/i18n.mjs reviewed it ui.card.button            # read today: one text, or all under that name
tools/i18n.mjs valid it ui.card.link.unknown         # still right after a small edit: the date stays
tools/i18n.mjs reread ui.card.link                   # a rule changed: to read again in every language
```

`reviewed` and `valid` are only for a person who speaks the language, or for whoever types what that
person said.

## Rules about the rules

The rules of a text are in the `reference.json` files, under its key or under the start of its key,
which holds for every key below it.

1. One rule is written in one place: the shortest key where it always holds.
2. A longer key adds a rule or makes one tighter; it never makes an exception. A rule with an "if"
   about other texts has to be split, or moved to the key above.
3. It is a `must` when a text that breaks it is wrong in any language; otherwise it is a `note`, which
   is advice.
4. A `must` gets wider only by an explicit decision, and then its texts are read again in every
   language (`reread`).
