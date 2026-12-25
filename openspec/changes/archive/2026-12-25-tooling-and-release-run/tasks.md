# Tasks

## 1. Live checks by block

- [x] 1.1 In `tests/live.sh`, give each section its block name and run it under `want <block>`
  (design, Decision 1).
  - The blocks are `status`, `mode`, `settings`, `save`, `themes`, `theme-commands`,
    `characters`, `preview`, `link`, `closing`, `refresh`, `hold`, `demo` and `keys`.
  - `afterwards` always runs.
  - Naming `refresh` or `keys` turns that block on, and the flags keep working.
  - With `--restart`, the restart's two results are reported right after the restart.
  - An unknown or empty list exits 2 with the usage line, which names the blocks.

  Verify: `tests/live.sh --only nope` and `tests/live.sh --only ""` exit 2 without touching the
  session. `bash -n` and `tools/lint.sh` pass.
- [x] 1.2 `tests/run.sh` passes `--only <list>` to `live.sh` and writes `(only <list>)` after the
  live count in `tests/results.log`. When `live.sh` exits 2, `run.sh` exits 2 at once with no
  `results.log` line. Its usage line names the option. Verify: `tests/run.sh --live --only nope`
  exits 2 without touching the session and adds no `results.log` line, and `mise exec -- tests/run.sh --unit` writes a line with no
  `only`.
- [x] 1.3 After telling the user (the preamble backs up and restores the state files; `hold` holds
  real alerts; the card and the keyboard are taken for a few seconds), run
  `mise exec -- tests/run.sh --live --only status,hold`. Verify:
  - only those blocks and `afterwards` run;
  - the `results.log` line ends its live count with `(only status,hold)`;
  - `status` shows `holdSeconds` 0 afterwards, and the state files match their backups.
- [x] 1.4 `docs/contributing/development.md`, "Checks": one line for `--only` with the block
  names, and a sentence saying that a release and a whole run need a line without `only`. Verify:
  `mise exec -- tests/run.sh --unit` passes (`tests/docs.test.mjs` checks the links).

## 2. The restart flakes: measure, then fix

- [x] 2.1 Add the diagnostics (design, Decision 2).
  - A failed restart check prints, in its failure reason: the seconds the restart took, the
    seconds to the first `status` answer and to `ready: true`, whether the last status read
    failed, and the process ID and start time of the shell instance before and after.
  - Every `--restart` run prints one info line with the seconds to `ready`.
  - No shell log is copied.
  - Leave the waiting logic as it is for now.

  Verify: `tools/lint.sh` passes; reading the failure branch shows each field.
- [x] 2.2 The baseline: five runs of `mise exec -- tests/run.sh --live --restart --only hold,demo`.
  Before each run, tell the user what it does: it restarts the shell, holds real alerts, plays a
  demo with the panel open and the keyboard taken, and backs up and restores the state files. Write in this task the seconds to
  `ready` of each run and each failure with its diagnostics. Verify: five `results.log` lines
  with `(only hold,demo)`; `holdSeconds` and `demoSeconds` are 0 after each run.

  Done 2026-12-25 (live 20/20 each, no failure; `holdSeconds` and `demoSeconds` 0 after each):
  seconds to `ready` 6.4, 6.6, 6.9, 6.7, 6.5.
- [x] 2.3 The fix.
  - Check the exit status of `omarchy restart shell`.
  - Wait for `ready: true` until a deadline in seconds measured with `SECONDS`: twice the slowest
    run of 2.2, rounded up, and at least 60.
  - Report "kept" only when `status` was read and shows the hold or demo, and "status unreadable"
    when the read fails.
  - Write the deadline and the numbers it came from in this task.

  Verify: five more runs as in 2.2, each announced as in 2.2, all pass. If one fails, its
  diagnostics go to the user before anything else changes.

  Done 2026-12-25: deadline `RESTART_DEADLINE=60` (twice 6.9 s is 14 s, below the 60 s floor).
  Five runs, live 20/20 each, `holdSeconds` and `demoSeconds` 0 after each; seconds to `ready`
  3.9, 4.0, 3.9, 4.0, 5.7 (lower than 2.2: the baseline measured `ready` only after the hold and
  demo reads).
