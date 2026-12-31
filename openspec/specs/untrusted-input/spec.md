# untrusted-input Specification

## Purpose
Defines how Ominous treats data it does not control (calendar fields, payloads, theme files)
when it shows or uses it, so that a calendar's owner cannot make the card load anything, open
anything or run anything on the user's behalf.

## Requirements

### Requirement: Card text is plain text
Every text the card shows SHALL be rendered as plain text, never interpreted as rich text or
markup, whatever it contains. This covers the calendar name, the meeting title and location,
the theme captions, the tooltip, and the plugin's own labels, whatever element shows them.

#### Scenario: Markup in a calendar name
- **WHEN** an alert opens for a meeting whose calendar name is `<img src="https://example.com/x.png">Team`
- **THEN** the card shows those characters literally and makes no network request for the image

#### Scenario: A new text on the card
- **WHEN** a `Text`, `Label`, `TextEdit` or `TextArea` element without `textFormat: Text.PlainText` is added to the plugin's QML
- **THEN** the unit tests fail and name the file and line

#### Scenario: A tooltip that would read markup
- **WHEN** a Qt Quick Controls `ToolTip` element is added to the plugin's QML
- **THEN** the unit tests fail and point to the shell's plain-text tooltip instead

### Requirement: Recognized join hosts
`ominous.json` SHALL accept `joinHosts`, a list of host names. When the key is missing or is not
a list, the default list SHALL apply: `meet.google.com`, `zoom.us`, `zoom.com`, `zoomgov.com`,
`teams.microsoft.com`, `teams.live.com`, `teams.microsoft.us`, `teams.cloud.microsoft`,
`webex.com`, `meet.jit.si`, `whereby.com`, `gotomeeting.com`, `meet.goto.com`,
`v.ringcentral.com`, `8x8.vc`, `meet.proton.me`, `facetime.apple.com`. When it is a list, that
list SHALL be the whole set of recognized hosts, an empty list included; entries that are not
plain host names SHALL be dropped and reported as ignored values. A link SHALL be recognized
when its host equals a listed host or ends with a dot followed by a listed host, ignoring case.
Recognition SHALL mean only that the link goes to that meeting service; the documentation SHALL
say that it does not vouch for the meeting or its sender.

#### Scenario: A subdomain of a listed host
- **WHEN** a meeting link is `https://us02web.zoom.us/j/123` and `joinHosts` is not set
- **THEN** the link is recognized

#### Scenario: A look-alike host
- **WHEN** a meeting link is `https://zoom.us.evil.example/j/1` or `https://evilzoom.us/j/1`
- **THEN** the link is not recognized

#### Scenario: The user's list replaces the default
- **WHEN** `joinHosts` is `["meet.acme.example"]`
- **THEN** `https://meet.acme.example/x` is recognized and `https://meet.google.com/abc` is not

#### Scenario: An empty list
- **WHEN** `joinHosts` is `[]`
- **THEN** no link is recognized

#### Scenario: Invalid entries
- **WHEN** `joinHosts` is `["https://zoom.us/", "Zoom.US", "not a host"]`
- **THEN** only `zoom.us` is recognized, and `status` lists the other two entries as ignored values

#### Scenario: RingCentral
- **WHEN** `joinHosts` is not set and meeting links are `https://v.ringcentral.com/join/123` and `https://community.ringcentral.com/x`
- **THEN** the first is recognized and the second is not

#### Scenario: A host with characters a host name cannot have
- **WHEN** a meeting link is `https://evil.com:80.meet.google.com/` or its host holds a `%` escape or an invisible character before a listed host
- **THEN** the link is not recognized, however its host ends

### Requirement: The host shown is the host opened
The host Ominous checks and shows SHALL be the one the browser connects to: the part of the
link after `https://` and before the first `/`, `?` or `#`, without any user information up to
the last `@`, without a port, in lower case. Wherever the host is shown, each character outside
printable ASCII SHALL appear as its `\uXXXX` escape, so that no character can hide, reorder or
imitate the others.

