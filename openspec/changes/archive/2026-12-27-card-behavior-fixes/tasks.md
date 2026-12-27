# Tasks

## 1. A relaxed preview holds relaxed

- [x] 1.1 In `tests/payload.test.mjs`, rewrite "tense stays tense, relaxed stays relaxed, angry
  stays angry" to build the payload as today (look plus overrides), then compute the threshold
  the card uses, `tenseThresholdMs(p.tenseSeconds, true, 7200, p.startMs - at)` (an intro as long
  as the shipped characters'), and check `phase(p.startMs, t, thresholdMs / 1000)` at `at + 1000`
  and `at + 5 min`, for a look with `tenseSeconds` 15, 600 and 3600; also assert
  `overrides.tenseSeconds` is 0 for relaxed in "phase, optional mode, optional title". Verify:
  run it against the current `previewPayload` and see the relaxed cases with 600 and 3600 fail.
- [x] 1.2 In `Logic.js` `previewPayload`, set `overrides.tenseSeconds` to 0 for `relaxed`, and
  update its doc comment (relaxed turns tense off; tense stretches its threshold; both turn angry
  at the synthetic start). Verify: the test of 1.1 passes.

## 2. Closing a card: the log line and OmaCal 6.8+

- [x] 2.1 In `Logic.js`, add `closingLogLine(eventId, payload, nowMs)` as the design says (empty
  unless `closingUntil(payload, nowMs) > 0`; id through `quoted`, `none` without one; the kind
  from `payload.notice.kind`), with its doc comment, and list it in the file's section index.
  In `tests/agenda.test.mjs`, test it on `closingFollow` payloads: removed and moved give
  `card for event "<id>" closing: removed` / `declined` / `quiet` / `moved`; a "changed" payload and a payload with no
  notice give `""`; a null id gives `none`; a payload whose title is "Budget review" never yields
  a line holding it. Verify: `mise exec -- tests/run.sh --unit` passes.
- [x] 2.2 In `Service.qml` `follow`, keep `root.shown.eventId` in a local before `root.shown` is
  replaced, and after a successful summon of the update, put
  `Logic.closingLogLine(id, payload, now)` in a local and log it when it is not empty (a local,
  so the log call names no event id and the style test's id check holds). Verify:
  `mise exec -- tests/run.sh --unit` passes, `tests/style.test.mjs` included.
- [x] 2.3 In `docs/contributing/security.md`, the journal row of the map: the quoted event id
  with at most a fixed rule name or a fixed closing kind (`Logic.closingLogLine`), never the
  title, place or calendar; its "Held by" cell adds the `closingLogLine` test in
  `tests/agenda.test.mjs`. Verify: the row names `Logic.closingLogLine` and that test, and
  `tests/docs.test.mjs` (links) passes.
- [x] 2.4 In `docs/usage.md`, where the closing notes are described ("Removed from your
  calendar", "Declined in your calendar"), say that OmaCal 6.8 and later leave declined meetings
  out of the agenda, so a meeting declined while its card is open reads as removed, and that the
  closing is logged with the event id. Verify: the sentences are in that paragraph of
  `docs/usage.md`; `tests/docs.test.mjs` (links, keys, glossary) passes.

## 3. Close all windows

- [x] 3.1 In `docs/usage.md`, one sentence where the card and the bar panel close: on Omarchy
  4.6.2 and later, Close all windows (Ctrl+Alt+Delete) closes the card, which does not reopen,
  and the bar panel, which ends a running demo. Verify: the sentence is there and names no
  internal function; `tests/docs.test.mjs` passes.

## 4. Changelog and checks

- [x] 4.1 `CHANGELOG.md`, Unreleased: the relaxed preview fix, the closing log line, and the docs
  on OmaCal 6.8+ declined meetings and Close all windows. Verify: the entry names no internal
  function.
- [x] 4.2 Run `mise exec -- tests/run.sh --unit` (it runs the lint too). Verify: it passes.
- [x] 4.3 Live, after telling the user (it opens synthetic cards in their session):
  `mise exec -- tests/live.sh --restart --only preview,closing` (the restart loads the new
  `Logic.js` and `Service.qml`; the script backs up and restores the user's files). These blocks
  do not go through `Service.follow`, so they do not check the log line (2.1 does); the phase
  with a long `tenseSeconds` is checked by 1.1. Verify: the blocks pass, and `status` shows
  `holdSeconds` 0 and `demoSeconds` 0 afterwards.

## 5. Review

- [x] 5.1 Code and security review of this change's diff (`git diff` plus untracked files), read
  against the proposal, the specs, the design, `docs/contributing/security.md` and the "Design"
  section of `docs/contributing/development.md`. Order:
  - `previewPayload` and its test;
  - `closingLogLine`, its call in `follow` and the security map row (no calendar text reaches
    the journal);
  - the docs and the changelog against the specs.

  How it runs:
  - Two reviewers in separate contexts start together, one for code and one for security, with
    their re-check rounds. A blocker, or a fix that rewrites a large part, gets a fresh full
    round. No other code review of the same diff.
  - Fix what holds, and take decisions to the user.
  - Note here the outcome of every Design finding: fixed, closed by an argued exception, or
    decided by the user.

  Verify: neither verdict leaves a should-fix or a blocker; `mise exec -- tests/run.sh --unit`
  passes after the fixes.

  Outcome: the security review found one should-fix (`closingLogLine` wrote any `notice.kind`
  with a countdown), fixed: only the four closing kinds give a line, and the id goes through
  `validEventId`; its two nits (tests for a hostile id, place and calendar; the map's "Held by"
  cell) fixed. The code review found nits only, all fixed (the phase just before and at the
  synthetic start, place and calendar in the log test, the kind and id checks, the docs wording
  and journal command, the demo's end list, the `follow` comment, the map's follow row), then two
  more nits on re-check (changelog wording, the `eventId` type), fixed. Design findings: none.
  Both re-checks: every finding resolved, no blocker or should-fix. Unit checks pass after the
  fixes.

## Workflow follow-up

- Archive the change after the Review group is ticked, on the user's explicit request.
- After archiving, read "When a release is worth it" in `.claude/skills/ominous-release/SKILL.md`.
