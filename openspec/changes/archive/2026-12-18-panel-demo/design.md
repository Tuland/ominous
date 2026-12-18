# Design

## Context

See proposal.md for why. The relevant state today:

- `hold` is the model: `holdUntilMs` in memory (`Service.qml`), checked by the shared 5 s timer
  in `tick()`, parsed by `Logic.holdCommand` (digits only, 0 to 60, fixed error text), reported
  by `Logic.holdLeft` (rounded up) as `holdSeconds`. Nothing is written to a file.
- The panel draws `Logic.panelModel(status)`. With a direct link (`shell.serviceFor`) the bar
  widget reads `service.statusObject()`; without one it runs `omarchy-shell ominous status`,
  re-read every 5 s while the panel is open. Both paths give the same object.
- What the panel shows that can be personal: `nextStart` (header and tooltip), calendars
  (`config.calendars`, `calendarList`, `fileValues.calendars`), join hosts (the config and the
  three difference keys), character names and emoji (custom themes), `sources` (which rows were
  changed) and `reply` (what a save or reset did).
- The panel's look lives in `SettingsPanel.qml` (`moreOpen`, `confirming`, `reply`,
  `playfulKind`, `calendarsChoose`, the menus) and `BarWidget.qml` (`panelOpen`, the scroll).
  `forget()` resets them each time the panel opens. Nothing from the service drives them today.
- The shell's `summon`/`toggle` reach a bar widget only for plugins without the `overlay` kind,
  and only widgets with `open()`, `close()` and `opened`. Ominous has the overlay kind, so
  `summon` reaches `Alert.qml`, which `tools/shoot-card.sh` relies on. No command opens the
  panel today.
- The panel is drawn inside `KeyboardPanel`, a transparent full-monitor layer
  (`omarchy-keyboard-panel`, shared by every built-in panel). Its card rectangle is not exposed.
  `shoot-card.sh` crops by trimming against an opaque veil; the panel has none.

## Goals / Non-Goals

**Goals:**
- Every decision of the demo in `Logic.js` with unit tests: the command, the scenes, the
  synthetic status, the time left.
- One source of truth: the service owns the demo; the widget only follows it.
- Shots with no personal data by construction, not by cropping or blurring.

**Non-Goals:**
- Demos on a bar without a direct link to the service (see decision 4).
- Scenes for the save and reset confirmations or the reply line: the docs describe them in
  words. A scene can be added later in `Logic.js` alone.
- Open menus (Calendars, Join hosts, Picked from) in a scene: they belong to the shell's
  `MultiSelect`, and their content is shown by the rows' counts.
- Shooting the bar icon with the panel: the bar holds the user's other widgets and clock.

## Decisions

### 1. The command, modelled on `hold`

`Logic.demoCommand(spec)` accepts `0` or `"<scene> <seconds>"`: a scene from `DEMO_SCENES` and
1 to 60 whole seconds (`/^[0-9]{1,2}$/`), else a fixed error that lists the scenes. The service
keeps `demoScene`, `demoStartMs` and `demoUntilMs` in memory. `tick()` ends a demo whose time is
up at its very top, before the hold's early return: a demo must end on time while the script's
hold runs. The time left reuses `Logic.holdLeft`. Both arguments are required, as for `hold`'s
seconds: no default to remember. `demo` is not in `help`, as `hold` is not.

Alternative: a scene and no time, ended only by `demo 0`. Rejected: a script killed halfway
would leave the panel open on fake data, and the keyboard taken, until a restart.

### 2. The synthetic status replaces `statusObject()` while a demo runs

`Logic.demoStatus(scene, run)` builds a whole status object from fixed values and the scene;
`run` carries only the fields that describe the run (`ready`, `holdSeconds`, `demoStartMs`, the
time left, `demoPanel`). It takes nothing else, so no real value can reach it. `statusObject()`
returns it while a demo runs, so the `status` IPC, the direct panel and the IPC panel all see
the same thing. The bar widget's `status` binding reads the service's `demoScene`, so it is
computed again when a demo starts and ends.

Fixed values: the scenes of the spec; the shipped characters `marine`, `shiba`, `boss` with
their emoji; calendars `work@example.com` and `Personal` in OmaCal's list; the built-in join
hosts with no difference; the file layer empty; no reply. `nextStart` is `demoStartMs` plus 30
minutes, at most 23:59 of that day, so the header reads a plain time (`Logic.clockLabel` adds a
weekday only for another day) and stays the same for the whole demo.

