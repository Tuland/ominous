# Tasks

## 1. The fetch script's name

- [x] 1.1 `git mv tools/setup-dev.sh tools/fetch-dev-extras.sh`, and change only its usage line to
  `mise run fetch-dev-extras` (design, Decision 1). `install_codixel` and "installed in" stay.
  Verify: `git diff --cached -M --stat` shows a rename; `git diff --cached -M` shows only the
  usage line; `bash -n` and `shellcheck` pass.
- [x] 1.2 `mise.toml`: `[tasks.setup]` becomes `[tasks.fetch-dev-extras]`, with no alias. The
  description says "mise does not manage", and the top comment names the new task and script.
  Verify: `mise tasks` lists `fetch-dev-extras` and no `setup`.
- [x] 1.3 Update the references: `.gitignore:17`, `docs/contributing/development.md` (lines 22,
  23, 52 and 301) and `.claude/skills/ominous-theme/SKILL.md:22`. Verify:
  `git grep -nE 'setup-dev|mise run setup|tasks\.setup' -- . ':!openspec/changes/archive'
  ':!openspec/changes/dev-tooling'` prints nothing, and `mise exec -- tests/run.sh --unit` passes.
- [x] 1.4 Check the renamed script without fetching: `git diff --cached -M` keeps the `CODIXEL_*`
  constants and every function unchanged. `mise tasks` shows the task running
  `tools/fetch-dev-extras.sh`. Verify: both hold. A real fetch (network, GitHub) is not a task of
  this change; the user may run `mise run fetch-dev-extras` any time.

## 2. `tests/live.sh --dry-run`

- [x] 2.1 Add `--dry-run` to `tests/live.sh` (design, Decision 2). It prints the plan (blocks,
  `refresh`/`keys`/`restart` with the reason, `afterwards`, the user files) from the run's own
  variables, after the `--only` checks and `USER_FILES`, before `BK=$(mktemp -d)`, then exits 0.
  The header and the usage line name it, and the header says the plan names blocks, not checks.
  Verify: `bash -n` and `tools/lint.sh` pass; `tests/live.sh --dry-run --only nope` exits 2.
- [x] 2.2 `tests/run.sh` refuses `--dry-run` with its usage line. Verify:
  `tests/run.sh --dry-run` exits 2 and adds no `tests/results.log` line.
- [x] 2.3 Create `tests/scripts.test.mjs` with the `--dry-run` tests:
  - no option lists every block except `refresh` and `keys`;
  - `--only preview,refresh` turns `refresh` on, with the reason "named in --only";
  - `--keys` and `--refresh` turn their block on by flag;
  - `--refresh --only preview` leaves `refresh` off, and `--keys --only preview` leaves `keys`
    off (each absent from `blocks:`);
  - `--restart` prints `restart: yes`;
  - the user-files line comes from `BACKUP_NAMES` (with `ominous.json` only when it is not a
    link);
  - an unknown block exits 2;
  - no backup folder is created (`TMPDIR` pointed at an empty folder stays empty).

  Prove each check by a break: a wrong block order or a missed `refresh` fails it. Verify:
  `mise exec -- node --test tests/scripts.test.mjs` passes.
- [x] 2.4 `docs/contributing/development.md`, "Checks": one line for `--dry-run`. Verify:
  `tests/docs.test.mjs` passes.

## 3. The unit tests with no writes

- [x] 3.1 `tests/run.sh --no-writes` (design, Decision 3):
  - it runs every `tests/*.test.mjs` not in `WRITING_TESTS`, under
    `node --permission --allow-fs-read='*' --test --test-isolation=none --test-reporter=spec`;
  - then `PYTHONDONTWRITEBYTECODE=1 tools/draw-themes.py --check`;
  - it sets `LIVE=0` and skips the lint;
  - it creates no temporary file and writes no `results.log` line;
  - it prints the skipped files;
  - with `--live` or a live option it exits 2;
  - the header and the usage line of `tests/run.sh` name it.

  `WRITING_TESTS=(agenda grid-inspect packaging scripts)`, with a comment on what puts a file in
  it. Verify: `mise exec -- tests/run.sh --no-writes` passes, and before and after it
  `tests/results.log`, `git status --porcelain` and a listing of `$TMPDIR` are unchanged.
