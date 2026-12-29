# Design

## Context

See proposal.md, "Why". QML and the tests read the logic as `Logic.<name>` and `L.<name>` through
`logic/index.mjs`, so a name that changes folder changes its callers too: this is not a move
nobody sees, as the last two changes were. Places and counts below were read on `2fb9d70`.

Two facts limit the choices:
- `status`, the shell's log and `ominous.json` also hold words, but programs and `grep` read them.
  They stay in English in every language.
- When the bar gives the widget no service object, the panel talks to the service through the IPC
  commands and gets only their printed text.

## Goals / Non-Goals

**Goals:**
- One folder holds every text a person reads on the card, in the panel and as a reply in the
  terminal, and nothing decides by reading one.
- The first group changes no text, and a comparison proves it (decision 8). The visible changes come
  after it, so each diff shows one kind of change.
- A sentence is one template with its values in it, never joined from pieces.

**Non-Goals:**
- How a language's texts reach `view/`, plural rules other than the English ones, weekday names in
  other languages. `text()` is the one place the next change opens for that; no parameter is added
  for it now.
- The character lines stay in the theme files.
- The words of `status`, of the log and of the config file (decision 2).

## Decisions

### 1. `view/`, beside `logic/`

| Module | What it holds |
|---|---|
| `view/texts.mjs` | `TEXTS`, the English texts of the card and the panel by key (`ui.card.*`, `ui.panel.*`), and `text(key, args)`, which fills `%1`, `%2` and picks `one` or `other` |
| `view/card.mjs` | The card's lines: headline, time and place, countdown, notice, Join button, link warning, key hints, `clockLabel`, and the made-up meetings' words |
| `view/panel.mjs` | `panelModel` and what builds it: `PANEL_ROWS`, the row builders, header, buttons, and the panel's line after a save or a reset |
| `view/terminal.mjs` | The replies of the commands, in English only: `HELP_TEXT`, usages, refusals, `replyText` |
| `view/index.mjs` | Re-exports the four; the one file QML imports (`import "view/index.mjs" as View`) |

`view/` imports modules of `logic/`; `logic/` never imports `view/`. The existing test on the
imports of `logic/` already refuses the second.

The named reason ("New structure only with a named reason"): a planned change it makes easier. The
next change replaces what `text()` reads, and reviews for the translators read one folder.

`panelModel` moves whole. Which rows show and in what order is how the panel presents the
settings, and its builders use most of the panel's texts. What the panel may *do* stays in `logic/`:
`COMMANDS`, `commandRefusal`, `poolCommands`, `calendarsCommand`, `joinDifferences`,
`joinHostsSpecs`, the demo and the `status` builders. `joinEntries` stays too, and returns a kind
(`added`, `optional`) where it returned a sentence.

Texts are looked up when a function runs, never when the module loads: today `PANEL_ROWS`,
`PANEL_BUTTONS` and `CALENDAR_FILE_CAPTIONS` copy the English string at load time, so nothing could
replace it later. They hold keys instead.

Alternatives:
- **A model without texts in `logic/`, and the texts added in `view/`.** Rejected: two passes over
  the same rows, and every row described twice.
- **Texts in one module inside `logic/`.** Rejected: "`logic/` holds no text" is a rule a test can
  check; "this file of `logic/` may" needs a list of exceptions that grows.

### 2. What stays in `logic/`

Words that are values for programs, or part of a file's format:
- `logic/log.mjs`, `agendaErrorText` with `AGENDA_ERROR_TEXTS`, the errors of `pickTheme`,
  `nextCharacter`, `parseConfig` and `parseOverrides`, and `CONFIG_UNREADABLE`: the log and
  `status`;
- the names of the meeting services ("Webex", "Proton Meet"): `joinServicesRemove` stores them, and
  a name is the same in every language;
- the `source` of a theme in the catalog ("user (overrides shipped)"): `status` prints it in
  `characters`;
