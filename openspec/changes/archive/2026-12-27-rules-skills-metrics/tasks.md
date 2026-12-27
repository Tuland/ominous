# Tasks

## 1. Three rules in "Design"

- [x] 1.1 Write the three rules under "Strong rules" in `docs/contributing/development.md`,
  after the three already there, as design Decision 1 words them:
  - a closed set of strings is one list with a literal-union type (example: `MODES` and `Mode`
    in `logic/config.mjs`);
  - QML builds no user-visible text (example: the panel's labels from `logic/panel.mjs`);
  - a log line on a change only, with keys, ids and fixed words (example: `closingLogLine` in
    `logic/card.mjs`).

  Each rule names a home or an example that exists. The closed-set rule says that an expected
  value in a test is not a loose literal. The log rule says what a key is and names the known
  breaks at `Service.qml:167` and `:178` (change 2). "Signals" gets the pointer to the metrics tool in 4.3,
  and "QML that decides" gets "other than user-visible text, a strong rule above" here.
  "Architecture" and `security.md` stay as they are.

  Verify: every name a rule cites exists (`git grep -n` for each); the docs tests in
  `tests/docs.test.mjs` pass. The rule text itself is checked by the anchors of 1.3 and by the
  Review.
- [x] 1.2 Tie `Mode` to `MODES` and `Phase` to `PHASES`. Add an invariant test in
  `tests/style.test.mjs`, under "lists written by hand that must not fall behind": it reads the
  `@typedef {...} Mode` and `Phase` lines from `logic/config.mjs` and `logic/themes.mjs` and
  compares their strings, in order, with `L.MODES` and `L.PHASES`. Prove it by a break: add a
  string to the typedef, see it fail, restore it.

  Verify: `mise exec -- node --test tests/style.test.mjs` passes after the restore.

  Done: a third string in `Mode` and a swapped order in `Phase` each failed their test;
  restored, 353/353.
- [x] 1.3 Add one anchor per new rule to "one home per rule" in `tests/docs.test.mjs`, with
  `docs/contributing/development.md` as the home. Each anchor is a distinctive phrase of the
  rule's conditions. Prove each anchor by a break: copy the phrase into
  `.claude/skills/ominous-design/SKILL.md`, see the test fail, remove it, see it pass.

  Verify: `mise exec -- node --test tests/docs.test.mjs` passes after each restore; write the
  three anchors here.

  Done: "never against a loose string literal", "Icon names, layout values and ids are not user
  text", "never on every poll or tick". Each one copied into the skill failed its own test only;
  restored, 44/44.

## 2. `patterns.md` in `ominous-design`

- [x] 2.1 Check every precedent of the inventory (`drafts/lesson-inventory-2026-12-27.md`, 39
  lessons) on its archived `tasks.md` or `design.md`:
  - the task id or the passage exists;
  - it says what the lesson says.

  A lesson that does not hold is dropped or corrected. The task lists each drop or correction.

  Verify: the list of checked lessons, with the outcome of each, written here.

  Done: three readers in separate contexts checked every citation (task id or passage, and what
  it says), then the corrections were checked on the files. Every folder exists; none of the 39
  lessons is dropped. Outcome by lesson (inventory numbers):
  - holds as written: 4, 6, 7, 10, 14, 15, 16, 24, 25, 27, 28, 30, 32, 33, 35, 36, 38;
  - corrected wording or citation, the lesson holds:
    - 1: only a `null` row threw; the start bound is `isDateMs` (a number in (0, 8.64e15]);
    - 2: `toString` as a kind or verb was guarded from the start, not a defect;
    - 3: file caps count characters and `overrides.json` had one from the start; `head -c` is in
      11-22 task 2.2;
    - 5: one style test per QML file covers all four elements;
    - 8: the defect was the missing ranges, captions and frame cap (10-08); new fields were
      checked from the start; the two-policies source is 12-19 design;
    - 9: the closing line was in Logic already; the defect was any `notice.kind` and an
      unchecked id; the refusal line is still composed in `Service.qml` from `Logic.quoted`;
    - 11: one citation (12-25) moved a tool script's payload into a node module, not QML;
    - 12, 18, 39: what was found was a planned or reviewed risk, not a shipped bug;
    - 13: 12-10 supports only the `followLook` part;
    - 17: "closing hold from any payload" was not a first form: the hold was only ever set for
      a payload the shell accepted;
    - 19: the field was `pinnedFrame`, fixed as `real` (`frameIndex` is still `int`);
    - 20: narrower: a change refused during a demo, rows rebuilt from the scene;
    - 21: the name was `export var DEMO_REFUSAL`;
    - 22: the passage is 12-12 design decision 3 and 12-20 design Context (the measurement);
    - 23: "back up before the trap" is 11-20 task 1.1;
    - 26: no command was built from a string; the defect was a launch with no test;
    - 29: "unknown notice read Removed" comes from the 12-19 quality review, not a task;
    - 31: `WRITING_TESTS` was written with its test (n = 3 for the first form);
    - 34: a skip by design (the shallow CI checkout) is allowed;
    - 37: the hold had its bound from the start; the defect was the closing-card gate.
- [x] 2.2 Write `.claude/skills/ominous-design/patterns.md` as design Decision 2 describes:
  - an opening line that says the rules live in "Design";
  - one `##` section per theme;
  - one `###` entry per lesson, with Did, Better, Recipe and Precedent. A lesson already written
    in "Design" or `security.md` has a `- In:` line in place of the first three;
  - the precedents as archive folder names (or the open change's folder, see design Decision 2),
    with n;
  - a `- Checked by:` line naming the test file and the test's title, only when an automated
    check exists for the lesson. Find them with `git grep -n` in `tests/`.

  Move the six techniques of `SKILL.md` ("Techniques learned in change A") into their themes.
  Add the restart lesson of this change to "Live checks".

  Verify:
  - every lesson of 2.1 that holds has an entry (count them);
  - `wc -w` per section, where a section over about 800 words is split;
  - the title of every test named in a `- Checked by:` line is found by `git grep -n -F` in
    that file;
  - the one-home tests still pass (no rule phrase copied).

  Done: 43 entries: the 39 lessons, the restart lesson, and three from the six techniques (two
  merged into "Lookups and maps keyed by outside names", two into "Two policies over one bound").
  Ten are `- In:` pointers. "QML glue" passed 800 words and is split in two (707 and 266); the
  largest section is "Untrusted input", 775. Every `Checked by:` title is found with
  `grep -F`; every code name cited exists. The one-home tests pass.
- [x] 2.3 Update `.claude/skills/ominous-design/SKILL.md`:
  - widen the description's trigger to writing or changing `logic/` or the QML files;
  - add the index from what is being written to the `patterns.md` sections, and the sentence
    that asks to read only those;
  - remove the moved techniques section;
  - keep the steps and the precedent line.

  The moved section held `tools/logic.mjs`, one of the five repo paths the docs test needs in
  every `SKILL.md`. The index names `docs/contributing/security.md` (the map, beside "Untrusted
  input") as a backticked path that the test's regex matches, so the count stays at five.

  Verify: `SKILL.md` stays under 60 lines; every section the index names exists in
  `patterns.md`; `mise exec -- node --test tests/docs.test.mjs` passes.

  Done: 50 lines; the ten sections exist; docs 46/46 at that point.
- [x] 2.4 Extend "names only files that exist" in `tests/docs.test.mjs` to every `.md` file of
  an `ominous-*` skill folder. The floor of at least five paths stays on `SKILL.md` only:
  `ominous-theme/inspect.md` names two and `checks.md` three. The other files must only name
  paths that exist. Add the check that every archive-folder-shaped name (a date, then
  a kebab-case name) in those files names a folder under `openspec/changes/archive/`. The current
  files were measured clean in the plan. Prove the new check by a break: a made-up folder name in
  `patterns.md` fails it.

  Verify: `mise exec -- node --test tests/docs.test.mjs` passes after the restore.

  Done: a new test per skill, "names only archived changes that exist". Breaks: a made-up
  folder (`2026-12-18-panel-demos`) in `patterns.md` failed it, and a missing test file in a
  `Checked by:` line failed "names only files that exist"; restored, 50/50. After the Review, a
  third test, "cites as precedents only change folders that exist": `rules-skill-metrics` in
  place of `rules-skills-metrics` failed it; restored, 54/54.

## 3. The `ominous-refactor` skill

- [x] 3.1 Write `.claude/skills/ominous-refactor/SKILL.md` as design Decision 3 describes:
  - when it runs (asked, or proposed before a change that touches many files; never on a
    schedule; one area per round);
  - the six steps. Step 1 measures with `git grep` counts here, and the metrics tool joins it
    in 4.3;
  - the neutral brief and its four lenses, described by content;
  - the merge and the check on the files;
  - scoping as rules, principles and constraints;
  - the OpenSpec change, whose last task adds lessons to `patterns.md`;
  - the rejected list with each item's condition.

  It names no reviewer tool, model or person, and at least five repo paths that exist.

  Verify: `git grep -n -i` over the new file for the names of reviewer tools and models finds
  nothing; the docs tests pass (the new folder is read by "names only files that exist").

  Done: the only match is the path `.claude/skills/ominous-design/patterns.md`; docs tests pass.
  The metrics tool is in step 1 already (it was written before this skill).
- [x] 3.2 Add `ominous-refactor` to the "exist" list of the skills test in
  `tests/docs.test.mjs`. Add one anchor for the rejected list to "one home per rule", with the
  skill as home, proven by a break as in 1.3. The phrase must not already appear in another
  contributor file (`git grep -n -F` first): "schema-driven checker", for one, is in "Design".

  Verify: `mise exec -- node --test tests/docs.test.mjs` passes after the restore.

  Done: anchor "a 0/1 Repeater per kind inside each row" (found nowhere else first); copied into
  `ominous-design/SKILL.md` it failed its own test only; restored, 46/46.
- [x] 3.3 Point to the skill:
  - one line in `CLAUDE.md` under "Rules", next to the reviews line: when the round runs, then
    the skill;
  - the skill row in "Layout" of `docs/contributing/development.md`.

  `CLAUDE.md` holds project rules: tell the user what the line says before writing it.

  Verify: the docs tests pass.

## 4. `tools/code-metrics.mjs`

- [x] 4.1 Write `tests/code-metrics.test.mjs` first, on fixed text (design Decision 4):
  - a function of known length, listed only above both thresholds, and an unnamed one;
  - a QML function with a typed signature whose brace is on the next line;
  - a string comparison and a number inside a comment, a string, a template or a regex
    literal, which do not count;
  - `==`, `!=`, `===` and `!==`, a reversed comparison (`"x" === v`), and a `case` label;
  - a repeated number below and above the threshold;
  - `main` returning 2 for bad usage and 1 for a file that does not exist, called in process
    (no child process: `--no-writes` refuses them).

  Verify: the test fails while the tool does not exist.

  Done: it failed with `ERR_MODULE_NOT_FOUND` before the tool existed.
- [x] 4.2 Write `tools/code-metrics.mjs`:
  - the blanking pass;
  - the three measures;
  - the default files;
  - functions with the `function` keyword, named or unnamed;
  - exit statuses 0, 1 and 2;
  - `scanText`, `report` and `main(argv, out)` exported, `main` called only when run directly;
  - a header comment with its limits (arrow functions not measured, the regex-literal
    heuristic);
  - the file executable, as `tools/grid-inspect.mjs` is.

  It writes nothing and runs no other program.

  Verify: `git ls-files -s tools/code-metrics.mjs` shows mode `100755` once it is staged;
  `mise exec -- node --test tests/code-metrics.test.mjs` passes;
  `mise exec -- tools/code-metrics.mjs` on the repository exits 0 and prints three sections;
  `tests/style.test.mjs` passes (doc comments on every function); `tools/lint.sh` passes.

  Done: mode `100755`; 11/11; exit 0 with three sections (exit 2 for `--x`, 1 for a missing
  file); style 364/364 with `tests/tools.test.mjs`; lint clean.
- [x] 4.3 Docs and pointers:
  - the tool row in "Layout";
  - the "Signals" line about a function far above its file's usual size points to the tool;
  - step 1 of `ominous-refactor` names it.

  Verify: the docs tests pass; `tests/run.sh --no-writes` runs the new test file (it writes
  nothing, so it is not in `WRITING_TESTS`).

  Done: docs 46/46; `--no-writes` 894/894, with the three suites of `tests/code-metrics.test.mjs`.

## 5. The restart flake

- [x] 5.1 In `tests/live.sh`, after the option parsing (design Decision 5):
  - `export OMARCHY_SHELL_IPC_TIMEOUT="${OMARCHY_SHELL_IPC_TIMEOUT:-10s}"`, with a comment that
    gives the reason (the shell stalls after `ready` while other plugins compile);
  - `status_ok` stops discarding stderr and keeps its last line, cut to 200 characters (all of
    it comes from `omarchy-shell`'s `fail()`, design Decision 5);
  - the reachability failure adds `ipc: <line>` to `restart_diag`;
  - no retry of any call.

  Verify:
  - `tests/live.sh --dry-run` prints the same plan as before;
  - `mise exec -- node --test tests/scripts.test.mjs` passes;
  - shellcheck is clean (`tools/lint.sh`);
  - reading the failure branch shows the `ipc:` field and that no shell log is copied.

  Done: `--dry-run` and `--dry-run --restart --only status,preview` print the same as at HEAD;
  scripts 14/14; shellcheck clean.
- [x] 5.2 In `tests/run.sh`, add the run's `INFO restart: ready after N s` line, when present, to
  the live column of the `tests/results.log` line.

  Verify: shellcheck is clean; reading `run.sh` shows the field added only when the `INFO`
  line exists, so a run without `--restart` writes the line as before. No live run here: the
  field shows in the runs of 5.4.
- [x] 5.3 Update the restart paragraph of "Checks" in `docs/contributing/development.md`:
  - the 10 s IPC timeout, the variable that sets it (`OMARCHY_SHELL_IPC_TIMEOUT`, a value the
    caller exports wins), and why;
  - the slow failure of a hung shell;
  - the `ipc:` field;
  - the ready time kept in `tests/results.log`.

  Verify: the docs tests pass.
- [x] 5.4 Three runs of `mise exec -- tests/run.sh --live --restart --only status,preview`.
  Before each, tell the user what it does: it restarts the shell, holds real alerts, opens a
  preview card, and backs up and restores the state files.

  Verify:
  - three `tests/results.log` lines, each with `ready after`;
  - after each run, `status` shows `holdSeconds` 0 and `demoSeconds` 0;
  - a failure goes to the user with its diagnostics before anything else changes.

  Write the three ready times here.

  Done: 16/16 each; ready after 5.5 s, 5.5 s and 5.3 s, each in its `tests/results.log` line;
  `holdSeconds` 0 and `demoSeconds` 0 after each.

## 6. Checks across the change

- [x] 6.1 `mise exec -- tests/run.sh --unit`, `mise exec -- tests/run.sh --no-writes` and one full
  `mise exec -- tests/run.sh --restart` (unit and live). Tell the user before the live run: it
  restarts the shell, holds real alerts, plays a demo with the panel open and the keyboard
  taken, and backs up and restores the state files.

  Verify: all pass; `status` shows `holdSeconds` 0 and `demoSeconds` 0 afterwards; the results
  are written here. `CHANGELOG.md` is untouched (nothing user-visible).

  Done: unit 1060/1060 (art and lint clean); `--no-writes` 900/900; full `--restart`: unit
  1060/1060, live 72/72, ready after 5.4 s; `holdSeconds` 0 and `demoSeconds` 0 afterwards;
  `CHANGELOG.md` untouched.

## 7. Review

- [x] 7.1 Code and security review of this change's diff (`git diff` plus untracked files), read
  against the proposal, the design, `docs/contributing/security.md` and the "Design" section of
  `docs/contributing/development.md`. Order:
  1. the three rules and their anchors;
  2. `patterns.md` against its precedents and the rules (pointers, never copies);
  3. `ominous-design` and `ominous-refactor`, and the `CLAUDE.md` line;
  4. `tools/code-metrics.mjs` and its test (no writes, no child process, no network);
  5. `tests/live.sh` and `tests/run.sh` (no retry of a call that changes state; the `ipc:` field
     holds only `omarchy-shell`'s own message).

  Also check that every new invariant and docs check was proven by a break.

  How it runs:
  - Two reviewers in separate contexts start together, one for code and one for security, with
    their re-check rounds. A blocker, or a fix that rewrites a large part, gets a fresh full
    round. No other code review of the same diff.
  - Fix what holds, and take decisions to the user.
  - Note here the outcome of every Design finding: fixed, closed by an argued exception, or
    decided by the user.

  Verify: neither verdict leaves a should-fix or a blocker; `mise exec -- tests/run.sh --unit`
  passes after the fixes.

  Done. Code review, three rounds:
  - round 1: 7 should-fix + 2 nits, all in `patterns.md`: two `In:` lines and one parenthesis
    repeated "Grading a copy" (Design, "Docs": fixed, pointers only); four `Checked by:` lines
    wider than their test (fixed: one removed, three annotated with what the test covers, one
    test added for the `isDateMs` bound); the undated precedent `rules-skills-metrics` (fixed: a
    new docs test, "cites as precedents only change folders that exist", proven by a break, and
    the rename at archive in the follow-up below);
  - round 2: all resolved; 2 new should-fix (design Decision 2 and task 2.2 still said archive
    names only; the new test's break not recorded) and 1 nit, fixed;
  - round 3: resolved, one nit in the design's entry template, fixed. Verdict: ready to archive.
  Design findings: all fixed, none closed by exception.
  Security review, two rounds: round 1, 1 should-fix: `tools/code-metrics.mjs` quadratic on
  hostile input (measured 262 s on 1 MiB); fixed with a line-start index, bracket pairs and
  quote pairs found in one pass, a "hostile input" test (under 5 s; 0.7 s measured), and the
  report on the repository byte-identical. Round 2: resolved; 2 nits accepted (nested templates
  past about 8000 levels overflow the stack; a `function` with no brace costs one `indexOf`
  each, 100000 in 2 s): a measuring aid run on the repository's own files. Verdict: ready.
  Reviewers only read; the watcher's hits (`command -v`, `readlink`, `cmp`, `wc`, `>/dev/null`,
  `--no-writes`) were checked by hand. Unit 1065/1065 after the fixes.

## Workflow follow-up

- Archive the change only on the user's explicit request, then read "When a release is worth it"
  in the `ominous-release` skill. The change is tooling and docs only: no release on its own.
- Change 2 of 0.6.0 (logic quality and logs) ends by adding its lessons to `patterns.md`.
- At the archive, rename the precedent `rules-skills-metrics` in `patterns.md` ("The shell's stall
  after ready") to its archive folder; "cites as precedents only change folders that exist"
  fails until then.
