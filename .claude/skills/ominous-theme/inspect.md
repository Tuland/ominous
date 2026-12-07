# Inspecting grids

`tools/grid-inspect.mjs` answers the questions a review or a drawing session asks about a
character's frames: what a region looks like, what changed between two frames or since a commit,
where a color sits, and what the palette holds. Reach for it before writing a script of your own.

It is **read only**: it reads the theme file, may run `git show` and `tools/draw-themes.py
--check`, and writes nothing, so it is allowed in a read-only review. When it cannot answer your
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
Exit status: 0 done, 1 the theme cannot be read, has no sprite, or git failed, 2 bad usage (the
message names the valid range).

## Commands

**`show <theme> <phase> <frame> [--rows A-B] [--cols A-B]`**: a frame, or a crop of it, with
row numbers on the left and column numbers above (tens, then units). Use it to look at a region
before and after a change, or around a box `find` reported.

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

## Untrusted themes

A user theme's letters and palette values can be anything. Every character outside printable
ASCII is printed as `\uXXXX`, so a theme cannot send terminal control sequences; a theme the card
would drop is "no sprite", never shown as if it were valid.
