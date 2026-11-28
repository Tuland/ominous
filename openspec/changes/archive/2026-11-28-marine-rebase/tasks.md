# Tasks

## 1. The marine's frames (drafts)

- [x] 1.1 Check the shipped fire code (design.md, "Fire"). Copy `drafts/marine/work/hand/angry.js`
  and its `grid.js` into a scratch folder, point its output there, run it on the old base, and
  compare its 34 frames with the angry frames decoded from `themes/marine.json` (letters to
  colors through its palette). Verify: every frame equal cell for cell; on any difference, fix
  the copy until they match (the shipped file wins) and record what differed in
  `drafts/marine/history/HISTORY.md`; the copy loads the old faces from
  `drafts/marine/work/base40/` by absolute path; `drafts/marine/work/frames-draft/` and
  `drafts/marine/frames/` unchanged (checksums before and after).
- [x] 1.2 Copy `work11/base40/` aside, run `eyes-left.js` once with a scratch sheet and gif (paths
  starting with `../`), and check the scratch sheet equal to `drafts/marine/064-tense-eyes-left.png`
  on disk; if it differs, restore the copy and stop. From here on only read `work11/base40`. Move the checked script to `drafts/marine/work11/angry.js` with the changes of
  design.md ("Fire"): the `pixel.js` require of `pipe.js`, an output argument, the new
  `base40/burn.png` and `base40/laugh.png`, no cheek-streak fix, the ember centres measured on the
  new eyes, the laugh bob moving only the cells `ACCEPTED.bust` does not share. Show one focused
  sheet, `drafts/marine/069-angry.png`, with the gif of the whole phase: the intro at frames 0, 5
  and 9, and one laugh up, one laugh down and one yell from the loop. Verify: the sheet and gif
  are read and shown to the user, with my pick or "final"; nothing after this task starts until
  the user calls it final; the verdict is recorded in HISTORY.md.
