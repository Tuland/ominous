# Spec Delta

## ADDED Requirements

### Requirement: The calendar file in any system language
The calendar file SHALL be read in the same way whatever language and number format the system uses.

#### Scenario: Decimals with a comma
- **WHEN** the system writes decimals with a comma, as in Italian, and a valid calendar file is the source
- **THEN** its meetings alert, and `status` reports no error

#### Scenario: A new export with a comma
- **WHEN** the system writes decimals with a comma and the user saves a new export over the file
- **THEN** the new export's meetings are used within a minute, without a restart
