# Design

## Context

See `proposal.md` for the reasons. What the code gives today:

- `components/Texts.qml` gives every text to the card, the panel and the service, each with an object of its own. It
  reads `i18n/<area>/` through Omarchy's `Commons.Translations`, which always follows Omarchy's language and looks a
  text up in the language, then its base language, then English. It has no way to leave one of the three out, and
  it shows its three maps (`languageStrings`, `baseStrings`, `englishStrings`).
- `tools/i18n.mjs` keeps three records and computes a status from them. The plugin reads none of it.
- A key of `ominous.json` reaches the card in the payload (`look` in `logic/payloads.mjs`), and the panel in the
  service's status, by the service object or by IPC.
- `.githooks/pre-push` runs `tests/run.sh --unit` and blocks the push when a test fails. On GitHub one job runs the
  same command.

Measured on 2026-12-30, on 755c781:

| Question | Result |
|---|---|
| Texts | 141: 9 lines and 132 labels; 8 labels are marked `"calculable": false` |
| Label of `it` and `pt-BR` under the new rules | `read`: no text of either is waiting |
| Texts of weight 0.8 or more in `it` and `pt-BR`, with today's evidence | 27: the 9 lines and 18 labels |
| Status today after any one of those 18 labels changes | `ai`, with 98.6% to 98.8% of the labels' weight still read |
| `i18n/<area>/<code>.json` written again by `JSON.stringify(texts, null, 2)` | the same bytes, in all six files |
| Regional codes of Omarchy with their base language among its codes | one pair, `pt-BR` and `pt` |
| After a plugin update, Omarchy 4.6.3 | the old code runs until the shell restarts |
| Languages in 0.5.0 | none: `i18n/` came later |

The names were tried on readers with no documentation. Of six who met `reviewed`, four took it for "checked by the
reviewers". For a text shown in English, `deferred` said so to nobody in four, `fallback` to all four; none of them
saw that a person had chosen it, so the guide and the command say it.

## Goals / Non-Goals

**Goals:**

- One place says which languages show, and the plugin, the tools and the tests read it.
- Nothing a contributor writes in a record can show or hide a language or a text.
- Whoever changes the English can finish without saying anything they cannot judge.
- The plugin gets one decision and one key, and no new file to read.

**Non-Goals:**

- A way to choose a language inside Ominous, or to turn on one language and not another: only Omarchy's language is
  ever in use, so one key is enough.
- Telling the user, on the card or in the panel, that a language not released exists.
- Proving who read what: the record says what was declared.

## Decisions

### 1. The list is a constant in `logic/languages.mjs`

```js
/** The languages shown to everybody, beside English. How one gets in: docs/contributing/translations.md. */
export var RELEASED_LANGUAGES = ["it", "pt-BR"]

/** Whether the texts of a language may show. */
export function showsLanguage(code, allowAi) {
  return code === "en" || allowAi === true || RELEASED_LANGUAGES.indexOf(code) >= 0
}

/** The text of an English entry for a count: "one" for 1, else "other", the two forms English has. */
export function englishForm(entry, count) { ... }
```

A new module, because three readers need one answer (`components/Texts.qml`, `tools/i18n.mjs`, the tests) and no
module of `logic/` is about languages. Turned down:

- *A file `i18n/released.json`.* A file can be missing or broken, and then a released language would disappear: the
  thing this change exists to prevent. It would also be the first record the plugin reads.
- *A folder for the languages not released.* Releasing one would move three files, and every command and test would
  look in two places.
- *Reading the labels.* They go down when a text changes, so they cannot decide.

### 2. Where the gate is

`Texts.qml` gets one property, `allowAi`, and asks `Logic.showsLanguage` for Omarchy's language and for its base. For a
key:

```
the language has the text  --> may it show?  yes: tn()   no: English
the base language has it   --> may it show?  yes: tn()   no: English
neither                    --> English
```

`tn()` of `Commons.Translations` keeps choosing the plural form for a language that shows. For English it cannot be
asked, since it would answer with the language, and it does not export its plural rules: hence `englishForm`. It is in
`logic/`, since it chooses among written texts and builds none; `Texts.qml` then imports `logic/` and nothing of `view/`.
`weekday()` follows the same answer: Omarchy's format when the language or the base that gives the panel's texts may
show, else English.

A language that is not released and whose base is released shows English, not its base. With the languages Omarchy
lets one choose this cannot happen: of its four regional codes only `pt-BR` has its base among them, and it is
released (`es-MX`, `zh-CN` and `zh-TW` have none). The other way round matters: a Brazilian `fallback` must not come from
a `pt` that is not released, and the gate on the base sees to it. If `pt` is released one
day, that text comes from `pt`, which is vouched for too.

