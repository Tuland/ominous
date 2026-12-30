# Design

## Context

See `proposal.md` for the reasons. What the code gives today:

- `tools/i18n.mjs` writes `en.json`, and keeps `i18n/reviews/<code>.json`: a mark of the two texts and a
  day, for each text a person has read. `unread()` lists what is left, with why.
- 141 texts: 132 labels (`ui.*`) and 9 character lines (`theme.*`). A person has read all of them in
  Italian and Brazilian Portuguese.
- The source is the public server of amaGama, a translation memory of free software: for an English
  text it answers with the translations it knows and how many projects use each. It needs no account.

Measured on 2026-12-30 against that server, Italian and Brazilian Portuguese:

| Question | Result |
|---|---|
| Labels of at most three words, without values, names or line breaks | 60 of 132 |
| Of those, with an answer | 42 in Italian, 41 in Portuguese |
| Longer texts tried (6 texts, 2 languages) | no answer |
| "title" asked as written, and as "Title" | 57 projects, and 541 |
| "MEETING" asked as written, and as "Meeting" | none, and 34 |
| Default question, and only exact matches up to 30 (`min_similarity=100&max_candidates=30`), for "Dismiss" | 273 projects, and 351 |
| Five questions at once | refused (429); one at a time, with a pause, all answered |
| One language, one question at a time | under two minutes |

## Goals / Non-Goals

**Goals:**

- The same files give the same weights and the same status on any machine, with no network.
- `reference.json` stays short for who translates: one mark, no numbers.
- Every threshold is in one place, and says it is provisional.

**Non-Goals:**

- Telling whether a translation is right. The evidence says what other projects write; a person or two
  reviewers judge.
- A tool that asks the reviewers. The skill says how to; the script records what they answered.

## Decisions

### 1. The evidence is kept by English text, not by key

`i18n/evidence/<code>.json`:

```json
{
  "asked": "2026-12-30",
  "labels": {
    "dismiss": { "sources": 351, "used": { "ignora": 164, "chiudi": 66, "annulla": 16 } }
  }
}
```

The name of an entry is the English label in lower case, without the final mark. So the button "Dismiss"
and the hint "dismiss" share one entry, and when the English of a label changes its old evidence is no
longer found: nothing has to notice that it is out of date. By key, an entry would need a mark of the
English, as the review record has. Two labels with the same English share the evidence, never the share:
each one's own translation is compared with it.

`sources` is the sum of the `sources_count` of every row kept by `tally` (decision 2), the ones beyond the
three written included; it is the n of decision 3. `used` has the three translations with most projects,
and between equals the first in alphabetical order.

One date for the file, since the server publishes no version of its data. `measure` writes the file whole.

`plain(text)` makes two texts comparable: lower case, one space, no accelerator (`_Save`, `&Save`,
`(S)`), no ellipsis or final mark. Every comparison goes through it: our English with a row's `source`, a
row's `target` with the others and with our translation.

A missing file means no evidence, as a missing review record means nothing read. A file that is not JSON
stops the command, as it does today for every file of `i18n/`: the script writes them, and a test reads
the ones in the repository.

### 2. What is asked, and what is accepted

`measure <code>` asks for the labels of at most three words, without a `%1`, a line break or one of the
`names` of `i18n/reference.json`: those get no answer, and our names stay out of the requests. The code
must be one of `languages()`, so a path is refused before anything is asked or written; a new language has
its first labels written before its evidence (decision 9). The question is

    https://amagama-live.translatehouse.org/api/v1/en/<code>/unit/<label>?min_similarity=100&max_candidates=30

with the code written with an underscore (`pt_BR`) and the label as `plain` gives it, its first letter a
capital, encoded for an address (`Next%20monitor`): most projects write labels that way, and the server
tells "Title" from "title" and from "TITLE". Only the exact matches are asked, up to 30, or the count
would stop at the five best.

One question at a time, 0.3 seconds apart. A question fails when it takes more than 10 seconds, is
redirected, or its answer is not a 200, is over 256 KiB, or is not a JSON list; it is tried again after 3
and after 8 seconds, and then the command stops, names the label and writes nothing. The answers are
outside data that ends in a file people and agents read. So `tally(rows, text)` keeps only a row whose
`plain(source)` is the `plain` of our English, whose `sources_count` is a positive safe integer and whose
`target` is a text, not empty, of at most 60 characters, without the characters of `HIDDEN_CHARACTERS`
(`logic/values.mjs`).

`measure` receives `fetch` and the wait, so that the tests give their own: the address, the refusals and
the retries are tested, and no test uses the network.

### 3. The weight

