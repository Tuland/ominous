# Design

## Context

See proposal.md for why. Today `Service.qml` runs `Logic.AGENDA_COMMAND` (`omacal agenda --days 2
--json`, bounded in bytes, time and memory) every 60 s; `Logic.readAgenda` turns the output into
events or an error text, and the error text goes to `status.lastError`, the log
(`errorChangeLine`) and the panel. `ALERT_RULES` in `logic/agenda.mjs` is the ordered list of
reasons an event does not alert; `alertRefusal` gives the first one, which the journal logs and
`closingKind` maps to a card note. The panel says "OmaCal not found" by comparing `lastError`
with the text `"omacal exited with 127"` (`logic/panel.mjs:538`).

Measured during the explore (scratch folder, nothing in the repo or the running shell changed):

- Qt 6.12.1's QML engine, the one `/usr/bin/quickshell` links: `Intl` and `Temporal` are
  undefined, `toLocaleString` ignores `timeZone` without an error, the local offsets are right,
  and a module in a subfolder of the imported folder loads. Omarchy's world clock plugin probes
  `date` for the same reason (no `Intl`). Node has `Intl`, so it can serve as a test oracle only.
- A `WorkerScript` can load an `.mjs` that imports the `logic/` modules (it replied
  `{"got":42,"intl":"undefined"}`).
- Ten public `.ics` files (Google, Outlook, others) and one real Google export (2.1 MB, 1123
  events since 2014; only its structure was read, never titles or people): every time zone
  used is defined in the file; Outlook names zones the Windows way (`W. Europe Standard Time`),
  which `date` does not know; recurrence rules use DAILY, WEEKLY, MONTHLY and YEARLY with
  INTERVAL, COUNT, UNTIL, BYDAY with a place in the month, BYMONTHDAY, BYSETPOS and WKST;
  moved occurrences (`RECURRENCE-ID`) and alarms nested in events are common; join links are
  in `X-GOOGLE-CONFERENCE` and `X-MICROSOFT-SKYPETEAMSMEETINGURL`; the calendar's name
  (`X-WR-CALNAME`) is the owner's address, and the owner is an attendee of every event, with
  its answer.
- A reader written for the measure: in the shell's engine, 75 to 84 ms to read the real export
  when it changes, 0 to 1 ms per poll to compute the window (1123 events, 23 still producing
  occurrences); 272 to 402 ms for a made-up 8 MiB file, 6 to 7 ms per poll. Without jumping
  each series to the window, a poll took 0.4 to 1.7 s. Against `omacal agenda --days 14`, the
  8 future timed meetings of the same calendar had the same start and end.

## Goals / Non-Goals

**Goals:**
- Users of OmaCal see and get exactly what they get today; a characterization test holds it.
- The calendar file read within fixed bounds of bytes, events, time and work per poll.
- One place decides the source, so a later change can merge sources by replacing only it.
- No decision reads text meant for the user in the code this change touches.

**Non-Goals:**
- Merging OmaCal and the calendar file; a remote calendar URL (network, and a secret URL is a
  credential); a setting or command for the path; writing the calendar file.
- Quiet events for the calendar file; choosing among the calendar file's calendars.
- The card's own texts (`Alert.qml`, `components/ModeSwitch.qml`) and the bar widget's reply
  comparison: the next change (card texts and translations) moves them.

## Decisions

### 1. OmaCal first; the calendar file only when `omacal` is not found

