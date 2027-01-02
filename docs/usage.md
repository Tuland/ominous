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

In the playful mode the character follows the same clock. The frame numbers below are those of
the shipped characters; a [theme of your own](custom-themes.md) sets its own with `loopFrom`.

```mermaid
flowchart LR
  appear(["Card appears<br/>leadSeconds before the start"]) --> relaxed["relaxed<br/>one still frame"]
  relaxed -->|"tenseSeconds before the start"| tense["tense<br/>intro: frames 0-7, once (7.2 s)<br/>then loop: frames 8-11"]
  tense -->|"the start"| angry["angry<br/>intro: frames 0-9, once (1.2 s)<br/>then loop: frames 10-33<br/>one jolt as the loop begins"]
  angry -->|"the meeting ends"| closed(["Card closes"])
```

When tense has less time left than its intro, it starts on the loop; `fullTenseIntro` moves
tense earlier so the intro plays whole. A card that opens after the start goes straight to
angry. `Esc`, Dismiss or Join close the card in any phase. On Omarchy 4.6.2 and later, Close all
windows (`Ctrl+Alt+Delete`) closes the card, which does not reopen, and the bar panel, which ends
a running demo.

While the card is open, it follows your calendar (read once a minute):

- If the title, end, place, calendar or link changes, the card shows the new values and a line
  such as "Changed in your calendar: link". The usual rule picks the selected button for the
  new link, and input is ignored again for a second.
