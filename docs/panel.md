# Bar panel

![The bar panel: the next meeting's time, then the settings used most](images/panel-basic.png)

A click on the bomb in the bar opens the panel; `Esc`, a second click or a click elsewhere closes
it. Its header shows the next meeting's start
("Next meeting 14:30", the weekday first when it is not today), never its title; the same line
is the icon's tooltip. When no meeting is ahead because the `omacal` command was not found and
there is no calendar file, the line reads **OmaCal not found** instead, and so does the icon's
tooltip. Under it the panel says what to do: install OmaCal from omacal.app (Ominous does not
install it), or save an export of your calendar as `~/.config/omarchy/ominous.ics`.

While the calendar file is the source (without OmaCal), a caption under the header line says how
old the file is, "Calendar file, 3 days old", or why it cannot be read and what to do ("Calendar
file too large: export fewer meetings"), and hovering the line says "From your calendar file, exported 3 days ago". The age
counts calendar days from the file's last change, so a copy made after its export reads as
younger than the export.
Under it, while something is set here and not yet in `ominous.json` (a setting, or the mode or
a theme chosen on the card, in the panel or with `theme`), a short line
says so and what to open to save them: **More settings**, then **Save to config file**. Until
then Ominous uses these, even where the file differs. Then the settings, in four sections; a name that
does not say it all explains itself in a tooltip. Only the ones used most are always there:
**Only meetings with a link**, **Calendars**, **Mode**, **Playful character** (with a strategy, the **Next character**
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
  what **Reset** gives back. With the calendar file as the source, **Calendars** shows "All
  calendars" and the file's calendar name, with nothing to choose; a choice of OmaCal's calendars
  says "Your OmaCal calendar choice is kept", and counts again once OmaCal is back.
- **Character:** **Mode** (Professional or Playful) and the **Playful character**, a character or
  a strategy (🎲 for the random ones): a switch picks Characters or Strategies, and a menu lists that group. With a strategy, also the **Next character** and **Picked from**, the pool, with how many characters are in play: a menu where a tick keeps a
  character in and no tick leaves it out (two always stay in).
- **Timing:** **Card appears** and **Turns tense**, in seconds before the start (Turns tense 0 =
  never), and **Full tense animation**.
- **Card:** the **Veil**, how dark the screen around the card gets: **Default** for the one of
  Omarchy's theme, or **Custom** and a slider from 0 (none) to 1 (black); and **Back from another
  monitor**, which brings a card you moved to another monitor back when the meeting starts.

A setting changed here shows **Reset**, which brings back `ominous.json`'s value or the
default; see [Settings from the panel](configuration.md#settings-from-the-panel). **More
settings** ends with three buttons:

- **Save to config file** moves the settings made here, the mode chosen on the card and the
  characters into `ominous.json`, keeping the file as it was in `ominous.json.bak`; see
  [Saving to the file](configuration.md#saving-to-the-file). It asks first.
- **Reset settings** brings every setting back to `ominous.json` or the default, the mode too;
  the pool stays. It asks first.
- **Terminal commands** opens a terminal with the list of commands (`omarchy-shell ominous help`),
  and a prompt under it to try them.

A question opens with Cancel selected: the arrows or `Tab` choose, `Enter` answers, `Esc` cancels.

What a save or a reset did, or why it did nothing, shows over the line about the file until you
close it with its ✕ or the panel closes; the same commands in a terminal can say more. At the bottom, **Test card** shows a test
card and **Open config** opens `ominous.json` in your editor. The words follow the
[glossary](glossary.md).

Before the service has read its files, the panel says "Ominous is starting".

## What the panel can show

![More settings open: every setting, then Save to config file, Reset settings and Terminal commands](images/panel-more.png)

**More settings** open: the rest of the settings and the three buttons at its end.

![A strategy as the playful character: Next character and Picked from, with one character left out](images/panel-strategy.png)

A strategy as the **Playful character**: the **Next character** and **Picked from**, here with
one character left out of the pool.

![Settings changed here: each with Reset, the line about the file and the hint beside More settings](images/panel-changed.png)

Settings changed here: each shows **Reset**, the line about the file says they are not in
`ominous.json` yet, and the hint beside **More settings** says one of the hidden ones changed.

The pictures come from `tools/make-doc-images.sh panels`, with made-up data (the `demo`
command): no calendar, host or time of yours.
