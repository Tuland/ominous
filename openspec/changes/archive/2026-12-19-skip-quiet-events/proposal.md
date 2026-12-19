# Proposal

## Why

Some calendar events only hold time: an "Unavailable" block kept busy so nobody books the hour.
Ominous opens its full-screen card for each of them, as for a real meeting, and `calendars`
cannot help because the holds sit on the same calendar as the meetings (GitHub issue #1). Since
6.10.0, OmaCal lets the user list such titles under Settings → Menu bar → Quiet events, keeps
them out of its own menu bar and reminders, and marks them `"quiet": true` in
`omacal agenda --json`. Ominous should honour that choice too.

## What Changes

- An agenda event whose `quiet` is exactly `true` never alerts. A missing field (OmaCal before
  6.10.0) or any other value counts as not quiet, so nothing changes for anyone without a quiet
  list. The `status` counts and the panel's next meeting follow, since they share the filter.
- No new key, no panel row: the list lives in OmaCal and Ominous follows it. A user who wants a
  card for a listed title removes it from OmaCal's list (OmaCal's own reminder for it is set by
  OmaCal's "Hide from reminders" switch, which the agenda does not report).
- Which events alert is decided by an ordered table of named rules (declined, quiet, all-day,
  start, link, calendar), shared by the cards and the closing line of an open card; the shell's
  log says once, by event id and rule name, why a meeting in its alert window got no card.
- A card on screen whose meeting becomes quiet counts down and closes, like a declined one, with
  its own line: "Quiet in OmaCal - closing in N s".
- A written rule for settings: a fact OmaCal's agenda gives about an event is followed with no
  key; Ominous keys are for the card itself, in two lists (panel keys, also set from the panel,
  and file-only keys, set only in `ominous.json`); the user decides the doubtful cases. In a
  short `### Settings` subsection of `docs/development.md`, and one line in `CLAUDE.md`.
- Docs: `docs/usage.md` (which meetings alert, what an open card says), `docs/glossary.md`
  ("Meeting", and the new term "Quiet"), the security map in `docs/development.md` (a row for
  the `quiet` field).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `meeting-selection`: a new requirement, quiet meetings do not alert.
- `untrusted-input`: "A removed or declined meeting counts down and closes" and "A moved
  meeting counts down and closes" gain the quiet case and its line.

## Impact

- `Logic.js`: `isAlertable`, the `AgendaEvent` typedef, the follow of an open card
  (`calendarFollow`, `closingFollow`), `NOTICE_KINDS` and `noticeText`. No QML behavior change: only the header comment of
  `Alert.qml`, which lists the closing lines.
- Tests: `tests/agenda.test.mjs` (the filter, `status`, grouping, the follow), the notice text
  and payload check where the other kinds are tested.
- Docs and rules: `docs/usage.md`, `docs/glossary.md`, `docs/development.md` (the settings rule and
  the map), `CLAUDE.md`; `CHANGELOG.md` under Unreleased after the archive, crediting the reporter.
- Security: `quiet` is a new agenda field, so the 0.5.0 audit is full under the release rules
  (a new name since the last full audit). It can only remove a card, never add one, open a link
  or run anything.
- Users: nobody with an empty quiet list or an OmaCal older than 6.10.0 sees a change. Someone
  with a list stops getting cards for the listed titles once they update Ominous.
