---
name: ominous-design
description: Steps and pitfalls for keeping Ominous one-rule-one-place. Use when a change adds a key, command, notice kind, character, list, table or helper, refactors, edits contributor docs, or answers a Review finding citing Design.
---

# Designing a change in Ominous

The rules, their grading and the exceptions are in the "Design" section of
`docs/contributing/development.md`. Read it first; this skill states no rule of its own, only
how to apply them safely.

## Steps

1. **Find every copy of the rule** before changing it: `git grep -n` for its literal value and
   for its name, in the code, the tests, the docs and the skills. A copy you miss contradicts
   the home after the change.
2. **Write characterization tests before a refactor**: today's outputs, written as literals,
   for the inputs the refactor touches. Leave them untouched until the end; if one must change,
   the refactor changed behavior.
3. **Decide between a tidying and new structure** (Design, "Strong rules" and "Free, signals,
   avoid"), and write the reason in the change's `design.md`.
4. **Add the invariant test and prove it**: break the list on purpose (drop an entry, add a
   stray one), run the test and see it fail, then restore the list and see it pass (as the
   notice kinds' test in `tests/payload.test.mjs`).
5. **Put docs in one home** and point from the other places (Design, "Docs"). The one-home test in
   `tests/docs.test.mjs` holds a few anchors of rules that live in one file: a rule you move
   moves its anchor too.

## Techniques learned in change A

- A lookup keyed by untrusted input uses own keys only (`Object.prototype.hasOwnProperty.call`),
  and checks that the key is a string first: `["quiet"]` and `{ toString: ... }` turn into a
  known key once used as a property name.
- A map built from outside names (file names, theme names) uses `Object.create(null)`, so
  `__proto__` or `constructor` is an ordinary entry, never an inherited one.
- When callers read a value differently (one refuses, one falls back), share only the bound
  (a named constant), not the check.
- Share a helper only where the checks are already identical; merging two checks that differ
  changes behavior, and that goes to the user.
- Checks with different policies keep their own reporting and share only the predicates.
- In the tests, `L` is in the test's own realm; only `logicAt` gives objects from another
  realm (its `vm` context, `tools/logic.mjs`): spread its arrays (`[...old.NOTICE_KINDS]`) or
  copy them with `plain()` before `assert.deepEqual`.

## Precedent

The design of the archived change
`openspec/changes/archive/2026-12-19-rules-in-one-place/design.md`: how one rule per place and an invariant test per list were applied to `Logic.js`.