#### Scenario: User information in front of a trusted name
- **WHEN** a meeting link is `https://meet.google.com@evil.example/abc`
- **THEN** the host is `evil.example`, the link is not recognized, and the button reads "Join on evil.example"

#### Scenario: A right-to-left override in the host
- **WHEN** a meeting link's host starts with U+202E followed by `elpmaxe.live`
- **THEN** the button reads "Join on \u202eelpmaxe.live" (the escape written out, six ASCII characters), and the text is not shown reversed

#### Scenario: A look-alike letter
- **WHEN** a meeting link's host is `meet.google.com` with its first `e` written as the Cyrillic U+0435
- **THEN** the link is not recognized and the host is shown as `m\u0435et.google.com`

### Requirement: Only a recognized link is the default action
When a meeting has a recognized link, the card SHALL open with Join selected and the button
SHALL read "Join on <service>", as before. When the link is not recognized, the card SHALL open
with Dismiss selected, the button SHALL read "Join on <host>", and a warning SHALL show over the
buttons; Join stays one arrow key or one click away. A host longer than fits SHALL be shortened from
its start with "…", keeping its end. Cards with a recognized link or no link SHALL show nothing
new.

#### Scenario: Unknown link and Enter
- **WHEN** an alert opens for a meeting whose link is `https://evil.example/x` and the user presses Enter after the input guard
- **THEN** the card is dismissed and nothing is opened

#### Scenario: Unknown link chosen on purpose
- **WHEN** the user moves the selection to "Join on evil.example" and presses Enter
- **THEN** the link opens in the browser

#### Scenario: Recognized link
- **WHEN** an alert opens for a meeting whose link is `https://meet.google.com/abc-defg-hij`
- **THEN** Join is selected, the button reads "Join on Meet", and no warning is shown

### Requirement: A link has a host
A meeting link SHALL be used only when it is an `https://` link of at most 2048 characters,
without white space, backslashes, control characters, `$` or `--private`, and with a host, free
of `%` escapes, after the user information, the port and the dots are removed. Any other link
SHALL be treated as no link at all: no Join button, no default action. The `$` is refused
because the browser is started through systemd, which expands `${VAR}` in its arguments;
`--private` because Omarchy browser launchers before 4.6 replace it, inside any argument, with
the browser's private-window flag (from 4.6 the launcher replaces only an argument that is
exactly `--private`, and the refusal stays for the older ones).

#### Scenario: An empty authority
- **WHEN** a meeting link is `https:///evil.com/x`
- **THEN** the card shows no Join button, because a browser could open `evil.com` while the card has no host to show

#### Scenario: A variable before a known host
- **WHEN** a meeting link is `https://evil.example${HOME}@meet.google.com/abc`
- **THEN** the card shows no Join button, since systemd would turn the link into one whose host is `evil.example`

#### Scenario: An escaped host
- **WHEN** a meeting link is `https://evil%2Eexample/`
- **THEN** the card shows no Join button, since the browser would open `evil.example`

#### Scenario: A host the launcher rewrites
- **WHEN** a meeting link is `https://meet--private.example.com/x`
- **THEN** the card shows no Join button, since a launcher older than Omarchy 4.6 would open `meet--incognito.example.com`

### Requirement: Calendar text is one bounded line
The meeting title, place and calendar name SHALL reach the card as single lines of limited
length: line breaks, other control characters, text-direction marks and overrides and zero-width
spaces SHALL become spaces (zero-width joiners stay, since emoji sequences need them),
runs of white space SHALL collapse, and the title and place SHALL be cut at 200 characters and
the calendar name at 80. A title that is empty after that SHALL read "Meeting". Each of the
card's lines of calendar text SHALL show at most the lines the layout allows for it, and SHALL
be drawn within them.

#### Scenario: Hundreds of line breaks in a place
- **WHEN** a meeting's place is 300 lines of text
- **THEN** the card keeps its size and the Join and Dismiss buttons stay on screen

#### Scenario: Stacked combining marks
- **WHEN** a meeting's title is made of letters each carrying dozens of combining marks
- **THEN** the marks are drawn only within the title's lines and do not cover the buttons