- [x] 1.3 Write `drafts/marine/work11/frames.js` (from the boss's): it saves every approved frame
  to `drafts/marine/frames-rebase/<phase>-<n>.png`:
  - relaxed: `base40/relaxed.png` as written in 1.2 (read, not rebuilt);
  - tense: the 12 frames of `closeup.js` run with `SAVE_DIR`, as a child process with a scratch
    path starting with `../`;
  - angry: the 34 frames of `work11/angry.js` (sheet 069 as approved).

  Verify: 1, 12 and 34 files; each reloaded equal to the buffer it came from and to a second
  run; sheet 068 rebuilt in the scratchpad equal to the file on disk.
- [x] 1.4 Count the colors of all phases together and the flash count of the angry frames on a
  light and a dark card (the counter of `tests/themes.test.mjs`). If the colors exceed the 91
  printable ASCII letters, fit them with a copy of the boss's `palette.js` as design.md says
  ("Palette and export": its exact set, reading `frames-rebase/`, writing `frames-ascii/`, no
  import of the boss's scripts) and show `drafts/marine/070-palette.png` beside the approved
  frames on both cards with the flash count. Verify: the count, the flash count (at most 2) and,
  if fitted, the user's verdict recorded in HISTORY.md; if the user does not accept the fit, stop
  here and take it to the user.
- [x] 1.5 Copy the boss's `export.js` to `drafts/marine/work11/export.js` with the marine's
  defaults (the frames of 1.3, or 1.4's if fitted; `tools/art/marine`; `MARINE_PALETTE`), and
  write `tools/art/marine/relaxed.txt`, `tense.txt` and `angry.txt`. Verify: 1, 12 and 34 blocks
  of 40 rows of 40 letters; decoding the grids with the printed palette gives back the exported
  frames exactly; a scratch PNG with an off-palette pixel makes the export fail, naming the
  pixel; `git diff --stat tools/art/boss tools/art/shiba` is empty.

## 2. Generator, theme file, character sheet, tests

- [x] 2.1 Replace `MARINE_PALETTE` in `tools/draw-themes.py` with the printed one and rewrite its
  comment (no x1.3 skin boost any more; what the new base does), regenerate `themes/marine.json`
  with `tools/draw-themes.py --show` (timings, captions and phase colors unchanged), and in the
  same task rewrite `tools/art/marine/character.json` (design.md, "Character sheet"): `2.0.0`,
  `ref.source` `ai-sheet-11, ai-sheet-12`, `palette.size`, `angry.flashes` as counted in 1.4,
  `codixel` `tense.sweat` `hand-drawn`. Verify: `mise exec -- tests/run.sh --unit` passes (art
  check, mypy, the character test); decoding `themes/marine.json` gives the exported frames of
  1.5 cell for cell; `git diff themes/boss.json themes/shiba.json themes/classic.json` is empty.
- [x] 2.2 In `tests/themes.test.mjs`, add a marine test like the boss's: version `2.0.0`,
  `ref.source`, `tense.sweat` `drop`, tense 12 frames at 900 ms with `loopFrom` 8, angry 34 at
  120 ms with `loopFrom` 10 and `shake`, the captions "All clear.", "Incoming.", "YOU ARE LATE.",
  and no role name in its palette (the spec's new scenario). Verify: it passes; scratch copies
  with `ref.source` `ai-sheet-04`, angry `loopFrom` 9, or a palette value `accent` each fail.

## 3. Docs and skill

- [x] 3.1 Update `docs/themes.md`: the marine's row (camouflage instead of olive gear, a maniacal
  laugh) and its References (two images the author generated, a sheet of four moods and the
  same sheet with the eyes turned; the fire drawn in code). Verify: `mise exec --
  tests/run.sh --unit` passes (`tests/docs.test.mjs`); `grep -n -i "olive" README.md docs`
  shows nothing outdated.
- [x] 3.2 Add the drop's helmet exception to `tense.sweat` in
  `.claude/skills/ominous-theme/SKILL.md` (design.md, "The drop's helmet exception"), nothing
  else. Verify: the diff is shown to the user.
- [x] 3.3 Bring `drafts/marine/history/HISTORY.md` in line with what ships (frames, palette, the
  fire check of 1.1) and split the Day 3 lessons into "binding for every character" and
  "solutions that worked here", as section 4 of `drafts/shiba/history/HISTORY.md` does. Verify:
  the file names what ships.

## 4. On the card

- [x] 4.1 Look at the marine on the card. Say first that real alerts are held.
  `tools/shoot-card.sh marine playful <phase>` for relaxed and tense with a short and a
  three-line title; for angry, shots across the intro and the loop, each with its own
  `OMINOUS_SHOOT_WAIT`. Verify: the shots are read and shown to the user; the bust sits on the
  title-to-caption band; `holdSeconds` is 0 afterwards.
- [x] 4.2 After asking the user, run `tests/theme-check.sh <scratchpad>/themes` with the marine
  under a light and a dark Omarchy theme. Verify: the shots are read and shown; one skin cell and
  one helmet cell have the same color in both PNGs (the spec's new scenario); the script restores
  the theme and says so.

## 5. Integration

- [x] 5.1 Run `mise exec -- tests/run.sh --restart --refresh`. Say first that it shows a card that
  grabs the keyboard for about a minute. Verify: every check passes; `tests/results.log` has the
  new line; `omarchy-shell ominous status` shows `holdSeconds` 0.

## 6. Character checks

- [x] 6.1 Write `.claude/skills/ominous-theme/checks.md` (design.md, "Character checks"): every
  defect found and checked while drawing a character, by part (eyes, mouth and teeth, chin and
  neck, skin, helmet and hair, bust, sweat drop, close-up, fire and other effects, palette,
  timing), each with how it is detected and its fixes, lettered and marked as alternatives or
  combinable, and where it was seen (character, sheet). First this change's session (its
  transcript, `drafts/marine/history/HISTORY.md` Day 3), then the shiba, the boss and the old
  marine: their `drafts/<theme>/history/`, the archived changes under `openspec/changes/archive/`
  and the skill itself. Point the skill to it, with the rule to read it before drawing and to add
  every new defect found. Verify: each entry names its source; the skill links the file; `git
  check-ignore` shows the file tracked, not ignored; `mise exec -- tests/run.sh --unit` passes.

## 7. Review

- [x] 7.1 Run a code review and a security review of this change's diff in a separate context: a
  fresh Cursor reviewer in a herdr pane with a neutral brief (read-only, no network, no `gh` or
  `curl`, no shell experiments; only what to read and the answer format), plus `/code-review`
  and `/security-review`. Read the diff against the proposal, the spec delta, the design and the
  Security section of `docs/development.md`. Check the reviewer's commands in its transcript
  afterwards; fix the findings inside the change and take decisions to the user.

## Workflow follow-up

- Archive the change once the Review group is ticked, then commit when the user asks.
- After archiving, in `CHANGELOG.md` under `## [Unreleased]`, replace the marine's bullet (the
  soldier "in olive gear", same 0.4.0) with the new base: camouflage, the maniacal laugh, the
  standard sweat drop; then release 0.4.0 with the `ominous-release` skill, which redoes
  `preview.png`.
