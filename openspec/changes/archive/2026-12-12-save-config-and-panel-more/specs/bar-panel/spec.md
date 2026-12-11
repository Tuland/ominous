# Spec Delta

## MODIFIED Requirements

### Requirement: Panel sections in a fixed order
Below the header the panel SHALL show four sections, in this order: Meetings, Character, Timing
and Card. Each section SHALL show only its always-visible rows, and a section with none SHALL
show nothing. A "More settings" expander SHALL follow them, and then two buttons: "Test card"
and "Open config".

#### Scenario: Order on screen
- **WHEN** the panel opens
- **THEN** from top to bottom it shows the header, the line about the config file, Meetings, Character, Timing, "More settings", and the buttons "Test card" and "Open config"

### Requirement: Card section
The Card section SHALL hold "Veil" (`dim`) and "Back from another monitor at start"
(`returnWhenStarted`). "Back from another monitor at start" SHALL have a tooltip that explains
it. Veil SHALL offer "Theme" (the theme's own veil) or an opacity from 0 to 100 %. Choosing
"Theme" SHALL be a choice of its own, which wins over a `dim` in `ominous.json`.

#### Scenario: Veil from the theme
- **WHEN** `ominous.json` sets `dim` to 0.4 and the user chooses "Theme" for Veil
- **THEN** the next card uses the theme's own veil

#### Scenario: Veil as a percentage
- **WHEN** the user sets Veil to 70 %
- **THEN** the next card's veil has opacity 0.7

### Requirement: Open config button
"Open config" SHALL open `~/.config/omarchy/ominous.json` in the user's editor, through the
desktop's own launcher. A file that does not exist yet SHALL open in the editor as a new file.
The button itself SHALL NOT write the file.

#### Scenario: Editing the file by hand
- **WHEN** the user presses "Open config" and saves a change to `ominous.json`
- **THEN** the panel shows the new values once the file is saved

## ADDED Requirements

### Requirement: Always-visible rows
These rows SHALL always be visible: "Only meetings with a link" and "Calendars" in Meetings;
the mode, the playful choice and, with a strategy, the next character in Character; "Card
appears" in Timing. Every other row SHALL be visible only while "More settings" is open.

#### Scenario: A closed panel
- **WHEN** the panel opens with "More settings" closed and the playful choice is `shuffle`
- **THEN** it shows "Only meetings with a link", "Calendars", the mode, the playful choice, the next character and "Card appears", and no other setting row

### Requirement: More settings
"More settings" SHALL open and close with one click or key. Open, it SHALL show the hidden rows
under their section titles, in the sections' order, then the buttons "Save to config file",
"Reset settings" and "Terminal commands". It SHALL start closed each time the panel opens.
Keyboard navigation SHALL skip the rows it hides.

#### Scenario: Reaching the veil
- **WHEN** the user opens the panel and clicks "More settings"
- **THEN** "Veil" shows under the title Card, and one click reached it

#### Scenario: Keyboard on a closed panel
- **WHEN** "More settings" is closed and the user moves through the panel with the keyboard
- **THEN** the focus never lands on a hidden row

### Requirement: Hint on More settings
While "More settings" is closed, it SHALL show a short hint when a hidden row holds a value set
from the panel, or when the character pool has an exclusion. With neither, it SHALL show no
hint.

#### Scenario: A hidden value from the panel
- **WHEN** "Turns tense" was set from the panel and "More settings" is closed
- **THEN** "More settings" shows a hint that some hidden settings were changed here

#### Scenario: Nothing hidden changed
- **WHEN** every hidden row comes from `ominous.json` or the default and the pool has no exclusion
- **THEN** "More settings" shows no hint

### Requirement: The line about the config file
Under the header, the panel SHALL show one fixed line saying that the choices made in the panel
win over `ominous.json` until they are saved to it.

#### Scenario: Reading the panel
- **WHEN** the panel opens
- **THEN** under the header one line says that panel choices cover the file until they are saved

### Requirement: Save to config file button
"Save to config file" SHALL ask for confirmation, then do what the `save` command does. The
confirmation SHALL say: the old file is kept as `ominous.json.bak`, the only copy of its
comments, replaced by the next save; a file open in an editor must be closed without saving; the
mode chosen on the card moves into the file and stays in use; the character pool stays in the
panel.

#### Scenario: Saving
- **WHEN** the user presses "Save to config file" and confirms
- **THEN** the panel's choices are in `ominous.json`, no row offers Reset, and the next card is the same as before

#### Scenario: Cancelling
- **WHEN** the user presses "Save to config file" and cancels, with `Esc` or the button
- **THEN** no file changes, and the panel stays open

### Requirement: The panel shows what save and reset did
After "Save to config file" or "Reset settings", the panel SHALL show the command's reply as one
line of plain text under the line about the config file: what was saved or reset, or why
nothing was. It SHALL stay visible with "More settings" closed, be the same reply on both paths
to the service, and be gone the next time the panel opens.

#### Scenario: A refused save
- **WHEN** `ominous.json` sets `leadSeconds` to 9999 and the user saves from the panel
- **THEN** the panel shows that nothing was written and that `leadSeconds` must be fixed first

### Requirement: Reset settings button
"Reset settings" SHALL ask for confirmation, then do what `reset "all"` does. The confirmation
SHALL say that the mode chosen on the card goes back to the file's, and that the character pool
stays.

#### Scenario: Resetting everything
- **WHEN** the user presses "Reset settings" and confirms
- **THEN** every row shows the value of `ominous.json` or the default, and no row offers Reset

### Requirement: Terminal commands button
"Terminal commands" SHALL open Omarchy's floating terminal on `omarchy-shell ominous help`, and
leave a shell open in it to try the commands.

#### Scenario: Learning the commands
- **WHEN** the user presses "Terminal commands"
- **THEN** a floating terminal shows the cheat sheet of Ominous commands, and below it a prompt where the user can run them

### Requirement: The help command
`omarchy-shell ominous help` SHALL print a fixed cheat sheet: the commands a user needs, one per
line with what it does. It SHALL read no meeting and no file, and SHALL change nothing. Every
command it names SHALL exist.

#### Scenario: Asking for help
- **WHEN** the user runs `omarchy-shell ominous help`
- **THEN** the reply lists `status`, `config`, `save`, `mode`, `theme`, `set`, `reset` and `test`, each with one line, and no meeting title

### Requirement: Tooltips on action buttons
Every action button of the panel ("More settings", "Save to config file", "Reset settings",
"Terminal commands", "Test card", "Open config", a row's Reset) SHALL have a tooltip that says
what it does, wrapped to a few lines and kept inside the panel. The "Test card" tooltip SHALL say
that its meeting is always one minute away, so "Card appears" does not apply to it.

#### Scenario: Hovering Test card
- **WHEN** the pointer rests on "Test card"
- **THEN** a tooltip says the test meeting is one minute away and "Card appears" is for real meetings

### Requirement: Picked from
With a strategy, the pool SHALL show as "Picked from" with how many characters are in play out of
how many, and a menu of ticks: a tick keeps a character in, no tick leaves it out. The ticks SHALL
apply as the menu closes; fewer than two ticks SHALL apply nothing and show the pool in use again.
The row SHALL stay one line however many characters there are.

#### Scenario: Leaving one out
- **WHEN** the pool holds boss, marine and shiba and the user unticks boss and closes the menu
- **THEN** "Picked from" reads 2 / 3, and `omarchy-shell ominous excluded` lists boss

#### Scenario: Unticking too many
- **WHEN** the pool holds two characters and the user unticks one and closes the menu
- **THEN** nothing is excluded and both are ticked again

### Requirement: The panel fits the screen
The open panel SHALL stop growing at a set height and scroll past it, with a visible scroll bar
beside the rows, never over them. Opening "More settings" SHALL scroll it to the top. A
confirmation SHALL appear in the part of the panel on screen.

#### Scenario: A small screen
- **WHEN** the panel with "More settings" open is taller than the screen allows
- **THEN** the rows scroll, the scroll bar shows, and "Save to config file" asks in the visible part
