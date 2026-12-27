# Design

## Context

See proposal.md, "Why", for the motivation. The facts that shape the approach:

- The "Design" section of `docs/contributing/development.md` has three strong rules (a should-fix
  in the Review), a grading for copies, signals (nits), and the architecture. Its rules apply to
  what a diff adds: a copy in code the diff does not touch is at most a nit. The section is a
  project-rule file.
- The literal-union types the new rule asks for already exist for two sets: `Mode`
  (`logic/config.mjs:110`, beside `MODES` at :107) and `Phase` (`logic/themes.mjs:22`, beside
  `PHASES` at :12). The research found 22 places where a closed set is still typed `string`.
- The panel's labels already come from `logic/panel.mjs`. The card's words are still built in
  `Alert.qml`, and change 3 of 0.6.0 moves them.
- A journal line built in `logic/` already exists: `closingLogLine` in `logic/card.mjs`. It
  holds a checked event id and a fixed word, once per event. The security map
  (`docs/contributing/security.md`) records what the journal holds today, as facts.
- `.claude/skills/ominous-design/SKILL.md` (48 lines) is loaded whenever its trigger matches. Its
  "Techniques learned in change A" section holds six lessons.
- `tests/docs.test.mjs` has two guards that this change uses:
  - every `ominous-*` skill's `SKILL.md` names only repo paths that exist;
  - "one home per rule" keeps a distinctive phrase of a rule in one file only.
- The lesson inventory (39 rows, 9 themes) was made during the explore of this change. A
  separate reader went through every archived `tasks.md` that holds code findings, the
  design files around them, and the two quality reports. It is kept in
  `drafts/lesson-inventory-2026-12-27.md`, which git ignores; the lessons reach the repository
  only through `patterns.md`. Apply re-reads every precedent it cites.
- The restart flake, as measured (reopen only with a new measurement):
  - The failing run's line in `tests/results.log` (2026-12-27 12:18:41) reads:
    `restart 5.0 s exit 0; status after 5.3 s; ready after 5.3 s; status read ok: yes`.
  - The journal of the same run:
    - the new shell starts at 12:18:34.15;
    - `status` answers `ready: true` at about 12:18:38.3;
    - the audio panel compiles at 12:18:39.52;
    - five other plugins' IPC handlers register from 12:18:40.02 to 40.36;
    - a `QLocalSocket::PeerClosedError` follows at 12:18:40.59, which is the client killed by
      `omarchy-shell`'s timeout (`/usr/bin/omarchy-shell:86`, default `2s`).
  - The 10:23 failure shows the same sequence.
  - The passing rerun shows it too, but before `ready`, where the readiness loop tolerates a
    failed read.
  - The shell loads services first, then panels and bar widgets (`shell.qml:1170-1183`), and
    `Bar.drawn()` is true once one widget has a size (`Bar.qml:1866-1869`). So neither Ominous's
    `ready` nor `desktopReady` covers the stall.
  - A second reader in a separate context reached the same cause from these measurements alone.

## Goals / Non-Goals

**Goals:**
- The three rules are graded like the existing strong rules from the next diff on.
- `patterns.md` holds every lesson of the inventory, findable by what is being written. It
  states no rule of its own.
- `ominous-refactor` lets an agent repeat the research round without the git-ignored drafts.
- The live checks survive the post-restart stall without retrying a call that changes state.

**Non-Goals:**
- Fixing the existing code that breaks the new rules. The logic and logs belong to change 2, the
  card's text to change 3.
- Updating the security map's journal row: it records facts, and the facts change in change 2.
- A debug log level or a logging category: change 2 decides it after a measurement.
- A second research round over `tools/` and `tests/`. It is planned as the first use of
  `ominous-refactor` after 0.6.0.
- The same timeout in `tools/shoot-*.sh`, `make-preview.sh`, `make-doc-images.sh`,
  `capture.sh` and `tests/theme-check.sh`: they never restart the shell just before their
  calls.

## Decisions

### 1. The three rules are strong rules, graded on what a diff adds

They go under "Strong rules", after the three already there. Each one names a home or an example
that exists in the code, like the others:

