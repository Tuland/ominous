# Design

## Context

See proposal.md, "Why". Which agenda events may alert is decided in one place, `Logic.isAlertable`
(timed, not declined, a start a `Date` holds, `onlyWithLink`, `calendars`). Every other decision
goes through it: `nextDue` and `isDueNow` (when a card opens), `claimDue` (the grouping of
invitations), `statusSnapshot` (the `status` counts and next start, which the panel shows),
`pickTime` (the next character's time) and `calendarFollow` (an open card whose meeting no longer
alerts closes with a note).

What OmaCal sends, measured on OmaCal 6.20.0 on 2026-12-19: every row of `omacal agenda --json`
has `quiet`, a boolean, `false` on every row while the quiet list is empty; nothing about OmaCal's
two switches ("Hide from the menu bar", "Hide from reminders"). OmaCal's source
(`crates/omacal-core/src/quiet.rs`, `src-tauri/src/cli.rs`) computes it locally: the event's
title, trimmed and folded for case and accents, against the user's list, matched whole or with
"contains"; an untitled event is never quiet; the field is set "whichever switches are on".
OmaCal 5.4.0 sent no such field.

The shape (no key) was settled in explore: the user, then two separate Cursor opinions. The
first, asked about this case, chose a key with default `true`; the second, asked first for a
general rule on what Ominous takes from OmaCal, chose no key at 0.88. The user chose no key.

## Goals / Non-Goals

**Goals:**
- A quiet event never opens a card, and nothing else Ominous does treats it as a meeting.
- An open card whose meeting becomes quiet says so in its own words.
- The rule behind "no key" is written down, so the next OmaCal field is decided the same way.
- Why an event gets no card is decided in one place, by named rules, and the journal says it.

**Non-Goals:**
- No copy of the quiet list, no reading of OmaCal's settings or its switches.
- No minimum OmaCal version: an older OmaCal just never marks anything quiet.
- `tools/shoot-card.sh` keeps its four notices; a still card of the quiet line is not needed for
  the docs.
