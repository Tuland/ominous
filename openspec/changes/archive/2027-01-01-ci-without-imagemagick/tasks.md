# Tasks

## 1. The theme first

- [x] 1.1 The tests of "the pictures: in English, under one theme" in `tests/scripts.test.mjs` run each script with a
  `PATH` that holds only links to `bash`, `cat` and `dirname`, and the made-up `omarchy-shell`. Two cases more, under
  another theme as the rest: `tools/make-doc-images.sh` with no part stops for the theme; with `art` alone it does not
  name the theme, and stops at "missing: magick". Verify: with the script as it is, `cards`, `panels` and no part fail
  at "missing: magick" on a machine that has ImageMagick; `tools/make-preview.sh` and `art` pass.
  - Done: with the old script `cards`, `panels` and no part failed at "missing: magick", on a machine with ImageMagick;
    `tools/make-preview.sh` and `art` passed.
- [x] 1.2 `tools/make-doc-images.sh`: `if want cards || want panels` calls `need_ethereal` before the check of the
  tools, the temporary folder and `docs/images/`; those three lines move below the functions, and the later call goes.
  Verify: the five tests pass; `png`, `art_data`, `art_character` and the block `want art` are not in the diff; a part
  that does not exist still prints the usage and exits with 2.
  - Done: the five tests pass, `art` has no line of its own in the diff, and a part that does not exist exits with 2.

## 2. Everything together

- [x] 2.1 `mise exec -- tests/run.sh --unit`, and the whole of `tests/scripts.test.mjs` once more as on the CI, with a
  `PATH` of links to every command of `/usr/bin` but `magick`, and `node` started by its full path. Verify: both pass;
  `openspec validate ci-without-imagemagick --strict` passes. No live check: no card, panel or shell is touched.
  - Done: unit 1776 of 1776, two more than before, art and lint clean; without `magick`, the 20 tests of the file pass.

## 3. Review

- [x] 3.1 Two reviewers in separate contexts, started together, on the change's own diff: a code review and a security
  review, against `proposal.md` (no specs and no design here), `docs/contributing/security.md` and
  `docs/contributing/design.md` ("Grading a copy", "Complexity"). Fix what holds, take decisions to the user, and have
  the same reviewers check again until nothing above a nit is left. Verify: the outcome of every finding is noted
  here, those on Design included.
  - Done. Security review: no finding. Code review: three nits, all on the test and all taken, closed in two rounds: the
    three commands are found with `command -v`, as in `tests/agenda.test.mjs`; a missing one stops the test at once; the
    scripts get `HOME` and `PATH` and nothing else. No Design finding. After the fixes: unit 1776 of 1776, and the 20
    tests of the file without `magick`; with the old script the three tests on the theme still fail.
