# Proposal

## Why

Today every setting of Ominous lives in a hand-edited `ominous.json` or behind IPC commands.
That includes the timing that `phase-timing` made configurable, the playful character and the
"only meetings with a link" filter. Nothing on the desktop shows that Ominous is running or
when it alerts next. 0.4.0 is planned as the release that makes Ominous easy to pick up, and a
bar icon with a settings panel is the last missing piece before it. The panel needs names that
stay the same everywhere (panel, docs, commands), so this change also fixes the vocabulary in
a glossary that a test checks.

## What Changes

- **A bar icon.** The manifest gains the kind `bar-widget` (entry `BarWidget.qml`), beside
  `service` and `overlay`, under the same permanent plugin ID. The icon is `md-bomb` (U+F0691),
  one fixed glyph. Its tooltip gives the next meeting's start time, never a title. Ominous never
  edits the bar itself:
  - on a new install, `omarchy plugin add` asks which bar section gets the icon (the manifest
    suggests `right`);
  - an existing user adds it with `omarchy bar put io.github.tuland.ominous` (CHANGELOG, docs).
- **A settings panel** opens from the icon. The header shows the icon, "Ominous" and the next
  start time. Then four sections, in this order:
  - **Meetings**: "Only meetings with a link"; "Calendars" (All, or Choose from OmaCal's
    calendars) and "Join hosts" (services ticked in a menu, hosts added), one line each.
  - **Character**: the mode, the playful theme or strategy, the next character with pin, and
    the pool (exclude or include).
  - **Timing**: "Card appears" and "Turns tense" (seconds before the start), and "Full tense intro".
  - **Card**: "Veil" (Theme or 0–100 %) and "Come back when it starts".

  Two buttons close the panel: "Test card" (the `test` command) and "Open config". "Open config"
  opens `ominous.json` in the user's editor (`omarchy-launch-editor`).
- **Settings from the panel** go to a new state file, `~/.local/state/ominous/overrides.json`.
  - Only the service writes it, and `ominous.json` stays read only.
  - Each key resolves on its own: a valid panel value, else the file's value, else the epoch
    default. Each change applies from the next alert.
  - New IPC commands do the same from a terminal: `set "<key> <value>"` and `reset "<key>"`.
  - `config` still prints the file layer, plus a comment naming the keys the panel overrides.
  - `status` gives each key's effective value and its source.
  - `defaults` and `adopt` treat a panel value as the user's own choice.
- **Join hosts by difference.** New keys `joinServicesRemove`, `joinHostsAdd` and
  `joinHostsRemove`, in `ominous.json` and from the panel, change the default list without
  restating it: removing one service no longer means rewriting the other 16 hosts, and services
  added to the defaults later still arrive. `set` takes JSON lists.
- **The mode from the panel.** The service writes the same `{ "mode": ... }` to `state.json`
  that the card's switch writes, so `state.json` now has two writers. The new
  `mode "<mode>"` command does the same from a terminal.
- **An emoji per character.** Themes gain an optional `emoji` field: 🪖 `marine`, 🐕 `shiba`,
  👔 `boss`, 💼 `classic`. The strategies show their group's emoji, 🎲 for the random ones, and a theme without an emoji shows 👤. The
  emoji appears only in the panel, and only as plain text.
- **Removing the icon**, documented. Both gestures are standard Omarchy behaviour:
  - on a fresh install the icon is the plugin's only record, so dragging it off the bar or one
    `omarchy plugin disable` stops the alerts too;
  - an install that had Ominous before `omarchy bar put` also keeps its older plugin record: the
    drag, or a first `omarchy plugin disable`, removes only the icon, and a second
    `omarchy plugin disable` stops the alerts.
- **Glossary.** `docs/glossary.md` is split into sections. It maps each term to its panel label,
  its `ominous.json` key and its IPC command, and lists the terms no longer used.
  `tests/docs.test.mjs` checks three things:
  - every panel label is in the glossary;
  - every key and command the glossary names exists;
  - the retired terms (sample, notification, scrim, skip, lead time) do not appear in the user
    docs.

  Three project rules follow:
  - `openspec/config.yaml`: a change that adds or renames a user-facing term updates the glossary;
  - `CLAUDE.md`: UI strings and docs use the glossary's terms;
  - the `ominous-theme` skill: a new character gets its emoji and its glossary entry.
  - `openspec/config.yaml` also gains a tasks rule: a card screenshot verifies only what a
    still image shows (layout, colors, art, text fit), never timing or behavior.
- **Folded fix.** `PhaseSprite.reset()` restarts the frame timer, so the first frame always lasts
  a full `frameMs`.

## Capabilities

### New Capabilities
- `bar-panel`: the bar icon and its settings panel. Covers the header, the four sections and
  their rows, the read-only rows, the two buttons, and how the panel reaches the service (the
  shell's `serviceFor`, else the IPC commands).

### Modified Capabilities
- `configuration`:
  - per-key settings in `overrides.json`, with the merge order and `set` / `reset`;
  - `config` names the keys the panel overrides;
  - `status` reports each key's source;
  - `defaults` and `adopt` keep a panel value.
- `alert-themes`:
  - the mode can be saved from the panel, and the service writes it;
  - an optional `emoji` per theme.
- `untrusted-input`: the panel shows file-sourced text (theme names, emoji, calendars, hosts) as
  bounded plain text, and never a meeting title.
- `plugin-packaging`:
  - the manifest declares the bar widget;
  - the README explains the icon (`omarchy bar put`) and what removing it does;
  - the glossary exists and is checked.

## Impact

- **New files**: `BarWidget.qml` (the icon, and the link to the service);
  `components/SettingsPanel.qml` and the small rows it needs (properties in, signals out);
  `docs/glossary.md`.
- **Changed code and themes**:
  - `manifest.json`: kinds and `barWidget` metadata;
  - `Service.qml`: `overrides.json`, the `set`, `reset` and `mode` commands, a mode writer, and functions
    the panel calls that the IPC handler shares;
  - `Logic.js`: parsing, merging, setting and formatting overrides; emoji reading; the sources in
    `status`; `config` and `defaults` aware of overrides;
  - `components/PhaseSprite.qml`: the timer fix;
  - `tools/draw-themes.py` and the drawn themes: `emoji`; `themes/classic.json` by hand.
- **Changed docs and rules**:
  - `docs/usage.md`: a panel section and the new commands;
  - `docs/configuration.md`: a Panel column and the merge order;
  - `docs/custom-themes.md`: `emoji`;
  - `README.md`, `CHANGELOG.md`, `CLAUDE.md`, `openspec/config.yaml`, the `ominous-theme` skill.
- **Checks**:
  - unit tests in `tests/config.test.mjs`, `themes.test.mjs`, `docs.test.mjs`,
    `packaging.test.mjs` and `style.test.mjs`;
  - `tools/lint.sh` lints the new QML;
  - `tests/live.sh` saves and restores `overrides.json` and round-trips `set` / `reset`.
- **APIs used**: the shell's plugin API only (`BarWidget`, `Panel` / `KeyboardPanel`, the
  `qs.Ui` controls, `shell.serviceFor`, `Process` with argv lists). No new dependency. Nothing outside the
  plugin folder and `~/.local/state/ominous/` is written.