- **A closed set of strings is one list with a literal-union type.**
  - The list is written once, for example `MODES`.
  - The type of its values is a literal union that `tsc` checks (`Mode`). The type comes from
    the list or is tied to it by an invariant test.
  - Code compares a value through the list or the typed value, never against a loose string
    literal written somewhere else.
  - A table keyed by the set already falls under the invariant-test rule.
  - An expected value written in a test is not a loose literal, as "Grading a copy" already
    says.
  - How to derive the type (a const list or a test) is left to the change that applies it, so
    the rule names both.
  - Today `Mode` and `Phase` repeat the strings of `MODES` and `PHASES`, and no test ties them.
    This change adds that invariant test (it reads the typedef line from the source and compares
    it with the list), so the cited example follows the rule it illustrates.
- **QML builds no user-visible text.**
  - Words, sentences, the joining of fields into a line, and number or time formats meant to be
    read come from a function in `logic/`, as the panel's labels do. QML only places them.
  - Icon names, layout values and ids are not user text.
  - It also prepares the translations: one place per string.
- **A log line is written when something changes, never on every poll or tick.**
  - It names keys, ids and fixed words, never a value read from outside (calendar data, config
    or file contents).
  - The line is built by a function in `logic/` with a unit test, as `closingLogLine` is.
  - A key means a config or command key name, quoted with `Logic.quoted` when it comes from
    outside, as the unknown keys of `ominous.json` are logged today. A refused value is file
    contents.
  - The journal breaks this rule in two known places: `Service.qml:167` logs the refused config
    values (`r.ignored`), and `Service.qml:178` the refused override values
    (`root.overrides.ignored`), calendar names among them. Change 2 fixes both. Until then, only a
    diff that touches one of those lines is graded.
  - `security.md` stays as it is. Its journal row covers the agenda data and is narrower than
    the rule (only a quoted id and fixed words), and its config rows say nothing about the
    journal, so the two texts never grade one line differently.

The "Signals" line "a function far above the file's usual size" points to
`tools/code-metrics.mjs` for the number. "QML that decides" stays a signal, with "other than
user-visible text, a strong rule above" added, so one line is never graded twice. "Architecture"
keeps its glue rule as it is: the new QML text rule is its graded form, and Architecture does
not repeat it.

Alternatives:
- **Signals (nits) instead of strong rules.** Rejected: the research found each problem in many
  places, and two of them reach the journal or the translations. A nit would not stop a new
  copy.
- **The log rule in `security.md`.** Rejected: the map records what the journal holds today,
  and today it holds refused values. Writing the rule there would contradict the facts beside
  it until change 2. "Design" holds the rule for code; the map keeps the facts.

"One home per rule" in `tests/docs.test.mjs` gets one anchor per new rule, with
`docs/contributing/development.md` as the home. This keeps `patterns.md` and the skills from
restating them.

### 2. `patterns.md`: themes, a fixed entry and a pointer for each rule already written

The file is `.claude/skills/ominous-design/patterns.md`. It opens with one line: the rules are
in "Design", this file only says how lessons were applied.

- **Sections**, one `##` per theme of the inventory:
  1. Untrusted input
  2. Logs
  3. QML glue
  4. State files
  5. Child processes
  6. Data shapes and one rule
  7. Tests
  8. Live checks
  9. Time

  A section is split in two if it passes about 800 words, so one read stays small.
- **An entry** is a `###` title and four labelled lines, with no prose around them:

  ```
  ### <short name>
  - Did: <what the code did first>
  - Better: <what was adopted>
  - Recipe: <the steps or the form to write>
  - Precedent: <archive folder names, or the open change's folder>, n = <changes where it came up>
  - Checked by: <test file>, "<test title>"   (only when an automated check exists)
  ```

  A lesson already written in "Design" or `security.md` keeps its `###` title with a `- In:`
  line in place of Did/Better/Recipe, naming the section, and its Precedent line. It repeats
  none of the rule's conditions.

  **Severity comes from where the rule lives, never from this file.** A recipe on its own is
  guidance and never a finding. The `- In:` line names the rule's home, and so its grade (for
  example a "Design" strong rule is a should-fix). The `- Checked by:` line says that breaking the
  lesson fails the unit tests. It is a fact about the suite, not a copy of a rule. Many lessons
  already have such a check: the input guard, the watched files, the callbacks of a destroyed
  instance, the journal, and the panel's own strings. So an agent can see at once which mistakes
  the tests stop and which only a review can catch.
