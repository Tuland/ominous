# Design

## Context

See proposal.md for the problem. What the code does today:

- `Logic.phase(startMs, nowMs, tenseSeconds)` decides the phase; `Alert.qml` binds it to `nowMs`,
  which a 250 ms `Timer` refreshes while the card is open. So the card notices a phase boundary
  0-250 ms late.
- `components/PhaseSprite.qml` sets `frameIndex = 0` in three places: `onPhaseChanged`, `reset()`
  (called by `Alert.open()` for an arriving card and by `toggleMode()`), and `onThemeChanged` when
  the art differs (`Logic.sameArt`), e.g. a theme file reloaded and pushed through `open()`.
- `Alert.open()` is also called for an update of the open card (`arriving` false, a payload
  with a notice: `Logic.isNewCard`; a test, preview or alert over an open card arrives anew): new details
  and possibly new themes, no `reset()`. A moved meeting keeps its old start on the card and
  closes (`Logic.closingFollow`); `startMs` is not a followed field.
- `Service.qml` opens the card through `Logic.isDueNow` (`leadSeconds`), every 5 s; the payload
  carries the look (`Logic.look`), checked again by `Logic.normalizePayload`.
- Every shipped playful tense phase: 12 frames x 900 ms, `loopFrom` 8, intro 7200 ms. `classic`
  has no sprite. The frame-by-frame scenes are in the exploration's
  `drafts/phase-timing/scenes.yaml`; the round-2 review (Cursor) is summarized in its
  `proposal.md`.

## Goals / Non-Goals

**Goals:**
- Every decision as a pure, unit-tested function in `Logic.js`; the QML stays glue.
- A scheduled boundary is judged on the schedule, never on the tick that noticed it.

**Non-Goals:**
- No change to when the card opens (`isDueNow`), to the angry phase, to the progress bar, or to
  the shipped frames.
- No partial close-up ("almost fits" would need scene data in every theme; rejected in the
  exploration as fragile).
- No key for relaxed (one still frame, nothing to cut).

## Decisions

### D1. Six pure functions in `Logic.js`

- `tenseIntroMs(spec)`: `loopFrom x frameMs` of a normalized tense spec, 0 without frames or with
  `loopFrom` 0.
- `tenseThresholdMs(tenseSeconds, fullTenseIntro, introMs, windowMs)`: the effective threshold in
  milliseconds, where `windowMs` is the time from the card's arrival to the start.
  - `tenseSeconds` 0 gives 0; the key false, an intro of 0 or an intro over 15000 ms gives
    `tenseSeconds x 1000`, and so does a `windowMs` of 0 or less (a card opened at or after the start);
  - otherwise `min(windowMs, max(tenseSeconds x 1000, introMs))`, and if that leaves the relaxed
    phase under 1000 ms (`windowMs - threshold < 1000`), `windowMs` (the card opens in tense).
- `isNewCard(wasOpen, notice)`: true for a closed card, or any payload without a notice (an
  alert, a test, a preview) even over an open card; a notice only updates the card on screen.
- `tenseStartFrame(spec, windowMs)`: 0 if `windowMs >= tenseIntroMs(spec)`, else `loopFrom`.
- `tenseWindowMs(startMs, thresholdMs, restartMs)`: the time tense has for its intro,
  `startMs - max(startMs - thresholdMs, restartMs)`, where `restartMs` is when the sprite last
  restarted for a reason other than the phase change (the card's arrival, a mode switch, new
  art). On a clock entry the restart is older than the boundary, so the window is the scheduled
  threshold, whatever tick noticed it; on a late arrival or an art change inside tense it is the
  real time left.

- `latchedTenseThresholdMs(phase, currentMs, candidateMs, introMs, timeLeftMs)`: the threshold
  after a mode switch. `candidateMs` (from `tenseThresholdMs` with the new theme) only when the
  card is relaxed, `candidateMs > currentMs` and `introMs <= timeLeftMs`; `currentMs` otherwise.

`Logic.phase` keeps its signature; it is called with `thresholdMs / 1000` (it already handles a
fractional number of seconds).

Alternatives: deciding on `startMs - nowMs` at the tick (round-2 blocker: an exact fit misses by
up to 250 ms and skips the intro the key just bought); a tolerance of one tick (a magic number
tied to the timer); seeking inside the close-up (needs scene boundaries per theme).

### D2. The threshold is latched in `Alert.qml`

`Alert` gets `tenseThresholdMs`, computed in `open()` only for an arriving card, from the theme
of the mode on screen and `windowMs = startMs - openedAtMs`. An update of the open card keeps it,
new themes included. `toggleMode()` reads `Date.now()` once, uses it as the time left
(`startMs - now`) for `tenseThresholdMs` and `latchedTenseThresholdMs`, and passes the same
instant to the sprite's `reset()` as `restartMs` (not the 250 ms `nowMs`, which can be a quarter
second old). The `phase` binding uses the latched value.

Alternative: recompute from the theme on screen in a binding (round-1 should-fix: switching to
`classic` drops the intro to 0 and sends tense back to relaxed).

### D3. The start frame is chosen in `PhaseSprite`, after its resets

`PhaseSprite` gets `startMs` and `tenseThresholdMs` from `Alert` and keeps `restartMs`.
`firstFrame()` is `Logic.tenseStartFrame(spec, Logic.tenseWindowMs(startMs, tenseThresholdMs,
restartMs))` in tense and 0 in the other phases. The three sites differ:
- `onPhaseChanged`: `frameIndex = firstFrame()`, `restartMs` untouched (so a clock entry is
  judged on the scheduled window, whatever tick noticed it);
