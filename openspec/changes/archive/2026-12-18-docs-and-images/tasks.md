# Tasks

## 1. Still cards

- [x] 1.1 Add `Logic.normalizeStill(raw)` (`{nowMs, frame}` or `null`, ranges of
  specs/card-still) and `Logic.stillFrame(frame, frameCount)`, return `still` from
  `Logic.normalizePayload`, with JSDoc and index entries. Verify: `tests/payload.test.mjs` covers
  a valid `still`, each malformed shape of the spec's scenario, `stillFrame` in and beyond range,
  and that `Logic.previewPayload` and the service's alert, update and test payloads never carry
  `still`.
- [x] 1.2 Use it in `Alert.qml` (design decision 1): a drawing instant for `nowMs`, the latched
  tense threshold, `closesAtMs` and `toggleMode()`; the 250 ms timer neither moves `nowMs` nor
  closes while still; `openedAtMs`, `guardKeyMs` and `guardedNow()` stay on `Date.now()`; a
  summon without `still` clears it; the progress line is not animated while still. Verify:
  `tests/style.test.mjs` asserts, in the source, that `guardedNow()` still reads `Date.now()`,
  that the drawing instant (not `Date.now()`) feeds `nowMs`, `closesAtMs`, the latched threshold
  and `toggleMode()`, that `open()` clears `still` when the payload has none, that the timer skips
  `shouldClose` while still, and that the progress line's `animated` checks it; `tools/lint.sh`
  clean.
- [x] 1.3 Add `pinnedFrame` to `components/PhaseSprite.qml`: no frame timer, no shake, every
  frame choice through `Logic.stillFrame` while pinned. Verify: `tests/style.test.mjs` asserts the
  frame timer's `running` and both shake paths check the pin; `tools/lint.sh` clean.
- [x] 1.4 Document it: the payload row of the "Security" map in `docs/development.md` (what
  `still` can do and why it is safe: real-clock guard, closes on Esc, Dismiss, Join, hide) and a
  line on still cards beside the screenshot tools. Verify: `tests/docs.test.mjs` green.
- [x] 1.5 Live check, after telling the user (a card opens, real alerts held): `omarchy restart
  shell`, summon a still angry marine card with frame 13 and `endMs` in the past; it shows frame
  13 with no shake (two captures a second apart are identical), the same countdown after 5 s,
  does not close by itself, ignores `Esc` in the first second and closes on `Esc` after it; then
  close it before the live run. Verify: the checks above observed, then `tests/run.sh --live`
  green; `status` shows `holdSeconds` 0 afterwards.

## 2. Reproducible card shots

- [x] 2.1 `tools/shoot-card.sh`: always send `still`, with every payload time computed from the
  drawing instant of design decision 2 (start 10:00, end 10:30, moved-to 13:00), take the frame
  from `OMINOUS_SHOOT_FRAME` (whole number from 0, default 0), and stop with a message on any other
  `OMINOUS_SHOOT_FRAME` or on an `OMINOUS_SHOOT_WAIT` that is not a number from 0. Update its
  header and its row in `docs/development.md`. Verify: `shellcheck` clean; after telling the
  user, two shots of `marine playful angry` with `OMINOUS_SHOOT_FRAME=13` a minute apart are
  identical (`magick compare -metric AE` prints 0) and show 10:00 to 10:30; a `tense` shot shows
  the tense phase and a `relaxed` one the relaxed phase; `OMINOUS_SHOOT_WAIT=abc`, `-1` and
  `OMINOUS_SHOOT_FRAME=1.5` stop with the message.
- [x] 2.2 Check `tests/theme-check.sh`, which uses `shoot-card.sh`, still works with the fixed
  clock. Verify: after asking the user (it switches the Omarchy theme for a minute),
  `tests/theme-check.sh <scratchpad dir>` passes and restores the theme.

## 3. Character data for pictures