- `CONFIG_FIELDS` descriptions, `formatConfig` with `configHeader`, `savedConfigText`,
  `configSchema`: comments of `ominous.json`, the example file and the schema. `parseConfig` reads
  that text back.

A test lists these names with the reason. In the rest of `logic/` it refuses a literal of two or
more words, and one equal to a text of `TEXTS` that begins with a capital ("Never", "Theme"). A
single lower-case word ("title", "link") is also an id, and no test can tell the two apart: the
Review reads for those.

### 3. The four decisions that read a text

| Where | Today | After |
|---|---|---|
| `Service.qml:1044` | `source.indexOf("user") === 0` picks the theme folder | `themeCatalog` also gives `folder`, `user` or `shipped` |
| `keysSet`, `logic/config.mjs:386` | looks for the report line `key: value` | `checkConfig` keeps each refusal as `{ key, value }`; a key counts as not set only when the refused value is the file's whole value, as today, so a list with one refused entry stays set. The report lines are made from the same list |
| `NOTICE_FIELDS`, `logic/card.mjs:29` | the field ids are the words the card prints | the ids stay in the payload; the card's words are `ui.card.field.<id>` |
| `BarWidget.qml:237` | compares the reply with `DEMO_REFUSAL` | after a command, `demoScene` of the last `status` read says whether a demo runs, and the rows go back to it |

A strategy's name (`shuffle.json`) in the shipped folder would now be looked for there, and not in
the user's. No such file is shipped, and a user's file still wins.

On the IPC path the widget's own `demoScene` is always "", so it reads the parsed status. A demo
that began after that read needs nothing: the next read brings the scene's values, and the rows are
built again.

**An event without a title** carries an empty title, and the card writes "Meeting": today the logic
puts the word in the payload. This changes a payload, so it waits for group 2. One case differs: a
meeting really called "Meeting" that loses its title now shows the note "Changed in your calendar:
title". It is correct, and rare enough to accept.

### 4. Commands return outcomes, the terminal words them

Each `cmd*` function of `Service.qml` returns an outcome, an object with a `kind` from a closed list
and its values (`{ kind: "ignored", keys: ["leadSeconds"] }`). `next`, `pin`, `exclude`, `include`,
`excluded`, `defaults` and `adopt` already work so (`action`, `reason`) and keep their shape; what
`defaults` keeps names its source, and the words on how to undo it move to the terminal.

The functions of `logic/` that build a reply today return kinds and values too, and their words move
to `view/terminal.mjs`:

| Module | Functions and tables |
|---|---|
| `overrides.mjs` | `setCommand`, `setArguments`, `setValues`, `resetCommand`, `modeCommand`, `sizeRefusal`, `saveRefusal`; `HELP_TEXT`, `SET_USAGE`, `NEXT_ALERT` |
| `themes.mjs` | `themeCommand`, `themeReset`, `themeChoose`, `themeRefusal`; `formatThemeList`, `themeRows`, `themeMarks`, `themeTable`, `THEME_USAGE` move whole |
| `characters.mjs` | `defaultsDiff`; `formatNext`, `formatExclude`, `formatDefaults` and what only they use (`NEXT_REFUSALS`, `EXCLUDE_REFUSALS`, `DEFAULTS_WORDING`, `KEPT_BY`, `defaultsChangeLine`, `defaultsKeptLine`, `defaultsReport`) move whole |
| `card.mjs`, `payloads.mjs`, `panel.mjs` | `holdCommand`; `previewPayload`; `demoCommand`, `commandRefusal` |

`defaultsDiff` gives each kept key with its source only (`panel`, `saved` or `ominous.json`); where
the choice is and how to undo it are words, which `KEPT_BY` adds in the terminal.

`testPayload` and `previewPayload` take the made-up meeting's words as their last argument, and
`Service.qml` passes those of `view/card.mjs`. `tools/still-payload.mjs` calls
`previewPayload(phase)` and reads only its overrides: the call and its result stay the same.

