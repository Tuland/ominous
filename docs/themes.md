# Themes

Ominous has two modes, **professional** and **playful**, and each uses one theme. Flip the mode
with `M` or the switch on the card; choose each mode's theme from a terminal. The playful mode
can also show a different character on each card: see [random characters](#random-characters).

## Shipped themes

| Theme | Mode by default | Look |
|---|---|---|
| `classic` | professional | No art. The phase color on the countdown and a thin progress bar along the bottom edge. |
| `marine` | playful on [older installs](configuration.md#defaults-across-versions); the fallback when a playful theme cannot be used | A soldier in a worn helmet and camouflage, drawn as a 40x40 bust: calm → a standoff, eyes darting, a sweat drop and one close-up on his stare → his eyes catch fire, flames and sparks rise around him, and he alternates a short burst of maniacal laughter with a longer furious yell. "All clear." / "Look sharp." / "YOU'RE AWOL, MARINE!" |
| `shiba` | | A red shiba, drawn as a 40x40 bust: content → worried, eyes darting, a sweat drop and one close-up → night falls, its eyes light up, and it barks and snarls in a lightning storm, each strike lighting it. "woof. wow." / "woof?" / "WOOF! WOOF!" |
| `boss` | | An older office manager in a suit, drawn as a 40x40 bust: smug → holding his temper, eyes darting, a sweat drop and one close-up → red climbs his face like mercury, smoke rises off him, and he yells, then scowls, while an anger mark trembles over his head. "Let's circle back." / "Can you see my screen?" / "Late again? The whole team is waiting." |

In the playful themes the character stands still while relaxed, fidgets when tense and animates
faster once angry, with a jolt when it gets angry (or, for a character with an angry intro, when
the intro gives way to its loop). The phase color of the countdown follows the Omarchy theme; the
shipped characters use only fixed colors, fire, storm and smoke included, so they look the same
under any Omarchy theme.

The characters are original pixel art drawn for this plugin, a nod to 90s FPS status-bar faces;
they use no third-party artwork.

Redrawn characters keep that rule. A redraw starts from reference images that are CC0, public
domain or the author's own, photos or images the author generated (never CC BY or CC BY-SA). A
third-party reference is a guide only: its pixelation is never a shipped frame. An image the
author made may be pixelated into the shipped frames, reduced to the theme's palette, outlined
and fixed by hand. Either way the shipped art never resembles a recognizable person, character
or mascot, and effects such as fire are drawn in code, not taken from a picture.

### References

The source of every reference image behind shipped art. What the art, the name and the lines of a character must never
bring to mind is in [What Ominous never evokes](contributing/never-evoke.md).

- `marine`: two images the author generated for this plugin, not published: a sheet of one
  soldier in four moods (calm, tense, yelling and maniacally laughing) and the same
  sheet with the eyes turned (the darting eyes of the standoff). The fire is drawn in code.
- `shiba`: two images the author generated for this plugin, not published: a sheet of one dog
  in four moods (content, worried, snarling, barking) and the same sheet with the eyes turned
  (the darting eyes). The storm, its mist and the lightning are drawn in code.
- `boss`: six images the author generated for this plugin, not published: a sheet of one office
  manager in four moods (smug, tense, scowling, yelling) and five edits of it (his age, the smug
  face, the tense face, the loosened tie and the yell, the darting eyes). The red, the smoke and
  the anger mark are drawn in code.

## The characters, frame by frame

Each strip shows a few frames of every phase, in order: relaxed is one still frame; tense and
angry have an intro that plays once, then a loop that repeats until the phase ends. Beside it, the whole angry phase as it plays on the card.

### `marine`

![marine: relaxed, tense and angry frames, captioned](images/marine-film.png)

![marine: the angry phase as it plays](images/marine-angry.gif)

### `shiba`

![shiba: relaxed, tense and angry frames, captioned](images/shiba-film.png)

![shiba: the angry phase as it plays](images/shiba-angry.gif)

### `boss`

![boss: relaxed, tense and angry frames, captioned](images/boss-film.png)

![boss: the angry phase as it plays](images/boss-angry.gif)

## Choosing a theme

```bash
omarchy-shell ominous themes                         # every theme, where it comes from, which mode uses it
omarchy-shell ominous theme shiba                    # the playful mode gets the dog
omarchy-shell ominous theme "marine professional"    # name a mode to set the other one
omarchy-shell ominous theme reset                    # back to ominous.json ("reset playful" for one mode)
omarchy-shell ominous preview "angry playful"        # see it now
```

The choice applies from the next alert and is saved to `~/.local/state/ominous/themes.json`,
which wins over `themes` in [`ominous.json`](configuration.md). An unknown name is refused, with
the list of available themes.

To draw your own, see [making a theme](custom-themes.md).

## Change a phrase

To make a character say something of yours, put the line in `captions` in
[`ominous.json`](configuration.md), under the character's name and the phase:

```json
{ "captions": { "marine": { "angry": "You are late!" }, "shiba": { "relaxed": "" } } }
```

Name only the phases you want to change (`relaxed`, `tense`, `angry`): the others keep their line. An empty
line (`""`) means none, and the card leaves no gap for it. A line is plain text, cut at 80 characters.
There is no need to copy the theme's file, and `captions` has no control in the bar panel.

It works for any theme, one of your own included. The change applies from the next card.

## Random characters

Instead of one theme, the playful mode can name a **strategy** that picks a character for each
card. New installs use `shuffle`; [older installs](configuration.md#defaults-across-versions) keep
`marine` until they choose.

| Strategy | Picks |
|---|---|
| `shuffle` | Every character once per round, in random order; a new round never starts with the character the last card showed. |
| `daily` | One character per day, the same on every card that day; never the character of the last earlier day with a card. |

```bash
omarchy-shell ominous theme shuffle     # or daily; theme marine goes back to one character
omarchy-shell ominous next              # the character the next card will show
omarchy-shell ominous pin "boss"        # show this one on the next card (a repeat is fine)
omarchy-shell ominous exclude "boss"    # never pick this one
omarchy-shell ominous include "boss"    # pick it again
omarchy-shell ominous excluded          # the excluded characters and the pool
```

A strategy picks from the **pool**: every theme on disk, yours included, except the professional
mode's theme and the excluded ones. A theme you add joins the pool at once. At least two
characters stay in the pool: an exclusion that would leave fewer is refused. If the pool ever
ends up empty (theme files deleted), the card shows `marine` and `status` says why.

The next character is chosen before the card opens and kept across restarts, so `next` tells you
who comes. With `shuffle` each real alert moves it on; with `daily` only the date does. `test`
and `preview` show it and never move it. A card that updates because the meeting changed keeps its character. `pin` overrides the
strategy for one card; a script can call it to run a sequence of its own.

`shuffle` and `daily` are reserved: a theme file with one of these names is listed as shadowed
and never used. A strategy is for the playful mode only: `theme "shuffle professional"` is
refused.
