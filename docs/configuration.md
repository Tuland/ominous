# Configuration

`~/.config/omarchy/ominous.json` is optional and re-read on save. Ominous reads it, and writes it
only when you ask it to: **Save to config file** in the bar panel, or `omarchy-shell ominous save`
(see [Saving to the file](#saving-to-the-file)).

| Key | Panel | Default | Meaning |
|---|---|---|---|
| `calendars` | Calendars | `[]` | Calendar names or ids (as `omacal calendars` lists them) that alert, at most 64. Empty = all. Capital and small letters are the same, and the Turkish `İ`, `i`, `I` and `ı` are one letter. |
| `onlyWithLink` | Only meetings with a link | `false` | `true` = alert only for meetings with a join link (an `https://` conference link from OmaCal). A link written only in the location does not count. |
| `joinHosts` | — | 17 meeting hosts, see below | The meeting hosts where Join is selected first (subdomains included). Your list **replaces** the default; to change it a little, use the three keys below. |
| `joinServicesRemove` | Join hosts | `[]` | Meeting services to take out of `joinHosts`, by name: all their hosts go. See [Join hosts](#join-hosts). |
| `joinHostsAdd` | Join hosts | `[]` | Hosts to add to `joinHosts`. |
| `joinHostsRemove` | Join hosts | `[]` | Single hosts to take out of `joinHosts`. |
| `leadSeconds` | Card appears | `60` | How long before the start the card appears (0–3600). |
| `tenseSeconds` | Turns tense | `15` | How long before the start the card turns from relaxed to tense (0–3600). `0` = never. |
| `fullTenseIntro` | Full tense animation | `false` | `true` = the card may turn tense earlier than `tenseSeconds`, while it is already open, so the tense intro plays whole. See [Tense timing](#tense-timing). |
| `dim` | Veil | Omarchy's theme | Opacity of the veil over the rest of the monitor, `0`–`1`. Unset = the veil of Omarchy's theme. |
| `returnWhenStarted` | Back from another monitor | `false` | `true` = a card [set aside](usage.md#set-the-card-aside) on another monitor comes back, with the veil and the keyboard, when its meeting starts. A card counting down to close stays aside. |
| `mode` | Mode | `"playful"` ([older installs](#defaults-across-versions): `"professional"`) | `"professional"` or `"playful"`: the mode used until you first flip the switch on the card. |
| `themes` | Playful character | `{ "professional": "classic", "playful": "shuffle" }` (older installs: `"playful": "marine"`) | Which [theme](themes.md) each mode uses. `playful` may also name a [strategy](themes.md#random-characters), `shuffle` or `daily`, that picks the character for you. Either key may be left out. |
| `captions` | — | `{}` | Your own lines for a character, by theme name (at most 64) and phase: they replace ours in every language, and `""` means no line. See [Change a phrase](themes.md#change-a-phrase). |
| `allowAiTranslations` | — | `false` | `true` = when Omarchy's language is one [to unlock](glossary.md#languages), such as one written by an AI that no person has checked, use it. |

```json
{ "calendars": ["work@example.com"], "leadSeconds": 60, "themes": { "playful": "shiba" } }
```

A value that is out of range or of the wrong type falls back to its default, and `omarchy-shell
ominous status` lists it in `ignoredValues` (see below); a file that is not valid JSON (comments
and trailing commas allowed, see below) gives the defaults, and the shell log says so. A file
that holds only comments is the same as an empty one.

## Defaults across versions

A default can change in a new version: 0.4.0 opens the card in playful mode with a different
character each time, where earlier versions opened it in professional mode. Such a change never
reaches an install that was already there. Each install keeps the set of defaults it started
with, numbered, in `~/.local/state/ominous/service.json`:

| Defaults | Who gets them | `mode` | `themes.playful` |
|---|---|---|---|
| 1 | installs from before 0.4.0 | `"professional"` | `"marine"` |
| 2 | new installs from 0.4.0 | `"playful"` | `"shuffle"` |

Only keys you leave out follow these defaults: a value in `ominous.json`, the mode saved by the
switch and a theme chosen with `theme` always win. An install counts as older when
`~/.local/state/ominous/` was there before it first started, since every version from 0.2.0
creates that folder. Deleting the folder makes the next start count as a new install.

To see what the newer defaults would change for you, and to take them:

```bash
omarchy-shell ominous defaults          # what would change, and what stays because you chose it; changes nothing
omarchy-shell ominous adopt "latest"    # take the latest defaults
omarchy-shell ominous adopt "1"         # back to the defaults of older installs
```

`status` shows your defaults and the latest under `defaults`.

## Tense timing

`leadSeconds` and `tenseSeconds` both count back from the meeting start: with the defaults the
card appears 60 seconds before and turns tense 15 seconds before.

A playful character's tense phase opens with an intro (7.2 seconds for `marine`, `shiba` and
`boss`: a look, then a close-up of the face) and then loops. The intro plays whole or not at all:
when tense has less time than the intro, because `tenseSeconds` is short or the card opened late,
the character starts in the loop. So with these characters a `tenseSeconds` of 3 to 7 shows the
loop only; 8 or more shows the whole close-up.

With `"fullTenseIntro": true` tense starts early enough for the whole intro, at most 6.2 seconds
before `tenseSeconds` with these characters (`tenseSeconds` 1). The card never appears earlier
than `leadSeconds`: tense can only start sooner inside the time the card is already open. When
that would leave less than a second of relaxed, the card opens directly in tense, a second more
than that stretch at most (`tenseSeconds` 1 with `leadSeconds` 8 is tense for all 8 seconds). An intro longer
than 15 seconds (a custom theme) is never stretched for. `tenseSeconds: 0` still means no tense.

## Comments

`ominous.json` may hold `//` comments, a comma after the last item and a leading byte order mark
(some editors save one). A `//` inside a string, as in a link, is part of the string. Use a
comment to keep an option at hand without it taking effect:

```jsonc
{
  "leadSeconds": 120,    // two minutes
  // "onlyWithLink": true,
}
```

## Join hosts

A link comes from the calendar, and on a shared calendar its owner chooses it, so Ominous only
makes **Join** the default for a host it *recognizes*. The default list holds Google Meet
(`meet.google.com`), Zoom (`zoom.us`, `zoom.com`, `zoomgov.com`), Microsoft Teams
(`teams.microsoft.com`, `teams.live.com`, `teams.microsoft.us`, `teams.cloud.microsoft`), Webex
(`webex.com`), Jitsi (`meet.jit.si`), Whereby (`whereby.com`), GoTo (`gotomeeting.com`,
`meet.goto.com`), RingCentral (`v.ringcentral.com`), 8x8 (`8x8.vc`), Proton Meet (`meet.proton.me`)
and FaceTime (`facetime.apple.com`). Each entry is the narrowest host that covers the service's
meeting links: `ringcentral.com` would also cover its community and support sites, so the default
is `v.ringcentral.com`, and `meetings.ringcentral.com` (its older product) is one of the optional
hosts below.

**What recognized means, and does not.** A recognized host means the link opens that meeting
service. It does not mean the meeting, or whoever sent the link, is genuine. Services let customers
create subdomains (`acme.zoom.us`) and let users publish pages on their domains, and Ominous
cannot tell which of those a link points to: in 2020 researchers showed that a flaw in Zoom's
customer subdomains could have been used for phishing, until Zoom fixed it. To be stricter, list only the hosts you really use, such as
your company's `acme.zoom.us`, and nothing else.

- A host covers its **subdomains at any depth**, in any case: `zoom.us` covers
  `us02web.zoom.us`. Names that only look alike (`zoom.us.evil.example`, `evilzoom.us`) are not
  covered. Add the narrowest host that is yours, such as `meet.google.com`, not `google.com`.
- To change the default list without restating it, list only the differences. The services
  removed come back with a later version only if you remove the name; new services in the
  default arrive on their own:

  ```json
  { "joinServicesRemove": ["FaceTime"], "joinHostsAdd": ["acme.zoom.us"], "joinHostsRemove": ["zoomgov.com"] }
  ```

  `joinServicesRemove` takes service names (Meet, Zoom, Teams, Webex, Jitsi, Whereby, GoTo,
  RingCentral, 8x8, Proton Meet, FaceTime) and drops all their hosts; `joinHostsRemove` drops
  single hosts; `joinHostsAdd` adds hosts. The bar panel's **Join hosts** menu saves the same
  three keys. To be strict, take out every service and add only yours.
- `joinHosts`, when you write it, replaces the default list: the differences then apply to your
  list. `[]` recognizes nothing.
- `omarchy-shell ominous config` and [`ominous.example.jsonc`](ominous.example.jsonc) also list
  other meeting hosts, commented out: remove the `//` in front of one to recognize it too.

For any other host, the card opens with **Dismiss** selected, so `Enter` opens nothing. The
button reads "Join on" and the host the browser would open (shortened with "…" when long), and a
line over the buttons says that the site is not recognized, or that the URL may be fake, as it has
unusual letters. Choose Join to open the link anyway. Only the host counts: a link
such as `https://meet.google.com@evil.example/` has the host `evil.example`. A character outside
plain ASCII in a host is shown as its escape (`\u202e`, `\u0435`), so a host cannot hide or
imitate another one.

## Every key at a glance

[`ominous.example.jsonc`](ominous.example.jsonc) lists every key with its default and a one-line
comment: copy it to `~/.config/omarchy/ominous.json` to start from it.

After an update adds a key, your file does not show it, and the key keeps its default. To see
yours with every key, in the same format:

```bash
omarchy-shell ominous config > ~/.config/omarchy/ominous.json.new   # prints; writes nothing else
diff ~/.config/omarchy/ominous.json ~/.config/omarchy/ominous.json.new
mv ~/.config/omarchy/ominous.json.new ~/.config/omarchy/ominous.json  # only if you want it
```

The output has your values, the defaults for the rest and Ominous's comments, not yours: compare
before you replace your file. `config` itself writes nothing; only [`save`](#saving-to-the-file)
writes `ominous.json`.

## Unknown keys and errors

A key Ominous does not use is ignored, never an error. `omarchy-shell ominous status` lists such
keys in `unknownKeys` and the shell log names them, so a misspelling (`"leadsecond"`) shows up
instead of silently doing nothing. A value Ominous refuses, such as `"leadSeconds": 9999` or
`"joinHosts": ["https://zoom.us/"]` (a host name, not a link), is listed in `ignoredValues`, in
the log and in a comment at the top of `omarchy-shell ominous config`, and the key keeps its
default; a value it only tidies (`90.4` read as `90`, `Work@Example.com` in lower case) is not
reported. A file that cannot be read gives the defaults, and `configError` in `status` says so;
a file over 1 MiB is read as one that cannot be read.
Nothing of this appears on the card.

## Editor help

[`ominous.schema.json`](ominous.schema.json) is a JSON Schema of the file. The example file starts
with a `"$schema"` key that points to it, and Ominous ignores that key. Editors with JSON Schema
support (VS Code, Zed, Neovim with a JSON language server) then complete the key names, show what
each one does and underline a value of the wrong type or out of range. The schema is read from
GitHub, from the `main` branch; keys are only ever added, so it also fits an older install.

If your editor underlines the `//` comments, tell it that the file is JSON with comments:

```jsonc
// VS Code, settings.json
"files.associations": { "ominous.json": "jsonc" }
```

```lua
-- Neovim
vim.filetype.add({ filename = { ["ominous.json"] = "jsonc" } })
```

## Where settings live

- `ominous.json`: what you write, by hand or with **Save to config file**.
- The bar panel and `set`: `overrides.json`, over the file until you save or reset them.
- The mode chosen on the card and the character chosen in the panel or with `theme`:
  `state.json` and `themes.json`, over the file too.
- The character pool (pin, exclusions) and your defaults: `service.json`; they have no key in
  `ominous.json`, and saving or resetting leaves them.

Each layer wins over the one before it, key by key:

```mermaid
flowchart LR
  defaults["Defaults<br/>(of your epoch, service.json)"] --> file["ominous.json<br/>what you write"]
  file --> overrides["overrides.json<br/>the panel's settings, set"]
  file --> choices["state.json, themes.json<br/>the mode, the theme per mode"]
  overrides --> inuse(["In use by the next card"])
  choices --> inuse
  overrides -. "Save to config file" .-> file
  choices -. "Save to config file" .-> file
```

**Save to config file** writes the two layers on the right into `ominous.json` and clears them;
**Reset settings** (`reset "all"`) clears them without writing.

## Choices made while using it

What you choose while using Ominous is kept apart, in `~/.local/state/ominous/`, and wins over
the config until you [save it to the file](#saving-to-the-file) or reset it:

| File | Written by | Holds |
|---|---|---|---|
| `state.json` | the card's switch (or `M`), the bar panel, `omarchy-shell ominous mode`; cleared by `save` and `reset "all"` | the mode |
| `themes.json` | the bar panel, `omarchy-shell ominous theme`; cleared by `save` and `reset "all"` | the theme per mode |
| `overrides.json` | the bar panel, `omarchy-shell ominous set` and `reset`; cleared by `save` and `reset "all"` | the [settings saved from the panel](#settings-from-the-panel) |
| `service.json` | the service: `adopt`, `pin`, `exclude`, `include` and each card | your [defaults](#defaults-across-versions), the pinned and excluded characters, and where the [strategy](themes.md#random-characters) stands |

Delete `state.json`, `themes.json` or `overrides.json`, or run `omarchy-shell ominous theme reset`,
`reset "<key>"` or `reset "all"` (**Reset settings** in the panel), to go back to `ominous.json`. Deleting `service.json` forgets the pin, the exclusions and the strategy's place,
and takes the older defaults.

## Settings from the panel

These keys can also be set from the bar panel, or from a terminal: `onlyWithLink`, `leadSeconds`,
`tenseSeconds`, `fullTenseIntro`, `dim`, `returnWhenStarted`, `calendars`, `joinServicesRemove`,
`joinHostsAdd` and `joinHostsRemove` (a list as a JSON array:
`omarchy-shell ominous set 'joinServicesRemove ["Webex"]'`). They are saved in
`~/.local/state/ominous/overrides.json`, not in `ominous.json` until you
[save them there](#saving-to-the-file). Each key is resolved on its own, first match wins:

1. a value saved from the panel (`overrides.json`);
2. the value in `ominous.json`;
3. the default of your [defaults](#defaults-across-versions).

So a panel value hides the same key in `ominous.json` until you reset it, and the other keys keep
the file's values. A value equal to the one `ominous.json` or the default gives is not kept as a
panel value: choosing it drops the panel's, so **Reset** shows only where the panel differs. For `dim`, the panel's "Default" choice is a value of its own: it uses the
veil of Omarchy's theme even when `ominous.json` sets a number. A change applies from the next card. A card
already on screen keeps its timing and veil; it takes the mode and the join hosts in use at the
next agenda read (once a minute), as it does after `M`.

```bash
omarchy-shell ominous set "leadSeconds 90"    # true/false, whole seconds, or for dim 0-1 or theme
omarchy-shell ominous set "dim theme"         # the veil of Omarchy's theme
omarchy-shell ominous reset "leadSeconds"     # back to ominous.json, or the default
omarchy-shell ominous reset "all"             # every panel setting, the saved mode and characters
omarchy-shell ominous mode "professional"     # the mode, as the card's switch saves it
```

`overrides.json` is read with the same checks as `ominous.json`. A value it refuses, or a key the
panel does not set, is ignored for that key and listed in `ignoredOverrides` in `status`.
`status` also says where each key's value comes from, under `sources`: `panel`, `saved` (the mode
or a theme saved by the card, the panel or `theme`), `ominous.json` or `default`; its `config`
holds the values in use.

`omarchy-shell ominous config` still prints `ominous.json`'s values and the defaults. The keys
saved from the panel are named in a comment at the top, each with its value and the `reset`
command that removes it. [`defaults`](#defaults-across-versions) counts a panel value as your own
choice.

## Saving to the file

**Save to config file** (under **More settings** in the panel) or `omarchy-shell ominous save`
moves what you chose in the panel, the mode chosen on the card and the saved characters into
`ominous.json`, then clears `overrides.json`, the mode in `state.json` and `themes.json`. The
card stays the same. The character pool stays in `service.json`.

- Before writing, the file as it was goes to `ominous.json.bak` beside it, comments included
  (with no `ominous.json` yet, or an empty one, there is nothing to keep: an older backup stays as it
  is). It is the only copy of your comments: the saved file has only a first line saying it was saved
  by Ominous, and the next save replaces the backup.
- The backup is read back before `ominous.json` is touched. When it cannot be written, nothing is
  saved, and the reply says so.
- A file over 1 MiB, or one Ominous cannot read in full (broken JSON, a value it ignores), is
  not saved: the reply says what to fix.
- Only real choices are written: a key whose value is what the file or the default already
  gives stays as it is, or absent. A choice is written even when it is the default (a file
  value of 120 set back to 60 in the panel writes 60).
- The join hosts are saved as `joinServicesRemove`, `joinHostsAdd` and `joinHostsRemove`, never
  as a full `joinHosts`, so a service added to the defaults later still arrives. A `joinHosts`
  of your own stays as it is.
- Keys Ominous does not use stay, with their values.
- If `ominous.json` is a link (a dotfiles folder), the file it points to is written and the
  link stays.

Nothing is written when `ominous.json` is not valid JSON, holds a value Ominous ignores (fix it
first: the save would drop it), or changed since Ominous read it (close it in your editor
without saving, then save again). After writing, the file is read back: only when it gives the
same settings are the panel's values cleared; otherwise the old file is put back. A line in the
panel, or the reply in the terminal, says what happened; the terminal also names what was saved.

```bash
omarchy-shell ominous save     # panel values, mode and characters into ominous.json
omarchy-shell ominous help     # every command, one line each
```
