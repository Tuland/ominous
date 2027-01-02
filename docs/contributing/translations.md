# Translations

The card and the bar panel are written in Omarchy's language. This page is for whoever changes one of
their texts, in English or in another language. Find yourself in the first table: it says what is
yours to do, and where you stop.

## Who does what

| You are | You do | You stop when |
|---|---|---|
| **Developer**: you change the English, or add a character | [Change the English](#change-the-english) | you opened the pull request |
| **Speaker**: you speak the language, and write it or only read it | [Write or correct your language](#write-or-correct-your-language) | you have read the texts, and said so |
| **Writer**: an agent, writing a language with nobody who speaks it | [Write a language nobody here speaks](#write-a-language-nobody-here-speaks) | you opened the pull request |
| **Checker**: one of the two agents who check the Writer's labels, or of the two who read what the characters say | the brief you were given, and nothing else | you have answered |
| **Maintainer**: you own the repository | [For the maintainer](#for-the-maintainer) | no released language is `open` |

Work in a clone of your own, never in the installed plugin: an edit there blocks its updates. Open the
pull request against the newest `releases/` branch.

## The labels

Every text of a language has a label, which says who vouches for it as it is now:

| Label | Meaning |
|---|---|
| `open` | nobody: it is new, changed, contested, or not written |
| `checked` | two checkers passed it |
| `read` | a person who speaks the language read it |
| `fallback` | the maintainer chose the English for it, whether a translation was there or not |

A change of the English or of the translation makes a text `open` again; a `fallback` is a choice, not a
text to write, and stays one whatever its English becomes. The lines of the characters,
and the few labels marked `"needsPerson": true` in `reference.json`, are never `checked`: a mistake there
costs the user a meeting or a setting, or spoils the character. Only the maintainer sets that mark.

A language has the label of its weakest text: `open` when one is, `read` when a person has read them
all, `settled` otherwise.

**Released** is another thing. The languages of `RELEASED_LANGUAGES` (`logic/languages.mjs`) show by
themselves; the others only to who sets `allowAiTranslations` in `ominous.json`. A released language must
not stay `open`: a check of its own on GitHub fails while one is. What users see does not change
meanwhile. A language not released may stay `open`, and may miss texts.

`tools/i18n.mjs status` prints the table of the languages. `tools/i18n.mjs status <code>` lists every text
of one that is not `read`, the ones that most need a person first: a text weighs from 0 to 1, less when
many other projects write it as we do. The weight orders the list, and decides nothing.

## Where the texts are

`i18n/` has a folder for each part of Ominous: `card`, `panel`, and `themes` (what the characters say). In
each one:

- `reference.json` has every English text with what a translator needs: where it shows, when, what each
  `%1` stands for, how long it may be, and its rules;
- `<code>.json` has the texts of one language, such as `it.json`: the same keys, nothing else. A text with
  a count has one form for each plural category of the language (`"one"`, `"few"`, `"other"`...);
- `en.json` is written by `tools/i18n.mjs`. Never edit it.

`i18n/reference.json` has the rules for every text, and says how to read the others: read it first.
`i18n/read/`, `i18n/checks/` and `i18n/evidence/` are records that only the tool writes; `i18n/rejected/` is
written by hand. Ominous reads none of the four.

## Change the English

1. Change `en` in the `reference.json` of its area, or add an entry there: the English, where it shows,
   when, and the longest it may be. A new character has three in `i18n/themes/reference.json`, with who
   speaks, the scene, and how far the joke goes, the same in every language. Then run `tools/i18n.mjs`.
2. Search the old words in `docs/`, `README.md` and the other texts.
3. Run the tests, open the pull request, and say whether the meaning changed or only the wording.

Write no translation, not even with an agent: nobody could vouch for it. The check on the languages will
be red, and that is the maintainer's to close, not yours.

To remove a text, or to give it another key, change `reference.json` alone and run `tools/i18n.mjs`. A text
that is gone leaves every language, its records and its turned-down words. One with another key and the
same English takes them all along; change its words, if you must, in a second run.

## Write or correct your language

Found a wrong word, or only want to read? [Open an issue](https://github.com/Tuland/ominous/issues): that
is all. If somebody sent you a list, answer in any form: which texts are wrong and why, what you would
write, which ones you do not understand, and how far you read.

**A text that is not in the file** is either still to write or in English on purpose: `tools/i18n.mjs status <code>`
says `open`, not written, or `fallback`. Ask the maintainer, in an issue, before you write a `fallback`; once
written, it is `open` like any other.

**One text.** Read its entry in `reference.json`, then change it in `i18n/<area>/<code>.json`. Record that you read
it, and run the test:

```bash
tools/i18n.mjs read it ui.card.button.back     # one text, or all under that name
node --test tests/i18n.test.mjs                # names a text that lost a value or a name, or does not fit
```

**A new language.**

1. Take the code Omarchy uses: the folders of `/usr/share/omarchy/default/i18n/`. Where Omarchy has only the one of a
   country, such as `es-MX`, take the language alone, `es`: it serves every country, and one that needs other words
   gets a file with only those. Read how Omarchy speaks that language, in the `shell.json` of its folder (how it
   addresses the reader, its usual words, its punctuation: this is for the labels, a character speaks as he would), and
   the words already turned down, in `i18n/rejected/<code>.json` if it is there.
2. Write the three `<code>.json`, with the keys of the `en.json` beside them, but the ones of a `fallback`. The lines of the characters are
   written again, not translated: the scene is in the reference. Write the words only: Ominous turns the card
   and the panel round for a language written from right to left, keeps each value in its place, and writes its
   numbers with your language's digits and lists with its separator (a comma, "、" or a space). A text with a
   direction character fails the test.
3. Look at it on the card and in the panel: [See your language](development.md#see-your-language).
4. Record what you read: `tools/i18n.mjs read <code> ui theme` for everything, or the start of the keys you
   read. What is in English on purpose is left out, and the command says how many. The rest stays `open`, and that
   is fine: another person can go on, or two checkers.
5. Write down the [words you turned down](#turned-down-words).
6. Run the test and open the pull request, with the texts and the records. Say how many people read, and
   which texts; name nobody. If you read everything, ask for the release: the language shows by itself
   from the next version after the maintainer's yes.

An agent may write for you, but only you can say `read`. You need no checkers. After a new version, run
`tools/i18n.mjs status <code>`: nobody will write to you.

## Write a language nobody here speaks

This part is for an agent. Its detailed steps are in the [ominous-i18n skill](../../.claude/skills/ominous-i18n/SKILL.md),
in the repository like this page; a person needs none of them.

Such a language is for learning, and a base for whoever speaks it: writing it shows what the English and its notes
get wrong, and the next contributor corrects instead of starting.

1. Write the labels alone, with steps 1 and 2 of "A new language" above, in the order the skill gives
   ([A new language](../../.claude/skills/ominous-i18n/SKILL.md#a-new-language)); the characters are step 4.
   Write also the labels that need a person: what nobody has read shows only to who asked for it. The
   turned-down words of the nearest language wait for the end of the draft: then ask of each one whether the problem
   exists here too. A variant of a language Ominous has (`pt` beside `pt-BR`) is written from nothing too, by an agent
   that has not seen the texts of the other one; compare the two when the draft is finished. A file with only the words
   that differ starts from the other one.
2. `tools/i18n.mjs measure <code>` asks a public server how other free projects write our short labels, in
   about two minutes; it sends those English labels and the code, nothing else. `status <code>` then says how
   many of the common ones are among the most used words. Two spellings of one word (Arabic, with or without the hamza)
   are no doubt on the word; when many others are not among them, stop and tell the maintainer.
3. Look at the labels on the card and in the panel ([See your language](development.md#see-your-language)), then have
   them read by two checkers: [The check](../../.claude/skills/ominous-i18n/SKILL.md#the-check).
4. Write what the characters say: [Character lines](../../.claude/skills/ominous-i18n/SKILL.md#character-lines).
   Before one of the strict level ([How much a doubt weighs](never-evoke.md#how-much-a-doubt-weighs)), ask the
   maintainer whether that character stays in English in this language.
5. Look at the characters on the card, run the test and open the pull request. Name the labels still contested, with both
   reasons, and give for each line of the characters what step 6 of "Character lines" gives the maintainer, who may not
   speak the language. What a line recalls is left out, and told in private:
   [What to write down](never-evoke.md#what-to-write-down).

The language stays `open` in any case: its characters and a few labels wait for a person, or for the
maintainer.

## For the maintainer

Your yes is a commit of your own. From somebody else's pull request take no `fallback`, no `same-meaning`,
no `reopen` and no change of `RELEASED_LANGUAGES`: read the records in its diff.

**A released language is `open`.** For each text, choose one:

| The case | You run |
|---|---|
| the English changed, its meaning did not | `tools/i18n.mjs same-meaning <key>`; in doubt, do not |
| somebody who speaks the language read it | `tools/i18n.mjs read <code> <key>` |
| nobody can read it, and it does not need a person | an agent writes it again, then step 3 of "Write a language nobody here speaks" |
| nobody can read it | `tools/i18n.mjs fallback <key>`: English, in each released language where it is `open`. Record the ones you can read first |

**A text stays in English on purpose.** Nobody can write it, or you find it better in English, before anybody writes
it too: `tools/i18n.mjs fallback <code> <key>`, whatever its label.

**A pull request with a language.** Ask who read what, and write it in the commit that records it: how
many people and which texts, no names. Nothing else can prove it. Whoever wrote the lines of the characters, give
them to two readers before you merge ([Character lines](../../.claude/skills/ominous-i18n/SKILL.md#character-lines), from step 5). List the language under "To unlock" in
`README.md` and in `docs/usage.md`.

**Release a language.** It must not be `open`: `fallback` what nobody can read. Then, in one commit, add it to
`RELEASED_LANGUAGES`, move it to "Ready to use" in both pages, and say so in `CHANGELOG.md`. Once in a published version it stays: to
take one out, the next release stops and asks you.

**Something said `read` is not true, or a rule changed.** `tools/i18n.mjs reopen <code> <key>`, or
`tools/i18n.mjs reopen <key>` in every language: there a `fallback` stays one, and the command names it. With the
code, `reopen` takes that choice back.

**You want to ask a person.** `tools/i18n.mjs texts <code> <key>...` prints a numbered list for them. Send it
with a picture of the card and one of the panel, one line on what Ominous is, and the list and the question of
[What Ominous never evokes](never-evoke.md). Then write their
version and record it as `read`; `reopen` what they did not understand, since its English may be the cause; and
send them the other labels that the same word changed.

**Two people disagree.** Wrong is what a reader misunderstands, or finds clearly unnatural. The rest is
taste: the current text stays, and no word is turned down.

## Turned-down words

`i18n/rejected/<code>.json` keeps the words and phrases a language has turned down, under the key of a text
or the start of several keys: `why`, in English, and `by`, a `person` or the `checkers`. A test fails when one
of them comes back in those texts. It looks for whole words: where a language glues an article, a particle or an
ending to the word (Arabic, Korean, Turkish), write it down in those forms too. A person may take back what the
checkers said, by deleting its line. Do not write one down when the correction only adds words to it, nor when the
text was dropped for what it [evokes](never-evoke.md): the file would print it.

## Where a lesson goes

Write one down when the next writer would make the same mistake without it, in the one place of its kind. Where it
corrects a sentence, it takes that sentence's place.

| What was learned | Its one place |
|---|---|
| an English word or phrase that can be read in two ways | its `disambiguation` in `reference.json`, the shortest key over the texts that use it |
| what else an English text means, a rule or advice on a text | the `note` or the `must` in `reference.json`, the shortest key where it holds ([Rules about the rules](#rules-about-the-rules)) |
| a word that is wrong in one language | `i18n/rejected/<code>.json` ([Turned-down words](#turned-down-words)) |
| a step or a label, for whoever works on the texts | this page |
| how an agent does a step, or asks another | the [ominous-i18n skill](../../.claude/skills/ominous-i18n/SKILL.md) and its briefs |
| what no text may bring to mind, and who decides | [What Ominous never evokes](never-evoke.md) |
| how the letters of a script are drawn on the screen | [Screen checks](../../.claude/skills/ominous-design/screen-checks.md) |
| a defect a machine can see, or a limit of what a test sees | the test, or the comment beside it |
| what a user has to know | [Using Ominous](../usage.md) |
| a number that explains one decision | the design of its change, in `openspec/changes/` |

## Rules about the rules

The rules of a text are in the `reference.json` files, under its key or under the start of its key,
which holds for every key below it.

1. One rule is written in one place: the shortest key where it always holds.
2. A longer key adds a rule or makes one tighter; it never makes an exception. A rule with an "if"
   about other texts has to be split, or moved to the key above.
3. It is a `disambiguation` when an English word or phrase can be read in two ways: it says the right one and names the
   other, and only one that people really take: a note that named a muted microphone made readers think of it. It is a
   `must` when a text that breaks it is wrong in any language. Otherwise it is a `note`, which is advice, also on what to
   leave out.
4. A `must` gets wider only by the maintainer's decision, and then its texts are read again in every
   language (`reopen`). A new `must`, or a tighter one: the texts are searched for what breaks it, and the
   maintainer decides on each.
