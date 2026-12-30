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

The other files of `i18n/` are records, which Ominous does not read: `reviews/`, `checks/`, `evidence/`
and `status.json`, written only by `tools/i18n.mjs`, and `rejected/`, written by hand. The sections
below say what each is for.

A text with a count has one form for each plural category of the language
(`"one"`, `"few"`, `"many"`, `"other"`...); the test below names the ones that are missing.

## Correct a text

1. Change it in `i18n/<area>/<code>.json`.
2. Run `node --test tests/i18n.test.mjs`: it names a text that lost a value or a name, or that does
   not fit.
3. Look at it on the card or the panel (below).
4. Record that you read it (below).

## Add a text

1. Write its entry in the `reference.json` of its area: the English, where it shows, when, and the
   longest it may be. Mark it `"calculable": false` when one of the reasons of "The weight of a text"
   holds.
2. Run `tools/i18n.mjs`, then write the text in every language, each after reading its rejected words.
3. For a label of at most three words, gather the evidence again (`measure`) in every language.
4. Have two reviewers read it in every language, a `reviewed` one too ("The check by two reviewers"): a
   light label leaves the status as it is, and nobody else would look at it.
5. `tools/i18n.mjs status` says in which languages a person has to read it.

## Remove or rename a text

To remove one, take its entry out of the `reference.json` of its area, and in every language out of
`<code>.json` and of the rejected words, where it has some. Then run `tools/i18n.mjs`: it takes the text out of
the other records, and names each entry it takes out.

To rename a key, change it in those same files and, before running the script, in
`i18n/reviews/<code>.json` and in `i18n/checks/<code>.json` where they have it. A key left behind there counts
as removed, and what a person has read of it is lost.

## Add a language

Work on a branch: the plugin reads the folders of `i18n/` as they are, so a language reaches `main` only
whole, and with its status known.

1. Take the code Omarchy uses for it: the folders of `/usr/share/omarchy/default/i18n/`.
2. Read how Omarchy itself speaks that language, in `shell.json` of that folder: how it addresses the
   reader, its usual words, its quotation marks. Read `i18n/rejected/<code>.json` too, if it is there.
3. Write the common labels first, as an exam: whoever gets these wrong should not go on. Start from
   `i18n/card/<code>.json` and `i18n/panel/<code>.json` holding `{}`: `tools/i18n.mjs status` then lists every
   text with its weight, and the common ones weigh less than `common` in `WEIGHTS` (`tools/i18n.mjs`). Look
   at no evidence before writing them. Then run `measure`: `status` says how many are among the words most
   used in that language. When many are not, ask the maintainer whether to go on.
4. Write the rest: `i18n/card/<code>.json`, `i18n/panel/<code>.json` and `i18n/themes/<code>.json`, each with
   every key of the `en.json` beside it. The lines of the characters are written again, not translated: the
   scene and the mood are in the reference.
5. Only then read the rejected words of the nearest language, two at most, and ask of each one: does this
   problem exist here too? Read before writing, they would suggest words that mean something else here. Say
   in the pull request which languages you read.
6. Have two reviewers check it (below), and correct what they contest.
7. Test and look, as for a correction. A person who speaks the language reads the heavy texts, or all of
   them: no test can tell that two buttons were swapped.
8. Name the language in `README.md` and `docs/usage.md` (a test asks for it), and in the changelog. Record its
   status (below).

To look at a language, set it in Omarchy (`omarchy language <code>`, which restarts the shell; set
yours again when you finish). Then open the panel, and run `omarchy-shell ominous test`.
`tools/shoot-card.sh` and `tools/shoot-panel.sh` take pictures ([development.md](development.md)).

## Record what a person has read

`i18n/reviews/<code>.json` says which texts a person who speaks the language has read, and when. When
the English or the translation changes, that text is to be read again.

```bash
tools/i18n.mjs reviewed it ui.card.button            # read today: one text, or all under that name
tools/i18n.mjs valid it ui.card.link.unknown         # still right after a small edit: the date stays
tools/i18n.mjs reread ui.card.link                   # a rule changed: to read again in every language
```

`reviewed` and `valid` are only for a person who speaks the language, or for whoever types what that
person said.

