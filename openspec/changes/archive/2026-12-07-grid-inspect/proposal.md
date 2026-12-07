# Proposal

## Why

Checking a character's frames (a changed cell, where a color sits, what moved between two
frames or since the last commit) has no tool: every reviewer and every drawing session writes
its own script. The marine-rebase review (2026-11-28) wrote 13 ad hoc Python scripts of 100-120
lines each, one crashed with an `IndexError`, and 3 of its 6 findings came from them. The work is
useful; rewriting it each time is not.

## What Changes

- A read-only Node tool, `tools/grid-inspect.mjs`, that reads a theme as the card does
  (`themes/<theme>.json` through `Logic.normalizeTheme`) and answers four questions:
  - `show`: a frame or a crop of it, with row and column numbers;
  - `diff`: the cells that differ between two frames of a phase, or between a frame and the
    same frame at another git revision (default `HEAD`, read with `git show`);
  - `find`: where a palette letter or color sits in each frame: cells, bounding box, count;
  - `palette`: the colors, duplicate values, and which colors each phase uses.
- Before reading a shipped theme from the working tree it runs `tools/draw-themes.py --check`
  (which writes nothing) and warns when that check does not pass (out of date, or a broken grid),
  so it never shows stale frames in silence; a revision read from git or another user file has
  nothing to check (design.md, decision 2).
- One unit test file for the tool, run by `tests/run.sh` with the other unit tests.
- `tests/style.test.mjs` checks the doc comments of `tools/*.mjs` (today it skips them), the new
  tool and `tools/make-config-docs.mjs` alike. No `tsc` on Node tools: see design.md, decision 5.
- Agent instructions: a new `.claude/skills/ominous-theme/inspect.md` (when and how to use the
  tool, example output, read-only, ad hoc scripts still allowed when it falls short), linked
  from one line in `SKILL.md`, so only an agent that inspects grids reads it.
- `docs/development.md`: one row for the tool in the Layout table, and the stale "(today
  `marine`)" on the `tools/art/<theme>/` row fixed (all three characters use grids).
- `Logic.js`: the stale comment on `MAX_FRAMES` ("the shipped themes use 3") fixed; the shipped
  themes use up to 34 frames a phase. Comment only, no behavior change.

## Capabilities

### New Capabilities

None: a development tool, with no behavior of the plugin.

### Modified Capabilities

None. The change sets `skip_specs: true` (tooling, tests, an agent skill, comments).

## Impact

- New: `tools/grid-inspect.mjs`, `tests/grid-inspect.test.mjs`,
  `.claude/skills/ominous-theme/inspect.md`.
- Changed: `.claude/skills/ominous-theme/SKILL.md` (one line), `docs/development.md`,
  `Logic.js` (a comment), `tests/style.test.mjs` (`tools/*.mjs` checked).
- What a review reads is a project rule (`CLAUDE.md`): the skill's new file is part of it, so it
  goes through this change. The plugin's runtime files are unchanged apart from one comment in
  `Logic.js`; the new tool sits in `tools/` with the other development scripts.
- No new runtime dependency; Node is already pinned in `mise.toml`.
