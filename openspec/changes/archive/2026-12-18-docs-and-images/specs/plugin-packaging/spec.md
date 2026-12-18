# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