For one language, `share(code, key)` is the part of the projects that write the label as we do: 0 when
ours is not among the three most used. The weight of the evidence is 1 minus the centre of the Wilson
interval at 95% for that share:

    centre = (share + z²/2n) / (1 + z²/n)        z = 1.96, n = projects

With many projects it is the share; with one it stays near one half (0.40 for a single project that
agrees), so a rare label never looks easy. The lower end of the interval was turned down: it treats
"few projects" as "hard".

    weight = 1                                       not calculable, or contested as it is now and
                                                     not read by a person
           = max(mean over it and pt-BR, own)        otherwise; a language without evidence counts 0.5
                                                     in the mean, and is left out of the max

The mean over the two languages people have read says how hard a label is; the language's own evidence can
only raise it. Taking only the language's own would call a label easy where the server knows few projects.
The two languages are a constant, not "every language read whole": otherwise one Italian text out of date
would move the weights of every language.

Result on the real texts: 17 labels at 0.8 or more (8 declared, 9 measured), 20 under 0.4, 84 with no
evidence at 0.5; the 132 labels weigh 69.3 in all.

### 4. What is declared not calculable

`"calculable": false`, a mark in `reference.json` that holds for every key below, as every rule there:

| Key | Why |
|---|---|
| `theme` | A character's voice. No project says these lines, and a line that sounds wrong spoils the character |
| `ui.card.button.join`, `ui.card.button.dismiss` | Swapped or unclear, the user misses the meeting |
| `ui.card.link.unknown`, `ui.card.link.lookalike` | The warning about a link |
| `ui.panel.ask.save`, `ui.panel.ask.reset` | The question before a file is written or settings are lost |
| `ui.panel.choice.strategies`, `ui.panel.seconds.appears` | A person had to correct them in a language already read |

The reasons go in the guide, not beside each mark: they are three, and a translator does not need them.
A text a person corrects later joins the list unless the cause was fixed in its English or its rules: a
step of the guide after a correction, which a person judges and no test checks.

The name of a key ("Enter") is not in the list, though its rule is the keyboard and not what projects
write. The mean of the two languages keeps it at 0.73 or more, so a frequent wrong word cannot make it
light. Below 0.8 it can still be among the labels a `reviewed` language leaves unread, as any other label
there: that is the margin of 90%, and `status` names what is in it.

### 5. The characters are a condition of their own

The mark on `theme` gives every line weight 1, so "every text of weight 0.8 or more is read" already
includes all the lines: no second rule, and a new character is covered the day it is added. The
percentage counts the labels only. Mixed together, the nine lines are 12% of the weight: a language could
reach 88% with no character read, which is the case that must not pass.

### 6. The check by two reviewers

`i18n/checks/<code>.json`, apart from `i18n/reviews/`, which keeps meaning "a person":

```json
{
  "first": { "labels": 132, "contested": 17 },
  "labels": { "ui.card.untitled": { "mark": "5f0c...", "en": "91ab...", "contested": false } }
}
```

`checked <code> [<key>...]` means: two reviewers of different makers have read every label that no person
has read and that had no check up to date; the keys are the ones at least one of them contests. `mark` is
`markOf`, as in the reviews; `en` is the same hash of the English alone, for decision 12. An entry stays
until a later check writes it again, whole: a contested label keeps `contested: true` and its old mark
while its text is corrected. `first` is written once, with all the labels the language had. It counts them
all, and not only the ones read then, because the first check of a language a person has read whole comes
with a new text (decision 14): one label contested of one would keep it from ever being `partial`, if one
day less than 90% of it was read. After the corrections every label passes, and only the first count tells
how good the draft was. The limit compares its two numbers, never the labels of today. A key that is not among the
labels to check, a label not written yet, or a language without files, is refused and nothing is written. A missing file means that nobody
checked, so the language cannot be `partial`.

The script cannot know who the reviewers were. That they are two, of different makers and in separate
contexts is a rule of the guide, stated as strict (one may be of the maker that wrote the texts): with one
reviewer, or two of the same maker, `checked` is not run and the language stays `ai`. A person who reads
can always take the place of the reviewers.

### 7. The status

| Status | Every text of weight ≥ 0.8 read by a person | Labels read by a person | The other labels |
|---|---|---|---|
| `reviewed` | yes | ≥ 90% of their weight | free |
| `partial` | yes | any | passed by two reviewers; `first.contested / first.labels` ≤ 20% |
| `ai` | anything else | | |

A percentage beside the status, not a fourth status between `partial` and `reviewed`: the number already
says it. The 90% leaves room for up to 25 light labels: one new label does not take `reviewed` away.

The status is computed strictly: when a heavy text changes, the language is `ai` until a person reads it.
Neither the plugin nor a release uses the status yet, so nobody loses a language. A language already
shipped must not disappear because we changed one English word: what the plugin does then belongs to the
change in which it reads a status.