#### Scenario: A direction override in a title
- **WHEN** a meeting's title contains U+202E
- **THEN** the title is shown in reading order, with a space where the override was

### Requirement: The input guard waits for a pause
Keys and clicks SHALL be ignored for the first second after the card opens. A key pressed while
input is ignored SHALL start that second again, so the card SHALL take input only after a pause
of one second without keys. A key that ends a pause SHALL act as usual. Whether input is
ignored SHALL be decided at the moment of the key or click, not from an earlier clock tick.

#### Scenario: Typing when the card appears
- **WHEN** an alert with Dismiss selected opens while the user presses Space every 300 ms for two seconds
- **THEN** the card stays open

#### Scenario: A key after a pause
- **WHEN** the user stops typing for a second and then presses Space
- **THEN** the selected button is activated

### Requirement: A malformed agenda entry is skipped
An entry of OmaCal's agenda that is not an object SHALL be skipped when choosing the next
alert; the other entries SHALL still alert as usual.

#### Scenario: A null entry in the agenda
- **WHEN** the agenda holds `null` and a meeting due now
- **THEN** the card opens for the meeting, once

### Requirement: A bounded agenda read
Each agenda refresh SHALL accept at most 1 MiB (1048576 bytes) of OmaCal's output and SHALL stop
reading after one more byte, so the shell never holds more than 1048577 bytes of it. A larger
output SHALL be refused as an error, named in the log and in `status` (`lastError`), and the
events read before SHALL stay in use until a refresh succeeds.

#### Scenario: An output over the limit
- **WHEN** OmaCal prints more than 1 MiB
- **THEN** `status` shows `lastError` "agenda too large", and a meeting from the previous refresh still alerts when it is due while the error lasts

#### Scenario: Back under the limit
- **WHEN** a refresh after an oversize one reads a valid agenda
- **THEN** `lastError` is empty again and the new agenda is used

#### Scenario: An output at the limit
- **WHEN** OmaCal prints exactly 1048576 bytes of valid agenda JSON
- **THEN** the agenda is read and used as usual

#### Scenario: Text outside ASCII near the limit
- **WHEN** OmaCal prints more than 1048576 bytes whose text, counted in characters, is under 1048576
- **THEN** the output is refused as too large, not read as a broken agenda

### Requirement: OmaCal runs within a time and memory bound
Each agenda refresh SHALL run OmaCal with at most 512 MiB of private writable memory and SHALL
stop it after 30 seconds, killing it 5 seconds later if it is still running, so no refresh lasts
past the next 60-second poll when those signals can take effect. When the memory limit cannot be set, OmaCal SHALL NOT run. Every
read stopped this way SHALL be an error in the log and in `status` (`lastError`), and the events
read before SHALL stay in use until a refresh succeeds.

#### Scenario: OmaCal hangs
- **WHEN** OmaCal does not finish within 30 seconds and ends on the stop signal
- **THEN** `status` shows `lastError` "omacal timed out", a meeting from the previous refresh still alerts when it is due, and the next poll starts a new read

#### Scenario: OmaCal ignores the stop signal
- **WHEN** OmaCal is still running 5 seconds after the stop signal, and its output is within 1 MiB
- **THEN** it is killed, `status` shows `lastError` "omacal exited with 9", the events read before stay in use, and the next poll starts a new read

#### Scenario: The memory limit cannot be set
- **WHEN** the agenda read starts with a hard memory limit already below 512 MiB, so the limit cannot be set
- **THEN** OmaCal does not run, the read fails with an error in `lastError`, and the events read before stay in use

#### Scenario: OmaCal needs more memory than the limit
- **WHEN** building the agenda needs more than 512 MiB of private writable memory
- **THEN** OmaCal fails instead of growing further, `status` shows `lastError` "omacal exited with" its exit code, and the events read before stay in use

#### Scenario: A normal agenda
- **WHEN** OmaCal prints a valid agenda well within the time and memory bound
- **THEN** the agenda is read and used as usual, and `lastError` is empty

#### Scenario: An output over the limit and a stopped run
- **WHEN** OmaCal prints more than 1 MiB, whatever its exit code
- **THEN** `status` shows `lastError` "agenda too large", as before this bound