A text that a person had to correct is marked `"calculable": false`, unless the cause was in its English or
in its rules and is fixed there.

## The weight of a text

Not every text needs a person as much as the others. Each one weighs from 0 to 1, and
`tools/i18n.mjs status` lists the texts to read from the heaviest. A label is light when many projects write
it as we do, and heavy when they write it otherwise; it weighs one half when nobody else has it. The
languages of `readIn` in `WEIGHTS` say how hard a label is anywhere, and the evidence of a language can only
make it heavier there. A weight says that a label is unusual, never that it is wrong.

Some texts weigh 1 whatever other projects do. A label a reviewer contests does, until it is corrected or a
person reads it. So does every text under a key marked `"calculable": false` in `reference.json`, for one of
three reasons:

- it is what a character says: no other project says it, and a line that sounds wrong spoils the
  character;
- a mistake costs the user a meeting, a setting, or a click on a false link;
- a person had to correct it in a language already read.

### The evidence

`i18n/evidence/<code>.json` says how other free software projects translate our short labels. It comes from
[amaGama](https://amagama-live.translatehouse.org), a public translation memory, and only when somebody asks:

```bash
tools/i18n.mjs measure it                            # about two minutes; needs the network
```

It sends the English labels of at most three words, without our names or values, and writes all the
answers or nothing. Run it for a new language, and again after the English of a short label changes: the old
evidence no longer counts for it. The tests never use the network.

## The status of a language

`tools/i18n.mjs status` gives each language one of three statuses, computed from the records; `lacks` in
that script has the conditions, and `WEIGHTS` the numbers.

- `reviewed`: a person has read every heavy text, and nearly all the rest.
- `partial`: a person has read every heavy text, and two reviewers have passed the other labels; at the first
  check they contested few.
- `ai`: anything else.

The lines of the characters are heavy, so no language gets past `ai` before a person has read them all. The
percentage beside the status is about the labels.

`i18n/status.json` keeps the last status the maintainer was told. A test fails while the computed one is
another, and says which language, both statuses and why. Nobody has to read a text to pass it: tell the
maintainer, then record it.

```bash
tools/i18n.mjs status ui.card.button.join            # before an edit: which languages would change status
tools/i18n.mjs status --record                       # the maintainer has been told
```

The command cannot answer for a new text or character, one taken out, a mark, a number of `WEIGHTS` or a new
language: say that the status can change, and look at `status` afterwards.

## The check by two reviewers

Two reviewers, people or agents, read every label that no person has read. They are of two different makers,
and work in separate contexts: neither sees what the other says, nor the hints of whoever wrote the texts.
One of them may be of the maker that wrote them. This rule has no exception: with one reviewer, or two of
the same maker, there is no check, and the language stays `ai`. A person who reads the texts always takes
their place.

```bash
tools/i18n.mjs texts <code> --blind                  # for one of the two, before the full list
tools/i18n.mjs texts <code>                          # for both: the labels to check, with all their rules
tools/i18n.mjs checked <code> ui.card.untitled       # both have read them all; at least one contests this
tools/i18n.mjs checked <code>                        # both have read them all, and contest none
```

`checked` is refused when there is nothing to check, as in a language a person has read whole.

Give both the same instructions, `.claude/skills/ominous-i18n/review-brief.md`, or the numbers of two languages
cannot be compared. Record what they contest, correct those labels, then have both read again (`texts` prints
only what changed) and record that too: until then a corrected label counts as not checked. The result of the first check stays, since after the corrections every label passes. A label they
still contest goes to a person.

When a person then reads a label the reviewers had passed and changes it, `status` counts it. That count is
what will tell whether the numbers of `WEIGHTS` are right.

## Rejected words

`i18n/rejected/<code>.json` keeps the words and phrases a language has turned down, under the key of a text or
the start of several keys: `why`, in English, and `by`, a `person` or the `reviewers`. A test fails when one of
them comes back in those texts. To use one after all, take its entry out in the same change; what the
reviewers said, a person may overturn.

Where a lesson goes:

- about what the English means: into the `note` or the `disambiguation` of `reference.json`, for every
  language;
- about a word of one language: into its rejected words.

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
