# Design

## Context

See proposal.md for the motivation and specs/alert-themes/spec.md for the behavior. The
repository and the drafts today:

- `tools/draw-themes.py` reads the marine from `tools/art/marine/<phase>.txt` through
  `read_grids`, with the literal `MARINE_PALETTE` (51 colors). `themes/marine.json` is generated
  from them: relaxed 1 frame; tense 12 frames at 900 ms, `loopFrom` 8; angry 34 frames at 120 ms,
  `loopFrom` 10, `shake`.
- The shipped frames came from `marine-inferno`'s drafts: `drafts/marine/work/hand/angry.js` (the
  ignition, the laugh bob, the yell, fire, ember eyes, sparks; it reads `base40/furious.png` and
  `base40/laugh.png`, puts the eye flames at fixed centres and moves rows 3-30 up a row for the
  laugh's "ha"), the tense scripts, and `drafts/marine/work/export.js` (62 letters, exact colors).
  The angry script was edited outside a session before it shipped, so the draft frames on disk
  may not be what ships; `themes/marine.json` is the reference.
- The accepted new base, all made by scripts in `drafts/marine/work11/` (git ignores `drafts/`),
  options in `ACCEPTED` at the end of `pipe.js`:
  - `base40/relaxed.png`, `tense.png`, `burn.png`, `laugh.png` from `base(ACCEPTED)`;
  - `base40/tense-left.png` from `eyes-left.js` (sheet 064);
  - the 12 tense frames from `closeup.js` with `SAVE_DIR` (sheet 068): bust, bust, bust with the
    other gaze, five close-up frames, four bust frames; the standard drop beside the eye, one row
    lower with the eyes left.
- The boss's `drafts/boss/work/frames.js`, `palette.js` and `export.js` are the latest road from
  frames to grids: 91 printable ASCII letters, exact colors kept, refusal of unknown pixels.

## Goals / Non-Goals

**Goals:**

- Ship exactly what the user approved on the sheets: frames as PNGs, then text grids, then the
  generator. The JSON is never edited by hand.
- Keep every animation of the shipped marine: the same frame counts, timings, intro, fire, ember
  eyes and sparks, now on the new faces. The laugh bob is the one exception (only the head moves),
  decided on sheet 069.

**Non-Goals:**

- Changing the shiba, the boss, `Logic.js` or the QML.
- New animations or effects, a new caption, new phase colors.
- The release, `preview.png` and the changelog's release line (they follow, in 0.4.0).

## Decisions

### Fire: the shipped code, checked first, then moved onto the new faces

`drafts/marine/work/hand/angry.js` needs its own `grid.js` (the old palette), loads
`../base40/furious.png` and always writes `../frames-draft/`. The check runs on a copy in a
scratch folder with its output redirected there, so no working frame is overwritten; its 34
frames are compared with the angry frames decoded from `themes/marine.json`. If they match, the
script is the shipped one. If not, the copy is fixed until they match; the shipped file wins.
Only then is it moved to `work11/angry.js`, with `pipe.js`'s `pixel.js` require and an output
argument, and these changes:

- inputs: `base40/burn.png` and `base40/laugh.png` of `work11` (already sharing the relaxed bust),
  regenerated first by `eyes-left.js` (which rewrites every `base40` face) and then only read;
- the old fix of the laugh's cheek streaks goes (the new photo has none);
- the ember eye centres follow the new eyes (rows and columns measured on the new faces, not the
  old `[15.5, 19]`, `[23.5, 19]`);
- the laugh bob moves only the head: the cells that `ACCEPTED.bust` does not share (rows above
  `side` 28, and in rows 28-33 the columns 10-29) and the neck columns 12-26 in rows 34-37; a cell
  takes the cell below only when both are in that set, so rows 34-36 of the neck move with the
  chin's shadow (sheet 072, B) while row 37 and the edge cells of row 33 outside the neck stay,
  like the rest of the body. The shipped bob moved the shoulders too. Sheet 066 approved a still
  body for the faces; sheets 069 and 072 approved this bob, and only then were frames exported.

