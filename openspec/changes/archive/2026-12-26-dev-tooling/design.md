# Design

## Context

See proposal.md, "Why", for the motivation. The facts below shape the approach.

- **The marketplace's checks.** At marketplace 9b61b0e, `installerEvidence`
  (scripts/security-baseline-analysis.mjs:1334) flags a file by its basename only. Every other
  capability rule reads the content. The scan scope (scripts/security-baseline-scope.mjs) skips the
  folders `.github`, `coverage`, `docs`, `fixtures`, `node_modules`, `spec`, `specs`, `test` and
  `tests`. Files in `tools/` with a `.sh` extension are scanned. At 0.5.0 (R 31a10da) the baseline
  found one capability, `installer`, from `tools/setup-dev.sh`; no rule fired on its content.
- **What the script does.** `tools/setup-dev.sh` fetches codixel at one pinned commit and writes
  three files from git objects into `.claude/skills/codixel/`, which git ignores. It runs no
  fetched code and writes nothing outside the checkout. Its constants are `readonly` at the top
  (lines 14-23).
- **mise.** `mise.toml` already uses "development tools" for its `[tools]` table (node,
  shellcheck, typescript, uv, mypy), installed by `mise install`. The CI's `mise-action` installs
  `[tools]` and runs no task.
- **`tests/live.sh`.** Lines 1-130 parse the options and define functions and variables. The first
  side effect is `BK=$(mktemp -d)` (line 131); the backups, the `cleanup` trap, the restart and the
  IPC calls come after it. `USER_FILES` (line 122) lists the files backed up and restored, with
  `ominous.json` and its `.bak` only when neither is a symlink.
- **The unit tests and writes.** Node 24 (pinned in `mise.toml`) has a permission model.
  `node --permission --allow-fs-read='*' --test --test-isolation=none` denies every file-system
  write and every child process at run time. Measured on 2026-12-26 at 31a10da: under it, every
  test file passes except three, which fail with `ERR_ACCESS_DENIED`. The other eleven files give
  845 of 845 tests, the same count as without the permission model and with isolation. The three
  files:
  - `agenda.test.mjs`: a temporary folder and fake programs;
  - `grid-inspect.test.mjs`: a temporary folder, `mkfifo` and a git copy;
  - `packaging.test.mjs`: `git ls-files` and `git check-ignore`, which only read, but are child
    processes.

  Only those three files import `node:child_process` or a write function of `node:fs`.
  `tests/run.sh` also creates a temporary file (`mktemp`), appends to `tests/results.log` and runs
  `tools/lint.sh`, which writes a temporary copy of `Logic.js` for `tsc`.
- **Revisions in the tools.** `tools/grid-inspect.mjs` already reads files at a revision
  (`themeAt`, `git show <rev>:themes/<name>.json`). It refuses a revision that is empty, starts
  with `-`, contains `:` or holds characters outside printable ASCII. Its `run()` drops every
  `GIT_` variable and runs git from the tool's root, because the pre-push hook exports `GIT_DIR`;
  a test pins that (`tests/grid-inspect.test.mjs:487`). `tools/logic.mjs` loads the working
  tree's `Logic.js` once, at import, and has no function today (`tests/style.test.mjs:124` says
  so). Under the permission model, importing `node:child_process` works and only a spawn is
  denied (measured by the plan review), so `tools/logic.mjs` can import it without breaking
  `--no-writes` as long as no test there calls `logicAt`.
- **`live.sh`'s gates.** A block runs when `want <block>` holds, and `refresh` and `keys` also need
  their flag: `if ((REFRESH)) && want refresh` (line 707). So `--refresh --only preview` leaves
  `refresh` off. `ominous.json` and `ominous.json.bak` are in `USER_FILES` and `BACKUP_NAMES` only
  when `SAVE_CHECKS=1` (lines 125-130).
