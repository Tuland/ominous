# Making a theme

A theme is a JSON file named `<name>.json`, with `<name>` made of `a-z`, `0-9`, `_` and `-`.
Put it in `~/.config/omarchy/ominous/themes/`; a file there with the name of a shipped theme
replaces its colors and its art, not what it says: to change that, use
[`captions`](themes.md#change-a-phrase). Then pick it and look at it:

```bash
omarchy-shell ominous theme mytheme
omarchy-shell ominous preview "angry playful"
```

Edits are picked up on save, once the file has been still for a tenth of a second. If a theme is
missing or is not valid JSON, the mode falls back to its default theme and
`omarchy-shell ominous status` reports the error in `themeError`.

## Format

```json
{
  "progress": false,
  "palette": { "k": "background", "s": "#c88a5a", ".": "transparent" },
  "phases": {
    "relaxed": { "color": "accent", "caption": "All quiet.", "frames": [["....", ".ss."]] },
    "tense":   { "color": "accent", "frameMs": 900, "frames": [["....", ".ss."], ["....", "ss.."]] },
    "angry":   { "color": "urgent", "caption": "Late!", "frameMs": 250, "shake": true, "frames": [["....", ".ss."]] }
  }
}
```

| Key | Meaning |
|---|---|
| `emoji` | Optional. One emoji shown beside the theme's name in the [bar panel](usage.md#bar-panel), never on the card. One emoji only: a sequence joined by zero-width joiners or a flag counts as one, two side by side do not. Missing or invalid: the panel shows 👤. |
| `progress` | `true` draws a thin progress bar along the card's bottom edge. |
| `palette` | Sprite only. One character per color; characters not listed are transparent. |
| `phases.<relaxed\|tense\|angry>.color` | Signal color of the countdown, the selected button and the bar. Unset: accent, a blend of accent and urgent, urgent. |
| `phases.*.caption` | One line of plain text under the countdown (80 characters at most). Not used in a file named `marine`, `shiba` or `boss`: those speak their own lines, or yours from [`captions`](themes.md#change-a-phrase). |
| `phases.*.frames` | Sprite frames: lists of equal-length text rows, each cell one palette character. At most 40x40 and 64 frames per phase, and every frame of every phase has the same size. A phase with no frames (or `[]`) shows no sprite. |
| `phases.*.frameMs` | Time per frame, 80–5000 ms (default 500). |
| `phases.*.loopFrom` | The first looped frame: the frames before it play once as an intro, then the frames from it to the last repeat. A whole number below the frame count; anything else means 0 (every frame loops). The intro plays again when the card opens, the phase changes or the mode switches, not when the meeting's details change on an open card. In tense the intro plays whole or not at all: when tense begins on an open card, the intro plays if it fits the tense threshold; when the card opens, or its sprite restarts, already in tense, it plays if it fits the time left to the start. Otherwise the frames start at `loopFrom` (the intro is `loopFrom` x `frameMs`). `fullTenseIntro` turns tense earlier for an intro of at most 15 s; a longer one shows only when `tenseSeconds` covers it. |
| `phases.angry.shake` | `true` shakes the sprite once when the meeting starts; with a `loopFrom` in angry, once when its loop starts instead. |

Colors are palette roles (`accent`, `urgent`, `foreground`, `muted`, `background`,
`transparent`), which follow the current Omarchy theme, or hex (`#rgb`, `#rrggbb`, `#rrggbbaa`).
A sprite cell in a hex color with alpha is drawn over the card, which shows through it: `#00000080`
darkens the card behind by half. A sprite that is malformed is ignored; the colors and captions of the theme still apply.

## Tips

- The card draws each cell as a whole-pixel square, 5 screen pixels at the default scale (7
  before sprites grew to 40x40), so the art stays crisp at any scale: a 16x16 sprite is 80 pixels
  wide, a 40x40 one 200.
- Use roles for outlines and accents, so the character fits light and dark Omarchy themes alike.
- Keep relaxed to one still frame and let the animation grow toward angry, as the shipped themes
  do.
- `reset` is a command word, so a theme named `reset` can only be chosen in `ominous.json`.
