# plugin-packaging Specification

## Purpose
Defines how Ominous is identified, installed, removed and presented, so it meets the Omarchy
plugin marketplace's submission rules when the repository goes public.

## Requirements

### Requirement: Permanent plugin ID
The plugin ID SHALL be `io.github.tuland.ominous`. Every place that names the plugin SHALL use
that same ID: the manifest, the code's fallbacks, the test scripts and the documentation. The
IPC target SHALL remain `ominous`.

#### Scenario: One ID everywhere
- **WHEN** the unit tests run
- **THEN** every plugin ID written in the code, the scripts and the documentation equals the manifest's `id`

#### Scenario: Commands unchanged
- **WHEN** the plugin is enabled under the new ID
- **THEN** `omarchy-shell ominous status` answers as before

### Requirement: Install and removal instructions
The README SHALL show how to install with `omarchy plugin add` and the repository URL, and how
to remove with `omarchy plugin remove` and the plugin ID. It SHALL name every file and folder
Ominous creates outside the plugin folder, and how to delete them. Ominous SHALL never overwrite
a configuration file it did not create.

#### Scenario: Removing leaves nothing unexplained
- **WHEN** a user follows the README's removal steps
- **THEN** the plugin is removed, and the README has named each leftover: `~/.config/omarchy/ominous.json`, `~/.config/omarchy/ominous/` and `~/.local/state/ominous/`

### Requirement: Declared dependencies
The README SHALL list what Ominous needs to run: an Omarchy shell with plugin support, and OmaCal
with the `omacal` command on the PATH and at least one synced calendar. The tools used only for
development and tests SHALL be listed in the development documentation.

#### Scenario: OmaCal is a stated requirement
- **WHEN** a user reads the README before installing
- **THEN** the README says that Ominous needs OmaCal, and links to it

### Requirement: Preview image
The repository root SHALL contain `preview.png`, at least 1600x900 pixels, showing the alert
card. The image SHALL be built from the plugin's own rendering on a generated background, and
SHALL NOT contain any part of a real desktop, real calendar data or personal data.

#### Scenario: Preview present
- **WHEN** the unit tests run
- **THEN** `preview.png` exists in the repository root and is at least 1600x900

#### Scenario: Preview regenerated
- **WHEN** a developer runs `tools/make-preview.sh` with the shell running
- **THEN** a new `preview.png` is composed from crops of the synthetic preview card only

### Requirement: Changelog
The repository root SHALL contain `CHANGELOG.md` with an `Unreleased` section on top for
changes not yet released, then one section per released version, newest first, each headed by
the version and its release date and listing the user-visible changes. The newest released
version SHALL equal the manifest's `version`. A change that a user of the previous version must
act on, such as a new plugin ID, SHALL say what to do.

#### Scenario: Changelog matches the manifest
- **WHEN** the unit tests run
- **THEN** `CHANGELOG.md` has an `Unreleased` section, and its newest released version equals `manifest.json`'s `version`

#### Scenario: Version raised without an entry
- **WHEN** the manifest's `version` is raised and `CHANGELOG.md` has no section for it
- **THEN** the unit tests fail and name the missing version

### Requirement: No symlinks in the repository
The repository SHALL track no symbolic link, because the marketplace refuses a plugin folder
that holds one and the plugin folder is the repository root. The links `openspec update`
makes in `.claude/skills/` SHALL be ignored by git, each by its name.

#### Scenario: A tracked link is caught before the push
- **WHEN** a symlink is added to the git index
- **THEN** the unit tests fail, naming the link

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
