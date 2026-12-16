# Design

## Context

See proposal.md, "Why". The marine's frames reach the repository through git-ignored drafts:
`drafts/marine/work11/frames.js` writes every approved frame to `drafts/marine/frames-rebase/`
(tense from `closeup.js`, angry from `angry.js`) and checks them, among other things against the
close-up sheet `drafts/marine/068-closeup-eyes.png` on disk; `work11/export.js` turns the PNGs
into `tools/art/marine/<phase>.txt` with the fixed letters of `work11/palette.json`; then
`tools/draw-themes.py` writes `themes/marine.json`. The skill's standard `art.grids`: frames reach
the repository only as text grids from a draft exporter, never retyped.

Where the cells come from:

- **Close-up** (`closeup.js`): two faces, `R.sprites[1]` (gaze right) and `L` (gaze left, the same
  face with eye cells from `ai-sheet-12`), feed tense frames 3-7 (the drop drawn on top, far from
  the jaw). Columns 6 and 32, rows 29-31 hold, in both faces (`grid-inspect show` on tense 3, 5
  and 7): 6,29 `+`, 6,30 `&`, 6,31 `+`, 32,29 `+`, 32,30 `+`, 32,31 `+` (`+` `#797468`, `&`
  `#716c55`). The photo's averaged colours there are dull pinkish browns (`#8b6766`, `#7d5f60`, `#866562`,
  `#8c6966`, `#876764`, `#8a6964`); the nearest tone of the frames' palette without olive, green
  and grey (hue 35-120 or saturation under 0.12, the rule of `pipe.js`'s `noOlive` for the eye
  box) is `)` `#91604e` for all six, the skin shadow already beside them.
- **Yell** (`angry.js`): the furious face is `base40/burn.png`, drawn unmoved in the 26 frames
  0-9 and 18-33; the laugh frames use `base40/laugh.png`. In burn.png, 11,28 is `,` `#595345`
  (photo `#625146`, same rule: `1` `#674031`) and 28,29 is `7` `#484238` (photo `#463b34`: `4`
  `#4e3326`, the tone of the cell below it, 28,30).

## Goals / Non-Goals

**Goals:**

- Ship exactly the 8 cells shown on sheet `drafts/marine/086-jaw-fix.png`, through the draft road.

**Non-Goals:**

- Changing `pipe.js` (a wider `noOlive` box would move approved cells in every mood).
- The relaxed frame, the tense bust frames and the laugh frames: their jaw-side olive cells
  (`drafts/marine/085-olive-preview.png`) read as the collar's and the jaw's shadow, and the user
  asked to touch angry only where sure.
- `preview.png` (it shows the relaxed frame), the release, the other characters.
- `tools/art/marine/storyboard.json`: the identical frame pairs (tense 3=4, 5=6) stay identical,
  since the six cells change the same way on both faces.

## Decisions

### The cells are set by a draft script, as `eyes-relaxed.js` does

A new `drafts/marine/work11/jaw-olive.js` exports two functions, `closeup(face)` and
`yell(face)`. Each sets its cells by palette letter (colours from `palette.json`) after checking
that every cell holds its shipped letter, and refuses any other input. `closeup.js` calls
`closeup()` on `R.sprites[1]` and on `L` after the loop that takes the left gaze's eye cells
(`L` is a copy of `R.sprites[1]`, so a call on `R` before the copy would make `closeup(L)` find
`)` and refuse) and before `withDrop`; `angry.js` calls `yell()` on `furious` right after its
`P.load` of `base40/burn.png`, before the poses and the fire are built. Neither saves
`base40/*.png`: those files stay the pipeline's output, and a rerun of the whole road keeps the fix.

Alternative: extend `noOlive` in `pipe.js` with a jaw box. Dropped: the box would also cover the
bust moods, whose jaw cells the user did not want touched, and could move other approved cells.

### Sheet 068 is rebuilt

`frames.js` compares `closeup.js`'s sheet with `068-closeup-eyes.png` on disk; with the fix they
differ by the six cells in every close-up face. The rebuilt sheet replaces the file (the old one
kept in the session scratchpad only), as history item 33 did for an accepted change.

## Risks / Trade-offs

- [The fix reads worse on the card than on the sheet] → task 3.1 looks at the tense and angry
  phases on the card before the review; sheet 086 already shows the light and the dark card.
- [A later rerun of the pipeline reintroduces the olive] → the script is called from the scripts
  that build the frames, not applied once by hand, and refuses unexpected input.
