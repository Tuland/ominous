# Design

## Context

See proposal.md, "Why". Measured before writing this change:

- `omacal agenda --json` at OmaCal v6.20.0 skips every event whose own response is declined
  (`rows_in_window` in its public source, with its own test). Ominous cannot tell a meeting
  declined in the calendar from one deleted: both leave the agenda.
- On Omarchy 4.6.3, `omarchy-shell shell hideAll` (what Close all windows runs) closed a
  `preview relaxed` card, and the card stayed closed for 6 s with no warning in the journal; with
  a `demo "basic 30"` panel open, the panel closed and `status` showed `demoSeconds` 0 and
  `demoPanel` null at once. The shell hides each open overlay (`close()`), and closes the bar's
  active popout, which the panel registers with its bar widget as owner, so the widget's
  `close()` runs and ends the demo. `followShown` already forgets a card the shell reports
  closed (tested in `tests/agenda.test.mjs`).

## Goals / Non-Goals

**Goals:**
- A relaxed preview that holds relaxed for any valid timing config.
- Docs and specs that say what the card shows with OmaCal 6.8 and later, and one log line per closing.

**Non-Goals:**
- Telling declined from deleted. It needs a field OmaCal does not send; asking OmaCal for one is
  outside this change.
- A new card wording (a neutral "no longer in your agenda"): it would change UI strings and the
  glossary just before the translation work, for a case the existing note already covers
  truthfully ("Removed from your calendar").
- Any code for Close all windows: the shell's own close path already does the right thing.

## Decisions

- **Relaxed preview sets `tenseSeconds` to 0.** `tenseSeconds` 0 is the documented way to turn
  tense off, and it also turns the full tense intro off (`tenseThresholdMs` returns 0). The
  alternative, moving the synthetic start further out than `TIMING_MAX_SECONDS`, would need a
  `leadSeconds` above its own range and would show a start more than an hour away. Tense keeps
  `tenseSeconds` at `TIMING_MAX_SECONDS`, angry keeps a start in the past.
- **Keep the declined branch.** `closingKind` still names "declined" when the agenda holds a
  declined meeting: it costs nothing, and it is right for an OmaCal before 6.8 or a later source
  that lists declined meetings. Only the docs and the spec text change.
- **The log line comes from a pure function in `Logic.js`; `Service.follow` only writes it.**
  `Logic.closingLogLine(eventId, payload, nowMs)` returns
  `"card for event " + (eventId ? quoted(eventId) : "none") + " closing: " + kind` when
  `closingUntil(payload, nowMs) > 0` (the same rule the service uses to start the countdown, so
  "is this a closing card" is decided once), and `""` otherwise, which covers "changed". The kind
  is `payload.notice.kind`, one of the fixed kinds `closingFollow` writes. `Service.follow` reads
  `root.shown.eventId` before it replaces `root.shown` (a closing follow's `next` is null), and
  logs the line after the summon succeeds, only when it is not empty. A unit test in
  `tests/agenda.test.mjs` covers removed, moved, changed (empty), no id (`none`), and that a
  title in the payload never reaches the line. The alternative, building the string in QML like
  `alert for event ...`, left the scenarios with no runnable check, since no test observes
  `follow()`.
- **The security map's journal row names the closing kind.** `docs/contributing/security.md`
  says the journal gets only the quoted event id and at most a fixed rule name; the closing kind
  is another fixed word, so the row adds it (`Logic.closingLogLine`). The title, place and
  calendar still never reach the journal.
- **Close all windows is documented, not coded.** One sentence in `docs/usage.md` where the card
  closing is described, and the spec scenarios in untrusted-input and panel-demo, which record
  the measured behavior so a later shell change that breaks it shows up in review.

## Risks / Trade-offs

- [A user on OmaCal 6.8 and later reads "Removed" for a meeting they declined] -> the docs say why; the
  log line gives the event id for anyone who wants to check.
- [The shell's close path changes in a later Omarchy] -> the scenarios name the behavior; the
  live checks of a release on a new Omarchy run `preview` and `demo` and can repeat the
  `hideAll` check by hand.
- [The log line adds journal noise] -> one line per closing card, at most a few a day.
