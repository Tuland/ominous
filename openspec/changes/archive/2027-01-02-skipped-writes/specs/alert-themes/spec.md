# Spec Delta

## ADDED Requirements

### Requirement: A saved theme is in use
After a theme file is changed, its last content SHALL be in use within two seconds of the last change, without a
shell restart, however the file is written: also by a program that empties it first and writes it afterwards.
While a file keeps changing, the theme read before MAY stay in use until the changes stop.

#### Scenario: Saved by an editor that empties the file first
- **WHEN** the theme in use is the user's file, and an editor saves it by emptying it and writing it again
- **THEN** within two seconds the card and the panel use the theme as saved, and `status` reports no theme error
