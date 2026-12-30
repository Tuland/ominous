---
name: ominous-i18n
description: Write, correct or review a translation of Ominous, or change an English text of the card or the panel. Use when asked to add a language, translate a label, write what a character says in a language, change a text in i18n/, or ask someone to review a translation.
---

# Writing the texts of Ominous

The files, the commands and the record of what a person has read are in
`docs/contributing/translations.md`; the rules of each text are in `i18n/reference.json` and in the
`reference.json` of its area (`i18n/card/reference.json`, `i18n/panel/reference.json`,
`i18n/themes/reference.json`). Read those first: this skill states no rule of its own, only the steps.

There are two kinds of text, and two different jobs:

- **Labels** (`ui.*`) are translated: the same meaning, in plain words.
- **Character lines** (`theme.*`) are not: the writer plays the character. Never call this job
  "translation" in a brief: an agent then stays close to the English words.

For both:

1. In doubt, write the best draft and report the doubt; never hide it behind an English word.
2. Put the answer to a doubt in the `note` of that text, so that nobody asks twice.
3. Run `tests/i18n.test.mjs`, then look at the text on the real card or panel
   (`tools/shoot-card.sh`, `tools/shoot-panel.sh`) with
   `.claude/skills/ominous-design/screen-checks.md`, before asking for the record.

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
5. Have two other readers check it: "The check", below.

## A new language

Follow "Add a language" in the guide, in its order: the common labels alone, `measure`, `status`, and only
then the rest. Take a poor result of the common labels to the user, with the words that missed, before
writing anything else. After the draft, never before, read the rejected words of the nearest language.

## The check

The rule on who may be a reviewer is in the guide, "The check by two reviewers": when you cannot have two
such readers, say so, run no `checked`, and leave the language `ai`.

1. Give both the brief in `review-brief.md`, in separate contexts, started together. One of them reads the
   blind list first.
2. Record the first answers with `checked` before you correct anything: the first count is the one that
   stays.
3. Correct each contested label. Take a replacement only when its reason holds: a reviewer may break a
   length or a rule. Write the word you leave in the rejected words, `by` the `reviewers`, when somebody
   could write it again.
4. When the same reason would hold in another language, propose a `note`.
5. Have both read again what `texts` prints now, and record it. What they still contest goes to a person,
   with both reasons.
6. When the first check contested too much for `partial` (`status` says so), more checks do not help: tell
   the user that the draft needs a person, or another writer.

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

## Asking for a review

The reviewer may be a person or another agent.

1. Describe the scene with true facts. Outside the lines you show, suggest no words: they come back
   in the answer.
2. Ask for the best version and the reason: optional for a person, required from an agent.
3. For the shiba, ask whether its "wow" means something improper in that language.
4. Compare the answers. When a reason comes back more than once, propose a `note`.
5. Record the texts with `tools/i18n.mjs` only after a person who speaks the language has read them.
   An agent's review records nothing in `i18n/reviews/`.
6. Write a word that person turned down in the rejected words, `by` a `person`, with the reason they gave.

## An English text

For a new one, "Add a text" in the guide. For one that changes:

1. `tools/i18n.mjs status <key>` says which languages would change status: tell the user first, as `CLAUDE.md`
   asks.
2. Change `en` in the `reference.json` of its area, then run `tools/i18n.mjs`.
3. `tools/i18n.mjs status` names the texts to read again. Correct each translation when the meaning
   changed; ask a person before `valid`.
4. For a label of at most three words, run `measure` again in every language: the old evidence no longer
   counts for it.
5. Search the old words in `docs/`, `README.md` and `openspec/specs/`, which quote the English.