Alternative: keep `status` real and give the panel a second, synthetic object. Rejected: two
objects to keep in step, and a `status` printed during a demo would mismatch the panel being
shot. `demoScene` and `demoSeconds` in the object make a demo status impossible to mistake.

### 3. The scene's look travels in the status

Each scene in `DEMO_SCENES` holds its synthetic differences and a `look`: `moreOpen` (true for
`more` and `strategy`: "Picked from" is a hidden row, so `strategy` needs "More settings" open
to show it) and `top`, what the view shows at its top: `""` for the panel's own top, `"more"`
for "More settings", or a row's key for that row's section (`"mode"`: the "Character" section,
in `strategy`). With "More settings" open the panel is taller than its cap (720 px), so it
scrolls, and a capture shows only one view of it (measured in task 4.1: from the top, `more`
missed the three buttons and `strategy` missed "Picked from"). The demo
status carries `demo: { scene, look }`.

Alternatives for the view (decided with the user, 2026-12-18):
- Every scene from the panel's top: rejected, for what it hides (above).
- One anchor for every scene with "More settings" open, the place a click on it scrolls to, and
  the scenes reshuffled to fit it: rejected, what each shot shows is hard to foresee.
- A number of pixels to scroll: rejected, it breaks with the theme's font and scale and with
  every row added. A row stays right as the panel changes.
- Shots of equal height: not a goal. Each shot is the panel at its real height; a uniform grid
  is a layout choice of the docs.
- A fade at the top added to the shot, or to the panel: rejected here. The panel already fades
  at the bottom and shows its scroll bar while there is more; a fade added to the shot would
  no longer be the panel, and one in the panel is a change for every user. The model itself (`panelModel`) needs no change: a
strategy, an exclusion, panel-set rows and the "More settings" hint all come from the synthetic
status like real ones.

### 4. Opening the panel: the widget follows the service

