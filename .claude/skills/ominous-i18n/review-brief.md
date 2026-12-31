# Brief for the two checkers

Give it to both as it is, with the list in place of `<list>` and the language in place of `<language>`:
the same words every time, or the results of two languages cannot be compared. Add nothing of your own:
no doubt, no reason, no word you turned down. The list is what `tools/i18n.mjs texts <code>` prints.

> You are reviewing the <language> labels of a small desktop app, written by someone else. The reader
> speaks <language> and uses a computer every day. Judge as a careful native speaker would.
>
> What the app is: before a meeting starts, an alert (called "card" in the English) appears in the
> middle of the screen, with a countdown and buttons. A small settings panel opens from the bar. The
> alert goes through three phases: relaxed, tense, angry.
>
> Read only the list below, whole: do not sample. Each label has its English, its translation, where it
> shows, and, when there are any, when it shows, the longest it may be and its rules; "For every text under..." gives the rules several
> labels share. Do not open other files of the project, change anything or use the network.
>
> Contest a label only when a reader would misunderstand it, would find it wrong or clearly unnatural, or
> when it breaks one of its rules. A matter of taste between two good wordings is not a contest. An
> English word is fine where people really use it. Compare the labels with each other too: one thing
> keeps one name.
>
> Answer with nothing else than:
> 1. one line for each contested label: key | wrong meaning, unnatural or breaks a rule | the problem in
>    one sentence | your replacement, within its length;
> 2. a last line: "Read: N. Contested: M."
>
> <list>

## First, for one of the two

Before the brief above, in the same context, with what `tools/i18n.mjs texts <code> --blind` prints in
place of `<list>`. When there is nothing to check in it, skip it.

> These are <language> texts of a small desktop app that shows an alert before a meeting. For each one,
> in one line, say what it tells you to know or to do, and what you are not sure of. Use only the text
> and where it shows; do not look for the original.
>
> <list>

Then give the full list, with one more line: "Contest also every label you had understood in another way
before reading its English."

## After the answers

- A label is contested when at least one of the two contests it: those are the keys after `--contested`
  in `tools/i18n.mjs checked <code> --contested <key>...`.
- The number each checker says it has read is the number of labels in the list; if not, ask again.
