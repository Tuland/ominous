## MODIFIED Requirements

### Requirement: Panel without a direct link to the service
When the bar cannot reach the service object, the panel SHALL work through the same `ominous`
IPC commands a terminal uses. This happens, for example, on a bar that replaces Omarchy's own.
What the panel shows and does SHALL be the same either way, except that only a panel with a
direct link opens by itself for a demo (`panel-demo`).

#### Scenario: Replacement bar
- **WHEN** the shell gives the widget no service object and the user changes "Card appears"
- **THEN** the change is made through the `set` command, and `status` shows it with the source `panel`

#### Scenario: A demo on a replacement bar
- **WHEN** the shell gives the widget no service object and the user runs `demo "basic 10"`
- **THEN** the panel does not open, and `status` shows `demoPanel` null for the whole demo

### Requirement: The line about the config file
Under the header, the panel SHALL show one short line, whole on one line, only while something
that "Save to config file" would move into `ominous.json` is set outside it: a value set from the
panel, or the mode or a theme saved by the card, the panel or `theme`. Its tooltip SHALL say
that these win over `ominous.json` until saved, and where to save them. With nothing to save,
the line SHALL NOT show.

#### Scenario: Reading the panel
- **WHEN** "Card appears" was set from the panel
- **THEN** under the header one line says that settings made here are not in `ominous.json` yet, and its tooltip says that they win over the file until saved with "Save to config file" under "More settings"

#### Scenario: Nothing to save
- **WHEN** every setting, the mode and the themes come from `ominous.json` or the defaults
- **THEN** no line about the config file shows

### Requirement: Panel sections in a fixed order
Below the header the panel SHALL show four sections, in this order: Meetings, Character, Timing
and Card. Each section SHALL show only its always-visible rows, and a section with none SHALL
show nothing. A "More settings" expander SHALL follow them, and then two buttons: "Test card"
and "Open config".

#### Scenario: Order on screen
- **WHEN** the panel opens
- **THEN** from top to bottom it shows the header, the line about the config file when there is something to save, Meetings, Character, Timing, "More settings", and the buttons "Test card" and "Open config"
