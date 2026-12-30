# Tasks

## 1. The sample

- [x] 1.1 `tests/i18n-sample/` (design 1), and its row in the Layout of `docs/contributing/development.md`. Verify:
  `problems()` gives an empty list for `en`, `it` and `pt-BR` on a copy built as in design 2, and no text of the
  sample names a person, a calendar or a real site.
- [x] 1.2 `copyWith()`, `world()` and `program()` of `tests/i18n-folder.test.mjs` start from it (design 2), and what
  the tests write out is the sample's: every number, and every word, key or `where` that a test quotes or answers with
  (the made-up server of `measure` and of `program()`, the evidence of the weights, the list to check, the blind list,
  the rejected words). Verify: the file imports `FOLDER` no more, and no `readJson`, `report`, `problems` or other
  function of the tool is called in it without a folder; it has as many tests as before (85), all passing; no
  assertion is taken out.

## 2. The proof

- [x] 2.1 Verify, on two copies of the repository in a temporary folder, as in the proposal: with Spanish read whole,
  and with one new English label, every test of `tests/i18n-folder.test.mjs` passes, where 26 and 27 failed.
- [x] 2.2 Verify that the tests still bite: with each of these changes made by hand, one at a time, and undone, at
  least one of them fails: `problems()` accepts a missing text; `unread()` gives nothing; `checkOf()` always says
  `passed`; `rejectedIn()` gives nothing. Then `mise exec -- tests/run.sh --unit` passes.

## 3. Review

- [x] 3.1 A code review and a security review of the diff, by two reviewers in separate contexts, against this
  proposal, its design, `docs/contributing/security.md` and `docs/contributing/design.md` ("Grading a copy",
  "Complexity"). Fix what holds, take decisions to the user, and have the same reviewers check again until no blocker
  or should-fix is left. Verify: each finding and each Design finding has its outcome written here.

  Outcome (2026-12-31). Security review: no finding. Code review: no blocker, no should-fix, no Design finding; two
  nits, both fixed: "the copy itself has no problem" read Italian alone, now English and Portuguese too; the Layout
  row tied the sample to `language-checks.mjs`, which does not read it.

  Before the review, 192 operators of `tools/i18n.mjs` and `tests/language-checks.mjs` were changed one at a time, on
  copies, with the old test file and the new one. A first sample missed five that the old file caught: some of its
  texts are now just at a limit (the note in `tests/i18n-sample/reference.json`), and none is missed any more.
