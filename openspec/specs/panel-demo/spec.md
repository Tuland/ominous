# panel-demo Specification

## Purpose

Defines the `demo` command, which shows the bar panel with synthetic data and a chosen look for
a bounded time, so the panel can be captured for the docs without any of the user's data.

## Requirements

### Requirement: Starting a demo for a bounded time
The `demo` IPC command SHALL take a scene name and a whole number of seconds from 1 to 60, as
`demo "<scene> <seconds> [lang=<code>]"`, and run that scene for that long. `demo 0` SHALL end a demo at
once. Any other argument SHALL be refused with a message naming the scenes, and SHALL leave a
running demo as it is. A new `demo` SHALL replace the scene, the time left and the language.

#### Scenario: A demo
- **WHEN** the user runs `omarchy-shell ominous demo "more 30"`
- **THEN** the command prints `ok`, and `status` shows `demoScene` "more" and `demoSeconds` 30 or a little less

#### Scenario: Ended early
- **WHEN** a demo runs and the user runs `omarchy-shell ominous demo 0`
- **THEN** the demo ends, and `status` shows `demoSeconds` 0 and the user's own settings again

#### Scenario: Replaced
- **WHEN** `demo "basic 60"` runs and the user runs `demo "strategy 20"`
- **THEN** `status` shows `demoScene` "strategy" and `demoSeconds` 20 or a little less

#### Scenario: Refused arguments
- **WHEN** the user runs `demo` with `"party 30"`, `"more 61"`, `"more 0"`, `"more 1.5"`, `"more"`, `abc` or nothing
- **THEN** the command prints why it refused and the scenes it knows, and a demo already running keeps its scene and time

#### Scenario: The same scene in another language
- **WHEN** `demo "more 60 lang=it"` runs and the user runs `demo "more 60 lang=en"`
- **THEN** the open panel is in English

#### Scenario: A language refused
- **WHEN** `demo "more 60 lang=it"` runs and the user runs `demo "more 20 lang=xx"`
- **THEN** the command names the codes it takes, and the demo keeps its scene, its time and its Italian

### Requirement: The scenes
There SHALL be exactly five scenes, all in playful mode with the defaults unless named:
- `basic`: the character `marine`, "More settings" closed;
- `more`: as `basic`, with "More settings" open;
- `strategy`: the strategy `shuffle`, `boss` left out of the pool, the next character `shiba`,
  "More settings" open;
- `changed`: as `basic`, with "Card appears" 120 s, "Calendars" set to `work@example.com` and
  "Veil" 80%, all three set from the panel, and "More settings" closed;
- `file`: as `basic`, with the calendar file as the source.

#### Scenario: Each scene's look
- **WHEN** a demo runs each scene in turn
- **THEN** the panel shows: for `basic`, from its top, only the always-visible rows; for `more`, from "More settings", the hidden rows and the three action buttons; for `strategy`, from the "Character" section, the strategy `shuffle`, the next character `shiba` and, under "More settings", "Picked from" 2 of 3; for `changed`, from its top, a Reset on "Card appears" and "Calendars" and the "More settings" hint; for `file`, from its top, the caption "Calendar file, 3 days old" and the Calendars row with "All calendars" and `work@example.com`

### Requirement: Each scene's view
Each scene SHALL name what is at the top of the panel's view: the panel's own top, "More
settings", or the section of one of its rows. The view SHALL scroll there as far as the content
allows, never by a number of pixels. The panel SHALL keep its own height and its own cues for
more content (the scroll bar, the fade at the bottom).

#### Scenario: A section at the top
- **WHEN** a demo of the scene `strategy` runs
- **THEN** the panel's view starts at the "Character" section, and the scroll bar shows that the panel goes on above and below

#### Scenario: Not enough below
- **WHEN** a scene's top is so far down that the content below it is shorter than the view
- **THEN** the view scrolls only to the end of the content

### Requirement: A demo ends by itself
A demo SHALL end when its time is up without any further command, even while a hold runs, and
SHALL NOT outlive the shell: after a shell restart no demo is running. A demo SHALL NOT be
written to any file.

#### Scenario: Time up
- **WHEN** the user runs `demo "basic 2"` and nothing else
- **THEN** `status` shows `demoSeconds` 0 seven seconds later

#### Scenario: During a hold
- **WHEN** the user runs `hold 60` and then `demo "basic 2"`
- **THEN** `status` shows `demoSeconds` 0 seven seconds later, and `holdSeconds` still above 0

#### Scenario: Shell restart
- **WHEN** a demo runs and the shell restarts
- **THEN** `status` shows `demoSeconds` 0