- An IPC function prints `View.replyText(verb, outcome)`. A table has one entry per verb of
  `COMMANDS` that replies with a text; a test ties the two, and another ties each verb's kinds to
  its texts.
- `command()`, which the panel calls, returns the outcome itself.
- `commandRefusal` returns `demo`, `not-ready` or "", and both words are in one table that every
  verb shares.

Alternative: give the panel both the text and the kind. Rejected: the panel could then read the
text again.

### 5. The panel's line after a save or a reset

The line holds 55 characters at the panel's width. Of the 11 forms of the terminal's reply to a
save, 8 are longer, and so is the reply to `reset "all"`. The panel gets its own:

| Outcome | Panel |
|---|---|
| saved | Saved to ominous.json |
| saved, a state file not cleared | Saved, but could not clear %1 |
| nothing to save | Nothing to save: ominous.json already has it all |
| nothing to save, a state file not cleared | Nothing to save, but could not clear %1 |
| cannot be read | Not saved: ominous.json cannot be read |
| changed since read | Not saved: ominous.json has just changed. Try again |
| over 1 MiB | Not saved: ominous.json is over 1 MiB |
| not valid JSON | Not saved: ominous.json is not valid JSON |
| holds refused values | Not saved: first fix %1 in ominous.json |
| holds more than five | Not saved: first fix %1 and %2 more in ominous.json |
| cannot be written | Not saved: %1 cannot be written |
| read back different, old file back | Not saved: the check failed, the old file is back |
| read back different, old file not back | Not saved: the old file is in ominous.json.bak |
| every setting reset | All settings are back to ominous.json or the default |
| reset, a state file not cleared | Not all reset: could not clear %1 |
| a demo runs | A demo is running: nothing changed |
| not ready | Not ready yet. Try again |

The longest without a value has 52 characters. One with a long value wraps (decision 6). Values pass `Logic.cleanText` as today: a key name comes from the file,
which can hold any number of them, of any length. So the text names five, each cut at 40 characters
as the terminal does (`keysToFix`), and counts the rest: with no cut of the whole, it always ends.

On a bar without the service object the panel shows the first 400 characters of the printed reply
(300 before). Reading a kind out
of that text would break the rule this change closes, and a second, machine-readable reply for one
rare bar is not worth a new command.

### 6. The visible changes

| Text | Was | Becomes |
|---|---|---|
| Label of `returnWhenStarted` | Back from another monitor at start | Back from another monitor |
| Join hosts, one difference | 1 changes | 1 change |
| A refused host | Not a host name: write only the host, such as meet.example.com | Not a host name. Example: meet.example.com |
| Tooltips of Open config and Save, the save question | choices made here | settings made here |
| Tooltip of Playful character | ... a strategy that picks one for each card. | ... a strategy that picks one for you. |
| Tooltip of Turns tense | This is when tense starts. | This is when the tense phase starts. |
| Glossary, Strategy | picks a different character for each card | picks the character for you (`daily` keeps one for the day) |
| Shiba | the three captions of now | woof. wow. / woof? / WOOF! WOOF! |
| Boss, angry | Again? The whole team is waiting. | Late again? The whole team is waiting. |
| Marine, angry | YOU ARE LATE. | YOU'RE AWOL, MARINE! |

The old label goes under "Retired terms" in the glossary. The captions change in
`tools/draw-themes.py`, which writes the theme files.

**The old caption style** leaves the docs, the art notes, the spec and the archived changes. Here
the archives are edited on purpose, as the user asked, and only for that name: the sentences keep
their meaning. The name guard in `tests/themes.test.mjs` stays, as it keeps the name out of the
theme files.

**The warning about a link.** The "?" and its tooltip (`LinkNotice`) go. The tooltip told what matters
only with Join selected or the mouse on the "?", so a click on Join opened the link before it was
read; it covered the countdown and the caption; and it invited the user to add a stranger's site. A
line over the buttons takes its place, in the phase color and the caption's size, always there for an
unrecognized link: `View.linkWarning`, with two texts.