- [x] 3.2 Invariant test in `tests/tools.test.mjs`: a test file is in `WRITING_TESTS` exactly when
  it imports `node:child_process`, a write function of `node:fs` (the prefixes in design,
  Decision 3), a default or namespace import of `node:fs`, or anything from `node:fs/promises`.
  Every listed file exists. Prove it by two breaks: a listed file removed from
  the list, and an unlisted file given a `writeFileSync` import. Verify: `mise exec -- node --test
  tests/tools.test.mjs` passes, and each break fails it.
- [x] 3.3 `docs/contributing/development.md`, "Checks": `tests/run.sh --no-writes`, what it skips
  and why, that `tests/run.sh --unit` stays the gate, and the sentence telling apart `--check`,
  `--dry-run` and `--no-writes` (design, Decision 3). Verify: `tests/docs.test.mjs` passes.

## 4. `Logic.js` at a revision

- [x] 4.1 Move reading at a revision into `tools/logic.mjs`, as `checkRevision` and `showAt`
  (design, Decision 4):
  - `themeAt` calls them with today's messages and exit statuses;
  - `run()` keeps only the `python3` use and loses the `GIT_` filter;
  - JSDoc on each new function, and the comment at `tests/style.test.mjs:124` updated;
  - the import lists pinned in `tests/grid-inspect.test.mjs` updated.

  Verify: `mise exec -- node --test tests/grid-inspect.test.mjs` passes, including the `GIT_DIR`
  test, with no other test changed; `tools/lint.sh` passes.
- [x] 4.2 Add `logicAt(rev)` to `tools/logic.mjs`. It loads `showAt(rev, "Logic.js")` the same
  way as `L`. Its doc comment notes that the `logic-split` change will make it follow the split.
  Tests in `tests/scripts.test.mjs`:
  - `logicAt("HEAD")` exposes `previewPayload` and the other functions of the index;
  - a refused revision throws before git runs;
  - an unknown revision throws with git's reason;
  - with a fake `GIT_DIR` and `GIT_WORK_TREE`, it still reads this repository.

  `showAt` keeps `run()`'s options for git: `utf8`, piped stdout and stderr, `maxBuffer` 64 MiB,
  and stdout plus stderr in the failure reason.

  Verify: the tests pass, and `tools/lint.sh` passes.
- [x] 4.3 `docs/contributing/development.md`: the `tools/logic.mjs` line in "Layout" names
  `logicAt`, and "Checks" gives the one-line use. Verify: `tests/docs.test.mjs` passes.

## 5. The audit nits of 0.5.0

- [x] 5.1 `tests/style.test.mjs`: "the card starts the browser from an argument list only"
  (design, Decision 5). Prove it by a break: the match fails on a string `execDetached` in a copy
  of the source. Verify: the test passes on `Alert.qml`.
- [x] 5.2 `tests/style.test.mjs`: "the status reply reads the agenda only through
  Logic.statusSnapshot". It cuts out `statusObject()`'s body from its `{` to the matching `}`,
  without the JSDoc above it. It checks that `root.events` appears only as
  `Logic.statusSnapshot`'s first argument, and that the body has no `title`. Prove
  it by two breaks on a copy: an `events: root.events` field, and a `title` read. Verify: the test
  passes on `Service.qml`.
- [x] 5.3 `docs/contributing/security.md`:
  - in the table "Shipped path | Sources it handles", add "OmaCal agenda: `quiet`" to the
    `Alert.qml` and `BarWidget.qml` lines;
  - in the map, the "Held by" cells of "OmaCal agenda: link" and "OmaCal agenda: title and link"
    name the tests of 5.1 and 5.2.

  No rule text changes. Verify: `tests/docs.test.mjs` passes, and `git diff` of the file shows
  only those four lines.

