# Spec Delta

## ADDED Requirements

### Requirement: An emoji per character
A theme SHALL be able to name one emoji in an optional `emoji` field. The bar panel SHALL show it beside the
theme's name; the card SHALL NOT use it. The shipped themes SHALL carry 🪖 `marine`, 🐕 `shiba`,
👔 `boss` and 💼 `classic`. A strategy SHALL show the emoji of its group: 🎲 for the random strategies. A theme with no emoji, or with a value
that is not one emoji, SHALL show 👤. A sequence joined by zero-width joiners counts as one
emoji; two emoji side by side do not.

#### Scenario: Shipped characters
- **WHEN** the panel lists the playful choices
- **THEN** `marine` shows 🪖, `shiba` 🐕, `boss` 👔, and `shuffle` and `daily` 🎲

#### Scenario: A custom theme without an emoji
- **WHEN** the user adds `~/.config/omarchy/ominous/themes/robot.json` with no `emoji`
- **THEN** the panel shows `robot` with 👤, and the theme works on the card as before

#### Scenario: Two emoji side by side
- **WHEN** a user theme holds `"emoji": "🐕🐕"`
- **THEN** the panel shows 👤 for it

#### Scenario: A value that is not an emoji
- **WHEN** a user theme holds `"emoji": "<b>long text</b>"`
- **THEN** the panel shows 👤 for it

### Requirement: Mode chosen in the panel
Choosing the mode in the bar panel, or with `omarchy-shell ominous mode "<mode>"`, SHALL save it to `~/.local/state/ominous/state.json` with the
same content the card's switch saves, and SHALL NOT modify `ominous.json`. The service and the
card's overlay SHALL each replace the file whole, so the last choice wins. The mode chosen SHALL
apply from the next alert, and a card already on screen SHALL take it at the next agenda read.

#### Scenario: Mode from the panel
- **WHEN** the user picks professional in the panel
- **THEN** `state.json` holds `{ "mode": "professional" }`, the next card opens in professional mode, and a card already on screen takes it at the next agenda read, as after `M`

#### Scenario: Last choice wins
- **WHEN** the user picks playful in the panel, then presses `M` on a card to go professional
- **THEN** `state.json` holds professional, and the panel shows professional

#### Scenario: The mode command
- **WHEN** the user runs `mode "playful"`, then `mode "loud"`
- **THEN** the first saves playful; the second is refused, naming the two modes, and saves nothing