| Link | Text |
|---|---|
| not recognized | Site not recognized: check the URL below. |
| not recognized, with characters outside ASCII | Unusual letters in the URL below: it may be fake. |

The host is not repeated: it is on the Join button, right below. "Below" rather than "on Join", which
reads as the name of a site, and is translated. "URL" rather than "address": the place, a few lines
above, can be a street address. How to add a site stays in the docs and in the panel.
Set aside: the tooltip with a scroll bar, pages or an expander (the warning is still hidden, and the
arrow keys already choose the button); text under the buttons (read after them); the host repeated in
the line; a link to a file, the log or a terminal (the card covers the screen and keeps the keyboard,
the log holds nothing from a meeting, and a file would receive a stranger's text).

**The buttons.** Beside a long host, "Next monitor" stuck out of the card. The buttons are in a
`Flow` in place of a `Row`, with Dismiss and Next monitor in a `Row` of their own: when they do not
fit beside Join they go together to a second line, and the card, as tall as its content, grows. Join
wraps its label only when it is wider than the card's text. Shortening the host on the button to make
room was rejected: it is what tells a stranger's link (at 16 characters `m\u0435et.google.com` reads
`…et.google.com`), and longer translations would need it shorter still.

**What to do, on screen.** Three places of the panel left it to a tooltip or cut it:

| Where | Was | Becomes |
|---|---|---|
| OmaCal not found | what to do in a tooltip | under the line: No alerts until you install it from omacal.app or save a calendar export as %1. |
| Calendar file too large, unreadable, timed out | the problem only | ...: export fewer meetings; ...: export it again; ...: trying again every minute |
| Set here, not in the config file yet | how to save in a tooltip | Settings not yet in ominous.json: save in More settings |
| The line after a save or a reset, with many keys | cut, whole in a tooltip | wraps, and comes before the line about `ominous.json`: what to fix, then where to save |

They are one component of `SettingsPanel`, `Note`, which replaces three copies of the same `Text`. The
rule behind all of it goes in `docs/contributing/design.md` ("What the user has to know or do is on
screen, whole"). The other tooltips only say what a control does, and stay; Save and Reset settings
say it all in their confirmation.

**How tall they get.** On the user's question whether long texts should be closable: the result of a
save or a reset is, with the shell's own small button (`PanelActionButton`), as it is news of a moment.
The others are not: closed, "OmaCal not found" would leave a panel that looks fine while no alert
comes, and what was closed would have to be remembered and shown again some day. They take two lines
at most instead, checked by a test for the English texts and by the next change for each language.
With all of them at once the panel is about 610 px tall, of the 720 it may take before it scrolls.

**Pictures.** `card-playful.png` and `preview.png` show the marine's angry caption. The label also
shows in the panel's pictures with "More settings" open. The `cards` and `panels` parts of
`tools/make-doc-images.sh` run, and only the pictures that changed are kept.

**Esc closes the panel**, added on the user's request: the live checks showed that it never did,
while the shell's own panels close with it. `SettingsPanel` already takes every key for the
confirmation, so the same handler asks to close (`closeRequested()`, the name the shell uses in
`PanelKeyCatcher`), and `BarWidget.qml` answers with `close()`, the one a click elsewhere calls. The
shell's `PanelKeyCatcher` was not used: it also takes `Tab` and the arrows, which here move among the
controls. A change builds its row again, so the control that had the keyboard is destroyed and Qt
gives the keyboard to the window, where no `Esc` is heard: the panel takes it then (`keysLost`). A
number typed by half and valid is saved by `Esc` as by a click on the icon: closing does it.

**Enter answers the confirmation**, on the user's request, with no way to run a command by mistake.
`Enter` went to the button under the dialog, which asked again, so the keyboard could only cancel.
Now that button passes its keys on while the dialog is open (`Keys.forwardTo`); moving the focus to
the panel instead would have lost the user's place. The shell's `ConfirmDialog` opens with the button
that runs selected, and its own callers keep that: with 250 ms before a key repeats, an `Enter` held on
"Reset settings" would have reset everything unread. So here Cancel is selected at each opening, and
repeats of a held key are ignored.

### 7. `components/TickMenu.qml`

The calendars, join hosts and pool menus each write: remember the ticks, apply them when the menu
closes, and put back the ticks in use when nothing was applied. `TickMenu` does these three; what
the ticks mean stays in the row.

```
In:  options, inUse (the ticks in use), apply: function(ticks) -> bool, whether something was sent
```

`apply` returns a value because the menu must know whether to put the ticks back: after a command on
the IPC path the new status takes a moment, and the menu must not show the old ticks meanwhile. The
join hosts menu, which never put them back, now does when no difference was made; the ticks are
then the same, so nothing shows.

The reason for the structure: a rule copied for the third time. It is the last group and depends on
none of the others, so it can be left out without touching them. Nothing in node can open a menu, so
its behavior is written down with real clicks before the change and checked again after.

### 8. How "no text changes" is proven

After group 1 and before any other, one comparison between `2fb9d70` (`logicAt`) and the working
tree (`L` and `V`):
- the names of `L` before and after. The script lists by name what moved and what changed: the
  card's (`countdown`, `countdownSample`, `noticeText`, `NOTICES`, `clockLabel`, `WEEKDAYS`,
  `unknownLinkTip`), the panel's (`panelModel` with its builders and tables, `PANEL_TEXT`,
  `DEMO_REFUSAL`) and those of the table in decision 4. `testPayload` and `joinEntries` stay in
  `logic/` and change: with the words passed, or the kinds worded, their result is the old one.
  Every other function and value is equal, but for what decision 3 adds. A name gone and not on the
  list is a difference;
