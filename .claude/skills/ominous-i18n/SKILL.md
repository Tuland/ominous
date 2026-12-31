---
name: ominous-i18n
description: Write, correct or review a translation of Ominous, or change an English text of the card or the panel. Use when asked to add a language, translate a label, write what a character says in a language, change a text in i18n/, or ask someone to review a translation.
---

# Writing the texts of Ominous

Who does what, the labels, the files and the commands are in `docs/contributing/translations.md`; the
rules of each text are in `i18n/reference.json` and in the `reference.json` of its area
(`i18n/card/reference.json`, `i18n/panel/reference.json`, `i18n/themes/reference.json`). Read those first: this
skill states no rule of its own, only the steps.

Find your role in the guide's first table before anything else. An agent is a **Developer** when the
English changes, a **Writer** when nobody who speaks the language is there, a **Checker** when it was given
the brief, and the hand of a **Speaker** or of the **Maintainer** when it types what they said. It never says
`read` for itself, and runs `fallback`, `same-meaning`, `reopen` or a change of `RELEASED_LANGUAGES` only on
the maintainer's yes.

There are two kinds of text, and two different jobs:

- **Labels** (`ui.*`) are translated: the same meaning, in plain words.
- **Character lines** (`theme.*`) are not: the writer plays the character. Never call this job
  "translation" in a brief: an agent then stays close to the English words.

For both:

1. In doubt, write the best draft and report the doubt; never hide it behind an English word.
2. Put the answer to a doubt in the `note` of that text, so that nobody asks twice.
3. Run `tests/i18n.test.mjs`, then look at the text on the real card or panel
   (`docs/contributing/development.md`, "See your language") with
   `.claude/skills/ominous-design/screen-checks.md`, before anybody records it.

## Labels

1. Read Omarchy's own texts in that language first: how it addresses the reader, its usual words.
2. Read the words that language has already turned down (`i18n/rejected/<code>.json`), then write one
   version.
3. Check that one thing has one name. A text read alone sounds right, so put together all the texts
   about the same thing (start from the words in `disambiguation`, and from `docs/glossary.md`) and
   read them in a row. Real case, Brazilian Portuguese: a line spoke of "changes" not saved yet, the
   usual phrase of other programs, while the buttons said "settings". Now both say "settings".
   - Same thing, two words: choose the one the labels use.
   - Two things, one word: check that each text still says which one it means.
   - The English wavers too: report it, and fix the English first.
4. Ask a reader who does not know the case: "what does this text say is wrong?". A question back, or
   the wrong answer, means that the text is reworded, not explained. Then read the English in the
   same way: if it leaves the same doubt, fix it there first, or every language inherits it.
   WORDS-07 in the screen checks is the case this comes from.
5. With nobody who speaks the language, have two checkers read it: "The check", below.

## A new language

With a Speaker, follow "Write or correct your language" in the guide; without one, "Write a language nobody
here speaks", in its order. As a Writer, write the common labels first (the lightest of `status <code>`,
once the files hold `{}`), look at no evidence before, then run `measure`. Take a poor result to the
maintainer, with the words that missed, before writing anything else.

## The check

Who may be a checker is in the guide: when you cannot have two such readers, say so and record nothing.

1. Give both the brief in `review-brief.md`, in separate contexts, started together. One of them reads the
   blind list first.
2. Record the first answers with `checked` before you correct anything: the first count is the one that
   stays.
3. Correct each contested label. Take a replacement only when its reason holds: a checker may break a
   length or a rule. Write the word you leave in the turned-down words, `by` the `checkers`, when somebody
   could write it again.
4. When the same reason would hold in another language, propose a `note`.
5. Give both the whole list again (`texts` prints it), and record the answers. Name what they still contest
   in the pull request, with both reasons.
6. When the first check contested many labels, more checks do not help: tell the maintainer that the draft
   needs a person, or another writer.

## Character lines

1. Read the scene: who speaks, to whom, when, in what mood.
2. Write three lines from three different ideas, not three wordings of one.
3. Drop the ones that break a `must` or the `max`.
4. Show the rest to two other readers in separate contexts, better of different kinds: in mixed
   order, without saying which one you prefer. Each picks one, or writes a better one, and says why.
5. Both pick the same: keep it. They differ: a person decides.

Do not ask an agent how sure it is: that number does not tell how good the line sounds. Two readers
who agree do.

A line that works better with a word bent for the joke stays out of the three: report it as an
alternative, and a person chooses.

## Asking a person

`tools/i18n.mjs texts <code> <key>...` prints the list; what goes with it is in the guide, "For the
maintainer".

1. Describe the scene with true facts. Outside the lines you show, suggest no words: they come back
   in the answer.
2. Ask for the best version; the reason is optional.
3. For the shiba, ask whether its "wow" means something improper in that language.
4. When a reason comes back more than once, propose a `note`.
5. Record as `read` only what that person said they read, as it is now: a text you corrected after
   their answer goes back to them, unless the words are theirs.
6. Write a word that person turned down in the turned-down words, `by` a `person`, with the reason they gave.

## An English text

Follow "Change the English" in the guide: no translation, and in the pull request whether the meaning
changed. Then:

1. Search the old words in `openspec/specs/` too, which quote the English.
2. Say to the maintainer which texts are now `open` in the released languages (`tools/i18n.mjs status --check`),
   and what the guide offers for each case. The choice is theirs.
3. For a label of at most three words, propose to run `measure` again in every language: the old evidence no
   longer counts for it.
