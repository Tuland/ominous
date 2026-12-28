# Spec Delta

## MODIFIED Requirements

### Requirement: The scenes
There SHALL be exactly five scenes, all in playful mode with the defaults unless named:
- `basic`: the character `marine`, "More settings" closed;
- `more`: as `basic`, with "More settings" open;
- `strategy`: the strategy `shuffle`, `boss` left out of the pool, the next character `shiba`,
  "More settings" open;
- `changed`: as `basic`, with "Card appears" 120 s, "Calendars" set to `work@example.com` and
  "Veil" 80 %, all three set from the panel, and "More settings" closed;
- `file`: as `basic`, with the calendar file as the source.

#### Scenario: Each scene's look
- **WHEN** a demo runs each scene in turn
- **THEN** the panel shows: for `basic`, from its top, only the always-visible rows; for `more`, from "More settings", the hidden rows and the three action buttons; for `strategy`, from the "Character" section, the strategy `shuffle`, the next character `shiba` and, under "More settings", "Picked from" 2 of 3; for `changed`, from its top, a Reset on "Card appears" and "Calendars" and the "More settings" hint; for `file`, from its top, the caption "Calendar file, 3 days old" and the Calendars row with "All calendars" and `work@example.com`

### Requirement: Synthetic data during a demo
While a demo runs, `status` and the panel SHALL show only values fixed by the scene, never read
from `ominous.json`, the state files, OmaCal, the calendar file or the user's themes: calendars
`work@example.com` and `Personal`, the built-in join hosts, the shipped characters only, the file
layer empty, a next start 30 minutes after the demo began (at most 23:59 that day), and no reply
line; in the `file` scene, the calendar file as the source, named `work@example.com` and changed
three days before the demo began. This status SHALL stand in for the user's wherever `bar-panel`
and `configuration` say what the panel and `status` show.

#### Scenario: Real data stays out
- **WHEN** the user's config names a calendar and a join host of their own, and a demo runs
- **THEN** `status` shows neither, and lists only the fixed calendars, the built-in hosts and the shipped characters

#### Scenario: The user's own source stays out
- **WHEN** OmaCal is the user's source and a demo runs the `file` scene
- **THEN** `status` and the panel show the calendar file as the source, with the fixed name and age, and no real meeting

#### Scenario: Back to real data
- **WHEN** the demo ends
- **THEN** `status` shows the user's own settings again
