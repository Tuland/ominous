# Tasks

## 1. The cells

- [x] 1.1 Write `drafts/marine/work11/jaw-olive.js` (drafts, git-ignored; design.md, "The cells
  are set by a draft script"): `closeup(face)` sets columns 6 and 32, rows 29-31 to `)`;
  `yell(face)` sets 11,28 to `1` and 28,29 to `4`; each checks a 40x40 frame and the shipped
  letters first (the close-up table in design.md, `,` and `7` for the yell) and refuses any other
  input, with a doc comment. Call `closeup()` in `closeup.js` on `R.sprites[1]` and on `L` after
  the left-gaze eye loop and before `withDrop`, and `yell()` in `angry.js` on `furious` right after
  its `P.load`; save no `base40/*.png`. Verify: `node -e` on a copy of `base40/burn.png` returns the 2 cells changed, and on
  a frame with one cell altered throws.
- [x] 1.2 Rebuild the frames: copy `drafts/marine/frames-rebase/` and `068-closeup-eyes.png` to
  the session scratchpad, run `closeup.js` to rebuild `drafts/marine/068-closeup-eyes.png`, then
  `node frames.js <scratch dir outside work11>`. Verify: it exits 0 ("all equal"); compared with
  the scratchpad copy, the frames differ only in tense 3-7 (6 cells each) and angry 0-9, 18-33 (2
  cells each).
- [x] 1.3 Write the grids with `node export.js` (from `drafts/marine/work11`), then
  `tools/draw-themes.py`. Verify: `git diff --stat` shows `tools/art/marine/tense.txt`,
  `angry.txt` and `themes/marine.json` among the art files (relaxed unchanged);
  `tools/grid-inspect.mjs diff` against HEAD lists the 6 cells on tense 3 (gaze left) and tense 5
  (gaze right), the 2 cells on angry 0 (`diff` prints row,column: 29,6 is the cell called 6,29 here), and
  nothing on tense 0 (bust) and angry 12 (laugh); the palette stays at 42 letters.
- [x] 1.4 Bump `tools/art/marine/character.json` to `2.2.0` and the marine test's pinned version
  in `tests/themes.test.mjs`. Verify: `mise exec -- tests/run.sh --unit` passes.

## 2. The record

- [x] 2.1 Add `SKIN-05` at the end of the Skin section of `.claude/skills/ominous-theme/checks.md`
  (Seen / Check / Cause / Fixes / Where, sheets 083, 085, 086): olive cells on the jaw edge of a
  skin face. Check: cells with hue 35-120 and saturation 0.05-0.45 with at least 2 of 4
  neighbours skin (`work11/sheet085.js`). Cause: the photo's dull pinkish brown snapping to the
  helmet's olive greys. Fixes: kept, the cells set by script to the nearest tone of the eye box's
  `noOlive` filter (saturation >= 0.12, hue outside 35-120); dropped, a wider `noOlive` box in
  `pipe.js` (it moves the bust, relaxed and laugh, sheet 085). Verify: no renumbering;
  `tests/run.sh --unit` passes.
- [x] 2.2 Add an item to `drafts/marine/history/HISTORY.md` (drafts) for sheets 083, 085 and 086. Verify:
  it names the 8 cells and the cells left on purpose (relaxed, tense bust, laugh).
- [x] 2.3 Add the user-visible line under `### Fixed` (or `### Changed` if no Fixed heading is
  in use) of `## [Unreleased]` in `CHANGELOG.md`. Verify: `tests/packaging.test.mjs` passes.

## 3. On the card

- [x] 3.1 Tell the user first (it holds real alerts while it runs), then
  `tools/shoot-card.sh marine playful tense` and `... angry` to the scratchpad, and read the
  images. Verify: no olive on the jaw edge in the close-up or the yell; `omarchy-shell ominous
  status` shows `holdSeconds` 0 afterwards.

## 4. Review

- [x] 4.1 Run the code review and the security review of the change's diff (`git diff` plus new
  untracked files), read against the proposal, the design and the "Security" section of
  `docs/development.md`. The shipped part is art grids and a generated theme file only.
  - Two Cursor reviewers start together in herdr, `diff-review` and `security-review`, each in
    its own pane, with their re-check rounds. A blocker, or a fix that rewrites a large part,
    gets a fresh full round.
  - The diff review also checks that only the 8 cells changed in the listed frames, and that the
    checks.md entry matches the sheets.
  - Fix what holds, and take decisions to the user.

  Verify: neither verdict leaves a should-fix or a blocker.

## Workflow follow-up

- Archive the change, and say whether 0.4.0 is due: it still waits for the planned docs and
  images change.
