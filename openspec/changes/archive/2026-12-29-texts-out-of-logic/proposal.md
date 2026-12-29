# Proposal

## Why

The next change of this release translates what Ominous shows. Today that is not possible without
touching the decisions. The card and the panel have about 120 texts, written inside `logic/` and in
some QML files, beside the terminal replies. Many are sentences joined from pieces that other
languages order differently, and four decisions read a visible text, so a translation would change
what the plugin does.

The same round of reading found a few English texts that are wrong or unclear ("1 changes", a
wrong-host message that does not help). Correcting them now means they are translated once.

## What Changes

- **A new folder, `view/`, for what a person reads**: the card's lines, the panel's content and
  the terminal's replies. `logic/` decides and returns kinds and values; `view/` words them. In
  this step every text stays the same, letter by letter, and a comparison with the code before
  proves it.
- **No decision reads a visible text any more.** The theme's folder, the keys a file sets, the
  fields of a "changed" notice and the panel's refusal during a demo are decided on data.
- **The panel words the result of "Save to config file" and "Reset settings" itself**, in one short
  text, never cut, instead of showing the terminal's reply cut at the panel's edge. The terminal
  replies do not change.
- **English corrections** in the panel: "Back from another monitor" (was "... at start", which was
  cut when Reset shows), "1 change", a wrong host answered with an example, "settings made here" in
  place of "choices made here", and two tooltips.
- **Five new character lines**: the shiba's three, the boss's and the marine's angry ones. The
  caption style the shiba had until now also leaves the docs, the art notes, the specs and the
  archived changes.
- **The card warns about an unrecognized link in a line over the buttons**, always in view, in place
  of a "?" with a tooltip that showed only on Join and covered the countdown.
- **The panel says what to do on screen**, not in a tooltip: when OmaCal is not found, when the
  calendar file cannot be read, and where to save the settings made there. The same rule goes in the
  design rules.
- **`Esc` closes the bar panel**, as it does in the shell's own panels; until now it only cancelled a
  confirmation or closed a menu. **`Enter` answers a confirmation**, which opens with Cancel selected;
  until now the keyboard could only cancel it.
- **The card's buttons wrap inside the card**: beside a long host, "Next monitor" stuck out of it.
- **One component for the panel's three menus of ticks** (calendars, join hosts, pool), which
  repeat the same steps today. Nothing changes for the user.

Not in this change: any translation, how a translated text reaches `view/`, and the character
lines leaving the theme files. They belong to the next change.

Project-rule files this change touches, for the user to know: `docs/contributing/design.md` (the
two rules on texts, a new one on what must be on screen, "Architecture"), `docs/contributing/security.md` (the map gets a row for
`view/`), `CLAUDE.md`, `openspec/config.yaml` and the `ominous-release` skill (`view/` beside
`logic/` where they list the shipped code).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `bar-panel`: the label "Back from another monitor"; the number of changed join hosts in words
  that agree with it, and what a refused host is told; the line after a save or a reset, worded
  for the panel, and its exception on a bar without the service; what to do under "OmaCal not
  found", beside a calendar file's error, and in the line about the config file; `Esc` closes the panel, and `Enter` answers a confirmation.
- `alert-themes`: the voice of the shiba's captions.
- `untrusted-input`: a warning over the buttons in place of the unrecognized link's "?" and tooltip.
- `alert-display`: the card's buttons stay inside the card, on a second line when they do not fit.

## Impact

- Shipped code: the new `view/` (`index.mjs`, `texts.mjs`, `card.mjs`, `panel.mjs`,
  `terminal.mjs`); most modules of `logic/`, which lose their texts; `Service.qml`, `Alert.qml`,
  `BarWidget.qml`, `components/SettingsPanel.qml`, `components/ModeSwitch.qml`,
  `components/ActionButton.qml`, the new `components/TickMenu.qml`; `components/LinkNotice.qml` is
  removed; the captions in
  `themes/marine.json`, `themes/shiba.json` and `themes/boss.json`.
- IPC: every command, argument and reply stays the same. `status` keeps its keys and values.
- Checks and tools that name `logic/`: `tools/lint.sh`, `tools/logic.mjs`,
  `tools/code-metrics.mjs`, `tests/style.test.mjs`, `tests/docs.test.mjs`, `tests/helpers.mjs`;
  `tools/draw-themes.py` for the captions. `tools/still-payload.mjs` calls a function that gains an
  argument, and does not change.
- Tests that read a text through `L` read it through `V`, the new export for `view/`: most of all
  `tests/panel.test.mjs`, `characters`, `config`, `themes`, `demo`, `card`, `hosts`, `payload` and
  `tools`.
- Docs: `docs/panel.md`, `docs/configuration.md`, `docs/glossary.md`, `docs/themes.md`, the
  contributing pages above and `docs/contributing/development.md`; the `ominous-design` skill (two patterns, and the new `screen-checks.md`).
- Pictures: `docs/images/card-playful.png`, the panel pictures that show a changed label, and
  `preview.png`.
- `CHANGELOG.md`: the visible changes, under "Changed".