- [x] 2.4 `docs/contributing/development.md`, "Checks": the restart diagnostics (printed only on a
  failure, plus the one info line), and that `--restart` waits for `ready: true` up to the deadline
  of 2.3. Verify: `mise exec -- tests/run.sh --unit` passes.

## 3. One Logic loader and shared test helpers

- [x] 3.1 Characterization, before any edit:
  - write down the unit test count of `mise exec -- tests/run.sh --unit`;
  - check that `node tools/make-config-docs.mjs --check` passes;
  - save to the scratchpad the output of `tools/grid-inspect.mjs` for `show marine tense 3 --rows
    28-31 --cols 12-24`, `palette marine` and `find boss` (the last as an example of a data
    command).

  Verify: the three outputs are saved.

  Done 2026-12-25: unit 972/972; `make-config-docs.mjs --check` passes; outputs saved for `show
  marine tense 3 --rows 28-31 --cols 12-24`, `palette marine` and `find boss 2` (`find` needs a
  letter or value).
- [x] 3.2 Add `tools/logic.mjs`, which exports `L` (design, Decision 3). Then switch the loaders
  to it: `tests/helpers.mjs` re-exports it, and `tools/grid-inspect.mjs`,
  `tools/make-config-docs.mjs` and the one-liner of `tests/live.sh:203` import it. Add
  `tools/logic.mjs` to the list that `tests/grid-inspect.test.mjs:479` copies. Verify:
  - `git grep -n 'runInNewContext' -- '*.mjs' '*.sh'` shows only `tools/logic.mjs`;
  - the unit count is as in 3.1 and every test passes;
  - `make-config-docs.mjs --check` passes;
  - the three saved outputs are byte-identical;
  - after telling the user (state files backed up and restored), `mise exec -- tests/run.sh --live
    --only status,save` passes: it runs the `live.sh` one-liner.

  Done 2026-12-25: unit 974/974 (972 plus the two per-file style tests of the new
  `tools/logic.mjs`; `style.test.mjs` skips its function check for a module with no function, and
  `grid-inspect.test.mjs` lists `./logic.mjs` among the tool's imports); outputs byte-identical;
  `--check` passes; live 11/11 (only status,save).
- [x] 3.3 `tests/helpers.mjs` exports `read`, `plain`, `rows` and `row`. Remove every copy listed in
  design, Context ("The test helpers copied"), and switch the inline panel-model `flatMap`s of
  `panel.test.mjs` to `rows`. Leave the look-alikes the design lists as not copies. Rename the local
  `read` of `config.test.mjs:140` to `parsed`, with each of its calls (lines 145-181). The helpers
  in `helpers.mjs` are written as `export const <name> = (...) =>`. `tests/agenda.test.mjs` reads `L.AGENDA_MAX_BYTES`
  at lines 192 and 313-314. Verify:
  - `git grep -nE 'const (plain|read|rows|row) = \((v|path|m|m, key)\) =>' tests/` shows only
    `helpers.mjs` (the copied definitions; inline uses of the same calls stay);
  - `git grep -n 'sections.flatMap' tests/demo.test.mjs tests/panel.test.mjs` finds nothing
    (`PANEL_ROWS.flatMap` at `panel.test.mjs:325` is not matched and stays);
  - `git grep -n 1048576 tests/` finds nothing;
  - unit count as in 3.1, all pass.
- [x] 3.4 `docs/contributing/development.md`, "Layout": a row for `tools/logic.mjs`. Verify: unit
  tests pass.

## 4. Capture helpers

- [x] 4.1 Add `tools/capture.sh` with `CAPTURE_HOLD_SECONDS`, `ALERT_LAYER`, `can_hold`,
  `hold_alerts`, `alert_layer_up`, `font_file` and `omarchy_theme_name` (design, Decision 4).
  Source it from `shoot-card.sh`, `shoot-panel.sh`, `make-preview.sh`, `make-doc-images.sh` and
  `tests/theme-check.sh`, and remove their copies. `make-preview.sh` and `make-doc-images.sh` keep
  their messages around `omarchy_theme_name`. The one-monitor check in `shoot-card.sh` and the
  `layer()` of `theme-check.sh` read `ALERT_LAYER`, and the comments that name the layer
  (`shoot-card.sh:59, 164`, `shoot-panel.sh:33`) name `ALERT_LAYER`. `tests/live.sh` is left alone
  (design, Decision 4). Verify:
  - `tools/lint.sh` passes, shellcheck included;
  - `bash -n` passes on each script;
  - `git grep -nE 'ominous hold 60|ominous-alert' -- tools/shoot-card.sh tools/shoot-panel.sh
    tools/make-preview.sh tools/make-doc-images.sh tests/theme-check.sh` finds nothing.
- [x] 4.2 Add `tests/tools.test.mjs` with three checks: `CAPTURE_HOLD_SECONDS` equals
  `L.HOLD_MAX_SECONDS`; `Alert.qml` declares `WlrLayershell.namespace` equal to `ALERT_LAYER`; no
  script that sources `capture.sh` writes the hold or the namespace. Prove each by its own break,
  in the real file, run the test, then restore it: change the value in `capture.sh`; change the
  namespace in `Alert.qml`; add a stray `ominous hold 60`, then a stray `ominous-alert`, to
  `tools/shoot-card.sh`. Each break makes its test fail. Before each break, copy the file to the scratchpad; after the
  restore, `cmp` with that copy shows no difference. Verify: the failing and passing runs are noted here.

  Done 2026-12-25 (`node --test tests/tools.test.mjs`): before the breaks 3 pass. Value 59 in
  `capture.sh`: 1 fail (the hold test). Namespace `ominous-alerts` in `Alert.qml`: 1 fail (the
  namespace test). A stray `# ominous hold 60`, then a stray `# ominous-alert`, at the end of
  `tools/shoot-card.sh`: 1 fail each (the sourcing scripts test). Each file restored from its copy,
  `cmp` silent; 3 pass after. `tests/style.test.mjs` accepts `# shellcheck shell=bash` in place of
  a shebang on line 1, for the sourced `capture.sh`.
- [x] 4.3 After telling the user (`shoot-card.sh` holds real alerts and shows a synthetic card on
  an opaque veil; `shoot-panel.sh` opens the bar panel with made-up data and takes the keyboard
  for up to 20 s), run
  `tools/shoot-card.sh marine playful tense <scratchpad>/c.png` and
  `tools/shoot-panel.sh basic <scratchpad>/p.png`. Verify: both write a picture, and `status`
  shows `holdSeconds` 0 and `demoSeconds` 0 afterwards.
- [x] 4.4 `docs/contributing/development.md`, "Layout": a row for `tools/capture.sh`. Verify: unit
  tests pass.

## 5. The still payload from Logic

- [x] 5.1 Characterization, before the edit and after telling the user (it holds real alerts): shoot
  the matrix of design, Decision 5, into a scratchpad folder: relaxed, tense and angry in playful
  with `marine`; tense in professional; angry with the showcase frame; `changed`, `moved`,
  `removed` and `declined` on a tense card. Note `OMINOUS_SHOOT_FRAME` for each shot (the angry
  showcase frame comes from `tools/art/marine/character.json`) and the Omarchy theme in use; 5.4
  uses the same. Verify: the files exist, and `holdSeconds` is 0 afterwards.

  Done 2026-12-25 under the Omarchy theme `ethereal`: nine files; `OMINOUS_SHOOT_FRAME` 0 for each
  shot, 13 for the angry showcase (`angry.showcase` of `tools/art/marine/character.json`); notices
  with the default title and link; `holdSeconds` 0 afterwards.
- [x] 5.2 Add `tools/still-payload.mjs`, with `STILL_NOTICES` and `stillPayload` (design,
  Decision 5). `shoot-card.sh` calls it in place of the Python heredoc and of its `case` on the
  notice. Its header comment points to `NOTICE_KINDS`. Verify:
  - `tools/lint.sh` passes;
  - `node tools/still-payload.mjs` with an unknown notice, phase or mode exits non-zero and names
    the valid ones.
- [x] 5.3 In `tests/tools.test.mjs`: the keys of `STILL_NOTICES` equal `NOTICE_KINDS`; each sample
  survives `L.normalizeNotice` unchanged; a closing sample gives an empty `url`. Prove each by its
  own break, then restore: drop `quiet` from the samples; give a sample a field `normalizeNotice`
  drops; change `stillPayload` so a closing sample keeps its link. Verify: the failing and passing runs are
  noted here; unit tests pass.

  Done 2026-12-25 (`node --test tests/tools.test.mjs`, 6 pass before): `quiet` dropped from the
  samples, 1 fail (the kinds test); an `extra: 1` field on the `removed` sample, 1 fail (the
  `normalizeNotice` test); `url: link` for every sample, 1 fail (the link test). Restored from a
  copy each time, `cmp` silent; 6 pass after. The samples are stored as `normalizeNotice` returns
  them (with `fields` and `movedToMs`), so the overlay reads the same notice as before.
- [x] 5.4 After telling the user (it holds real alerts), with the same frames and Omarchy theme as
  5.1, shoot the matrix of 5.1 again with the same arguments, plus a
  `quiet` notice. Verify:
  - `compare -metric AE` prints 0 for every pair;
  - the `quiet` card shows "Quiet in OmaCal" and no link;
  - `holdSeconds` is 0 afterwards.

  If the angry still differs, apply the fallback of Decision 5, note it in design.md, and shoot
  again.

  Done 2026-12-25: `compare -metric AE` prints 0 for all nine pairs (the angry stills included, so
  no fallback); the `quiet` card shows "Quiet in OmaCal - closing in 60 s" and no Join button;
  `holdSeconds` 0 afterwards.
- [x] 5.5 `docs/contributing/development.md`, "Layout": the `shoot-card.sh` row names
  `tools/still-payload.mjs`, and the notices it accepts are "any kind of `NOTICE_KINDS`". Verify:
  unit tests pass.

## 6. The shipped characters from `tools/art/`

- [x] 6.1 `tests/helpers.mjs` exports `shippedCharacters()`. `tests/themes.test.mjs:213` and
  `422-423` become `classic.json` plus a `.json` per `shippedCharacters()`. Lines 444, 466 and 727
  and `tests/demo.test.mjs:103` use `shippedCharacters()` alone. Line 444 keeps 40 as the test's
  own rule. Lines 494-495 become the two-way check of design, Decision 6. Verify:
  - the hand-written lists at `themes.test.mjs:213, 422-423, 444, 466, 495, 727` and
    `demo.test.mjs:103` are gone; the fixtures at `themes.test.mjs:219, 258, 277, 834` (catalog
    and error-message expectations) stay;
  - unit tests pass.
- [x] 6.2 Add the test that the names of `DEMO_CHARACTERS` equal `shippedCharacters()`. Prove it by a
  break: create a temporary empty folder `tools/art/zzz`, see this test and the two-way check
  fail, remove the folder, see them pass. Verify: both runs are noted here; `git status` is clean
  under `tools/art/`.

  Done 2026-12-25 (`node --test tests/demo.test.mjs tests/themes.test.mjs`): with an empty
  `tools/art/zzz`, 9 fail, among them "DEMO_CHARACTERS names every shipped character, and no
  other" and "character sheets: ..." (the two-way check), with the tests that read the list
  (catalog, list, theme files, the zzz loops, the demo's fixed values); folder removed, 110 pass,
  0 fail; `git status --short tools/art/` empty.
- [x] 6.3 `capture.sh` gets `shipped_characters`, used by `tests/theme-check.sh:136`.
  `tests/live.sh:729` compares with the folder names it lists. The comment at `live.sh:471`
  points to `tools/art/`. Verify: `tools/lint.sh` passes; `bash -n tests/theme-check.sh`;
  `git grep -n 'marine shiba boss' tests/theme-check.sh` finds nothing.
- [x] 6.4 After telling the user (it holds real alerts and shows the demo panel), run
  `mise exec -- tests/run.sh --live --only demo,characters`. Verify: all pass, and `holdSeconds`
  and `demoSeconds` are 0 afterwards.

## 7. The release: tag after approval

- [x] 7.1 Rewrite steps 4 and 5 of `.claude/skills/ominous-release/SKILL.md` as the one sequence of
  design, Decision 7, followed by the version-rule paragraph and the changelog wording for a spent
  version. Step 5 keeps its three cases (submission in review, plugin listed, first listing) and
  their gate 2 scripts. Add the sentence to step 1.7 and the line at the top of the skill. Verify,
  reading the new steps one by one:
  - every step that waits on the user or on GitHub names the command that checks it: the push of
    `<R>` to the side branch, gate 1 with `origin/main` unmoved, the push of `main`, the freeze
    while the request is open, the approval (`listingValidatedCommit` in `registry.json`), the
    version rule (`git merge-base --is-ancestor`);
  - no step tags `<R>` before the approval check.

  Done 2026-12-25: step 4 is "Gates, approval, then the tag", nine steps. Checks named: 4.2
  `git rev-parse origin/releases/X.Y.Z` is `<R>`; 4.3 the `tests` run on `<R>` green and
  `origin/main` still `<M>`; 4.4 `origin/main` is `<R>`; 4.5 both scripts exit 0; 4.7
  `origin/main` is `<R>` before any push while the request is open; 4.8 `listingValidatedCommit`
  of the Ominous entry in `registry.json` is `<R>`; the version rule, `git merge-base
  --is-ancestor <R> origin/main`. The only `git tag` is in 4.9, after the check of 4.8. Step 5
  opens with what 4.7 and 4.8 use from it and keeps its three cases; step 1.7 and the top of the
  skill say the tag waits for the approval.
- [x] 7.2 `docs/contributing/review-gates.md:124-126`: add the clause on the marketplace's
  approval, as a pointer to the skill. Verify: `mise exec -- tests/run.sh --unit` passes (the
  one-home anchors of `tests/docs.test.mjs`).
- [x] 7.3 Read the "When a release is worth it" section of the skill, and step 2.5. Each should
  still read correctly with the new order: what an audit reads, and which commit the record
  names. Verify: findings are noted here, and any wording fixed in 7.1.

  Done 2026-12-25. Step 2.5: the record still names `<C>` (and `<F>`) and lives in the tag, which
  now goes on `<R>` after the approval; "a commit without a tag is never a record" added after
  step 4, so a spent version leaves no record and the next audit reads from the newest ancestor
  tag. Its last paragraph said the scanner runs "at gate 2 of step 4, right after the push":
  now "gate 2 (step 4.5), right after the push of `main`". Step 3.4 said the tag waits "for the
  gates of step 4": now "for the gates and the marketplace's approval of step 4". "When a release
  is worth it" names no step of the order: unchanged.

## 8. grid-inspect gaps (droppable to 0.6.0 as a whole)

To drop it: leave 8.1-8.3 unchecked, write "moved to 0.6.0" under this heading, and remove
Decision 8 and the grid-inspect lines from proposal.md and design.md.

- [x] 8.1 Add `show ... --mean` (design, Decision 8) to `tools/grid-inspect.mjs`, with its line
  in `USAGE` and a test in `tests/grid-inspect.test.mjs`: the mean on a known range equals the
  value computed by hand in the test. Verify: unit tests pass, and the outputs saved in 3.1 are
  still byte-identical.
- [x] 8.2 Add `phases <theme>`, with its `USAGE` line and a test: for `marine`, the frame count,
  `loopFrom` and `frameMs` equal the values in `themes/marine.json`. Verify: unit tests pass.
- [x] 8.3 `.claude/skills/ominous-theme/inspect.md`: an example for each, and the "Layout" row of
  `grid-inspect.mjs` in `development.md` names them. Verify: unit tests pass.

  Done 2026-12-25: unit 988/988; the three outputs of 3.1 are byte-identical after 8.1 (`cmp`).
  `--mean` takes no value (`parseArgs` gained a list of flags) and rounds as `photo` does; the
  test checks a 2x2 range of a made-up theme by hand (70 over 3 of 4 cells) and the marine's
  range of 3.1 against a mean computed from its palette.

## 9. Whole run

- [x] 9.1 After telling the user (shell restart, real alerts held, about a minute of card with
  `--refresh`, keys typed on the open card), run
  `mise exec -- tests/run.sh --restart --refresh --keys`. Verify:
  - the `results.log` line has no `only` and no failure;
  - `status` shows `holdSeconds` 0 and `demoSeconds` 0;
  - the state files match their backups.

  A failure keeps its diagnostics and goes to the user.

  Done 2026-12-25: `unit 988/988 live 80/80 ok`, no `only`; `INFO restart: ready after 4.0 s`;
  `holdSeconds` and `demoSeconds` 0; the four state files match the copies taken before the first
  live run of this change (`cmp`).

## 10. Review

- [x] 10.1 Code and security review of this change's diff (`git diff` plus untracked files), read
  against the proposal, the design, `docs/contributing/security.md` and the "Design" section of
  `docs/contributing/development.md`. Groups in order:
  - the release skill first (a project rule): the sequence, the version rule, the approval check;
  - then the restart fix and its diagnostics: no shell log copied, nothing private printed;
  - then `--only`, the loader and helpers, the capture helpers, the still payload, the shipped
    characters;
  - then the grid-inspect commands.

  Also check that the characterization outputs of 3.1 and 5.1 are unchanged, and that every new
  invariant test was proven by a break.

  How it runs:
  - Two reviewers start together, `diff-review` and `security-review`, each in its own separate
    context, with their re-check rounds. A blocker, or a fix that rewrites a large part, gets a
    fresh full round. No other code review of the same diff.
  - Fix what holds, and take decisions to the user.
  - Note here the outcome of every Design finding: fixed, closed by an argued exception (design,
    Decisions 3 and 6), or decided by the user.

  Verify: neither verdict leaves a should-fix or a blocker; `mise exec -- tests/run.sh --unit`
  passes after the fixes.

  Done 2026-12-25. Both reviewers only read (read-only git, `bash -n`, `shellcheck`, unit test
  files, `grid-inspect` and `still-payload` runs).
  - Code review: 1 should-fix, 9 nits. Should-fix (Design, a list without an invariant test):
    `BLOCKS` of `tests/live.sh` was not tied to its `block "..."` calls; fixed with a test in
    `tests/tools.test.mjs`, proven by two breaks (an extra name in `BLOCKS`; `block "link"`
    renamed), each failing, restored with `cmp`. Nits fixed: `DEMO_CHARACTERS` compared in folder
    order; `shipped_characters` skips a glob that matches no folder; `theme-check.sh` reads the
    names line by line; `mkdir -p "$THEMES"` only when `themes` runs; the skill's step 3.1, 4.9 and
    "Not spent" wording for a spent version; "afterwards checks" in `development.md`; the
    `review-gates.md` clause for every case; the shebang exception only for `tools/capture.sh`;
    the design's Risks line on the info line. Re-check: all resolved, one new nit (the
    `--notes-file` of step 4.9 after a spent version) fixed.
  - Security review: no blocker, no should-fix; 2 nits (the `review-gates.md` clause, the tag
    sentence of step 5 for every case), fixed. Re-check: both resolved, nothing new.
  - Unit 989/989 after the fixes. The outputs of 3.1 and the stills of 5.1 were unchanged
    (checked in 8.1 and 5.4); every new invariant test was proven by a break (4.2, 5.3, 6.2, and
    the `BLOCKS` test above).

## Workflow follow-up

- Archive the change. Nothing goes in `CHANGELOG.md`: no shipped behavior changes.
- Commit when the user asks.
- Next: release 0.5.0, the first on the new order of the skill, audit at the level step 2.5
  sets.
