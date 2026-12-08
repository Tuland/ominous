# Spec Delta

## MODIFIED Requirements

### Requirement: Professional and playful modes
The card SHALL have two modes, professional and playful. Each mode SHALL use the theme named
by `themes.professional` (default `classic`) or `themes.playful` in `ominous.json`. `mode` in
`ominous.json` SHALL set the mode used before the user has ever toggled the switch. The defaults
of `mode` and `themes.playful` SHALL be those of the user's epoch (configuration, "Versioned
defaults").

#### Scenario: Defaults
- **WHEN** a user at epoch 2 sets none of `mode`, `themes.professional` and `themes.playful` in `ominous.json`
- **THEN** the card opens in playful mode with a character picked by `shuffle`, and the professional mode uses `classic`

#### Scenario: Defaults of an existing install
- **WHEN** a user at epoch 1 sets none of `mode`, `themes.professional` and `themes.playful`
- **THEN** the card opens in professional mode with the `classic` theme

#### Scenario: Choosing the playful theme
- **WHEN** `themes.playful` is `shiba` and the mode is playful
- **THEN** the card uses the `shiba` theme

### Requirement: Status reports mode and themes
`omarchy-shell ominous status` SHALL include the active mode and the configured theme or strategy
for each mode, and, when playful uses a strategy, the next character and the excluded themes. It
SHALL still never print meeting titles.

#### Scenario: Status output
- **WHEN** the user runs `omarchy-shell ominous status` with the mode set to playful
- **THEN** the JSON includes the mode `playful` and both theme names, and no meeting title

#### Scenario: Status with a strategy
- **WHEN** `themes.playful` is `shuffle`, `boss` is excluded and the next character is `shiba`
- **THEN** the JSON includes `shuffle`, the next character `shiba` and the excluded `boss`

### Requirement: Theme commands
`omarchy-shell ominous themes` SHALL list every theme available: the files in
`~/.config/omarchy/ominous/themes/` and those shipped with the plugin. For each theme it SHALL
say where the theme comes from (a user file overriding a shipped one says so) and which mode
uses it. `omarchy-shell ominous theme "<name> [professional|playful]"` SHALL make that theme the
one the mode uses, playful when no mode is given. The choice SHALL be saved to
`~/.local/state/ominous/themes.json`, SHALL take precedence over `themes` in `ominous.json` and
SHALL apply from the next alert. `ominous.json` SHALL NOT be modified. An unknown or invalid
name SHALL be refused with the list of available themes, and nothing SHALL be saved.
`theme "reset [professional|playful]"` SHALL drop the saved choice for that mode, or for both
when no mode is given, so `ominous.json` applies again.

#### Scenario: Listing themes
- **WHEN** the user at epoch 1 runs `omarchy-shell ominous themes` with no user themes and the default config
- **THEN** the output lists `boss`, `classic` (used by professional), `marine` (used by playful) and `shiba`, all shipped

#### Scenario: Switching to the dog
- **WHEN** the user runs `omarchy-shell ominous theme shiba`
- **THEN** the next playful alert uses `shiba`, `status` reports `shiba` for playful, and `ominous.json` is unchanged

#### Scenario: Choosing a mode
- **WHEN** the user runs `omarchy-shell ominous theme "marine professional"`
- **THEN** the professional mode uses `marine` and the playful mode keeps its theme

#### Scenario: Unknown theme
- **WHEN** the user runs `omarchy-shell ominous theme poodle`
- **THEN** the command answers that there is no such theme, lists the available ones, and nothing changes

#### Scenario: Back to the config
- **WHEN** the user runs `omarchy-shell ominous theme reset`
- **THEN** both modes use the themes named in `ominous.json` again, or the defaults

### Requirement: Broken themes never break the alert
A theme that cannot be found, cannot be read or is not valid JSON SHALL be replaced by the
built-in default for its mode: `classic` for professional, `marine` for playful, whatever the
epoch. The failure SHALL be reported by the `status` IPC in a theme error field, separate from
the agenda error. An invalid sprite SHALL be dropped and the rest of the theme SHALL still
apply. The alert SHALL always open.

#### Scenario: Unknown theme name
- **WHEN** `themes.playful` names a theme that does not exist and the mode is playful
- **THEN** the card opens with the built-in `marine` theme and `status` reports the missing theme

#### Scenario: Unknown theme name at the latest epoch
- **WHEN** a user at epoch 2 has `themes.playful` naming a theme that does not exist
- **THEN** the card opens with the built-in `marine` theme, not an empty one

#### Scenario: Malformed sprite
- **WHEN** a theme's sprite has frames of different sizes
- **THEN** the card shows no sprite for that theme, and its colors and captions still apply

## ADDED Requirements

### Requirement: Theme commands with a strategy
`theme "<strategy>"` SHALL make the playful mode pick its character with that strategy, saved
like a theme choice; a strategy for professional SHALL be refused. When a theme name is refused,
the strategies SHALL be listed with the themes. With a strategy, `themes` SHALL name it and mark
the themes in the pool, the excluded ones and the next one.

#### Scenario: Choosing a strategy
- **WHEN** the user runs `omarchy-shell ominous theme daily`
- **THEN** the playful mode picks its character with `daily` from the next alert

#### Scenario: A strategy for professional
- **WHEN** the user runs `omarchy-shell ominous theme "shuffle professional"`
- **THEN** the command refuses it and nothing changes

#### Scenario: Listing themes with a strategy
- **WHEN** the user at epoch 2 runs `themes` with no user themes, `boss` excluded and `shiba` next
- **THEN** the output names `shuffle` for playful, marks `marine` and `shiba` as in the pool, `shiba` as next and `boss` as excluded