- **Themes after `Logic.normalizeTheme`.** Each phase has `color`, `caption`, `frames`, `frameMs`,
  `shake` and `loopFrom` (`Logic.js:2611-2617`). Today `diff` takes 3 or 4 positionals
  (`need(pos, [3, 4])`); with one frame, `--ref` defaults to `HEAD`, and a path to a `.json` file is
  refused for a revision (`tools/grid-inspect.mjs:847`).
- **The two nits on tests.**
  - `tests/style.test.mjs` pins the widget's `execDetached` argument lists, but not the card's
    `execDetached(["omarchy-launch-browser", root.url])` (`Alert.qml:300`).
  - `statusObject()` (`Service.qml:1247-1285`) builds the `status` reply in QML, which node cannot
    run. The agenda reaches it as `root.events`, through `Logic.statusSnapshot`. `lastError`
    holds only the fixed texts of `Logic.readAgenda`.

## Goals / Non-Goals

**Goals:**
- The rename is visibly a rename: same content, same folder, same scan, and the reason stated.
- A reviewer runs the unit tests with one documented command, and no test can write even by
  mistake.
- Each new list has one home and an invariant test (Design, "Strong rules").

**Non-Goals:**
- Changing what the fetch script does, or the words inside it.
- Making the two writing test files write-free: they test real file handling.
- A sandbox for the programs that tests run: in the write-free run, the Node test process
  starts no child process. The art check is a separate step that only reads.

## Decisions

### 1. The fetch script: `fetch-dev-extras`, file and task

- `git mv tools/setup-dev.sh tools/fetch-dev-extras.sh`. Only the usage line changes:
  `mise run fetch-dev-extras        (the same as tools/fetch-dev-extras.sh)`. Git records a rename,
  and `git log --follow` keeps the history.
- `install_codixel` and the "installed in" message stay. They are true: the script puts a Claude
  skill in place inside the checkout. Removing the word from the content would read as scrubbing.
- The script stays in `tools/` with `.sh`. Moving it to `tests/` or `docs/` would take it out of
  the marketplace's scan, and that would be hiding.
- `[tasks.setup]` becomes `[tasks.fetch-dev-extras]`, and the description gains "mise does not
  manage", which sets it apart from `[tools]`. There is no `setup` alias: an alias keeps the
  ambiguous word alive, and "setup" in mise also reads as `mise install`.
- Names rejected:
  - `fetch-dev-tools` and `fetch-dev-deps` clash with mise's `[tools]`;
  - `fetch-vendor` suggests third-party code committed in the repository;
  - `fetch-third-party` gives no development context;
  - `bootstrap` reads as a disguised "setup";
  - `fetch-codixel` would need another rename at the next tool.
- References updated: `mise.toml` (task and comment), `.gitignore:17`,
  `docs/contributing/development.md` (lines 22, 23, 52 and 301), `.claude/skills/ominous-theme/SKILL.md:22`.
  The archived changes keep the old name: they are history.

### 2. `tests/live.sh --dry-run`

- `--dry-run` is parsed with the other options. After the existing checks of `--only` and the
  `USER_FILES` list, and before `BK=$(mktemp -d)`, the script prints the plan and exits 0. Nothing
  before that point runs a program other than bash's own tests (`-L`).
- The plan comes from the run's own gates, never from a second copy:
  - `blocks:` lists each block for which `want` holds, without `refresh` when `REFRESH` is 0 and
    without `keys` when `KEYS` is 0;
  - the `refresh` and `keys` reasons are "flag", "named in --only" or "off";
  - the user files come from `BACKUP_NAMES`, so `ominous.json` and its `.bak` appear only when
    `SAVE_CHECKS=1`. The example below shows `SAVE_CHECKS=1`.
- The plan has these lines:

  ```
  blocks: preview, refresh
  refresh: on (named in --only)    keys: off    restart: no
  afterwards checks: always
  user files backed up and restored: state.json, themes.json, service.json, overrides.json, marine.json, ominous.json, ominous.json.bak
  ```

  - It names blocks, not checks: some checks decide at run time whether to run, for example
    from the agenda or a card already open. The script's header says so.
  - `--restart` and `--keys` are reported, never done: `restart: yes`.