- **The six techniques** of `SKILL.md` move into their themes (Untrusted input, Data shapes,
  Tests) as entries. `SKILL.md` keeps its steps and its precedent line.
- **The index** in `SKILL.md` maps what is being written to the sections to read. Examples:
  - input from the agenda, a file or IPC goes to "Untrusted input";
  - a `FileView` or a state file goes to "State files";
  - a `Process` goes to "Child processes".

  One sentence asks to read only those sections. The skill's description widens its trigger to
  writing or changing `logic/` or the QML files.
- **The precedents are archive folder names**, such as `2026-12-19-rules-in-one-place`, not
  full paths: fewer tokens, and still findable with one `ls`. A change not archived yet (this
  one, for its own restart lesson) is cited by its folder under `openspec/changes/`, and renamed
  to its archive folder when it is archived. A docs test checks that every precedent names a
  folder that exists, archived or open.

Alternatives:
- **Only the lessons seen in two changes or more.** Rejected by the user after a discussion. A
  recurrence count says little about cost. Single cases such as a quadratic regex (a ReDoS
  class) or QML's missing argument checks generalize well.
- **One file per theme.** Rejected: more files for the same saving as reading by section.
- **Compressed wording to save tokens.** Rejected: it is a versioned file for contributors, and
  compressed text is misread. The whole file is about 3,000 words; one section is a few hundred.

`tests/docs.test.mjs` "names only files that exist" extends from `SKILL.md` to every `.md` file
of an `ominous-*` skill folder. A second check: every token shaped like an archive folder name
(a date, then a kebab-case name) in those files names a folder under
`openspec/changes/archive/`.

### 3. `ominous-refactor`: the round as steps, plus the rejected list

The skill is `.claude/skills/ominous-refactor/SKILL.md`. It describes the readers by role only
(two readers in separate contexts) and names no person or method author.

- **When it runs.** The user asks for a refactor or a code-quality audit, or the agent proposes
  it before a change that touches many files and the user decides. Never on a schedule. One
  round covers one area: the shipped code, or `tools/` and `tests/`.
- **Steps:**
  1. **Measure** with `tools/code-metrics.mjs` and `git grep` counts. Only measurements go in the
     brief as settled facts.
  2. **Brief** two readers in separate contexts with the same neutral brief:
     - the scope;
     - read-only rules;
     - the project's constraints, which are "Design", the APIs not allowed in `security.md`,
       and no runtime generation of names (typed IPC functions, `tsc`, and the release audit's
       literal-name lookups);
     - four lenses, described by their content:
       - the simplest design that passes the tests;
       - code smells by name;
       - conventions and declarative tables with literal keys within those constraints;
       - where a log line on a change would have shortened a past debugging, and what must
         never be logged;
     - an answer table: rule, place, reason, cost, risk.

     The agent's own findings stay out of the brief.
  3. **Merge** into one table by area. Each row says who found it and where the readers
     disagree. The agent's own findings join here as a third source. Each row is checked on the
     files, and what does not hold is dropped with its reason.
  4. **Check the rejected list.** An item comes back only when its condition is met.
  5. **Scope with the user.** The resulting change names only rules, principles and
     constraints, and it is placed before the change it makes easier.
  6. **Open the OpenSpec change** or changes. The last task of the last one adds its lessons to
     `patterns.md`.
