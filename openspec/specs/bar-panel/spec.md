# bar-panel Specification

## Purpose

Gives Ominous a place on the desktop: an icon in the Omarchy bar and a settings panel behind it.
The panel shows the next meeting time and changes the main settings without editing
`ominous.json`.

## Requirements

### Requirement: Bar icon
Ominous SHALL offer a bar widget whose icon is the Nerd Font glyph `md-bomb` (U+F0691). The
glyph SHALL be the same in every state. A click SHALL open the settings panel, and a second
click SHALL close it. The tooltip SHALL read "Ominous", followed by the start time of the next
meeting that alerts when there is one, as the card shows times: `HH:mm` today, the weekday
first on another day. It SHALL never show a meeting title.

#### Scenario: Opening the panel
- **WHEN** the icon is on the bar and the user clicks it
- **THEN** the settings panel opens under it, and a second click closes it

#### Scenario: Tooltip with a meeting ahead
- **WHEN** the next meeting that alerts starts today at 14:30 and the user hovers the icon
- **THEN** the tooltip reads "Ominous" and 14:30, and no meeting title

#### Scenario: Tooltip for a later day
- **WHEN** the next meeting that alerts starts tomorrow, a Wednesday, at 09:00
- **THEN** the tooltip reads "Ominous" and "Wed 09:00"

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

### Requirement: Panel sections in a fixed order
Below the header the panel SHALL show four sections, in this order: Meetings, Character, Timing
and Card. Each section SHALL show only its always-visible rows, and a section with none SHALL
show nothing. A "More settings" expander SHALL follow them, and then two buttons: "Test card"
and "Open config".

#### Scenario: Order on screen
- **WHEN** the panel opens
- **THEN** from top to bottom it shows the header, the line about the config file when there is something to save, Meetings, Character, Timing, "More settings", and the buttons "Test card" and "Open config"

### Requirement: Meetings section
The Meetings section SHALL hold "Only meetings with a link" (`onlyWithLink`), "Calendars" and
"Join hosts", all of which the user can change. Each list SHALL take one line in the panel; its
entries SHALL be chosen in a scrolling menu with a checkbox per entry, so the panel keeps its
height however long the list is.

#### Scenario: Editing the filter
- **WHEN** the user turns on "Only meetings with a link"
- **THEN** from the next alert on, only meetings with a join link alert, and `ominous.json` is unchanged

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

### Requirement: Character section
The Character section SHALL let the user choose the mode (professional or playful) and the
playful theme or strategy. With a strategy it SHALL also show the next character, with a way to
pin another one, and each character of the pool, with a way to exclude it or include it again.
The professional theme SHALL NOT be offered as a playful choice.

#### Scenario: Choosing a strategy
- **WHEN** the user picks "shuffle" as the playful choice
- **THEN** the section shows the next character and the pool, and `omarchy-shell ominous status` reports `shuffle`

#### Scenario: A fixed character
- **WHEN** the user picks `shiba` as the playful choice
- **THEN** the section shows neither the next character nor the pool

#### Scenario: Excluding down to two
- **WHEN** the pool holds two characters
- **THEN** neither can be excluded from the panel, as with the `exclude` command

### Requirement: Playful choice in two groups
The playful choices SHALL come in two groups, "Characters" and "Strategies". A switch SHALL pick
the group, and a menu SHALL list that group's choices, so the panel keeps its size however many
themes there are.

#### Scenario: Switching group
- **WHEN** the playful choice is `shiba` and the user switches to "Strategies"
- **THEN** the menu lists `shuffle` and `daily`, and nothing changes until the user picks one

### Requirement: Timing section
The Timing section SHALL hold:
- "Card appears" (`leadSeconds`), as seconds before the start, from 0 to 3600;
- "Turns tense" (`tenseSeconds`), as seconds before the start, from 0 to 3600, where 0 means never;
- "Full tense animation" (`fullTenseIntro`), with a tooltip that explains it.

