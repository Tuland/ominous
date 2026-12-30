# Proposal

## Why

Ominous speaks three languages, and a person has read every text of two of them. The next languages
will be written by an agent, and nobody will read all 141 texts of each one. We need to know which
texts a person must read first, and to say honestly how far a language has been read, from
measurements that anybody can repeat and not from how sure an agent feels.

## What Changes

- **Evidence from other projects**: a new command, `tools/i18n.mjs measure <code>`, asks a public
  translation memory of free software how other projects write our short labels in a language, and
  keeps the three most used answers with their counts in `i18n/evidence/<code>.json`. It is run by
  hand; no test, release or part of the plugin uses the network.
- **A weight for every text**, from 0 to 1: how much it needs a person. It is computed from the
  evidence each time, and never stored. A text the evidence cannot judge is marked
  `"calculable": false` in its `reference.json` and weighs 1: what the characters say, the labels where a
  mistake costs the user something, and those a person already had to correct.
- **A check by two reviewers**, for what no person has read: `tools/i18n.mjs checked <code> [<key>...]`
  records in `i18n/checks/<code>.json` that two reviewers of different makers have read the labels, and
  which ones at least one of them contests. A contested label weighs 1 until its text changes or a person
  reads it.
- **A status for every language**, computed: `reviewed`, `partial` or `ai`. The lines of the characters
  are a condition of their own: without all of them read by a person a language is `ai`, whatever else has
  been read. `tools/i18n.mjs status` prints it with the lines read, the share of the labels' weight read,
  how many common labels are among the three most used translations, and the texts to read, the heaviest
  first.
- **What a person corrects after the reviewers** is counted from the same records: `status` says how many of
  the labels the reviewers had passed a person then changed. It is the first real measure of the thresholds.
- **The reviewers get the same list and the same instructions every time**: `tools/i18n.mjs texts <code>`
  prints the labels still to check, and the skill has the text to give the reviewers, with one rule for
  what is contested. One of the two first reads some without the English, and says what they tell the
  reader: the longer ones, those with a value, and those written again after being contested.
- **Rejected words**: `i18n/rejected/<code>.json` keeps the words a language has turned down, with the reason
  and who said it, and a test fails when one comes back. It starts with Italian, Brazilian Portuguese and
  what the reviewers found in a Filipino draft; what that draft taught about the English goes into the notes
  of `reference.json`.
- **A language never changes status in silence**: the status of each language is recorded in
  `i18n/status.json`, and the tests fail while the computed one is another, with both statuses and the
  reason. Recording the new one is a command of its own, `tools/i18n.mjs status --record`, for after the
  user has been told. `tools/i18n.mjs status <key>...` says beforehand which languages would change if
  those texts changed. An agent tells the user in both cases: when it can happen, and when it happens.
- **Italian and Brazilian Portuguese get their evidence**, and come out `reviewed`.
- **The guide for translators and the `ominous-i18n` skill** say how a language goes from its first draft
  to a status, when it does not ship, and what to do for a new text.

Nothing changes for who uses Ominous: the plugin reads neither the evidence, nor the checks, nor the
rejected words, nor the status, and no text it shows changes.

Not in this change, and planned for the next ones: the new languages; how the plugin and the README
show a language's status; the setting that turns off the languages nobody has read; languages written
from right to left.

Project-rule files this change touches, for the user to know: `docs/contributing/security.md` (the
"Translations" row of the map) and `CLAUDE.md` (the words of `i18n/rejected/` join the exceptions to
"everything in English"; the agent tells the user when a language changes status, or can).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface-language`: adds the evidence from other projects, the weight of a text, the check by two
  reviewers, the status of a language with the record of its changes, and the rejected words, beside the
  record of what a person has read.

## Impact

- Tools: `tools/i18n.mjs` (`measure`, `texts`, `checked`, a richer `status`). No new dependency: `fetch`
  is in Node.
- Data: the new `i18n/evidence/it.json`, `i18n/evidence/pt-BR.json` (about 5 KB each); the new
  `i18n/rejected/` (`it`, `pt-BR`, `fil`) and `i18n/status.json`; the mark `calculable` and seven notes in
  the `reference.json` files. `i18n/checks/` appears with the first language that needs it.
- Tests: `tests/i18n.test.mjs`, `tests/i18n-folder.test.mjs` and `tests/language-checks.mjs`, all offline.
- Docs: `docs/contributing/translations.md`, `docs/contributing/development.md` (Layout),
  `docs/contributing/security.md`, `CLAUDE.md`; `.claude/skills/ominous-i18n/` (`SKILL.md` and the new
  `review-brief.md`).
- Shipped code, IPC, settings, the card and the panel: untouched.