- A usage error still exits 2, before the plan.
- The name: "dry run" is the convention for "print what would happen and do none of it" (`make -n`
  `--dry-run`, `rsync -n`, `git clean -n`). Alternatives rejected: `--plan` and `--list`, less
  known; `--list` also suggests every block rather than the ones these options pick.
- `tests/run.sh` does not accept `--dry-run`; it exits 2 with its usage line. Passing it through
  would write a `results.log` line for a run that did not happen.
- Test: the new `tests/scripts.test.mjs` (decision 3) runs `tests/live.sh --dry-run` with several
  `--only` lists and flags. It covers:
  - the blocks;
  - the `refresh`, `keys` and `restart` lines, `--refresh` and `--keys` by flag, and `--refresh
    --only preview` and `--keys --only preview` leaving that block off;
  - the user-files line;
  - the exit 2 on an unknown block;
  - no backup folder created.

### 3. The unit tests with no writes: `tests/run.sh --no-writes`

- `--no-writes` sets `LIVE=0`: it means unit tests only, under a guarantee. The header and the
  usage line of `tests/run.sh` name it.
- `tests/run.sh --no-writes` runs
  `node --permission --allow-fs-read='*' --test --test-isolation=none --test-reporter=spec` on
  every `tests/*.test.mjs` except the files in `WRITING_TESTS`, a list in `tests/run.sh`. It then
  runs `PYTHONDONTWRITEBYTECODE=1 tools/draw-themes.py --check` (the art check).
  - It skips `tools/lint.sh`, because the lint writes a temporary copy.
  - It creates no temporary file: the output is kept in a shell variable.
  - It writes no `results.log` line.
  - It prints the skipped files, so the reader knows the coverage.
  - It cannot be combined with `--live` or a live option (exit 2): the live checks write the user's
    state files.
- Why the permission model and not only a list: a list built by reading the code is a claim. The
  permission model is a guarantee at run time. A test that starts writing without being listed
  fails with `ERR_ACCESS_DENIED`, loudly, and writes nothing. The list only decides what is skipped
  rather than failed.
- `WRITING_TESTS=(agenda grid-inspect packaging scripts)`.
  - `packaging` is in it because it runs `git`, a child process. Its git commands only read, but a
    run with no child process cannot tell that.
  - `scripts` is the new `tests/scripts.test.mjs`: the new tests that run a program (`live.sh
    --dry-run`, `git show` for decision 4) go there, so `tools.test.mjs` stays runnable with no
    writes.
- The invariant test (`tests/tools.test.mjs`) checks both directions. A test file is in
  `WRITING_TESTS` exactly when it imports `node:child_process` or a write function of `node:fs`:
  any name that starts with `write`, `append`, `mkdir`, `mkdtemp`, `rm`, `unlink`, `rename`,
  `copyFile`, `cp`, `symlink`, `link`, `chmod`, `chown`, `truncate` or `utimes`, or
  `createWriteStream`. A default or namespace import of `node:fs` or `node:fs/promises`
  (`import fs from`, `import * as fs from`) also counts, and so does any import of
  `node:fs/promises`. The test also checks that every listed file exists. This form check keeps
  the list current; safety comes from the permission model, not from the form check.
- The name `--no-writes` says what it guarantees. Alternatives rejected: `--read-only`, which also
  suggests a check that only reads its inputs, and `--unit-safe`, which is vague.
- `--check` and `--dry-run` in this repository, written once in "Checks":
  - `--check` compares generated files with what the generator would write, writes nothing, and
    exits 1 on a difference (`tools/draw-themes.py`, `tools/make-config-docs.mjs`);
  - `--dry-run` prints what a command with effects would do and does none of it
    (`tests/live.sh`);
  - `--no-writes` runs a checker under a guarantee that it writes nothing (`tests/run.sh`).