#### Scenario: Changing when the card appears
- **WHEN** the user sets "Card appears" to 90
- **THEN** the next card appears 90 seconds before its meeting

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

### Requirement: Settings apply from the next alert
A setting changed in the panel SHALL take effect from the next card that opens. A card already
on screen SHALL keep its timing and veil, and SHALL take the mode and the join hosts in use at the
next agenda read.

#### Scenario: A card on screen
- **WHEN** a card is open and the user changes "Turns tense" in the panel
- **THEN** that card keeps its tense time, and the next card uses the new value

### Requirement: Resetting a setting from the panel
A row whose value was set from the panel SHALL show that it was, and SHALL offer a reset. The
reset SHALL return the row to the value of `ominous.json`, or to the default when the file does
not set the key. Rows whose value comes from the file or from the default SHALL offer no reset.

#### Scenario: Back to the file's value
- **WHEN** `ominous.json` sets `leadSeconds` to 120, the panel set it to 30, and the user resets the row
- **THEN** the row shows 120 and the next card appears 120 seconds before its meeting

### Requirement: Test card button
"Test card" SHALL do what `omarchy-shell ominous test` does: a synthetic meeting one minute
away, with the next character, which it does not use up. When the service is not ready, the
button SHALL say so instead of opening a card.

#### Scenario: Trying the card
- **WHEN** the user presses "Test card"
- **THEN** a test card opens on the focused monitor, and the next character is unchanged

### Requirement: Open config button
"Open config" SHALL open `~/.config/omarchy/ominous.json` in the user's editor, through the
desktop's own launcher. A file that does not exist yet SHALL open in the editor as a new file.
The button itself SHALL NOT write the file.

#### Scenario: Editing the file by hand
- **WHEN** the user presses "Open config" and saves a change to `ominous.json`
- **THEN** the panel shows the new values once the file is saved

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

### Requirement: Panel before the service is ready
Until the service has read its files, the panel SHALL show that Ominous is starting, and SHALL
offer no control that changes a setting.

#### Scenario: Opening during start
- **WHEN** the user opens the panel right after a shell restart, before the service is ready
- **THEN** the panel says Ominous is starting, and no setting can be changed until it is ready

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

### Requirement: Calendars while the calendar file is the source
While the calendar file is the source, the Calendars row SHALL show "All calendars", SHALL offer
neither "All", "Choose" nor its Reset, and SHALL show the calendar file's calendar name, when the
file gives one, as plain text that cannot be ticked. OmaCal's calendars SHALL NOT be listed. When
`calendars` is not empty, the row SHALL say "Your OmaCal calendar choice is kept". The panel SHALL
NOT change `calendars` from this row.

#### Scenario: The calendar file's calendar
- **WHEN** the calendar file is the source, names its calendar `work@example.com`, and `calendars` is empty
- **THEN** the row shows "All calendars" and `work@example.com`, with no menu and no tick

#### Scenario: An OmaCal choice kept
- **WHEN** the calendar file is the source and `calendars` lists `Personal`
- **THEN** the row shows "All calendars" and "Your OmaCal calendar choice is kept", and `status` still lists `Personal` in `calendars`

#### Scenario: Saved with an OmaCal choice
- **WHEN** the calendar file is the source, `calendars` was set from the panel to `Personal`, and the user presses "Save to config file"
- **THEN** `ominous.json` gets `calendars` `["Personal"]`, as the saved settings are the ones in use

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

### Requirement: A control named in a sentence
When a text of the panel names a button or a setting of the panel, the name SHALL be in the
quotation marks of the language and SHALL be the control's own label, letter by letter.

#### Scenario: Where to save
- **WHEN** Omarchy's language is English and a setting was changed in the panel
- **THEN** the line under the header says to open “More settings”, the label of that button, to save them

#### Scenario: A label is reworded
- **WHEN** the Italian label of Reset changes
- **THEN** every Italian text that names it shows the new label
