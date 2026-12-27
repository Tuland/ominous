# Proposal

## Why

The next two changes of 0.6.0 rework the logic and the logs, and then move the card's text out
of QML for translations. Before that work starts, the project needs three things. The rules it
must follow should be written. The lessons it has already paid for should be at hand when code
is written. And the code-quality research that found this work should be something an agent can
repeat. Today none of these exist in the repository:

- **Three rules are missing from the "Design" section.** A research round on the shipped code
  (2026-12-27, two readers in separate contexts, results merged and checked on the files) found
  three recurring problems:
  - closed sets of strings compared as loose strings (`d.action`, `d.reason`, `notice.kind`,
    typed `string` in 22 places);
  - user-visible text built in QML (the card's headline, time line and key hint in
    `Alert.qml`);
  - log lines written on every poll, or holding values read from outside (an agenda read error
    logged every 60 s; refused config values, calendar names among them, written to the
    journal).
- **The lessons live in 54 archived changes.** An inventory of their Review notes and of the
  two quality reports found 39 code-design lessons. In each one, code written in a change was
  later found wrong or weaker, and a better form was adopted. Most of them recurred: the
  watched state files in 4 changes, the input guard in 4, size caps in 4, and decisions taken
  out of QML in 6. Most are written nowhere, or only as facts in the security map, never as a
  recipe. The `ominous-design` skill holds six of them.
- **The research round was done by hand.** It measured the code, briefed two independent
  readers, merged and checked their findings, and kept a list of what was rejected and why. No
  versioned file records how to do this again, or the rejected list, which exists only in a
  git-ignored draft.
- **The measurements were throwaway scripts.** They were function sizes, literal string
  comparisons and repeated numbers.
- **`tests/live.sh --restart` failed twice on 2026-12-27** with "shell not reachable", right
  after the service had answered `ready: true`. A rerun passed both times. The journal shows
  why. Once Ominous is ready, the shell still compiles the other plugins' panels and bar
  widgets for about 2 s, and an IPC call that lands in that stall misses `omarchy-shell`'s
  default 2 s timeout.

## What Changes

- **Three rules in "Design"** (`docs/contributing/development.md`), graded like the others:
  - a closed set of strings is one list with a literal-union type, and code compares through
    it, never through loose string literals;
  - QML builds no user-visible text: the words and lines a user reads come from `logic/`;
  - a log line is written when something changes, never on every poll or tick, and names keys,
    ids and fixed words, never a value read from outside.

  They apply to what a diff adds. The existing code that breaks them is the work of the next two
  changes. One small exception: an invariant test ties `Mode` to `MODES` and `Phase` to
  `PHASES`, so the rule's own example follows it. The "Signals" line about a function far above its file's usual size points to the
  new metrics tool.
- **`ominous-design` grows a reference of patterns.**
  - Its trigger widens to any writing of `logic/` or QML.
  - The new `.claude/skills/ominous-design/patterns.md` holds all 39 lessons, grouped by theme.
    Each lesson gives what the code did first, what was better, the recipe, and the archived
    change it came from. A lesson already written in "Design" gets one line that points there.
    The six techniques now in `SKILL.md` move into it.
  - `SKILL.md` gets a short index from what is being written to the section to read, and asks
    to read only those sections.
- **A new skill, `ominous-refactor`.** It is a guided code-quality round, run when asked or
  proposed before a change that touches many files, never on a schedule:
  1. measure;
  2. brief two readers in separate contexts with the same neutral brief;
  3. merge their findings and check each one on the files;
  4. scope the work as rules, principles and constraints;
  5. open an OpenSpec change.

  It keeps the list of what was rejected, with the condition that would reopen each item.
  `CLAUDE.md` points to it.
- **`tools/code-metrics.mjs`.** A read-only tool that prints, for `logic/` and the QML files:
  - function sizes against their file's median;
  - string literals compared with `===`, `!==`, `==`, `!=` or `case`;
  - number literals repeated across files.

  A unit test covers it on fixed input.
- **The restart flake.**
  - `tests/live.sh` gives `omarchy-shell` a 10 s IPC timeout for the whole run (unless the
    caller sets one), with no retry of any call.
  - A failed reachability check adds `omarchy-shell`'s own one-line message to its
    diagnostics.
  - `tests/run.sh` keeps the `INFO restart: ready after N s` line in `tests/results.log`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This change touches docs for contributors, agent skills, a development tool and the test
scripts. No behavior, config key, command or packaging changes, so `.openspec.yaml` sets
`skip_specs: true`, and `CHANGELOG.md` gets no entry.

## Impact

- `docs/contributing/development.md`:
  - the "Design" section, which holds project rules: three rules and a pointer in "Signals";
  - "Layout": the new tool and the new skill;
  - "Checks": the restart paragraph.
- `CLAUDE.md`, which holds project rules: one line that points to `ominous-refactor`.
- `.claude/skills/ominous-design/SKILL.md` (trigger, index, the techniques moved out) and the new
  `patterns.md`.
- The new `.claude/skills/ominous-refactor/SKILL.md`.
- The new `tools/code-metrics.mjs` and `tests/code-metrics.test.mjs`. `tests/docs.test.mjs`
  lists the new skill and gets the new anchors and path checks. `tests/style.test.mjs` gets the
  `Mode`/`Phase` invariant.
- `tests/live.sh` and `tests/run.sh`.
- Shipped files, specs and the marketplace package do not change.
