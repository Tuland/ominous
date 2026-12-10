# Design

## Context

Ominous is one plugin with two kinds today: `service` (`Service.qml`: agenda, timers, IPC
target `ominous`, the state files) and `overlay` (`Alert.qml`: the card). The settings come from
several places:
- `ominous.json`, read only;
- `state.json`, the mode, written by the overlay;
- `themes.json`, the `theme` choice, written by the service;
- `service.json`, the epoch, pin and exclude, written by the service with an echo guard.

`Logic.js` holds every decision, and `CONFIG_FIELDS` is the one declaration behind the
defaults, `config`, the example and the schema.

The shell (Omarchy 4.6) facts this design relies on, checked in `/usr/share/omarchy/shell`:
- A plugin with kind `bar-widget` gets its `barWidget` entry built inside the bar only once it
  is placed. `omarchy plugin add` asks for a section, and `barWidget.defaultSection` preselects
  it.
- `isBarWidgetPanelPlugin` is false when the kinds include `overlay`. So
  `omarchy-shell shell summon <id>` keeps reaching the card, and the widget owns its panel.
- A widget reaches its own service with `bar.shell.serviceFor(id)`, through `PluginShellApi`
  and scoped to its own ID. On a replacement bar that lookup can be null.
- `qs.Ui` offers `Panel`, with `manageIpc: false` so that no second IPC target appears,
  `KeyboardPanel`, `PanelSectionHeader`, `Toggle`, `NumberField`, `Dropdown`, `PanelSlider` and
  `PanelActionButton`. The text format of their internal `Text` cannot be set.

## Goals / Non-Goals

**Goals:**
- One declaration per panel row, in `Logic.js`. The QML, the glossary test and the docs read
  the labels from it.
- The panel and the IPC commands run the same service functions, so they cannot drift apart.
- The panel works both through `serviceFor` and through IPC, with the same Logic in between.

**Non-Goals:**
- Translations: Ominous is English only.
- Editing `calendars` or `joinHosts` in the panel.
- A professional-theme row, a hidden-icon option, or icon variants by state.
- Any change to the card's layout.

## Decisions