### Requirement: An open card follows the calendar
While a card opened by an agenda alert is on screen, each refresh from the card's own source
SHALL compare its meeting with the agenda and, when the meeting changed, update the card as the
following requirements say. A card closed by the user or by the shell SHALL NOT reopen, a card
opened by `test` or `preview` SHALL NOT be changed or closed by a refresh, and a card counting
down to close SHALL NOT be followed any more. A change of the user's own config SHALL NOT count
as a calendar change.

#### Scenario: Nothing changes
- **WHEN** a card is open and a refresh brings its meeting unchanged, including right after the card was updated
- **THEN** the card stays as it is: the selection and the input guard are not reset

#### Scenario: The user dismissed the card
- **WHEN** the user dismisses a card and a refresh then brings its meeting with a changed link
- **THEN** no card opens until another alert is due

#### Scenario: The shell closed the card
- **WHEN** a card is open and the user runs Omarchy's Close all windows (Ctrl+Alt+Delete, Omarchy 4.6.2 or later)
- **THEN** the card closes and stays closed, and no card opens until another alert is due

#### Scenario: The config changes while a card is open
- **WHEN** a card is open and the user removes its calendar from `calendars` before the next refresh
- **THEN** the card stays as it is

#### Scenario: A test or preview card
- **WHEN** the card on screen was opened by `test` or `preview` and a refresh brings changes to the meeting of an earlier agenda card
- **THEN** the refresh does not change or close the test or preview card on that account; an alert that falls due replaces it, as before

### Requirement: A changed meeting updates the card with a note
When the title, end, place, calendar or link the card would show changed and the meeting still
alerts, the card SHALL show the
new values and the line "Changed in your calendar: " followed by the names of the changed fields
(`title`, `end`, `place`, `calendar`, `link`). The selection SHALL follow the usual rule for the
new link, and the input guard SHALL restart. The note SHALL hold no text from the calendar.

#### Scenario: The link changes
- **WHEN** a card is open for a meeting and a refresh brings it with its link changed from `https://meet.google.com/abc` to `https://evil.example/x`
- **THEN** the card shows "Changed in your calendar: link" and "Join on evil.example" with Dismiss selected, and Join opens the new link, never the old one

#### Scenario: The link changes to another recognized link
- **WHEN** the link changes from `https://meet.google.com/abc` to `https://meet.google.com/xyz`
- **THEN** the card shows "Changed in your calendar: link", Join is selected, and Join opens the new link

#### Scenario: Two fields change
- **WHEN** a refresh brings the meeting with another title and another place
- **THEN** the card shows them and "Changed in your calendar: title, place"

### Requirement: A removed or declined meeting counts down and closes
When the card's meeting is gone from the agenda or no longer alerts, and has not moved, the
card SHALL keep its last values, hide Join, select Dismiss, and show the first that holds:
"Cancelled in your calendar", "Declined in your calendar", "Quiet in OmaCal" (`quiet` exactly
`true`) and "Removed from your calendar", then " - closing in N s", from 15 down. At zero, or at
the meeting's end if sooner, the card SHALL close; Esc (while the card has the keyboard) and
Dismiss SHALL close it at once.

#### Scenario: Cancelled
- **WHEN** a card is open and a refresh no longer holds its meeting
- **THEN** the card shows "Removed from your calendar - closing in 15 s", counts down, and closes 15 seconds later

#### Scenario: Marked cancelled
- **WHEN** a card from the calendar file is open and a new export marks its meeting cancelled
- **THEN** the card shows "Cancelled in your calendar - closing in 15 s" without a Join button

#### Scenario: Declined
- **WHEN** a card is open and a refresh holds its meeting declined
- **THEN** the card shows "Declined in your calendar - closing in 15 s" without a Join button

#### Scenario: Declined and left out of the agenda
- **WHEN** a card is open, the user declines its meeting, and OmaCal leaves the meeting out of the next agenda
- **THEN** the card shows "Removed from your calendar - closing in 15 s" without a Join button