### 4. `Logic.js` at a revision: `logicAt(rev)` in `tools/logic.mjs`

- `export function logicAt(rev)` returns a fresh context, loaded from `git show <rev>:Logic.js` the
  same way as `L` (minus `.pragma library`). `L` stays as it is, loaded once from the working tree.
- Reading a file at a revision lives once, in `tools/logic.mjs`:
  - `checkRevision(rev)` returns the reason a revision is refused, or "": empty, a leading `-`,
    `:`, or characters outside printable ASCII;
  - `showAt(rev, path)` runs `git show <rev>:<path>` with `execFileSync`, an argument list and
    never a shell, from the tools' root, with every `GIT_` variable dropped. It keeps the rest of
    `grid-inspect.mjs`'s `run()` options too: `utf8`, piped stdout and stderr, `maxBuffer` 64 MiB
    (a theme may hold up to `MAX_THEME_CHARS`, past Node's 1 MiB default), and stdout plus stderr
    in the failure reason. It throws on a refused revision or a git failure.
- `grid-inspect.mjs`'s `themeAt` calls `checkRevision` (exit 2 with today's message) and then
  `showAt` (exit 1 with git's reason). Its `run()` then runs only `python3` and loses the
  `GIT_` filter and comment, so the rule has no second copy.
- The import lists that `tests/grid-inspect.test.mjs:548` pins follow the move. The existing
  `GIT_DIR` test (`tests/grid-inspect.test.mjs:487`) keeps passing unchanged.
- `tools/logic.mjs` gets JSDoc on its three functions (Code style). The comment at
  `tests/style.test.mjs:124` that names it as a module without functions changes.
- Use: `node --input-type=module -e 'import { L, logicAt } from "./tools/logic.mjs"; const old =
  logicAt("HEAD"); ...'`. "Checks" in `development.md` gives this line.
- Test (`tests/scripts.test.mjs`):
  - `logicAt("HEAD")` has the functions of `L`'s index;
  - a refused revision throws before git runs;
  - an unknown revision throws with git's reason;
  - with a fake `GIT_DIR` and `GIT_WORK_TREE` in the environment, `logicAt("HEAD")` still reads
    this repository.
- The `logic-split` change of 0.6.0 will split `Logic.js` into several files; `logicAt` then has
  to load what the revision holds. That change owns it; this one notes it in the function's doc.

### 5. The audit nits of 0.5.0

- `tests/style.test.mjs` gains "the card starts the browser from an argument list only", the same
  shape as the widget's test: no `execDetached` with a string, and a match on
  `execDetached(["omarchy-launch-browser", root.url])`.
- `tests/style.test.mjs` gains "the status reply reads the agenda only through
  Logic.statusSnapshot". It cuts out `statusObject()`'s body, from the function's `{` to its
  matching `}`. That leaves out the JSDoc above it, which contains "title" (`Service.qml:1242`),
  and keeps the whole returned object. It checks:
  - `root.events` appears only as the first argument of `Logic.statusSnapshot`;
  - the body has no `title`.

  The existing `tests/agenda.test.mjs` test keeps covering what `statusSnapshot` returns. Together
  they cover the map row "OmaCal agenda: title and link" for the `status` reply.
- `docs/contributing/security.md`, table "Shipped path | Sources it handles":
  - the `Alert.qml` line adds "OmaCal agenda: `quiet`" (the closing line);
  - the `BarWidget.qml` line adds it too (the panel's next meeting, through the `status` reply).

  In the map's rows, only the "Held by" cells change:
  - "OmaCal agenda: link" adds the new browser test of `tests/style.test.mjs`;
  - "OmaCal agenda: title and link" adds the new `statusObject()` test.

  No rule text changes.

### 6. A whole theme against a revision (droppable)

- `tools/grid-inspect.mjs diff <theme> --ref <rev>`, with no phase and no frame, compares the
  theme as the card sees it (after `Logic.normalizeTheme`) with the same theme at the revision.
  It prints, per phase:
  - the frame count then and now;
  - each changed frame with its count of changed cells;
  - each other field of the phase that differs (`color`, `caption`, `frameMs`, `shake`,
    `loopFrom`), old and new.

  Then it prints the palette letters added, removed or changed (old and new value), and the other
  top-level keys that differ, by name (for example `progress`, `cols`, `rows`).
- It follows the one-frame form: `--ref` defaults to `HEAD`, and a path to a `.json` file is
  refused. `need` accepts 1, 3 or 4 positionals, and the 3- and 4-positional forms work as today.
- It reuses `themeAt` and the cell comparison of `diffSince`. The usage text, the header and the
  `grid-inspect` line in "Layout" of `development.md` name the new form.
- Tests in `tests/grid-inspect.test.mjs` on a copied repository, as the existing `--ref` tests do.
  A line in `.claude/skills/ominous-theme/inspect.md`.
- It is the last task group. If the change grows too big, it moves to a later release, and nothing
  else depends on it.

### Not done

- **No lister of sensitive points.** A script listing programs, files, IPC verbs and title reads
  by form was weighed for security reviews and the audit's Inventory, and dropped.
  - Step 2.5 of the `ominous-release` skill judges what a line does, "not its form".
  - The hardest part of the Inventory, fields and keys with their data class, cannot be found by
    form.
  - The forms already vary: `commandProc` in `BarWidget.qml:230` is a `Process` whose command is
    set elsewhere (line 209), and `.title` also matches `Style.font.title` and `PANEL_TEXT.title`.
  - The APIs not allowed are already gated by `tests/style.test.mjs`.

  It would be reconsidered only if a new form escaped the step 2.5 lookups. It would then be cited
  like `grid-inspect`, as an aid that says when it cannot answer, never as the Inventory, and
  never in `security.md`.
- **No other `--dry-run`.**
  - `shoot-card.sh`, `shoot-panel.sh`, `make-preview.sh` and `theme-check.sh` always do the same
    thing for their arguments. `make-doc-images.sh` documents its three parts.
  - `tools/still-payload.mjs` already shows a card's payload without the session.
  - `omarchy-shell ominous config` already prints what `save` would write.
  - The fetch script's URL, commit and files are constants at its top.

## Risks / Trade-offs

- [The marketplace reads the rename as evasion] → The content is identical, so git shows a
  rename. The file stays in the scanned scope, and the commit message says why. The 0.6.0
  [Verify] request names the old and new names with a link to #19760. The text of that comment
  is written at release time, and the user approves it before it is posted. It does not say
  "installs nothing": the script installs a skill inside the checkout.
- [`mise run setup` from memory fails] → mise prints "task not found"; the docs name the new task.
  There is one contributor today.
- [The permission model changes between Node versions] → Node is pinned in `mise.toml`, and the
  invariant test plus a run of `--no-writes` in this change's checks show it works on the pinned
  version. A future Node that renames the flags fails loudly, and writes nothing.
- [`--test-isolation=none` runs all files in one process, so state can leak between files] → The
  measured run gave 845/845 on the eleven other files, the same as with isolation. The full `tests/run.sh --unit`,
  with isolation, stays the gate for changes and releases. `--no-writes` is for reviewers.
- [The form check of `WRITING_TESTS` misses a new write function name] → The permission model
  still stops the write, and the run fails. The list is then fixed.
- [`--dry-run` drifts from what the run does] → The plan is computed from the same variables the
  run uses (`want`, `REFRESH`, `KEYS`, `RESTART`, and `BACKUP_NAMES`, which names the files of
  `USER_FILES`), not from a second copy.

## Migration Plan

- The rename lands in one commit with every reference. A contributor runs
  `mise run fetch-dev-extras` once; the existing `.claude/skills/codixel/` stays valid.
- After archiving, outside the repository: the personal review briefs point to
  `tests/run.sh --no-writes` and `logicAt`, and two private notes take the new script name.
