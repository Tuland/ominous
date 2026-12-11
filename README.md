# Ominous

> **Requires [OmaCal](https://omacal.app)** ([source](https://github.com/x3me/omacal)), the native
> desktop calendar for Google Calendar, iCloud and CalDAV. Ominous reads OmaCal's offline agenda
> and has no calendar access of its own: no OmaCal, no alerts.

*The ominous meeting.* An [Omarchy](https://omarchy.org) shell plugin that puts a big card in
the middle of the focused monitor shortly before a meeting starts, over a dimmed screen. It
stays until you dismiss it or the meeting ends — a corner toast is exactly what gets missed.
It can be professional, or it can get angry at you.

It reads `omacal agenda --json` once a minute. No Google login, no token of its own.

## Requirements

- Omarchy with shell plugins (the `omarchy plugin` command).
- [OmaCal](https://omacal.app) ([install](https://omacal.app/download)), with the `omacal`
  command on your `PATH` and at least one calendar synced.

## Install

```bash
omarchy plugin add https://github.com/Tuland/ominous.git --enable
```

## Try it

```bash
omarchy-shell ominous test                      # a meeting one minute away: relaxed, tense, angry
omarchy-shell ominous preview "angry playful"   # straight to the angry phase, playful mode
```

Press `Esc` to close the card, `M` to flip between the professional and the playful mode.

## Bar icon

A bomb in the bar opens the panel: the next meeting's time, the settings used most, the
character, and **More settings** for the rest, **Save to config file**, **Reset settings** and
**Terminal commands**; then **Test card** and **Open config**. See [Using Ominous](docs/usage.md#bar-panel).

A new install puts the icon on the bar. If you had Ominous before, add it with:

```bash
omarchy bar put io.github.tuland.ominous
```

Turning Ominous off depends on how it was installed:

- **Installed with the icon:** dragging the icon off the bar, or one
  `omarchy plugin disable io.github.tuland.ominous`, stops the alerts too.
- **Installed before the icon:** Ominous keeps its older plugin record, so the drag or a first
  `disable` removes only the icon and the alerts go on; a second `disable` stops them.

## Uninstall

```bash
omarchy plugin remove io.github.tuland.ominous
```

Ominous writes your configuration only when you save to it from the panel or with
`omarchy-shell ominous save`, and it leaves what you or it created outside the plugin folder.
Delete these too if you are done with it:

```bash
rm -f  ~/.config/omarchy/ominous.json ~/.config/omarchy/ominous.json.bak   # your config and its backup, if any
rm -rf ~/.config/omarchy/ominous        # your own themes (Ominous creates the folder, empty)
rm -rf ~/.local/state/ominous           # the remembered mode, theme choice, panel settings and defaults (a reinstall then starts with the latest defaults)
```

## Documentation

- [Using Ominous](docs/usage.md) — the phases, the keys, the commands, the limits
- [Glossary](docs/glossary.md) — the words for the card, the panel and the settings
- [Themes](docs/themes.md) — the shipped themes and how to choose one
- [Configuration](docs/configuration.md) — `ominous.json` and where your choices are saved
- [Making a theme](docs/custom-themes.md) — the theme file format
- [Development](docs/development.md) — layout, tests, drawing the characters
- [Review gates](docs/review-gates.md) — the review setup (hook, per-change and release reviews) and why
- [Changelog](CHANGELOG.md) — what each version changed

## Credits

The overlay approach and the first-second input guard were inspired by
[OMeetingBar](https://github.com/disy-mk/OMeetingBar) (MIT). No code was copied.

## License

MIT — see [`LICENSE`](LICENSE).
