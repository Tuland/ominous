# Spec Delta

## MODIFIED Requirements

### Requirement: The scenes
There SHALL be exactly five scenes, all in playful mode with the defaults unless named:
- `basic`: the character `marine`, "More settings" closed;
- `more`: as `basic`, with "More settings" open;
- `strategy`: the strategy `shuffle`, `boss` left out of the pool, the next character `shiba`,
  "More settings" open;
- `changed`: as `basic`, with "Card appears" 120 s, "Calendars" set to `work@example.com` and
  "Veil" 80%, all three set from the panel, and "More settings" closed;
- `file`: as `basic`, with the calendar file as the source.

#### Scenario: Each scene's look
- **WHEN** a demo runs each scene in turn
- **THEN** the panel shows: for `basic`, from its top, only the always-visible rows; for `more`, from "More settings", the hidden rows and the three action buttons; for `strategy`, from the "Character" section, the strategy `shuffle`, the next character `shiba` and, under "More settings", "Picked from" 2 of 3; for `changed`, from its top, a Reset on "Card appears" and "Calendars" and the "More settings" hint; for `file`, from its top, the caption "Calendar file, 3 days old" and the Calendars row with "All calendars" and `work@example.com`