- **The rejected list**, each item with its condition:
  - the settings panel's controls as one Repeater per control kind: never in that shape. Only
    when a new control kind is added, keep the row Repeater with a 0/1 Repeater per kind inside
    each row;
  - the three multi-select menus as one component: its own change, after a live
    characterization of the three menus. Only the close protocol is shared, and the save
    policies stay in the rows;
  - the state-file blocks as one component: never. The save functions differ (two skip
    unchanged text, two do not), and the style test reads the blocks in place;
  - the config declaration carrying its check's name: rejected, a schema-driven checker
    ("Design", "Avoid");
  - the theme pick's ok/loading/invalid loop as a table: rejected, it reads as the documented
    precedence;
  - a table of row builders for the panel model: rejected. Extracting helpers is allowed; the
    switch stays;
  - kept as they are, by both readers or by project rules:
    - one IPC function per verb and the `command()` switch;
    - `checkConfig` written by hand;
    - `ReadGate` and `isOwnEcho`;
    - `safeUrl` and `joinTarget`;
    - the character-level parsers;
    - `calendarFollow` and `followShown`;
    - `STRATEGY_GROUPS`;
    - `guard()` as the first line of every `cmd*`.

`CLAUDE.md` gets one line under "Rules", next to the reviews line. It says when the round runs
and points to the skill. "When a review or an audit runs" is a project rule.

"One home per rule" gets one anchor for the rejected list, with the skill as its home.

Alternative: **keep the rejected list in the drafts.** Rejected: the drafts are git-ignored and
may be wiped, and the next round would re-propose the same items.

### 4. `tools/code-metrics.mjs`: a blanking scanner, no parser

- **Input:** `logic/*.mjs`, the root `*.qml` and `components/*.qml`, or the files given as
  arguments.
- **How it reads:** one pass blanks comments, string and template literals and regex literals,
  keeping line breaks, so line numbers stay right. The three measures read that text:
  - **Function sizes:**
    - Each function written with the `function` keyword, named or not (`logic/` has many
      unnamed ones in tables and callbacks; they are reported as `(anonymous)` with their
      line), gets the lines from its opening brace to the matching closing brace, wherever
      that brace sits after the parameter list (a typed QML signature may put it on the next
      line). Each file gets its median.
    - Listed: functions of at least 20 lines and at least 3 times their file's median, largest
      first.
    - The two thresholds are named constants.
  - **Literal comparisons:** from a pass that blanks comments only, it counts a string literal
    after or before `===`, `!==`, `==` or `!=`, and after `case`. The output gives each literal
    with its count and files, largest first, and a total per file.
  - **Repeated numbers:** numeric literals other than 0, 1 and 2 that appear in at least 3
    places, with their count and files.
- **Output:** three plain-text sections.
- **Exit status:** 0; 1 for a file that cannot be read; 2 for bad usage.
- **Effects:** it writes nothing, runs no other program and uses no network.
- **For the test:** it exports `scanText(text)`, `report(files)` and `main(argv, out)`, which
  returns the exit status and prints through `out`. It calls `main` itself only when run
  directly. The file is executable, as `tools/grid-inspect.mjs` is.

Arrow functions are not measured, and the regex-literal detection is a heuristic (a `/` after an
operator or an opening bracket). The header comment says both. The tool is for measuring, not a
check, and nothing fails on its numbers.

`tests/code-metrics.test.mjs` runs it on fixed text:
- a function of a known length, and an unnamed one;
- a QML function whose brace is on the next line;
- a comparison and a number inside a comment, a string, a template or a regex literal, which
  must not count;
- `==` and `!=` as well as `===` and `!==`, a reversed comparison, and a `case` label;
- a repeated number below and above the threshold;
- `main` returning 2 for bad usage and 1 for a file that does not exist.

It calls `main` in process and starts no child, because `tests/run.sh --no-writes` runs under
node's permission model, which refuses child processes. It writes nothing, so it is not in
`WRITING_TESTS`.

Alternatives:
- **A real parser.** Rejected: `tsc` 7 has no JavaScript API to call, and acorn would be a new
  dependency for a measuring aid.
- **Flagging in the Review automatically.** Rejected: "Signals" asks for judgment, and a size
  alone is a nit.

### 5. The restart flake: one timeout for the whole run, no retry

- **The timeout.** `tests/live.sh` sets
  `export OMARCHY_SHELL_IPC_TIMEOUT="${OMARCHY_SHELL_IPC_TIMEOUT:-10s}"` after the option
  parsing. Every `omarchy-shell` call of the run then waits up to 10 s for the reply:
  - the reachability check;
  - the hold and demo reads after the restart;
  - the first block's `jsonget`, `preview` and `hide`.

  A caller's own value wins. `--dry-run` still exits before any IPC.
