# Spec Delta

## MODIFIED Requirements

### Requirement: Card section
The Card section SHALL hold "Veil" (`dim`) and "Back from another monitor"
(`returnWhenStarted`). "Back from another monitor" SHALL have a tooltip that explains
it, and says that it happens when the meeting starts. Veil SHALL offer "Theme" (the theme's own veil) or an opacity from 0 to 100 %. Choosing
"Theme" SHALL be a choice of its own, which wins over a `dim` in `ominous.json`.

#### Scenario: Veil from the theme
- **WHEN** `ominous.json` sets `dim` to 0.4 and the user chooses "Theme" for Veil
- **THEN** the next card uses the theme's own veil

#### Scenario: Veil as a percentage
- **WHEN** the user sets Veil to 70 %
- **THEN** the next card's veil has opacity 0.7

#### Scenario: The label beside Reset
- **WHEN** "Back from another monitor" was set from the panel, so its row offers Reset
- **THEN** the label is whole, not cut

### Requirement: Join hosts from the panel
"Join hosts" SHALL read "Built-in list" while it has no difference from the base list, else the
number of changes. Its menu SHALL list the meeting services (one entry for all hosts of a
service), the optional hosts and the hosts added; a field SHALL add a host, checked first, and
keep a refused one with a word on why. An added host unticked SHALL be removed. The panel SHALL
save only the differences (`joinServicesRemove`, `joinHostsAdd`, `joinHostsRemove`).

#### Scenario: Turning one service off
- **WHEN** the user unticks "Webex"
- **THEN** `joinServicesRemove` holds `Webex`, webex.com is no longer a recognized host, and the 16 others are

#### Scenario: Adding a host
- **WHEN** the user adds `acme.example`
- **THEN** `joinHostsAdd` holds it, and a link to `acme.example` selects Join first

#### Scenario: A typo undone
- **WHEN** the user added `zom.us` and unticks it
- **THEN** `joinHostsAdd` no longer holds it, and it leaves the menu

#### Scenario: One change, then two
- **WHEN** the user unticks "Webex", then also "Zoom"
- **THEN** the row reads "1 change", then "2 changes"

#### Scenario: Not a host
- **WHEN** the user types `zoom` in the field and presses Enter
- **THEN** nothing is saved, `zoom` stays in the field, and a line below says that it is not a host name, with an example

### Requirement: Panel without a direct link to the service
When the bar cannot reach the service object, the panel SHALL work through the same `ominous`
IPC commands a terminal uses. This happens, for example, on a bar that replaces Omarchy's own.
What the panel shows and does SHALL be the same either way, except that only a panel with a
direct link opens by itself for a demo (`panel-demo`), and that without one the line after a save
or a reset of every setting is the first 400 characters of the command's own reply, in English.

#### Scenario: Replacement bar
- **WHEN** the shell gives the widget no service object and the user changes "Card appears"
- **THEN** the change is made through the `set` command, and `status` shows it with the source `panel`

#### Scenario: A demo on a replacement bar
- **WHEN** the shell gives the widget no service object and the user runs `demo "basic 10"`
- **THEN** the panel does not open, and `status` shows `demoPanel` null for the whole demo

#### Scenario: A save on a replacement bar
- **WHEN** the shell gives the widget no service object and the user saves from the panel
- **THEN** the panel shows, as plain text on as many lines as it needs, the first 400 characters of what `omarchy-shell ominous save` replies

### Requirement: The panel shows what save and reset did
After "Save to config file" or "Reset settings", the panel SHALL show one short plain text
over the line about the config file: that the settings were saved or reset, or why
nothing was, naming what the user has to fix: at most five keys, then how many more. It SHALL be
whole, on more lines when needed, stay visible with "More settings" closed, have a button that closes it, and be gone the next
time the panel opens. The terminal's reply to the same commands may say more.

#### Scenario: A refused save
- **WHEN** `ominous.json` sets `leadSeconds` to 9999 and the user saves from the panel
- **THEN** the panel shows that nothing was written and that `leadSeconds` must be fixed first

#### Scenario: Many refused keys
- **WHEN** `ominous.json` holds seven refused keys under `themes` and the user saves from the panel
- **THEN** the text names five of them and says "and 2 more", whole

#### Scenario: A save that worked
- **WHEN** "Card appears" was set from the panel and the user saves
- **THEN** the panel shows, whole on one line, that the settings are saved in `ominous.json`

#### Scenario: Closing the result
- **WHEN** the user closes the text of a refused save with its button
- **THEN** the text goes, the line about the config file stays, and the keyboard still works in the panel

### Requirement: Panel header
The panel SHALL open with a header that holds the icon, the name "Ominous" and the start time of the
next meeting that alerts, or a line saying that none is ahead. When none is ahead and there is
neither the `omacal` command nor a calendar file, that line SHALL say "OmaCal not found", and under
it what to do, as plain text, never a link or an install command. The header SHALL never show a
meeting's title, place, calendar or link.

#### Scenario: No meeting ahead
- **WHEN** the panel is ready, the last agenda read did not end with exit code 127 (command not found), and no meeting in the agenda will alert
- **THEN** the header shows the icon, "Ominous" and a line saying no meeting is ahead

#### Scenario: OmaCal missing
- **WHEN** the panel is ready, the `omacal` command is not on the PATH, so the last agenda read could not run it, there is no calendar file, and no meeting read earlier will alert
- **THEN** the header line and the icon's tooltip say "OmaCal not found", and under the line the panel says that no alert comes until OmaCal is installed from omacal.app or a calendar export is saved as `~/.config/omarchy/ominous.ics`

#### Scenario: OmaCal missing and a calendar file
- **WHEN** the `omacal` command is not on the PATH and the calendar file holds no meeting that will alert
- **THEN** the header line says no meeting is ahead, not "OmaCal not found"

#### Scenario: OmaCal installed afterwards
- **WHEN** OmaCal is installed while the panel says "OmaCal not found"
- **THEN** after the next agenda read that works, the line shows the next meeting's time or that none is ahead, and the header line has no hover tip

#### Scenario: OmaCal missing during start
- **WHEN** the last agenda read could not run `omacal` and the service is not ready yet
- **THEN** the header says Ominous is starting, and the header line has no hover tip

#### Scenario: Meetings read before OmaCal went missing
- **WHEN** the `omacal` command disappears, there is no calendar file, and a meeting read before still alerts
- **THEN** the header still shows that meeting's start time

### Requirement: The line about the config file
Under the header, the panel SHALL show one short text, whole, only while something that
"Save to config file" would move into `ominous.json` is set outside it: a value set from the panel,
or the mode or a theme saved by the card, the panel or `theme`. It SHALL say that these settings are
not in `ominous.json` yet and where to save them; its tooltip SHALL say that they win over the file
until then. With nothing to save, the line SHALL NOT show.

#### Scenario: Reading the panel
- **WHEN** "Card appears" was set from the panel
- **THEN** under the header the panel says that settings are not in `ominous.json` yet, to save in "More settings", and the tooltip says that they win over the file until saved

#### Scenario: Nothing to save
- **WHEN** every setting, the mode and the themes come from `ominous.json` or the defaults
- **THEN** no line about the config file shows

### Requirement: The calendar file in the header
While the calendar file is the source, the header SHALL show right under its line, before the line
about the config file, a caption with the age of the file's last change, taken as its export, in
calendar days ("Calendar file, 3 days old"), or the error of a failed read and what to do about it.
Hovering the line SHALL give the same age in a sentence ("From your calendar file, exported 3 days
ago"). While OmaCal is the source, the header SHALL show neither.

#### Scenario: Exported today or yesterday
- **WHEN** the calendar file last changed today, or yesterday
- **THEN** the caption says "Calendar file, from today", or "Calendar file, 1 day old", and the line's tooltip "From your calendar file, exported today", or "exported 1 day ago"

#### Scenario: A file that cannot be read
- **WHEN** the calendar file is the source and its last read was refused as unreadable
- **THEN** the caption says "Calendar file unreadable: export it again"

#### Scenario: Exported three days ago
- **WHEN** the calendar file is the source and was last changed three calendar days ago
- **THEN** the header shows the next meeting's time or "No meeting ahead", and under it "Calendar file, 3 days old"

#### Scenario: A file too large
- **WHEN** the calendar file is the source and its last read was refused as too large
- **THEN** the caption says "Calendar file too large: export fewer meetings", and the line still shows the next meeting read before

#### Scenario: OmaCal in use
- **WHEN** OmaCal is the source and a calendar file exists
- **THEN** the header has no caption and the line has no hover tip, as before

## ADDED Requirements

### Requirement: Closing the panel with Esc
`Esc` SHALL close the panel as a second click on the icon does, whatever control has the keyboard; a
demo's panel closes too, which ends the demo. While a menu or a confirmation is open, `Esc` SHALL
close only that and leave the panel open.

#### Scenario: Nothing else open
- **WHEN** the panel is open, with no menu and no confirmation, and the user presses `Esc`
- **THEN** the panel closes

#### Scenario: After a change
- **WHEN** a control has the keyboard, its row is built again after a change, and the user presses `Esc`
- **THEN** the panel closes

#### Scenario: A confirmation open
- **WHEN** "Save to config file" asks for confirmation and the user presses `Esc` twice
- **THEN** the first press cancels the confirmation and nothing is saved, and the second closes the panel

#### Scenario: A menu open
- **WHEN** the Calendars menu is open and the user presses `Esc`
- **THEN** the menu closes and the panel stays open

### Requirement: Answering a confirmation with the keyboard
The confirmations of "Save to config file" and "Reset settings" SHALL be answered with the keyboard
too: the arrows or `Tab` choose, `Enter` answers. Each SHALL open with Cancel selected, and a held
key SHALL not answer it, so the `Enter` that asked never runs the command. While one is open, no key
SHALL reach the panel under it; after it, the button that asked SHALL still have the keyboard.

#### Scenario: Confirming
- **WHEN** the user presses `Enter` on "Reset settings", then the right arrow and `Enter`
- **THEN** the settings are reset, once

#### Scenario: Enter twice
- **WHEN** the user presses `Enter` twice on "Reset settings"
- **THEN** the confirmation opens and is cancelled, and nothing is reset

#### Scenario: Enter held
- **WHEN** the user holds `Enter` on "Reset settings" for a second
- **THEN** the confirmation stays open and nothing is reset
