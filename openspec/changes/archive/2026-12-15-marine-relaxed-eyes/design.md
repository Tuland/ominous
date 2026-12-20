# Design

## Context

See proposal.md, "Why". The marine's frames reach the repository through drafts that git ignores:
`drafts/marine/work11/frames.js` writes every approved frame to `drafts/marine/frames-rebase/`
(relaxed from `base40/relaxed.png`, read as it is; tense from `closeup.js`; angry from `angry.js`)
and checks them; `drafts/marine/work11/export.js` turns those PNGs into
`tools/art/marine/<phase>.txt` with the fixed letters of `work11/palette.json`; then
`tools/draw-themes.py` writes `themes/marine.json`. The skill's standard `art.grids` says frames
reach the repository only as text grids from a draft exporter, never retyped.

What the sheets measured on the reference photo (`drafts/marine/work11/src/relaxed.png`, crop
k=23.528 px per cell, x0=53, y0=-71):

- The sprite is symmetric about column 19 on every row from 3 to 35: an odd width, so a mirror
  is c -> 38-c. Sheets 073-075 mirrored on 39-c by mistake (half a cell off).
- Row 17 holds the eyebrows (dark band at 17.25-17.75), row 18 the eye opening (18.4-19.1).
- On row 18 the photo's cell means are nearly symmetric (14:81 15:57 16:46 17:47 |
  21:53 22:43 23:51 24:84, `tools/grid-inspect.mjs photo` with that crop), but the shipped frame turned columns 14 and 24 into skin `)` (109)
  and kept its darkest cells at 16-17 and 21-22, next to the nose.
- The brows (row 17) are nearly as dark as the eyes at this scale (darkest brow cells 59, 59 | 57,
  66 against the eye cells 46, 47 | 53, 43 on row 18), so the two rows
  read as one band once the eye is drawn full width.

## Goals / Non-Goals

**Goals:**

- Ship exactly the cells the user chose on sheet 082 (option W), through the draft road above.
- Record the defects and the fixes in `checks.md`, by part, for the next character.
- Give reviewers and drawing sessions a tool for the two measurements they otherwise script by
  hand: a frame's mirror symmetry, and a reference photo under the cell grid.

**Non-Goals:**

- Re-pixelating the marine or changing the pipeline (`pipe.js`): every other approved cell stays.
- The tense and angry frames (tense has its own gaze cells from `ai-sheet-12`; angry's embers
  cover the eyes).
- The other characters, the release, `preview.png`.
- `tools/art/marine/storyboard.json`: the relaxed phase stays one still frame, so its scene does
  not change.

## Decisions

### The 11 cells are set by a draft script on the approved frame, not re-pixelated

A new `drafts/marine/work11/eyes-relaxed.js` exports one function that takes the relaxed frame
and sets the 11 cells by palette letter (colors from `palette.json`), refusing to run unless each
of the 11 cells holds its shipped letter (every new letter differs from the shipped one, so exactly
11 cells change). `frames.js` calls it on both of its loads of `base40/relaxed.png` (the frame it saves and
the one it compares the saved file with), so a rerun of the whole road keeps the fix and
`base40/relaxed.png` stays the pipeline's output.

Alternatives: change `pipe.js` to sample the eye row from the eye opening's dark pixels only (the
separate consult's procedure, candidate K): dropped, it made 4-cell dark bars ("TV censorship")
and a pipeline change could move other approved cells. Mirror one eye onto the other (B-J):
dropped, it copied the averaged, nose-ward shape and put the eyes too close or, moved apart,
unnatural.

### The cells, and why

