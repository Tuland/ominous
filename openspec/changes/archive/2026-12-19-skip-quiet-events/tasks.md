# Tasks

## 1. Quiet meetings do not alert

- [x] 1.1 In `Logic.js`, `isAlertable` returns `false` when `ev.quiet === true`, right after the
  all-day and declined checks, and its doc comment says so; the `AgendaEvent` typedef gains
  `@property {boolean} [quiet]` ("Whether the title is on the user's OmaCal quiet list"). No
  other change to the filter. Verify: `git diff Logic.js` shows one new condition in
  `isAlertable`; `grep -n "quiet" Logic.js` finds the typedef property and the doc comment;
  `mise exec -- tools/lint.sh` is clean (`tsc` included).
- [x] 1.2 In `tests/agenda.test.mjs`, beside the filtering and `onlyWithLink` tests: `quiet: true`
  is not alertable, and `nextDue` gives `null` for a quiet event in its alert window, with `onlyWithLink` on or off; a missing field, `false`, `"true"`, `1` and
  `null` are alertable; `statusSnapshot` counts neither the quiet event in `upcomingAlertable`
  nor its start as `nextStart` (the next start is the next event that is not quiet), while
  `events` still counts every row; `claimDue` with a quiet event and an unanswered invitation at
  the same start returns the invitation. In `tests/characters.test.mjs`, beside the other
  `pickTime` tests: a quiet event in its alert window does not set the time. Verify: the tests pass, and fail when the 1.1 condition
  is removed (try once, then restore).
- [x] 1.3 Docs for the filter: in `docs/usage.md`, "Which meetings alert" gains a line after the
  all-day and declined one: meetings OmaCal marks quiet (titles listed under Settings → Menu bar
  → Quiet events, OmaCal 6.10.0 or later) never alert, and to get a card for one, remove its
  title from that list. In `docs/glossary.md`, "Meeting" reads "not all-day, not declined, not
  quiet", and a new row under Meetings defines **Quiet**: an event whose title is on OmaCal's
  Quiet events list, which never alerts. Verify: `mise exec -- node --test tests/docs.test.mjs` passes; `grep -n
  "quiet" docs/usage.md docs/glossary.md` shows both lines.

## 2. A card whose meeting becomes quiet

- [x] 2.1 In `Logic.js`: `NOTICE_KINDS` gains `"quiet"`; one helper (typed JSDoc, listed in the
  index at the top under "The open card") gives the closing kind of an event: `"declined"` when
  declined, else `"quiet"` when `quiet === true`, else `"removed"`; `calendarFollow` uses it where
  the same meeting no longer alerts, and for the best candidate of a moved meeting that is
  declined or quiet (a candidate that alerts still gives "moved"); `noticeText` reads "Quiet in
  OmaCal" for the new kind; the `Notice` typedef and the doc comments that list the kinds
  (`closingFollow`, the comment above `CLOSING_SECONDS`, the header comment of `Alert.qml`) name
  it. Verify: `mise exec -- tools/lint.sh` clean; `mise exec -- node --test
  tests/style.test.mjs` passes.
- [x] 2.2 Tests: in `tests/agenda.test.mjs`, beside "over, removed, declined, no longer
  alerting" and "moved and declined": a refresh with the card's meeting `quiet: true` gives
  notice kind `"quiet"`, with no link in the payload; declined and quiet gives `"declined"`; a new title that is also quiet gives
  `"quiet"`, not `"changed"`; a
  moved meeting whose new start is quiet gives `"quiet"`, and moved, declined and quiet gives
  `"declined"`. In `tests/payload.test.mjs`:
  `normalizeNotice({ kind: "quiet", closeInSeconds: 15 })` keeps both, and `noticeText` gives
  "Quiet in OmaCal - closing in 15 s". Verify: the tests pass; with the kind removed from
  `NOTICE_KINDS` the payload test fails (try once, then restore).
