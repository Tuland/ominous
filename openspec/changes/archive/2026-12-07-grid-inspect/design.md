# Design

## Context

See proposal.md, "Why". Each playful character exists twice: as text grids in
`tools/art/<theme>/<phase>.txt` (palette letters only), and as `themes/<theme>.json`, which
`tools/draw-themes.py` writes from the grids plus the palette, captions and timing it owns.
`tests/run.sh` runs `draw-themes.py --check`, so the two never differ in a checked tree.

Measured during the explore (2026-12-07):
- `draw-themes.py` is deterministic: its render, in memory, has the same SHA-256 under two hash
  seeds and as the files on disk (marine `158be1e767bb`, shiba `623b5609e32a`, boss
  `f0ff40a6f447`); `--check` writes nothing and takes 0.07 s.
- `draw-themes.py` cannot be imported cleanly: the hyphen needs `importlib`, and it reads the grids
  and calls `sys.exit` on an error at import time.
- `tsc` cannot check a Node tool without Node's types (`TS2591: Cannot find name 'node:fs'`), and
  `Logic.js` loaded through `vm.runInNewContext` is `{}` to it (`TS2339`).
- The shipped characters are 40x40 with 1, 12 and 34 frames for relaxed, tense and angry.
- `Logic.normalizeTheme` accepts any one-character palette key and any row characters; it drops
  the whole sprite when a frame breaks a rule (sizes, counts), keeping the rest of the theme.

## Goals / Non-Goals

**Goals:**
- One command answers each of the four questions reviewers and drawing sessions asked by hand,
  with output that carries its own evidence (row, column, letter, color).
- The tool sees a theme exactly as the card does, and never shows stale frames without saying so.
- It cannot change anything: safe to run inside a read-only review.

**Non-Goals:**
- No editing, no export, no image output: drafts and sheets stay with the drafting scripts and
  codixel.
- No reading of the `.txt` grids directly, and no change to `tools/draw-themes.py`.
- No type checking of Node tools with `tsc` (decision 5).
- No change to the reviewer brief in `CLAUDE.local.md` (a private file, outside the repository):
  pointing it at `inspect.md` is proposed to the user after the change.

## Decisions

### 1. Node, reading the theme files through `Logic.normalizeTheme`

`tools/grid-inspect.mjs` loads `Logic.js` with `vm.runInNewContext`, as `tools/make-config-docs.mjs`
and `tests/helpers.mjs` do, and reads a theme through `Logic.normalizeTheme`, so it sees what the
card sees. The repository root comes from the module's own location (`import.meta.url`), never
from the caller's working directory: `themes/`, `git` and `python3 tools/draw-themes.py` all run
against that root.

The theme argument is a shipped theme name (checked with `Logic.isThemeName`, read from
`themes/<name>.json`) or a path ending in `.json` (a user theme). Nothing else is accepted.

What the card would not show is reported, not shown:
- no sprite (`cols` is 0): exit 1 with "no sprite". This covers both `classic` (shipped without
  one) and a sprite `normalizeSprite` dropped; its return value does not say why, so the tool
  does not guess;
- a phase with no frames in an otherwise valid sprite: "no frames in <phase>", exit 2.

Alternatives: Python, reusing `read_grids` and the palettes of `draw-themes.py` (needs that script
refactored to be importable, and is a second reader that can disagree with the card); reading the
`.txt` grids (sees edits not yet rendered, but not user themes, and needs the palettes from
`draw-themes.py`). The theme files win: they are what ships, and the check below covers the gap.

### 2. A stale check on start, never a rebuild

When it reads a shipped theme from the working tree, the tool first runs
`python3 tools/draw-themes.py --check` (writes nothing; `cwd` the repository root). Any exit
other than 0, or no `python3`, is a warning on stderr that carries the child's own output (the
"themes out of date ... run tools/draw-themes.py" line on stdout, or a broken grid's message on
stderr), and the command goes on. A path that resolves to `themes/<name>.json` of the
repository, with `<name>` accepted by `Logic.isThemeName`, is a shipped theme and gets the check
too. A theme read from a git revision (`diff` against `HEAD` or `--ref`, decision 3), or any
other user theme file, has nothing to check; the working-tree side of such a `diff` is checked as
usual.
Every child process is called inside a `try`: a failure is a message, never a stack trace.

Alternatives: run `draw-themes.py` itself first (writes files: not allowed in a read-only review,
and pointless when nothing changed); store a hash or a timestamp of the last draw (a cache of a
0.07 s check that can itself be wrong after a hand edit of the JSON; git already shows what a draw
changed).

### 3. Commands and output

```
show    <theme> <phase> <frame> [--rows A-B] [--cols A-B]
diff    <theme> <phase> <a> <b> [--bands A-B,C-D,...]
diff    <theme> <phase> <a> [--ref <rev>] [--bands ...]
find    <theme> <letter-or-value>
palette <theme>
```

- Rows, columns and frames are 0-based, matching the grid files and Python/JS indexing; every
  line of `show` starts with its row number, and a header names the columns. A range `A-B` is
  inclusive at both ends, as `framesOf` in `tests/themes.test.mjs`.
- `show`: the frame or the crop, as palette letters, one cell per character.
- `diff`: the number of changed cells, then one line per changed cell, letters with their palette
  values, for example `12,7: a (#112233) -> b (transparent)`. With `--bands`, the cells are grouped by band, and cells in no band come
  last in their own group. With one frame, it compares frame `a` with the same frame of the same
  phase at a git revision: `HEAD` by default, another with `--ref <rev>` (a tag, for instance),
  read with `git show <rev>:themes/<theme>.json`; the header names the revision compared. `--ref`
  is for shipped theme names only (a path is exit 2). One rule for both forms: when either side
  has no sprite, exit 1 with "no sprite"; when the two sides differ in frame size, or (against a
  revision) the phase has a different number of frames, the tool prints both sizes or both counts
  and compares nothing (exit 0).
