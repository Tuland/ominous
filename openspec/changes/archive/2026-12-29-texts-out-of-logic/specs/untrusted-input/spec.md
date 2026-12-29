# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Warning about an unrecognized link
For an unrecognized link, the card SHALL show a warning right over the buttons from the moment it
opens: that the site is not recognized and its URL is to be checked or, when the host contains
characters outside ASCII, that the URL has unusual letters and may be fake. The warning SHALL be
plain text from a fixed vocabulary, never the host, which is on the Join button. It SHALL be whole
and cover nothing. It SHALL NOT invite the user to add the host to the recognized ones.

#### Scenario: From the start
- **WHEN** the card opens for a link whose host is `evil.example`
- **THEN** the warning over the buttons says that the site is not recognized and to check the URL below, and stays the same when the selection moves

#### Scenario: A host that imitates another
- **WHEN** the host of the link is `m\u0435et.google.com`, with a Cyrillic letter
- **THEN** the warning says that the URL below has unusual letters and may be fake

#### Scenario: A very long host
- **WHEN** a meeting link's host is 2000 characters long
- **THEN** the warning is the same as for a short host, and the countdown and the caption stay in view

## REMOVED Requirements

### Requirement: Explaining an unrecognized link
**Reason**: the "?" and its tooltip explained the link only with Join selected or under the mouse, covered the countdown and invited the user to add a stranger's site.
**Migration**: "Warning about an unrecognized link" takes its place; how to add a host stays in the docs and in the panel's Join hosts.
