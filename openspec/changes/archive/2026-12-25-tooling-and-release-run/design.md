# Design

## Context

See proposal.md, "Why". The facts below shape the approach.

- **The live checks** (`tests/live.sh`, about 850 lines) run as sections in a fixed order, after
  a preamble that backs up the state files. The flags are `--restart`, `--keys` and `--refresh`.
  The restart block (lines 171-178):
  - sets a hold and a demo;
  - runs `omarchy restart shell` and throws its exit status away;
  - then runs `wait_for 75 status_ok`. That means 75 attempts 0.2 s apart, so about 15 s plus the
    time of each call, and any answer counts;
  - then reads `holdSeconds`, `demoScene` and `demoSeconds`. A failed read is reported as
    "kept".

  `omarchy restart shell` waits up to 60 s for `shell ping`. Its own comment says that plugins
  can take "well past ten seconds" to load. `Service.qml:64-66` gives `ready` once the epoch is known, the
  config, the state, the themes, the service file and the overrides are loaded, and both theme
  folder lists are ready; `status` prints it. hold and demo act on memory
  only, so a new instance answers them before it is ready.
- **The Logic loaders.** `Logic.js` is loaded with
  `vm.runInNewContext(readFileSync(...).replace(".pragma library", ""), L)` at
  `tests/helpers.mjs:7`, `tools/grid-inspect.mjs:31`, `tools/make-config-docs.mjs:15` and in a
  node one-liner at `tests/live.sh:203`.
- **The test helpers copied:**
  - `read` in `tests/packaging.test.mjs:7`, `docs.test.mjs:8` and `style.test.mjs:9`;
  - `plain` (`JSON.parse(JSON.stringify(v))`) in `agenda.test.mjs:697`, `demo.test.mjs:8`,
    `panel.test.mjs:7` and `279`, `payload.test.mjs:281`, and `config.test.mjs:72, 216, 241, 308,
    510, 709, 770, 881, 939`;
  - `rows` in `demo.test.mjs:11`, and the same `sections.flatMap` over the panel model written
    inline in `panel.test.mjs:21, 34, 76, 346, 390` (`(sec) => sec.rows` at 390);
  - `row` in `demo.test.mjs:12` and `panel.test.mjs:21`;
  - not copies, and left alone: the string `plain` at `config.test.mjs:143`, the `row` of a
    markdown table at `docs.test.mjs:45`, `card.test.mjs:129`, the `rows` of `grid-inspect.test.mjs`
    and `panel.test.mjs:316`, `read` over keys at `payload.test.mjs:343`, and `PANEL_ROWS` at
    `panel.test.mjs:325`;
  - `tests/agenda.test.mjs:192` writes `MAX = 1048576`, and lines 313-314 write the same number in
    a shell command and an assertion.
- **The capture helpers:**
  - `hold_alerts` holds 60 s, prints a message and exits. It is identical in `shoot-card.sh:79`,
    `shoot-panel.sh:53`, `make-preview.sh:58` and `make-doc-images.sh:175`.
    `tests/theme-check.sh:28` only returns the status.
  - The check that any `ominous-alert` layer is on screen is identical in `shoot-card.sh:59-69`
    and `shoot-panel.sh:33-43`. `shoot-card.sh:164-170` asks the same about one monitor.
  - `font_file` is identical in `make-preview.sh:36` and `make-doc-images.sh:42`.
  - The "Omarchy theme is ethereal" check reads the same file in `make-preview.sh:22` and
    `make-doc-images.sh:164`, with different messages and exits.
- **The still payload.** `tools/shoot-card.sh:104-133` builds it with Python. Every field:
  - `title`, `url` (the link, or empty on a closing notice), `notice`, from the arguments;
  - `location` `Room 4` and `calendar` `work`, fixed;
  - `startMs`, `endMs`, and `still` (`nowMs` the drawing instant, `frame` from
    `OMINOUS_SHOOT_FRAME`, default 0);
  - `leadSeconds`, `tenseSeconds` (below);
  - `dim: 1` (the opaque veil), `mode`;
  - `themes`: `professional` from `themes/classic.json`, `playful` from the theme file.

  Its rules:
  - fixed clock faces: start 10:00, end 10:30; drawn at 09:50:30, or at 10:01:35 for angry;
  - `leadSeconds` 900;
  - `tenseSeconds` 3600 for tense and 15 otherwise;
  - notices `changed`, `moved`, `removed` and `declined`, without `quiet`; closing notices carry
    no link.

  The same holding rule lives in `previewPayload` (`Logic.js:4212`):
  - `leadSeconds` 900 except for angry;
  - `tenseSeconds` `TIMING_MAX_SECONDS` for tense;
  - the config default (`tenseSeconds` 15) is left in place otherwise.

  `NOTICE_KINDS` is `Object.keys(NOTICES)`, and `closingFollow` sends `url: ""` and a
  `closeInSeconds` for every closing kind. The stills feed `preview.png` and the card pictures of
  `docs/images/`.
