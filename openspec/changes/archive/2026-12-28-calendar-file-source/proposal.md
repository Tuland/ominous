# Proposal

## Why

Ominous reads meetings only from OmaCal: without the `omacal` command there is no alert at all.
A calendar exported as a file (iCalendar, `.ics`) from Google Calendar, Outlook or any calendar
app holds most of what a card needs, so Ominous can be useful without OmaCal, with fewer
features. OmaCal stays the full source. While this change touches the panel's texts, it also
separates the places where a decision reads text meant for the user: today the panel decides
"OmaCal not found" by comparing an error message.

## What Changes

- **A second source, the calendar file**: `~/.config/omarchy/ominous.ics`, read only while the
  `omacal` command is not found. Whenever OmaCal runs, it is the only source, exactly as today.
  No config key and no command choose the source.
- What the calendar file gives: timed meetings with start, end, title, place, join link and the
  file's calendar name; recurring meetings with their exceptions and moved occurrences, computed
  again on every poll; time zones from the file's own definitions; declined meetings, when the
  file names its owner (Google exports do); cancelled meetings. What it does not give: OmaCal's
  quiet events, the choice of calendars, and anything newer than its last export.
- The calendar file is read within a bound: at most 8 MiB, parsed only when it changes. A file
  that is too large, cannot be read or is cut short never replaces the meetings in use.
- **Meeting selection**: a new rule, `cancelled`, first in the order the journal gives. The
  `calendars` setting names OmaCal's calendars; it never hides a meeting of the calendar file.
- **Card**: a new closing note, "Cancelled in your calendar".
- **Panel**, only while the calendar file is the source: a caption under the header with the
  file's age, or its read error ("Calendar file, 3 days old"); the Calendars row keeps "All
  calendars", shows the file's calendar name read-only, and says when an OmaCal choice is kept
  in the settings. "OmaCal not found" also names the calendar file. Users of OmaCal see no change.
- **`status`** reports the source in use, each source's state and error kind, and the calendar
  file's export time. The log gets a line when the source in use changes, and the calendar
  file's read errors when they change.
- **Text apart from logic**: read errors and the source's state are kinds from closed sets; the
  panel and the log turn them into text through tables in `logic/`. The panel no longer
  compares the text of `lastError`. Three joins of text in `components/SettingsPanel.qml` move to
  `logic/panel.mjs`. A new Design rule: a decision never reads text meant for the user.
- **Structure**: one module per source in a new folder, `logic/sources/` (OmaCal's read moves
  there), with the iCalendar reader beside them; the checks that list `logic/` read the folder.
- A new panel demo scene, `file`, shows the panel in calendar-file mode with made-up data.
- Docs: the README's box, "Requirements" and a new section "Without OmaCal"; the manifest's
  description; `docs/usage.md`, `docs/panel.md`, `docs/glossary.md` ("calendar file"); the
  security map.

## Capabilities

### New Capabilities
- `calendar-file`: reading meetings from a calendar file when OmaCal is not installed: when it
  is read, its bounds, what it gives (times, recurrences, links, declined, cancelled) and what it
  does not, and what `status` says about it.

### Modified Capabilities
- `meeting-selection`: the `cancelled` rule and its place in the journal's order; the
  `calendars` setting filters OmaCal's meetings only.
- `untrusted-input`: the "Cancelled in your calendar" note and the `cancelled` closing kind; the
  calendar file's text and links follow the same rules as OmaCal's; a change of source does not
  close or change an open card.
- `bar-panel`: the header's caption, tooltip and "OmaCal not found" text; the Calendars row
  while the calendar file is the source.
- `service-log`: the change of source logged; the calendar file's read errors logged when they
  change.
- `plugin-packaging`: the README's box and "Requirements" name the calendar file as the way
  without OmaCal.
- `panel-demo`: a fifth scene, `file`, and its made-up data.

## Impact

- Code: `logic/agenda.mjs` (the source table, the choice of source, the rules' answers by source,
  `cancelled`), a new `logic/sources/` (`omacal.mjs`, `calendar-file.mjs`, `ics.mjs`),
  `logic/card.mjs` (the closing kind), `logic/panel.mjs` (caption, tooltip, Calendars row, the
  error and state tables, the three joins), `logic/log.mjs`, `logic/index.mjs`; `Service.qml`
  (the bounded poll and read of the calendar file, the source state in `status`),
  `components/SettingsPanel.qml` (the caption; the joins removed).
- `status`: new keys for the sources (additive); `lastError` keeps its texts.
- Checks: `tests/style.test.mjs` (the folder, the imports, the new Design rule where a test can
  hold it), `tools/logic.mjs`, `tools/code-metrics.mjs`, `tools/lint.sh`; new tests for the
  reader and the sources; `tests/live.sh` checks `status` with OmaCal installed.
- Docs: `README.md`, `manifest.json` (description), `docs/usage.md`, `docs/panel.md`,
  `docs/glossary.md`, `docs/contributing/development.md` ("Layout" and "Design"),
  `docs/contributing/security.md`, `CHANGELOG.md`.
- No new dependency, no network, no file written by Ominous. The calendar file is the user's own
  and is never written.
