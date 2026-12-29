# Spec Delta

## ADDED Requirements

### Requirement: Description in the manifest
The manifest's description SHALL say that Ominous gives meeting alerts, and SHALL name where the
meetings come from: OmaCal, with the calendar services it reads (Google Calendar, iCloud, CalDAV),
or a calendar file the user exports. The bar widget's description SHALL be the same text. It SHALL
NOT name another meeting-alert product.

#### Scenario: Words people search for
- **WHEN** the unit tests run
- **THEN** the manifest's description contains "Meeting", "alert", "OmaCal", "Google Calendar", "iCloud", "CalDAV" and "calendar file"

#### Scenario: A calendar service left out
- **WHEN** an edit of the description drops any of "Google Calendar", "iCloud" and "CalDAV"
- **THEN** the unit tests fail and name the missing words

#### Scenario: One text in two places
- **WHEN** the manifest's description and the bar widget's description differ
- **THEN** the unit tests fail
