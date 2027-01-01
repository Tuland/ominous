# Spec Delta

## ADDED Requirements

### Requirement: Calendar names in any letter case
A name or an id in `calendars` SHALL match a calendar of OmaCal whatever the case of its letters. The Turkish pairs
`İ`/`i` and `I`/`ı` SHALL count as one letter, in every language of Omarchy. Two calendars whose names differ only in
this SHALL count as one: the bar panel lists the first, and both alert when it is ticked. An accent SHALL still tell two
names apart.

#### Scenario: A Turkish capital
- **WHEN** `ominous.json` holds `{ "calendars": ["iş"] }` and a meeting is in OmaCal's calendar "İş"
- **THEN** the meeting alerts, as it does with `"İş"` and `"İŞ"`, and `ignoredValues` is empty

#### Scenario: The letter without a dot
- **WHEN** `ominous.json` holds `{ "calendars": ["ışık"] }`, or `["IŞIK"]`, and OmaCal's calendar is "Işık"
- **THEN** its meetings alert, and the bar panel shows "Işık" ticked

#### Scenario: A choice saved before
- **WHEN** a version of Ominous before this one saved the choice of the calendar "İş", from the bar panel or in
  `ominous.json`
- **THEN** the calendar is still the one chosen, and its meetings alert

#### Scenario: Another accent
- **WHEN** `ominous.json` holds `{ "calendars": ["Cafe"] }` and OmaCal's calendar is "Café"
- **THEN** its meetings do not alert
