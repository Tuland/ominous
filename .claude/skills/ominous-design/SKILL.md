---
name: ominous-design
description: Steps, pitfalls and past patterns for keeping Ominous one-rule-one-place. Use when writing or changing logic/, view/ or the QML files, when a change adds a key, command, notice kind, character, list, table or helper, refactors, edits contributor docs, or answers a Review finding citing Design.
---

# Designing a change in Ominous

The rules, their grading and the exceptions are in `docs/contributing/design.md` ("Design" from here on).
Read it first; this skill states no rule of its own, only how to apply them safely.

## Steps

1. **Find every copy of the rule** before changing it: `git grep -n` for its literal value and
   for its name, in the code, the tests, the docs and the skills. A copy you miss contradicts
   the home after the change.
2. **Write characterization tests before a refactor**: today's outputs, written as literals,
   for the inputs the refactor touches. Leave them untouched until the end; if one must change,
   the refactor changed behavior.
3. **Decide between a tidying and new structure** (Design, "Strong rules", "Complexity" and
   "Free, signals, avoid"), and write the reason in the change's `design.md`. For a function
   you split, or whose branches, nesting or returns rise, list the questions it answers and
   read its numbers in `tools/code-metrics.mjs`.
4. **Add the invariant test and prove it**: break the list on purpose (drop an entry, add a
   stray one), run the test and see it fail, then restore the list and see it pass (as the
   notice kinds' test in `tests/payload.test.mjs`).
5. **Put docs in one home** and point from the other places (Design, "Docs"). The one-home test in
   `tests/docs.test.mjs` holds a few anchors of rules that live in one file: a rule you move
   moves its anchor too.
6. **Look at the screen** when a text, a button or a layout of the card or the panel changes:
   `screen-checks.md`, beside this file, says which pictures to take, what to look for in them and
   in the words, and who looks.

## Patterns from past changes

`patterns.md`, beside this file, holds the lessons of the archived changes, by section. Read only
the sections for what you are writing:

| Writing | Sections |
|---|---|
| Input from the agenda, a file, IPC or the panel | Untrusted input (with the map in `docs/contributing/security.md`) |
| A log line | Logs |
| QML that sets state, handles input, starts up or saves | QML glue: decisions and state |
| A QML property, signature, animation or timer | QML glue: the engine |
| A `FileView` or a state file | State files |
| A `Process`, a child command, or git in a tool | Child processes |
| A table, a list, a result shape, or a shared helper | Data shapes and one rule |
| A unit test, a source scan, or a refactor | Tests |
| A live check in `tests/live.sh` | Live checks |
| Deadlines, holds, grouping, or a frozen clock | Time |

## Precedent

The design of the archived change
`openspec/changes/archive/2026-12-19-rules-in-one-place/design.md`: how one rule per place and an invariant test per list were applied to `Logic.js`.
