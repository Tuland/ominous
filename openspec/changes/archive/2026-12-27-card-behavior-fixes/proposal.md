# Proposal

## Why

Three small gaps between what the card does and what the docs and specs say. `preview relaxed`
can open in tense: it overrides only `leadSeconds`, so a configured `tenseSeconds` of 600 or more
puts the synthetic meeting, ten minutes out, past the tense threshold at once. OmaCal 6.8 and later drop
declined meetings from `omacal agenda --json`, so a meeting declined while its card is open reads
as "Removed from your calendar", while the docs promise "Declined in your calendar". And Omarchy
4.6.2 added a shell command that closes every overlay and bar panel (run by Close all windows,
Ctrl+Alt+Delete): checked on 4.6.3, the card and the bar panel close and nothing reopens, but no
spec or doc says so.

## What Changes

- `preview relaxed` turns tense off for its card, so it holds relaxed whatever `tenseSeconds`
  the user set (as tense and angry already hold their phase).
- The closing rule for a meeting that left the agenda says what OmaCal 6.8 and later do: a meeting
  declined in the calendar is no longer in the agenda, so its card reads "Removed from your
  calendar". The "Declined in your calendar" note stays for an agenda that still lists a declined
  meeting (OmaCal before 6.8, or a future source).
- The service logs one line when a card starts counting down to close because its meeting
  changed in the calendar: the quoted event id and the kind (removed, declined, quiet, moved),
  never the title. The security map's journal row says so.
- The specs and `docs/usage.md` state that Omarchy's Close all windows closes the card like
  Dismiss (it does not reopen) and closes the bar panel, which ends a running demo.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `alert-phases`: a requirement that `preview` holds the phase it names, `relaxed` included.
- `untrusted-input`: the removed or declined closing rule covers a meeting OmaCal drops when
  declined, and logs the closing kind; an open card closed by the shell is not reopened.
- `panel-demo`: the bar panel closed by the shell ends the demo like any other close.

## Impact

- `Logic.js` (`previewPayload`, a new pure function for the closing log line), `Service.qml`
  (`follow` logs that line).
- `tests/payload.test.mjs` (a relaxed preview with a long `tenseSeconds` and the full tense
  intro), `tests/agenda.test.mjs` (the closing log line).
- `docs/contributing/security.md`: the journal row of the map names the closing kind.
- `docs/usage.md` (closing notes, Close all windows), `CHANGELOG.md` (Unreleased).
- No new config key, IPC command or UI string.