#### Scenario: Made quiet
- **WHEN** a card is open and a refresh holds its meeting with `"quiet": true`, because the user listed its title in OmaCal's Quiet events
- **THEN** the card shows "Quiet in OmaCal - closing in 15 s" without a Join button

#### Scenario: Declined and quiet
- **WHEN** a refresh holds the card's meeting declined and with `"quiet": true`
- **THEN** the card shows "Declined in your calendar - closing in 15 s"

#### Scenario: Closed early
- **WHEN** the countdown shows and the user presses Esc after the input guard
- **THEN** the card closes at once

#### Scenario: Countdown on a card set aside
- **WHEN** the countdown shows on a card set aside and the user presses Esc
- **THEN** the key goes to the focused window, and the card closes at a click on Dismiss or at zero

### Requirement: A moved meeting counts down and closes
When the card's meeting moved to another start (the same meeting, not of a recurring series)
and still alerts, the card SHALL keep its last values, hide Join, select Dismiss, and show
"Moved to HH:MM" (with the weekday when not today), then " - closing in N s", counting down from
15; at zero, or at the meeting's end if sooner, it SHALL close. The meeting SHALL alert again for
its new start, if that start is still ahead. Moved but no longer alerting, it closes as
cancelled, declined, quiet or removed, in that order.

#### Scenario: Moved later
- **WHEN** a card is open at 9:59:30 for a 10:00 meeting with `leadSeconds` 60 and a refresh moves it to 15:00
- **THEN** the card shows "Moved to 15:00 - closing in 15 s" with the old title and time and no Join button, closes 15 seconds later, and a new card opens at 14:59

#### Scenario: Moved by one minute
- **WHEN** a card is open at 9:59:30 for a 10:00 meeting with `leadSeconds` 60 and a refresh moves it to 10:01
- **THEN** the card shows "Moved to 10:01 - closing in 15 s", and a card for 10:01 opens at 10:00

#### Scenario: Moved to another day
- **WHEN** a refresh moves the meeting to tomorrow at 9:00
- **THEN** the note reads "Moved to <weekday> 09:00 - closing in 15 s"

#### Scenario: Moved and declined
- **WHEN** a refresh moves the meeting and it is declined
- **THEN** the card shows "Declined in your calendar - closing in 15 s"

#### Scenario: Moved and quiet
- **WHEN** a refresh moves the meeting and it now has `"quiet": true`
- **THEN** the card shows "Quiet in OmaCal - closing in 15 s"

#### Scenario: Moved, declined and quiet
- **WHEN** a refresh moves the meeting, declined and with `"quiet": true`
- **THEN** the card shows "Declined in your calendar - closing in 15 s"

#### Scenario: Moved and cancelled
- **WHEN** a new export of the calendar file moves the card's meeting and marks it cancelled
- **THEN** the card shows "Cancelled in your calendar - closing in 15 s"

#### Scenario: A recurring meeting
- **WHEN** a card is open for a meeting of a recurring series and a refresh no longer holds that occurrence at its start
- **THEN** the card shows "Removed from your calendar - closing in 15 s", never "Moved"

### Requirement: New alerts wait for a closing card
While a card counts down to close, a new alert SHALL wait until the countdown ends or the card
closes, so the note can be read; nothing SHALL be marked as alerted while it waits.

#### Scenario: Moved into the alert window
- **WHEN** a card is open for a 10:00 meeting with `leadSeconds` 900 and at 9:50 a refresh moves it to 10:05
- **THEN** the card shows "Moved to 10:05 - closing in 15 s" for its whole countdown, and the card for 10:05 opens within 5 seconds of the countdown ending, or of the user closing the note

#### Scenario: Another meeting falls due during the countdown
- **WHEN** a card counts down to close and another meeting falls due
- **THEN** the countdown runs to its end (or until the user closes the card), then the other meeting's card opens within 5 seconds

### Requirement: A card that cannot follow closes
When an open card cannot be updated (the overlay refuses the update), or the shell cannot tell
whether the card is still open, a change to its meeting SHALL close the card rather than leave the
old meeting on screen.

