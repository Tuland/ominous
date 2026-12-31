# Spec Delta

## MODIFIED Requirements

### Requirement: Card section
The Card section SHALL hold "Veil" (`dim`) and "Back from another monitor"
(`returnWhenStarted`). "Back from another monitor" SHALL have a tooltip that explains
it, and says that it happens when the meeting starts. Veil SHALL offer "Default" (the veil of Omarchy's
theme, as its tooltip SHALL say) or an opacity from 0 to 100%, written as Omarchy's language writes a
percentage. Choosing "Default" SHALL be a choice of its own, which wins over a `dim` in `ominous.json`.

#### Scenario: Veil from the theme
- **WHEN** `ominous.json` sets `dim` to 0.4 and the user chooses "Default" for Veil
- **THEN** the next card uses the veil of Omarchy's theme

#### Scenario: Where the default comes from
- **WHEN** the user stops the pointer on "Veil"
- **THEN** the tooltip says that it is how dark the screen around the card gets, and that the default comes from Omarchy's theme

#### Scenario: Veil as a percentage
- **WHEN** Omarchy's language is English and the user sets Veil to 70%
- **THEN** the panel shows "70%", and the next card's veil has opacity 0.7

#### Scenario: The label beside Reset
- **WHEN** "Back from another monitor" was set from the panel, so its row offers Reset
- **THEN** the label is whole, not cut