- **The shipped characters.** `tests/themes.test.mjs:494-495` reads the folders of `tools/art/`
  and expects exactly `boss`, `marine` and `shiba`. Other lists are written by hand:
  - `themes.test.mjs:444, 466, 727`;
  - `themes.test.mjs:213, 422-423`, theme files: the characters plus `classic.json`;
  - `demo.test.mjs:103`;
  - `tests/theme-check.sh:136`;
  - `tests/live.sh:729`.

  `demo.test.mjs:109-113` checks the emoji of each entry of `DEMO_CHARACTERS`. Nothing checks that
  every shipped character is in it. The literals in `tests/characters.test.mjs` are pools for the
  rotation logic, some with made-up names (`robot`, `toad`). `make-preview.sh` picks `shiba` and
  `boss` for its layout.
- **The release order today** (skill, step 4): Release commit, then `git push origin main`, then
  gate 1 (the `tests` workflow) and gate 2 (the marketplace's scripts, run by the user), then the
  tag, its push and the GitHub release, then [Verify] (step 5). After a failed gate, X.Y.Z is
  reused.

  Measured on 2026-12-24 in `omacom/omarchy-plugin-marketplace` at commit 64eeced:
  - `scripts/validate-plugin-update.mjs` inspects the default branch's HEAD
    (`scripts/build-catalog.mjs:2130-2138`, `985-993`);
  - `scripts/plugin-update.mjs:203-212` refuses any other commit: "The repository HEAD no longer
    matches the requested update commit";
  - `/usr/share/omarchy/bin/omarchy-plugin-update:43-48` compares commits, never versions;
  - `tests.yml` runs on every push, with no branch filter.

## Goals / Non-Goals

**Goals:**
- Each rule this change touches is read from one home, and each list gets an invariant test
  proven by a deliberate break (Design, "Strong rules").
- The restart checks pass or fail for a reason the log shows.
- What the tools produce stays the same: the stills, `docs/ominous.example.jsonc`,
  `docs/ominous.schema.json`, and the output of `grid-inspect` on today's commands.

**Non-Goals:**
- No change to `Logic.js`, the QML, the themes or `manifest.json`.
- No fix for the early close of the refresh card in this change: there is no evidence yet.
- `DEMO_CHARACTERS` stays a list in `Logic.js`, because QML reads it and cannot read folders. Only
  a test ties it to `tools/art/`.
- The rotation fixtures of `tests/characters.test.mjs` stay literal.
- No change to the `plugin-packaging` spec. See proposal.md, "Capabilities".

## Decisions

### 1. `--only` over the existing sections

Each section of `live.sh` gets a block name and runs under one guard, `want <block>`, which is
true when `--only` is absent or names the block. An unknown block name is a usage error (exit 2),
and so is an empty list. `afterwards` always runs. Naming `refresh` or `keys` turns that block on,
as its flag does, and their flags keep working. With `--restart`, the restart's two results are
reported right after the restart, whatever `--only` names. `tests/run.sh` passes `--only` through
to `live.sh` and writes `(only <list>)` after the live count in `results.log`. When `live.sh` exits
2, `run.sh` exits 2 at once and writes no `results.log` line: the block names live in `live.sh`
only. The release skill
and a "Whole run" task read a line without it.

Alternative: one script per block. Rejected: the blocks share the preamble, the backups and
`cleanup`, which a split would copy.

### 2. Measure the restart before changing it

The diagnostics come first and stay. They are cheap: no extra command runs while the checks pass.
They print only when a restart check fails, inside its failure reason, which `run.sh` already
writes to `results.log`:
- the seconds the restart took;
- the seconds to the first `status` answer and to `ready: true`;
- whether the last status read failed;
- the process ID and start time of the shell instance before and after the restart.

One info line per `--restart` run gives the seconds to `ready`, so the baseline has numbers even
when nothing fails. No shell log is copied, because the logs may hold meeting titles.

Then the baseline: five runs of `tests/run.sh --live --restart --only hold,demo`, each one
announced to the user first. Then the fix:
- keep and check the exit status of `omarchy restart shell`;
- wait for `ready: true` until a deadline in seconds measured with the clock (`SECONDS`), not by
  counting attempts. The deadline is twice the slowest of the five runs, rounded up, and at least
  `omarchy restart shell`'s own 60 s;
- report "kept" only when `status` was read and still shows the hold or the demo, and "status
  unreadable" when the read fails.

A debug flag was the alternative. Rejected: a flake shows up on a run nobody started in debug
mode.

### 3. One loader, `tools/logic.mjs`

It exports `L`, loaded once in the QML way. `tests/helpers.mjs` re-exports it. The two tools
import it, and the `live.sh` one-liner imports it with `node --input-type=module`. Named reason:
four copies.

It goes in `tools/`, not in `tests/`, because tools must not depend on the tests folder; tests
already import from `tools/` (`tests/grid-inspect.test.mjs`). That test also copies the tool and
`Logic.js` into a temporary tree (line 479) and runs it there, so `tools/logic.mjs` joins the
list it copies.

`tests/helpers.mjs` exports `read(path)` (a file's text by path from the repository root),
`plain(v)` (a JSON round trip, to compare across realms), and `rows(m)` and
`row(m, key)` (the panel model's rows). The copies go. `config.test.mjs:140` keeps its own
local `read`, a different function over `parseConfig`, and is renamed `parsed` so the two names do
not clash. `agenda.test.mjs` reads `L.AGENDA_MAX_BYTES`, interpolated also into the shell command
at line 313.

### 4. `tools/capture.sh`, sourced

It defines:
- `CAPTURE_HOLD_SECONDS=60`;
- `ALERT_LAYER=ominous-alert`;
- `can_hold`: the hold succeeds (the predicate `theme-check.sh` uses);
- `hold_alerts`: `can_hold`, or the message and `exit 1`, as the four identical copies do today;
- `alert_layer_up`: the any-monitor check;
- `font_file`;
- `omarchy_theme_name`: prints the name.

`make-preview.sh` and `make-doc-images.sh` keep their own messages and exits around
`omarchy_theme_name`. Checks with different policies share only the predicate (`ominous-design`
skill). The one-monitor check of `shoot-card.sh:164-170` stays in place and reads
`ALERT_LAYER`.

`tests/theme-check.sh:26` keeps its own `layer()` (a `grep`, not the Python predicate: not an
identical copy), but reads `$ALERT_LAYER`.

`tests/tools.test.mjs` checks three things:
- `CAPTURE_HOLD_SECONDS` equals `L.HOLD_MAX_SECONDS`;
- `Alert.qml` declares the namespace `ALERT_LAYER`;
- the scripts that source `capture.sh` (`tools/shoot-card.sh`, `tools/shoot-panel.sh`,
  `tools/make-preview.sh`, `tools/make-doc-images.sh`, `tests/theme-check.sh`) write neither
  `ominous hold 60` nor `ominous-alert`.

`tests/live.sh` stays out of the third check and does not source `capture.sh`: it tests the
`hold` command itself, with its own values (lines 172, 568, 633, 706, 712), and its
`overlay_open` (line 85) is one of its checks, not a capture helper.

Each check is proven by its own break, made in the real file and restored after the failing run:
the value in `capture.sh`, the namespace in `Alert.qml`, a stray `ominous hold 60` and a stray
`ominous-alert` in a sourcing script. The comments of the sourcing scripts that name the layer
(`shoot-card.sh:59, 164`, `shoot-panel.sh:33`) name `ALERT_LAYER` instead. `capture.sh` starts with `# shellcheck shell=bash`, the scripts
point shellcheck at it, and `tools/lint.sh` checks it like the others.

Alternative: a node helper for the hold. Rejected: the callers are shell scripts.

### 5. The still payload in node

`tools/still-payload.mjs` exports `STILL_NOTICES`, one sample notice per kind, and
`stillPayload({ mode, phase, themeFile, title, link, notice, frame })`. Run as a script, it prints
the JSON that `shoot-card.sh` passes to the card, with every field listed in Context: the fixed
ones (`location`, `calendar`, `dim: 1`, `mode`, `themes` from the same files) unchanged. Its rules:
- the clock faces stay as they are: they make each picture the same on every run;
- `leadSeconds` and `tenseSeconds` start from `L.normalizeConfig({})` and take
  `L.previewPayload(phase, draw).overrides` on top. This gives today's values for relaxed (900,
  15) and tense (900, 3600). For angry, `leadSeconds` becomes the default, 60, instead of 900; an
  angry still is drawn after the start, so the lead plays no part;
- `url` is empty when the sample notice has `closeInSeconds`, as `closingFollow` does;
- an unknown notice, phase or mode is refused with the valid names, taken from `NOTICE_KINDS`,
  `PHASES` and `MODES`. This replaces the `case` at `shoot-card.sh:39`.

Tests in `tests/tools.test.mjs`, each proven by a break:
- `Object.keys(STILL_NOTICES)` equals `NOTICE_KINDS`;
- each sample survives `L.normalizeNotice` unchanged;
- a closing sample gives an empty `url`.

Acceptance: before the edit, shoot the matrix and keep the files. The matrix is the three phases
in playful with `marine`, tense in professional, angry with the showcase frame, and each notice
kind on a tense card, `quiet` excepted since it is new. After the edit, the same arguments give
pixel-identical files, checked with ImageMagick `compare -metric AE`, which must print 0. If the
angry still differs, the still sets `leadSeconds` from the drawn instant instead, and the reason
goes in this design.

Alternative: keep Python and read the numbers from a JSON export of Logic. Rejected: it adds an
export step and keeps two languages for one payload.

### 6. Shipped characters from `tools/art/`

The home is the folders of `tools/art/`; `tools/draw-themes.py` reads them and the themes are
drawn from them:
- `tests/helpers.mjs` exports `shippedCharacters()`, the sorted folder names;
- `themes.test.mjs:213` (`shippedFiles`) and `422-423` (the files that exist) also list
  `classic.json`, which is not a character: they become `classic.json` plus a `.json` per
  `shippedCharacters()`;
- `themes.test.mjs` reads it alone at lines 444, 466, 494-495 and 727. At line 444 the size is the
  test's own rule, "every playful character is a 40x40 bust": one constant over every shipped
  character, in place of three pairs;
- `themes.test.mjs:494-495` becomes a two-way check: every folder has `themes/<name>.json`, and
  every theme file other than `classic` has a folder;
- `demo.test.mjs:103` expects `shippedCharacters()`;
- a new test checks that the names of `DEMO_CHARACTERS` equal `shippedCharacters()`;
- `capture.sh` gets `shipped_characters` for `theme-check.sh:136`;
- `live.sh:729` compares with the folder names it lists itself. That reads the home; it is not a
  copy of the list.

### 7. The release: tag after approval

Steps 4 and 5 of the skill become one sequence:
1. The diff check as today. `<R>` is the full SHA of HEAD. After `git fetch origin`, write down
   `<M>`, the full SHA of `git rev-parse origin/main`.
2. The user runs `git push origin <R>:refs/heads/releases/X.Y.Z` (the working branch, a
   fast-forward). Never a refspec onto `main`. Check: after `git fetch origin`,
   `git rev-parse origin/releases/X.Y.Z` is `<R>`.
3. **Gate 1**: the `tests` workflow is green on `<R>` (`gh run list --commit <R>`,
   `gh run watch`). Check: after `git fetch origin`, `git rev-parse origin/main` is still `<M>`.
4. The user runs `git push origin main`. Check: after `git fetch origin`,
   `git rev-parse origin/main` is `<R>`.
5. **Gate 2** on `<R>`, as today: the scripts of the matching workflow
   (`scripts/validate-plugin-update.mjs` for a listed plugin, `scripts/validate-submission.mjs`
   only for a new listing, and `scripts/security-baseline.mjs`).
6. Write the tag message with the record to a file in the scratchpad now, and keep it. The
   environment is not measured again at tag time.
7. The user opens [Verify] for `<R>`, or for a submission edits the issue (step 5). `main` gets no
   new commit while the request is open. A fix that cannot wait waits for the request to close or
   to be dropped, then takes the ordinary path. A commit that was overtaken is never tagged.
   Check before any push while it is open: after `git fetch origin`, `git rev-parse origin/main`
   is `<R>`.
8. Approval. Every case ends with the marketplace publishing `<R>`: an update replaces
   `listingValidatedCommit` (VERIFICATION.md), and a submission in review or a first listing
   adds the entry with it. So one check covers the three cases, after a `git pull` of the clone:
   the Ominous entry of `registry.json` names `<R>` as `listingValidatedCommit`
   (`node -e` or `jq` on the file). The label `approved-and-verified` alone is not proof
   (VERIFICATION.md: "A retained label is not proof of publication").
9. `git tag -a vX.Y.Z <R> -F <file>`; the user pushes the tag; the GitHub release with consent.

The version rule, in the paragraph after the steps: a version is spent when
`git merge-base --is-ancestor <R> origin/main` holds, after a `git fetch`. Failures are never
sorted by which gate reported them.
- **Not spent**, as with gate 1: reuse X.Y.Z, and add the fix to the same section, as today.
- **Spent**, after a gate 2 failure or a refused [Verify]:
  - X.Y.Z is never tagged, and the fix ships as X.Y.(Z+1);
  - step 2's choice of class is skipped;
  - the `## [X.Y.Z]` section stays, with the first line `Not tagged: this commit reached main and
    did not pass the release gates or the marketplace review. The fix is X.Y.(Z+1).`;
  - its link points at `<R>`, and the link of X.Y.(Z+1) compares from the last existing tag, with
    `...`;
  - the GitHub release of X.Y.(Z+1) carries both sections.

On a second pass, `<R>` is the new Release commit. A commit without a tag is never a record:
step 2.5 still reads the newest ancestor tag.

Step 1.7 adds that no tag and no new release starts while a request is open. The top of the
skill says that the tag marks an approved commit. `review-gates.md:124-126` adds "and, for a
listed plugin, after the marketplace approved it". It says this as a pointer, without repeating
the steps.

Chosen with a second opinion from a reviewer in a separate context (confidence 0.82 on the order,
0.88 on the version rule). Alternatives considered:
- **Tag after gate 2, as today.** Rejected: a refused commit would keep a tag that cannot be moved.
- **Both gates before `main` moves.** Not possible: the marketplace's scripts accept only
  `main`'s HEAD.
- **Reuse X.Y.Z after a gate 2 failure.** Rejected: two commits on `main` would carry the same
  number, and `vX.Y.Z` would go on a commit other than the one `main` showed as X.Y.Z.

### 8. grid-inspect gaps (droppable)

- `show <theme> <phase> <frame> --rows A-B --cols A-B --mean` adds one line: the mean lightness
  of the cells in the range, computed as `photo` computes lightness, so the two can be compared.
- `phases <theme>` prints one line per phase: frame count, size, `loopFrom`, `frameMs`, and the
  intro and loop seconds.

Each gets a test in `tests/grid-inspect.test.mjs`, a line in `USAGE` and an example in
`inspect.md`. Today's commands print the same as before. If the change grows too big, this group
moves to 0.6.0 as a whole and the others are unaffected.

### Small tidyings

The comments that list the notice kinds (`shoot-card.sh:6`) or the shipped characters
(`live.sh:471`) point to their home instead.

## Risks / Trade-offs

- [Each baseline run restarts the user's shell, holds real alerts, plays a demo with the panel
  open and the keyboard taken, and backs up and restores the state files] → Each run is announced
  first. Five runs, not
  more. The fix's deadline comes from them.
- [A deadline too short brings the flake back; too long hides a slow load] → At least the 60 s of
  `omarchy restart shell`, and the info line prints the seconds to `ready` on every run, so a slow
  load shows up in the run's output (and in `results.log` when it makes a restart check fail).
- [A sourced helper that calls `exit` ends the calling script] → Only where the copies already
  exit: `hold_alerts`, `font_file`. `can_hold`, `alert_layer_up` and `omarchy_theme_name` only
  return.
- [The stills could change, and with them `preview.png` and the doc pictures] → The pixel check of
  Decision 5 runs before any picture is made again. No picture is made again in this change.
- [Taking the stills holds real alerts] → Announced first. `status` shows `holdSeconds` 0
  afterwards.
- [The skill edit changes a project rule] → The user was told during the explore. The Review reads
  the skill against this design. The first release on the new order (0.5.0) is where it is tried.
- [A spent version leaves a changelog section with no tag] → Its first line says so, and its link
  points at the commit that users could install.

## Migration Plan

Nothing to deploy: tools and tests change on the working branch, and the skill applies from the
next release, 0.5.0. To roll back, revert the commit. No state file or shipped file is involved.
