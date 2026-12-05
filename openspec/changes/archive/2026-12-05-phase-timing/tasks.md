# Tasks

## 1. The config key

- [x] 1.1 Add `fullTenseIntro` (boolean, default false, one-line description) to the config declaration in `Logic.js`, a `checkConfig` branch and the `Config` typedef field (design D4), carry it in `Logic.look` and `Logic.normalizePayload` (anything but `true` is false), and pass it from `Service.qml`; verify with unit tests in the config and payload test files (default, `true`, `"yes"` and `1` ignored and reported in `ignoredValues`, payload `1` read as false).
- [x] 1.2 Regenerate `docs/ominous.example.jsonc` and `docs/ominous.schema.json` with `node tools/make-config-docs.mjs`; verify `node tools/make-config-docs.mjs --check` passes.
- [x] 1.3 Document the key in `docs/configuration.md`: the table row, that `leadSeconds` and `tenseSeconds` both count back from the start, that the tense intro plays whole or tense shows its loop, that `tenseSeconds` 8 or the key shows the whole close-up of the shipped characters, that the shipped intro moves tense at most 6.2 s earlier and that a relaxed phase left under 1 s is skipped (the card opens in tense); add a clause pointing at the key to the phase list of `docs/usage.md`; verify `tests/docs.test.mjs` passes and that the documented figures match the unit cases of 2.1 (`tenseSeconds` 1 with a 60 s lead gives 7200; a window of 8000 gives 8000).

## 2. The timing decisions in Logic.js

- [x] 2.1 Add `tenseIntroMs`, `tenseThresholdMs`, `tenseStartFrame`, `tenseWindowMs` and `latchedTenseThresholdMs` (design D1) with typed JSDoc and an entry in the index at the top of `Logic.js`; verify with unit tests covering every scenario of the alert-phases delta: intro fits, does not fit, exact fit (window equal to the intro with a restart older than the boundary), late arrival, `loopFrom` 0, no sprite, key false, stretch to the intro, window under the intro, relaxed scrap under 1 s, intro over 15 s, `tenseSeconds` 0; the equalities (window minus threshold exactly 1000 keeps the threshold, intro exactly 15000 stretches, window exactly the intro starts at frame 0); a restart inside the tense window (art change) against one older than the boundary; and the latch (relaxed + larger + fits gives the candidate; intro longer than the time left, smaller candidate, tense or angry keep the current value).
- [x] 2.2 Document the intro rule and the 15 s limit for theme authors in `docs/custom-themes.md`; verify `tests/docs.test.mjs` passes.

## 3. The card

- [x] 3.1 In `Alert.qml`, latch `tenseThresholdMs` on an arriving card, keep it on updates, and in `toggleMode()` read `Date.now()` once and apply `Logic.latchedTenseThresholdMs` (design D2), and bind `phase` to it; on arrival call `sprite.reset(root.openedAtMs)` after the latch, the same instant (no argument would make `restartMs` NaN and skip an intro that fits); verify `tools/lint.sh` (qmllint) passes.
- [x] 3.2 In `components/PhaseSprite.qml`, take `startMs` and `tenseThresholdMs`, keep `restartMs`, and replace the three frame-0 resets with `firstFrame()`, each site handling `restartMs` as design D3 lists (phase change leaves it, new art and `reset(nowMs)` set it first); verify `tools/lint.sh` and `tests/style.test.mjs` pass.
- [x] 3.3 Restart the shell and run the live checks (`mise exec -- tests/run.sh --live --restart`, after telling the user: the card grabs the keyboard); verify they pass and `omarchy-shell ominous status` shows `holdSeconds` 0 afterwards.

## 4. Storyboards

- [x] 4.1 Write `tools/art/storyboard.schema.json` with its format part and the approved standards (design D6); verify it parses and every standard has a description and a source.
- [x] 4.2 Write `tools/art/marine/storyboard.json`, `shiba/storyboard.json` and `boss/storyboard.json` from `drafts/phase-timing/scenes.yaml` (design D5), re-measuring every `same` claim on the grids; verify each file parses and its scene ids match the vocabulary of the draft.
- [x] 4.3 Extend `tests/themes.test.mjs`: the format on every storyboard, the standards on the shipped characters; verify the tests pass, and fail in a scratch copy on a gap, an overlap, a false `same` frame, a closeup drawn as a bust and a standard broken (e.g. angry `frameMs` 300).
- [x] 4.4 Describe the storyboard and its schema in `docs/development.md` (beside the character sheet) and in the `ominous-theme` skill, which points to the schema for the animation standards instead of repeating their numbers; verify `tests/docs.test.mjs` and `tests/style.test.mjs` pass.

## 5. Integration

- [x] 5.1 Run `mise exec -- tests/run.sh --unit` and `openspec validate phase-timing --strict`; verify both pass.

## 6. Review

- [x] 6.1 Code review and security review of the change's diff (`git diff` plus new untracked files), read against proposal, specs, design and the "Security" section of `docs/development.md`: two Cursor reviewers started together in herdr, `diff-review` and `security-review`, each in its own pane, with their re-check rounds (a fresh full round after a blocker or a fix that rewrites a large part). Fix what holds, take decisions to the user; verify no should-fix or blocker is left in either verdict.

## Workflow follow-up

- Archive the change, add its user-visible items under `## [Unreleased]` in `CHANGELOG.md`, and say whether a release is worth it.
