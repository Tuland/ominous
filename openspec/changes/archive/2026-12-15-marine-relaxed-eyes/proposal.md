# Proposal

## Why

On the card, the marine's relaxed eyes look odd: one eye reads smaller and closer to the nose
than the other, and the two read as dark slants rather than eyes. Measured on the reference
photo (sheets `drafts/marine/073`-`082`), the cause is cell averaging on the eye row: each cell
mixes the iris with the light lid and the inner corner's shadow, so the dark mass slides toward
the nose, the outer iris cells turn to skin, and the eyebrows on the row above merge with the
eyes. The user chose a redraw of those cells (option W on sheet 082) as final.

## What Changes

- **The marine's relaxed frame** (`tools/art/marine/relaxed.txt`, through the draft exporter;
  then `themes/marine.json` from `tools/draw-themes.py`): 11 cells on rows 17-19, palette
  letters already in use, no new color:
  - row 18 (the eye opening): each eye 4 cells wide (columns 14-17 and 21-24, mirrored on the
    face's centre column 19), a dark iris centre of 2 cells and lighter ends, no pupil cell;
  - row 17 (the eyebrows): one tone lighter and mirrored on column 19, so brows and eyes read
    as two things;
  - row 19: one shadow cell under the left eye's inner corner becomes skin.
  Tense and angry frames are untouched.
- **The character sheet:** `tools/art/marine/character.json` goes from `2.0.0` to `2.1.0` (a
  change to an approved look), and the marine test in `tests/themes.test.mjs` follows.
- **The checks list** (`.claude/skills/ominous-theme/checks.md`, section Eyes): new entries for
  the defects found and the fixes kept or dropped, so the next character's eyes start from them
  (the user asked for the solution to be recorded by part).
- `CHANGELOG.md`: one line under Unreleased.
- **Two read-only commands in `tools/grid-inspect.mjs`**, for the two measurements this work
  needed and no tool offered (the separate consult wrote 4 node scripts of its own for the first,
  and the second was written by hand three times in the session):
  - `mirror <theme> <phase> <frame> [--rows A-B]`: finds the silhouette's symmetry axis (a
    column for an odd width, between two columns for an even one) and lists the mirrored cell
    pairs that differ, with their lightness;
  - `photo <png> --crop k,x0,y0 (--rows A-B | --band A-B) --cols A-B [--below N] [--theme T]`:
    measures a reference image under the 40-cell grid of the drafts' pipeline: per cell (or per
    column within a fractional band of rows, such as an eye opening) the mean and minimum
    lightness, the pixels below a threshold, and the nearest palette letter of the theme.
  With unit tests, the tool's usage text, and `.claude/skills/ominous-theme/inspect.md`
  documenting both, so reviewers and drawing sessions use them instead of ad hoc scripts.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None: the "Built-in themes" requirement describes the marine as "an original helmeted soldier,
drawn as a realistic pixel bust", which stays true; no requirement names the eyes. The
`grid-inspect` commands are a development tool, with no behavior of the plugin (as in the
`grid-inspect` change). The change sets `skip_specs: true`.

## Impact

- Shipped art: `tools/art/marine/relaxed.txt`, `themes/marine.json` (relaxed frame only).
- `tools/art/marine/character.json`, `tests/themes.test.mjs` (version `2.1.0`).
- `.claude/skills/ominous-theme/checks.md` (agent skill text, no project rule changes).
- `CHANGELOG.md`.
- `tools/grid-inspect.mjs`, `tests/grid-inspect.test.mjs`, `.claude/skills/ominous-theme/inspect.md`,
  the tool's row in `docs/development.md`. The tool stays read only and outside the plugin: no
  shipped file uses it.
- No QML, `Logic.js`, config, IPC or packaging change. `preview.png` shows the marine relaxed;
  it is regenerated only at release time with `tools/make-preview.sh`.