- **The diagnostics.** `status_ok` stops discarding stderr (today `>/dev/null 2>&1`,
  `live.sh:118`). It keeps the last stderr line of `omarchy-shell`, cut to 200 characters.
  Everything `omarchy-shell` writes to stderr comes from its `fail()`, and none of it is a shell
  log:
  - its fixed messages: "is not responding", "is not running", "is not ready", "OMARCHY_PATH is
    not set", and the config path;
  - `qs ipc`'s fixed answers, such as "Target not found.".

  `qs ipc`'s own stderr is discarded (`/usr/bin/omarchy-shell:114`), and socat's is captured
  into the reply (`:86`). When the reachability check fails, that line is added to
  `restart_diag` as `ipc: <line>`.
- **The ready time.** `tests/run.sh` adds the `INFO restart: ready after N s` line of the run,
  when there is one, to the live column of its `tests/results.log` line. Passing runs then keep
  the ready time that the baseline of 2026-12-25 had to copy by hand. No file parses that
  column.

Alternatives (the second reader agreed with the pick after a second round):
- **Retrying `status_ok` and the hold/demo reads until a deadline.** Rejected: replies land in
  gaps between stalls. The failing run's `status` and its two reads answered at 12:18:38.3, and
  then the shell stalled. After a successful retry, the next calls are still one-shot with 2 s.
  Those are `hide` (`omarchy-shell -q`, which exits 0 silently on a timeout) and the first
  block's `preview`, and a call that changes state cannot be retried.
- **Waiting for the shell to be quiet** (several fast pings in a row): a guess about a stall
  the shell does not announce.
- **A fixed sleep after the restart:** it slows every run, and a slower machine still fails.
- **`desktopReady`:** `omarchy restart shell` already waits for it, and it is true before the
  widgets finish.
- **Keeping three nits the second reader raised:**
  - reordering the abort at `live.sh:284` before the restart checks;
  - keeping `omarchy restart shell`'s stderr;
  - adding `pipefail` to `jsonget`.

  None of them would have changed this failure.

## Risks / Trade-offs

- [A hung shell now fails slowly: about 11 s a call (`timeout --kill-after=1s`). `wait_for`
  multiplies that when its predicate calls IPC, so the `--refresh` wait (`wait_for 450`) could
  take over an hour, and `cleanup`'s three calls delay the restore by about 33 s.] → A hung
  shell already fails the run. The restore still runs after those calls. The trade is written
  in the "Checks" paragraph, so a slow failure is understood.
- [A stall longer than 10 s would bring the flake back.] → The measured stalls are about 2 s,
  and the diagnostics now name the IPC message, so a new failure shows its cause at once.
- [A caller who already exports `OMARCHY_SHELL_IPC_TIMEOUT=2s` keeps the flake.] → The caller's
  value wins on purpose. The "Checks" paragraph names the variable.
- [`hide` runs `omarchy-shell -q`, which exits 0 on a timeout.] → The longer timeout makes that
  rarer but does not change it. Inside a check, `hide` is followed by
  `wait_for 15 overlay_closed` as the check's result (for example `live.sh:336`), so a card left
  open fails that check. The `hide` before the first block (`live.sh:304`) is not checked: a
  known gap this change leaves as it is.
- [The new rules contradict existing code until changes 2 and 3.] → The grading counts only
  what a diff adds. The rules name the existing homes and examples, and the plan of 0.6.0
  schedules the rest.
- [`patterns.md` could become a second home for rules.] → Each lesson already written in
  "Design" or `security.md` is a pointer only, and the one-home anchors fail if a rule's phrase
  is copied there.
- [The lesson inventory came from a reader in another context and could cite wrongly.] → Apply
  checks every precedent on its archived `tasks.md` or `design.md` before writing the entry. The
  docs test then checks that every folder name exists.
- [A heuristic scanner miscounts on unusual code.] → It is a measuring aid, never a gate. Its
  limits are in its header, and the test pins the cases it must get right.

## Migration Plan

Nothing to migrate. No shipped file changes. The live-check change takes effect on the next run.
To roll back, revert the commit.
