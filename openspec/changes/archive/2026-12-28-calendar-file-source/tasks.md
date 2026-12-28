# Tasks

## 1. The rules and the folder first

- [x] 1.1 Write the Design rule of decision 10 in the "Strong rules" of
  `docs/contributing/development.md`, and the rule of decision 3 (a subfolder of `logic/` only
  for an extension point with a table; it holds the table's modules and the modules only they
  import) in its "Design" section, with the `logic/sources/` row in
  "Layout". Show the user the text before writing: the "Design" section holds project rules.
  Verify: `mise exec -- tests/run.sh --unit` passes (`tests/docs.test.mjs` included).
- [x] 1.2 Make every check that assumes a flat `logic/` read `logic/sources/` (decision 3): in
  `tests/style.test.mjs` the module list, the opening comment and JSDoc checks, the APIs not
  allowed, and the import checks of `index.mjs` and between modules, with the new invariant (only
  `.mjs`, one level, every module reached from `logic/index.mjs`, relative imports that stay
  inside `logic/`); the import pattern of `tools/logic.mjs` and the module loading of
  `tests/scripts.test.mjs`; the default files of `tools/code-metrics.mjs`; the `tsc` file list of
  `tools/lint.sh`. Prove the invariant with three deliberate breaks (a module two levels deep, a
  `.js` file, a module no import reaches), each failing, each restored; and prove that a module
  in `logic/sources/` is checked (a missing opening comment and a type error there each fail the
  unit or lint run, then restored). Verify: unit and `mise exec -- tools/lint.sh` pass.
- [x] 1.3 Move `AGENDA_COMMAND`, `omacalCommand` (renamed `boundedCommand(script, args)`, used
  for OmaCal with the same argument list as today; decision 2) and `readAgenda` from
  `logic/agenda.mjs` to `logic/sources/omacal.mjs` (opening comment; re-exported from
  `logic/index.mjs`), with no change in behavior. Verify: unit and lint pass with only import lines changed in the tests;
  `node tools/code-metrics.mjs` lists the new module.

## 2. Kinds instead of text (decision 9)

- [x] 2.1 `AGENDA_ERRORS` with its literal-union type; `readAgenda` gives the kind (and
  `exitCode` for `exited`); `agendaErrorText` builds `lastError` from the kind with today's texts;
  `errorChangeLine` compares kinds and writes today's texts. Tests: each kind's text (today's
  texts unchanged), the table's keys equal the list (proven by a deliberate break), `lastError`
  for each failure of the existing agenda tests unchanged, and the log lines of
  `tests/log.test.mjs` for agenda failures unchanged. Verify: unit passes.
- [x] 2.2 `status` gets `agendaSource` and `agendaSources` (decision 9): `STATUS_KEYS`, the parts
  built by `Service.qml` and by `demoStatus`, and the status-shape invariant. `docs/usage.md`
  lists the new keys. Verify: unit passes, the status-shape test included.
- [x] 2.3 `panelHeader` decides "OmaCal not found" from the kinds; the comparison with
  `"omacal exited with 127"` goes. Tests: the header for `notFound` with and without a source in
  use, and the existing header cases unchanged. Verify: unit passes.
- [x] 2.4 The three joins of `components/SettingsPanel.qml` (lines 303, 631 and 646 today) come
  from `panelModel`. Tests: the "More settings" label for open and closed, an option label with
  its emoji. Verify: unit and lint pass; `grep -n '+ " "' components/SettingsPanel.qml` shows
  none of them; after telling the user, `tools/shoot-panel.sh basic` and `more` look as before,
  and `status` shows `holdSeconds` 0 and `demoSeconds` 0 afterwards.
- [x] 2.5 The style test of decision 10: in `logic/` and the QML, no comparison against a string
  literal that holds a space. Prove it with a
  deliberate break (a comparison with `"omacal exited with 127"` put back fails it; restored, it
  passes). Verify: unit passes.

## 3. Rules by source, `cancelled` and the calendars (decisions 5, 6 and 8)

- [x] 3.1 `readAgenda` stamps `source: "omacal"` on every event; each source's rule answers at
  the top of its module, the chain skipping a `notImplemented` rule, the lookup on an own key of an object with no prototype, and an unknown
  source not alertable. Invariant tests: every source answers exactly the rules of
  `ALERT_RULES`, and the policy rules are `applies` everywhere, each proven by a deliberate break.
  A characterization test runs today's OmaCal refusal cases and gets the same first refusal, and
  an OmaCal event read by `readAgenda` stays alertable. Verify: unit passes.
- [x] 3.2 The `cancelled` rule first in `ALERT_RULES`; the closing kind `cancelled` and its note
  "Cancelled in your calendar" in `NOTICES`, `CLOSING_KINDS` and the `NoticeKind` type;
  `closingKind` keeps `cancelled` (today it maps every other refusal to `removed`), for a moved
  meeting too; the closing log line accepts it; `tools/still-payload.mjs` gets a `cancelled`
  sample in `STILL_NOTICES` (`tests/tools.test.mjs` asks one per kind).
  `docs/glossary.md` gets the note; `docs/usage.md` gives the journal's new order. Tests: a
  cancelled event does not alert, is not counted upcoming, does not group invitations, closes
  an open card as `cancelled`, moved and cancelled closes as `cancelled`, and it wins over
  `declined`. Verify: unit passes; after telling the
  user, `tools/shoot-card.sh` with the notice `cancelled` shows the note fitting the card.
