# Tasks

## 1. Checks that fail today

- [x] 1.1 Write `tests/writes.qml` and the block `writes` of `tests/live.sh` (design, Decision 5), after
  `language`. Each case waits for the files to settle, and prints its name and what it found; the block
  compares it with what is expected. Cases, from the spec delta:
  - for `state.json`, `themes.json`, `overrides.json` and `service.json`: a value saved, the file changed or
    deleted from outside, the same value saved again: the file holds it;
  - `overrides.json` deleted again after that: the default is in use;
  - `reset "all"`, `state.json` written from outside, `reset "all"`: no mode in the file;
  - professional, playful, professional in one turn: the file and the service give professional;
  - `save` with a comment in `ominous.json`, and a second `save`: the backup holds the file as it was;
  - `save` with an empty `ominous.json`: saved, none in the outcome, and the backup of an earlier save stays
    as it was;
  - `save` with `ominous.json.bak` a folder: refused, `ominous.json` and `overrides.json` unchanged;
  - `save` with `ominous.json` a link: still a link, its target written;
  - the same save: the backup is beside the link (a check of its own);
  - the first start with no state folder: `service.json` holds the latest defaults and the strategy's
    state, and a hand edit of it is followed;
  - no save left pending, and no "dropped operation" in the log.

  Add `writes` to `BLOCKS` in `tests/live.sh` (`tests/scripts.test.mjs` reads it from there) and to the
  list of `docs/contributing/development.md`. Verify: after telling the user,
  `mise exec -- tests/run.sh --live --only writes` fails on today's code, for the repeated saves, the second
  reset, the three in a row, every case of the backup (the link's included), the empty file's outcome, the
  folder, the pending saves and the dropped operation (one line in today's log); the other cases pass.
  `mise exec -- tests/run.sh --unit` passes.
- [x] 1.2 In the block `save` of `tests/live.sh`, with the checks that `SAVE_CHECKS` guards, check that
  after `save` the backup has the checksum `ominous.json` had before it (skipped when there was no file).
  In the block `keys`, under its rule (a preview card, `wait_for overlay_open`, no key typed when the card
  is not up), add two scenarios: "The panel, the card, the panel again" (`mode "professional"`; `M` on a
  card; wait until `status` gives playful, since `mode` saves nothing while the service still has
  professional; `mode "professional"`: `state.json` and `status` give professional) and "The file changed
  while the card is open". Each restores what it changes on
  either result. Verify: after telling the user,
  `mise exec -- tests/run.sh --live --restart --only save,keys` fails for these three and passes the
  rest; `status` shows `holdSeconds` 0 afterwards.

- [x] 1.3 In the block `writes`, the case of the scenario "Many changes in a row": two bursts of changes to
  `state.json` by another process, then one more change, looked at in the service's memory. Verify: it fails
  without 2.6 nearly every time (12 of 12 runs) and passes with it every time (24 of 24).

- [x] 1.4 In the block `writes`, the case of the scenario "Saved by an editor that empties the file first": eight
  theme files, each emptied, then written by the shell in many small writes. Verify: it fails without 2.7 (18 of 18 runs, at most 6
  themes of 8 right) and passes with it every time (24 of 24).

## 2. One writer

- [x] 2.1 Add `components/FileWriter.qml` (design, Decision 1), and name it in the `components/` row of
  `docs/contributing/development.md`. Make the four writers of `Service.qml` use it, with their callbacks
  and `blockWrites` unchanged, and correct the comments that say "writer FileView". Verify:
  `mise exec -- tests/run.sh --unit` passes, and
  `mise exec -- tests/run.sh --live --only writes` passes the cases of the four state files, the second
  reset and the three in a row.
- [x] 2.2 `writeNow` writes through its own `FileWriter` and answers by reading the file; remove
  `saveWriteFailed` and `saveFile`'s `onSaveFailed`, `blockWrites` and `atomicWrites` (Decision 2). The
  backup, the text put back and the outcome's `backup` ask whether the old text is not empty; an empty file
  put back becomes `{}` and a newline, as a missing one (Decision 3).
  Update the doc comments of `writeNow`, `saveWrite`, `saveReadBack` and `cmdSave`. Verify: the `writes`
  block passes the cases of `save`.
- [x] 2.3 Set `epochKnown` after the callbacks of `serviceWriter`, through one function (Decision 4).
  Verify: the whole `writes` block passes, "dropped operation" included.
- [x] 2.4 `Alert.qml` writes `state.json` through `FileWriter`. Verify: after telling the user,
  `mise exec -- tests/run.sh --live --restart --only save,keys` passes, the checks of 1.2 included, and
  `status` shows `holdSeconds` 0 afterwards.
- [x] 2.5 Add a style test: in the shipped QML only `components/FileWriter.qml` calls `setText`, `setData`
  or `writeAdapter`. The rule of the watched files drops its own search for `setText` if the new test
  covers it. Verify: it passes; then call `setText` on a view of `Service.qml`, see it fail, and restore.

- [x] 2.6 `ReadGate.done()` starts a stale read again a turn later (Decision 6), with its comment, and a style
  test that keeps the reload out of the callback. Verify: the whole `writes` block passes, many times in a row.

- [x] 2.7 `components/ThemeFile.qml` reads a changed file 100 ms after its last change (Decision 7), with a style
  test that no notice reads it directly. Verify: the case of 1.4 passes, and the block `themes` on the running
  shell.

## 3. Docs

- [x] 3.1 `docs/configuration.md`, "Saving to the file": the save checks the backup before it touches the
  file, and saves nothing when it cannot be written; an empty file has no backup, like a missing one.
  `docs/contributing/security.md`, the row of `save`: the backup is read back before `ominous.json` is
  written, writes go through `components/FileWriter.qml`, and the block `writes` among its checks. In the
  table of the shipped paths, a line for `components/FileWriter.qml` with the sources it writes: the three
  rows that name `ominous.json`, and the rows of `overrides.json` and `service.json`. The lesson goes to
  `.claude/skills/ominous-design/patterns.md`, "State files". Verify:
  `mise exec -- tests/run.sh --unit` passes (the docs tests).
- [x] 3.2 `CHANGELOG.md`, Unreleased, Fixed, in words for users:
  - `save` in 0.4.0 and 0.5.0 said it kept the old file in `ominous.json.bak` and did not: the comments of
    a file saved with them are in no backup; now the backup is checked before the file is touched;
  - a mode, a character or a setting chosen again after its file was changed or deleted, or after `M` on
    the card, is saved; `reset "all"` clears the mode in that case too;
  - a file changed while Ominous was reading it is followed again without a restart.

  Verify: the docs tests pass, and the entry names no internal part.

- [x] 3.3 For Decision 7: `docs/custom-themes.md` says when an edit is picked up, `CHANGELOG.md` gets its line under
  Fixed, and `.claude/skills/ominous-design/patterns.md`, "State files", the lesson. Verify: the docs tests pass.

## 4. Whole run

- [x] 4.1 After telling the user, run `mise exec -- tests/run.sh --restart --keys`, then
  `mise exec -- tests/run.sh --live --only settings` twice without a restart between: the second run failed
  before this change. Verify: every check passes each time; `status` shows `holdSeconds` 0 and
  `demoSeconds` 0; the state files and `ominous.json` are as before the runs.

## 5. Review

- [x] 5.1 A code review and a security review of the change's own diff, by two reviewers in separate
  contexts from the one that wrote it: against its proposal, specs and design, against
  `docs/contributing/design.md` (graded as "Grading a copy" and "Complexity" say) and against
  `docs/contributing/security.md`. Fix what holds inside the change, take decisions to the user, and have
  the same reviewers check again until no should-fix is left. Note here the outcome of every Design
  finding. Verify: both verdicts are noted here, and `mise exec -- tests/run.sh --unit` and the block
  `writes` pass on the final diff.

  Outcome, 2027-01-02:
  - Code review: no blocker, no should-fix, six nits, all fixed and checked again: the style test of Decision 6
    also asks for `reading = stale` (proven by a break), `FileWriter` says what comes out of it, two comments
    name the turn later and `FileView`, one duration for the block, and the docs say that an older backup stays.
    Verdict: in line with the spec, the design, the tasks and the Design rules.
  - Design findings: none. The three copies of `now.text !== ""` were read as Decision 3; no function new or
    worse in `tools/code-metrics.mjs`.
  - Security review: no blocker, no should-fix, one nit, fixed: the map says that `FileWriter` also writes the
    text of `ominous.json` as it was read. A second nit on that row (an empty file is put back as `{}`) is left:
    it is in Decision 3, and the map is about sources. Verdict: no security fault in the diff.
  - Before the review, a second opinion on Decision 6 agreed with it, and asked for the guard `if (root)`.

- [x] 5.2 The same two reviews for what Decision 7 added, and only that, with the same rules and the same re-check.
  Verify: both verdicts are noted here; `mise exec -- tests/run.sh --unit`, the blocks `writes` and `themes` pass.

  Outcome, 2027-01-02:
  - Code review: no blocker, no should-fix, five nits. Fixed: the words about how the test writes, a comment on the
    empty step, the 100 ms in the style test. A scenario that no check covered left the spec delta. The fifth is the
    point below. Verdict: in line with the spec, the design, the tasks and the Design rules.
  - Design findings: none.
  - Security review: no blocker. One should-fix, a read that lasts longer than the wait: measured and kept as a known
    limit in Decision 7, and no longer held as a should-fix by the reviewer. Two nits fixed: the map's row of the
    theme files, and a sentence of that limit. Verdict: no alert is stopped, and the map says what the code does.
  - Before it was written, a second opinion first proposed `ReadGate` for the theme files too, and changed to the
    timer on the measures of Decision 7.
