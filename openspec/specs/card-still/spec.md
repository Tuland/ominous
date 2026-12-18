# card-still Specification

## Purpose
Defines a card held still for a screenshot: a payload field that fixes the time the card draws
with and the sprite frame it shows, so the same payload always gives the same picture, while
input and closing stay as safe as on any card.

## Requirements

### Requirement: The still field
A summon payload SHALL be able to carry `still`, an object with `nowMs`, a whole number of epoch
milliseconds above 0 and at most 8640000000000000, and `frame`, a whole number from 0. Any
other value of `still` (not an object, a field missing, not a whole number, out of range) SHALL
be ignored, and the card SHALL open as it would without it. A card opened with a valid `still`
is a still card.

#### Scenario: A still card
- **WHEN** a payload carries `still` `{"nowMs": 1766050230000, "frame": 13}`
- **THEN** the card opens as a still card

#### Scenario: A malformed still field
- **WHEN** a payload carries `still` as `true`, `{"nowMs": "1766050230000", "frame": 2}`, `{"nowMs": 1766050230000, "frame": -1}`, `{"nowMs": 1766050230000, "frame": 1.5}` or `{"frame": 2}`
- **THEN** the card opens as a normal card, on the real clock, with its sprite animated

### Requirement: A still card draws with a fixed time
A still card SHALL take `still.nowMs` as the current time for everything it draws: the phase,
the countdown, the progress bar, and the countdown of a notice, which shows its full
`closeInSeconds`. That time SHALL NOT advance while the card stays open, so two shots of the
same payload show the same text.

#### Scenario: The same countdown on every shot
- **WHEN** a payload with `still.nowMs` nine and a half minutes before `startMs` is summoned twice, a minute apart
- **THEN** both cards show the same countdown, the same start time, the same phase and the same progress bar, and neither changes while it stays open

#### Scenario: A notice's countdown holds
- **WHEN** a still card carries a notice with `closeInSeconds` 60
- **THEN** the notice line shows 60 seconds and does not count down

### Requirement: A still card shows one frame
A still card SHALL show frame `still.frame` of the sprite of the phase it is in, and SHALL NOT
cycle frames or shake, also after a mode switch: this takes precedence over the frame cycle and
the shake of alert-themes, "Animation grows with urgency". A `still.frame` beyond the phase's
last frame SHALL show the phase's first frame. A theme with no sprite for the phase SHALL show
none.

#### Scenario: The chosen frame
- **WHEN** a still card opens in the angry phase of a theme with 34 angry frames, with `still.frame` 13
- **THEN** the sprite shows frame 13 and keeps showing it, with no shake

#### Scenario: A frame beyond the phase
- **WHEN** a still card opens in the relaxed phase of a theme with one relaxed frame, with `still.frame` 13
- **THEN** the sprite shows the relaxed frame

#### Scenario: Mode switch on a still card
- **WHEN** the user presses `M` on a still card in the angry phase with `still.frame` 13
- **THEN** the card switches mode and the playful theme, when shown, shows its angry frame 13 with no shake

### Requirement: A still card's time takes precedence
On a still card, its fixed time SHALL take precedence over the rules that let time act on an
open card: the phase advancing (alert-phases, "Three alert phases"), a card set aside turning
angry or coming back (alert-display, "Returning when the meeting starts"), and a notice counting
down and closing (untrusted-input, "A removed or declined meeting counts down and closes" and "A
moved meeting counts down and closes").

#### Scenario: Tense after the real start
- **WHEN** a still card in the tense phase is open and the real time passes its meeting's start
- **THEN** the card stays tense

#### Scenario: Set aside past the real start
- **WHEN** a still card in the tense phase with `returnWhenStarted` true is set aside with `N`, and the real time passes its meeting's start
- **THEN** the card stays aside and tense, and does not come back

#### Scenario: A notice that does not count down
- **WHEN** a still card shows a "Removed from your calendar" notice with `closeInSeconds` 60, and a minute of real time passes
- **THEN** the notice still reads 60 seconds and the card is still open

### Requirement: Input keeps the real clock
On a still card, the input guard SHALL be timed on the real clock, as on any card: once it is
over, `Esc`, Dismiss, Join, `M`, `N` and the selection keys SHALL work as on a normal card.

#### Scenario: Esc closes a still card
- **WHEN** a still card has been open for two seconds and the user presses `Esc`
- **THEN** the card closes

#### Scenario: The guard still holds at first
- **WHEN** a still card opened half a second ago and the user presses `Esc`
- **THEN** the key is ignored, as on any card

### Requirement: A still card does not close by itself
A still card SHALL NOT close by itself, not even when the real time is past the meeting's end
or past the end of a notice's countdown. It SHALL close on `Esc`, Dismiss, Join, or when the
shell hides it.

#### Scenario: Past the meeting's end
- **WHEN** a still card's `endMs` is earlier than the real time
- **THEN** the card stays open until the user closes it or the shell hides it

### Requirement: Only screenshots send still
The service SHALL never put `still` in a payload: not in a real alert, an update of an open
card, a test card or a preview. A summon without `still` on a still card SHALL turn it into a
normal card on the real clock.

#### Scenario: A test card is never still
- **WHEN** the user runs `omarchy-shell ominous test` or `omarchy-shell ominous preview "angry playful"`
- **THEN** the card animates and counts down on the real clock

#### Scenario: An update without still
- **WHEN** a still card is open and a payload without `still` is summoned
- **THEN** the card shows the new payload on the real clock, with its sprite animated