- [x] 3.1 Add `angry.showcase` (number) to `tools/art/characters.schema.json` and to the three
  `character.json` (marine 13, shiba 25, boss 12). Verify: `tests/characters.test.mjs` checks it
  is a whole number below the angry frame count of the theme file, and passes.
  Done in `tests/themes.test.mjs` instead, beside the other character-sheet checks
  (`tests/characters.test.mjs` covers the playful character's service state, not the sheets).
- [x] 3.2 Add `film` per phase to `tools/art/storyboard.schema.json` (format and counts of design
  decision 3) and to the three `storyboard.json`, with the starting frames of the design and
  draft captions. Verify: `tests/themes.test.mjs` checks the format on every storyboard and the
  counts (relaxed 1; tense 3 + 1; angry 3 + 3, split at `loopFrom`) on the shipped ones, and
  passes.
- [x] 3.3 Document both keys where the character files are described (`docs/development.md`
  and `.claude/skills/ominous-theme/SKILL.md`). Verify: `tests/docs.test.mjs` green.

## 4. Renderer and art pictures

- [x] 4.1 Move `drafts/marketing/render-frames.py` to `tools/render-frames.py`: arguments for
  theme, phase, cell size, background and output folder; type hints and Google docstrings.
  Verify: `tools/lint.sh` (`mypy`) clean; the marine's angry frame 13 at cell 5 equals the
  draft's output (`magick compare -metric AE` prints 0).
- [x] 4.2 Write the `art` part of `tools/make-doc-images.sh`: per character
  `docs/images/<theme>-faces.png`, `<theme>-film.png` (layout of the 008 drafts, from the
  `film` data, at most 830 px wide, a loop label the font can draw) and `<theme>-angry.gif`.
  The `art` part does not check the Omarchy theme. Verify: `shellcheck` clean; the script runs
  with no shell and under any Omarchy theme; a second run gives byte-identical files; each film is
  at most 830 px wide.
- [x] 4.3 Show the three filmstrips and GIFs to the user and settle the captions (and any frame)
  in `storyboard.json`. Verify: the user approves; files regenerated.
  The user left the wording to the agent, with a second opinion when unsure: a Cursor (Grok)
  review against the storyboard texts changed six (tense 8 "back" -> "cut back" for all three,
  marine angry 12 "bob" -> "head bob", shiba angry 29 "storm" -> "snarl", boss relaxed "calm" ->
  "smug"); frames unchanged.
- [x] 4.4 List `tools/render-frames.py` and `tools/make-doc-images.sh` in the layout table of
  `docs/development.md`. Verify: `tests/docs.test.mjs` green.

## 5. Marketplace picture

- [x] 5.1 Add `tools/preview/background.jpg` (from `drafts/marketing/bg/004-background.jpeg`,
  1600x900) and `tools/preview/background.md` (origin, date, prompt, no third-party image).
  Verify: `tests/packaging.test.mjs` checks both exist and the note names the origin; the
  picture is at most 400 KB.
- [x] 5.2 Rewrite `tools/make-preview.sh` to compose layout A (design decision 4) from
  `shoot-card.sh` with `still`, `tools/render-frames.py` faces at the showcase frames and the
  background (the see-through rule and the fonts of design decision 4); check the Omarchy theme
  is `ethereal` before anything else and write nothing otherwise; stop if a font file is missing;
  renew the hold before every shot. Verify: `shellcheck` clean; under another theme it writes
  nothing and says why; after telling the user, `preview.png` is 1600x900 and matches
  `drafts/marketing/out/010/A.png` by eye apart from the card's times (shown to the user);
  `status` shows `holdSeconds` 0.
- [x] 5.3 Update the `preview.png` line of `CLAUDE.md` (what the script composes; same rule),
  step 3 of `.claude/skills/ominous-release/SKILL.md` (the picture is made under the Omarchy theme
  `ethereal`), and the rows of `tools/make-preview.sh` and the background in
  `docs/development.md`; tell the user that both `CLAUDE.md` and the release skill hold project
  rules. Verify: `tests/packaging.test.mjs` and `tests/docs.test.mjs` green.

## 6. Card and panel pictures

- [x] 6.1 Write the `cards` and `panels` parts of `tools/make-doc-images.sh`:
  `card-professional.png` (classic, tense), `card-playful.png` (marine, angry, showcase) and
  `panel-<scene>.png` for `basic`, `more`, `strategy`, `changed`; refuse a theme other than
  `ethereal`; renew the hold before every shot and end it after the run. Add `make-doc-images.sh` to the scripts that hold
  real alerts in `CLAUDE.md` ("Checking a change"). Verify: `shellcheck` clean; after telling
  the user, the pictures are written, shown to the user, and `status` shows `holdSeconds` 0 and
  `demoSeconds` 0.

## 7. Pages

- [x] 7.1 Rewrite `README.md` (design decision 6): cards, Characters (at most five rows), one
  panel picture, Install, Try it, Uninstall, Documentation. Verify: `tests/docs.test.mjs` checks
  at most five characters there, a link to `docs/themes.md` whenever more than five ship, and
  every link and picture resolves.
- [x] 7.2 Write `docs/panel.md` from the bar panel part of `docs/usage.md` (moved, links
  updated) with the other three panel pictures; list it in the README's Documentation. Verify:
  `tests/docs.test.mjs` ("indexes every page in docs/", links) green.
- [x] 7.3 Add each character's filmstrip and GIF to `docs/themes.md`. Verify:
  `tests/docs.test.mjs` checks every shipped character has both there, and that every picture
  in `docs/images/` is linked by a page and every linked one exists.
- [x] 7.4 Add the Mermaid diagrams, starting from `drafts/diagrams/` and checked against the
  code: the character's phases against the meeting and the card's states and keys
  (`docs/usage.md`), the settings layers (`docs/configuration.md`), the service cycle
  (`docs/development.md`). The user's diagrams describe normal cards; the still card appears
  only in `docs/development.md`. Verify: each block renders (once, in a local browser page that
  loads Mermaid, shown to the user) and states only what the code does.
- [x] 7.5 Audit the glossary: every term in `README.md` and `docs/*.md` that names something the
  user sees is in `docs/glossary.md`, else added; retired words under "Retired terms". Verify:
  `tests/docs.test.mjs` green; the list of terms added (or "none") written under this task.
  Terms added: **Join on …** (in the Join row), **Intro** and **Loop**, **Jolt**, **Filmstrip**
  (Modes and characters). The other bold words found were section names, wrapped labels already
  listed, or README install notes; no retired word in use.

## 8. The ominous-theme skill

- [x] 8.1 Add to `SKILL.md`'s workflow for a new or redrawn character: `angry.showcase`, `film`
  and captions, `tools/make-doc-images.sh art`, a README row while fewer than five characters are
  listed (else only `docs/themes.md`), `tools/make-preview.sh` when the character is in the
  picture. Verify: `tests/docs.test.mjs` ("names only files that exist") green.
- [x] 8.2 Audit `checks.md` against `drafts/*/history/HISTORY.md`, the drafts' `PROMPTS.md`
  and the lessons saved during the redraws; add each defect met and fixed there that is missing,
  under its part, with how to catch it and the fix. Verify: the entries added (or "none") listed
  under this task, each citing its source.
  Added: REF-10 (drafts/marine/history/PROMPTS.md `ai-sheet-07`, `-11`; shiba and boss
  PROMPTS.md), REF-11 (drafts/shiba/history/PROMPTS.md; drafts/boss/history/HISTORY.md), REF-12
  (drafts/marine/history/PROMPTS.md `ai-sheet-12`), REF-13 (memory: image-model pixel
  experiment), FX-10 (drafts/boss/history/HISTORY.md 016-022; memory: one new thing per sheet),
  FX-11 (drafts/boss/history/HISTORY.md, 026), FX-12 (drafts/boss/history/HISTORY.md items 1 and
  28), PAL-06 (drafts/marine/history/HISTORY.md item 29), PAL-07
  (drafts/shiba/history/HISTORY.md; drafts/boss/history/HISTORY.md 036), LAYOUT-03
  (drafts/marine/history/HISTORY.md, apply groups 1-2). About 60 other defects were already there.

## 9. Integration

- [x] 9.1 Run all checks after `omarchy restart shell`, telling the user first (cards open, real
  alerts held): `mise exec -- tests/run.sh --restart`. Verify: unit, art check, lint and live all
  green; `status` shows `holdSeconds` 0 and `demoSeconds` 0.
  Run 1: unit 768/768, live 65/66 ("a shell restart ends a hold" failed, its first failure in
  tests/results.log; this change does not touch hold or the restart). Rerun `--live --restart`:
  66/66. Both runs ended with `holdSeconds` 0 and `demoSeconds` 0.

## 10. Review

- [x] 10.1 Run the code review and the security review of the change's diff (`git diff` plus new
  untracked files), read against the proposal, the specs, the design and the "Security" section
  of `docs/development.md`. The input to check is the summon payload's `still` (same user): it
  must not let a card escape the input guard, keep the keyboard without a way out, or reach a
  real alert; and no picture may carry real data.
  - Two Cursor reviewers start together in herdr, `diff-review` and `security-review`, each in
    its own pane, with their re-check rounds. A blocker, or a fix that rewrites a large part,
    gets a fresh full round.
  - Fix what holds, and take decisions to the user.

  Verify: neither verdict leaves a should-fix or a blocker.
  Round 1: diff-review 0 blockers, 4 should-fix (pinnedFrame an int wraps a frame past 2^31;
  two arrows of the card-state diagram; the service diagram's "next playful character"; "a
  one-word caption" in docs/development.md) and 4 nits; security-review 0 blockers, 1 nit
  (OMINOUS_SHOOT_WAIT longer than the hold). All fixed; `OMINOUS_SHOOT_WAIT` is now capped at
  30 s (design decision 2 said "a number from 0"), a narrower input for the security nit.
  Round 2 (same agents): every finding resolved, nothing new; both verdicts close the review.
  Commands run by both reviewers: read-only (git diff, reads, a byte-reading script, grid-inspect).

## Workflow follow-up

- Archive the change, then add the user-visible items (new README and pictures, the panel page,
  the diagrams, still card shots for developers) under `## [Unreleased]` in `CHANGELOG.md`, and
  say whether 0.4.0 can be released now.
- Before publishing 0.4.0, help the user fix the marketplace override `installation: manual`
  (outside OpenSpec).
