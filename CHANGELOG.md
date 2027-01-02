# Changelog

All notable changes to Ominous are listed here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added
- The card and the bar panel follow Omarchy's language: Italian and Brazilian Portuguese beside
  English, characters' lines included, with nothing to set. Any other language shows English, unless you
  unlock it (below). Commands, `status` and the log stay in English. See
  [Languages](docs/usage.md#languages).
- The card and the bar panel are ready for languages of any script: laid out from right to left where the
  language is, with its own digits, and with its own sign between the items of a list. No such language is
  ready to use yet.
- Spanish, French, German, Danish, Swedish, Finnish, Dutch, Polish, Ukrainian, European Portuguese, Turkish,
  Indonesian, Arabic, Hindi, Urdu, Bengali, Japanese, Korean and Simplified Chinese, written by an AI and read
  by no person: they show only to who sets `allowAiTranslations` to `true` in `ominous.json`, the key for the
  languages that are not ready to use. In Arabic and Urdu the soldier, `marine`, speaks English. See
  [Languages](docs/usage.md#languages).
- Whoever wants to add a language, or correct one, has the whole path written down, from a single
  wrong word to a new language, with or without an agent. See
  [Translations](docs/contributing/translations.md).
- `lang=<code>` in `preview` and `demo` shows the card or the bar panel in a language of Ominous, ready
  to use or not, without changing Omarchy's: `omarchy-shell ominous preview "angry playful lang=it"`.
  See [Commands](docs/usage.md#commands).
- `captions` in `ominous.json` changes what a character says, phase by phase, without copying its
  theme. See [Change a phrase](docs/themes.md#change-a-phrase).
- Without OmaCal, meetings come from a calendar file you export and save as
  `~/.config/omarchy/ominous.ics` (Google Calendar, Outlook or any iCalendar export), with fewer
  features; with OmaCal installed nothing changes. The file is read whatever language your system
  uses. See [Without OmaCal](README.md#without-omacal).
  The bar panel shows the file's age, and `status` names the source in use (`agendaSource`,
  `agendaSources`).
- With the calendar file, a card whose meeting is marked cancelled says "Cancelled in your
  calendar" and closes after a countdown.
- When a card starts counting down to close because its meeting was removed, cancelled, declined,
  made quiet or moved, the shell's log says so by event id and kind, never by title, place or
  calendar: `journalctl --user -t omarchy-shell --grep "ominous: card for event"`.
- The shell's log gets one line each time something changes: what happened to the card on screen
  after a refresh, a state file applied, a hold or a demo started and ended, a change of meeting
  source, a calendar file or calendar list that could not be read (with its reason), and input the
  card ignored right after it opened, moved or got the keyboard back. Failures are warnings.
  `status` shows the last line as `lastEvent`, with its time as `lastEventAt`. See
  [the shell's log](docs/usage.md#the-shells-log).

### Fixed
- `save` keeps the old `ominous.json` in `ominous.json.bak`, as it says. In 0.4.0 and 0.5.0 it said so and
  wrote no backup: if you saved with one of them, the comments your file had are in no backup. Now the backup
  is checked before the file is touched, and when it cannot be written nothing is saved.
- A mode, a character or a setting you choose again is saved even when its file was changed or deleted in
  between, or when you pressed `M` on a card: after a restart the old choice could come back. `reset "all"`
  clears the saved mode in that case too.
- `ominous.json` and the files of your choices are followed whatever happens: when one changed while Ominous was
  reading it, later changes, `M` on a card among them, could be ignored until the shell restarted.
- A theme of yours shows as you saved it. With some editors, Neovim among them, about one save in twenty was read
  while the file was still half written: the theme counted as broken, and its mode used the default one until the
  next save.
- A calendar written in `calendars` is found whatever the case of its letters in Turkish too: `"iş"` did not
  match a calendar named "İş", so its meetings did not alert. `İ`, `i`, `I` and `ı` are now one letter there.
- A calendar name in Hindi, Bengali or Punjabi is whole in the card's headline: space between the letters cut
  the line they hang from.
- A place or a calendar name in Hebrew or Arabic no longer turns the card's times round ("10:30 – 10:00"),
  and a title in those letters starts on the left like the other lines of an English card.
- When Ominous lacks Omarchy's language, the menus of the bar panel are in English too, as the rest of the
  panel: "11 selected", the search field and the empty choice were in Omarchy's language.
- `preview relaxed` stays relaxed whatever `tenseSeconds` you set; with 600 or more it used to
  open in tense.
- Join hosts in the bar panel says "1 change", not "1 changes".
- `Esc` closes the bar panel; it only cancelled a confirmation or closed a menu.
- `Enter` answers the bar panel's confirmations, which now open with Cancel selected; the keyboard
  could only cancel them.
- Beside a long host, the card's buttons go to a second line instead of sticking out of the card.
- `save` named the wrong key when a refused key under `themes` held a `:`.
- Refused values of `ominous.json` and `overrides.json`, calendar names among them, no longer
  reach the shell's log: it names their keys, and `status` keeps the values.
- A failed agenda read is logged once, and once more when reads work again, instead of every
  minute (1440 lines a day without OmaCal).

### Changed
- Ominous needs Omarchy 4.5 or later: before it, the plugin does not load. Update Omarchy first.
- A theme file of yours named `marine`, `shiba` or `boss` still changes the character's colors and
  art, but no longer its lines: its `caption` is ignored. To keep your lines, put them in
  `captions` in `ominous.json`, or rename the file. A theme with any other name keeps its `caption`.
- Under **OmaCal not found**, the bar panel says what to do, the calendar file included, without
  hovering; a calendar file that cannot be read says what to do too.
- The bar panel's line about settings not yet in `ominous.json` says to open **More settings** to
  save them. The name of a button inside a sentence is in quotation marks, and a percentage is
  written "70%".
- The plugin's description names the calendar file beside OmaCal and its services (Google Calendar,
  iCloud, CalDAV).
- OmaCal 6.8 and later leave declined meetings out of the agenda, so a meeting declined while
  its card is open reads as "Removed from your calendar". See [the open card](docs/usage.md).
- On Omarchy 4.6.2 and later, Close all windows closes the card, which does not reopen, and the
  bar panel, which ends a running demo.
- After **Save to config file** or **Reset settings**, the bar panel says what happened in one
  short text, never cut, that you can close; the terminal's reply stays as it was. On a bar that
  replaces Omarchy's, it shows the first 400 characters of the terminal's reply.
- The bar panel's "Back from another monitor at start" is now **Back from another monitor**, whole
  beside Reset.
- The bar panel's "Full tense intro" is now **Full tense animation**: what is whole is the animation. What it
  does, and its key `fullTenseIntro`, are as before.
- The bar panel's Veil offers **Default** in place of "Theme", and its tooltip says that the default
  comes from Omarchy's theme. What it does, and `set "dim theme"`, are as before.
- New captions: the shiba barks ("Woof. Wow.", "Woof?", "WOOF! WOOF!"), and late, the marine says
  "YOU'RE AWOL, MARINE!" and the boss "Late again? THE WHOLE TEAM IS WAITING!"
- The marine is in barracks, never in battle: tense, he says "Look sharp." in place of "Incoming."
- For a link Ominous does not recognize, the card says so in a line over the buttons, always in view,
  and warns of a possible fake URL when it has unusual letters. It replaces the "?" and its tooltip,
  which showed only on Join, covered the countdown and invited you to add the site.
- Clearer words in the bar panel: "settings" for what you set there, a shorter note for a host
  that is refused, and the tooltips of Playful character and Turns tense. The tooltips that
  only repeated a label or a line are gone, and the one of Open config says how to change from the
  file something set in the panel.

## [0.5.0] - 2026-12-25

### Added
- Meetings OmaCal marks quiet (titles listed under Settings → Menu bar → Quiet events, OmaCal
  6.10.0 or later) no longer get a card, and are not counted as upcoming in `status` or the
  panel. To get a card for one, remove its title from that list. A card already on screen whose
  meeting becomes quiet says "Quiet in OmaCal" and closes after 15 seconds. Thanks to
  @cwilliams5 for the request ([#1](https://github.com/Tuland/ominous/issues/1)). See
  [which meetings alert](docs/usage.md).
- When a meeting reaches its alert window without a card, the shell's log says why, once, by
  event id and rule (`declined`, `quiet`, `allDay`, `noLink`, `calendar`), never by title:
  `journalctl --user -t omarchy-shell --grep "ominous: no alert"`.

### Fixed
- `defaults` names the mode switch or the `theme` command, not `ominous.json`, for a mode or a
  playful or professional theme you set in both: the saved choice is the one the card uses.
- After a mode, a theme or a setting is saved from the bar panel, with `mode`, `theme` or `set`,
  the card's `M` and hand edits of `state.json`, `themes.json` and `overrides.json` are followed
  again without a shell restart. See [where settings live](docs/configuration.md#where-settings-live).

## [0.4.0] - 2026-12-18

### Added
- `loopFrom` in a theme phase: the frames before it play once as an intro, then the rest loop.
  In angry with `shake`, the jolt comes when the loop starts. See
  [making a theme](docs/custom-themes.md).
- A sprite color with alpha (`#rrggbbaa`) is drawn over the card, which shows through it.
- `fullTenseIntro` (default `false`): tense starts earlier, inside the time the card is already
  open, so a playful character's tense intro (the close-up) plays whole. See
  [tense timing](docs/configuration.md#tense-timing).
- With two or more monitors, **Next monitor** (or `N`) sets the card aside on the next monitor: no veil
  and no keyboard, so you keep working and still see the countdown; only the card takes clicks.
  **Back** brings it to the monitor it came from. See
  [set the card aside](docs/usage.md#set-the-card-aside).
- `returnWhenStarted` (default `false`): a card set aside comes back when its meeting starts.
- Random characters: `themes.playful` may name a strategy, `shuffle` (every character once per
  round) or `daily` (one character a day), that picks the playful character of each card from
  every theme on disk but the professional one. `next` shows who comes, `pin "<theme>"` picks the
  next one, `exclude` / `include` / `excluded` manage the pool. See
  [random characters](docs/themes.md#random-characters).
- Defaults are versioned: a new default never changes the card of an existing install.
  `omarchy-shell ominous defaults` shows what the newer defaults would change for you, and
  `adopt "latest"` takes them. See [defaults across versions](docs/configuration.md#defaults-across-versions).
- A bomb icon in the bar opens a settings panel: the next meeting's time, the settings most
  people change and the playful character; **More settings** opens the rest, the character pool included (**Picked from**, a menu of ticks),
  with **Save to config file**, **Reset settings** and **Terminal commands**; then **Test card**
  and **Open config**. Each setting and button explains itself in a tooltip; a tall panel scrolls. A new
  install puts it on the bar; an install that had Ominous before adds it with
  `omarchy bar put io.github.tuland.ominous`. See [bar panel](docs/panel.md).
- Turning Ominous off: on a fresh install, dragging the icon off the bar or one
  `omarchy plugin disable io.github.tuland.ominous` stops the alerts too. An install that had
  Ominous before keeps its older plugin record, so the drag or a first `disable` removes only
  the icon, and a second `disable` stops the alerts.
- `set`, `reset` and `mode` commands: save a setting as the panel does, drop it, or choose the
  mode. Panel values are saved apart from `ominous.json`, and win over it until you save them
  to it. `reset "all"` (**Reset settings**) drops every one, with the mode chosen on the card;
  the pool stays. See [settings from the panel](docs/configuration.md#settings-from-the-panel).
- `save` (**Save to config file**): moves the panel's settings, the mode chosen on the card and
  the characters into `ominous.json`, keeping the file as it was in `ominous.json.bak`. Only
  real choices are written, the join hosts as their changes; a file that does not read, holds an
  ignored value or changed since Ominous read it is left as it is. See
  [saving to the file](docs/configuration.md#saving-to-the-file).
- `help` (**Terminal commands** in the panel): the commands, one line each.
- `demo "<scene> <seconds>"`: the bar panel on the focused monitor with made-up data and one of
  four looks (`basic`, `more`, `strategy`, `changed`), for screenshots without your calendars,
  hosts or settings. It ends by itself after at most 60 seconds, at `demo 0` or at a click
  outside the panel; meanwhile the commands that change something are refused. `status` shows
  `demoSeconds` and the panel's place. See [commands](docs/usage.md#commands).
- The README shows the card in both modes, the characters calm and angry, and the bar panel.
  The panel has its own page, [Bar panel](docs/panel.md), with a picture of each of its looks;
  [Themes](docs/themes.md) shows each character's phases frame by frame and its angry animation.
- Diagrams of the character's phases against the meeting, the card's states and keys, and where
  settings live ([Using Ominous](docs/usage.md), [Configuration](docs/configuration.md)).
- For screenshots, a summon payload may carry `still`: the card draws at a fixed time and holds
  one sprite frame, while input keeps the real clock. Only the screenshot tools send it.
- Calendars and join hosts from the panel: choose the calendars that alert from OmaCal's list,
  and tick meeting services or add hosts in a menu.
- `joinServicesRemove`, `joinHostsAdd` and `joinHostsRemove` change the default join hosts
  without copying the whole list, so services added to the defaults later still arrive. See
  [join hosts](docs/configuration.md#join-hosts).
- Each character has an emoji, shown beside it in the panel; a theme of your own may set one.
- Under the panel's header, a short line shows only while something set from the panel, the card
  or `theme` is not in `ominous.json` yet; its tooltip says how to save it there.
- A [glossary](docs/glossary.md) of the words the card, the panel and the docs use.
- When the `omacal` command is not found, the panel's header says **OmaCal not found** instead
  of "No meeting ahead"; hovering it says to install OmaCal from omacal.app. See
  [Bar panel](docs/panel.md).
- The README says that installing Ominous does not install OmaCal: install it first, from its
  own site.

### Changed
- New installs open the card in playful mode with `shuffle`. Existing installs keep professional
  mode and `marine`; run `omarchy-shell ominous defaults`, then `adopt "latest"`, to switch.
- A change to the meeting in your calendar updates the open card where it is, instead of moving
  it to the focused monitor.
- The tense intro plays whole or not at all: when tense has less time than the intro (a short
  `tenseSeconds`, or a card that opens late), the character starts in the loop instead of a
  cut-off close-up. With the shipped characters, `tenseSeconds` 3 to 7 shows the loop only.
- A test, a preview or an alert over an open card starts as a new card (its own tense timing,
  intro and jolt); a change to the meeting on screen still only updates it.
- The `marine` is redrawn: a 40x40 bust of a helmeted soldier in a camouflage shirt. Tense is a
  standoff with darting eyes, a sweat drop and one close-up on his stare; angry ignites (his eyes
  catch fire, flames and sparks rise around him) and then alternates a burst of maniacal laughter
  with a longer furious yell.
- The `marine`'s relaxed eyes are redrawn: both the same size, mirrored on his face, with
  lighter brows above them.
- The `shiba` is redrawn: a 40x40 bust of a red shiba. Tense has darting eyes, a sweat drop and
  one close-up; angry starts as night falls and its eyes light up, then it barks and snarls in a
  lightning storm, each strike lighting it. The storm never flashes more than twice a second.
- The `boss` is redrawn: a 40x40 bust of an older office manager in a suit. Tense holds his
  temper with darting eyes, a sweat drop and one close-up; angry starts as red climbs his face,
  then he yells and scowls while smoke rises off him and an anger mark trembles over his head.
  Its angry caption is now "Again? The whole team is waiting.", and its tie no longer takes the
  theme's accent and urgent colors.
- Sprites can be up to 40x40 cells (was 32x32). Each cell is now 5 screen pixels at the default
  scale (was 7), so user themes are drawn smaller until they are redrawn.
- The sprite is centred on the card's text, from the title to the caption, and the card grows
  taller when the sprite needs it.
- The caption is drawn in the card's text color, no longer in the phase color.
- The marketplace picture (`preview.png`) shows the marine's calm and angry cards and the other
  characters' faces, in place of a grid of four cards.

### Fixed
- A user theme with an empty frame list in one phase lost its whole sprite on the card; now only
  that phase has no sprite.
- The card vanished, while still counted open, when its monitor was unplugged: it now moves to
  the focused monitor and stays there when the monitor returns. A card is also no longer lost
  when the focused monitor cannot be matched as it opens.
- A card that opened while the screen was locked could be joined or dismissed by the Enter that
  ends the password: it now ignores keys for a second after the unlock, as when it opens.
- The card never goes to the placeholder screen the shell may list when no monitor is left; it
  waits for a real one.
- No more `TypeError` in the shell log when a plugin reload (`omarchy-shell shell
  reloadPlugins`, which marketplace updates run on Omarchy 4.6) catches Ominous reading a file.
- The professional/playful switch is easier to see at rest on light themes.
- The `marine`'s jaw no longer shows grey-green cells beside the mouth in the tense close-up
  and the angry yell.

## [0.3.5] - 2026-12-03

### Fixed
- Compatibility with Qt 6.12 (Omarchy 4.5 and later): the card reaches the theme's colors as
  `Commons.Color`, so Qt's own `Color` type cannot shadow them. The card looks the same.

## [0.3.4] - 2026-12-03

### Changed
- No change for users: the same plugin as 0.3.3. This version marks the commit whose CI check
  passes, the one submitted to the marketplace.

## [0.3.3] - 2026-12-03

### Security
- OmaCal's agenda read is bounded in memory and time: OmaCal runs with at most 512 MiB of
  private writable memory and is stopped after 30 seconds (killed 5 seconds later if needed), so
  a hostile calendar feed cannot make it grow without end, and a hung OmaCal no longer stops
  later refreshes (`status` shows "omacal timed out" in `lastError`; the meetings read before
  keep alerting).

## [0.3.2] - 2026-11-22

### Added
- `omarchy-shell ominous hold <seconds>`: holds real alerts for up to 60 seconds, for
  screenshots; it ends by itself, and `hold 0` ends it at once. A meeting due meanwhile alerts
  right after, if its alert window is still open. `status` shows `holdSeconds`.

### Changed
- A card on screen follows your calendar. When the title, end, place, calendar or link changes,
  the card shows the new values and "Changed in your calendar: …"; Join opens the new link,
  never the old one. When the meeting is removed, declined or moved, the card says so, hides
  Join and closes after a 15-second countdown, or at the meeting's end if sooner (`Esc` or
  Dismiss close it at once), and new alerts wait for the countdown; a moved meeting alerts
  again for its new start while that start is still in its alert window. A card you dismissed does not come
  back.

### Security
- The agenda refresh accepts at most 1 MiB of OmaCal's output (it reads one byte more, to tell).
  A larger output is refused
  (`status` shows "agenda too large" in `lastError`) and the meetings read before keep
  alerting, so a calendar flooded by an outside publisher cannot make the shell hold all of it.

## [0.3.1] - 2026-11-13

### Fixed
- Omarchy 4.5: a `TypeError` in the shell log on start (`reloadUserFile ... is not a function`),
  after which the user themes folder was not watched until a restart. The theme and state files
  now load as soon as their folders exist, and a theme saved in a folder Ominous has just created
  is picked up, and listed by `themes`, without a restart.
- A `null` entry in the agenda no longer stops every alert; it is skipped.
- `theme` answers "not ready yet, try again" in the moment after the shell starts, before the
  theme folders are read, instead of losing the choice or calling a theme not found.

## [0.3.0] - 2026-10-08

### Added
- `joinHosts` in `ominous.json`: the meeting hosts where Join is selected first (subdomains
  included). The default holds 17 hosts of the main services, FaceTime included, each the
  narrowest host that covers the service's meeting links (`v.ringcentral.com`, not
  `ringcentral.com`); a recognized host means the service, not that the meeting is genuine.
  Your list replaces it, and other meeting hosts sit commented out in
  `omarchy-shell ominous config` and in the example file, ready to enable.
- A "?" with a tooltip next to Join when the link's host is not recognized, shown while Join is
  selected and on hover or click.
- `ominous.json` may hold `//` comments, a comma after the last item and a leading byte order
  mark, so an option can sit commented out until you want it; a file of only comments is the
  same as an empty one.
- Keys in `ominous.json` that Ominous does not use are named in `omarchy-shell ominous status`
  (`unknownKeys`) and in the shell log, so a misspelt key no longer does nothing in silence.
  Values it refuses (out of range, wrong type, an invalid `joinHosts` entry) are named in
  `ignoredValues` and the log. `status` also reports `configError` when the file cannot be read.
- `omarchy-shell ominous config` prints your complete config: every key with a one-line comment,
  your values and the defaults for the rest, so a key added by an update shows up. It only
  prints; Ominous still never writes `ominous.json`.
- `docs/ominous.example.jsonc` (every key at its default) and `docs/ominous.schema.json`, a JSON
  Schema that lets editors complete the keys and flag a wrong value.

### Changed
- **A link to a host that is not in `joinHosts` opens with Dismiss selected**, so `Enter` no
  longer opens it; choose Join on purpose. If you use a service outside the default, add its
  host to `joinHosts`.
- `leadSeconds` set to `null`, `""` or a boolean, and `dim` set to `""` or a boolean, no longer
  read as `0` or `1`: the default is used and `status` lists the value in `ignoredValues`.
  (`dim: null` still means the theme's scrim.)
- The Join button shows the host the browser really opens ("Join on evil.example"), not
  "Join on browser". A link such as `https://meet.google.com@evil.example/` is read as
  `evil.example`. A character outside plain ASCII in a host is shown as its `\uXXXX` escape, and
  the tooltip cuts a very long host, so a link cannot make the button or the tooltip lie.
- The card's first-second input guard now waits for a pause: a key pressed while the card is
  guarded starts the second again, so someone still typing when the card appears cannot join
  or dismiss it with a stray `Enter` or space.
- Invitations you have not answered share one card per minute: once a card fires, every
  unanswered meeting that starts within the next minute counts as alerted. A meeting you
  accepted or organize always gets its own card, and comes first at the same time.
- An `ominous.json` that exists but cannot be read (permissions, a directory) is reported in
  `configError` and the log; a missing file still is not.
- The JSON Schema accepts what Ominous accepts: decimal seconds and numbers in `calendars`.

### Security
- A meeting link that contains `$` is ignored. The browser is started through `systemd-run`,
  which expands `${VAR}` in its arguments, so a link such as
  `https://evil.example${HOME}@meet.google.com/` could be shown as Meet and open
  `evil.example`, or send environment values to the site. Links with a control character, a `%`
  escape in the host, or more than 2048 characters are ignored too, and so are links with
  `--private`, which the browser launcher rewrites inside the link
  (`meet--private.example` would open `meet--incognito.example`).
- A flood of invitations no longer takes the screen and the keyboard every five seconds:
  anyone can send an invitation, and a calendar may add it until it is declined. It now gives
  at most one card a minute, however the invitations' starts are spread.
- A meeting link with no host (`https:///example.com`) is no longer shown as a Join button, a
  host with anything but letters, digits, hyphens and dots is never recognized, and the title,
  place and calendar name are cut to one line (line breaks and text-direction overrides become
  spaces), so a calendar's owner cannot stretch the card or hide the host.
- The calendar name on the card's top line is shown as plain text. Before, a name that looked
  like markup was rendered as rich text, so the owner of a shared calendar could make the card
  load an external image (`<img src="https://...">`) when an alert opened. Every text on the
  card is now plain text, and a test keeps it so.
- Theme captions are cleaned like calendar text and clipped to their line, and a theme with
  more than 64 frames in a phase has no sprite; an alert payload sent by hand gets the config's
  ranges.

## [0.2.0] - 2026-10-05

### Changed
- **New plugin ID: `io.github.tuland.ominous`** (was `tuland.ominous`), the namespaced form the
  Omarchy plugin marketplace asks for. If you installed 0.1.0, remove it with
  `omarchy plugin remove tuland.ominous`, then install again as the README shows. Your
  `ominous.json` and the `omarchy-shell ominous` commands stay the same.
- The plugin is now called "Ominous Meeting".
- The documentation moved from the README to `docs/`.

### Added
- Three phases: relaxed when the card appears, tense shortly before the start
  (`tenseSeconds`), angry once the meeting has started. Each has its own color.
- A playful mode with original pixel-art characters: `marine`, `shiba` and `boss`. Switch it on
  the card or with `M`; the choice is remembered.
- Themes as JSON files, shipped or your own in `~/.config/omarchy/ominous/themes/`. Choose them
  with `omarchy-shell ominous themes` and `theme <name> [mode]`, or with the `themes` key.
- `omarchy-shell ominous preview "<phase> <mode>"` holds the card in one phase.
- `onlyWithLink`: alert only for meetings with an `https://` join link.
- `mode`: the mode used until you first switch.

## [0.1.0] - 2026-10-05

### Added
- A big card in the middle of the focused monitor before each meeting, fed by OmaCal
  (`omacal agenda --json`). It stays until dismissed or until the meeting ends; Join opens the
  `https://` link.
- Configuration in `~/.config/omarchy/ominous.json`: `calendars`, `leadSeconds`, `dim`.
- `omarchy-shell ominous test` and `status`.

[Unreleased]: https://github.com/Tuland/ominous/compare/v0.5.0...HEAD
[0.5.0]: https://github.com/Tuland/ominous/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/Tuland/ominous/compare/v0.3.5...v0.4.0
[0.3.5]: https://github.com/Tuland/ominous/compare/v0.3.4...v0.3.5
[0.3.4]: https://github.com/Tuland/ominous/compare/v0.3.3...v0.3.4
[0.3.3]: https://github.com/Tuland/ominous/compare/v0.3.2...v0.3.3
[0.3.2]: https://github.com/Tuland/ominous/compare/v0.3.1...v0.3.2
[0.3.1]: https://github.com/Tuland/ominous/compare/v0.3.0...v0.3.1
[0.3.0]: https://github.com/Tuland/ominous/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/Tuland/ominous/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/Tuland/ominous/releases/tag/v0.1.0