- `find`: an argument of one character is always a palette letter (so marine's `#` letter can be
  searched); anything longer is a palette value compared as written (`#8e1f12`, `#1c1c3180`,
  `transparent`, a role such as `accent`). For each phase and frame where it appears: the count,
  the bounding box (`rows A-B, cols C-D`) and the cells. Shape and neighbourhood come from `show`
  on that box.
- `palette`: every letter with its value and how many cells use it per phase; letters sharing one
  value; letters no frame uses; cells using a letter missing from the palette.

Exit 0 on success; 1 when the theme cannot be read, has no sprite, or `git show` fails (the
child's message is printed); 2 on bad usage. Bad usage includes an unknown phase, a frame, row or
column outside the frame, `A` greater than `B`, and a value that is not a whole number: each gets
a message naming the valid range, never an exception (the ad hoc scripts' `IndexError`).

Alternatives: only `HEAD` (a tag such as `v0.3.5` costs nothing more); 1-based numbers (editors
show 1-based lines, but the grid has no header line per frame, so a 1-based row would not match a
file line anyway); a leading `#` meaning "color" in `find` (marine has a `#` letter).

### 4. Read-only by construction, and safe output

The tool imports only `readFileSync` from `node:fs`, `execFileSync` from `node:child_process`
(argument arrays, no shell), `node:vm`, `fileURLToPath` / `pathToFileURL` from `node:url` (the
repository root, and not running `main` on import), and `resolve` from `node:path`: a theme path is
resolved with `path.resolve(process.cwd(), arg)`, so `#`, `?` and `%` stay part of the file name (a
`URL` would read them as a fragment, a query or an escape). It writes no file. Child processes run
without any `GIT_` variable in their environment: a git hook (the pre-push hook runs the tests)
exports `GIT_DIR` and `GIT_WORK_TREE`, which would point git at another repository than the
tool's own; the tests' own git commands in a temporary copy run the same way. `git` is called only as
`git show <rev>:themes/<name>.json`, with `<name>` accepted by `Logic.isThemeName` and `<rev>`
refused when it starts with `-` (it would be read as an option), contains `:` (it would move the
path), or holds a character outside printable ASCII.

A user theme is untrusted: its letters and its palette values are any strings (`normalizeSprite`
keeps values up to 40 characters without cleaning them). Every string that comes from a theme,
and every message that includes one, is printed with each character outside printable ASCII
(`[^\x20-\x7e]`) replaced by `\uXXXX`, with no quotes and no truncation, so a 40-cell row stays
40 characters and a theme cannot send terminal control sequences. `Logic.quoted` is not used: it
adds quotes and cuts at 40 characters, which would break `show`.

The commands are pure functions over a normalized theme that return text; `main` parses the
arguments, reads, and prints. The functions are exported, as `generated` is from
`make-config-docs.mjs`, so the test calls them without a subprocess; subprocess tests cover the
argument handling, the exit codes and the stale check.

### 5. No `tsc` on the tool; style and behavior checked by tests

`tools/lint.sh` keeps checking only `Logic.js` with `tsc`. Node's types would need `@types/node`:
through mise it depends on mise's internal install layout (measured: the `aube` backend); through a
`package.json` and lockfile it ships two more files to every user, needs a networked `npm ci` before
the lint passes (locally, on pre-push and in CI), and splits the pinned versions between
`mise.toml` and the lockfile; a hand-written `.d.ts` is a second description of Node that can
drift. None of them would catch an index outside the grid, the bug the tool exists to prevent; the
tests do. A second opinion (Cursor, read-only, 2026-12-07) reached the same verdict.

`tests/style.test.mjs` is extended to `tools/*.mjs`: a header comment (after the `#!` line when
there is one) and a JSDoc block above every function, whether written `function name(`,
`export function name(` or `export const name = (...) =>`. `tools/make-config-docs.mjs`, whose only
function is `export const generated = () =>`, falls under the same check.

### 6. Instructions for agents in the skill, one row for people in the docs

`.claude/skills/ominous-theme/inspect.md` holds what an agent needs: when to reach for each
command, the command lines, a short example of each output, that the tool is read-only and fine
in a review, and that an ad hoc script is still allowed when the tool falls short (say which
question it could not answer). `SKILL.md` gets one line linking it, so only an agent that inspects
grids reads it; that line names `tools/grid-inspect.mjs` in backticks, so the "ominous skills" test
in `tests/docs.test.mjs` checks the path exists (it reads only `SKILL.md`, not `inspect.md`).
`docs/development.md` gets one row in the Layout table, describing what the tool reads: the frames
of `themes/<theme>.json`.

## Risks / Trade-offs

- [Edits to a `.txt` grid are invisible until `draw-themes.py` runs] → the stale warning on every
  run against the working tree (decision 2).
- [Agents keep writing their own scripts] → inside this change, only the Review's briefs (task
  4.1) point to `inspect.md`; the standing brief in `CLAUDE.local.md` does so only once the user
  accepts the line proposed after the change. The commands a reviewer ran are listed after each
  review, so the next art review shows whether the tool is used and, if not, which question it
  missed.
- [`--ref` at a revision older than the tool's theme format] → the theme at that revision goes
  through the same `normalizeTheme`; the rule of decision 3 applies (a size or frame count that differs is
  reported, not compared).
- [No static types on the tool] → every command and every error path has a test.
