# Proposal

## Why

The marine was the first character redrawn (`marine-inferno`). Its animations work, but its
pixelated base is the weakest of the three: flat, artificial, greyish skin. The shiba and the boss
taught what it lacked (healthy skin, eye whites, teeth, a shared bust, the standard sweat drop).
An explore in `drafts/marine/` (sheets 053-068, the road in `drafts/marine/history/HISTORY.md`,
items 19-28) built a new base from new images the author generated, and the user approved it
sheet by sheet. This change ships it before release 0.4.0.

## What Changes

- **A new base for the marine.** The same character idea (a helmeted soldier, a realistic 40x40
  bust), pixelated from a new photograph the author generated in Gemini: a worn helmet,
  a camouflage shirt and straps, no side lights, warmer skin.
  - Moods from `ai-sheet-11`: relaxed (half smile), tense (worried), burn (the yell) and a
    maniacal laugh with wide-open eyes.
  - The tense's darting eyes from `ai-sheet-12`, the same sheet with the eyes turned.
  - Choices approved on the sheets:
    - the crop: the head as big as the shipped marine's and the boss's;
    - the helmet: darkened, without the old olive push;
    - the tongue: its own pinks, not boosted;
    - the teeth: upper teeth only, ivory, the laugh's row curving toward the corners;
    - the eyes: whites a soft grey, in one row, as many cells in each eye, no dark corner taken
      for a pupil;
    - one bust shared by every mood, so the body stays still.
- **Every animation stays as it is**, rebuilt on the new faces, with one exception: the laugh's
  bob moves only the head, over the shared bust (the shipped bob moved the shoulders too). The
  user approved a still body for the faces (sheet 066), then this bob on the angry sheet (069)
  with the chin's shadow moving with the head (072), before anything was exported.
  - tense: 12 frames at 900 ms, `loopFrom` 8, with one held close-up and the eye darts;
  - angry: the ignition intro, then the laugh with the head bobbing, then the burning yell, with
    fire, ember eyes and sparks; 34 frames at 120 ms, `loopFrom` 10, the jolt on the loop.
  - The captions stay.
- **The standard sweat drop.** The marine drops its older 2x3 drop for the one the shiba and the
  boss use: the 3x5 grid in its fixed blues on the bust, the big drop in the close-up. Under the
  helmet only two rows of forehead sit above the eye line, so the drop sits on the right temple
  beside the eye. This is an exception to "above the eye line", recorded for a helmeted character.
- **The character sheet.** `tools/art/marine/character.json` becomes `2.0.0` (a redraw, by the
  schema's rule: new references, crop, helmet, teeth, eyes, drop) and names the new references,
  the palette size and the standard drop.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `alert-themes`: "Built-in themes": the marine is described as it now looks (a helmeted soldier,
  a realistic pixel bust), and its palette names no theme role, so its opaque cells keep their
  colors under any Omarchy theme.

## Impact

- `tools/art/marine/` (the three grid files and `character.json`), `tools/draw-themes.py`
  (`MARINE_PALETTE`), `themes/marine.json` (regenerated). No new key in
  `tools/art/characters.schema.json` is expected.
- `tests/themes.test.mjs`: the marine's sheet values that change (references, palette size,
  drop codixel entries); the timings and captions stay pinned.
- Docs: `docs/themes.md` (the marine's row and its references), and the
  `.claude/skills/ominous-theme/SKILL.md` drop standard (the helmet exception) and its teeth
  pitfall (the upper ivory row that shipped, found in the review).
- A new `.claude/skills/ominous-theme/checks.md`: the defects checked on every character so far,
  by part, with their fixes, gathered from this change and the past ones; the skill points to it.
- `openspec/config.yaml`: the Review rule asks for one code review and one security review per
  diff (found during this change's review: a code review ran twice).
- No `Logic.js`, QML, config, IPC or packaging change. `preview.png` is redone in the release.
- Drafts (git-ignored): `drafts/marine/work11/` (pipeline, eyes, close-up, drop) and a frames
  writer, with the shipped marine's fire code moved onto the new faces.
