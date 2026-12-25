# Proposal

## Why

The live checks are slow to repeat and do not always give the same result. The 0.4.0 release
needed three full live runs. On 2026-12-18 `tests/results.log` shows "a shell restart ends a
hold/demo" failing three times, the refresh card closing once, and "shell not reachable" once.
`tests/live.sh` hides part of the cause: after `omarchy restart shell` it counts attempts, not
seconds; it accepts any `status` answer, not `ready`; and it reports a hold as "kept" even when
the status read fails. A task that needs two blocks still runs all of them, and each run takes the
keyboard and the screen many times.

The tools also hold copies of rules that the code already holds:
- `Logic.js` is loaded the QML way in four places;
- `tools/` and `tests/` copy the same capture helpers across five scripts: the hold, the layer
  check, the font lookup and the theme check;
- the still payload of `tools/shoot-card.sh` repeats the numbers of `previewPayload` and lacks
  the `quiet` notice;
- the shipped characters are listed by hand in about ten places in the tests and scripts.

A copy left behind contradicts its home after the next change. The quality review of 2026-12-19
listed these copies.

The `ominous-release` skill still tags a release before the marketplace reviews it, and a pushed
tag cannot be moved. 0.4.0 already opened [Verify] first and tagged after the approval; the skill
was not updated.

This is the last change of 0.5.0. It changes no shipped file. It changes files under `tests/`,
so the release audit's level is set by step 2.5 of the skill as usual.

## What Changes

- **Live checks by block.** `tests/live.sh --only <block,...>` runs only the named blocks:
  - the blocks are `status`, `mode`, `settings`, `save`, `themes`, `theme-commands`,
    `characters`, `preview`, `link`, `closing`, `refresh`, `hold`, `demo` and `keys`;
  - the `afterwards` checks always run;
  - naming `refresh` or `keys` turns that block on, as the flags do today;
  - with `--restart`, the two restart checks are reported right after the restart;
  - `tests/run.sh` passes the option through, and its line in `tests/results.log` marks a
    partial run (for example `live 9/9 (only hold,demo)`);
  - a release, or a task asking for a whole run, needs a line without `only`.
- **The restart flakes, measured before they are fixed.**
  - **Diagnostics, always on.** A restart failure prints these, in the failure reason that
    `tests/results.log` already keeps: how long the restart took, how long until `status`
    answered and until it said `ready: true`, whether the status read failed, and the process ID
    and start time of the shell instance before and after the restart. One info line per
    `--restart` run gives the seconds to `ready`. Shell logs are never copied. A refresh failure
    keeps the diagnostics it already prints.
  - **Measurement.** Five `--restart --only hold,demo` runs as a baseline, each one announced to
    the user first: each restarts the shell, holds real alerts, plays a demo with the panel open
    and the keyboard taken, and backs up and restores the state files.
  - **The fix.** `--restart` checks the exit status of `omarchy restart shell` and waits for
    `ready: true` until a deadline in seconds, set from the baseline. A hold or a demo is reported
    as "kept" only when `status` was read and says so. The early close of the refresh card has no
    explanation yet. It gets the diagnostics only; a fix needs its own evidence.
- **One loader for `Logic.js`.** `tools/logic.mjs` loads it the way QML does, once. The test
  helpers, `tools/grid-inspect.mjs`, `tools/make-config-docs.mjs` and the inline script in
  `tests/live.sh` import it. `tests/helpers.mjs` also exports the `read`, `plain`, `rows` and
  `row` helpers that eight test files copy today. `tests/agenda.test.mjs` reads `L.AGENDA_MAX_BYTES`
  instead of writing 1048576 again.
- **One file of capture helpers.** `tools/capture.sh` is sourced by `tools/shoot-card.sh`,
  `tools/shoot-panel.sh`, `tools/make-preview.sh`, `tools/make-doc-images.sh` and
  `tests/theme-check.sh`. It holds the hold of real alerts, the alert-layer check, the font
  lookup and the Omarchy theme name. A helper is shared only where the copies are identical
  today; a script that reports differently keeps its own message and shares the check.
  Invariant tests tie the hold to `HOLD_MAX_SECONDS` and the layer name to `Alert.qml`.
