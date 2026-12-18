# Spec Delta

## MODIFIED Requirements

### Requirement: Declared dependencies
The README SHALL list what Ominous needs to run: an Omarchy shell with plugin support, and OmaCal
with the `omacal` command on the PATH and at least one synced calendar. It SHALL say that
installing Ominous does not install OmaCal, and SHALL point to OmaCal's own site to install it,
with no package-manager command. The tools used only for development and tests SHALL be listed
in the development documentation.

#### Scenario: OmaCal is a stated requirement
- **WHEN** a user reads the README before installing
- **THEN** the README says that Ominous needs OmaCal, and links to it

#### Scenario: OmaCal is installed apart
- **WHEN** a user reads the README's box at its top and its "Requirements" section
- **THEN** the box says "Ominous does not install it." after "no OmaCal, no alerts", the requirements say "Installing Ominous does not install OmaCal: install it first, from its own site." beside the link to omacal.app, and the README shows no package-manager command
