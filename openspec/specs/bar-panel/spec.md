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
The panel SHALL open with a header that holds the icon, the name "Ominous" and the start time
of the next meeting that alerts, or a line saying that none is ahead. The header SHALL never
show a meeting's title, place, calendar or link.

#### Scenario: No meeting ahead
- **WHEN** no meeting in the agenda will alert
- **THEN** the header shows the icon, "Ominous" and a line saying no meeting is ahead

### Requirement: Panel sections in a fixed order
Below the header the panel SHALL show four sections, in this order: Meetings, Character, Timing
and Card. Two buttons SHALL follow them: "Test card" and "Open config".

#### Scenario: Order on screen
- **WHEN** the panel opens
- **THEN** from top to bottom it shows the header, Meetings, Character, Timing, Card, and the buttons "Test card" and "Open config"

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
- **THEN** the row shows "All calendars", a note "Set here; Reset gives 1 / N", and Reset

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
- "Full tense intro" (`fullTenseIntro`), with a tooltip that explains it.

#### Scenario: Changing when the card appears
- **WHEN** the user sets "Card appears" to 90
- **THEN** the next card appears 90 seconds before its meeting

### Requirement: Card section
The Card section SHALL hold "Veil" (`dim`) and "Come back when it starts" (`returnWhenStarted`).
"Come back when it starts" SHALL have a tooltip that explains it. Veil SHALL offer "Theme" (the
theme's own veil) or an opacity from 0 to 100 %. Choosing "Theme" SHALL be a choice of its own,
which wins over a `dim` in `ominous.json`.

#### Scenario: Veil from the theme
- **WHEN** `ominous.json` sets `dim` to 0.4 and the user chooses "Theme" for Veil
- **THEN** the next card uses the theme's own veil

#### Scenario: Veil as a percentage
- **WHEN** the user sets Veil to 70 %
- **THEN** the next card's veil has opacity 0.7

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
desktop's own launcher. Ominous SHALL NOT write the file itself. A file that does not exist
yet SHALL open in the editor as a new file.

#### Scenario: Editing the file by hand
- **WHEN** the user presses "Open config" and saves a change to `ominous.json`
- **THEN** the panel shows the new values once the file is saved

### Requirement: Panel without a direct link to the service
When the bar cannot reach the service object, the panel SHALL work through the same `ominous`
IPC commands a terminal uses. This happens, for example, on a bar that replaces Omarchy's own.
What the panel shows and does SHALL be the same either way.

#### Scenario: Replacement bar
- **WHEN** the shell gives the widget no service object and the user changes "Card appears"
- **THEN** the change is made through the `set` command, and `status` shows it with the source `panel`

### Requirement: Panel before the service is ready
Until the service has read its files, the panel SHALL show that Ominous is starting, and SHALL
offer no control that changes a setting.

#### Scenario: Opening during start
- **WHEN** the user opens the panel right after a shell restart, before the service is ready
- **THEN** the panel says Ominous is starting, and no setting can be changed until it is ready