#### Scenario: The update is refused
- **WHEN** a refresh changes the meeting of an open card and the overlay refuses the update
- **THEN** the card closes

#### Scenario: No way to know if the card is open
- **WHEN** the shell offers no way to ask whether the card is open and a refresh changes the meeting of the card it opened
- **THEN** the card is hidden, and no card is opened for the change

### Requirement: The input guard restarts when the keyboard comes back
When an open card gets the keyboard back from something that took it, such as the lock screen at
an unlock, keys and clicks SHALL be ignored for one second again, with the same rules as when
the card opens.

#### Scenario: Enter right after an unlock
- **WHEN** a card opens while the screen is locked, and the user unlocks and presses Enter within a second
- **THEN** the card stays open and no meeting is joined

#### Scenario: A key after the pause
- **WHEN** the user unlocks, waits a second without keys, and then presses Enter on a card with Join selected
- **THEN** the meeting is joined

### Requirement: Panel text is plain text
Every text the bar panel and its tooltip show from a file SHALL be shown as plain text, never as
markup. This covers theme names, emoji, calendar names, join hosts and setting values. Each SHALL
stay on one line, cut to fit its row. Calendar names SHALL be cleaned as on the card: control
and direction-override characters SHALL NOT break or reorder the row. The panel SHALL never show a meeting's title, place,
calendar or link.

#### Scenario: Markup in a calendar name
- **WHEN** `ominous.json` lists the calendar `<img src="https://example.invalid/x">`
- **THEN** the panel shows those characters as they are, loads nothing, and keeps the row on one line

#### Scenario: A direction override in a calendar name
- **WHEN** `ominous.json` lists a calendar whose name holds U+202E or a line break
- **THEN** the panel shows the name on one line, in the order its characters were written

#### Scenario: Meeting text stays out
- **WHEN** a meeting titled "Salary review" is the next one that alerts
- **THEN** neither the panel nor the tooltip shows its title

### Requirement: The panel starts programs without a shell
Every program the panel starts SHALL get its arguments as a list that no shell reads: the
editor launcher for "Open config", with the path of `ominous.json` as its one argument; the
floating-terminal launcher for "Terminal commands", with the fixed words `omarchy-shell`,
`ominous`, `help;`, `exec` and `bash` as its only arguments; and on the fallback path `omarchy-shell` with the `ominous` command and
its argument.

#### Scenario: Launching the editor
- **WHEN** the user presses "Open config"
- **THEN** the launcher starts with the config path as its only argument, through no shell

#### Scenario: Launching the terminal
- **WHEN** the user presses "Terminal commands"
- **THEN** the floating-terminal launcher starts with the arguments `omarchy-shell`, `ominous`, `help;`, `exec` and `bash`, and no other text

#### Scenario: A command on the fallback path
- **WHEN** the panel has no service object and the user pins the character `boss`
- **THEN** `omarchy-shell` starts with the arguments `ominous`, `pin` and `boss`, through no shell

### Requirement: Calendar names from OmaCal
The calendar list the panel offers SHALL come from `omacal calendars --json`, read by the service
with a time limit, the agenda's memory limit and a size cap, never by the widget. The read SHALL
be stopped after 10 seconds and OmaCal killed 5 seconds later if it is still running, also when
it ignores the stop signal; a read that fails this way SHALL leave the list the panel had. Each
name SHALL be cleaned to one line (`Logic.cleanText`) and the list capped; a host typed in the
panel SHALL pass the same check as `joinHosts`.

#### Scenario: A name with a direction override
- **WHEN** OmaCal reports a calendar named with U+202E and a line break
- **THEN** the panel shows it as one line, without the override, and no control receives the raw name

#### Scenario: OmaCal ignores the stop signal while listing calendars
- **WHEN** `omacal calendars` is still running 10 seconds after it started and ignores the stop signal
- **THEN** it is killed 5 seconds later, the failure is logged, and the panel keeps the calendar list it had