- No notice to the user when a quiet event is skipped: Ominous cannot tell the rare case (title
  listed, OmaCal's reminder kept) from the usual one, so it would speak to everyone who asked
  for silence.

## Decisions

### 1. The filter goes in `isAlertable`, on `quiet === true` only

One line after the all-day and declined checks. Being in `isAlertable`, it reaches every caller
listed above at once, so `status`, the panel's next meeting, the grouping and the follow agree
with the cards. Only the boolean `true` counts: a missing field, `"true"`, `1` or `null` read as
not quiet, the way `onlyWithLink` reads only `true`.

Alternatives:
- *Drop quiet rows in `readAgenda`*: the follow would then find the meeting gone and say
  "Removed from your calendar", and `status`'s `events` (every row of the agenda) would stop
  counting what is still in the calendar.
- *Filter in `nextDue` only*: `status`, the panel and the grouping would still count the holds.

**Shape: an ordered table of named rules.** `ALERT_RULES` lists each reason an event does not
alert, as `{ refuses, test }`, in order: `declined`, `quiet`, `allDay`, `badStart`, `noLink`,
`calendar`. `alertRefusal(ev, cfg)` gives the name of the first rule that refuses, `"notEvent"`
for an entry that is not an object, or `""` when the event alerts; `isAlertable` is
`alertRefusal(ev, cfg) === ""`. The start and calendar checks become named predicates
(`hasDateStart`, `inChosenCalendars`). The order is the precedence of the closing line: the
reasons the card names (declined, then quiet) come first, so an all-day or out-of-calendar
event that is also quiet still reads "Quiet in OmaCal". A new OmaCal field is one row and its
tests. The cards do not change.

Alternative: *keep the guard clauses* (Fowler's "Replace Nested Conditional with Guard
Clauses"). It was the first implementation: it mixed product rules with parsing in one
function, and `closingKind` repeated the declined and quiet checks.

### 2. No key

Ominous follows the field with no setting (see proposal.md). A key could be added later with
default `true` and no defaults epoch, since the behavior would not change for anyone; removing
a key later would bring cards back. The reporter's caveat (a title listed but OmaCal's
reminders kept for it) costs that user the full-screen card only: OmaCal's reminder still comes,
since its switch is off, and removing the title from the list brings the card back.

Alternatives: a `skipQuiet` key with default `false` (opt-in, like `onlyWithLink`), or `true`
for new installs through a new defaults epoch, or `true` for everyone. Each adds a panel row, a
glossary line, tests and docs for a mismatch the user can already undo in OmaCal; the epoch
variants would also keep the cards for exactly the existing users who made a quiet list.

### 3. A card whose meeting becomes quiet: its own closing line

Today a meeting that stops alerting closes the card with "Removed from your calendar", which
would be false here: the meeting is still in the calendar. A fifth notice kind, `quiet`, reads
"Quiet in OmaCal" before the usual " - closing in N s". `closingKind(ev, cfg)` picks the kind
for the two places that close the card (the same meeting no longer alerting, and the best
candidate of a moved meeting) from `alertRefusal`: `declined` and `quiet` give their own kind
(declined first: the user's own answer is the more specific fact), any other refusal gives
`removed`; for a moved meeting, a candidate with no refusal gives `moved`. `NOTICE_KINDS` gains `quiet`, so `normalizeNotice` accepts it with no
fields, as `removed`; `noticeText` builds it from fixed words, never from the payload.

When it happens: the card opened for a hold, the user listed the title in OmaCal without
dismissing the card first (for instance with the card set aside), and the next agenda read
(within 60 s) marks it quiet.

Alternatives:
- *Keep "Removed from your calendar"*: no code, but the line is untrue.
- *Close at once, with no line*: honest, but a card that vanishes without a word looks like a
  fault; today only a meeting that is over closes that way.

### 4. The rule for settings

A short subsection, `### Settings`, right after "The service's cycle" in `docs/development.md`,
and one line in `CLAUDE.md`'s rules that points to it. Not at the end of "The service's cycle":
the rule is about every setting, not only the agenda read. Draft:

> Ominous follows what OmaCal's agenda says about an event, with no setting of its own: all-day,
> declined and quiet events never alert; OmaCal's settings for its own views and reminders are
> not copied. Ominous's keys are for the card: when it appears, how it looks, which calendars and
> links deserve one. Every key is declared in `CONFIG_FIELDS` and set in `ominous.json`. A
> **panel key** can be set from the panel too: one that people change often and understand at a
> glance. These are the keys of `OVERRIDE_KEYS`, saved in `overrides.json`, and `mode` and
> `themes`, saved in `state.json` and `themes.json` (`PANEL_ROWS` is the panel's layout, not
> this list). Any other key is a **file-only key** ("—" in the Panel column of
> `docs/configuration.md`, as `joinHosts`), documented and tested the same. An escape hatch from
> an OmaCal fact, added only after a real request, is a file-only key whose default follows
> OmaCal. A file-only key may move to the panel later; a panel key never leaves it, since what
> people saved from the panel would stop applying. The user decides, before a change is
> written:
>
> - when a field only approximates what they want (`quiet` says a title is listed, not whether
>   OmaCal still reminds of it);
> - when its meaning is weak for a full-screen card (an event shown as Free);
> - when OmaCal changes what a field means;
> - when following a field could silence every card;
> - which list a new key belongs to, when that is unclear.

The two lists already exist, in the code and in the files: `CONFIG_FIELDS` and `ominous.json`
hold every key; `OVERRIDE_KEYS`, with `mode` and `themes`, is the panel's part, and
`overrides.json` ignores any other key. `PANEL_ROWS` lays out the panel: its "Join hosts" row
edits `joinServicesRemove`, `joinHostsAdd` and `joinHostsRemove`, never `joinHosts`. The subsection names them and gives the criterion; it adds no file and no code. It
is the shape of a settings window over a full config file: the window shows the frequent
choices, the file holds every key.

The doubtful cases are the ones the explore found: the proxy (quiet and the reminder switch), the
weak meaning (Show as Free, not exported yet), a changed meaning, a field that could silence
everything, and a key whose list is unclear. The names "panel key" and "file-only key" stay in
`docs/development.md`: users already have the Panel column of `docs/configuration.md`, so the
glossary gains no term for them, and the rule is not repeated in the user docs.

Alternatives:
- *The paragraph at the end of "The service's cycle"*: right for the OmaCal half, out of place
  for the two lists of keys.
- *A separate file for advanced keys*: it would split `ominous.json` and need a migration of
  every file in use, for no gain over the "—" the docs already show.
- *Every key in the panel*: `joinHosts` replaces a whole list of hosts, a choice the panel
  already covers with `joinHostsAdd`, `joinHostsRemove` and `joinServicesRemove`.

### 5. The security map

A row after "a meeting changed while its card is open":

| Source | Used for | Rule | Held by |
|---|---|---|---|
| OmaCal agenda: `quiet` | Whether a meeting gets a card, the grouping of invitations, the `status` counts, the panel's next meeting, the next character's time, the closing line of an open card | Set by OmaCal from the user's own quiet list, matched on the title; only `quiet === true` skips (`Logic.ALERT_RULES`, `Logic.alertRefusal`), anything else counts as not quiet. It can only take a card away, never add one, open a link or run anything; it is never shown or put in `status`, the journal names only the rule (`quiet`) beside the quoted event id (`Logic.newRefusals`), and the closing line is fixed text (`Logic.noticeText`). Known limits: every event whose title matches the list is skipped, an accepted or organized meeting as well as an invitation whose title the inviter chose (the list is the user's own, and a "contains" entry can catch a real meeting); `quiet` does not say whether OmaCal still reminds of the event | `tests/agenda.test.mjs`, `tests/payload.test.mjs`, `tests/characters.test.mjs` |

The "a meeting changed" row adds the quiet case to its list of closing cards. The "title and
link" row (the journal and `status`) adds the refusal line of decision 6: the event id, quoted,
and a rule name, never a title. The file-to-source
table needs no line: `Service.qml` and `Logic.js` already handle every source, and `Alert.qml`
only draws the notice it receives through the payload, already its row.

### 6. The journal says why a meeting got no card

When an event enters its alert window and `alertRefusal` refuses it, the service logs one line,
once per event and start: `ominous: no alert for event "<id>": quiet`.
`Logic.newRefusals(events, nowMs, cfg, logged)` returns the `{ eventId, reason }` pairs not
logged yet and marks them in `logged`, pruned after a day like `fired` (`pruneFired`).
`"notEvent"` and `"badStart"` are never logged: they have no alert window. The line holds only
the quoted id and a rule name, never a title. The reason is not shown to the user: no `status`
field, no panel row.

Alternatives:
- *A count by reason in `status`*: visible without the journal, but a new field in a command
  the panel reads, for a question asked rarely.
- *Log on every tick*: one line per refused event every 5 s.

## Risks / Trade-offs

- [An invitation titled to match the user's list loses its card] → known limit in the map. The
  title is the inviter's, but the list is the user's own and OmaCal hides that reminder too; the
  meeting stays in the calendar, and with exact matching (OmaCal's default) the inviter must
  guess a whole title.
- [A "contains" entry in OmaCal catches a real meeting] → the user's list, fixed in OmaCal; the
  usage line says where the list is.
- [OmaCal later sends `quiet` for another reason, or adds the switch states] → the rule's
  "changed meaning" case: the user decides then.

## Migration Plan

None. Users without a quiet list or with an OmaCal older than 6.10.0 see no change; users with a
list stop getting cards for the listed titles once they update Ominous. Rollback is a revert.