### Requirement: Synthetic data during a demo
While a demo runs, `status` and the panel SHALL show only values fixed by the scene, never read
from `ominous.json`, the state files, OmaCal, the calendar file or the user's themes: calendars
`work@example.com` and `Personal`, the built-in join hosts, the shipped characters only, the file
layer empty, a next start 30 minutes after the demo began (at most 23:59 that day), and no reply
line; in the `file` scene, the calendar file as the source, named `work@example.com` and changed
three days before the demo began. This status SHALL stand in for the user's wherever `bar-panel`
and `configuration` say what the panel and `status` show.

#### Scenario: Real data stays out
- **WHEN** the user's config names a calendar and a join host of their own, and a demo runs
- **THEN** `status` shows neither, and lists only the fixed calendars, the built-in hosts and the shipped characters

#### Scenario: The user's own source stays out
- **WHEN** OmaCal is the user's source and a demo runs the `file` scene
- **THEN** `status` and the panel show the calendar file as the source, with the fixed name and age, and no real meeting

#### Scenario: Back to real data
- **WHEN** the demo ends
- **THEN** `status` shows the user's own settings again

### Requirement: The run's own fields stay real
During a demo, `status` SHALL keep `ready` and `holdSeconds` real, and SHALL show `demoScene`,
`demoSeconds` and `demoPanel`. Outside a demo `demoScene` SHALL be empty, `demoSeconds` 0 and
`demoPanel` null.

#### Scenario: A hold and a demo together
- **WHEN** the user runs `hold 60` and then `demo "basic 30"`
- **THEN** `status` shows `holdSeconds` close to 60 and `demoSeconds` close to 30

#### Scenario: Outside a demo
- **WHEN** no demo runs
- **THEN** `status` shows `demoScene` empty, `demoSeconds` 0 and `demoPanel` null

### Requirement: The panel opens for a demo
When a demo starts, the bar widget on the focused monitor SHALL open its panel, or take over its
panel already open, close any open menu in it, clear its typed text, and show the scene's look.
When the demo ends, it SHALL close that panel. When that panel closes before the demo ends (a
click elsewhere, or the shell closing every panel, such as with Omarchy's Close all windows), the
demo SHALL end. A bar without a direct link to the service SHALL NOT open the panel for a demo.

#### Scenario: Opened and closed
- **WHEN** the panel is closed and the user runs `demo "more 10"`
- **THEN** the panel opens on the focused monitor with "More settings" open, and closes about 10 seconds later

#### Scenario: Already open
- **WHEN** the user has the panel open with the Calendars menu open and runs `demo "strategy 10"`
- **THEN** the menu closes, the panel shows the strategy scene, and the panel closes when the demo ends

#### Scenario: Closed by the user
- **WHEN** a demo runs and the user clicks outside its panel
- **THEN** the panel closes and `status` shows `demoSeconds` 0

#### Scenario: Closed by the shell
- **WHEN** a demo runs and the user runs Omarchy's Close all windows (Omarchy 4.6.2 or later)
- **THEN** the panel closes and `status` shows `demoSeconds` 0

### Requirement: The panel's place in status
While the panel is open for a demo, `status` SHALL show `demoPanel` with the monitor's name and
the panel card's rectangle (`x`, `y`, `width`, `height`) and corner `radius`, in the pixels of a
capture of that monitor, scale included. Until the panel is open, and on a bar that cannot open it, `demoPanel`
SHALL be null.

#### Scenario: Rectangle reported
- **WHEN** a demo runs and its panel is open
- **THEN** `status` shows `demoPanel` with the focused monitor's name and a rectangle inside that monitor's capture

#### Scenario: Panel gone
- **WHEN** the demo ends
- **THEN** `demoPanel` is null

### Requirement: No change during a demo
While a demo runs, every command that changes a setting or a file, opens a card or reads OmaCal
(`set`, `reset`, `save`, `mode`, `theme`, `pin`, `exclude`, `include`, `adopt`, `test`,
`preview`, `calendars`) SHALL be refused with a line saying a demo is running, from the panel
and from a terminal alike, and SHALL change nothing. `status`, `hold`, `demo` and the commands
that only print SHALL work as usual.

#### Scenario: A click in the demo
- **WHEN** a demo runs and the user changes "Card appears" in the panel
- **THEN** the panel keeps showing the scene's value, and after the demo `ominous.json`, `overrides.json` and the setting in use are unchanged

#### Scenario: A terminal command
- **WHEN** a demo runs and the user runs `omarchy-shell ominous set "leadSeconds 120"`
- **THEN** the command prints that a demo is running, and after the demo `leadSeconds` is what it was