## 6. A whole theme against a revision (droppable)

- [x] 6.1 `tools/grid-inspect.mjs diff <theme> --ref <rev>` with no phase or frame prints, per
  phase: the frame counts, the changed frames with their cell counts, and the phase's other
  fields that differ (`color`, `caption`, `frameMs`, `shake`, `loopFrom`). Then it prints the
  palette changes and the other top-level keys that differ (design, Decision 6). `--ref` defaults
  to `HEAD`, and a `.json` path is refused. `need` accepts 1, 3 or 4 positionals. It reuses
  `themeAt` and the comparison of `diffSince`. The usage text, the header and the "Layout" line of
  `development.md` name the form. Verify: on a copied repository, tests cover:
  - an unchanged theme;
  - one changed frame;
  - an added frame;
  - a palette value change;
  - a changed `frameMs`;
  - a changed `caption` only;
  - a refused revision and a refused path;
  - the 3- and 4-positional forms unchanged.

  `mise exec -- node --test tests/grid-inspect.test.mjs` passes.
- [x] 6.2 `.claude/skills/ominous-theme/inspect.md`: one line for the whole-theme diff. Verify:
  `mise exec -- tests/run.sh --unit` passes.

## 7. Checks across the change

- [x] 7.1 `mise exec -- tests/run.sh --unit` and `mise exec -- tests/run.sh --no-writes` pass, and
  `tools/lint.sh` passes.
- [x] 7.2 After telling the user (the preamble backs up and restores the state files; the card
  shows briefly), run `mise exec -- tests/run.sh --live --only status`. This checks that a normal
  run still works after the option changes. Verify: it passes, `status` shows `holdSeconds` 0, and
  the state files match their backups.

## 8. Review

- [x] 8.1 Code and security review of this change's diff (`git diff` plus untracked files), read
  against the proposal, the design, `docs/contributing/security.md` and the "Design" section of
  `docs/contributing/development.md`. Order:
  - the rename and its references;
  - the permission-model run and the `WRITING_TESTS` invariant;
  - `--dry-run`;
  - `logicAt` and `checkRevision` (revision input reaches `git` only as one argument);
  - the nit tests and the map table;
  - the whole-theme diff.

  Also check that every new invariant test was proven by a break.

  How it runs:
  - Two reviewers in separate contexts start together, one for code and one for security, with
    their re-check rounds. A blocker, or a fix that rewrites a large part, gets a fresh full
    round. No other code review of the same diff.
  - Fix what holds, and take decisions to the user.
  - Note here the outcome of every Design finding: fixed, closed by an argued exception, or
    decided by the user.

  Verify: neither verdict leaves a should-fix or a blocker; `mise exec -- tests/run.sh --unit`
  passes after the fixes.

  Outcome: the security review found nothing. The code review found one Design should-fix and one
  nit, both fixed and confirmed in its re-check:
  - Design (fixed): `diffTheme` kept its own list of a phase's fields, a copy of
    `Logic.normalizeTheme`'s keys; it now compares the normalized phase's own keys, except
    `frames`.
  - Nit (fixed): "Checks" said every `tests/run.sh` writes a `results.log` line; it now excepts
    `--no-writes`.

## Workflow follow-up

- Archive the change after the Review group is ticked, on the user's explicit request.
- After archiving, read "When a release is worth it" in `.claude/skills/ominous-release/SKILL.md`.
- Outside the repository: update the personal review briefs (`tests/run.sh --no-writes`,
  `logicAt`) and the private notes that name `tools/setup-dev.sh`.
- At the 0.6.0 release: write the [Verify] comment on the rename, with a link to #19760, for the
  user's approval. It must not say "installs nothing".
