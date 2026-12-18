# Proposal

## Why

The docs for 0.4.0 need pictures of the bar panel, but the panel shows the user's own data:
the next meeting's start, calendar names, join hosts, custom character names, which settings
were changed, and the reply of a save. A screenshot of a real panel leaks them, and a script
cannot even open the panel today: the shell's `summon`/`toggle` reach Ominous's overlay, not its
bar widget. The `docs-and-images` change, next and last before 0.4.0, depends on these shots.

## What Changes

- **A `demo` command.** `omarchy-shell ominous demo "<scene> <seconds>"` shows the panel with
  synthetic data for 1 to 60 seconds; `demo 0` ends it. Like `hold`, it lives only in memory, ends
  by itself and does not survive a shell restart. Bad arguments are refused and leave a running
  demo as it is.
- **Synthetic data only.** While a demo runs, `status` and the panel use a fixed status built
  from the scene, never from the user's files or OmaCal: calendars `work@example.com` and
  `Personal`, the built-in join hosts, the shipped characters, a fixed next start. Fields that
  describe the run itself (`holdSeconds`, the demo's own fields) stay real.
- **Scenes.** Four fixed looks of the panel: `basic` (the always-visible rows), `more` ("More
  settings" open), `strategy` (a strategy with the next character and "Picked from" with one
  character left out), `changed` (rows set from the panel, with their Reset, and the "More
  settings" hint).
- **The panel opens by itself.** The bar widget on the focused monitor opens its panel for the
  demo, closes its menus and clears typed text, applies the scene's look, and closes it when the
  demo ends; closing the panel ends the demo. It reports where the panel card is in the pixels
  of a capture of that monitor, and `status` shows that rectangle while the demo runs.
- **Nothing changes during a demo.** Every command that changes a setting or a file, opens a
  card or reads OmaCal is refused while a demo runs, from the panel and from a terminal alike,
  with a line that says why. `status`, `hold`, `demo` and the commands that only print work.
- **`tools/shoot-panel.sh`.** Holds real alerts, starts a demo for a scene, waits for the
  panel's rectangle, captures the focused monitor and crops it to the panel, then ends the demo
  and the hold. Modelled on `tools/shoot-card.sh`.
- Docs: `demo` in the commands of `docs/usage.md`, its term in `docs/glossary.md`, the script in
  `docs/development.md` and in `CLAUDE.md`'s checks.

## Capabilities

### New Capabilities

- `panel-demo`: the `demo` command and its scenes, the synthetic status it serves, the panel
  opening and closing for it, the panel's rectangle in `status`, and the refusal of changing
  commands while it runs.

### Modified Capabilities

- `configuration`: "Status reports where each setting comes from" gains a scenario: during a
  demo, `status` shows the demo's fixed values.
- `bar-panel`: "Panel without a direct link to the service" names the one difference: only a
  panel with a direct link opens by itself for a demo. "The line about the config file" shows
  only while there is something to save, short enough to fit, with what to do in its tooltip
  (asked by the user during apply: the fixed line was cut with an ellipsis in every shot, and
  its tooltip only repeated it).

## Impact

- `Logic.js`: parsing the command, the scenes, the synthetic status, the time left; unit tests.
- `Service.qml`: the demo state, the `demo` IPC function, `statusObject()` during a demo, the
  refusal at the top of each refused command, the panel rectangle.
- `BarWidget.qml`, `components/SettingsPanel.qml`: opening, applying the scene's look, reporting
  the rectangle, closing.
- `tools/shoot-panel.sh` (new), `tests/live.sh`, docs, `CLAUDE.md`.
- Works only on a bar that gives the widget a direct link to the service (Omarchy's own bar);
  with the IPC-only fallback the panel does not open for a demo, and the script says so.