`textsOf(code, allowAi = false, folder = FOLDER)` of `tools/i18n.mjs` makes the same choice under node: it asks
`showsLanguage` too, and needs no `englishForm`, since node has the plural rules. The live block "language" of
`tests/live.sh` compares the two on one copy of `i18n/`: that is why it takes a folder.

### 3. The key

`allowAiTranslations`, a field of `CONFIG_FIELDS` with `checkBoolean`, `false` by default, in no list of the panel's
keys, so `set` refuses it as it refuses `captions`. It reaches:

- the service's texts (the characters' lines, the test meeting) from `effectiveConfig`;
- the card through `look()` and `normalizePayload`, where anything but `true` is `false`. It is not one of
  `CARD_TIMING_KEYS`: an open card follows it at its next update, as it follows the join hosts. The character's line
  comes in the same payload, so keeping the old value would mix two languages on one card;
- the panel from `status.config`, the same on both of its paths; `false` until a status arrives;
- the still card of `tools/still-payload.mjs`, which passes `true`: whoever takes a picture of a language asks for it.

A demo of the panel keeps the default, `false`, as every setting: `panel-demo` lets nothing of the user in. So a demo,
and a picture of `tools/shoot-panel.sh`, is in English for a language not released. Whoever writes one looks at the
real panel ("See your language", decision 11).

While no language waits for the key, `docs/configuration.md` says so. A test asks for that sentence as long as the README
has no "To unlock", and not by the files of `i18n/`: the pull request of whoever writes a language stays green (decision
10), and the maintainer who lists the first one takes the sentence out.

### 4. The label of a text

One function, `labelOf`, from the texts, the two records and the mark `needsPerson`:

| The language has the text | The record says, of this English and this translation | Label |
|---|---|---|
| no | a `fallback` | `fallback` |
| no | anything else | `open`: not written |
| yes | a person read it | `read` |
| yes | two checkers passed it, and it does not need a person | `checked` |
| yes | two checkers passed it, and it needs a person | `open`: needs a person |
| yes | one of them contests it | `open`: contested |
| yes | nothing, but there is an entry about other words | `open`: English changed, text changed, or both changed |
| yes | nothing | `open`: new |

First row that fits. `needsPerson: true` replaces `calculable: false`, on the same nine entries of the references: it
is about who may judge, and "calculable" named the weight. A test keeps the list of the keys that have it.

The label of a language is the one of its weakest text, in one line of code. The plugin reads no label.

Turned down: *no names, only counts*. The maintainer wants a name for each thing, and numbers to compare over time.
*A status with limits*: what this change removes. *A label stored in a file*: it goes stale, and then needs a command
and a test to agree with the texts.

### 5. The two records

`i18n/reviews/` becomes `i18n/read/`, after the label. Its entries, and the ones of `i18n/checks/`, hold the hash of the
English and the one of the translation, apart:

```json
"ui.card.untitled":     { "en": "1f0c…", "text": "9a3e…", "read": "2026-12-30" }
"ui.card.button.join":  { "fallback": "2027-01-10" }
```

Today a reading holds one mark of the two together, so when it no longer fits nobody can say which of the two
changed. `same-meaning` needs to know. The two real records are converted once, with the days they have, by a script
that is not kept; before and after, no text of `it` and `pt-BR` is waiting.

A `fallback` is in the record of the readings and not in a file of its own: it answers the same question, "who
vouches for this text?", and nothing new has to be read, moved or removed. It counts only while the language lacks the
text. `problems()` names an entry of either record that is not as the tool writes it, since an entry can be written by
hand.

### 6. The commands

| Command | What it does |
|---|---|
| `read <code> <key>...` | writes the entry of each text with today's date; refuses a text the language lacks |
| `checked <code> [--contested <key>...]` | writes an entry for every label of the list to check; the first time, how many and how many contested. A key without `--contested` is refused: beside `read <code> <key>` it would say the opposite |
| `fallback [<code>] <key>...` | takes the texts out of `i18n/<area>/<code>.json`, prints them, writes the day |
| `same-meaning [<code>] <key>...` | puts the new English in the entries whose translation is still the one of the entry |
| `reopen [<code>] <key>...` | takes the entries out of both records |
| `status [<code>] [--check]` | decision 7 |
| `texts <code> [--blind]` | the list for the two checkers: every label that is written and nobody has read |
| `texts <code> <key>...` | the list for a person: numbered, with no rule for writers, the keys at the end |