- [x] 3.3 `inChosenCalendars` applies `calendars` to OmaCal's events only. Tests: OmaCal's
  existing cases unchanged; a calendar file event passes with any list. Verify: unit passes.

## 4. The iCalendar reader, `logic/sources/ics.mjs` (decision 11)

- [x] 4.1 The scan. Tests: folded lines, CRLF and LF, a `VALARM` inside an event, a file cut
  short, a file with no `VCALENDAR`, escaped text, `DESCRIPTION` and `URL` never kept. Verify:
  unit passes.
- [x] 4.2 Times. Tests, with node's `Intl` as the oracle in the tests only: a weekly 10:00
  `Europe/Rome` meeting across the March and the October changes, a time in the skipped hour and
  one in the repeated hour, an Outlook zone name defined in the file, a zone the file does not
  define (counted, not read), a time with no zone (local), a date alone (all-day), `DURATION`
  instead of `DTEND`, neither (a date lasts one day, a time has no length). A style test forbids `Intl` in `logic/`, proven by a deliberate break.
  Verify: unit passes.
- [x] 4.3 Recurrences. Tests: `COUNT`; `UNTIL` in UTC and with a zone; `INTERVAL`; `BYDAY` with a
  place (`-1FR`); `BYMONTHDAY`; `BYMONTH`; `BYSETPOS`, one out of range included; `WKST=SU`;
  `EXDATE` with and without a zone; an override moved into and out of the window; a monthly rule
  from 2014 with `INTERVAL=2` on day 31 and a yearly one on 29 February (the jump to the window);
  an hourly rule, `RDATE` and `RANGE=THISANDFUTURE` not read and counted; `ICS_MAX_STEPS` reached
  by one series and `ICS_MAX_TOTAL_STEPS` by a read and by a poll (those series counted, the
  others read).
  Verify: unit passes.
- [x] 4.4 Event fields. Tests: `LINK_PROPERTIES` order, a link refused by `safeUrl`, and no
  fallback (an `http://` first property and an `https://` second give no Join); the
  owner from `X-WR-CALNAME` and `PARTSTAT` (accepted, declined, tentative, none), `ORGANIZER` as
  the owner, no owner, an attendee with `CN` and `PARTSTAT` parameters and another case; `STATUS:CANCELLED`; the calendar name; the id `file:` + `UID` + `/` +
  original start, the same for a moved occurrence. Verify: unit passes.
- [x] 4.5 The bound on events: `ICS_MAX_EVENTS` refuses a larger file. Measure in the shell's
  QML engine (a scratch folder, offscreen, nothing of the running shell touched) the scan of
  20,000 small events, of an 8 MiB file, and of a file whose series use the steps bounds, at
  read and at a poll, and
  write the numbers in `design.md`, decision 11; if one takes over one second, lower the bound to
  what fits and say so to the user. Verify:
  unit passes; the numbers are in the design.

## 5. The calendar file as a source (decisions 1, 2, 4 and 12)