### Requirement: Files read within a size cap
Every file the service reads, except the plugin's own translations, SHALL have a size cap, checked
before its text is parsed: 1 MiB (1048576 characters) for `ominous.json` and for a theme file, 64
KiB (65536 characters) for `state.json`, `themes.json`, `overrides.json` and `service.json`. A
file over its cap SHALL be read as a file that cannot be read: its text SHALL NOT be parsed, and
the service SHALL go on with what an unreadable file gives.

#### Scenario: A config file over the cap
- **WHEN** `ominous.json` holds more than 1048576 characters
- **THEN** every key has its default, `status` reports why in `configError`, and alerts go on

#### Scenario: A state file over the cap
- **WHEN** `state.json` holds more than 65536 characters
- **THEN** no saved mode applies: the mode of `ominous.json`, or the default, is used

#### Scenario: A theme choice over the cap
- **WHEN** `themes.json` holds more than 65536 characters
- **THEN** no saved theme applies: the themes of `ominous.json`, or the defaults, are used

#### Scenario: A config file within the cap
- **WHEN** `ominous.json` is the file `config` prints, with every key and its comment
- **THEN** it is read as before, far below the cap

#### Scenario: Saving a config over the cap
- **WHEN** `ominous.json` holds more than 1048576 characters and the user runs `save`
- **THEN** nothing is written, and the reply says the file is over 1 MiB

#### Scenario: An overrides file over the cap
- **WHEN** `overrides.json` holds more than 65536 characters
- **THEN** no panel value applies, and `ignoredOverrides` in `status` says the file is over the cap

#### Scenario: A service file over the cap
- **WHEN** `service.json` holds more than 65536 characters
- **THEN** it is read as a broken file: no pin and no exclusions apply, and alerts go on

### Requirement: The calendar list's cap counts bytes
The size cap on the output of `omacal calendars --json` SHALL be 64 KiB counted in UTF-8 bytes,
as the agenda's cap is counted. No calendar from an output over it SHALL reach the panel; the
list the panel had SHALL stay when the read also ends in an error.

#### Scenario: A calendar list over the cap in bytes
- **WHEN** OmaCal prints a valid calendar list of 65537 UTF-8 bytes whose names are mostly multibyte, so it holds fewer than 65536 characters
- **THEN** the output is refused as too large, and the panel never shows a calendar from it (it keeps the list it had when the read also ends in an error)

#### Scenario: A calendar list within the cap
- **WHEN** OmaCal prints a valid calendar list of multibyte names under 65536 UTF-8 bytes
- **THEN** the panel offers every calendar in it, up to the list's cap

### Requirement: A closing card is logged
When a card starts counting down to close because its meeting was removed, cancelled, declined,
made quiet or moved, the service SHALL log one line with the meeting's event id, quoted (`none`
without a valid id), and the note's kind (removed, cancelled, declined, quiet or moved), and
never the meeting's title or other calendar text.

#### Scenario: The closing is logged
- **WHEN** a refresh no longer holds the meeting of an open card titled "Budget review"
- **THEN** the log gets one line with the meeting's event id and "removed", and no line holds "Budget review"

#### Scenario: A moved meeting is logged
- **WHEN** a refresh moves the meeting of an open card to another start
- **THEN** the log gets one line with the meeting's event id and "moved"

#### Scenario: A cancelled meeting is logged
- **WHEN** a new export of the calendar file marks the meeting of an open card cancelled
- **THEN** the log gets one line with the meeting's event id and "cancelled"

#### Scenario: A changed meeting is not a closing
- **WHEN** a refresh brings the card's meeting with another title
- **THEN** no closing line is logged

### Requirement: The calendar file is calendar data
The title, place, calendar name and links read from the calendar file SHALL follow every rule of
this capability that holds for OmaCal's agenda: plain text, one bounded line, `https://` links
only, the recognized join hosts, no title, place or link in the log or `status`, and the
calendar's name in `status` only as OmaCal's calendar names are.

#### Scenario: Markup in a title
- **WHEN** an event of the calendar file is titled `<b>Budget</b>`
- **THEN** the card shows those characters literally

#### Scenario: A link that is not https
- **WHEN** an event's `X-GOOGLE-CONFERENCE` holds `http://example.com/call`
- **THEN** its card has no Join button

