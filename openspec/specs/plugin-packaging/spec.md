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

### Requirement: Preview image
The repository root SHALL contain `preview.png`, at least 1600x900 pixels, showing the alert
card and the characters. The image SHALL be composed by `tools/make-preview.sh` from the
plugin's own rendering only, still cards from the screenshot tool and faces rendered from the
shipped theme files, over a background picture kept in the repository beside a note that names
its origin. It SHALL NOT contain any part of a real desktop, real calendar data or personal
data.

#### Scenario: Preview present
- **WHEN** the unit tests run
- **THEN** `preview.png` exists in the repository root and is at least 1600x900

#### Scenario: Preview regenerated
- **WHEN** a developer runs `tools/make-preview.sh` with the shell running and the Omarchy theme `ethereal` in use
- **THEN** a new `preview.png` is composed from still cards, faces rendered from the theme files and the background picture only

#### Scenario: Another Omarchy theme
- **WHEN** a developer runs `tools/make-preview.sh` under another Omarchy theme
- **THEN** the script writes nothing and says that the picture is made under `ethereal`

#### Scenario: The background's origin
- **WHEN** the unit tests run
- **THEN** the background picture and its note exist, and the note names where the picture comes from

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

### Requirement: Documentation images
The pictures the README and the pages in `docs/` show SHALL live in `docs/images/` and SHALL be
made by `tools/make-doc-images.sh` from synthetic data only: cards and panels from the
screenshot tools, faces, filmstrips and animations rendered from the shipped theme files. Every
picture there SHALL be shown by a page, and every picture a page shows SHALL exist.

#### Scenario: A missing or unused picture
- **WHEN** a page links a picture that is not in `docs/images/`, or a picture there is linked by no page
- **THEN** the unit tests fail and name it

#### Scenario: Pictures regenerated
- **WHEN** a developer runs `tools/make-doc-images.sh` with the shell running and the Omarchy theme `ethereal` in use
- **THEN** the pictures in `docs/images/` are written again, and none shows a real desktop, real calendar data or personal data

#### Scenario: Only the characters' pictures
- **WHEN** a developer runs `tools/make-doc-images.sh art`, with or without the shell, under any Omarchy theme
- **THEN** only the faces, filmstrips and animations are written, from the theme files

### Requirement: Characters in the README
The README SHALL list the shipped characters, at most five, each with its relaxed face, its
showcase angry face, its name and one line about it. `docs/themes.md` SHALL show every shipped
character with its filmstrip and its angry animation; with more than five, the README SHALL
link there for the rest.

#### Scenario: Every character documented
- **WHEN** the unit tests run
- **THEN** each shipped character appears in `docs/themes.md` with its filmstrip and its animation, and the README lists at most five characters

#### Scenario: A sixth character
- **WHEN** a sixth character ships
- **THEN** the README still lists five, links `docs/themes.md` for the rest, and `docs/themes.md` shows all six

### Requirement: Description in the manifest
The manifest's description SHALL say that Ominous gives meeting alerts, and SHALL name where the
meetings come from: OmaCal, with the calendar services it reads (Google Calendar, iCloud, CalDAV),
or a calendar file the user exports. The bar widget's description SHALL be the same text. It SHALL
NOT name another meeting-alert product.

#### Scenario: Words people search for
- **WHEN** the unit tests run
- **THEN** the manifest's description contains "Meeting", "alert", "OmaCal", "Google Calendar", "iCloud", "CalDAV" and "calendar file"

#### Scenario: A calendar service left out
- **WHEN** an edit of the description drops any of "Google Calendar", "iCloud" and "CalDAV"
- **THEN** the unit tests fail and name the missing words

#### Scenario: One text in two places
- **WHEN** the manifest's description and the bar widget's description differ
- **THEN** the unit tests fail
