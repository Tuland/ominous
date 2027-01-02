# Ominous

> **Reads your meetings from [OmaCal](https://omacal.app)** (or, without it, from a calendar file
> you export: see [Without OmaCal](#without-omacal)). OmaCal
> ([source](https://github.com/x3me/omacal)) is the native desktop calendar for Google Calendar,
> iCloud and CalDAV; Ominous has no calendar access of its own. Ominous does not install OmaCal.

*The ominous meeting.* An [Omarchy](https://omarchy.org) shell plugin that puts a big card in
the middle of the focused monitor shortly before a meeting starts, over a dimmed screen. It
stays until you dismiss it or the meeting ends — a corner toast is exactly what gets missed.
It can be professional, or it can get angry at you.

It reads `omacal agenda --json` once a minute, or your calendar file when the `omacal` command is
not found. No Google login, no token of its own.

## The card

The card shows what you need to decide in a second: the meeting's title, its time and place,
the calendar it comes from, and a large countdown to the start. Below it, **Join on …** opens
the meeting's link (only `https://`, and selected first only for a recognized meeting service)
and **Dismiss** closes the card; with two or more monitors, **Next monitor** sets the card aside
on another one so you can keep working. A line of key hints sits at the bottom, and a small
switch at the top right flips the mode.

It goes through three phases, each with its own color:

- **relaxed** when it appears, a minute before the start by default;
- **tense** in the last seconds before the start (15 by default);
- **angry** once the meeting has begun: "in 9:30" becomes "started 1:35 ago", and the card stays
  until you dismiss it or the meeting ends.

![The professional card, ten minutes before a meeting](docs/images/card-professional.png)

The **professional** mode keeps it plain: no art, the phase color on the countdown, and a thin
progress line along the bottom edge.

![The playful card once the meeting has started: the marine, on fire](docs/images/card-playful.png)

The **playful** mode adds a character beside the text and a caption under the countdown. The
character stands still while relaxed, fidgets when tense and catches fire, or a storm, or a
temper, once you are late.

`M` or the switch flips between the two modes, and the choice is kept for the next cards. Keys
are ignored for the first second, so a keystroke already on its way cannot join or dismiss a
card you have not read. Everything the card does is in [Using Ominous](docs/usage.md).

## Characters

The playful mode shows one of these, calm when the card appears and angry once you are late.
With the default `shuffle`, each card picks the next one; to leave one out, untick it in the bar panel, under
**Picked from**. See [Themes](docs/themes.md), where each character's phases are shown frame by frame.

| | Character | |
|---|---|---|
| ![marine, calm then angry](docs/images/marine-faces.png) | `marine` | A soldier in a worn helmet: his eyes catch fire and he laughs, then yells. |
| ![shiba, calm then angry](docs/images/shiba-faces.png) | `shiba` | A red shiba: night falls, and it barks and snarls in a lightning storm. |
| ![boss, calm then angry](docs/images/boss-faces.png) | `boss` | An office manager in a suit: red climbs his face, smoke rises, and he yells. |

## Bar panel

![The bar panel](docs/images/panel-basic.png)

A bomb in the bar opens the panel: the next meeting's time, the settings used most, the
character, and **More settings** for the rest, **Save to config file**, **Reset settings** and
**Terminal commands**; then **Test card** and **Open config**. See [Bar panel](docs/panel.md).

## Languages

The card and the bar panel follow the language of Omarchy.

**Ready to use:** `en, it, pt-BR`

**To unlock** (not ready yet, such as those written by an AI that no person has checked): `ar, bn, da, de, es, fi, fr, hi, id, ja, ko, nl, pl, pt, sv, tr, uk, ur, zh-CN`

Names, and how to unlock one: [Languages](docs/usage.md#languages). A wrong word, a language you miss, or one you can check?
[Open an issue](https://github.com/Tuland/ominous/issues). To write one:
[Translations](docs/contributing/translations.md).

## Requirements

- Omarchy 4.5 or later (the `omarchy plugin` command).
- [OmaCal](https://omacal.app) ([install](https://omacal.app/download)), with the `omacal`
  command on your `PATH` and at least one calendar synced.
  Installing Ominous does not install OmaCal: install it first, from its own site.
  Or, without OmaCal, a calendar file you export: see [Without OmaCal](#without-omacal).

## Without OmaCal

When the `omacal` command is not found, Ominous reads one calendar file that you export and save
as `~/.config/omarchy/ominous.ics`. With OmaCal installed, the file is never read. Ominous opens
no network connection for it: you decide how the file gets there.

To export it:

- **Google Calendar**, on a computer: under "My calendars", point to the calendar, then **More**,
  **Settings and sharing**, **Export calendar**. **Settings**, **Import & export**, **Export**
  gives a `.zip` with one file per calendar. A work or school account may not allow it.
- **Outlook** (classic, for Windows): open **Calendar**, select the calendar, then **File**,
  **Save Calendar**. Under **More Options**, pick a date range that covers the weeks ahead, and
  full detail.
- Any other calendar app that saves iCalendar (`.ics`) files.

The file gives each meeting's time, title, place and calendar name, recurring meetings, cancelled
meetings, and, when the calendar's name is your e-mail address (as in a Google export), the ones
you declined. The **Join** button comes from a Google Meet or Teams export, or from the event's
conference link; a link written only in the place or the description is not used.

It does not give:

- anything added, moved or cancelled after the export: export again, or automate it, and the new
  file is read within a minute, with no restart. The [bar panel](docs/panel.md) shows the file's
  age;
- OmaCal's quiet events: every meeting alerts;
- a choice of calendars: one file, one calendar;
- series that add single dates, change "this and all following" occurrences, repeat more often
  than daily, or use a time zone the file does not define: they are skipped, and
  `omarchy-shell ominous status` counts them.

The file can hold up to 8 MiB and 20,000 events.

## Install

```bash
omarchy plugin add https://github.com/Tuland/ominous.git --enable
```

A new install puts the icon on the bar. If you had Ominous before, add it with:

```bash
omarchy bar put io.github.tuland.ominous
```

## Update

```bash
omarchy plugin update io.github.tuland.ominous
omarchy restart shell
```

Until the restart the old version keeps running.

## Try it

```bash
omarchy-shell ominous test                      # a meeting one minute away: relaxed, tense, angry
omarchy-shell ominous preview "angry playful"   # straight to the angry phase, playful mode
```

Press `Esc` to close the card, `M` to flip between the professional and the playful mode.

## Uninstall

```bash
omarchy plugin remove io.github.tuland.ominous
```

To turn Ominous off without removing it, it depends on how it was installed:

- **Installed with the icon:** dragging the icon off the bar, or one
  `omarchy plugin disable io.github.tuland.ominous`, stops the alerts too.
- **Installed before the icon:** Ominous keeps its older plugin record, so the drag or a first
  `disable` removes only the icon and the alerts go on; a second `disable` stops them.

Ominous writes your configuration only when you save to it from the panel or with
`omarchy-shell ominous save`, and it leaves what you or it created outside the plugin folder.
Delete these too if you are done with it:

```bash
rm -f  ~/.config/omarchy/ominous.json ~/.config/omarchy/ominous.json.bak   # your config and its backup, if any
rm -rf ~/.config/omarchy/ominous        # your own themes (Ominous creates the folder, empty)
rm -rf ~/.local/state/ominous           # the remembered mode, theme choice, panel settings and defaults (a reinstall then starts with the latest defaults)
rm -f  ~/.config/omarchy/ominous.ics    # your calendar file, if you saved one
```

## Documentation

- [Using Ominous](docs/usage.md) — the phases, the keys, the commands, the limits
- [Bar panel](docs/panel.md) — the panel's settings and buttons
- [Glossary](docs/glossary.md) — the words for the card, the panel and the settings
- [Themes](docs/themes.md) — the shipped characters, frame by frame, and how to choose one
- [Configuration](docs/configuration.md) — `ominous.json` and where your choices are saved
- [Making a theme](docs/custom-themes.md) — the theme file format
- [Development](docs/contributing/development.md) — layout, tests, code style, drawing the characters
- [Design](docs/contributing/design.md) — where code goes, one rule in one place, how a review grades
- [Security](docs/contributing/security.md) — the review levels, the map of untrusted data, the APIs not allowed
- [Translations](docs/contributing/translations.md) — correct a text or add a language
- [What Ominous never evokes](docs/contributing/never-evoke.md) — politics, real wars, religion, hatred: what no text, name or drawing may recall
- [Review gates](docs/contributing/review-gates.md) — the review setup (hook, per-change and release reviews) and why
- [Changelog](CHANGELOG.md) — what each version changed

## Credits

The overlay approach and the first-second input guard were inspired by
[OMeetingBar](https://github.com/disy-mk/OMeetingBar) (MIT). No code was copied.

## License

MIT — see [`LICENSE`](LICENSE).