### Requirement: A change of source leaves the open card alone
When the source in use changes (OmaCal found or lost) while an agenda card is open, the card
SHALL stay as it is and SHALL NOT be followed any more: no other source's agenda SHALL update it,
close it or count it down, also when a hold that kept the card ends after the change.

#### Scenario: OmaCal installed while a card is open
- **WHEN** a card from the calendar file is open and the next agenda read comes from OmaCal
- **THEN** the card stays as it is, with no closing note

#### Scenario: The source changes during a hold
- **WHEN** a hold runs while a card from the calendar file is open, OmaCal gets installed, and the hold ends
- **THEN** the card stays as it is, with no closing note

### Requirement: Warning about an unrecognized link
For an unrecognized link, the card SHALL show a warning right over the buttons from the moment it
opens: that the site is not recognized and its URL is to be checked or, when the host contains
characters outside ASCII, that the URL may be fake, first, and then that its letters are unusual.
The warning SHALL be plain text from a fixed vocabulary, never the host, which is on the Join
button. It SHALL be whole and cover nothing. It SHALL NOT invite the user to add the host to the recognized ones.

#### Scenario: From the start
- **WHEN** the card opens for a link whose host is `evil.example`
- **THEN** the warning over the buttons says that the site is not recognized and to check the URL below, and stays the same when the selection moves

#### Scenario: A host that imitates another
- **WHEN** the host of the link is `m\u0435et.google.com`, with a Cyrillic letter
- **THEN** in English the warning says "Possible fake URL: unusual letters."

#### Scenario: A very long host
- **WHEN** a meeting link's host is 2000 characters long
- **THEN** the warning is the same as for a short host, and the countdown and the caption stay in view

### Requirement: Translations are shipped files of a bounded size
The plugin SHALL read translations only from its own folder. Each shipped translation file SHALL be
at most 64 KiB. A translation SHALL reach the user only as plain text, and nothing SHALL be decided
by reading one.

#### Scenario: A translation file too large
- **WHEN** a shipped translation file is larger than 65536 bytes
- **THEN** the unit tests fail and name it

#### Scenario: Markup in a translation
- **WHEN** a translation holds `<b>` or `<img src="https://example.com/x.png">`
- **THEN** the card and the panel show those characters as they are, and nothing is loaded

### Requirement: Calendar text keeps to its place in a line
A place, a calendar name or a site SHALL NOT change the order in which the other parts of its line are read, whatever
letters it holds: the times of a meeting always read from start to end, and each part stays where the card puts it.

#### Scenario: A Hebrew place in English
- **WHEN** a card in English shows a meeting from 10:00 to 10:30 whose place is in Hebrew
- **THEN** the line starts on the left with "10:00 – 10:30", and the place follows it

#### Scenario: A Hebrew calendar with a number
- **WHEN** a card in English shows a calendar whose name is Hebrew letters followed by "(2)"
- **THEN** "MEETING" and the dot come first on the left, and the whole name follows them

#### Scenario: A site in Persian
- **WHEN** a card in Persian shows the Join button of `meet.example.com`
- **THEN** the site reads "meet.example.com", whole, inside the Persian words

#### Scenario: A path in Persian
- **WHEN** the panel in Persian tells where to save a calendar export
- **THEN** the path reads `~/.config/omarchy/ominous.ics`, starting from `~`

### Requirement: The language of a payload is checked
A payload SHALL be able to name a language for its card. Only a string with the form of one of Omarchy's language codes
SHALL be used, and only to choose among the translations Ominous ships. Any other value SHALL give the card the payload
gives without it. A code of that form with no texts SHALL give the card in English. The service SHALL name a language
only for `preview`.

#### Scenario: A path in place of a code
- **WHEN** a payload names the language `../../secrets`
- **THEN** the card opens in Omarchy's language, and no file outside the translations is read

#### Scenario: A code with no texts
- **WHEN** a payload names the language `xx`
- **THEN** the card opens on time, in English

#### Scenario: A real alert
- **WHEN** a meeting is due
- **THEN** its payload names no language
