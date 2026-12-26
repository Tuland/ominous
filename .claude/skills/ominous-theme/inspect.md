# Inspecting grids

`tools/grid-inspect.mjs` answers the questions a review or a drawing session asks about a
character's frames: what a region looks like, what changed between two frames or since a commit,
where a color sits, what the palette holds, how each phase plays, how light a region is, and
whether a frame is symmetric; and how a reference
photo measures under the cell grid. Reach for it before writing a script of your own.

It is **read only**: it reads the theme file (and, for `photo`, a PNG), may run `git show` and
`tools/draw-themes.py --check`, and writes nothing, so it is allowed in a read-only review. When it cannot answer your
question, a script of your own is still fine: say which question the tool could not answer, so
the tool can grow.

## What it reads

The theme file, `themes/<theme>.json`, through `Logic.normalizeTheme`: the frames as the card
sees them, not the `.txt` grids in `tools/art/<theme>/`. A theme argument is a shipped name
(`marine`, `shiba`, `boss`) or a path to a theme file ending in `.json` (a user theme).

Before reading a shipped theme it runs `tools/draw-themes.py --check`. When the grids were edited
and the theme files not redrawn, it warns on stderr:

```
grid-inspect: warning: tools/draw-themes.py --check did not pass, the frames may be out of date with tools/art/:
  themes out of date with tools/draw-themes.py: marine (run tools/draw-themes.py)
```

and goes on with the frames on disk. Run `tools/draw-themes.py` to redraw them (that writes the
theme files: in a read-only review, report it instead).

Rows, columns and frames count from 0, as in the grid files; a range `A-B` includes both ends.
Exit status: 0 done, 1 the theme or the image cannot be read, has no sprite, or git failed, 2 bad
usage (the message names the valid range).

## Commands

**`show <theme> <phase> <frame> [--rows A-B] [--cols A-B] [--mean]`**: a frame, or a crop of it,
with row numbers on the left and column numbers above (tens, then units). Use it to look at a
region before and after a change, or around a box `find` reported. `--mean` adds one line: the
mean lightness (`L`, as `photo` measures it) of the cells shown that have a `#rrggbb` value, to
compare a region of the art with the same region of the reference photo.

```
$ tools/grid-inspect.mjs show marine tense 3 --rows 28-31 --cols 12-24
tense frame 3 of 12, 40x40, rows 28-31, cols 12-24
     1111111122222
     2345678901234
 28  2((()*1111*((
 29  2)11@@@@@@@11
 30  ((26=======66
 31  2662($*11)(26
```

```
$ tools/grid-inspect.mjs show marine tense 3 --rows 28-31 --cols 12-24 --mean | tail -1
mean L 130 over 52 of 52 cells (the rest transparent or a role)
```

**`diff <theme> <phase> <a> <b> [--bands A-B,C-D,...]`**: the cells that differ between two
frames of a phase, each with its letters and their palette values. `--bands` groups them by row
range (say, the hair, the face, the mouth); cells in no band come last.

```
$ tools/grid-inspect.mjs diff marine angry 9 10 --bands 0-27,28-39
angry: frame 9 -> frame 10
801 cells differ
rows 0-27: 643
0,8: . (transparent) -> # (#8e1f12)
...
rows 28-39: 158
...
in no band: 0
```

**`diff <theme> <phase> <a> [--ref <rev>] [--bands ...]`**: one frame against the same frame at
a git revision, `HEAD` by default (what this change did to the frame), or a tag such as `v0.3.5`.
Shipped themes only. Frames of another size, or a phase with another number of frames at the
revision, are reported with both numbers and not compared.

```
$ tools/grid-inspect.mjs diff marine relaxed 0
relaxed: frame 0 at HEAD -> now
0 cells differ
```

**`diff <theme> [--ref <rev>]`**: the whole theme against the same theme at a revision, in one
run instead of a loop over every frame: per phase the frame counts, each changed frame with its
count of changed cells, frames added or removed, and the other fields that differ (`color`,
`caption`, `frameMs`, `shake`, `loopFrom`); then the palette letters added, removed or changed,
and the other top-level keys that differ. Shipped themes only. For the cells of one frame, follow
up with the one-frame form.