- every string of `PANEL_TEXT` and `PANEL_ROWS`, `HELP_TEXT` and the usages, against the new
  tables;
- `panelModel` on the statuses of its unit tests and on every demo scene, whole;
- every function that returned a text, called with the arguments of its unit tests, against its new
  name; for a command, the old message against `replyText` of the new outcome;
- the texts written in QML, which node cannot load: the literals are copied into the test from
  `2fb9d70` before they move.

It also runs on a copy with one letter changed in `TEXTS` and one in a reply, and must report both.
Node cannot run `Service.qml`, so the replies are also recorded in the live shell before and after,
and compared: `help`, `themes`, `next`, `excluded`, `defaults`, `config`; `set`, `reset`, `mode`,
`theme`, `pin`, `exclude`, `include`, `adopt`, `hold`, `demo` and `preview` each with an empty and
an unknown argument, which change nothing. The replies of a change that succeeds are checked by the
live blocks.

## The rules, reworded

In `docs/contributing/design.md`:
- "QML builds no user-visible text" becomes **"User-visible text is built only in `view/`."** Words,
  sentences, the joining of fields and formats meant to be read come from a function of `view/`; QML
  only places them, and `logic/` returns kinds and values. What stays in `logic/` is decision 2.
- "A decision never reads text meant for the user" loses its known exception, and its example
  becomes `replyText`.
- "Architecture": every decision goes in `logic/`; every text and the panel's model in `view/`,
  which imports `logic/` and is never imported by it.

The other files get `view/` where they list `logic/`: no rule of theirs changes.

## Risks / Trade-offs

- [A text changes unseen in a move of 120] → the comparison of decision 8, in both directions.
- [Tests that expect a text move with it and hide a change] → in group 1 a test may change
  `L` to `V`, a name, and how it reaches a text (a key resolved, an outcome worded), never an
  expected text; the Review checks it.
- [An outcome kind without a text prints `undefined`] → the invariant tests of decision 4.
- [Two modules loaded by QML and by each other are read twice] → modules are shared per engine;
  the first live run checks that the panel, the card and the service start with no warning.
- [The release audit misses the new folder] → `view/` joins the shipped files, the code files and
  the lookups of the `ominous-release` skill, and the API test reads it, in the same group that
  creates it.
