# Spec Delta

## MODIFIED Requirements

### Requirement: Declared dependencies
The README SHALL list what Ominous needs to run: Omarchy 4.5 or later, and OmaCal
with the `omacal` command on the PATH and at least one synced calendar, or, without OmaCal, a
calendar file exported by the user. It SHALL say that installing Ominous does not install OmaCal,
and SHALL point to OmaCal's own site to install it, with no package-manager command. The tools
used only for development and tests SHALL be listed in the development documentation.

#### Scenario: OmaCal is a stated requirement
- **WHEN** a user reads the README before installing
- **THEN** the README says that Ominous reads meetings from OmaCal, and links to it

#### Scenario: The oldest Omarchy that works
- **WHEN** a user reads the README's "Requirements" section
- **THEN** it says that Ominous needs Omarchy 4.5 or later

#### Scenario: OmaCal is installed apart
- **WHEN** a user reads the README's box at its top and its "Requirements" section
- **THEN** the box says "Ominous does not install OmaCal.", the requirements say "Installing Ominous does not install OmaCal: install it first, from its own site." beside the link to omacal.app, and the README shows no package-manager command

#### Scenario: The way without OmaCal
- **WHEN** a user reads the README's box at its top
- **THEN** the box says that without OmaCal Ominous reads a calendar file the user exports, and links to the README's section "Without OmaCal", which gives the file's path, what it gives and what it does not