On row 18 each eye is 4 cells, `1554` (columns 14-17) and `4551` (21-24), mirrored on column 19:
lighter ends (`1`, from the photo's 81 and 84; `4` at the inner corners) and a 2-cell iris
centre `5`. No pupil cell: a 4-cell eye has no centre cell, a 1-cell pupil on the outer centre
cell made the eyes look outward (sheet 082, O), and a 2-cell `3` pupil (R) was not chosen. On
row 17 the brows go one tone lighter (`4` -> `1`, `1` -> `*`) and become symmetric
(`1**11*$$)*11**1`, columns 12-26), so brows and eyes separate. Row 19, column 17 (`*`, a
shadow the right eye does not have) becomes `)`. All letters are already in the palette:
`palette.size` stays 42. The cells that change (the strings above also hold cells that stay):

| Row | Columns | From -> to |
|-----|---------|------------|
| 17 | 12, 14, 15, 16, 22 | `4`->`1`, `1`->`*`, `4`->`1`, `4`->`1`, `4`->`1` |
| 18 | 14, 15, 17, 23, 24 | `)`->`1`, `4`->`5`, `5`->`4`, `4`->`5`, `)`->`1` |
| 19 | 17 | `*`->`)` |

Row 18 keeps the shipped differences outside the eyes ((18,12)/(18,26), (18,13)/(18,25),
(18,18)/(18,20)) and row 17 keeps (17,18)/(17,20): they are skin and nose shading, not eyes.

### Version 2.1.0

The schema's rule: a minor version is a change to an approved look. The marine test pins the
version, so it moves with it.

### checks.md

New entries at the end of the Eyes section (IDs are never renumbered): the eye's dark mass
sliding toward the nose under cell averaging (with the per-column check against the photo and the
odd/even axis check), brows merging with the eyes into a bar, and a single pupil in an even-width
eye. Each lists the fixes kept and dropped with the sheet numbers.

### `grid-inspect mirror`: the axis from the silhouette, the pairs that differ

For each row of the range (default: every row with a cell), the first and last non-transparent
cells give a sum a+b; the most common sum s over the range is the axis (s/2: a column when s is
even, between two columns when odd). Rows whose silhouette has another sum are listed, not hidden
(the marine's bust rows 36-39 are wider). For each row, the pairs (c, s-c) with c < s-c whose
letters differ are printed with both letters and their lightness (0.3R + 0.59G + 0.11B of the
palette value, as the drafts' pipeline measures it; a role such as `accent` or `transparent` has
none and prints its value). Pure function over the normalized theme, like `show` and `diff`.

Alternative: take the axis as an argument. Dropped: the mistake it guards against is a wrong axis
(sheets 073-075 used 19.5 on a 19-centred sprite); the tool states the axis it found.

### `grid-inspect photo`: the pipeline's cell grid over a reference image

`--crop k,x0,y0` is the crop of the drafts' pipeline (`load()` and `cellPixels()` in `pipe.js`);
its parameters live in the drafts, which the repository does not hold, so they are an argument
(k > 0, x0 and y0 whole numbers, y0 may be negative). Cell (c, r) covers the image pixels with x
in [x0 + floor(c*k), x0 + floor((c+1)*k)) and y in [y0 + floor(r*k), y0 + floor((r+1)*k)), as
`cellPixels` does; pixels outside the image or with alpha 0 are skipped, and the count says so.
`--band A-B` (fractional rows, e.g. 18.25-19.2: an eye opening without the lid; exclusive with
`--rows`) uses y in [y0 + floor(A*k), y0 + floor(B*k)) and prints one line per column. Per cell or
column: pixel count, mean and minimum lightness, the 10th percentile, and with `--below N` the
count of pixels under N. Lightness is 0.3R + 0.59G + 0.11B on 0-255, the pipeline's `luma`. With
`--theme T`, the nearest palette letter of the mean color (each channel's mean, rounded), and with
`--below` of the dark pixels' mean color, by the pipeline's distance (2dR² + 4dG² + 3dB², `P.nearest`
in codixel), among the theme's opaque `#rrggbb` values only.

PNG decoding uses only Node's `zlib`: 8-bit RGB and RGBA, non-interlaced, all five filters. The
reader checks the signature, reads chunks by their length (a length past the end of the file is
status 1), concatenates every IDAT in order, skips ancillary chunks, and refuses any critical chunk
other than IHDR, IDAT and IEND, and any other color type, bit depth or interlace (status 1, naming
it). Codixel's decoder is not used: it lives in a git-ignored folder that CI does not fetch, and it
sets no size limit. Limits: a regular file only (opened without blocking, so a fifo or a device is refused, never
read); its size, from `fstat` on the open file before reading, at most 64 MiB, and at most one byte
past that size read, so a file that grows meanwhile is refused; each side at most 8192 pixels; `inflateSync` capped at the exact decoded size,
height * (1 + width * bpp) with bpp 3 or 4, so a crafted file cannot exhaust memory. The path and
anything from the file are printed through `safe()`. The decoder and the measurement are exported
functions, like `show` and `diff`, so the unit tests call them directly.

Alternatives: a dependency (`pngjs`, `sharp`): dropped, the tool has none and needs only two
color types. ImageMagick through `execFileSync`: dropped, a subprocess for every read and a
format zoo the tool does not need.

## Risks / Trade-offs

- [The brows are lighter than in the photo] -> chosen on the sheets for legibility at 5 px a
  cell; the marine keeps the photo's shading everywhere else.
- [A rerun of `frames.js` without `eyes-relaxed.js` would undo the fix] -> `frames.js` calls it,
  and `tests/run.sh` compares the grids with `themes/marine.json`, so drift shows.
- [A PNG reader is new attack surface in a dev tool] -> local files only, the size limits
  above, refusal of every format but two, unit tests with malformed files.
- [`photo` reads files in `drafts/`, which CI does not have] -> its tests build small PNGs in
  memory; nothing in CI needs a reference photo.
- [Light or dark card] -> the sheets show both; the card is checked with `tools/shoot-card.sh`,
  and `tests/theme-check.sh` only if the user agrees (it switches the Omarchy theme).
