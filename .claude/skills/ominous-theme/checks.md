# Character checks

Every defect found so far while drawing a character, by part, with how to catch it and what fixed
it. Hints, not rules: the binding standards are in `SKILL.md`. Read the parts you are about to
draw before the first sheet; when a sheet shows a new defect, add an entry here in the same
change.

## Format

A light failure-mode table, one entry per defect:

- **ID**: part prefix and number (`EYE-03`); never renumber, add at the end of the part.
- **Seen**: the symptom as it shows on a sheet or on the card.
- **Check**: how to catch it before the user does (a sheet, a count, a measurement, a test).
- **Cause**: what produced it, when found.
- **Fixes**: lettered. `kept` = in shipped art, `dropped` = tried and rejected (with why).
  Each letter says `or` (an alternative to the others) or `and` (adds up with the others).
  `superseded` = kept once, replaced by a later change (named).
- **Where**: character and sheet numbers (`drafts/<character>/NNN-*.png`, git-ignored) or the
  history item (`drafts/<character>/history/HISTORY.md`). Sheet numbers are per character.

Parts: [References](#references) · [Eyes](#eyes) · [Eye darts](#eye-darts) ·
[Mouth and teeth](#mouth-and-teeth) · [Tongue](#tongue) · [Chin and neck](#chin-and-neck) ·
[Skin](#skin) · [Helmet, hair, fur](#helmet-hair-fur) · [Clothes and props](#clothes-and-props) ·
[Bust and crop](#bust-and-crop) · [Outline](#outline) · [Sweat drop](#sweat-drop) ·
[Close-up](#close-up) · [Effects](#effects) · [Light on the card](#light-on-the-card) ·
[Palette and export](#palette-and-export) · [Flashes](#flashes) ·
[Animation and timing](#animation-and-timing) · [Layout](#layout) · [Process](#process)

## References

**REF-01 Clothes change between mood panels**
- Seen: one row in a jacket, the other in a t-shirt; the body jumps at every mood change. A tie
  untied in only one of a phase's panels would re-tie in the loop.
- Check: compare the bust rows of all panels side by side before pixelating.
- Fixes: A `and` kept: ask the generator for the same outfit, collar and clothing state in every
  panel of a phase. B `and` kept: a shared bust in code ([BUST-03](#bust-and-crop)).
- Where: marine `ai-sheet-06`-`08`; boss `ai-sheet-04`-`05`.

**REF-02 Small pattern turns to noise**
- Seen: camouflage blotches become random specks at 40 cells.
- Check: one cell is about 25 px of a 1024 px panel; any pattern under 4 cells is noise.
- Fixes: A kept: ask for blotches of 4-5 cells (100-130 px) and 4 contrasting colors.
- Where: marine `ai-sheet-07`, sheet 053.

**REF-03 Creases and lines become stripes**
- Seen: dark cheek creases, rim light or a scratch turn into vertical stripes or bars.
- Check: look at the pixelated face, not the photo; measure stripes per row.
- Cause: also a grey background left in the photo (first pixel test).
- Fixes: A `and` kept: ask for flat frontal light and no creases. B `and` kept: a flat
  saturated key background (`#0047FF`, far from skin and olive), removed by key; trim the few
  blue pixels left on the hair edge. C dropped: CLAHE (hollowed the cheeks), widening the face
  (`s4wide` +8%: the side light on the ears turned back into grey bars), a code stroke (never
  needed).
- Where: marine 003, 005, 006, 013, 017, `ai-sheet-06`.

**REF-04 Square seams from generator edits**
- Seen: square patches and seams on brows and nose bridge after several edits in one chat.
- Check: zoom into the eyes crop at full size.
- Fixes: A kept: re-render the whole image in a new chat (expect a slightly different subject).
- Where: marine `ai-sheet-06`-`10`.

**REF-05 A turned gaze is not where the prompt says**
- Seen: "left/right" prompts keep the same gaze, or the turn is misread on a thumbnail.
- Check: crop and compare the eyes of every reference before blaming the generator.
- Fixes: A kept: name a panel ("toward the top-left panel") and "the mirror image of the current
  gaze". B `or` (fallback, never tried): mirror the panel and composite only the eye cells
  (mirroring half a face failed, [EYE-08](#eyes)).
- Where: marine `ai-sheet-09`-`12`.

**REF-06 Expression unreadable at 40 cells**
- Seen: a laugh with eyes squeezed shut reads as a dark line.
- Check: pixelate one panel before accepting the reference.
- Fixes: A kept: ask for an expression that survives the grid (wide eyes, white around irises).
- Where: marine `ai-sheet-10`/`11`.

**REF-07 Thin details and lookalike gear**
- Seen: chin straps, whiskers, collars glitch; the helmet's dangling straps became vertical
  bars or single colored cells beside the face and above the shoulders; armour recalls a known
  game.
- Fixes: A kept: remove them in the reference, before pixelating (removing them in the drawn
  version left them visible), or draw them in code; original gear. B `and` kept: say in the
  first prompt "no pinstripe, no fabric pattern or texture, no lanyard or laces". `[skill]`
- Where: marine 011-014; shiba; boss `ai-sheet-01`.

**REF-08 A mood reads as the wrong man or the wrong mood**
- Seen: the relaxed boss read as a kind, too young employee; the first tense was sad, a copy of
  the other characters ("it must not be sad, at most puzzled"); one lowered brow in tense
  risked looking angry too early.
- Check: each mood panel beside the same mood of the shipped characters; no earlier phase shows
  the next phase's strongest cue (at 40 cells, a lowered brow).
- Cause: "smooth skin, no wrinkles" (asked to avoid thin lines) made him young; the tense mood
  copied from the other characters.
- Fixes: A `and` kept: age through masses, not lines (grey temples, jowls, thick neck, eye
  bags). B `and` kept: a cold relaxed face (chin raised, heavy lids, one corner raised). C `and`
  kept: a puzzled tense (both brows raised, lips pressed). D dropped: one lowered brow.
- Where: boss `ai-sheet-01`-`04`.

**REF-09 The generator ignores an edit or changes another panel**
- Seen: a new sheet came back equal to the previous one (0.04% of a panel changed, JPEG noise);
  another round turned the yell panel into a second frown.
- Check: a per-panel pixel diff against the previous sheet before judging it.
- Cause: emotion words ("smug"), corrections written as negatives, two changes in one prompt.
- Fixes: A `and` kept: describe the face physically and say outright which panels stay. B `and`
  kept: one change per prompt; take good panels from different sheets and restore a lost one
  with its own prompt.
- Where: boss `ai-sheet-02`-`05`.

**REF-10 The reference already carries a part drawn in code**
- Seen: cuts, scratches, red drops and a sweat drop painted in the photo; pixelated, they read as
  stray red or grey dots, or clash with the code-drawn drop and flush.
- Check: before pixelating, list every mark on the skin and every effect in each panel; none may
  be a part that code draws (drop, flush, steam, anger sign).
- Fixes: A `and` kept: remove them with an edit prompt ("remove every cut, scratch and red mark
  ... and the sweat drop"). B `and` kept: say so in the first prompt ("no sweat drops, no
  flushing, no steam, no anger symbols").
- Where: marine `ai-sheet-07`, `ai-sheet-11`; shiba and boss `ai-sheet-01` prompts.

**REF-11 The key blue is not the one asked for**
- Seen: the prompt asks for `#0047FF`; the image comes back `#005cfc`, `#005efd`, `#0060fc` or
  `#0362fa`, different on every sheet.
- Check: measure the background on every new sheet before keying it out.
- Fixes: A kept: key on the measured blue (with erode 1), never on the value asked for.
- Where: shiba `ai-sheet-01`; boss `ai-sheet-01`-`06`.

**REF-12 A generator style adds glow**
- Seen: a style preset ("Neon" or any other) adds glow, which breaks the flat light and the
  palette.
- Fixes: A kept: style none, on every prompt of the chain.
- Where: marine prompts (`ai-sheet-12`).

**REF-13 Image-model pixel art is not on the grid**
- Seen: asked for 40x40, the model draws an 80x80 or a 64 px grid; eyes come as half-cell
  blocks, so a per-cell median picks one half at random (khaki eye whites).
- Check: measure the block size and grid alignment on the file, never on the on-page preview.
- Fixes: A dropped: the whole workflow (the experiment failed; pixelating the reference stays).
  Before trying again: tell the model the measured error and block size in pixels, and convert
  with a dominant color per cell, not a median.
- Where: `drafts/marine-nb/` 003-010.

## Eyes

**EYE-01 Whites read olive, grey or dead**
- Seen: eye whites green or murky; "the eyes look strange".
- Check: list the palette entry each eye cell snapped to; none may be a helmet, hair or suit tone.
- Cause: a white averaged with lids and iris lands near 50% and snaps to the nearest grey.
- Fixes: A `and` kept: exclude olive and grey tones from the eye box. B `and` kept: whites as
  their own grey tone; the right lightness depends on the skin (68% marine, 75% boss). C `and`
  kept (shiba): whiten the whites in the photo before averaging (lift 0.6). D `or` dropped:
  bright 87% white, or one forced white cell per eye at 70% (white dots pasted on the photo).
  E `or` dropped: no whites (slit eyes, no gaze).
- Where: marine 058-059; boss 001; shiba 004, 007.

**EYE-02 One eye's white darker than the other**
- Check: measure each eye's white lightness (82% against 65% on the boss).
- Cause: the whitening rule needs a dark pixel on both sides; one inner corner is pink.
- Fixes: A kept: on the sprite, a nearly grey light cell in the eye box (saturation < 0.15,
  lightness >= 0.6) is a white, and all whites take the lightest one. B dropped: accept a dark
  pixel on one side (lifted wrinkles too).
- Where: boss 001-005.

**EYE-03 Whites on two rows ("staircase")**
- Seen: a white cell half a row up on the lid; a white pixel outside the eye.
- Check: draw the cell grid over the photo; see whether a row line cuts the eyes.
- Fixes: A kept: each eye keeps its whites in its own row with the most white. B dropped: move
  the grid half a cell (broke the accepted teeth). C dropped: delete one white cell by hand
  (patched a bad trial, not the cause).
- Where: marine 059-061.

**EYE-04 One eye looks bigger**
- Seen: 2 white cells in one eye, 1 in the other ("a physical defect").
- Check: count white cells per eye; they must be equal.
- Fixes: A `and` kept: equal counts per eye (both eyes or neither). B `and` kept: a dropped
  white takes the eye corner's color, never the palette's nearest (that gave a skin-pink cell).
- Where: marine 061-063.

**EYE-05 A second pupil at the eye corner**
- Seen: the corner opposite the iris as dark as the pupil, so each eye shows two pupils
  (strongest in the close-up).
- Check: in a sideways gaze, look for dark cells on the side of the white opposite the iris.
- Fixes: A kept: find the iris as the side with more dark cells within 3 of the white; dark
  cells within 2 on the other side take the upper lid's color.
- Where: marine 067-068.

**EYE-06 Pupils gone in an effect face**
- Seen: the laugh's eyes lose their pupils.
- Check: is the eye covered by an effect in every frame where that face shows?
- Fixes: A kept: leave it when an effect (embers) covers it always.
- Where: marine 066.

**EYE-07 Eyes as cartoon blocks, glasses**
- Seen: 2x2 block eyes or line brows suggested; glasses hide eyes and merge with brows.
- Fixes: A dropped: cartoon shapes on a realistic face. B dropped: glasses ("amateurish").
- Where: boss 008, 014.

**EYE-08 A mirrored half face makes a mask**
- Seen: the mirrored 32-cell face "looks like it has a rectangular superhero mask".
- Check: the mirrored and unmirrored face side by side at card size; look at the band across
  the eyes.
- Cause: the eye shadows doubled into one dark band.
- Fixes: A dropped: draw half the face and mirror it. B kept: the photo pixelated as it is;
  move eyes or mouth with a second reference ([DART-01](#eye-darts)).
- Where: marine 005-006.

**EYE-09 The eye's dark mass slides toward the nose**
- Seen: in a still face one eye reads smaller and closer to the nose than the other; the eyes
  read as dark slants rather than eyes.
- Check: `tools/grid-inspect.mjs mirror <theme> <phase> <frame> --rows <eye rows>` for the axis
  the tool finds and the pairs that differ (the axis is half the sum it prints: the marine's
  column 19 mirrors c -> 38-c, an axis between 19 and 20 c -> 39-c; never guess the axis). Then `tools/grid-inspect.mjs photo <reference> --crop k,x0,y0 --band
  <eye opening> --cols <eye columns>`, column by column against the frame: the photo's darkest
  columns must be the frame's darkest cells, and the outer columns must not turn to skin.
- Cause: each cell on the eye row averages the iris with the light lid and the inner corner's
  shadow, so the darkness drifts to the nose side and the outer iris cells snap to skin
  (marine: photo 81 57 46 47 | 53 43 51 84 on columns 14-17 | 21-24; frame skin `)` on 14 and 24).
- Fixes: A `or` kept: set the eye cells by hand on the approved frame (a draft script checks the
  shipped cells first), 4 cells per eye, mirrored on the axis the tool found, light ends and a
  2-cell dark iris centre. B `or` dropped: mirror one eye onto the other (copied the averaged,
  nose-ward shape; moved apart they looked unnatural; sheets 073-075 also mirrored on 19.5 instead
  of 19). C `or` dropped: sample the eye row from the eye opening's dark pixels only (4-cell dark
  bars, "TV censorship", and a pipeline change moves other approved cells).
- Where: marine 073-082 (W kept; B-J, K dropped).

**EYE-10 Brows and eyes merge into one dark bar**
- Seen: once the eyes are drawn full width, the brow row above reads as part of them.
- Check: `photo --rows <brow row>-<eye row>` mean lightness of the brow cells against the eye
  cells; at 5 px a cell, brows nearly as dark as the eyes merge (marine: darkest brow cells 59, 59 |
  57, 66 against eye cells 46, 47 | 53, 43).
- Fixes: A kept: brows one tone lighter than the photo and mirrored on the axis, so brows and
  eyes read as two things (a trade-off: the marine keeps the photo's shading everywhere else).
- Where: marine 081-082.

**EYE-11 A single pupil in an even-width eye looks outward**
- Seen: a 1-cell pupil in a 4-cell eye sits on one of the two centre cells; on the outer one the
  eyes look away from each other.
- Check: an eye with an even number of cells has no centre cell; look at both eyes together at
  card size.
- Fixes: A kept: no pupil cell, a 2-cell iris centre one tone darker than the ends. B dropped: a
  1-cell pupil on the outer centre cell (sheet 082, O). C dropped: a 2-cell darkest-tone pupil (R).
- Where: marine 082.

## Eye darts

**DART-01 Mirroring cells does nothing or glitches**
- Seen: a mirrored 3-cell window looks the same; mirrored 5x2 boxes move skin into the eye.
- Fixes: A kept: a second reference with the eyes turned, taking only cells whose averaged
  color moved by more than 18 (19 cells, all in the eye rows, on the first marine). B `or` kept
  at bust size once, where the photo's whites stay dark under the brim: swap white and pupil,
  whites lightened. `[skill]`
- Where: marine 024-040.

**DART-02 Changed cells outside the eyes**
- Check: per-cell diff of the two references; list cells outside the eye rows.
- Fixes: A kept: composite only the eye box; drop stray cells (helmet edge, cheek bulge).
- Where: marine `ai-sheet-12` (2 of 16), boss (4 left as is).

**DART-03 Every cell differs between runs**
- Cause: the palette is recomputed per run, so snapped colors drift.
- Fixes: A kept: compare raw averaged colors, then snap to the accepted colors.
- Where: shiba 052.

**DART-04 The gaze barely moves**
- Seen: the white stays in the same cell, only the iris shifts.
- Cause: equalizing kept the whitest cell, the same in both gazes.
- Fixes: A kept: keep the white farthest from the iris, so the white follows the gaze.
- Where: marine 064.

## Mouth and teeth

**MOUTH-01 Teeth as white bars or "rabbit teeth"**
- Seen: whole white cells, isolated central teeth, white dots, "the single big central tooth".
- Check: count teeth cells per row; no lone teeth cell; compare with the lip's lightness.
- Cause: the dark gaps between teeth are thinner than a cell, so the row merges into one blob.
  Under flat light teeth are beige, close to cream fur, and a snapped cell cannot be lighter
  than the palette's lightest tone.
- Fixes: A `and` kept: lift teeth in the photo before averaging, then snap (shiba).
  B `and` kept: upper row only, the lower teeth hidden by the lip. C `and` kept: ivory, not
  white, at a fixed lift (0.3 burn). D `and` kept: a teeth cell needs a teeth neighbour in its
  row. E dropped: whole teeth cells at 70% toward white ("went very badly"). `[skill]`
- Where: marine 003, 053-056; shiba 003-007.

**MOUTH-02 Teeth flat**
- Seen: a row of teeth in one tone looks like a bar.
- Fixes: A kept: a lower lift (0.2) with a falloff toward the corners (0.25), a curved row.
  B dropped: lift 0.1 (merges with skin). C dropped: one tone.
- Where: marine 057.

**MOUTH-03 Retouching one face moves another**
- Check: cell diff of every approved face after any shared-palette change.
- Fixes: A kept: per-face tones, and the shared palette built at a fixed setting.
- Where: marine 057 (222 cells moved, then 0); shiba 006-007 (a palette recomputed per sheet
  moved about 800 cells; fixed by reusing the accepted palette).

**MOUTH-04 Green or olive in the mouth**
- Seen: lower teeth or lip cells take the helmet's olive.
- Check: list the palette entries in the mouth box; no hair, helmet or suit tone.
- Fixes: A kept: exclude those tones in the mouth box; the lower teeth take the lip.
- Where: marine 069-070.

**MOUTH-05 The nose joins the mouth**
- Seen: a pink band under the nose (a second mouth), a dark red nostril (a nosebleed); closed
  lips as a pink line (lipstick), a dark red dot at a mouth corner (lipstick or blood).
- Cause: the mouth box's top row holds the nostrils.
- Fixes: A `and` kept: start the box below the nostrils. B `and` kept: dark closed-mouth pinks
  as a shared brown. C dropped: dark pixels out of the pink material (the mouth vanished).
- Where: boss 001, 008.

**MOUTH-06 Lips read as a moustache**
- Fixes: A kept: no cartoon mouth or brow strokes; realistic shading. `[skill]`
- Where: marine 015.

**MOUTH-07 The yell looks like barking**
- Cause: another character's rhythm copied as a precedent.
- Fixes: A kept: one yell held 8 frames.
- Where: boss 018-019.

**MOUTH-08 A smile reads as an emoticon**
- Seen: the old 16-cell marine's smile "almost looks like `:-)`"; every mouth too coarse.
- Check: count the rows and columns the grid leaves the mouth (2 rows x 4-6 cells at 16x16:
  only a line or an arc fits).
- Cause: resolution, not the drawing.
- Fixes: A `and` kept: a bigger grid ([BUST-05](#bust-and-crop)). B `and` kept: in angry, a
  wide-open dark mouth with separate upper teeth and a tongue (it became the maniacal laugh).
- Where: marine, before the redraw (no sheet).

**MOUTH-09 Teeth vanish in the yell**
- Fixes: A kept: leave them out; the dark open mouth with its tongue still reads as a yell.
- Where: boss 001.

**MOUTH-10 A smirk invisible at 40 cells**
- Seen: the relaxed one-corner smirk barely shows; "careful not to exaggerate".
- Fixes: A kept: leave it as it is. B dropped: raise the corner 1 cell by hand.
- Where: boss 001-009.

## Tongue

**TONGUE-01 Tongue grey, faded, or lipstick red**
- Check: a row of factors (x0.8 / x1 / x1.2 / x1.35) on one sheet; also watch the lip.
- Fixes: A kept: own tones per material (tongue, gums). B: the boost depends on the photo:
  x1.35 for a dull photo (shiba, boss), x1 for a saturated one (marine; more turned the lip to
  lipstick).
- Where: shiba 002; marine 053.

**TONGUE-02 Purple halo at the mouth corners**
- Fixes: A kept: the mouth's own tones (gone with a new base).
- Where: marine `ai-sheet-08`.

## Chin and neck

**NECK-01 The chin stretches in a head bob**
- Seen: the face goes up, the bottom of the chin stays.
- Check: compare rows around the chin in the still and raised poses.
- Cause: the chin's shadow lies in the still shared bust.
- Fixes: A kept: the neck's skin columns move with the head down to below the chin's shadow,
  so plain neck skin stretches instead.
- Where: marine 069-072.

**NECK-02 Seam row of a shared bust**
- Check: try neighbouring rows; look for a cut chin shadow or a step in the collar.
- Fixes: A kept: the row that cuts neither (row 32 on the boss).
- Where: boss 011.

**NECK-03 Neck lifted or drawn**
- Fixes: A dropped: a neck V lift ("it was better before"). B dropped: a drawn neck and collar.
- Where: marine 013, `s4`; marine on shiba 010.

## Skin

**SKIN-01 Skin grey or "zombie"**
- Check: average lightness, saturation and hue of the face cells against an accepted character.
- Fixes: A kept: warmer skin in the reference itself (marine-rebase). B `or` kept on dull
  photos: skin and browns x1.3 in the palette (first marine, superseded by A in marine-rebase;
  boss, not orange), fur gamma 1.4 (shiba, [SKIN-04](#skin)). C dropped: a boost on a
  saturated photo (turns orange).
- Where: marine 008-013, `ai-sheet-06`-`11`; shiba 013; boss 001.

**SKIN-02 A red face painted on**
- Fixes: A kept: shift the skin tones in hue, saturation and lightness, below "tomato"
  strength; levels ramp with the mouth, no step every 240 ms.
- Where: boss 017-018.

**SKIN-03 A dot on the skin**
- Check: ask whether the user noticed it; at 5 px it may read as a highlight.
- Fixes: A kept: leave it unless named (marine nose).
- Where: marine 053-066.

**SKIN-04 A character flat or pastel next to another**
- Seen: beside the marine the shiba looks pastel and flat, worst in tense.
- Check: side by side at card size; median lightness and the darkest 5% of tones (shiba 151 and
  66-95 against marine 90 and 7; after the fix shiba 122 and 38).
- Cause: flat frontal light on the reference, so only eyes, nose and mouth are dark.
- Fixes: A kept: a tone curve on the fur tones only, gamma 1.4 (pinks, whites, outline
  excluded). B `or` dropped: gamma 1.2. C `or` dropped: lighten the other character's shadows
  (flattens it).
- Where: shiba 008, 009, 011.

**SKIN-05 Olive cells on the jaw edge**
- Seen: grey-green cells on the jaw edge of a skin face, beside the mouth (marine close-up, both
  sides; the yell face, one cell each side).
- Check: cells with hue 35-120 and saturation 0.05-0.45 with at least 2 of 4 neighbours skin
  (`work11/sheet085.js`), shown as before/after crops, no marks on the art.
- Cause: the photo's dull pinkish brown there snaps to the helmet's olive greys.
- Fixes: A `or` kept: the cells set by a draft script to the nearest tone of the eye box's `noOlive`
  filter (saturation >= 0.12, hue outside 35-120), checked against the shipped letters first
  (`work11/jaw-olive.js`). B `or` dropped: a wider `noOlive` box in `pipe.js` (it moves the bust,
  relaxed and laugh too).
- Where: marine 083, 085, 086.

## Helmet, hair, fur

**HAIR-01 The cue's color is wrong**
- Seen: the helmet too light, or pushed to an olive that does not convince.
- Fixes: A kept: darken in the photo, hue and saturation kept, neutral hues only (x0.8). B
  dropped: an olive push. C dropped: x0.7 (merges with the outline on a dark card).
- Where: marine 053-055.

**HAIR-02 Edge hair and ears lost**
- Cause: an outline drawn inside the silhouette.
- Fixes: A kept: the outline outside ([OUT-01](#outline)).
- Where: boss 001-003.

**HAIR-03 The role does not read**
- Seen: without the helmet the soldier's vest reads as any tunic.
- Check: pixelate the headgear options at card size, normal and tight crop.
- Cause: the military cues (straps, stencil, tags) sit below the neck, out of the crop.
- Fixes: A kept: a cue on the head where the crop keeps it (a helmet; its brim shadow costs the
  brows and eyes). B dropped: a beret (in a tight crop any cap, its badge one cell). C dropped:
  a bandana alone. D superseded: olive locked in the palette (first marine; dropped in
  marine-rebase, [HAIR-01](#helmet-hair-fur)).
- Where: marine 007-010.

## Clothes and props

**PROP-01 A dark suit vanishes on a dark card**
- Check: contrast of the suit against the dark card (1.06 on the boss).
- Fixes: A `and` kept: key-edge pixels kept out of the suit. B `and` kept: lift +0.1.
  C dropped: +0.2 (too light, electric; a lighter suit also shows the missing lapels).
  D dropped: lapels from the photo (specks).
- Where: boss 006-007.

**PROP-02 A tie or strap breaks into specks**
- Seen: a beige dot inside the red at a tie end; two equal parallel ends read as suspenders.
- Check: list the tie-box cells with a 10-35% tie share.
- Cause: a mixed edge cell averages red, shirt and skin into beige.
- Fixes: A `and` kept: count shadowed parts too, at a 35% share. B `and` kept: mixed cells
  (10-35%) take the mean of their other pixels. C dropped: invented pointed tips.
- Where: boss 009-010.

**PROP-03 A small prop looks stuck on**
- Seen: a pin or badge of 1-2 cells reads as a stray square or a stain; dog tags became a white
  bar under the chin.
- Check: 1 cell reads as a wrong pixel, 2 or more as a badge that steals attention.
- Fixes: A kept: leave it out.
- Where: marine 012; boss.

## Bust and crop

**BUST-01 Head size differs between characters**
- Check: measure the brim or head width in cells at several crops beside the shipped ones; count
  what each crop keeps below the chin (tie rows).
- Fixes: A `and` kept: pick the crop whose head width in cells matches the shipped ones (the
  crop's bottom edge in pixels of the 1024 px panel: marine 870, boss 900). B `and` kept: a
  smaller top margin to make the character bigger without losing rows below.
- Where: marine 054-055; boss 002-004.

**BUST-02 Uneven or cut contour**
- Seen: one edge wobbling in and out, the other a straight line; a cheek bulge of two cells; a
  transparent cell inside the body; a chest falling straight for 8 rows ("it looks cut").
- Cause: the subject's axis 0.3 cells off the grid centre.
- Fixes: A `and` kept: crop on the subject's axis (centre of a column, odd width). B `and` kept:
  one symmetric profile with no one-row blips, holes filled on the shared silhouette. C `and`
  kept: a flare toward the shoulders over the last rows (steps of 3, 2, 1 rows); watch for a
  regular 45° diagonal.
- Where: shiba 005-006; marine 039.

**BUST-03 The body jumps between faces**
- Check: per-row cell diff of the busts of every face (13-23 cells a row on the marine, 14-20 on
  the boss).
- Fixes: A kept: one bust shared by every face, with the shoulders from a higher row; plan it at
  reference time.
- Where: marine 066; boss 011.

**BUST-04 A thin or tapered bust**
- Fixes: A kept: a heavier reference, full-width bust. B dropped: shoulders narrowed to 80-85%
  to leave room for the aura (the user wants the bust to the edge).
- Where: marine 019-020.

**BUST-05 Grid too small for a real face**
- Seen: at 32x32 eyes are lost, the mouth looks lopsided, eyes under a brim are two blobs.
- Check: pixelate the same reference at 32, 40 and 48 cells, every mood on one sheet, at card
  size; decide on the faces, not on paper (a review's 32 pick was made without a face).
- Fixes: A kept: 40x40 at 5 px. B dropped: 32x32. C dropped: 48x48 (2.25x the cells to draw).
- Where: marine 003-004, 008, 010.

**BUST-06 A test crop cuts the chin**
- Seen: "the chin doesn't even show", a lot of margin above.
- Check: the whole bust with chin and shoulders inside the grid before judging a test.
- Fixes: A kept: full bust cut by the bottom edge, eyes near the upper third, no headroom except
  for an effect. B dropped: the head squeezed in the upper third (loses detail).
- Where: marine 003.

## Outline

**OUT-01 The outline eats edge detail**
- Fixes: A kept: outline outside the silhouette, `#1b1511`.
- Where: boss 003.

## Sweat drop

**DROP-01 The drop is not the standard**
- Fixes: A kept: the standard hand-drawn grid, fixed blues, about 1/8 of the face. B dropped:
  a badge outside the face, a drop shrunk from a big drawing (lost its highlight). `[skill]`
- Where: shiba 012-017; marine 065.

**DROP-02 No room above the eye line**
- Seen: under a helmet only 2 forehead rows are free.
- Fixes: A kept: the temple beside the eye, below the brim. B dropped: half on the helmet
  (reads as rain). `[skill]`
- Where: marine 065.

**DROP-03 The drop reads as a crystal, a hole or a tear**
- Seen: a symmetric drop with a light centre column looks faceted; a downsampled drop is a
  "blue hole"; a drop at eye level by the eye corner reads as a tear.
- Check: the drop is the lightest patch near it; the 1-cell tip is not the lightest; the mass is
  low; it stays clear of the eye corner in every frame.
- Cause: a symmetric shape, the highlight on the centre column, a shade ramp much darker than
  the skin (fixed since by the standard's shade blue).
- Fixes: A `and` kept: the hand grid, by role from the top: tip (body); shade, light, body;
  highlight, body, body; three body; shade, body, shade. The blues are the standard's
  (`SKILL.md`, `tense.sweat`); the letters change with each palette. B `and` kept: start the
  slide a row higher so it ends above the eye. C dropped: selout (a bead) and glass (no value contrast). D dropped: a right-side
  highlight. `[skill]`
- Where: shiba 012, 014, 016, 017.

**DROP-04 Drop size copied from another head**
- Seen: the shiba's big drop on the marine: "its head is smaller".
- Check: compare the drop with the face's width, not with the other character.
- Fixes: A kept: size by face width, about 1/8. B superseded: the first marine kept its older
  2x3 drop (moving it meant redoing 7 frames); marine-rebase gave it the standard grid
  ([DROP-01](#sweat-drop)). `[skill]`
- Where: shiba 015, 017; marine 065.

## Close-up

**CLOSE-01 Bust fixes missing in the close-up**
- Check: rebuild every bust fix on the tighter crop (whites, teeth, corners, palette, contour
  to the edges, no outline on frame edges).
- Where: shiba 054; marine 026-031, 067-068.

**CLOSE-02 The close-up drop covers the brim**
- Fixes: A kept: move it lower, on the temple.
- Where: marine 067.

**CLOSE-03 A close-up strip reads as a mask**
- Seen: a wide eye strip floats mid-sprite with empty space above and below.
- Check: the close-up fills the same square as the bust, so the card keeps its shape.
- Fixes: A dropped: the strip. B kept: a square push-in, held once when tense starts, cut on a
  matching gaze. C dropped: bust and close-up alternating all the time. `[skill]`
- Where: marine 026-032.

**CLOSE-04 A held close-up looks frozen**
- Seen: "the eyes don't turn and the drop doesn't move".
- Check: list what moves in every stretch held for seconds.
- Fixes: A dropped: one frame held 4.5 s. B kept: the gaze changes and the drop slides frame by
  frame. C dropped: mirroring the whole face (the light flipped, the face trembled).
- Where: marine 032-034.

## Effects

**FX-01 An effect pixelated from a picture**
- Seen: pale, flat fire; an aura dominated by pale yellow reads as a halo; flames cut by the
  sprite's top edge.
- Cause: procedural flame effects tuned for tall columns become blobs when shrunk to a few cells.
- Fixes: A `and` kept: draw it in code (distance plus loop noise in bands); small flames by hand.
  B `and` kept: 120 ms frames (flames flicker about 10 times a second; 250 ms looks jerky).
  C `and` kept: sparks that rise, fall in an arc and cool from pale yellow to red. `[skill]`
- Where: marine 041-048.

**FX-02 An effect moves with the face**
- Seen: eye flames move closer and apart when the face changes.
- Check: list the anchor points per face; compare across the faces of one phase.
- Fixes: A kept: one pair of anchors for every face, between the faces' eyes.
- Where: marine 071.

**FX-03 An effect reads as an object**
- Seen: a cloud as a hat, a moon or gauge as a badge or clock, a sky band as a ceiling, nose
  puffs as a moustache, ear puffs as earmuffs or elf ears, a hood as hair, horns as a robot, a
  solid cross as first aid, a thermometer as phallic.
- Check: look at it at card size and name what it looks like before showing it; things that
  fill the empty space beside the body look stuck on.
- Fixes: A dropped: each of these. Keep effects that do not draw a shape on the head.
- Where: shiba 018-019, 028, 040-041; boss 016, 020-023, 026.

**FX-04 Smoke or mist reads as grain, halo or tile**
- Check: count the changed cells per calm frame.
- Fixes: A `and` kept: steady emission, smoothstep falloff, 4-6 alpha steps, fast drift (the
  shiba's mist changes 12-15% of its cells a frame, chosen by the user over a slower rule).
  B dropped: many small puffs (salt and pepper), a field hugging the outline (halo), a square
  background (tile), a slow drift with 2 alpha steps ("too static, a hairdo").
- Where: shiba 037, 040-045; boss 024-025.

**FX-05 An effect appears all at once**
- Seen: also a speck above the head first, then the whole mist at once.
- Fixes: A kept: grow it over the intro, alpha scaled over the whole shape, eased (1.2).
- Where: shiba 055; boss 033-035.

**FX-06 Bolts end in the air or change path**
- Seen: a side bolt stopping mid-height; extended to the bottom edge in the margin it reads the
  same.
- Fixes: A kept: bolts reach the ground behind the body (a side bolt bends inward behind the
  shoulder); a return stroke reuses the path.
- Where: shiba 046-051.

**FX-07 A sign unreadable at size**
- Seen: at 9x9 an anger mark reads as arrows, a window, a crosshair, a sun, a bow tie.
- Check: 9x9 against 11x11 on both cards.
- Fixes: A kept: 11x11 or more, four arcs bowed toward an empty centre, deep reds (`#b0081c`,
  `#8a0014`) over the skin, in front of a corner of the head; a tremble of 1 cell, no throb.
  B dropped: a dark 1-cell rim, thicker arcs (tips touch), placed behind the head (looks cut).
- Where: boss 026-032.

**FX-08 Rain reads as specks**
- Seen: slanted rain at 40 cells is sparse dashes; the user called it "ridiculous".
- Fixes: A kept: no rain and no cloud; bolts come down from the top edge.
- Where: shiba 018-019, 022-023.

**FX-09 An effect only at the sides frames the character**
- Seen: bolts only in the side margins "only frame him".
- Check: some of the effect passes behind the character, hidden by the silhouette.
- Fixes: A `and` kept: near bolts behind the head, with backlight on the head's edge. B `and`
  kept: far bolts thin and short, no halo, in a hazy dull violet. C `and` kept: a random-walk
  path held inside the margin (it had wandered behind the face and vanished).
- Where: shiba 022-025.

**FX-10 A cartoon part beside a photo-shaded face looks like a joke**
- Seen: clip-art steam puffs and a flat, crisp wall gauge beside the realistic face; the user
  called it a joke.
- Check: at card size, does each drawn part share the face's shading and value? A cartoon sign
  must earn its place, as the sweat drop did.
- Fixes: A kept: soft effects in code with alpha steps ([FX-04](#effects)). B dropped: cartoon
  puffs, the flat gauge.
- Where: boss 016, 021, 022.

**FX-11 An effect placed on estimated coordinates covers the head**
- Seen: the anger mark at estimated coordinates lay over the dome.
- Check: measure the effect's cells against the bust's silhouette in every frame, tremble
  offsets included.
- Fixes: A kept: move it by the measured overlap; no cell over the bust unless it is meant to be
  in front.
- Where: boss 026.

**FX-12 An effect carries an unintended meaning**
- Seen: a nosebleed means arousal in manga; a Western devil (curled horns, tail) does not belong
  to a Japanese boss; monsters drawn over a Japanese face recall WWII propaganda.
- Check: before drawing, name what the sign means in the character's culture and in the history
  of caricature.
- Fixes: A kept: no nosebleed (steam, then smoke). B kept: no ethnic feature exaggerated; the face
  stays human and realistic. C superseded: the oni shadow instead of a Western devil (dropped
  on 022).
- Where: boss concept (history items 1 and 28).

## Light on the card

**LIGHT-01 A white core vanishes on a light card**
- Seen: also a thin bolt lost in the afterglow, and the flash washing out the muzzle.
- Check: judge the effect on a light card first; `tests/theme-check.sh` on a light and a dark
  theme.
- Fixes: A `and` kept: a darker violet edge always beside the bolt's core and a lilac halo round
  the side bolt. B `and` kept: fire is a material, all hex, its core pale yellow, never white.
  C superseded: the `foreground` role as the core (shiba drafts; playful characters ship fixed
  hex only, `SKILL.md` "Colors").
- Where: shiba 028, 031-037, 043; marine-inferno design.

**LIGHT-02 Light spreads too far**
- Fixes: A kept: light only within a few columns of the strike.
- Where: shiba 045.

## Palette and export

**PAL-01 More colors than letters**
- Check: count all phases together against the 91 printable ASCII letters.
- Fixes: A `or` kept: no fit when they fit (marine 42). B `or` kept: quantize angry only, every
  day color exact (shiba 395, boss 110).
- Where: shiba 056; boss 036; marine task 1.4.

**PAL-02 A pixel the palette does not hold**
- Seen: a first exporter gave a new letter to any color, even a wrong one.
- Check: the exporter stops on it, naming the pixel; decode the theme JSON against the frames.
- Fixes: A kept: fix the palette once, so an unknown color, transparency included, stops the
  export.
- Where: shiba-storm, marine-rebase.

**PAL-03 Key spill at the edges**
- Seen: the background blue left on edge pixels makes a dark suit look electric.
- Fixes: A kept: keep key-edge pixels out of the material.
- Where: boss 006-012.

**PAL-04 A sheet on disk older than an accepted fix**
- Check: rebuild accepted sheets from the scripts; any difference names an older file.
- Fixes: A kept: replace the sheet and record the difference.
- Where: marine 068.

**PAL-05 Dither reads as stray squares**
- Cause: each cell is a solid square on the card, so a dither cell is not a blend.
- Fixes: A kept: no dither; flat tones. `[skill]`
- Where: marine-inferno design.

**PAL-06 Draft scripts do not reproduce the shipped frames**
- Seen: the shipped effect script, run again, differs from `themes/<theme>.json` in 10 tones.
- Cause: a fixed remap (skin saturation x1.3) applied afterwards to the palette hex only.
- Check: before moving shipped code onto a new base, run it and compare cell by cell with the
  shipped JSON; explain every difference.
- Fixes: A kept: record the remap; the new base takes no boost.
- Where: marine-rebase task 1.1 (history item 29).

**PAL-07 The exporter refuses semi-transparent cells**
- Seen: the mist's alpha runs 0.22-0.8; the first exporter took alpha 0 or 255 only.
- Fixes: A kept: every alpha step is an exact letter (`#rrggbbaa`), never quantized (the boss
  smoke's 18 steps kept exact).
- Where: shiba-storm; boss 036.

## Flashes

**FLASH-01 More than two flashes a second**
- Seen: the first night loop reached about 3 flashes a second.
- Check: the counter in `tests/themes.test.mjs` on a light and a dark card. Repeat a short loop
  until every 1 s window is full, and measure the whole sprite and each half (top, bottom, left,
  right): an average over the whole sprite dilutes a local flash.
- Fixes: A kept: one flat flash per near strike, an afterglow. B kept: color ramps, no step
  every 240 ms. `[skill]`
- Where: shiba 026-036; boss 017-018.

## Animation and timing

**ANIM-01 Everything lands on the same frame**
- Fixes: A kept: stagger effects over the intro.
- Where: boss 033.

**ANIM-02 The intro replays or the frames rewind**
- Cause: before `loopFrom` every phase restarted from frame 0, so a growing fire went back to
  small on every loop.
- Fixes: A `and` kept: a build-up that plays once, then a loop of the final state (`loopFrom`).
  B `and` kept: `Logic.sameArt`; reset only on the first open.
- Where: marine-inferno design and plan review.

**ANIM-03 A gif on disk is not the current version**
- Check: verify timings from `themes/<character>.json` and `character.json`, not an old gif.
- Where: marine 069.

**ANIM-04 The punchline face dominates the loop**
- Seen: "someone might glance away and see just a man laughing".
- Check: add up how long each face shows in a loop; the phase's own face holds most of it.
- Fixes: A kept: 8 laugh frames, then 16 yell frames, the jolt on the first laugh. B dropped: a
  laugh-only loop.
- Where: marine 045-048.

## Layout

**LAYOUT-01 The bust leaves the title-to-caption band**
- Check: `tools/shoot-card.sh` with a short and a three-line title.
- Where: marine-inferno, marine-rebase.

**LAYOUT-02 A sprite costs too much CPU**
- Fixes: A kept: one `Canvas` instead of one `Rectangle` per cell.
- Where: marine-inferno.

**LAYOUT-03 The caption floats between countdown and buttons**
- Check: measure the gaps with the font metrics, not the item boxes.
- Fixes: A kept: `Logic.unusedDescent` gives the countdown's unused descent to the gap.
- Where: marine-inferno layout review.

## Process

**PROC-01 A sheet the user cannot read**
- Seen: too many images or new things on one sheet; "it got worse"; asked for two fixes, seven
  things changed.
- Fixes: A `and` kept: one new thing per sheet, beside the accepted version. B `and` kept: few
  images, options lettered A/B/C, the pick named; one option is called final. C `and` kept: go
  back to the cause or the approved version, never patch a rejected trial.
- Where: marine 011-012, 019, 059-060; boss 022.

**PROC-02 A side effect on approved art**
- Check: cell diff of every approved face after each change.
- Fixes: A kept: report it to the user and record it in the history.
- Where: marine 057, 064, 068; shiba 006-007.

**PROC-03 Faces from imagination**
- Fixes: A kept: always from a reference, pixelated. `[skill]`
- Where: marine 012.

**PROC-04 A part drawn by a subagent gets rejected**
- Seen: "every time you launched the expert it seemed not very expert".
- Cause: the concept was wrong (a dial with a needle is a clock); the subagent never saw the
  user's verdicts; several new things on one sheet.
- Fixes: A `and` kept: a subagent only for a small part whose shape is agreed, briefed with the
  codixel skill and the user's past verdicts, its work judged before it is shown, never called
  an expert. B `and` kept: for a design question, an outside read-only reviewer.
- Where: boss 016, 022, 026.
