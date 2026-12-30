# Spec Delta

## ADDED Requirements

### Requirement: A control named in a sentence
When a text of the panel names a button or a setting of the panel, the name SHALL be in the
quotation marks of the language and SHALL be the control's own label, letter by letter.

#### Scenario: Where to save
- **WHEN** Omarchy's language is English and a setting was changed in the panel
- **THEN** the line under the header says to save in “More settings”, the label of that button

#### Scenario: A label is reworded
- **WHEN** the Italian label of Reset changes
- **THEN** every Italian text that names it shows the new label

## MODIFIED Requirements

### Requirement: Calendars from the panel
"Calendars" SHALL offer "All" and "Choose". With "Choose", a menu SHALL list the calendars OmaCal
knows by name, plus any named in the config, and the ticked ones are saved as `calendars`. "All"
saves the empty list. "Choose" SHALL save at once the file's calendars, else all of them, ticked;
a menu closed with no tick SHALL save nothing. While a list set here hides the file's, the panel
SHALL say so and what Reset gives back.

#### Scenario: Choosing one calendar
- **WHEN** the user picks "Choose" and ticks only the work calendar
- **THEN** only meetings of that calendar alert from the next agenda read, and `ominous.json` is unchanged

#### Scenario: The file's calendar hidden by the panel
- **WHEN** `ominous.json` lists one calendar and the panel saved "All"
- **THEN** the row shows "All calendars", a note "Set here; “Reset” gives 1 / N", and Reset

#### Scenario: Back to all
- **WHEN** the user picks "All"
- **THEN** every calendar alerts again

### Requirement: Card section
The Card section SHALL hold "Veil" (`dim`) and "Back from another monitor"
(`returnWhenStarted`). "Back from another monitor" SHALL have a tooltip that explains
it, and says that it happens when the meeting starts. Veil SHALL offer "Theme" (the theme's own
veil) or an opacity from 0 to 100%, written as Omarchy's language writes a percentage. Choosing
"Theme" SHALL be a choice of its own, which wins over a `dim` in `ominous.json`.

#### Scenario: Veil from the theme
- **WHEN** `ominous.json` sets `dim` to 0.4 and the user chooses "Theme" for Veil
- **THEN** the next card uses the theme's own veil

#### Scenario: Veil as a percentage
- **WHEN** Omarchy's language is English and the user sets Veil to 70%
- **THEN** the panel shows "70%", and the next card's veil has opacity 0.7

#### Scenario: The label beside Reset
- **WHEN** "Back from another monitor" was set from the panel, so its row offers Reset
- **THEN** the label is whole, not cut

### Requirement: Tooltips on action buttons
Every action button of the panel ("Save to config file", "Reset settings", "Terminal commands",
"Test card", "Open config", a row's Reset) SHALL have a tooltip that says what it does, wrapped to a
few lines and kept inside the panel. The "Test card" tooltip SHALL say that its meeting is always one
minute away, so "Card appears" does not apply to it. A setting, and "More settings", SHALL have a
tooltip only when it says something that the label does not.

#### Scenario: Hovering Test card
- **WHEN** the pointer rests on "Test card"
- **THEN** a tooltip says the test meeting is one minute away and "Card appears" is for real meetings

#### Scenario: A label that says it all
- **WHEN** the pointer rests on "Only meetings with a link", "Calendars", "Next character", "Picked from", "Card appears" or "More settings"
- **THEN** no tooltip shows

### Requirement: The line about the config file
Under the header, the panel SHALL show one short text, whole, only while something that
"Save to config file" would move into `ominous.json` is set outside it: a value set from the panel,
or the mode or a theme saved by the card, the panel or `theme`. It SHALL say that these settings are
not in `ominous.json` yet and where to save them, with no tooltip. With nothing to save, the line
SHALL NOT show.

#### Scenario: Reading the panel
- **WHEN** "Card appears" was set from the panel
- **THEN** under the header the panel says that settings are not in `ominous.json` yet, to save in "More settings"

#### Scenario: Nothing to save
- **WHEN** every setting, the mode and the themes come from `ominous.json` or the defaults
- **THEN** no line about the config file shows