- [x] 2.3 Docs for the closing line: in `docs/usage.md`, the follow bullet names a meeting made
  quiet and "Quiet in OmaCal" beside the other lines; in `docs/development.md` ("Security"), the
  map row "OmaCal agenda: a meeting changed while its card is open" lists quiet meetings among
  those that get a closing card. No card screenshot: the new line is shorter than "Declined in
  your calendar - closing in 15 s", which already fits. Verify: `grep -n "Quiet in OmaCal"
  docs/usage.md Logic.js` finds the doc line and the text; `grep -n "| OmaCal agenda: a meeting
  changed while its card is open" docs/development.md` shows quiet in that row; `mise exec -- node --test
  tests/docs.test.mjs` passes.

## 2b. Named rules and the refusal log

- [x] 2.4 Refactor in `Logic.js` per design decision 1, "Shape": `ALERT_RULES` (typed
  `AlertRule` typedef), `alertRefusal`, `hasDateStart`, `inChosenCalendars`, all with JSDoc and
  in the index under "Agenda"; `isAlertable` and `closingKind(ev, cfg)` derive from
  `alertRefusal`, with no declined or quiet check of their own; `calendarFollow` uses them in
  both places. Tests in `tests/agenda.test.mjs`: one per rule name, `"notEvent"`, `""` for an
  alerting event, and the order (all-day + quiet gives `"quiet"`, declined + quiet gives
  `"declined"`, out of calendar + quiet gives `"quiet"`, and the follow closes an all-day and
  quiet meeting with `"quiet"`). Verify: every existing test passes unchanged; `mise exec --
  tests/run.sh --unit` passes; `grep -n "quiet === true" Logic.js` finds only the rule.
- [x] 2.5 Refusal log per design decision 6: `Logic.newRefusals(events, nowMs, cfg, logged)`
  (JSDoc, index) and its call in the tick of `Service.qml`, which logs
  `no alert for event <Logic.quoted id>: <reason>` and prunes `logged` with `pruneFired`. Tests
  in `tests/agenda.test.mjs`: once per event and start, not again on the next tick, again for a
  new start; the reason is the first refusing rule; nothing for an alerting event, an entry that
  is not an object, a start that is not a date, or an event outside its alert window; no title
  in the result. Docs: `docs/usage.md`, "Which meetings alert", says that the shell's log names,
  once, the rule that kept a meeting in its alert window from getting a card, with the command
  to read it; the map rows "OmaCal agenda: title and link" and "OmaCal agenda: `quiet`" in
  `docs/development.md` say the journal holds the quoted id and a rule name. Verify: `mise exec
  -- tests/run.sh --unit` passes (`tests/style.test.mjs` checks the new log line quotes the id).

## 3. The settings rule, and the map

- [x] 3.1 In `docs/development.md`, a new subsection `### Settings` right after "The service's
  cycle", with the text of design decision 4 (what Ominous follows with no setting, what its keys
  are for, panel keys and file-only keys, the escape hatch, the cases the user decides). In
  `CLAUDE.md`, "Rules", one line after "Calendar data is untrusted input" pointing to it: a fact
  OmaCal's agenda gives about an event is followed with no key, keys are for the card in two
  lists (panel keys, file-only keys), and the listed cases go to the user before a change is
  written. Verify: the subsection's body is at most 22 lines; `grep -n "panel key"
  docs/development.md CLAUDE.md` finds both; every key of `CONFIG_FIELDS` with "—" in the Panel
  column of `docs/configuration.md` is outside `OVERRIDE_KEYS`, `mode` and `themes` (`joinHosts`
  today), and every key of `OVERRIDE_KEYS` is listed in "Settings from the panel" there; `mise
  exec -- node --test tests/docs.test.mjs` passes.
- [x] 3.2 In `docs/development.md` ("Security"), the map row of design decision 5 ("OmaCal
  agenda: `quiet`"), after the row of 2.3, with the tests of 1.2 and 2.2 as "Held by". Verify:
  `mise exec -- tests/run.sh --unit` passes; `grep -n "OmaCal agenda: \`quiet\`"
  docs/development.md` finds it.

## 4. Live check

- [x] 4.1 Tell the user that the checks restart the shell and keep a test card open across an
  agenda refresh for about a minute, then run `mise exec -- tests/run.sh --restart --refresh`
  (OmaCal is 6.20.0 now, with `quiet` on every row). Verify: every check passes; afterwards
  `omarchy-shell ominous status` shows `holdSeconds` 0 and an empty `lastError`. Run again
  after 2.4 and 2.5 (the first run, before them, passed 67/67).

## 5. Review

- [x] 5.1 Code and security review of this change's diff (`git diff` plus untracked files),
  read against the proposal, the specs, the design and the "Security" section of
  `docs/development.md`. The points to check: only `quiet === true` skips, and every caller of
  `isAlertable` agrees (cards, grouping, `status`, the panel's next meeting, the next
  character's time, the follow); the
  closing kind order (declined, quiet, removed) in both places of the follow; the new notice
  kind accepted by the payload check with no fields and drawn from fixed text; the map row and
  the rule paragraph match the code and stay short; nothing reads OmaCal's settings.
  - Two Cursor reviewers start together in herdr, `diff-review` and `security-review`, each in
    its own pane, with their re-check rounds. A blocker, or a fix that rewrites a large part,
    gets a fresh full round. No other code review of the same diff.
  - Fix what holds, and take decisions to the user.
  - After 2.4 and 2.5 (they rewrite the filter and add a log line), a fresh full round of both
    reviewers; the first round's findings stay fixed. Also check: the rule order matches the
    specs, the refusal line never holds calendar text, and it is logged once per event and start.

  Verify: neither verdict leaves a should-fix or a blocker; `mise exec -- tests/run.sh --unit`
  passes after the fixes.

## Workflow follow-up

- Archive the change, then under `## [Unreleased]` in `CHANGELOG.md`: meetings OmaCal marks
  quiet no longer get a card, and a card whose meeting becomes quiet says so; credit the reporter
  of issue #1 (@cwilliams5).
- Commit when the user asks, with "Closes #1" in the message.
- Once released, reply on issue #1: why there is no key (one setting, OmaCal's, and how to get a
  card back), with the text approved by the user first.
- Next in 0.5.0: the agenda size cap, then the live restart flake, then the grid-inspect gaps.