The source is OmaCal whenever its command exists. Only the exit code 127 (bash's "command not
found") switches to the calendar file; any other OmaCal failure keeps the meetings read before,
as today. The path is fixed, `~/.config/omarchy/ominous.ics`, beside `ominous.json`.

Alternatives: a config key or an IPC command for the path (rejected: a setting nobody needs
while the path can be fixed, and one more input to check); the file first (rejected: OmaCal
gives more and is live); merging both (deferred: decision 3 keeps it possible).

### 2. The calendar file is checked on each poll, not watched

While OmaCal is not found, each 60 s poll runs one bounded `Process`, built as the agenda's
is and with the same bounds (`timeout -k 5 30`, `ulimit -d`, the TERM trap): `omacalCommand`
becomes a general `boundedCommand(script, args)` that both use, so the bounds are written once.
The script is fixed words; the path and the last stamp are its arguments, never part of its
text. The whole argument list, which a unit test pins as the agenda's is pinned:

```
["timeout", "-k", "5", "30", "bash", "-c", <prefix> + <script>, "ominous-calendar-file", <path>, <stamp>]
```

`<prefix>` is the agenda's (`set -e -o pipefail; ulimit -d 524288; trap 'wait; exit 143' TERM; `);
`ominous-calendar-file` is `$0`, so the path is `$1` and the last stamp `$2` (empty on the first
read). `<script>`:

```
[ -e "$1" ] || exit 3
s=$(stat -L -c '%.9Y %s %i' -- "$1")
printf '%s\n' "$s"
[ "$s" = "$2" ] && exit 0
head -c 8388609 -- "$1"
```

The stamp is the change time in nanoseconds, the size and the inode, so two exports in the same
second, a copy that keeps the change time (`cp -p`) and an export renamed over the file are all
seen. Output: the stamp line, then the text when the stamp changed. Exit 3 is a missing file;
the agenda's timeout codes are a read that hangs (a named pipe); any other non-zero code, or a
stamp line that does not parse, is unreadable; more than 8388608 bytes after the stamp line is
too large.

Alternative: a `FileView` watching the file (the explore's first idea). Rejected: a `FileView`
loads the file's text itself, with no byte cap (a link to a huge file would be read whole), and
the spec only asks for "within a minute", which the poll gives.

### 3. One module per source in `logic/sources/`, and one table of sources

- `logic/sources/omacal.mjs`: `AGENDA_COMMAND`, `boundedCommand` (today's `omacalCommand`,
  renamed and generalized by decision 2) and `readAgenda` move here from `logic/agenda.mjs`,
  unchanged but for the error kind (decision 9).
- `logic/sources/calendar-file.mjs`: the path, the cap, the command of decision 2, and the read
  of its output into events, through the reader.
- `logic/sources/ics.mjs`: the iCalendar reader, by format only (no path, no process), so a
  later transport can reuse it.
- `AGENDA_SOURCES` in `logic/agenda.mjs`: the sources in order of priority (`omacal`,
  `calendarFile`), each with its rule answers (decision 5). `chooseSource` is the only place
  that picks the source from the sources' states; a merge would replace only it.
- Every event gets `source`. An OmaCal event keeps its id. A calendar file event's id is
  `file:` + its `UID`; an occurrence of a series adds `/` + its original start, so a changed
  occurrence keeps the id of the one it replaces. A single event moved by a new export keeps its
  id, so its card follows it as moved.

Named reasons for the folder: an extension point with a table (`AGENDA_SOURCES`), and a reader
by format that a planned transport reuses. The "Layout" and "Design" sections get the rule:
a subfolder of `logic/` only for an extension point with a table; it holds the table's modules
and the modules only they import (`ics.mjs`). Every check that assumes a flat `logic/` reads the
folder too: in `tests/style.test.mjs` the module list (`list("logic", ".mjs")`), the opening
comment and JSDoc checks, the APIs not allowed, the import checks of `index.mjs` and between
modules (with a new invariant: only `.mjs`, one level deep, every module reached from
`index.mjs`, relative imports that stay inside `logic/`); the import pattern of `tools/logic.mjs`
and the module loading of `tests/scripts.test.mjs`; the default files of
`tools/code-metrics.mjs`; the `tsc` file list of `tools/lint.sh` (a shell glob, which does not
enter subfolders). Git pathspecs `logic/*.mjs` in the release skill already match subfolders.

Alternatives: flat names `logic/source-*.mjs` (rejected by the user: they tell a contributor
the folder has no structure for sources); one module for both (rejected: the reader alone is
the largest part, and a future source would grow it).

### 4. A change of source leaves the open card alone

What the service remembers of an agenda card (`Shown`) gets the card's source. `followShown`
forgets the card (as after a user close, never counted down) when the agenda's source is not the
card's. Its ids come from the other source, so following would close it as removed. Being in
`followShown`, the rule also holds for the follow that runs when a hold ends.

### 5. Rules: sources answer facts, rules hold the policy

Each source fills the same event shape (facts: times, answer, organizer, `quiet`,
`cancelled`, link, calendar) and never reads the config or `safeUrl`: `safeUrl` stays where it
is today, in the `noLink` rule and the card's payload. The calendar file's link is the raw value
of the first link property the event holds. Each entry of
`ALERT_RULES` stays one shared pure test. Each source declares, at the top of its module, every
rule as `applies` or `notImplemented`:

| Rule | `omacal` | `calendarFile` |
|---|---|---|
| `cancelled` | notImplemented (OmaCal leaves cancelled events out) | applies (`STATUS:CANCELLED`) |
| `declined` | applies | applies (the owner's answer, decision 7) |
| `quiet` | applies | notImplemented |
| `allDay`, `badStart`, `noLink`, `calendar` | applies | applies |

A `notImplemented` rule is skipped for that source's events. Invariant tests: each source's
keys are exactly the names of `ALERT_RULES` (a new rule makes every source answer it); the
policy rules (`allDay`, `badStart`, `noLink`, `calendar`) are `applies` everywhere; the lookup
by source reads an own key of an object with no prototype, and an event of an unknown source is
not alertable. `readAgenda` stamps `source: "omacal"` on every OmaCal event in the same step
that adds the lookup, so no OmaCal event is ever without a source. `alertRefusal` still gives only the first refusal, so the journal and
`closingKind` keep their shape. A characterization test runs today's OmaCal cases through the
new chain and gets the same refusals.

Alternative: each source carries its own rule functions (rejected: the policy, `onlyWithLink`
for one, would be copied into every source).

### 6. `cancelled`, first in the order

A new rule `cancelled` (`ev.cancelled === true`) goes first in `ALERT_RULES`, a new closing
kind `cancelled` with the note "Cancelled in your calendar" goes into `NOTICES` and
`CLOSING_KINDS` (five kinds), and the closing log line accepts it. A cancelled event that is
also declined closes as cancelled: the stronger fact.

### 7. Declined: the owner is the attendee named like the calendar

The calendar file's owner is the `ATTENDEE` whose value, after `mailto:` and whatever its
parameters (`CN`, `PARTSTAT`), equals `X-WR-CALNAME`, compared without case, when that name is
an address: one `@`, no spaces. The owner's `PARTSTAT` gives `response`
(`ACCEPTED` accepted, `DECLINED` declined, `TENTATIVE` tentative, else none), and `organizer`
is true when `ORGANIZER` is the owner, so `isConfirmed` and the grouping of invitations work as
with OmaCal. Without an owner, every event is an unanswered invitation, as an OmaCal event with
no answer is.

### 8. The calendar rule: `calendars` names OmaCal's calendars

`inChosenCalendars` applies the list to events whose source is `omacal`; a calendar file event
passes. Entries carry no source prefix. Notes for a later merge, not built now: a calendar's
identity would be its source and its name, with a separator that an OmaCal id (which can be an
`https://` URL) cannot hold; lists would only add (no exclusions); entries of a source no longer
present would be flagged, never deleted.

### 9. Errors and states are kinds; text comes from tables

- Each read gives an error kind from a closed set with its literal-union type:
  `AGENDA_ERRORS = ["notFound", "timedOut", "exited", "tooLarge", "unreadable", "missing"]`
  (with `exitCode` for `exited`). The calendar list's read gives the same kinds, since
  `errorChangeLine` compares kinds for every read. `lastError` keeps its texts, now built from the kind by one
  table (`agendaErrorText`), adding "calendar file too large", "unreadable calendar file" and
  "no calendar file". `errorChangeLine` compares kinds and writes the same texts as today, so
  OmaCal's log lines do not change.
- `status` gets `agendaSource` (`omacal`, `calendarFile` or `""`) and `agendaSources`: for each
  source `{inUse, error}`, plus `changedAt` (ISO time) and `unreadEvents` for the calendar file.
  `lastError` is the error of the source in use, or OmaCal's when none is. `calendarList` holds
  the calendars of the source in use: the calendar file's (none or one) in calendar-file mode,
  set when the file is read; when OmaCal becomes the source again, the service runs `omacal
  calendars` at once, as at start, and the list is empty until it answers. The Calendars row
  reads one key whatever the source.
- `panelHeader` decides "OmaCal not found" from `agendaSources.omacal.error === "notFound"` and
  no source in use. The caption (age or error) and the tooltip are built in `logic/panel.mjs`
  from `agendaSources` and the clock, with their words in `PANEL_TEXT`.
- The three joins of text in `components/SettingsPanel.qml` (the "More settings" mark and label,
  line 303; an emoji and a value, lines 631 and 646) come from `panelModel` instead.

### 10. The Design rule: a decision never reads text meant for the user

Text for the "Strong rules" of the "Design" section, written as the first task so the rest of
the diff is written under it (the wording approved by the user after a second opinion: a first
draft also asked every reply to be a kind, and listed exceptions that were not true):

> **A decision never reads text meant for the user.** Code decides on a kind from a closed set,
> never by comparing, matching or parsing an error message, a reply, a label or a note, and the
> text of a kind comes from a table keyed by it, as `agendaErrorText` gives `lastError`. Testing
> whether a text is empty is not reading it. Known exception, until the card texts move: the bar
> widget compares a reply with `Logic.DEMO_REFUSAL` (`BarWidget.qml`); a diff that adds another
> such comparison is a should-fix.

A style test holds the part a test can see: in `logic/` and the QML, no comparison (`===`,
`!==`, `==`, `!=`, `switch` case) against a string literal holding a space, proven by a
deliberate break. `docs/contributing/development.md` holds project rules: the user saw the
texts before they were written.

### 11. The iCalendar reader

- **Scan** once, when the file changes: lines split on CRLF or LF, folded lines joined, no
  regular expression per line; components tracked by depth, so `VALARM` and other nested ones
  are skipped; only a closed list of properties is kept (`UID`, `DTSTART`, `DTEND`, `DURATION`,
  `SUMMARY`, `LOCATION`, `STATUS`, `RRULE`, `EXDATE`, `RECURRENCE-ID`, `ORGANIZER`, `ATTENDEE`,
  the link properties, `X-WR-CALNAME`, and the `VTIMEZONE` parts). `DESCRIPTION` and `URL` are
  never kept. Text values are unescaped (`\n`, `\,`, `\;`, `\\`) and then cleaned as OmaCal's are.
  A file that does not open and close one `VCALENDAR` is unreadable.
- **Link properties**: one ordered constant, `LINK_PROPERTIES = ["X-GOOGLE-CONFERENCE",
  "X-MICROSOFT-SKYPETEAMSMEETINGURL", "CONFERENCE"]`, documented in `docs/usage.md`; never a
  setting. The link is the raw value of the first of them the event holds; `safeUrl` checks it
  where it checks OmaCal's links (decision 5), with no fallback to the next property.
- **Times**: a `TZID` time is converted with the file's `VTIMEZONE` (its `STANDARD` and
  `DAYLIGHT` parts, `TZOFFSETFROM`, `TZOFFSETTO`, and their yearly rules); `Z` is UTC; neither is
  local time; a date alone is all-day. With neither `DTEND` nor `DURATION`, a date lasts one day
  and a time has no length (RFC 5545). A wall time that a change skips moves forward by the gap;
  one that occurs twice takes the first. `UNTIL` and `EXDATE` are converted as `DTSTART` is. The
  end is `DTEND`, else `DTSTART` plus `DURATION`, computed after conversion. `Intl` is never used
  in `logic/` (a style test), only as the oracle in tests.
- **Live items**: after the scan, only what can still give an occurrence in the window is kept:
  single events not yet ended, series whose end is not past, overrides, exclusions, zones.
- **Window**, on every poll: from now less the grace (120 s) to two days ahead, as OmaCal's
  `--days 2`. A series without `COUNT` jumps to the period just before the window with exact
  calendar arithmetic (days, weeks, months, years), never by an average length. A series with
  `COUNT` is walked once, at scan time, to its last occurrence.
- **Bounds against a hostile file**: 8 MiB in bytes and 30 s for the read (decision 2); at most
  `ICS_MAX_EVENTS` events (20,000, against 1123 in the real export and 4044 in the 8 MiB test
  file); at most `ICS_MAX_STEPS` steps for one series to reach the window or to walk its `COUNT`
  (10,000: a daily series of 27 years), and `ICS_MAX_TOTAL_STEPS` for a whole read, or a poll
  (100,000). A step is a day a period of the rule looks at (a daily rule 1, a weekly up to 7, a
  monthly with weekdays 31). At most `ICS_MAX_ZONE_CHANGES` changes of offset described by the
  file's zones (256, against 2 a zone in every sample), 32 values in one part of a rule, and
  `ICS_MAX_EVENTS` occurrences in one window. Over the events bound the file is refused as too
  large; over any other bound, the zone's events or the series are not read and are counted. A
  window cut by the steps or the occurrences bound is marked incomplete, and the open card is
  not followed on it (no false "Removed"), only on the next complete one.
  At most `ICS_MAX_EXCLUSIONS` excluded dates (20,000; over it the file is refused): 8 MiB of
  them took 2.3 s to 4.4 s to read. A duration over 100 years reads as none.
  Offsets are computed for the years 2020 to 2050; a time outside them, past or far off, uses
  the nearest year's list.
  Measured in the shell's engine (Qt 6.12.1, offscreen, made-up files; read, then one poll):
  the 8 MiB file 420 ms and 7 ms; 20,000 events 500 ms and 20 ms; the steps bounds 75 ms and
  630 ms; the widest rules 360 ms and 290 ms; 256 zone changes with 20,000 events over 131
  years 870 ms and 16 ms. With 1,000,000 total steps a poll took 5.5 s, and with 2048 zone
  changes a read took 27 s: both bounds were lowered to what fits in one second.
- **What is not read**, each counted in `unreadEvents`: a zone the file does not define, a rule
  with a frequency under a day or a part outside the list in the spec, added dates (`RDATE`), an
  override for "this and the following" occurrences (`RANGE=THISANDFUTURE`). `RDATE` is rare in
  the samples; reading it half would hide occurrences without a trace, so its series is counted.

### 12. Parsed on change, on the shell's thread

The reader runs in the service when a new text arrives, and the window is computed on every
poll. No `WorkerScript` now: the measured times are a fraction of a second once per export.
Measured above, a `WorkerScript` can run the same modules, so it is the lever if a file proves
slow, not a smaller cap.

### 13. The panel in calendar-file mode

Under the header line, a caption in the style of "Set here, not in the config file yet":
"Calendar file, 3 days old" (150 px in the caption font, measured, of the panel's 380), or the
error. It comes right under the header line, before the line about the config file. The line's
tooltip: "From your calendar file, exported 3 days ago". The age is the file's last change, in
calendar days in local time; `docs/panel.md` says so, since a copy made later is younger than
its export. The Calendars row as the spec says: no menu, the calendar file's name as plain
text, the note about a kept OmaCal choice. A caption is visible text, so the panel says it
without hover; the panel's tooltips cannot be reached from the keyboard.

### 14. A demo scene for the calendar file

`file` joins the demo scenes with made-up data (`work@example.com`, changed three days before
the demo), so `tools/shoot-panel.sh` can photograph calendar-file mode without the user's data.

## Risks / Trade-offs

- [A source change during a meeting's alert window can alert it again: the two sources give
  different ids] → Only when OmaCal is installed or removed in those minutes; accepted.
- [A stale export misses new meetings] → The caption shows the file's age; the README says
  to export again or automate it.
- [A time zone rule the reader does not know] → Events of that zone are not read and counted in
  `status`; the README says which files work.
- [The scan blocks the shell for up to a few hundred ms on a large file] → Once per export,
  bounded by the cap and `ICS_MAX_EVENTS`; `WorkerScript` is ready if needed.
- [A file that changes while being written] → Read as cut short and refused; the meetings read
  before stay until the next poll.

## Migration Plan

Additive. Nothing changes for an install with OmaCal. Without OmaCal, nothing changes until the
user saves a calendar file. Removing the file, or installing OmaCal, goes back to today's
behavior.
