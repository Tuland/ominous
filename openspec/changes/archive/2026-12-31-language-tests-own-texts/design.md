# Design

## Context

The functions of `tools/i18n.mjs` and `problems()` of `tests/language-checks.mjs` already take the folder to
read. In `tests/i18n-folder.test.mjs` the real `i18n/` comes in at two points: `copyWith()` copies `FOLDER`, and `world()`
and `program()` go through it; and one test (line 89) calls `readJson("reviews/it.json")` with no folder, which means the
real one.

## Goals / Non-Goals

**Goals:** a language, a label or a reading added to the real `i18n/` never touches these tests.

**Non-Goals:** new rules or new cases; the tests of the real texts; the tests of the shell (`tests/live.sh`,
block `language`), which read the real files on purpose.

## Decisions

### 1. A sample written by hand, as small as the tests allow

`tests/i18n-sample/` holds `reference.json` and, for `card`, `panel` and `themes`, `reference.json`, `it.json` and
`pt-BR.json`. It keeps the real keys the tests and `tests/language-checks.mjs` name (`ui.card.button.join`,
`ui.card.notice.changed`, `ui.panel.value.changes`, the five of `ui.card.field`...), because the rules for a line
of buttons and for a text inside another are tied to them. Its words are its own: when the real label
changes, the sample does not follow. Some may be the ones of today, where a test needs just such a word: a label of
two words for a question to the server, "title" for the evidence. The assertions that quote a word or a `where` quote
the sample's.

How many labels: the tests need 21 labels that are neither heavy nor read, a line of three buttons, a text
with plural forms, one with a value, and one label under and one over each limit. About thirty cover them.

Turned down:

- *Copying the real `i18n/` and correcting it* (dropping the other languages, marking everything as read): a
  short edit, but a label with no translation yet still breaks the tests, and so does a renamed one.
- *A frozen copy of today's `i18n/`*: 100 KB of the same words in two places, and a search for a word would
  find both.
- *Building the texts in code*: the sample is read as a translator reads the real one, as JSON.

### 2. The records are not in the sample

When the file starts, it copies the sample to its temporary folder once, writes each `en.json` from `english()`,
as `generated()` does, records both languages as read with `review()`, and the status with
`recordStatus()`. `copyWith()` copies that
folder. The evidence starts empty, as `world()` already makes it.

A record in the sample would need a new mark by hand at each change of a word.

## Risks / Trade-offs

- [The sample and the real files drift apart in form] `tests/i18n.test.mjs` runs the same `problems()` on the
  real files, so a form only the real ones have is still checked.
- [A test passes only because the sample is small] The numbers a test expects are worked out from the
  sample by the test, as today; the ones written out (17 heavy texts, 9 lines, 132 labels) are written again.
