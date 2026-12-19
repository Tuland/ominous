# Spec Delta

## MODIFIED Requirements

### Requirement: Moving to newer defaults
`omarchy-shell ominous defaults` SHALL print, changing nothing, the user's epoch, the latest one,
each key whose value would change by moving to the latest (current and new value), and each key
whose default changed but that the user chose, naming where and how to undo it; where is the
layer whose value the card uses.
`adopt "latest"`, or `adopt "<n>"` for a known epoch, SHALL save that epoch; any other
argument SHALL be refused, with nothing saved.

#### Scenario: Seeing what would change
- **WHEN** a user at epoch 1 with no `ominous.json` and no saved mode runs `defaults`
- **THEN** the output lists `mode` `professional` to `playful` and `themes.playful` `marine` to `shuffle`, and nothing is saved

#### Scenario: Applying them
- **WHEN** that user runs `adopt "latest"`
- **THEN** the epoch becomes 2 and the next card opens in playful mode with `shuffle`

#### Scenario: A choice is kept
- **WHEN** a user at epoch 1 has switched the card to professional with `M` and runs `defaults`
- **THEN** `themes.playful` is listed as changing from `marine` to `shuffle`, `mode` as kept by the mode switch with how to change it, and `adopt "latest"` leaves the saved mode as it is

#### Scenario: An unknown epoch asked
- **WHEN** the user runs `adopt "0"`, `adopt "99"`, `adopt "soon"` or `adopt ""`
- **THEN** the command refuses, listing the known epochs, and nothing is saved

#### Scenario: Already at the latest
- **WHEN** a user at the latest epoch runs `defaults`
- **THEN** the output says the defaults are the latest

#### Scenario: Back to the old defaults
- **WHEN** a user at epoch 2 runs `adopt "1"`
- **THEN** keys left unset take the epoch 1 defaults again

#### Scenario: A mode both saved and in the file
- **WHEN** the user switched the card to professional with `M`, `ominous.json` also sets `mode`, and the user runs `defaults` from an epoch whose default mode differs
- **THEN** `mode` is listed as kept by the mode switch with how to change it, not as kept by `ominous.json`, and `status` shows `mode` with the source `saved`

#### Scenario: A theme both saved and in the file
- **WHEN** the `theme` command saved `shiba` for the playful mode, `ominous.json` also sets `themes.playful`, and the user runs `defaults` from an epoch whose default playful theme differs
- **THEN** `themes.playful` is listed as kept by the `theme` command with `omarchy-shell ominous theme reset playful`, not as kept by `ominous.json`

#### Scenario: Only the file sets it
- **WHEN** `ominous.json` sets `mode` and `themes.playful`, nothing is saved by the switch or the `theme` command, and the user runs `defaults` from an epoch whose defaults for them differ
- **THEN** both are listed as kept by `ominous.json`, with removing the key from the file as the undo
