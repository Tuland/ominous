# Spec Delta

## MODIFIED Requirements

### Requirement: Each setting resolves on its own
For each of these keys, Ominous SHALL use the first of these that holds a valid value:
`overrides.json`, then `ominous.json`, then the default of the user's epoch. A key that
`overrides.json` does not hold SHALL fall through to the next source. For `dim`, a saved `null`
SHALL be a value: the veil of Omarchy's theme.

#### Scenario: Panel over file
- **WHEN** `ominous.json` sets `leadSeconds` 120 and `overrides.json` sets it to 30
- **THEN** the card appears 30 seconds before the meeting

#### Scenario: Other keys keep the file's value
- **WHEN** `ominous.json` sets `leadSeconds` 120 and `tenseSeconds` 20, and `overrides.json` sets only `leadSeconds` 30
- **THEN** `tenseSeconds` is 20

#### Scenario: Theme veil chosen over the file
- **WHEN** `ominous.json` sets `dim` 0.4 and `overrides.json` holds `"dim": null`
- **THEN** the card uses the veil of Omarchy's theme