- If the meeting is removed, cancelled, declined, made quiet in OmaCal or moved to another time,
  the card keeps what it showed, hides Join, and says so ("Removed from your calendar",
  "Cancelled in your calendar", "Declined in your calendar", "Quiet in OmaCal", "Moved to
  15:00") with a countdown: it closes after 15 seconds
  (or when the meeting ends, if sooner), or at once with `Esc` or Dismiss. A moved meeting alerts again for its new start while that start is still in its alert window.
  While the countdown runs, a new alert waits for it to end (or for you to close the card).
  OmaCal 6.8 and later leave declined meetings out of the agenda, so a meeting you decline while
  its card is open reads as "Removed from your calendar". The closing is logged with the event
  id and its kind, never the title, place or calendar:
  `journalctl --user -t omarchy-shell --grep "ominous: card for event"`.
- A card you dismissed does not come back for a change.

Which meetings alert:

- Only calendars listed in `calendars` (all of them when the list is empty); see
  [configuration](configuration.md). The list names OmaCal's calendars: it never hides a meeting
  of the [calendar file](#the-calendar-file).
- All-day events, cancelled meetings and declined invitations never alert.
- Meetings OmaCal marks quiet never alert: the titles listed under Settings → Menu bar → Quiet
  events (OmaCal 6.10.0 or later). To get a card for one, remove its title from that list.
- When a meeting reaches its alert window without a card, the shell's log says why, once, by
  event id and rule (`cancelled`, `declined`, `quiet`, `allDay`, `noLink`, `calendar`), never by
  title:
  `journalctl --user -t omarchy-shell --grep "ominous: no alert"`.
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
  link **Dismiss** is selected, the button shows the real host ("Join on evil.example"), and a line
  over the buttons says that the site is not recognized, or that the URL may be fake, as it has
  unusual letters. For a site you trust, add its host to `joinHosts`: Join is then the default for it.
- `Esc` or a click outside the card: dismiss.
- `M`, or the small switch at the top right: flip between the **professional** and the
  **playful** mode. The choice is remembered for the next alerts; see [themes](themes.md).
- Input in the first second is ignored, so a keystroke already on its way cannot join or dismiss
  an alert you have not read. A key pressed in that second starts it again: while you keep
  typing, the card waits, and it takes keys once you pause for a second.

```mermaid
stateDiagram-v2
  [*] --> Guarded: the card opens
  Guarded --> Ready: one second with no key
  Guarded --> Guarded: a key (ignored, the second starts again)
  Ready --> Ready: ← → Tab choose, M flips the mode
  Ready --> Aside: N or Next monitor (the guard starts again)
  Aside --> Guarded: Back, or the start with returnWhenStarted and no closing countdown
  Ready --> Guarded: its monitor unplugged, or the keyboard back after a lock
  Ready --> [*]: Join clicked, or Enter or Space on it (opens the link)
  Ready --> [*]: Esc, Dismiss (clicked, or Enter on it), a click outside
  Aside --> [*]: Join or Dismiss clicked
```

In any state the card also closes when the meeting ends or a closing countdown ends. Set aside
(below), it takes clicks on Join, Dismiss and Back only, after the same one-second guard, and
no keys.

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

The bomb in the bar opens a panel with the settings used most; it has its own page:
[Bar panel](panel.md).

## Languages

The card and the bar panel, tooltips and questions included, are in the language set in Omarchy
(`omarchy language it`) when it is ready to use. In any other language they are in English, unless you unlock it.

| Ready to use | Code |
|---|---|
| English | `en` |
| Italian | `it` |
| Brazilian Portuguese | `pt-BR` |

| To unlock | Code |
|---|---|
| Arabic | `ar` |
| Bengali | `bn` |
| Danish | `da` |
| German | `de` |
| Spanish | `es` |
| Finnish | `fi` |
| French | `fr` |
| Hindi | `hi` |
| Indonesian | `id` |
| Japanese | `ja` |
| Korean | `ko` |
| Dutch | `nl` |
| Polish | `pl` |
| European Portuguese | `pt` |
| Swedish | `sv` |
| Turkish | `tr` |
| Ukrainian | `uk` |
| Urdu | `ur` |
| Chinese (Simplified) | `zh-CN` |

These were written by an AI and no person has checked them, so a text may be wrong.
To use one when it is Omarchy's language, put `"allowAiTranslations": true` in [`ominous.json`](configuration.md). The
bar panel follows at once; **Test card** shows a card. Take the key out to go back to English. Spanish, Arabic and
Bengali are one for every country: Spanish shows with `omarchy language es-MX` too. Chinese is the simplified one: with
`omarchy language zh-TW` Ominous stays in English.

A text with no translation yet is in English, and in some languages the soldier, `marine`, speaks English on purpose.
All in English after an update? Restart the shell: `omarchy restart shell`.

These stay the same in every language:

- what you wrote: a meeting's title, place and calendar name, and your
  [own phrases](themes.md#change-a-phrase);
- names: the characters, `shuffle` and `daily`, the keys of `ominous.json`, files and sites;
- the replies of the `omarchy-shell ominous` commands, `status`, the shell's log, and the comments of
  the `ominous.json` that Ominous prints or saves: English. A bar that replaces Omarchy's shows those
  replies in the panel as they are;
- times, in the 24-hour form. Weekdays, counts and percentages follow the language on the screen.

To correct a text or add a language, see [Translations](contributing/translations.md).

## The calendar file

When the `omacal` command is not found, the meetings come from
`~/.config/omarchy/ominous.ics`; how to export it is in the [README](../README.md#without-omacal).
While the command exists the file is not read: an OmaCal error or timeout keeps the meetings
already in use. A changed file is read again at the next poll.

- **Join link:** the first of `X-GOOGLE-CONFERENCE`, `X-MICROSOFT-SKYPETEAMSMEETINGURL` and
  `CONFERENCE` that the event holds, then checked as OmaCal's links are. A link in the location,
  the description or `URL` is not one. No setting changes this list.
- **Your answer:** when the calendar's name (`X-WR-CALNAME`) is an e-mail address, the attendee
  with that address is you: a meeting you declined gets no card. Without it, every meeting counts
  as an invitation not yet answered.
- **Cancelled** events never alert. OmaCal's quiet events do not apply.
- **Times:** a time zone is read from the file's own definition; a time without a zone is local
  time. An end or a duration more than 100 years after the start reads as none.
- **Recurring meetings:** daily, weekly, monthly and yearly rules, with removed and moved
  occurrences.
- **Not read**, and counted in `status` as `unreadEvents`: events in a time zone the file does
  not define, series with added dates (`RDATE`), "this and all following" changes or another
  rule part, and series too long to walk.
- **Limits:** 8 MiB, 20,000 events, 20,000 excluded dates, and fixed bounds on the work a
  recurrence or a time zone may take (an interval of at most 1,000). A file over the size, event
  or excluded-date limit, or cut short, never replaces the meetings in use.

## Commands

```bash
omarchy-shell ominous test                     # a synthetic meeting one minute away: all three phases in a minute
omarchy-shell ominous preview "tense playful"  # land in one phase and stay there
omarchy-shell ominous preview "tense lang=it"  # the same, in another language of Ominous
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

`preview` takes `<relaxed|tense|angry> [professional|playful] [lang=<code>] [title...]`. Without a mode
it uses the current one and saves nothing; a long title is a quick way to check that text fits.
`lang=<code>` shows that card in a language of Ominous, ready to use or not, and nothing else changes:
Omarchy, the bar panel and the next card keep their language. A code Ominous has no texts for is
refused, with the ones it has.

`hold` is for development: while it lasts no alert opens and an open card is not updated, and
it ends by itself (a shell restart ends it too). A meeting due meanwhile alerts right after,
if its alert window is still open. `status` shows the seconds left as `holdSeconds`.

`demo` is for development too: `demo "<scene> <seconds> [lang=<code>]"` opens the bar panel on
the focused monitor with made-up settings (calendars `work@example.com` and `Personal`, the
built-in join hosts, the shipped characters, a start 30 minutes away) and one of five looks:
`basic` (the rows always shown), `more` ("More settings" open), `strategy` (a strategy, the next
character and "Picked from" with one character left out), `changed` (settings changed here, with
their Reset) or `file` (as `basic`, with a calendar file named `work@example.com`, three days
old, as the source). `lang=<code>` is as in `preview`, for the whole panel, its menus too. The
panel takes the keyboard while it is open. The demo ends by itself after at most 60 seconds,
with `demo 0`, when you close the panel (Close all windows included), or with a shell restart;
meanwhile `status` shows the made-up settings (with `demoScene`, `demoSeconds` and `demoPanel`,
where the panel is in a capture of its monitor), and every command that would change a setting
or a file, open a card or read OmaCal answers "demo running: nothing changed", from the panel or
a terminal. It opens the panel only on Omarchy's own bar.

`test` and `preview` show the next playful character without using it up.

`status` never prints meeting titles.

`status` names where the meetings come from in `agendaSource` (`omacal`, `calendarFile`, or ""
before the first read), and gives each source's state in `agendaSources`: `inUse` and `error`,
the kind of its last failed read ("" when it worked), and for the calendar file `changedAt` (when
it last changed) and `unreadEvents` (events it could not read). `lastError` is the text of the
error of the source in use, or of OmaCal's when none is.

## The shell's log

The service writes one line to the shell's log each time something changes, never on every
poll: a card opened or the reason a meeting got none, what happened to the card on screen after
a refresh (forgotten, closed, updated), a state file applied, a hold or a demo started and
ended, a change of meeting source, and the error of the agenda, the calendar file or the calendar
list once, with one more line when reads work again.
What failed or was refused is a warning. A line names keys, event ids and fixed words only:
never a title, place or calendar name, and a refused value of `ominous.json` or `overrides.json`
by its key (`status` shows the value). The card adds one line when it ignores input in the
second after it opens, moves or gets the keyboard back. To read them:

```bash
journalctl --user -t omarchy-shell --grep "ominous:"
```

`status` shows the last line as `lastEvent` and its time as `lastEventAt`; during a demo they
are empty, as every value of yours.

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
