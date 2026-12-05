# Proposal

## Why

`tenseSeconds` and `leadSeconds` say when the card turns tense and when it opens, but nothing
relates them to the tense animation. Every shipped character's tense phase opens with a 7.2 s
intro (a bust, then a held close-up of the face), and the sprite restarts it from the first frame
whenever tense begins, even with less time left. So a short `tenseSeconds`, or a card that
opens late (the 5 s alert check, the 60 s agenda poll, `hold`), cuts the close-up: below 2.7 s
it never shows, and it can flash for a fraction of a second. Ominous accepts this silently.

## What Changes

- **The tense intro plays whole or not at all.** When the time tense has is shorter than the
  theme's tense intro (`loopFrom x frameMs`), the sprite starts at `loopFrom`, in the loop,
  instead of frame 0. The loop may end on any frame. For a phase that begins on time on an open
  card the time is the scheduled one (from the tense threshold to the start), so the card's
  250 ms clock tick cannot turn a window that fits into one that does not. For a card that opens
  inside tense, or whose sprite changes inside tense, it is the real time left.
- **New config key `fullTenseIntro`** (boolean, default `false`). When `true`, tense may start
  earlier than `tenseSeconds`, inside the time the card is already open, so the intro plays whole:
  the card never opens earlier than `leadSeconds`, an intro longer than 15 s is never stretched
  for, and a relaxed phase that would be left under 1 s is skipped (the card opens in tense). The
  threshold is fixed when the card opens; a mode switch while still relaxed can only move it
  earlier, and only when the new intro fits the time left. With the shipped characters the intro moves
  tense at most 6.2 s before `tenseSeconds` (`tenseSeconds` 1); when that would leave relaxed
  under 1 s the card opens in tense, up to about 1 s earlier still.
- `tenseSeconds: 0` still means no tense, with the key on or off.
- With the key `false` (the default) the times are exactly the configured ones. A `tenseSeconds`
  of 3 to 7 no longer shows a cut close-up; it shows the tense loop. Users who want the close-up
  set 8 or more, or turn the key on.
- Docs say that both times count back from the start, and what the key does.
- **A storyboard per character** (tooling): `tools/art/<theme>/storyboard.json` for marine,
  shiba and boss: every phase cut into scenes and beats with a stable vocabulary (e.g.
  `tense.intro.closeup`), what each shows and tells, and which frames are identical. A schema,
  `tools/art/storyboard.schema.json`, holds the format and the animation standards as checkable
  rules (e.g. angry `frameMs` 120-250); tests check every storyboard against the theme's frames.
  From the exploration's `drafts/phase-timing/scenes.yaml`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `alert-phases`: the tense threshold becomes the effective one (the configured one, or the
  stretched one with `fullTenseIntro`); new requirements for the tense intro playing whole or
  not at all, and for the `fullTenseIntro` key.
- `alert-themes`: "Animation grows with urgency": frames still restart at the first one on open,
  phase change and theme change, except the tense phase, which starts at `loopFrom` when its
  intro does not fit.

## Impact

- `Logic.js`: the new key in the config declaration (so the JSON schema, the example file and the
  `config` output follow), the payload, and new pure functions for the effective tense threshold
  and the tense start frame; `Logic.phase` takes the effective threshold.
- `Alert.qml`, `components/PhaseSprite.qml`: the effective threshold fixed when the card opens,
  the start frame chosen after the frame-0 resets.
- `Service.qml`: unchanged opening time (`isDueNow` keeps `leadSeconds`); passes the new key.
- `docs/configuration.md`, `docs/ominous.example.jsonc`, `docs/ominous.schema.json`,
  `docs/custom-themes.md`.
- `tools/art/storyboard.schema.json`, `tools/art/<theme>/storyboard.json`, `tests/themes.test.mjs`,
  the `ominous-theme` skill, and the unit tests of the new functions.
- No change to the shipped frames or to the angry phase (its 1.2 s intro starts at the meeting
  start and lasts until the card closes, so config cannot cut it).
