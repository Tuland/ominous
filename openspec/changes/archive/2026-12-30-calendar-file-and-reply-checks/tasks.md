# Tasks

## 1. The calendar file in any language of the system

- [x] 1.1 `LC_ALL=C` before `stat -L` in `CALENDAR_FILE_SCRIPT` (design, decision 1), in the test that
  holds the whole script too, and a test that runs the script under an installed locale that writes
  decimals with a comma, skipped with its reason when there is none. Verify: `LC_ALL=it_IT.UTF-8 mise
  exec -- tests/run.sh --unit` passes whole (four failures before); the new test fails with the fix
  taken out.

  Done 2026-12-30. The new test failed before the fix and passes after it.

## 2. No reply says "undefined"

- [x] 2.1 A type for what each command's outcome holds, `CommandOutcomes` in `logic/panel.mjs`, in place
  of `*` in `REPLIES`, `REFUSAL_REPLIES`, `REPORTS` and `RESULT_LINES`; and a test that says every reply
  from an outcome made by the command's own function, or with the fields `Service.qml` writes (design,
  decision 2). Verify: in a copy, each field the replies read is misspelt in turn, and `tsc` or the
  test fails every time; the same for a field renamed in `Service.qml`; the unit tests and the lint pass.

  Done 2026-12-30. Of 97 fields, `tsc` sees 97 and the test 70. Before, `tsc` saw none of the 42 in
  the terminal's reply tables. A field renamed in `cmdReset` or `saveWrite` fails the test.

## 3. Review

- [x] 3.1 Two reviewers in separate contexts, one for the code and one for security, on the whole diff,
  as `rules.tasks` in `openspec/config.yaml` says. The code review reads it against the proposal, the
  specs, this design and `docs/contributing/design.md` ("Grading a copy", "Complexity"); the security
  review against `docs/contributing/security.md`. Fix what holds, ask the same reviewers to check again,
  and take decisions to the user. Verify: no blocker or should-fix is left; the outcome of every
  finding, and of every Design finding by name, is written here; the unit tests, lint and art checks
  pass after the last fix.

  Done 2026-12-30. Code review: no finding; no Design finding, no copy and no complexity to grade.
  Security review: no finding; the script keeps its fixed words, its arguments and its limits, and
  `LC_ALL=C` holds for `stat` alone. Nothing changed after the reviews: the unit tests (1487 of 1487,
  under `it_IT.UTF-8` and `en_US.UTF-8`), the lint and the art check had passed on the same code.
