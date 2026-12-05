# Spec Delta

## MODIFIED Requirements

### Requirement: Animation grows with urgency
A phase with more than one frame SHALL cycle its frames at the phase's frame interval. A phase
SHALL be able to set `loopFrom`, the index of the first looped frame: its frames then play once
from the first, and after the last frame the cycle goes back to frame `loopFrom`, never to the
frames before it. A `loopFrom` that is missing, not a whole number, negative, or not below the
number of frames SHALL mean 0, so every frame loops. The frames SHALL start again from the first
whenever the card opens, the phase changes, or the theme in use changes (switching mode
included), except in the tense phase when its intro does not fit the time tense has: they then
start at `loopFrom` (alert-phases, "Tense intro plays whole or not at all"). They SHALL NOT
start again when an open card is updated with new meeting details. A
theme SHALL be able to request a short shake in the angry phase: it SHALL come once when the
angry phase begins or the card opens already angry, or, when the phase's `loopFrom` is above 0,
instead once each time the frames reach `loopFrom` from the frame before it. Built-in playful themes SHALL keep a
single still frame in relaxed, animate slowly in tense and animate faster in angry. Animations
SHALL never flash the whole card.

#### Scenario: Still while relaxed
- **WHEN** a built-in playful theme is in the relaxed phase
- **THEN** the sprite does not move

#### Scenario: Escalation
- **WHEN** a built-in playful theme moves from tense to angry
- **THEN** the sprite's frames cycle faster than in tense, and the sprite shakes briefly once: at once when its angry phase has no `loopFrom`, or when the loop starts when it has one

#### Scenario: Intro then loop
- **WHEN** a phase has 7 frames and `loopFrom` 4, and its intro is played (any phase but tense, or tense with time for its intro)
- **THEN** frames 0 to 6 play once, then frames 4, 5 and 6 repeat, and frames 0 to 3 do not show again while the phase lasts

#### Scenario: Invalid loopFrom
- **WHEN** a phase has 3 frames and `loopFrom` is 3, -1, 1.5 or `"2"`
- **THEN** all three frames loop, as with no `loopFrom`

#### Scenario: Shake when the loop starts
- **WHEN** the angry phase asks for a shake, has `loopFrom` 4, and begins on an open card
- **THEN** the sprite does not shake when the phase begins, and shakes once when frame 4 first shows

#### Scenario: Meeting update keeps the loop
- **WHEN** an angry card is in its laugh loop and the meeting's title or link changes in the calendar
- **THEN** the card shows the new details and the laugh loop goes on, with no intro and no shake

#### Scenario: Intro again after a mode switch
- **WHEN** an angry card is in its laugh loop and the user switches to professional and back to playful
- **THEN** the angry frames start again from the first, and the shake comes again when the loop starts

#### Scenario: Tense starts in the loop when its intro does not fit
- **WHEN** a playful card opens 4 seconds before the start, in tense, with a theme whose tense intro is 7.2 seconds
- **THEN** the tense frames start at `loopFrom` instead of the first frame
