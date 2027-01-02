---
name: ominous-i18n
description: Write, correct or review a translation of Ominous, or change an English text of the card or the panel. Use when asked to add a language, translate a label, write what a character says in a language, change a text in i18n/, or ask someone to review a translation.
---

# Writing the texts of Ominous

Who does what, the labels, the files and the commands are in `docs/contributing/translations.md`; the
rules of each text are in `i18n/reference.json` and in the `reference.json` of its area
(`i18n/card/reference.json`, `i18n/panel/reference.json`, `i18n/themes/reference.json`). Read those first: this
skill has only the steps, and how to weigh what the readers answer.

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
2. What the work taught goes in its one place: the guide, "Where a lesson goes". Write down the answer to a doubt, so
   that nobody asks twice; propose it also when the same reason would hold in another language, or comes back more than
   once. Look for such a word in what several languages turned down.
3. Run `tests/i18n.test.mjs`, then look at the text on the real card or panel
   (`docs/contributing/development.md`, "See your language") with
   `.claude/skills/ominous-design/screen-checks.md`, before anybody records it.
4. When several languages are due, write them together. Finish every draft, then every first check, recorded; then put
   side by side what was contested, and later the lines of the characters. Contested in one language: correct that one.
   Contested in two or more for the same reason: look at the English or its `note` first, propose a better note, and
   take a change of the English to the maintainer before you write it. A character's scene that went wrong in two has an
   unclear `note`, and the note is corrected. The maintainer gets one list for all of them. No checker reads two
   languages: what it learned on one would colour the other.

## Labels

1. Read what step 1 of "A new language" in the guide names, also for a single label, then write one version.
2. Check that one thing has one name. A text read alone sounds right, so put together all the texts
   about the same thing (start from the words in `disambiguation`, and from `docs/glossary.md`) and
   read them in a row. Real case, Brazilian Portuguese: a line spoke of "changes" not saved yet, the
   usual phrase of other programs, while the buttons said "settings". Now both say "settings".
   - Same thing, two words: choose the one the labels use.
   - Two things, one word: check that each text still says which one it means.
   - The English wavers too: report it, and fix the English first.
   - You changed the name of a setting: read again the texts that show it as a `%1`. Right alone, it can be wrong there.
3. Ask a reader who does not know the case: "what does this text say is wrong?". A question back, or
   the wrong answer, means that the text is reworded, not explained. Then read the English in the
   same way: if it leaves the same doubt, fix it there first, or every language inherits it.
   WORDS-07 in the screen checks is the case this comes from.
4. With nobody who speaks the language, have two checkers read it: "The check", below.

## A new language

With a Speaker, follow "Write or correct your language" in the guide; without one, "Write a language nobody
here speaks", in its order. As a Writer, write the common labels first (the lightest of `status <code>`,
once the files hold `{}`), and look at no evidence before the end of the draft: `measure` asks for every short
label at once, so halfway it shows the words of other projects for the labels still to write. Take a poor result to
the maintainer, with the words that missed (`i18n/evidence/<code>.json` has what the others write), before the check.

When another agent writes, let it search the web before it starts, or give it the results: one that waits for a
permission stops, whatever its brief says.

## The check

The checkers are two agents of different makers, in separate contexts, each started in an empty folder outside the
repository: the brief has all they need. A helper started from your own session is not one: it sees a part of your
conversation. When you cannot have two, there is no check: say so, record nothing, and go on with the lines of the
characters.

1. Give both the brief in `review-brief.md`, started together. `tools/i18n.mjs texts <code>` prints the list, and with
   `--blind` the one that the first of them reads before it. The labels that need a person are in the list too, and stay
   `open` whatever the two say.
2. Record the first answers before you correct anything, with `tools/i18n.mjs checked <code> --contested <key>...`: the
   first count is the one that stays.
3. When the first check contested many labels, more checks do not help: stop, and tell the maintainer that the draft
   needs a person, or another writer.
4. Before you correct, ask each checker, in the same context, about every objection of theirs, those that look right
   included: "What do you know that supports this, and how sure are you? Do you keep it, change it or withdraw it?"
   What is withdrawn stays as it is: a correction would be a text nobody has read.
5. Correct what is still contested. Take a replacement only when its reason holds: a checker may break a length or a
   rule.
6. Give the same two the whole list again, without the blind one, and ask the question of step 4 again. Then record what
   they still contest, which stays `open`; with nothing contested, leave `--contested` out. How it goes in the pull
   request: the guide, "Write a language nobody here speaks", step 5.

## Character lines

Three phases of one character are one job: write them together. With a person who speaks the language, that person
writes or chooses; steps 5 and 6 are then the maintainer's, before the merge.

1. **The type.** Who is this boss, this soldier, for the people who speak that language? One sentence.
2. **What such a person says.** About ten expressions really in use, each with its source. What to stay away from
   goes to the maintainer in private, never in the repository ("What to write down" in
   `docs/contributing/never-evoke.md`). The best sources are people who complain about their own office: they are of
   today, and nobody's work.
   Series, films and their dubbing give the type and the tone, never a name or a catchphrase. For the boss they may
   give a line too, when you find it said in two places that depend neither on each other nor on the work; the rules of
   the soldier forbid it. Search in the language itself. For many languages a quick search finds little: before you
   write that something was not found, make a deeper one and read the pages.