- `onThemeChanged` with different art (new themes pushed through `open()` on an open card):
  `restartMs = Date.now()`, then `frameIndex = firstFrame()`;
- `reset(nowMs)` (arrival, mode switch): `restartMs = nowMs` (the instant `Alert` read), then
  `frameIndex = firstFrame()`.
One function decides, so no reset can put the close-up back.

### D4. The key goes through the config declaration

`fullTenseIntro` is one entry of the key list in `Logic.js` (boolean, default false, a one-line
description), so the defaults, the JSON schema, `docs/ominous.example.jsonc` and the `config`
output follow from it. `checkConfig` is hand-written: it gets a branch that keeps a boolean and
reports anything else in `ignoredValues`, and the `Config` typedef gains the field. `Logic.look` and
`Logic.normalizePayload` carry it (anything but `true` is false). `Service.qml` changes only by
passing it.

### D5. A storyboard per character

Each playful character gets `tools/art/<theme>/storyboard.json`, versioned beside its grids and
its `character.json`: the phases, each cut into scenes, each scene into beats. A scene is
`{id, frames, shot, shows, role, beats}`: `id` is `<phase>.<intro|loop>.<name>` (`relaxed.still`
for the still phase; hyphens allowed in the name), `frames` is `"a-b"`, `shot` is `bust` or
`closeup`, `shows` and `role` are one line of text each. A beat is `{frames, what, same}`, where
`same` lists frames of the same phase declared identical to the beat's first frame (e.g. frame
2's beat in tense: `same: [8, 9]`). Seconds are never written: they follow from the frames and
the theme's `frameMs`, so they cannot drift. The content comes from
`drafts/phase-timing/scenes.yaml`, re-measured on the grids; notes that are not a partition of
the frames (shiba's `angry.loop.safety`) stay out.

Why a separate file: `character.json` is the style sheet (flat keys, labels from a closed
vocabulary, compared across characters by the `ominous-theme` skill); the storyboard is how the
animation unfolds (nested, longer, checked against the frames). Mixed, the style sheet would
triple in size and each would need the other's rules.

Alternatives: a `scenes` key in `character.json` (the plan before this revision; rejected for
the reason above); YAML (no parser in the toolchain; the tests run under node).

### D6. The storyboard schema holds the format and the animation standards

`tools/art/storyboard.schema.json`, in the same home-made style as
`tools/art/characters.schema.json` (no JSON Schema validator in the toolchain, and no new
dependency), has two parts:

- **format**, for every storyboard: required fields, the `id` pattern, `shot` values, frame
  ranges inside the phase, scenes covering every frame of a phase once and in order, intro scenes
  ending before `loopFrom` and loop scenes starting at or after it, and every `same` frame equal
  to its beat's first frame, cell by cell, in the theme file.
- **standards**, each a named rule with `"standard": true`, a one-line description, its source,
  and a check from a small fixed set (`equals`, `min`, `max`, `oneOf`, plus two structural
  checks: the shot sequence of a phase, and "a `closeup` scene differs from the bust in at least
  N cells"). The initial set only translates standards the user already approved (the
  `ominous-theme` skill and the alert-themes spec), plus the new ones approved below:
  - `relaxed.frames`: equals 1 (one still frame);
  - `tense.shots`: the intro is bust, one closeup, then the loop is bust only (`tense.closeup`);
  - `angry.frameMs`: min 120, max 250;
  - `angry.shake`: equals true;
  - `tense.introMs`: max 15000 (this change: the longest intro `fullTenseIntro` stretches for).

  Approved by the user on 2026-12-05 as a first approach (new standards, checked on the shipped
  characters; today's values in brackets):
  - `tense.frameMs`: min 800, max 1000 (900);
  - `tense.introMs`: max 8000 for shipped characters (7200), so `tenseSeconds` 8 always shows the
    whole intro; the 15000 limit above stays the one for `fullTenseIntro`;
  - `tense.closeupFrames`: min 4, the close-up held at least 3.6 s at 900 ms (5 frames);
  - `angry.introMs`: max 1500 (1200);
  - `closeup.cells`: a `closeup` scene differs from the phase's first bust frame in at least 1000
    of the 1600 cells (1364-1487).

`tests/themes.test.mjs` runs the format on every storyboard and the standards on the shipped
characters. A user theme needs no storyboard. The `ominous-theme` skill points to the schema for
the animation standards instead of repeating their numbers, so the numbers live in one place.

Alternative: standards kept as prose in the skill only (today; not checkable, and numbers can
diverge between the skill, the spec and the frames).

## Risks / Trade-offs

- [A `tenseSeconds` of 3-7 loses the cut close-up it shows today] -> stated in the docs next to
  the key; the key, or a value of 8, gives the whole intro. Confirmed with the user.
- [A window under one frame (900 ms) still shows one partial loop frame] -> as today; it is the
  bust, not the close-up.
- [A mode switch inside tense with time for the intro replays it] -> as today (spec: frames
  restart on a theme change); the window rule now prevents a cut replay.
- [A user theme with an intro over 15 s is never stretched for] -> documented in
  `docs/custom-themes.md`; its intro shows only when `tenseSeconds` covers it.

## Migration Plan

None: a new key with a default that keeps today's times; the only visible change without the key
is the loop instead of a cut intro.