- [x] 5.1 `logic/sources/calendar-file.mjs`: the fixed path, the cap, the command of decision 2
  (fixed script; `$0` a fixed name, the path `$1`, the last stamp `$2`; the whole argument list
  pinned by a test, as `AGENDA_COMMAND` is), and the read of its output (the stamp line, then the
  text when the stamp changed). Tests run the command on files in the test's temporary folder, as the agenda command's
  tests do: exactly 8388608 bytes of the file after the stamp line read, 8388609 refused as too
  large, text outside ASCII counted
  in bytes, a missing file, an unchanged stamp that reads nothing, a new file with the same size
  in the same second (another inode) read again, a named pipe stopped by the timeout (with the
  timeout shortened in the test, as the agenda's tests do), the path never in the script's text.
  Verify: unit passes.
- [x] 5.2 `AGENDA_SOURCES` and `chooseSource`. Tests: exit code 127 with a calendar file gives
  the file; 127 without one gives no source and OmaCal's meetings read before; a timeout keeps
  the meetings read before and does not read the file; OmaCal back gives OmaCal. Verify: unit
  passes.
- [x] 5.3 `Service.qml`: run the calendar file's command on the polls while OmaCal is not found,
  read the text only when it changed, keep the previous items on a refused read, compute the
  window on every poll, keep the card's source in `Shown` and forget the card when the agenda's
  source differs (decision 4; unit tests: a source change, and one during a hold), skip the
  follow on a window the steps bounds cut (decision 11; unit test), fill
  `agendaSources`, set `calendarList` to the source in use's calendars and run `omacal
  calendars` when OmaCal comes back (decision 9; unit tests on the status parts), and log the
  change of source with a builder of `logic/log.mjs` (with its unit
  test, no outside text in the line). Verify: unit and lint pass; after telling the user,
  `mise exec -- tests/live.sh --only status` passes with OmaCal installed and `status` shows the
  calendar file as not in use.

## 6. The panel in calendar-file mode (decision 13)

- [x] 6.1 The caption (age or error) and the line's tooltip, built in `logic/panel.mjs` with
  their words in `PANEL_TEXT`, placed by `components/SettingsPanel.qml`. Tests: from today, 1 day,
  3 days (calendar days, local time), each error, and nothing while OmaCal is the source.
  `docs/panel.md` and `docs/glossary.md` get the texts. Verify: unit and lint pass.
- [x] 6.2 The Calendars row in calendar-file mode: "All calendars", no menu and no Reset, the
  calendar name as plain text, the note "Your OmaCal calendar choice is kept" when `calendars` is
  not empty, and no write of `calendars` from the row. Tests for each case, and OmaCal's row
  unchanged. `docs/panel.md` says it. Verify: unit passes.
- [x] 6.3 The "OmaCal not found" tooltip names omacal.app and `~/.config/omarchy/ominous.ics` as
  plain text. Tests: the tooltip, and no link or command in it. Verify: unit passes.

## 7. The demo scene `file` (decision 14)

- [x] 7.1 The scene and its made-up data (`work@example.com`, changed three days before the
  demo), the demo's list of scenes in `docs/usage.md`, and `file` in the usage and checks of
  `tools/shoot-panel.sh`. Tests: the scene's status holds no
  value of the user's. Verify: unit passes; after telling the user, `tools/shoot-panel.sh file`
  shows the caption and the Calendars row fitting the panel, and `status` shows `holdSeconds` 0
  and `demoSeconds` 0 afterwards.

## 8. Public docs

- [x] 8.1 `README.md`: the box at the top (the calendar file as the way without OmaCal, "Ominous
  does not install OmaCal.", the link to "Without OmaCal"), "Requirements", and the new section
  "Without OmaCal" (the path, exporting from Google Calendar and Outlook, what the file gives and
  what it does not, its age, that OmaCal wins when installed, no network). `manifest.json`: both
  descriptions "Meeting alerts from OmaCal (or an exported calendar file): a big card in the
  middle of the screen before each meeting, professional or with angry pixel-art faces."
  `tests/packaging.test.mjs` checks the box's new text. Verify: unit passes.
- [x] 8.2 `docs/usage.md` (the calendar file, `LINK_PROPERTIES`, the `status` keys),
  `docs/glossary.md` ("calendar file"), `docs/contributing/security.md` (a row for the calendar
  file: the fixed path under the home folder, passed as an argument and never in the script's
  text; the read's time, memory and byte bounds; the events and steps bounds of a read on the
  shell's thread; its text and links through the same checks as OmaCal's; its time zones; the
  shipped paths table names `logic/sources/`; `Logic.omacalCommand` becomes
  `Logic.boundedCommand` where the map names it), and `CHANGELOG.md` under Unreleased.
  Tell the user before writing `docs/contributing/security.md`: it holds project rules. Verify:
  unit passes (`tests/docs.test.mjs` included).

## 9. Checks

- [x] 9.1 `mise exec -- tests/run.sh --unit`, the art check and `mise exec -- tools/lint.sh`
  pass; `node tools/code-metrics.mjs` lists no new function over a threshold that answers more
  than one question, or `design.md` gives its reason. Verify: the outputs.
- [x] 9.2 After telling the user, the live blocks this change touches (`status`, `demo`) pass;
  `status` shows `holdSeconds` 0 and `demoSeconds` 0 afterwards. Verify: the output.

## 10. Review

- [x] 10.1 Review of the change's own diff, read against its proposal, specs and design, against
  `docs/contributing/security.md`, and against the "Design" section of
  `docs/contributing/development.md`, graded as that section says ("Grading a copy",
  "Complexity"). How it runs:
  - Two reviewers in separate contexts start together, one for code and one for security, with
    their re-check rounds. A blocker, or a fix that rewrites a large part, gets a fresh full
    round. No other code review of the same diff.
  - Fix what holds, and take decisions to the user.
  - Note here the outcome of every Design finding: fixed, closed by an argued exception, or
    decided by the user.

  Verify: neither verdict leaves a should-fix or a blocker; `mise exec -- tests/run.sh --unit`
  passes after the fixes.

  Outcome: no should-fix or blocker left; unit 1382/1382. Fixed: a cancelled series now takes its
  moved occurrence; bounds on excluded dates (EXDATE; a RECURRENCE-ID is one date), on a huge
  duration and on a change time no Date holds; documentation and one weak panel test.
  Design findings:
  - `Service.qml` named the source without `chooseSource`: fixed.
  - Complexity of `icsScan` and of the per-event callback of `readIcs` (nit): closed, each answers
    one question ("Complexity").

## Workflow follow-up

- Archive the change after the Review group is ticked, on the user's explicit request.
- After archiving, read "When a release is worth it" in `.claude/skills/ominous-release/SKILL.md`.