3. **Three ideas for each line**, in the character's voice, not three wordings of one. One of them is always plain,
   with no reference. At most one touch of local colour in a line: more sounds like an imitation.
4. **The filter.** Drop a line that breaks a `must` or the `max`, or that sounds wrong said aloud. Search each line that
   is left on the web, and answer the question of
   `docs/contributing/never-evoke.md` about what you find. Before you drop one for that, read "What is allowed" there; a
   doubt that counts takes the line out before anybody reads it, and with one you are not sure of the line stays in: the
   readers judge. Replace what you dropped.
5. **Two readers** of different makers, new for this job, started together and as the checkers are, with their
   brief in `review-brief.md`. "The question" in `docs/contributing/never-evoke.md` says what to do with an answer that
   misses a part. When you cannot have two, the maintainer chooses every line.

   **The cold test** is their first message, for the boss and the soldier. Before they hear of the character, both get
   every line that passed the filter, whatever its source, in mixed order with three very famous lines and three plain
   sentences of that language, and the brief "What does it recall?".

   - A line is out when it repeats the words of one work or one person, the same or nearly, and one reader says that
     many people of that country would think of it: for the boss, before anything else; for the soldier, also after. A
     line that only recalls one, by a word or a tone, is a doubt, and so is one that the same reader calls an everyday
     phrase as well, whatever comes first. A kind of person that many works have used is not a work, nor is a way of
     talking that people make fun of: for the boss that is what you are looking for.
   - A meme takes no line out, not even with its words: it is a doubt, and the list says where it comes from, how old
     it is, whether the line works for who does not know it, and whether a private person is behind it, filmed by
     chance: then advise against it.
   - An author or a person dead for more than a hundred years takes no line out: the line goes in the maintainer's list
     with the name. Check the date, and that the words are the old ones: those of a later translation or film are
     judged as any other work. The question of `docs/contributing/never-evoke.md` is asked as for any other line.
   - A line is out when both say that nobody says it any more, whatever it recalls. Any other answer on who says it
     today goes beside the line in the list. What only the young say may sound old in two years: look for pages with a
     date. What people of a certain age say may be just right for the boss.
   - Every other answer takes nothing out: what is not "everyday phrase" goes in the maintainer's list as a doubt, with
     whether the line works for who does not know what it recalls. A doubt of this test never counts in step 6: it is
     for the maintainer alone.
   - A reader who misses one of the famous lines, or gives a plain sentence to a work, is not to be relied on in that
     language: none of its answers takes a line out, what it names is a doubt, its "everyday phrase" proves nothing,
     and the list says so. The other reader decides alone on what a line recalls; "nobody any more", which needs both,
     then takes nothing out.

   The famous lines are somebody else's: choose them yourself, and never write them, nor a work that was named, in the
   repository.
6. **The outcome.** First the doubts: a line with one that counts ("How much a doubt weighs" in
   `docs/contributing/never-evoke.md`) is out, whatever the other reader says. Then the same choice from both stays,
   unless a reader hears an imitation in it, or three lines that are not one person. Anything else goes to the
   maintainer before the pull request, a doubt on the bark and a line written by a reader included, once it has passed
   step 4. For each line: what it says word by word, what it recalls there (a punishment of the military service, a
   cliché of the office), who says it today, its length beside its `max`, the readers' reasons, every doubt they named,
   the ones that do not count too, and your advice. This list is private: nothing of what a line recalls goes in the
   pull request. It opens by saying that every line in it is new and that one stays for each place, the others are
   dropped. A line you shortened or changed after the readers is one they have not seen: the list says so. "None" from
   both: one more round of three ideas, then the maintainer.

The shiba only barks, with one word, so it needs no three ideas: write its three lines, and ask the readers what
their brief says about it.

Do not ask a reader how sure it is of a line: that does not tell how good the line sounds. Two readers who agree do.

A line that works better with a word bent for the joke stays out of the three: report it as an alternative, and a
person chooses.

## Asking a person

`tools/i18n.mjs texts <code> <key>...` prints the list; what goes with it is in the guide, "For the
maintainer".

1. Describe the scene with true facts. Outside the lines you show, suggest no words: they come back
   in the answer.
2. Ask for the best version; the reason is optional.
3. For the shiba, ask whether its "wow" means something improper in that language.
4. Record as `read` only what that person said they read, as it is now: a text you corrected after
   their answer goes back to them, unless the words are theirs.

## An English text

Follow "Change the English" in the guide: no translation, and in the pull request whether the meaning
changed. Then:

1. Search the old words in `openspec/specs/` too, which quote the English.
2. Say to the maintainer which texts are now `open` in the released languages (`tools/i18n.mjs status --check`),
   and what the guide offers for each case. The choice is theirs. A `fallback` moves no label: name also the languages
   that show the new English, the ones with that key as `fallback` in `i18n/read/`.
3. For a label of at most three words, propose to run `measure` again in every language: the old evidence no
   longer counts for it.