- **The still payload from `Logic.js`.** `tools/still-payload.mjs` builds the payload of
  `shoot-card.sh` in node, in place of the Python heredoc. It takes the phase-holding values from
  `previewPayload` and the defaults from the config declaration. It has one sample notice for each
  kind in `NOTICE_KINDS`, so it gains `quiet`, and a test ties the two lists. `shoot-card.sh`
  accepts every notice kind. The stills come out pixel-identical before and after.
- **The shipped characters from `tools/art/`.** The tests and scripts that mean "every shipped
  character" read the folders of `tools/art/` instead of a list written by hand. A new test checks
  that `DEMO_CHARACTERS` names every shipped character, not only that its entries are right.
  `DEMO_CHARACTERS` stays in `Logic.js`. Logic fixtures that use made-up names stay literal.
- **The release: tag after the marketplace approves.** The `ominous-release` skill, steps 1, 4
  and 5:
  - gate 1, the `tests` workflow, runs on the Release commit pushed to a branch other than `main`,
    before `main` moves;
  - then the user pushes `main`, and gate 2 runs on `main`'s HEAD, because the marketplace's
    scripts accept only that commit;
  - then the [Verify] request is opened, and the tag goes on only after `approved-and-verified`;
  - the skill names the approval signal for a listed plugin, for a submission in review and for a
    first listing;
  - the tag message, with the record, is written after gate 2 and kept until the tag;
  - `main` gets no new commit while a request is open, and an urgent fix waits for the request to
    close;
  - a refused commit is never tagged.

  **The version number:** a version is spent once its Release commit is on `origin/main`
  (`git merge-base --is-ancestor`):
  - before that, a fix reuses X.Y.Z;
  - after that, after a gate 2 failure or a refused [Verify], the fix ships as the next patch;
  - X.Y.Z then keeps its changelog section, marked as never tagged.

  `docs/contributing/review-gates.md` gets one clause on the approval.
- **grid-inspect gaps (last group; it moves to 0.6.0 if C grows too big).** `show --mean` prints
  the mean lightness of a range of cells, to compare with `photo`. A `phases <theme>` command
  gives each phase's frames, size, `loopFrom`, `frameMs` and intro and loop seconds. Both get
  tests and a line in `.claude/skills/ominous-theme/inspect.md`.
- **Docs.** `docs/contributing/development.md`: "Checks" covers `--only` and the restart
  diagnostics, and "Layout" lists the new tool files.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This change touches tests, tools, docs and an agent skill. The plugin's behavior does not
change (`skip_specs: true`). The `plugin-packaging` Changelog requirement ("one section per
released version") already holds for a version that reached users through `main` and was never
tagged. `tests/packaging.test.mjs` checks only the newest section.

## Impact

- New files: `tools/logic.mjs`, `tools/capture.sh`, `tools/still-payload.mjs` and
  `tests/tools.test.mjs`.
- Edited:
  - `tests/live.sh`, `tests/run.sh`, `tests/helpers.mjs`;
  - the test files that hold copies: `agenda`, `config`, `demo`, `docs`, `packaging`, `panel`,
    `payload`, `style`, `themes` and `grid-inspect`;
  - `tests/theme-check.sh`;
  - `tools/shoot-card.sh`, `tools/shoot-panel.sh`, `tools/make-preview.sh`,
    `tools/make-doc-images.sh`, `tools/make-config-docs.mjs`, `tools/grid-inspect.mjs`;
  - `.claude/skills/ominous-release/SKILL.md`, `.claude/skills/ominous-theme/inspect.md`;
  - `docs/contributing/development.md` and `docs/contributing/review-gates.md`.
- Project rules touched: the `ominous-release` skill holds what stops a release and when the tag
  goes on, so this edit changes a project rule. `review-gates.md` explains those rules.
- No shipped file changes: `Logic.js`, the QML, the themes and `manifest.json` stay as they are.
  It changes files under `tests/`, so step 2.5 of the skill sets the release audit's level. It
  adds nothing to the changelog.
- The live checks of this change restart the user's shell and hold real alerts. Each run is
  announced to the user first.
