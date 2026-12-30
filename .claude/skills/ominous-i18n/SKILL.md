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
2. Write one version, then have one other reader check it.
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
   An agent's review records nothing.

## An English text

1. Change `en` in the `reference.json` of its area, then run `tools/i18n.mjs`.
2. `tools/i18n.mjs status` names the texts to read again. Correct each translation when the meaning
   changed; ask a person before `valid`.
3. Search the old words in `docs/`, `README.md` and `openspec/specs/`, which quote the English.
