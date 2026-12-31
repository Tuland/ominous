# alert-phases Specification

## Purpose
Paces the meeting alert through three phases — relaxed, tense, angry — so the card shows at a
glance how close the meeting is, or how late the user already is.

## Requirements

### Requirement: Three alert phases
The alert SHALL be in exactly one phase at any time, derived from the meeting start, the
current time and the effective tense threshold, which is `tenseSeconds` unless
`fullTenseIntro` moves it (see "Tense intro stretched on request"):
- **relaxed** while `now < start - threshold`;
- **tense** while `start - threshold <= now < start`;
- **angry** while `now >= start`.

The phase SHALL be re-evaluated while the card is open, so it advances without user action.

#### Scenario: Card opens relaxed
- **WHEN** an alert opens 60 seconds before the start with `tenseSeconds` 15
- **THEN** the card is in the relaxed phase

#### Scenario: Tense begins at the threshold
- **WHEN** the card is open and the time reaches 15 seconds before the start with `tenseSeconds` 15
- **THEN** the card switches to the tense phase

#### Scenario: Angry begins at the start
- **WHEN** the card is open and the time reaches the meeting start
- **THEN** the card switches to the angry phase and stays in it until it closes

#### Scenario: Late alert skips earlier phases
- **WHEN** an alert opens 30 seconds after the meeting started (inside the grace window)
- **THEN** the card opens directly in the angry phase

#### Scenario: Tense threshold longer than the lead time
- **WHEN** `leadSeconds` is 10 and `tenseSeconds` is 15
- **THEN** the card opens directly in the tense phase

### Requirement: Tense threshold is configurable
`ominous.json` SHALL accept `tenseSeconds`, an integer from 0 to 3600, default 15. A missing or
invalid value SHALL fall back to the default. A value of 0 SHALL skip the tense phase.

#### Scenario: Default threshold
- **WHEN** `ominous.json` does not set `tenseSeconds`
- **THEN** the tense phase begins 15 seconds before the start

#### Scenario: Invalid threshold
- **WHEN** `tenseSeconds` is `-3` or `"soon"`
- **THEN** the default of 15 seconds is used

#### Scenario: Tense phase disabled
- **WHEN** `tenseSeconds` is 0
- **THEN** the card goes from relaxed straight to angry at the start

### Requirement: Phase signal color
Each phase SHALL have a signal color, defined by the active theme. The countdown, the selected
button and the progress bar SHALL use it. A change of phase SHALL animate the color instead of
switching it abruptly. The angry color SHALL read as an alarm. Built-in themes SHALL use the
Omarchy theme's urgent color for angry.

#### Scenario: Colors follow the phase
- **WHEN** the card moves from relaxed to tense to angry
- **THEN** the countdown takes each phase's signal color in turn, with an animated transition

#### Scenario: Colors follow the Omarchy theme
- **WHEN** the Omarchy theme changes and a built-in theme is active
- **THEN** the phase colors follow the new theme's accent and urgent colors

### Requirement: Progress bar
When the active theme enables it, the card SHALL show a thin progress bar along its bottom
edge, inside the card. The bar SHALL NOT change the card's size. The bar's fill is:
- before the start: the share of the lead time already elapsed, from 0 when the card's
  window opens to 1 at the start;
- in the angry phase: the share of the meeting already elapsed, from start to end.

A meeting with no end time SHALL show a full bar in the angry phase. A `leadSeconds` of 0 SHALL
show a full bar before the start. The fill SHALL be clamped to the 0..1 range.

#### Scenario: Bar fills toward the start
- **WHEN** `leadSeconds` is 60 and the start is 15 seconds away
- **THEN** the bar is three quarters full, in the tense color

#### Scenario: Bar measures the missed meeting
- **WHEN** a 30-minute meeting started 6 minutes ago
- **THEN** the bar is one fifth full, in the angry color

#### Scenario: Theme without a bar
- **WHEN** the active theme does not enable the progress bar
- **THEN** no bar is drawn and the card looks as it does without one

### Requirement: Tense intro plays whole or not at all
When tense begins, its sprite SHALL start at the first frame only if the time tense has covers
the theme's tense intro (the frames before `loopFrom`, times the frame interval); otherwise it
SHALL start at `loopFrom`. That time SHALL be the scheduled one (threshold to start) when tense
begins on an open card, and the real time left when the card opens, or its sprite changes,
inside tense. The loop MAY end on any frame.

#### Scenario: Intro fits
- **WHEN** a theme's tense intro is 7.2 seconds and tense begins on an open card with a threshold of 15 seconds
- **THEN** the tense frames start from the first and the whole intro plays before the start

#### Scenario: Intro does not fit
- **WHEN** a theme's tense intro is 7.2 seconds and tense begins on an open card with a threshold of 3 seconds
- **THEN** the tense frames start at `loopFrom`, and no intro frame shows during the phase

#### Scenario: Exact fit despite the clock tick
- **WHEN** a theme's tense intro is 7.2 seconds and tense begins on an open card with a threshold of 7.2 seconds, noticed by the card up to a quarter second late
- **THEN** the tense frames start from the first, and the intro's last frame is shortened instead of skipping the intro

#### Scenario: Card opens late inside tense
- **WHEN** a card opens 4 seconds before the start in tense, with a theme whose tense intro is 7.2 seconds
- **THEN** the tense frames start at `loopFrom`

#### Scenario: Theme without a tense intro
- **WHEN** the theme's tense phase has `loopFrom` 0 or no sprite
- **THEN** tense behaves as before: the frames, if any, start from the first