Alternative: redraw the fire. Rejected: the user asked to keep every animation.

### Palette and export: the boss's road

All phases' colors are counted together. If they fit the 91 ASCII letters, no quantization.
Otherwise a copy of the boss's `palette.js`, reading `drafts/marine/frames-rebase/` and importing
nothing of the boss's, fits them. Exact: every color of the approved faces (the four moods, the
tense-left eyes, the close-up, both drops; the tongue's pinks and the ivory teeth of burn and
laugh among them) and the four fire tones; the rest snaps to the nearest. It writes the fitted
frames to `drafts/marine/frames-ascii/`, with a sheet beside the approved frames and the flash
count (at most 2). If the colors do not fit and the user does not accept that sheet, the export
stops. The exporter is a copy of the boss's `export.js` whose defaults are the marine's frames,
`tools/art/marine` and `MARINE_PALETTE`; the frames it exports are the ones the generator checks.

### The drop's helmet exception

The standard says the drop sits on the temple above the eye line. Under the marine's helmet only
two rows of forehead are free, the drop has five, and the user chose the temple beside the eye
(sheet 065, A). The skill's standard gains one sentence: a helmeted character may place the drop
beside the eye, on the temple below the brim. The character sheet records the standard drop
(`tense.sweat` `drop`, its `codixel` entry from `none` to the hand-drawn grid).

### Character sheet

`tools/art/marine/character.json` becomes `2.0.0`, a redraw by the schema's rule (new references,
crop, helmet, teeth, eyes and drop): `ref.source` `ai-sheet-11, ai-sheet-12`, the
new palette size and `angry.flashes` as counted on the exported frames, and `codixel`
`tense.sweat` from `none` to the hand-drawn grid (a label the schema has); `pixelation`,
`palette`, `tense.gaze` and `tense.closeup` keep their tools (`palette` `quantize`: codixel's
`quantize` built the palette from the photo in `pipe.js`; the 42 colors then needed no fit to the
91 letters, a separate step). Every timing and label stays (`angry.faces` `burn` is the marine's
yell, its label since the first redraw). The schema needs no new key or label.

### Character checks

The defects found sheet by sheet (a dark eye corner read as a second pupil, teeth too white, a
chin stretching in a bob, flames moving with the face...) and their fixes live only in each
character's history, in prose, where the next character does not find them. One file gathers
them: `.claude/skills/ominous-theme/checks.md`, versioned with the skill.

- Format: a light failure-mode table, the usual shape of a design checklist: per part, one entry
  per defect with an ID (`EYE-01`), what is seen, how to check it (on which sheet or by which
  count), its causes, its fixes (A, B, C, each marked "or" for alternatives, "and" for fixes
  that add up) and where it was seen. Hints, not rules: the binding standards stay in SKILL.md.
- Tool: a supporting file of the existing `ominous-theme` skill, not a new skill. That skill
  already loads for any character work, so a second one would split the trigger and could be
  missed; its folder is tracked (the skills git leaves out are OpenSpec's symlinks, which the
  marketplace refuses, and third-party tools). SKILL.md points to the file: read it before
  drawing, add every new defect found while drawing.

Alternative: a new skill. Rejected for the split trigger above. Alternative: `docs/`. Rejected:
`docs/` is for users of the plugin.

## Risks / Trade-offs

- [The draft fire script differs from what ships] → The reproduction check before the port; the
  shipped JSON wins.
- [The bob moving only the head opens a gap at the neck] → The rows of the shared bust stay
  still and the neck columns move with the head; the laugh sheet shows it, and the user decides.
- [Ember eyes miss the new eyes] → Centres measured on the new faces; the angry sheet shows them.
- [More colors than letters] → The boss's palette fit, exact colors kept, flash count checked.
- [A user theme named `marine`] → Still wins over the shipped one; untouched.

## Migration Plan

None: user themes are untouched. To roll back, revert the commit.