### 8. The thresholds

`WEIGHTS` in `tools/i18n.mjs`: `heavy` 0.8, `reviewed` 0.9, `contested` 0.2, `unknown` 0.5, `common` 0.4,
and the two languages. Its comment says that they were chosen, not measured, and what would change them:
the first languages where a person reads what the reviewers passed. The guide and the skill name the
constant instead of copying the numbers. The tests of the spec's scenarios hold the limits on both sides
(26 and 27 of 132, a label just under and just at each threshold), so a changed constant fails until the
spec changes too.

### 9. The entry exam is the common labels

An agent may write a language badly, and two reviewers may both know it badly. Before the whole draft, the
skill has the agent write the light labels first (under 0.4 in the two languages already read), without
looking at any evidence; then `measure` runs, and `status` says how many of those with evidence are among
the three most used of that language, or that there is no evidence yet. A first idea was a fixed list of
twenty words: measured on six languages, it gave between 17 of 19 and 20 of 20. The light labels ask the
same question with no list to keep: 16 of 19 in a draft language. A poor result is taken to the user, who
decides whether to go on; no threshold is written, since no bad language has been seen yet.

### 10. One file

Weights, evidence, checks and status stay in `tools/i18n.mjs`, which already owns the records: they share
`languageIn`, `markOf` and `unread`. A second module would need a named reason ("Strong rules"), and there
is none.

### 11. The same list and the same instructions for every review

The share of contested labels means something only if every language is judged by the same rule. The brief
used for the Filipino draft becomes `.claude/skills/ominous-i18n/review-brief.md`: a label is contested when a
reader would misunderstand it, find it wrong or clearly unnatural, or when it breaks one of its rules, never
for a taste between two good wordings; one line for each contested label, with its key, the problem and a
replacement; the count of the labels read at the end.

`texts <code>` prints what they read: the labels no person has read and no check covers, each with its
key, the English, the translation and every field of its entry in `reference.json`. The entries without a
text of their own (`ui`, `ui.panel`, `ui.card.button`...) are printed once, before the first label they hold
for: "breaks one of its rules" includes the shared ones. After the corrections it prints only what changed,
so the second check needs no list made by hand.

`texts <code> --blind` is for one of the two, before the full list: only the text, with each mark at its
example, and `where`, numbered. No key and no `when`, which tell the meaning. The reader writes what each
text tells them to know or to do; then they get the full list, and contest what they had understood
otherwise. It prints only the labels whose English has more than three words, a mark or a line break, and
the ones written again after being contested, whatever their length: those whose entry in the check says
`contested` and has an old mark. A label with plural forms shows them all. Measured on the Filipino draft:
12 of the 17 contested labels were among those 66, 5 among the 66 short ones, which say little when read
alone. A blind reading of every label, or by both, costs more and finds little more.

### 12. What a person changes after the reviewers

For a label the reviewers passed and a person has read, the check and the review each hold a mark. Equal:
the person kept it. Different, with the English still the one of the check (`en`): the person changed it.
`status` prints "a person changed 3 of the 20 labels the reviewers had passed". Three conditions, or the
label is out of both numbers: the last check passed it, the person's reading is of the text as it is now,
and the English is still the one of the check. No other file is needed, only `en` in the check, and no
status depends on it: it is the evidence that decision 8 waits for. `checked` leaves alone the labels a
person has read, or it would erase the comparison.

### 13. Rejected words

`i18n/rejected/<code>.json`, by key or by the start of a key, as the rules of `reference.json`:

```json
{
  "ui.panel.result": { "limpar": { "why": "for a cache or a history, not for a file", "by": "person" } }
}
```

The word chosen is not written: it is the text itself, and a copy would go out of date. `by` is `person` or
`reviewers`: a later person may overturn the reviewers without asking anybody. The reason is in English, so
that who writes another language can read it; the word is not, and `CLAUDE.md` gets the exception.

An entry is a word or a phrase. `problems()` looks for it in every form of the texts under its key, in
lower case and with its accents, as a run of whole words: the words are those of `Intl.Segmenter` for that
language, since `\b` takes "é" for a space and Japanese has none. So the record is a check and not only a
page to remember: in a past trial an agent, asked to review the Portuguese lines, would have put back
wordings a person had already turned down.

Where a lesson goes: into the `note` or `disambiguation` of `reference.json` when it is about what the
English means, because it holds in every language; into `rejected/` when it is about one word of one
language. From the Filipino draft, whose reasons no native speaker has confirmed yet:

| Key | The note gains |
|---|---|
| `ui.card.notice.quiet` | About the alert: "muted" alone is read as the microphone |
| `ui.card.notice.closing` | %2 counts down; it is not a time of day |
| `ui.panel.file.today` | Exported today, not "from today on" |
| `ui.panel.section.timing` | Not rhythm |
| `ui.panel.choice.characters` | Not "only one", as if a single character existed |
| `ui.panel.result.resetUncleared` | Some were reset and some were not; not "none was" |
| `ui.panel.tip.test` | The meeting starts a minute from now; it does not have a minute left |

Two more remarks touch texts already shipped, and are left to the user, outside this change: "here" on the
button that brings the card back (Italian "Riporta qui"), and "save in “%1”", where %1 is the place to
open and not the place where the settings go (English, Italian and Portuguese).

The entries for Italian and Portuguese come from the archived changes and the working notes, not from reading
every past session again.

### 14. A new language, and a new text

A new language is written straight into `i18n/<area>/`, on a branch: every command here needs its files there.
But the plugin reads those folders as they are, so a language reaches `main` only whole and with its status
known. The guide says both.

After its draft, the writer reads the rejected words of the nearest language, two at most, and asks of each
"does this problem exist here too?". After and not before, or the answers of the other language get copied
where the same word means something else. The reviewers do not get them: they judge without hints. No list of
near languages is kept: the writer says which one was read. The rejected words of the language itself are read
before writing.

A new text has a section of its own in the guide: its entry in `reference.json` (where, when, the longest
length, whether one of the three reasons of decision 4 holds), the text in every language, `measure` when the
label is short, the two reviewers, and what `status` then asks of a person. The two reviewers read it in
every language, `reviewed` ones too: under 0.8 that language keeps its status with the label unread, and
nobody else would look at it.

### 15. A change of status is never silent

One edited English word can take two languages from `reviewed` to `ai`, and whoever edits it may never
open the translations. So the status is recorded, `i18n/status.json`:

```json
{ "it": "reviewed", "pt-BR": "reviewed" }
```

Only `tools/i18n.mjs status --record` writes it. It means "the user has been told", and prints the changes
it records. Every other command that can cause a change (`reviewed`, `valid`, `reread`, `checked`,
`measure`, and the script with no arguments, which writes the `en.json` files) prints them and leaves the
record alone. A test in `tests/i18n.test.mjs` fails while the two differ, with the same lines. Nobody has
to read a text to pass it: only to record what happened, and the diff then shows it to a person. It holds
the status and not the percentage, which moves at every reading.

It is not a file of `generated()`: the skill has the agent run the script after every edit of an English
text, so the record would follow by itself, and the tests would pass with nobody told.

The line gives the reason from the conditions of decision 7, whatever caused the change (a text, a reading, a
mark, the evidence, a threshold): going down, the ones the recorded status no longer meets; going up, the ones
the new status meets.

    it: reviewed -> ai: to read ui.card.button.join (1.00)
    fil: ai -> partial: 30 heavy texts read, the other labels passed, 13% contested at the first check
    es: new -> ai: to read 9 lines and 17 labels; no check by two reviewers
    fil: partial -> gone: no texts in i18n/

`status <key>...` answers before the edit: for each language, the status computed now against the one
computed as if those texts were to read again. It writes nothing, and refuses a key that does not exist.
It cannot answer for what is not a text of today: a new text or character, one taken out, a mark, a
threshold, a language. There the agent says beforehand that the status can change, and the commands say
whether it did.

Telling the user is a rule for the agent, in `CLAUDE.md` and not in the skill, since who changes an
English text may not have loaded the skill: in the proposal of a change and before the edit, when a
language can change status; and as soon as one does, before `status --record`, with what would bring it
back. The test cannot know that the user was told. It makes forgetting take one more command, whose name
and help say what it means.

Turned down: comparing with the last commit, which needs a second copy of `i18n/` from git and forgets the
change once it is committed; a warning that fails nothing, which nobody reads.

## Risks / Trade-offs

- [The server closes, or changes its answers] → The evidence is in the repository, and nothing else needs
  the server. Without it, a new language has only the mean of the two languages.
- [The evidence describes desktop programs, and "Back" or "Theme" may mean something else there] → That is
  what a high weight says: 9 of the 17 heavy labels were found this way, and a person reads them.
- [Many projects copy the same wrong word] → The two reviewers read every label, not only the heavy ones.
- [Two reviewers can miss the same mistake] → The status says `partial`, never `reviewed`.
- [Words of other projects in our repository] → At most three words for a short label, with a count: facts
  about use, not a copy of anybody's file.
- [A rejected word is right in a new sentence] → The entry names a key, so the word is free elsewhere; to
  use it there, the entry is removed in the same change, and the reviewer of the change sees both.
- [The blind reader opens the files] → The brief gives only the printed list; nothing can prove it.
- [Somebody runs `checked` after one reviewer] → Only the guide forbids it; a review of the pull request
  asks who read.
