# Tasks

## 1. grid-inspect: mirror and photo

- [x] 1.1 Add `mirror <theme> <phase> <frame> [--rows A-B]` to `tools/grid-inspect.mjs` (design.md,
  "`grid-inspect mirror`"), a pure exported function, with its doc comment and the usage text.
  Verify: unit tests in `tests/grid-inspect.test.mjs`: on the shipped marine relaxed frame only
  what the redraw of group 2 does not touch (axis column 19, odd; rows 36-39 listed with another
  centre); the differing pairs, with their lightness, on synthetic themes (one odd-width, one
  even-width with the axis between two columns); a role or transparent value printed without
  lightness; bad ranges (status 2).
- [x] 1.2 Add `photo <png> --crop k,x0,y0 (--rows A-B | --band A-B) --cols A-B [--below N]
  [--theme T]` with a zlib-only PNG reader (design.md, "`grid-inspect photo`"). Verify: unit tests
  build PNGs in memory (RGB and RGBA, each of the five filters, image data split over two IDAT
  chunks, an ancillary chunk to skip) and check cell means, minimum,
  percentile, below-count, the band, the nearest letter, skipped pixels; refusals with status 1
  for a non-PNG, a truncated file, a chunk length past the end, an unknown critical chunk, an
  interlaced or 16-bit or palette PNG, a side over
  8192 and a file over 64 MiB (by size check, not by writing one), and status 2 for a malformed
  `--crop`, `--band` with `--rows`, or a missing `--cols`; the script run on a test PNG exits 0.
- [x] 1.3 Document both in `.claude/skills/ominous-theme/inspect.md` (what each answers, an
  example output, the crop of the marine's pipeline as an example), the header comment of the
  tool, and its row in `docs/development.md`. Verify: `mise exec -- tests/run.sh --unit` passes
  (the style test checks the doc comments of `tools/*.mjs`).

## 2. The relaxed frame

- [x] 2.1 Write `drafts/marine/work11/eyes-relaxed.js` (drafts, git-ignored; design.md, "The 11
  cells are set by a draft script"): one function, exported with `module.exports` as `angry.js`
  does, that takes the relaxed frame (40x40, one pixel a cell), checks the 11 cells hold their
  shipped colors (refuses any other input), sets them as listed in design.md, "The cells, and
  why", from `palette.json`, and returns the frame. In `frames.js`, call it on both loads of
  `base40/relaxed.png` (the frame saved and the second one it is compared with);
  `base40/relaxed.png` itself stays as it is. Verify: `node frames.js <scratch dir outside
  work11>` (from `drafts/marine/work11`) exits 0 and writes `drafts/marine/frames-rebase/relaxed-0.png`;
  the 11 cells are proved in task 2.2.
- [x] 2.2 Write the grids with `node export.js` (from `drafts/marine/work11`), then
  `tools/draw-themes.py`. Verify: `git diff --stat` shows `tools/art/marine/relaxed.txt` and
  `themes/marine.json` only among the art files (tense and angry grids unchanged);
  `tools/grid-inspect.mjs diff marine relaxed 0` (frame 0 against HEAD) lists the 11 cells;
  `tools/grid-inspect.mjs mirror marine relaxed 0 --rows 17-18` reports axis column 19 and no
  differing pair whose left cell is in row 17, columns 12-17, or row 18, columns 14-17 (its
  mirror is column 38-c).
- [x] 2.3 Bump `tools/art/marine/character.json` to `2.1.0` and the marine test's pinned version
  in `tests/themes.test.mjs`. Verify: `mise exec -- tests/run.sh --unit` passes (themes against
  the generator, character sheet, palette size 42, flashes).

## 3. The record

- [x] 3.1 Add entries at the end of the Eyes section of `.claude/skills/ominous-theme/checks.md`
  (Seen / Check / Cause / Fixes / Where, sheets 073-082): the eye's dark mass sliding toward the
  nose under cell averaging, with the column-by-column check against the photo and the odd/even
  axis check (mirror on c -> 38-c when the width is odd); brows merging with the eyes into a dark
  bar; a single pupil in an even-width eye looking outward. Their checks name the new
  `grid-inspect mirror` and `photo` commands. Verify: IDs follow EYE-08 with no
  renumbering, and `tests/style.test.mjs` / `tests/run.sh --unit` still pass.
- [x] 3.2 Add a line to `drafts/marine/history/HISTORY.md` (drafts, git-ignored) for sheets
  073-082 and the Cursor consult. Verify: the item names the chosen option W and the rejected ones.
- [x] 3.3 Add the user-visible line under `### Changed` of `## [Unreleased]` in `CHANGELOG.md`
  (the marine's relaxed eyes redrawn). Verify: the bullet sits under that heading, and
  `tests/packaging.test.mjs` (Unreleased on top) passes.

## 4. On the card

- [x] 4.1 Tell the user first (it holds real alerts while it runs), then
  `tools/shoot-card.sh marine playful relaxed <scratchpad>/marine-relaxed.png` and read the
  image. Verify: the eyes read as on sheet 082 (W); `omarchy-shell ominous status` shows
  `holdSeconds` 0 afterwards.
- [x] 4.2 Ask the user whether to run `tests/theme-check.sh <scratchpad>/themes` (it switches the
  Omarchy theme for about a minute and restores it, and holds real alerts for the whole run). Verify: if run, the marine relaxed reads on
  the light and the dark theme and the script reports the theme restored; if declined, the
  sheets' light and dark renders (082) stand in, and the task says so.

## 5. Review

- [x] 5.1 Run the code review and the security review of the change's diff (`git diff` plus new
  untracked files), read against the proposal, the design and the "Security" section of
  `docs/development.md`. The untrusted input is the PNG `grid-inspect photo` reads; the shipped
  part is art grids and a generated theme file only.
  - Two Cursor reviewers start together in herdr, `diff-review` and `security-review`, each in
    its own pane, with their re-check rounds. A blocker, or a fix that rewrites a large part,
    gets a fresh full round.
  - The diff review also checks that only the relaxed frame changed, that the 11 cells match
    design.md, and that the new checks.md entries match the sheets.
  - The security review covers the PNG reader of `grid-inspect photo` (a file read from disk:
    size limits, decompression cap, refused formats, printed strings through `safe()`).
  - Fix what holds, and take decisions to the user.

  Verify: neither verdict leaves a should-fix or a blocker.

## Workflow follow-up

- Archive the change, add nothing more to the changelog (task 3.3), and say whether 0.4.0 is
  due: it still waits for the planned docs and images change (not opened yet).
