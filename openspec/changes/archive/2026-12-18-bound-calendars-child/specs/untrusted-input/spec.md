# Spec Delta

## MODIFIED Requirements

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