`BarWidget.qml` looks the service up when it loads, then every 5 s until it finds it (the
service may register after the widget), and again when it opens the panel, as today. Every widget with a direct link watches the
service's `demoScene`. On a non-empty scene, the widget whose bar screen is the focused monitor
(`Hyprland.focusedMonitor.name` against the screen's name, as `Bar.qml` does) opens the panel,
or takes over the open one, without `togglePanel()` (which sends `calendars`):
- it runs `forget()`, which now also closes every menu of the panel (`MultiSelect.close()`,
  the dropdowns) and clears the host field, so nothing typed or listed before stays on screen;
- it applies the scene's `look`, scrolls so its `top` is at the top of the view (as far as the
  content allows, again whenever the content's height changes while it holds the demo), and
  marks that it holds the demo. `SettingsPanel.sectionY(key)` gives where that part sits.

On an empty scene, the holder closes the panel. When the panel closes while the widget holds
the demo (a click elsewhere: `KeyboardPanel.close()` calls the widget's `close()`), the widget
ends the demo through the service. The panel has no Escape of its own (it uses no
`PanelKeyCatcher`), and this change adds none. A widget without a direct link cannot follow: the
panel does not open, `demoPanel` stays null, and the script stops with a message.

Alternative: an `IpcHandler` in `BarWidget.qml`. Rejected: one widget per bar per monitor gives
duplicate IPC targets (the duplicate `IpcHandler` risk noted for Omarchy 4.6). Alternative: add
`open()`/`opened` so the shell's `summon` can reach the widget. Rejected: Ominous's overlay kind
routes `summon` to the card, and that routing must stay.

### 5. The panel's rectangle, reported by the widget

The visible card belongs to `KeyboardPanel`, not to the widget. Its public `cardTarget` is the
card's rectangle on the screen in logical pixels (`cardOrigin`, `contentWidth`, `drawnHeight`),
and its corners are `Style.cornerRadius`. Once the panel is open and `drawnHeight` has reached
`contentHeight`, the holder hands the rectangle, the radius and the screen's `devicePixelRatio`
to the service (`notePanelRect`). `Logic.demoPanelRect` multiplies them by the ratio and rounds
the rectangle outward into `{ monitor, x, y, width, height, radius }`; the service which shows it as `demoPanel` until the demo ends or the panel closes.
`grim -o` writes the output's buffer in physical pixels, so on a scaled monitor the logical
rectangle alone would crop the wrong area. The card still fades in (about 180 ms) after it is
laid out: the script waits after `demoPanel` appears (decision 7). Unit tests cover the scaling
(1, 1.25, 2); task 3.3 checks a real crop at scale 1, the only scale on the monitors here, since
changing a monitor's scale for a test would touch the user's session.

Alternative: capture the monitor twice, with and without the panel, and crop to the difference.
Rejected: the bar clock and any animation move between the two shots.

Checked (task 3.3, 2026-12-18): `demo "basic 10"` on HDMI-A-1 (1920x1200, scale 1) reported
`{x: 1375, y: 31, width: 380, height: 552, radius: 0}`; a `grim -o` 1 s later, cropped to it,
holds the whole card at full opacity: its 2 px border is the first and last row and column of
the crop (`srgb(125,130,217)` at x 1375 and 1754, y 31 and 582), and the pixel just outside
each side is not the card (the gap under the bar above, the desktop beside and below). The
Omarchy theme in use has square corners (`Style.cornerRadius` 0), so no corner pixel shows the
wallpaper here; the rounded mask of `shoot-panel.sh` is checked on a crop with a given radius
(task 4.1).

### 6. Refusing commands during a demo

`Logic.demoRefuses(verb)` names the commands refused while a demo runs: every command that
changes a setting or a file, opens a card or runs OmaCal (`set`, `reset`, `save`, `mode`,
`theme`, `pin`, `exclude`, `include`, `adopt`, `test`, `preview`, `calendars`). Each of those
`cmd*` functions starts with that check (`cmdDefaults` serves `defaults` and `adopt`: it checks
the verb, so `defaults` still prints) and returns "demo running: nothing changed", so the
panel (both paths) and a terminal get the same refusal from one place. `status`, `config`,
`themes`, `defaults`, `help`, `hold` and `demo` work as usual. The panel shows a reply only for
`save` and `reset "all"` (`BarWidget.shown`), so other refusals are silent there: the control
snaps back to the scene's value at the next model update.

Alternative: refuse only in `command()`, the direct panel's path. Rejected (plan review): the
IPC panel and a terminal would then change real settings while the panel shows fake ones.

### 7. `tools/shoot-panel.sh`

`tools/shoot-panel.sh <scene> <out.png>`, in the order of `shoot-card.sh`:
1. hold real alerts (the `OMINOUS_HOLD_OWNER` pattern), then refuse if the `ominous-alert`
   layer is on screen;
2. run `demo "<scene> 20"` and wait up to 5 s for `demoPanel` on the focused monitor, then
   1 s more for the fade;
3. read `demoPanel` again (it must be the same), refuse if the alert layer appeared, and
   capture that monitor with `grim -o` into a temporary folder the trap removes;
4. crop to the rectangle and make the pixels outside its rounded corners transparent
   (`radius`);
5. on any exit (a trap), run `demo 0` and end the hold, with a line on stderr at both ends like
   `shoot-card.sh`.

## Risks / Trade-offs

- [The demo panel takes the keyboard for up to 60 s] → Bounded by the demo's time; `demo 0`
  and the script's trap end it; the docs say so, as for the card.
- [A real alert during a shoot covers the panel] → The script holds real alerts while it runs.
- [The rectangle is off by the panel's border, the scale or the fade] → `cardTarget` times the
  scale, a wait for the fade, and task 3.3 checks a capture before the script relies on it.
- [A widget on a monitor that loses focus during the demo] → The widget that opened the panel
  keeps it until the demo ends; `demoPanel` keeps its monitor, and the script checks it.
- [A card of Ominous already on screen covers the panel] → A hold keeps an open card as it is;
  the script refuses when the alert layer is there, before the demo and again before `grim`.
- [Terminal commands refused for up to 60 s] → Only during a demo, with a line that says why;
  `demo 0` ends it.
- [Real data in a shot from outside the panel] → The crop is the panel's own rectangle; the
  wallpaper behind the rounded corners is made transparent.

## Migration Plan

None: a new command and a new script; no file format changes. Rollback is reverting the change.