A code is told from a key because no key can be one: every key starts with `ui.` or `theme`. Each command reads
everything before it writes anything. `measure` stays as it is.

`same-meaning` with languages read at two different points: Danish was read with English A; the meaning then changed to
B, Italian was read again and Danish was not; now a comma makes it C. Taking B for C is right, taking A for C vouches
for a text nobody judged. So when the entries come from more than one English, the command stops, says which
languages come from which, and wants a language. Turned down: looking for the older English in git, which works only
where the history is whole.

The list for the checkers is the whole one at each check. Today the second has only what changed, and a label that
shares its verb with a corrected one is then read by nobody. A label they pass that needs a person is recorded and
stays `open`: they still compare it with the others.

Commands that go away: `reviewed`, `valid`, `reread` (the new names say who decides what), `status <key>` and
`status --record` (nothing is stored).

### 7. `status`

```
language  label    released  read  checked  fallback  open
it        read     yes        141        0         0     0
pt-BR     read     yes        141        0         0     0
```

The columns have a fixed width, `settled` the longest label, so that two tables differ only in the rows of a language
that changed.

`status <code>` prints that row, the numbers of the checks (contested at the first one; how many a person changed
after; the common labels, when there is evidence), and every text that is not `read`: its label, the reason or the
day, the weight, the key, the heaviest first. The numbers decide nothing.

`status --check` prints the open texts of the released languages and exits 1 when there are any, with the line "For
the maintainer: docs/contributing/translations.md, 'For the maintainer'".

It is a second job of `.github/workflows/tests.yml`, "languages (for the maintainer)", with the same first steps as `unit`
and the script as its command; the task `i18n` of `mise.toml` is for who works on a machine of their own. In the unit tests it would stop
the push of whoever changed the English, whose only way out is `--no-verify`, and on GitHub it would hide a real
failure in the same job. A red job on a branch is what it means: the text is not ready to be released.

Two versions are compared with the tool of each: the release step unpacks the last tag in a temporary folder and runs
its own `status` there. No option, no code that reads old records.

### 8. What the unit tests keep asking

`problems()` keeps everything about form, for each language. It no longer reports a missing text, nor a language
with no record, and a text a language lacks counts with its English in the line it shares. `tests/i18n.test.mjs` asks
that each code of the list is one of `languages()`: it fails for a code with no file at all, never for a missing text,
or `fallback` would break it. `tests/themes.test.mjs` asks for the English lines of each character.

### 9. Removed and renamed texts

Writing the English files, the tool has the old English (`en.json` on disk) and the new one (`reference.json`):

- a key of the old one that the new one lacks is **gone**: it leaves each `<code>.json`, both records and the
  rejected words;
- a key that is gone and a key that is new with the same English are a **rename**, when there is one of each: the
  entry moves everywhere. More than one: they count as gone and new, and the output says so.

A key of a translation that the old English did not have either is a mistake of whoever wrote it: it stays, and
`problems()` names it. In the records, any key the English lacks goes, as today. A start of several keys in the
rejected words goes when no key is left under it.

Today only the records follow, and a person edits each language by hand: with forty languages nobody would.

### 10. README and docs

In the docs a released language is "ready to use", and one that is not is "to unlock"; `docs/glossary.md` gets both. In
the code and in the contributor pages it is "released".

`README.md`, the whole section "Languages" (the old sentences "There is nothing to set in Ominous" and the one on
commands go away; `docs/usage.md` already says what stays in English):