### 1. Files: `BarWidget.qml` at the top, `components/SettingsPanel.qml` below
`BarWidget.qml` is the `barWidget` entry point. It extends `BarWidget`
(`/usr/share/omarchy/shell/Ui/BarWidget.qml`) and draws the `md-bomb` glyph with
`WidgetButton`. The panel is a static `KeyboardPanel` child anchored on the button, holding
`SettingsPanel`: it is a window of its own, so its rows never land in the bar slot. No `Loader`
and no source from a string: `Loader` is a banned API here (`tests/style.test.mjs`, "APIs that
run or load from a string"), so the clock's lazy `Loader` is not copied. The entry owns the
link to the service. `components/SettingsPanel.qml`
draws the header, the sections and the buttons from a model passed in. It sends `command(verb,
spec)` and `openConfig()` signals out, so it follows the `components/` rule: properties in,
signals out.
- *Alternative:* one large `BarWidget.qml`. It would mix glue and layout, and the existing
  components are small and focused.

### 2. One model for the panel: the `status` object
`Service.qml` gains `statusObject()`, the object that `status` prints today, plus these new
fields:
- `sources`;
- `ignoredOverrides`;
- `overrides`, the keys saved from the panel;
- `characters`, a list of `{ name, emoji, source }`, the professional theme left out;
- `calendars` and `joinHosts`, already in `config`.

The `status` command returns `JSON.stringify(statusObject())`. `Logic.panelModel(status)`
turns that object into rows:
- for each row: the label, the value, the source, whether a reset is offered, the control and
  its range;
- the playful choices, with their emoji;
- the pool, with whether each character can be excluded;
- the header's next start.

With `serviceFor`, the widget binds to the service's `status` object. QML tracks the properties
that the function reads, so the binding updates on its own. Without it, the widget runs
`omarchy-shell ominous status` when the panel opens, every 5 s while it stays open, and after
each command, and it parses the reply. Both paths go through the same `panelModel`.
- *Alternative:* a dedicated `panel` IPC command. It would be a second JSON format to keep in
  step with `status`, and `status` already must never print titles.
- *Alternative:* the panel reads the state files itself. That would be a second reader of every
  file, and it would bypass the service's echo guards.

### 3. One entry for commands
The service gains `command(verb, spec): string`. It calls the same function that each IPC
handler calls: every `IpcHandler` function becomes a one-line call into a root-level function.
The panel calls `service.command(...)`. On the fallback path it starts a `Process` with
`["omarchy-shell", "ominous", verb, spec]`, an argv list that no shell parses. The verbs the
panel uses are `set`, `reset`, `mode`, `theme`, `pin`, `exclude`, `include` and `test`.
"Open config" runs `["omarchy-launch-editor", configPath]` the same way.

### 4. `overrides.json`, merged per key in Logic
The file holds `{ "leadSeconds": 90, "dim": null, ... }`, with only the keys set. These
functions are new in `Logic.js`, each with unit tests:
- `OVERRIDE_KEYS`: the six keys (decision 12 adds `calendars` and the three join-host differences).
- `parseOverrides(text)` returns `{ values, ignored }`. It runs each key through the same
  per-key checks as `checkConfig`, by building `{ [key]: value }` and checking it against
  epoch defaults. `dim: null` counts as present.
- `withOverrides(cfg, values)` returns a new config. A key in `values` replaces the file's
  value, whatever the file holds.
- `setCommand(spec, values)` and `resetCommand(spec, values)` follow the shape of the other
  commands. They parse `"<key> <value>"` and accept `true`/`false`, whole numbers, and for `dim`
  `theme` or a number from 0 to 1.
- `configSources(setKeys, overrideKeys, savedMode, savedThemes)` returns `sources`.
- `formatConfig` takes the override values and prints the top comment.
- `defaultsDiff` takes the override keys and lists them as kept by "the panel".

In `Service.qml`, `config` keeps the file layer, which `loadConfig` sets as today, and a new
`effectiveConfig` binding is `withOverrides(config, overrides.values)`. The call sites split:
- on `effectiveConfig`: `pickTime`, `claimDue`, `look` (in `withLook`), `shownFor`,
  `statusSnapshot`, and the `config` field of `status`;
- on the file layer: `resolveMode` and `resolveThemes` (mode and themes are not panel keys of
  `overrides.json`), `defaultsContext`, and the `config` IPC command.

An update of the card on screen (`follow()`) keeps the timing and veil it opened with:
`summon()` keeps `leadSeconds`, `tenseSeconds`, `fullTenseIntro`, `dim` and `returnWhenStarted`
of the payload (`shownTiming`), and `follow()` lays them over a look built from the current mode
and themes (`Logic.followLook(look, shownTiming)`, unit tested). So an open card keeps its timing
and veil, and takes the mode and the join hosts in use at the next agenda read (spec "Settings
apply from the next alert"); a mode switched with `M` on the card stays switched. A new alert, `test` and `preview` take the current look.

The file is a new `FileView` with `atomicWrites`, `overridesLoaded` and `overridesText`. It
copies only the echo part of the `service.json` guard: the text in memory, a count of pending
saves, and the last texts written. It does not copy `onSaved` / `onSaveFailed`'s epoch handling:
a failed save logs a line and keeps the value in memory for this run. A missing or unreadable
file sets `overridesLoaded` like `state.json` does, so `ready` never waits on it.
- *Alternative:* extract one component from the `service.json` code. That would touch the epoch
  start-up path for no user gain. `ponytail:` two copies of the guard; extract them when a third
  file needs one.
- *Alternative:* write into `ominous.json`. Ruled out: the file is the user's, and Ominous
  never writes it.

### 5. The mode is written by the service too
The service's `state.json` `FileView` gains `atomicWrites`, and `setMode` writes the same
`{ "mode": ... }` the overlay writes, through `Logic.modeCommand(spec)`, which validates it.
The service sets `stateText` in memory first, so the choice applies at once.

The guard differs from `service.json`'s, which has one writer and skips every other text while
a save is pending. That would drop a `M` pressed on the card meanwhile. Here the service skips a
read only when it equals one of its own texts whose save is still pending (a stale read started
before the save); every other text, the overlay's included, is applied. Reads can finish out
of order, so only one read is in flight: a change notice that arrives while a read is open
marks it stale, its result is dropped, and the file is read again. Only a read that started
after the last change notice is applied, so the applied text is always the newest on disk. Unlike `service.json`, the service cannot keep skipping its own past texts after the
save: the overlay may legitimately write the same text again (`M` back to the earlier mode).
The overlay writes after its `mkdir` (`Alert.qml`, the state `Process`), a few milliseconds after
`M`. Only a panel click inside those milliseconds could be overtaken by it; then the card's
choice, made first, wins. Accepted: the user cannot do both at once, and the panel shows the
result.

The CLAUDE.md line "written only by the overlay" changes to "written by the overlay and the
service".

### 6. Rows declared once: `PANEL_ROWS`
`Logic.PANEL_ROWS` lists the sections in order and, for each row:
- the key;
- the label;
- the tooltip, if any;
- the control: toggle, seconds, veil or read-only list.

The labels are "Only meetings with a link", "Card appears", "Turns tense", "Full tense intro",
"Veil" and "Come back when it starts". The section names are Meetings, Character, Timing and
Card, and the buttons are "Test card" and "Open config". Beside the rows, `Logic.PANEL_TEXT`
holds every other string the panel shows: the header's "Ominous", the no-meeting line,
"Ominous is starting", "All calendars", "None", "Theme", and the Character rows (mode, playful
choice, next, pin, pool). `panelModel` puts them into the model, and a style test checks that
`components/SettingsPanel.qml` writes no UI string literal at all. The glossary test reads
`PANEL_ROWS` and `PANEL_TEXT`.

A read-only list shows its first `Logic.PANEL_LIST_MAX` (3) entries and "+N more", which opens
the complete config in the editor: the service writes `config`'s output to
`ominous.complete.jsonc` in the state folder (`complete`, a blocking atomic write) and the widget
opens that fixed path. A list left at its default is not in `ominous.json`, and unfolding 17 hosts
in place made the panel too tall (both seen live); Ominous still never writes `ominous.json`. The playful
choice is a switch between two groups, "Characters" and "Strategies" (`ButtonGroup`), and a
`Dropdown` of the shown group's choices: `qs.Ui`'s `Dropdown` has no group titles, and a button
per choice would outgrow the panel as themes are added (both seen in the live look). The
sections are replaced only when their content changes, since the header's time rebuilds the
model every 5 s and rebuilding the rows would close an open menu. The veil is a switch "Theme |
Custom" with a one-line description, and the slider shows only for Custom; Reset sits at the
right end of its row's label line.

After a design review of the live panel (Cursor, 2026-12-10) the layout follows the shell's own
panels (power, mv7plus, audio): one left edge for everything; a `PanelSeparator` and a
`PanelSectionHeader` per section; each setting on one line, name on the left and its
`ToggleSwitch` or `NumberField` (with its unit) on the right, Reset between them; a one-line
caption under it only where the name does not say enough; two-way choices as equal-width
buttons; "+N more" as a text link flush with the list; and the header at the
scale of `PanelHero` (title, then a quieter caption line).

### 7. Emoji read from the raw theme
`normalizeTheme` keeps dropping unknown keys, so the card never sees `emoji`.
`Logic.themeEmoji(raw)` returns the value only when it is one emoji: at most 8 UTF-16 units,
made of one emoji code point, optionally followed by a variation selector, and further emoji
joined only by ZWJ. A ZWJ sequence counts as one emoji; two emoji side by side do not. It returns
`""` otherwise, and the panel shows 👤 for `""`. `components/ThemeFile.qml` already parses the
raw JSON, so it gains an `emoji` output. The service builds one `ThemeFile` per catalog entry
with a `Repeater`, about ten small watched files, and puts the emoji into `characters`.
- `tools/draw-themes.py` writes `emoji` for `marine`, `shiba` and `boss`.
- `themes/classic.json` gets 💼 by hand.
- The strategies' emoji comes from their group in `Logic.STRATEGY_GROUPS`: 🎲 for the random group (`shuffle`, `daily`), the only one so far; a new kind of strategy is a new group with its own emoji.

### 8. The panel text
Every `Text` in `SettingsPanel.qml` sets `textFormat: Text.PlainText`, `elide` and
`maximumLineCount: 1`. A style test checks all three, as it already does for `Alert.qml`'s
calendar text.
- Only these reach the `qs.Ui` controls: theme names, which `isThemeName` limits to
  `[a-z0-9_-]`; emoji, already checked; numbers; and the fixed labels.
- Calendar names and hosts are drawn by our own `Text`, never handed to an Omarchy control.
  Calendar names are free strings in `ominous.json`, so they pass through `Logic.cleanText`
  first, as on the card: control and direction-override characters cannot reorder or break the
  row. Hosts are already limited by `checkHostList`.
- The header and the tooltip show only `nextStart`, through `Logic.clockLabel`: `HH:mm` today,
  the weekday first otherwise.

### 9. Glossary and its check
`docs/glossary.md` has six sections: Card, Meetings, Modes and characters, Settings, Panel and
Commands. The Settings table maps each panel label to its key and its IPC command. Under
"Retired terms" it lists sample, notification, scrim, skip and lead time. `tests/docs.test.mjs`
checks four things:
- every `PANEL_ROWS` label and section is in the glossary;
- every key in the glossary is in `CONFIG_FIELDS`;
- every `omarchy-shell ominous <cmd>` in the glossary is an `IpcHandler` function;
- no retired term appears in `README.md` or in the user docs (`docs/*.md` except
  `development.md` and `review-gates.md`), matched as whole words and case-insensitive, except
  under the glossary's own "Retired terms" heading. "skip" is matched as the word only, so
  "skips" and "skipped" are not hits; plain English uses such as "0 skips the tense phase" are
  reworded anyway, to "0 = never".

Code comments get one line at the top of `Logic.js`, `Service.qml`, `Alert.qml` and
`BarWidget.qml` ("Terms follow docs/glossary.md"). Where a code name differs from the term
(`dim` = Veil, `menu.scrim` = the veil's color, `aside` = set aside, `leadSeconds` = Card
appears, `tenseSeconds` = Turns tense), the comment says so in a few words.

### 10. Manifest
The kinds become `["service", "overlay", "bar-widget"]`, with `entryPoints.barWidget:
"BarWidget.qml"`. The `barWidget` metadata is:
- `displayName` "Ominous Meeting", with the manifest's description;
- `category` `"Time"`, as `omarchy.clock`;
- `defaultSection` `"right"` and `allowMultiple` `false`;
- no `schema`: the settings live in Ominous's own files, not in `shell.json`.

### 11. Folded fix: the PhaseSprite timer
`reset()` restarts the frame `Timer` (it gets an id), so frame 0 lasts a full `frameMs`. The
other backlog item, a summon for a different meeting on an open card, is already covered:
`Logic.isNewCard` treats any payload without a notice as a new card, so nothing is left to fold.

### 12. Editable lists: menus, and join hosts by difference
Seen live: a list in the panel is too tall, `ominous.json` has no default list to edit, and a
`joinHosts` there replaces all 17 hosts. Two design reviews (Cursor, 2026-12-10) weighed letting
the plugin write `ominous.json` and advised against it (Reset, JSONC comments, two writers, mode
and character still elsewhere). So:
- Each list is one line in the panel; its entries are chosen in `qs.Ui`'s `MultiSelect`, a
  scrolling menu with search and checkboxes, so the panel keeps its height.
- **Calendars:** "All | Choose". The service reads `omacal calendars --json` (fixed argv,
  `timeout`, `head -c`) when it starts and when the panel asks; `Logic.parseCalendars` keeps
  cleaned names, capped. Choose saves the ticked names as `calendars` in `overrides.json`.
- **Join hosts:** three new keys, in `CONFIG_FIELDS` and `OVERRIDE_KEYS`:
  `joinServicesRemove` (names from `JOIN_SERVICES`), `joinHostsAdd`, `joinHostsRemove`.
  `Logic.resolveJoinHosts` = base (`joinHosts`, else the defaults) minus removed services and
  hosts, plus added hosts. `joinHosts` stays the base and is never set from the panel; the card
  gets the resolved list (`look`), so a difference from the panel applies with no other step. The menu lists the services of the
  base, its other hosts, the optional hosts and the added ones; `Logic.joinChoices` builds it and
  `Logic.joinDifferences` turns the ticked values back into the three keys.
- `set` takes the key, then the rest as the value; a list is a JSON array (service names have
  spaces). The `complete` command and its file are removed.

### 13. Screenshots only for what a still image shows
Task 6.1 first asked for a card shot to prove that frame 0 lasts its full time: a still image
cannot show a duration, and nothing the card draws changed. The shot was dropped (unit and live
checks, and the review, cover the fix), and `openspec/config.yaml` gains a tasks rule so later
changes ask for a shot only for layout, colors, art and text fit.

## Risks / Trade-offs

- [Removing the icon can stop the alerts] → Two gestures behave differently, both standard
  Omarchy (`plugins/bar/Bar.qml` `commitBarRemoval`, `PluginRegistry.qml` `findEntryLocation`
  and `setEnabled`). Dragging the icon off the bar removes only its `bar.layout` entry: on a fresh
  install that is the plugin's only record, so the service stops; an install that also has a
  `plugins[]` record (it had Ominous before the icon) keeps alerting. `omarchy plugin disable`
  removes one record at a time, the bar entry first, so an older install needs it twice. The
  README and the CHANGELOG describe both (spec plugin-packaging, "Bar icon on an existing
  install").
- [Two writers of `state.json`] → Both write the same shape, whole and atomically, and the newest
  text on disk wins (one read in flight, decision 5). Inside the overlay's `mkdir` window the
  card's `M`, made first, can overtake a panel click; accepted. Both readers already treat the
  file as untrusted.
- [The fallback path is slower: a process per refresh] → It runs only while the panel is open,
  every 5 s, and only on a replacement bar.
- [The plugin cannot set the text format inside `qs.Ui` controls] → The controls used set
  PlainText today (`Toggle`, `NumberField`, `Dropdown`, `PanelActionButton`,
  `PanelSectionHeader`, `WidgetButton`), but the plugin guide ("Plugin UI Safety") says not to rely
  on it. Only fixed labels, `[a-z0-9_-]` theme names, checked emoji and numbers reach them. A test
  pins the panel's own `Text` items to PlainText.
- [The glossary check misses a brand-new synonym] → The `openspec/config.yaml` rule makes every
  change update the glossary, and the change's review reads that rule.
- [`status` grows] → It stays JSON with no titles, and the existing status tests extend to the
  new fields.

## Migration Plan

Nothing to migrate: `overrides.json` starts absent, which means "no panel values". An existing
user adds the icon with `omarchy bar put io.github.tuland.ominous`, as the CHANGELOG says.
Rollback: an older version ignores `overrides.json` and the `barWidget` entry. The panel values
are then lost, and `ominous.json` still applies.