### Requirement: Tense intro stretched on request
`ominous.json` SHALL accept `fullTenseIntro`, a boolean, default `false`. When `true`, the
threshold SHALL be the larger of `tenseSeconds` and the tense intro, at most the time from the
card's opening to the start, and that whole time when relaxed would be left under 1 second. The
opening SHALL NOT move. An intro over 15 seconds SHALL NOT move the threshold; `tenseSeconds` 0
SHALL keep tense off.

#### Scenario: Default keeps the configured time
- **WHEN** `ominous.json` does not set `fullTenseIntro` and `tenseSeconds` is 3
- **THEN** tense begins 3 seconds before the start

#### Scenario: Stretched to the intro
- **WHEN** `fullTenseIntro` is true, `tenseSeconds` is 3, `leadSeconds` is 60 and the theme's tense intro is 7.2 seconds
- **THEN** the card opens 60 seconds before the start and tense begins 7.2 seconds before the start, with the whole intro

#### Scenario: Never earlier than the card
- **WHEN** `fullTenseIntro` is true, `tenseSeconds` is 3, `leadSeconds` is 5 and the theme's tense intro is 7.2 seconds
- **THEN** the card opens 5 seconds before the start, directly in tense, and its frames start at `loopFrom`

#### Scenario: No scrap of relaxed
- **WHEN** `fullTenseIntro` is true, `tenseSeconds` is 1, the theme's tense intro is 7.2 seconds and the card opens 8 seconds before the start
- **THEN** the card opens directly in tense, with the whole intro

#### Scenario: Exactly one second of relaxed is kept
- **WHEN** `fullTenseIntro` is true, the theme's tense intro is 7.2 seconds, `tenseSeconds` is 3 and the card opens 8.2 seconds before the start
- **THEN** the card is relaxed for 1 second and tense begins 7.2 seconds before the start

#### Scenario: Intro of exactly 15 seconds
- **WHEN** `fullTenseIntro` is true, `tenseSeconds` is 3, `leadSeconds` is 60 and a custom theme's tense intro is 15 seconds
- **THEN** tense begins 15 seconds before the start, with the whole intro

#### Scenario: Long intro not stretched for
- **WHEN** `fullTenseIntro` is true and a custom theme's tense intro is 60 seconds
- **THEN** tense begins at `tenseSeconds`, as with the key false

#### Scenario: Tense off stays off
- **WHEN** `fullTenseIntro` is true and `tenseSeconds` is 0
- **THEN** the card goes from relaxed straight to angry

#### Scenario: Invalid value
- **WHEN** `fullTenseIntro` is `"yes"` or `1`
- **THEN** the default `false` is used and the value is reported as ignored

### Requirement: Stretched threshold fixed for the card
With `fullTenseIntro` true, the threshold SHALL be computed when the card opens, from the theme
on screen, and kept when the open card is updated. A mode switch SHALL move it earlier only
while the card is relaxed and the new theme's intro fits the time left, and SHALL never move it
later.

#### Scenario: Switch to a theme without a sprite
- **WHEN** `fullTenseIntro` is true, tense was stretched to 7.2 seconds, and the user switches to a mode whose theme has no sprite while in tense
- **THEN** the card stays in tense and does not go back to relaxed

#### Scenario: Switch while relaxed
- **WHEN** `fullTenseIntro` is true, `tenseSeconds` is 3, the card opened with a theme without a sprite, and 20 seconds before the start the user switches to a theme whose tense intro is 7.2 seconds
- **THEN** tense begins 7.2 seconds before the start, with the whole intro

#### Scenario: Switch while relaxed, intro does not fit
- **WHEN** `fullTenseIntro` is true, `tenseSeconds` is 3, the card opened with a theme without a sprite, and 5 seconds before the start the user switches to a theme whose tense intro is 7.2 seconds
- **THEN** the card stays relaxed until 3 seconds before the start, and its tense frames start at `loopFrom`

### Requirement: New card or update
An update of the open card SHALL be a payload with a notice (the service following its meeting);
any other payload (an alert, a test, a preview) SHALL open a new card even over an open one,
with its own threshold. A card that opens at or after the start SHALL keep the configured
threshold.

#### Scenario: A test over a preview
- **WHEN** `fullTenseIntro` is true, a tense preview is on screen, and a test card 60 seconds before its start replaces it
- **THEN** the test card computes its own threshold and starts relaxed

#### Scenario: Card opened after the start
- **WHEN** `fullTenseIntro` is true and a card opens 20 seconds after its start (an angry preview)
- **THEN** the threshold stays `tenseSeconds`, so the next card is not left without tense

### Requirement: A preview holds its phase
`preview "<phase> [mode] [lang=<code>] [title...]"` SHALL open a synthetic card in the phase it names,
whatever the user's `tenseSeconds` and `fullTenseIntro`: a relaxed preview SHALL never turn
tense (it turns angry at its synthetic start, ten minutes later), a tense preview SHALL never
turn back to relaxed, and an angry preview SHALL start after its meeting's start.

#### Scenario: Relaxed with a long tense threshold
- **WHEN** `tenseSeconds` is 900 and the user runs `preview relaxed`
- **THEN** the card opens relaxed and is still relaxed five minutes later

#### Scenario: Relaxed with the full tense intro
- **WHEN** `tenseSeconds` is 600, `fullTenseIntro` is true, and the user runs `preview relaxed`
- **THEN** the card opens relaxed and never plays the tense intro

#### Scenario: Tense with the default threshold
- **WHEN** `tenseSeconds` is 15 and the user runs `preview tense`
- **THEN** the card opens tense and is still tense five minutes later

#### Scenario: A language and a title
- **WHEN** the user runs `preview "tense lang=it Weekly sync"`
- **THEN** the card opens tense, in Italian, with the title "Weekly sync"

#### Scenario: The same word inside a title
- **WHEN** the user runs `preview "tense Notes on lang=it"`
- **THEN** the card opens in Omarchy's language with the title "Notes on lang=it"
