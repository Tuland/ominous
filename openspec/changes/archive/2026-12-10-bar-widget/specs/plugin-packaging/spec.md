# Spec Delta

## ADDED Requirements

### Requirement: Bar widget in the manifest
The manifest SHALL declare the kinds `service`, `overlay` and `bar-widget`, each with its entry
point. The `barWidget` metadata SHALL name the widget "Ominous Meeting", suggest the `right` bar
section, and allow a single instance.

#### Scenario: Manifest checked
- **WHEN** the unit tests run
- **THEN** the manifest lists the three kinds, each entry point file exists, and the widget allows one instance

### Requirement: Glossary of user-facing terms
`docs/glossary.md` SHALL list the terms of the panel, the card and the docs, grouped in sections.
It SHALL give for each setting its panel label, its `ominous.json` key and its IPC command. It
SHALL also list the terms no longer used. The unit tests SHALL check every panel label and every
named key and command against the code. The retired terms SHALL NOT appear in the user docs.

#### Scenario: A label renamed in the code only
- **WHEN** a panel label changes in the code's panel declaration and not in the glossary
- **THEN** the unit tests fail, naming the label

#### Scenario: A retired term in the docs
- **WHEN** `docs/usage.md` says "lead time"
- **THEN** the unit tests fail, naming the file and the term

### Requirement: Bar icon on an existing install
The README and the CHANGELOG SHALL show how to put the bar icon on an existing install:
`omarchy bar put io.github.tuland.ominous`. Ominous SHALL NOT change the bar itself. The README
SHALL say what removing the icon does: on a fresh install it stops the alerts too; an install
that had Ominous before the icon keeps an older plugin record and alerts until that record is
disabled too.

#### Scenario: Adding the icon after an upgrade
- **WHEN** a user upgrading from 0.3.x reads the README or the CHANGELOG
- **THEN** they find the command that puts the icon on the bar

#### Scenario: Removing the icon
- **WHEN** a user reads how to remove the icon
- **THEN** the README says that dragging it off the bar or `omarchy plugin disable` stops a fresh install's alerts, and that an older install keeps alerting until `omarchy plugin disable` removes its remaining record (two disables without the drag, one after it)
