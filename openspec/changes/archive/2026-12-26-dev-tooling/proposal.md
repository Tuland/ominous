# Proposal

## Why

Every update of Ominous since 0.4.0 has waited for a maintainer's review on the marketplace. The
marketplace's security baseline reads the file name `tools/setup-dev.sh` as an installer: its
check matches `(^|[-_])(install|installer|setup|uninstall)([-_.]|$)` against the file's name only
(`installerEvidence`, scripts/security-baseline-analysis.mjs, marketplace 9b61b0e). The script
installs nothing on the system. It fetches one pinned development tool into a folder of the
checkout that git ignores. Its name should say what it does, without hiding it from the scan or
from the maintainer.

The reviewers of past changes keep writing the same throwaway scripts. Over 154 review sessions,
from 2026-11-21 to 2026-12-25, the commands they ran show these needs:
- 22 sessions built a different list of "unit tests that write nothing" by hand, because no
  documented command writes nothing. `tests/run.sh` appends to `tests/results.log`, two test
  files write in a temporary folder, and a third runs `git`.
- 4 sessions copied the `Logic.js` loader to compare a function's old and new behavior at a git
  revision; 7 more read old functions with `git show HEAD:Logic.js`.
- About 7 art reviews looped over every frame to compare a whole theme with a revision, because
  `grid-inspect diff --ref` takes one frame.

The full release audit of 0.5.0 left three nits, parked until now:
- no unit test pins the card's browser launch;
- the "never a title" test covers `Logic.statusSnapshot`, not the `status` object that
  `Service.qml` builds;
- the security map's table of shipped files lacks the `quiet` source for two files.

## What Changes

- **The fetch script gets a name that says what it does.**
  - `tools/setup-dev.sh` becomes `tools/fetch-dev-extras.sh` with `git mv`. The content stays the
    same except the usage line.
  - The mise task `setup` becomes `fetch-dev-extras`, with no alias.
  - The script stays in `tools/` with its `.sh` extension, so the marketplace still scans its
    content with every other rule.
  - The docs, the `.gitignore` comment and the `ominous-theme` skill follow the new names.
- **`tests/live.sh --dry-run`.** It prints the plan and exits before any IPC call, backup,
  restart or keystroke. The plan names the blocks that would run, whether `refresh` and `keys`
  are on and why, whether the shell would restart, and the user files that would be backed up
  and restored. A unit test checks the `--only` parsing through it, without the session.
  `tests/run.sh` refuses `--dry-run`, so `results.log` never records a run that did not happen.
- **The unit tests with no writes, in one command.**
  - `tests/run.sh --no-writes` runs every unit test file that writes nothing, plus the art check.
    It runs no live check and no lint, and writes no `results.log` line and no temporary file.
  - It names the test files it skipped.
  - The files that write are declared in one place, and an invariant test keeps that list true.
- **`Logic.js` at a git revision.** `tools/logic.mjs` gains a function that loads `Logic.js` as
  it was at a revision. The tests and tools keep using the working tree. Reading a file at a
  revision, with its checks, moves there from `tools/grid-inspect.mjs`, so both tools share it.
- **The audit nits of 0.5.0.**
  - A test pins `execDetached(["omarchy-launch-browser", root.url])` in `Alert.qml`.
  - A test pins that `Service.qml`'s `statusObject()` passes the agenda only through
    `Logic.statusSnapshot` and reads no title.
  - The security map's table of shipped files names "OmaCal agenda: `quiet`" for `Alert.qml` and
    `BarWidget.qml`, and the "Held by" cells of the two rows those tests hold name them.
- **A whole theme against a revision (last group; it moves to a later release if this change
  grows too big).** `tools/grid-inspect.mjs diff <theme> --ref <rev>`, given no phase, prints a
  summary per phase: frame counts, the frames that changed and how many cells each, and the
  phase's other fields that changed. Then it prints the palette changes and the other top-level
  keys that changed.
- **Docs.** `docs/contributing/development.md` covers each item. "Checks" also says what
  `--check` and `--dry-run` each mean in this repository.

Not in this change:
- A script that lists the code's sensitive points (programs run, files read, IPC verbs) for
  security reviews and the release audit. The audit's Inventory judges what a line does, not its
  form, and a list built by form could pass for a complete one (design, "Decisions").
- Any other `--dry-run`: the other scripts with effects either always do the same thing or already
  have a way to see the result first (design, "Decisions").

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This change touches tools, tests, contributor docs and an agent skill. The plugin's
behavior does not change (`skip_specs: true`). No spec names the fetch script, the mise task,
`tests/live.sh`, `tests/run.sh`, `tools/logic.mjs` or `tools/grid-inspect.mjs`. The new tests pin
existing requirements: the browser launch of untrusted-input, and "Status reports mode and
themes" of alert-themes ("SHALL still never print meeting titles").

## Impact

- Renamed: `tools/setup-dev.sh` to `tools/fetch-dev-extras.sh`.
- New: `tests/scripts.test.mjs`, the tests that run a program.
- Edited:
  - `mise.toml`, `.gitignore`;
  - `tests/live.sh`, `tests/run.sh`, `tests/style.test.mjs`, `tests/tools.test.mjs` and
    `tests/grid-inspect.test.mjs`;
  - `tools/logic.mjs`, `tools/grid-inspect.mjs`;
  - `docs/contributing/development.md`, `docs/contributing/security.md`;
  - `.claude/skills/ominous-theme/SKILL.md` and `.claude/skills/ominous-theme/inspect.md`.
- Project rules touched: `docs/contributing/security.md` holds the security map. This change adds
  a source name to two lines of its file table, as that table's own rule asks ("A file that starts
  handling another source updates its line in the same change"). It also names the new tests in
  the "Held by" cells of the rows "OmaCal agenda: link" and "OmaCal agenda: title and link". No
  rule is added or changed.
- No shipped file changes: `Logic.js`, the QML, the themes and `manifest.json` stay as they are.
  The change edits files under `tests/` and `tools/`, so step 2.5 of the `ominous-release` skill
  sets the release audit's level as usual.
- Marketplace: once released, the baseline should find no `installer` capability. The 0.6.0
  [Verify] request names the rename openly, with a link to #19760, where the script was reviewed
  under its old name.
- `mise run setup` stops working; the new command is `mise run fetch-dev-extras`.
- Nothing goes to the changelog: no user-visible change.
