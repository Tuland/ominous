# Glossary

The words Ominous uses, on the card, in the bar panel, in the commands and in these docs. One
thing has one name: when a label and a config key differ, the table says which goes with which.

## Card

| Term | Meaning |
|---|---|
| **Card** | The alert in the middle of the screen before a meeting. |
| **Veil** | The darkened screen around the card. Its opacity is `dim`: the one of Omarchy's theme (**Default**), or one of yours (**Custom**). |
| **Phase** | How close the meeting is: **relaxed** when the card appears, **tense** shortly before the start, **angry** once the meeting has started. |
| **Countdown** | The time left to the start, or since it, in large figures. |
| **Caption** | The one line under the countdown, said by the character: ours, or yours from [`captions`](configuration.md). |
| **Join**, **Dismiss** | The card's two buttons: open the meeting's link, or close the card. Join shows the service or the host: **Join on …** ("Join on Meet"). |
| **Set aside** | The card moved to another monitor with **Next monitor** (`N`): no veil, no keyboard. **Back** brings it home. |
| **Cancelled in your calendar** | The card's note when its meeting is marked cancelled: like a removed meeting, it closes after a countdown. |
| **Test card** | A synthetic meeting one minute away, with all three phases (`omarchy-shell ominous test`). |

## Meetings

| Term | Meaning |
|---|---|
| **Meeting** | A calendar event that can alert: not all-day, not cancelled, not declined, not quiet. |
| **Quiet** | An event whose title is on OmaCal's Quiet events list; it never alerts. |
| **Link** | The meeting's `https://` conference link from OmaCal, or from the calendar file. |
| **Calendar file** | An export of your calendar saved as `~/.config/omarchy/ominous.ics`, read only while OmaCal is not found. |
| **Join host** | A meeting host where Join is selected first. |
| **Alert window** | The time in which a meeting's card may open: from the moment the card appears until two minutes after the start. |

## Modes and characters

| Term | Meaning |
|---|---|
| **Mode** | **Professional** or **Playful**: which theme the card uses (`omarchy-shell ominous mode`). |
| **Theme** | One file of colors and, for a character, pixel art and captions (`omarchy-shell ominous theme`). |
| **Character** | A playful theme with pixel art: marine, shiba, boss, or one you add. |
| **Playful character** | The playful mode's theme, or a strategy. |
| **Strategy** | `shuffle` or `daily`: picks the character for you (`daily` keeps one for the day). |
| **Next character** | The character the next card will show; with a strategy you can choose it (`omarchy-shell ominous pin`). |
| **Pool** | The characters a strategy picks from; in the panel, **Picked from**, with how many are in play (`omarchy-shell ominous exclude`, `omarchy-shell ominous include`). |
| **Intro**, **Loop** | A phase's frames that play once when it starts, then the ones that repeat until it ends (`loopFrom` in a theme file). |
| **Jolt** | The sideways shake of an angry character, once: as it turns angry, or, with an angry intro, as its loop begins. |
| **Filmstrip** | A few frames of each phase of a character, in order and captioned, in [Themes](themes.md); beside it, the angry phase as it plays. |
| **Emoji** | The sign beside a character in the panel, from its theme; for a strategy, its group's: 🎲 for the random ones (`shuffle`, `daily`). |

## Settings

Each label of the bar panel, its key in `ominous.json`, and the command that sets it.

| Label | Key | Command |
|---|---|---|
| Only meetings with a link | `onlyWithLink` | `omarchy-shell ominous set "onlyWithLink true"` |
| Calendars | `calendars` | `omarchy-shell ominous set 'calendars ["work"]'` (`[]` = all) |
| Join hosts | `joinServicesRemove`, `joinHostsAdd`, `joinHostsRemove` | `omarchy-shell ominous set 'joinServicesRemove ["Webex"]'` |
| Card appears | `leadSeconds` | `omarchy-shell ominous set "leadSeconds 90"` |
| Turns tense | `tenseSeconds` | `omarchy-shell ominous set "tenseSeconds 15"` (0 = never) |
| Full tense animation | `fullTenseIntro` | `omarchy-shell ominous set "fullTenseIntro true"` |
| Veil | `dim` | `omarchy-shell ominous set "dim 0.6"`, or `"dim theme"` for **Default**, the one of Omarchy's theme |
| Back from another monitor | `returnWhenStarted` | `omarchy-shell ominous set "returnWhenStarted true"` |
| Mode | `mode` | `omarchy-shell ominous mode "playful"` |
| Playful character | `themes` | `omarchy-shell ominous theme "shuffle playful"` |

`omarchy-shell ominous reset "<key>"` drops a value set from the panel; `reset "all"` drops every
one, with the saved mode and characters.

## Panel

| Term | Meaning |
|---|---|
| **Bar icon** | The bomb in the Omarchy bar; a click opens the panel. |
| **Panel** | The settings under the bar icon, in four sections: **Meetings**, **Character**, **Timing** and **Card**. The settings used most are always there; the rest are behind **More settings**. |
| **More settings** | The part of the panel that opens with one click: the other settings, by section, and three buttons. Closed each time the panel opens. |
| **Set here** | A value saved from the panel; it hides the same key in `ominous.json` until **Reset**, **Reset settings** or **Save to config file**. |
| **Save to config file** | Moves the values set here, the mode chosen on the card and the characters into `ominous.json`, keeping the old file as `ominous.json.bak` (`omarchy-shell ominous save`). |
| **Reset settings** | Brings every setting back to `ominous.json` or the default, the mode too; the pool stays (`omarchy-shell ominous reset "all"`). |
| **Terminal commands** | Opens a terminal with the list of commands (`omarchy-shell ominous help`). |
| **Open config** | Opens `ominous.json` in your editor. |
| **OmaCal not found** | The panel's header line when the `omacal` command was not found, there is no calendar file and no meeting is ahead; under it, what to do: install OmaCal from omacal.app, or save a calendar file. |
| **Calendar file, 3 days old** | The panel's caption while the calendar file is the source: the days since the file last changed, or why it cannot be read and what to do. |

## Languages

See [Languages](usage.md#languages).

| Term | Meaning |
|---|---|
| **Ready to use** | A language that Ominous shows by itself when it is Omarchy's. |
| **To unlock** | A language that Ominous has and that is not ready to use, such as one written by an AI that no person has checked: it shows only with [`allowAiTranslations`](configuration.md). |

## Commands

Every command is `omarchy-shell ominous <command>`; see [Usage](usage.md#commands).

| Term | Meaning |
|---|---|
| **Preview** | One phase held on screen, in another language on request (`omarchy-shell ominous preview`). |
| **Status** | What Ominous is doing, as JSON, never with a meeting title (`omarchy-shell ominous status`). |
| **Defaults** | The defaults of a version; newer ones are taken with `omarchy-shell ominous adopt`. |
| **Hold** | A short pause of real alerts, for screenshots (`omarchy-shell ominous hold`). |
| **Demo** | The bar panel shown for a short while with made-up settings, a chosen look and, on request, another language, for screenshots (`omarchy-shell ominous demo`); nothing can be changed meanwhile. |

## Retired terms

Older words for the same things, no longer used in the docs or the panel:

| Retired | Use instead |
|---|---|
| sample | Test card |
| notification | Card |
| scrim | Veil |
| Theme (the Veil's choice) | Default |
| skip | Never (Turns tense, 0) |
| lead time | Card appears (`leadSeconds`) |
| Come back when it starts | Back from another monitor (`returnWhenStarted`) |
| Back from another monitor at start | Back from another monitor (`returnWhenStarted`) |
| Full tense intro | Full tense animation (`fullTenseIntro`) |
