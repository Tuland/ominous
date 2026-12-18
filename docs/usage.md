# Using Ominous

## What the card does

The card appears `leadSeconds` before a meeting (one minute by default), in the middle of the
focused monitor over a dimmed screen, and goes through three phases, each with its own color:

- **relaxed** when it appears;
- **tense** in the last `tenseSeconds` before the start (15 by default; `fullTenseIntro` can
  start it a little earlier so the character's tense intro plays whole, see
  [Configuration](configuration.md#tense-timing));
- **angry** once the meeting has started: red, and it stays until you dismiss it or the meeting
  ends.

While the card is open, it follows your calendar (read once a minute):

- If the title, end, place, calendar or link changes, the card shows the new values and a line
  such as "Changed in your calendar: link". The usual rule picks the selected button for the
  new link, and input is ignored again for a second.
- If the meeting is removed, declined or moved to another time, the card keeps what it showed,
  hides Join, and says so ("Removed from your calendar", "Declined in your calendar",
  "Moved to 15:00") with a countdown: it closes after 15 seconds (or when the meeting ends, if
  sooner), or at once with `Esc` or Dismiss. A moved meeting alerts again for its new start while that start is still in its alert window.
  While the countdown runs, a new alert waits for it to end (or for you to close the card).
- A card you dismissed does not come back for a change.

Which meetings alert:

- Only calendars listed in `calendars` (all of them when the list is empty); see
  [configuration](configuration.md).
- All-day events and declined invitations never alert.
- With `onlyWithLink`, only meetings with an `https://` join link alert.
- A meeting that started less than two minutes ago still alerts, to cover a suspend, a shell
  restart or a late sync.
- Invitations you have not answered share one card per minute of start times: once a card
  fires, every unanswered meeting that starts at the same time or within the next minute counts
  as alerted.
  Anyone can send you an invitation, and a calendar may add it until you decline it, so a flood
  of them gives at most one card for each minute of start times, not one every few seconds. A meeting you accepted or
  organize always gets its own card, and comes first. Invitations a minute or more apart still
  alert one by one, as any calendar reminder does.

## On the card

- Two buttons, **Join on …** (selected for a recognized link) and **Dismiss**: `←`/`→` or `Tab` move between them,
  `Enter`/`Space` or a click activates. Only `https://` links are opened.
- Join is selected only for a link to a [recognized host](configuration.md#join-hosts). For any other
  link **Dismiss** is selected, the button shows the real host ("Join on evil.example") and a
  "?" explains that the link is not recognized: the tooltip shows when you move to Join, on
  hover and on a click of the "?". Add the host to `joinHosts` to make Join the default for it.
- `Esc` or a click outside the card: dismiss.
- `M`, or the small switch at the top right: flip between the **professional** and the
  **playful** mode. The choice is remembered for the next alerts; see [themes](themes.md).
- Input in the first second is ignored, so a keystroke already on its way cannot join or dismiss
  an alert you have not read. A key pressed in that second starts it again: while you keep
  typing, the card waits, and it takes keys once you pause for a second.

## Set the card aside

With two or more monitors the card has a **Next monitor** button, and `N` does the same: the card goes
to the next monitor, left to right (then top to bottom), back to the first after the last. There
it is set aside, so you can keep working and still see the countdown:

- no veil and no keyboard: keys go to your windows, and a click next to the card reaches the
  window under it. The card shows a keyboard sign and "Keyboard free" in place of the key hints;
- **Join**, **Dismiss** and **Back** take clicks, after the same one-second guard. `Esc` does
  not reach the card: a countdown to close ("Removed from your calendar - closing in N s") ends
  with a click on Dismiss or at zero;
- **Back** brings the card to the monitor it came from as a normal card: veil, keyboard and the
  one-second guard (to the focused monitor, or the first one, if that one is unplugged meanwhile). It also shows on
  the last monitor left when the others are unplugged;
- when the meeting starts the card stays aside and turns angry, unless
  [`returnWhenStarted`](configuration.md) is `true`: then it comes back as with Back (not while
  it counts down to close).

A change to the meeting in your calendar updates the card where it is, aside or not; only a new
alert opens on the focused monitor.

## Bar panel

A click on the bomb in the bar opens the panel. Its header shows the next meeting's start
("Next meeting 14:30", the weekday first when it is not today), never its title; the same line
is the icon's tooltip. Under it, while something is set here and not yet in `ominous.json` (a
setting, or the mode or a theme chosen on the card, in the panel or with `theme`), a short line
says so; its tooltip says that these win over the file until you save them with **Save to config
file**. Then the settings, in four sections; what each does
shows on its name, as a tooltip. Only the ones used most are always there: **Only meetings with
a link**, **Calendars**, **Mode**, **Playful character** (with a strategy, the **Next character**
too) and **Card appears**. The rest wait behind **More settings**, which opens with one click
and is closed each time the panel opens; while it is closed, a hint beside it says when one of
them was changed here or the pool leaves a character out.

- **Meetings:** **Only meetings with a link**; **Calendars**, **All** or **Choose** and the
  ones you tick in a menu of OmaCal's calendars; and **Join hosts**, "Built-in list" until you
  change it: its menu has one entry per meeting service, the optional hosts, and a field to add
  your own. Only the changes are saved (see [Join hosts](configuration.md#join-hosts)), so
  services added to the defaults later still arrive. The ticks apply as the menu closes. **Choose**
  starts from the calendars in `ominous.json`, else all of them ticked; a host you added and
  untick is removed. While a list set here hides the one in `ominous.json`, a note under it says
  what **Reset** gives back.
- **Character:** **Mode** (Professional or Playful) and the **Playful character**, a character or
  a strategy (🎲 for the random ones): a switch picks Characters or Strategies, and a menu lists that group. With a strategy, also the **Next character** and **Picked from**, the pool, with how many characters are in play: a menu where a tick keeps a
  character in and no tick leaves it out (two always stay in).
- **Timing:** **Card appears** and **Turns tense**, in seconds before the start (Turns tense 0 =
  never), and **Full tense intro**.
- **Card:** the **Veil**, how dark the screen around the card gets: **Theme** for the theme's
  own, or **Custom** and a slider from 0 (none) to 1 (black); and **Back from another monitor
  at start**, which brings a card you moved to another monitor back when the meeting starts.

A setting changed here shows **Reset**, which brings back `ominous.json`'s value or the
default; see [Settings from the panel](configuration.md#settings-from-the-panel). **More
settings** ends with three buttons:

- **Save to config file** moves the choices made here, the mode chosen on the card and the
  characters into `ominous.json`, keeping the file as it was in `ominous.json.bak`; see
  [Saving to the file](configuration.md#saving-to-the-file). It asks first.
- **Reset settings** brings every setting back to `ominous.json` or the default, the mode too;
  the pool stays. It asks first.
- **Terminal commands** opens a terminal with the list of commands (`omarchy-shell ominous help`),
  and a prompt under it to try them.

What a save or a reset did, or why it did nothing, shows under the line about the file until
the panel closes. At the bottom, **Test card** shows a test card and **Open config** opens
`ominous.json` in your editor. The words follow the [glossary](glossary.md).

Before the service has read its files, the panel says "Ominous is starting".

## Commands

```bash
omarchy-shell ominous test                     # a synthetic meeting one minute away: all three phases in a minute
omarchy-shell ominous preview "tense playful"  # land in one phase and stay there
omarchy-shell shell hide io.github.tuland.ominous        # close the card from a terminal
omarchy-shell ominous status                   # JSON: config, mode, themes, counts, next start, errors
omarchy-shell ominous config                   # your complete config with comments, defaults filled in; writes nothing; see configuration.md
omarchy-shell ominous calendars                # read OmaCal's calendar list again, for the bar panel's Calendars menu
omarchy-shell ominous themes                   # the themes and which mode uses each; see themes.md
omarchy-shell ominous theme shiba              # choose a theme, or a strategy (shuffle, daily); see themes.md
omarchy-shell ominous next                     # the character the next card will show; see themes.md
omarchy-shell ominous pin "boss"               # show this character on the next real card
omarchy-shell ominous excluded                 # the characters kept out of the pool, and the pool
omarchy-shell ominous exclude "boss"           # keep a character out of the pool (two stay in)
omarchy-shell ominous include "boss"           # put it back
omarchy-shell ominous defaults                 # what newer defaults would change for you; see configuration.md
omarchy-shell ominous adopt "latest"           # take them ("1" goes back)
omarchy-shell ominous set "leadSeconds 90"     # save one setting as the bar panel does; see configuration.md
omarchy-shell ominous reset "leadSeconds"      # drop it: ominous.json's value, or the default, again
omarchy-shell ominous reset "all"              # drop every panel setting, the saved mode and characters
omarchy-shell ominous save                     # move them into ominous.json (backup: ominous.json.bak); see configuration.md
omarchy-shell ominous help                     # the commands, one line each
omarchy-shell ominous mode "professional"      # the mode for the next cards, as the card's switch saves it
omarchy-shell ominous hold 30                  # hold real alerts for 30 s (at most 60), for screenshots; hold 0 ends it
omarchy-shell ominous demo "more 20"           # the bar panel with made-up data for 20 s (at most 60), for screenshots; demo 0 ends it
```

`preview` takes `<relaxed|tense|angry> [professional|playful] [title...]`. Without a mode it uses
the current one and saves nothing; a long title is a quick way to check that text fits.

`hold` is for development: while it lasts no alert opens and an open card is not updated, and
it ends by itself (a shell restart ends it too). A meeting due meanwhile alerts right after,
if its alert window is still open. `status` shows the seconds left as `holdSeconds`.

`demo` is for development too: `demo "<scene> <seconds>"` opens the bar panel on the focused
monitor with made-up settings (calendars `work@example.com` and `Personal`, the built-in join
hosts, the shipped characters, a start 30 minutes away) and one of four looks: `basic` (the rows
always shown), `more` ("More settings" open), `strategy` (a strategy, the next character and
"Picked from" with one character left out) or `changed` (settings changed here, with their
Reset). The panel takes the keyboard while it is open. The demo ends by itself after at most
60 seconds, with `demo 0`, when you close the panel, or with a shell restart; meanwhile `status`
shows the made-up settings (with `demoScene`, `demoSeconds` and `demoPanel`, where the panel is
in a capture of its monitor), and every command that would change a setting or a file, open a
card or read OmaCal answers "demo running: nothing changed", from the panel or a terminal. It
opens the panel only on Omarchy's own bar.

`test` and `preview` show the next playful character without using it up.

`status` never prints meeting titles.

## Limits

- Nothing can draw over a locked screen: an alert fired while locked is waiting when you unlock,
  as long as the meeting has not ended. It ignores keys for a second after the unlock, so the
  Enter that ends your password does not join or dismiss it.
- A suspended laptop is not woken.
- When the monitor showing the card is unplugged, the card moves to the focused monitor (or the
  first one) and stays there when the monitor is plugged back in, even if your workspaces go
  back to it. Keys are ignored for a second after it moves. A card set aside whose monitor
  is unplugged comes back as with Back: to the monitor it came from (else the focused one), as a
  normal card.