> The card and the bar panel follow the language of Omarchy.
>
> **Ready to use:** `en, it, pt-BR`
>
> Names: [Languages](docs/usage.md#languages). A wrong word, a language you miss, or one you can check?
> [Open an issue](https://github.com/Tuland/ominous/issues). To write one:
> [Translations](docs/contributing/translations.md).

With the first language to unlock, a line comes after "Ready to use", and "Names" becomes "Names, and how to unlock one":

> **To unlock** (not ready yet, such as those written by an AI that no person has checked): `ar, bg, …`

`README.md`, a new section "Update" after "Install":

> ```bash
> omarchy plugin update io.github.tuland.ominous
> omarchy restart shell
> ```
>
> Until the restart the old version keeps running.

`docs/usage.md`, the start of "Languages"; today's list of what stays the same follows it, and its last line then says
"Weekdays, counts and percentages follow the language on the screen":

> The card and the bar panel, tooltips and questions included, are in the language set in Omarchy
> (`omarchy language it`) when it is ready to use. In any other language they are in English.
>
> | Ready to use | Code |
> |---|---|
> | English | `en` |
> | Italian | `it` |
> | Brazilian Portuguese | `pt-BR` |
>
> A few texts may be in English until they are translated. All in English after an
> update? Restart the shell: `omarchy restart shell`.

With the first language to unlock come its table, "To unlock", and how to use `allowAiTranslations`: what it does, that
the panel follows it at once, **Test card** to look at it, and that taking the key out goes back to English.

`tests/docs.test.mjs` ties both pages to the list: "Ready to use" is English and the released languages, by code and
with their English names; "To unlock" names only languages that have texts and are not released, and is absent when it
would be empty. A language with texts that neither page lists is no failure, or the pull request of whoever wrote it
would be red: the release step looks for it.

### 11. The guide

`docs/contributing/translations.md` is written again, from who the reader is:

1. "Who does what": Developer, Speaker, Writer, Checker, Maintainer; what each does, and when they stop.
2. "The labels", "Where the texts are".
3. "Change the English": the Developer writes no translation and says whether the meaning changed.
4. "Write or correct your language": for a Speaker, with or without an agent; no checkers.
5. "Write a language nobody here speaks": for a Writer, with two checkers; the language stays `open` either way.
6. "For the maintainer": a table from the case to the command.
7. "Turned-down words", "Rules about the rules".

It says once what holds for all: work in a clone of your own; pull requests go against the newest `releases/` branch;
the maintainer's choices are in the maintainer's commits; who read what is in the commit that records it, as a number of
people and no names. The page goes from 206 lines to about 185. The steps to look at a language on the screen are in
`docs/contributing/development.md`, "See your language", with the way back.

The roles are in this page and not in the glossary, which is for the words a user sees.

### 12. The project rules, as they would read

`CLAUDE.md`, in place of the rule on the statuses:

> - Who vouches for a text of a language, and which languages show by themselves, is decided by people. Run
>   `tools/i18n.mjs read` only for what a person who speaks the language said they read; run `fallback`, `same-meaning`
>   or `reopen`, or edit `RELEASED_LANGUAGES`, only on the maintainer's yes. Tell them the label of a language
>   before and after. The labels: `docs/contributing/translations.md`.

`CLAUDE.md`, one more kind in the list of what needs no OpenSpec, before `.gitignore`:

> the texts of the languages: `i18n/<area>/<code>.json` other than `en.json`, `i18n/read/`, `i18n/checks/`,
> `i18n/evidence/`, `i18n/rejected/`, the lists of languages in `README.md` and `docs/usage.md`, and, in a commit of the
> maintainer, the line of `RELEASED_LANGUAGES` in `logic/languages.mjs` with its line in `CHANGELOG.md` (the English,
> every `reference.json`, the tool, the tests and the guide open a change);

`.claude/skills/ominous-release/SKILL.md`, in step 2, before the version is proposed:

> **The languages.** Run `tools/i18n.mjs status --check`: it must pass. Then print the table of the last tag and the
> one of today (`git archive <tag> | tar -x -C <a new temporary folder>`, and `tools/i18n.mjs status` in each), and
> show the user what differs. A tag without `tools/i18n.mjs`, or whose
> `status` does not start with that table's heading, has nothing to compare: say so and go on. A language released in the tag and not today stops the
> release until the user decides. A language released since then, and a text that turned to English in a released one,
> go in the changelog. Each language of the table is in `README.md` and in `docs/usage.md`.

`docs/contributing/security.md`: the "Translations" row says that a language shows only when it is in the list, which is
code, or when the user asks; the "IPC payload" row gets the key.

### 13. Complexity

`lacks`, `namesOf`, `changeLine`, `statusChanges`, `recordStatus` and `wouldChange` go away with the statuses. `labelOf`
is a list of cases read from the top. The rename of decision 9 is a function apart from the one that removes. The
table is apart from the detail of one language.

## Risks / Trade-offs

- [A card with one English button among translated ones] It is the price of never losing the language. The report keeps
  it in sight, and the English is never put there without the maintainer's yes.
- [A user never learns that a language not released exists] Accepted by the maintainer: they see English, as today. The
  sign to look at it again is an issue that asks for a language Ominous already has.
- [Two checkers pass a wrong label] Never one that needs a person; and the report still shows that no person has read
  it.
- [One label for a language says little: `open` is one text or all of them] The row has the counts beside it.
- [A red job on GitHub that nobody but the maintainer can close] Its name says so. It is seen by one person, who
  otherwise would find out at the release.
- [A contributor's pull request writes a `fallback` or a `same-meaning` of its own] No test can tell. The maintainer
  reads the records in the diff, as the guide says; it can show no language that is not in the list.
- [A language just released does not show until the shell restarts] True of every change of the plugin; the README now
  says what to run.
