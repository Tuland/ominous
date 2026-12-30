# Spec Delta

## MODIFIED Requirements

### Requirement: The line about the config file
Under the header, the panel SHALL show one short text, whole, only while something that
"Save to config file" would move into `ominous.json` is set outside it: a value set from the panel,
or the mode or a theme saved by the card, the panel or `theme`. It SHALL say that these settings are
not in `ominous.json` yet and what to open to save them, with no tooltip. With nothing to save, the line
SHALL NOT show.

#### Scenario: Reading the panel
- **WHEN** "Card appears" was set from the panel
- **THEN** under the header the panel says that settings are not in `ominous.json` yet, and to open "More settings" to save them

#### Scenario: Nothing to save
- **WHEN** every setting, the mode and the themes come from `ominous.json` or the defaults
- **THEN** no line about the config file shows

### Requirement: A control named in a sentence
When a text of the panel names a button or a setting of the panel, the name SHALL be in the
quotation marks of the language and SHALL be the control's own label, letter by letter.

#### Scenario: Where to save
- **WHEN** Omarchy's language is English and a setting was changed in the panel
- **THEN** the line under the header says to open “More settings”, the label of that button, to save them

#### Scenario: A label is reworded
- **WHEN** the Italian label of Reset changes
- **THEN** every Italian text that names it shows the new label