**`find <theme> <letter-or-value>`**: where a letter sits, per phase and frame: the count, the
bounding box and the cells. One character is always a letter (marine's `#` is a letter);
anything longer is a palette value as written (`#1c1c3180`, `transparent`, `accent`), and finds
every letter with that value. For the shape around it, `show` the box.

```
$ tools/grid-inspect.mjs find boss '#'
letter # (#1b1511)
3679 cells in all
relaxed 0: 82 cells, rows 1-31, cols 0-39
  1,17 1,18 1,19 ...
```

**`palette <theme>`**: every letter with its value and its cells per phase, then the letters that
share a value, the letters no frame uses, and the letters frames use that the palette lacks.

```
$ tools/grid-inspect.mjs palette shiba
91 letters
0  #503c34  relaxed 0, tense 0, angry 1529
1  #907154  relaxed 57, tense 888, angry 498
...
shared values: none
unused letters: none
letters not in the palette: none
```

**`phases <theme>`**: one line per phase, as the card plays it: frame count, size, `loopFrom`,
`frameMs`, and the seconds of the intro (the frames before `loopFrom`, played once) and of one
loop. Use it before reading a timing off the art files by hand.

```
$ tools/grid-inspect.mjs phases marine
relaxed: 1 frames, 40x40, loopFrom 0, frameMs 500, intro 0 s, loop 0.5 s
tense: 12 frames, 40x40, loopFrom 8, frameMs 900, intro 7.2 s, loop 3.6 s
angry: 34 frames, 40x40, loopFrom 10, frameMs 120, intro 1.2 s, loop 2.88 s
```

**`mirror <theme> <phase> <frame> [--rows A-B]`**: is the frame symmetric, and on which axis?
The axis comes from the silhouette: the most common sum of each row's first and last filled
cells, a column for an odd width (mirror c -> 38-c on the marine) or between two columns for an
even one. Rows whose silhouette is centred elsewhere are listed, not hidden; then each mirrored
pair that differs, with both letters, their values and their lightness (`L`, 0.3R + 0.59G + 0.11B
as the drafts' pipeline measures it; a role such as `accent` or `transparent` has none). Never
mirror by hand on a guessed axis: sheets 073-075 used 19.5 on a sprite centred on 19.

```
$ tools/grid-inspect.mjs mirror marine relaxed 0 --rows 17-18
relaxed frame 0 of 1, 40x40, rows 17-18
axis: column 19 (odd width: c -> 38-c), from 2 of 2 rows with a cell
rows with another centre: none
4 pairs differ
17,18: $ (#a56e5c, L 125) | 17,20: ) (#91604e, L 109)
18,12: * (#7d5040, L 92) | 18,26: ) (#91604e, L 109)
...
```

**`photo <png> --crop k,x0,y0 (--rows A-B | --band A-B) --cols A-B [--below N] [--theme T]`**:
a reference image under the 40-cell grid of the drafts' pipeline (`pipe.js`, `load()` and
`cellPixels()`): `k` pixels a cell, the grid's top-left corner at pixel `x0,y0` (`y0` may be
negative). The crop lives in the drafts; the marine's relaxed photo
(`drafts/marine/work11/src/relaxed.png`) is `--crop 23.5278,53,-71`. Per cell: pixel count
(pixels outside the image or transparent are skipped and counted), mean, minimum and 10th
percentile lightness; `--below N` counts the pixels darker than N; `--theme T` adds the palette
letter nearest the mean color, and with `--below` the one nearest the dark pixels' mean
(codixel's distance, opaque `#rrggbb` values only). `--band A-B` takes fractional rows, such as
an eye opening without its lid, and prints one line per column. Use it to check where a feature's
darkness really sits before redrawing cells, column by column against the frame.

```
$ tools/grid-inspect.mjs photo drafts/marine/work11/src/relaxed.png --crop 23.5278,53,-71 --band 18.4-19.1 --cols 14-17
image 1024x1024, crop k=23.5278 x0=53 y0=-71, lightness 0.3R + 0.59G + 0.11B
band rows 18.4-19.1 (pixel rows 361-377)
col 14: 391 px, mean 56, min 4, p10 11
col 15: 408 px, mean 34, min 5, p10 10
col 16: 391 px, mean 47, min 8, p10 18
col 17: 408 px, mean 45, min 16, p10 25
```

It reads only regular files holding 8-bit RGB or RGBA PNGs, not interlaced (convert others first), at most 64 MiB and
8192 pixels a side; anything else is refused with status 1.

## Untrusted themes

A user theme's letters and palette values can be anything. Every character outside printable
ASCII is printed as `\uXXXX`, so a theme cannot send terminal control sequences; a theme the card
would drop is "no sprite", never shown as if it were valid. The same holds for an image's path
and chunk names; its decoded data is capped at the size its header gives.
