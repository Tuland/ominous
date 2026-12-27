# Security

The reasons for this setup, the alternatives turned down and how to copy it to another project are
in [review-gates.md](review-gates.md); this page is the map for this plugin.

The plugin shows and acts on data it does not control: the calendar's owner can write a
meeting's title, place, calendar name and link. Reviews look at that path at three levels:

| When | What | Where it is triggered |
|---|---|---|
| Every push | Unit tests, lint, art check | `.githooks/pre-push`, and the CI |
| End of every change | Code review and security review of the change's diff, against its proposal and specs and the map below | The last task group, "Review", required by `rules.tasks` in `openspec/config.yaml` |
| Before every release | Audit at the level the `ominous-release` skill decides (full, narrowed or skipped), then an update of the map | The "Review and audit" step of the `ominous-release` skill |

## The map: untrusted data to its uses

Which sources each shipped file handles. A file that starts handling another source updates its
line in the same change. How a release audit reads this table is in the `ominous-release` skill,
step 2.5.

| Shipped path | Sources it handles (the map's "Source" column) |
|---|---|
| `Service.qml` | Every source but "Keys while the card opens": it reads the agenda, the calendar list, every state and theme file, builds the IPC payload and the `status` reply, logs, and runs the panel commands (`command()`), `set` and `save` |
| `Alert.qml` | "OmaCal agenda: title, place, calendar name, link", "OmaCal agenda: link", "OmaCal agenda: `quiet`" (the closing line), "OmaCal agenda: a meeting changed while its card is open", "Keys while the card opens", "IPC payload", "`ominous.json`, `state.json`, `themes.json`" (it writes `state.json`), "User theme files" (captions and sprites through the payload), "Long text from a calendar" |
| `BarWidget.qml` | "Calendar names and join hosts", "Panel commands", "OmaCal agenda: title and link" (the `status` reply, read whole), "OmaCal agenda: `quiet`" (the next meeting, through the `status` reply), "OmaCal calendar list", "A host typed in the panel's Join hosts field", "`overrides.json`", "`ominous.json`, `overrides.json`, `state.json`, `themes.json` (all editable with the user's rights), on `save`" |
| `components/ActionButton.qml`, `components/LinkNotice.qml`, `components/ModeSwitch.qml`, `components/PhaseSprite.qml`, `components/PixelSprite.qml`, `components/ProgressLine.qml` (the card's pieces) | The sources of `Alert.qml` |
| `components/SettingsPanel.qml` (the panel's content) | The sources of `BarWidget.qml` |
| `components/ThemeSlot.qml`, `components/ThemeFile.qml` (the service's theme reads) | "User theme files", "User theme file names", "`service.json`" (the character's file name) |
| `logic/`, and any `.js` file at the root | Every source |
| `themes/` | "User theme files" (the shipped ones go through the same checks) |
| `manifest.json` (beyond its `version` line) | Every source: it names the files the shell loads |

| Source | Used for | Rule | Held by |
|---|---|---|---|
| OmaCal agenda: title, place, calendar name, link | Text on the card | Every `Text`, `Label`, `TextEdit` and `TextArea` is `Text.PlainText` (rich text can load remote images); title, place and calendar name are one cleaned line of bounded length (`Logic.cleanText`), so line breaks and direction overrides cannot reshape or reorder the card | `tests/style.test.mjs`, `tests/payload.test.mjs` |
| OmaCal agenda: link | Opening the browser | `Logic.safeUrl` (`https://` only, at most 2048 characters, with a host, no spaces, `\`, control characters; no `$` or `--private` anywhere, no `%` in the host) and an argument list, never a shell; Join is the default only for a host in `joinHosts`, and the host shown is the one opened, with every character outside printable ASCII escaped and the length capped (`Logic.linkHost`, `Logic.displayHost`, `Logic.joinTarget`); "recognized" means the service, not the meeting | `tests/hosts.test.mjs`, `tests/agenda.test.mjs`, `tests/style.test.mjs` (the card starts the browser from an argument list only) |
| OmaCal agenda: title and link | The journal and `status` | Only the event id is logged, quoted (`Logic.quoted`), with at most a fixed rule name (`Logic.newRefusals`, once per event and start) or a fixed closing kind (`Logic.closingLogLine`), never the title, place or calendar; `status` never prints a title | `tests/style.test.mjs` (log lines, a check of each line, not of the data flow), `tests/agenda.test.mjs` (the `closingLogLine` test: no title, place or calendar in the line, only the four closing kinds, the id quoted), `tests/agenda.test.mjs` (`status` of an agenda with titles), `tests/style.test.mjs` (the status reply reads the agenda only through `Logic.statusSnapshot`, a check of the source) |
| OmaCal agenda: number of events | The card taking the screen and the keyboard | One card per group: when an alert fires, every unconfirmed event (not accepted, not organized) starting within the next minute counts as alerted (`Logic.claimDue`), so a flood gives at most one card per minute of start times (not of wall clock); a confirmed event always gets its own card and wins a tie; a start a `Date` cannot hold is not alertable | `tests/agenda.test.mjs` |
| OmaCal agenda: size of the output | The shell's memory | The command reads at most 1 MiB and one byte (`Logic.AGENDA_COMMAND`, `head -c`); more than 1 MiB, counted in UTF-8 bytes, is refused as "agenda too large" and the events read before stay in use (`Logic.readAgenda`). No cap on the number of events: within 1 MiB the work per tick is linear, and a cap could push out a meeting the user accepted | `tests/agenda.test.mjs` (the command under a stub `omacal`, the byte count, the kept events) |
| OmaCal agenda: what OmaCal builds before printing (huge titles, dense recurrences) | Memory and time of the agenda child; refreshes stopping | OmaCal runs with at most 512 MiB of private writable memory (`ulimit -d`: heap and private anonymous mappings; not shared mappings, libraries or the stack) and the whole read is stopped at 30 s, then killed 5 s later (`timeout -k 5 30`, outermost; GNU `timeout`, the one Omarchy ships, signals its whole process group, which holds `bash`, OmaCal, `head` and any descendant that keeps the pipe open, while uutils `timeout -k` kills only `bash`), all in the fixed argument list (`Logic.AGENDA_COMMAND`); `set -e` means a limit that cannot be set stops the read instead of running OmaCal unbounded. A deadline reads as "omacal timed out"; the kill 5 s later (a `TERM` trap keeps `bash` waiting so it reaches a part that ignores SIGTERM) as "omacal exited with 9" (Quickshell reports a process killed by a signal with the signal's number); an OmaCal killed by the kernel's OOM killer as "omacal exited with 137" (`bash` reports its child's death); an allocation the limit refuses as whatever code OmaCal then exits with (an abort is 134); the events read before stay in use, and the read ends before the next 60 s poll. Known limits: the boot option `ignore_rlimit_data` turns the mmap side of the limit into a log line; a child that leaves the process group (`setsid`), or a grandchild that ignores SIGTERM after its parent exited, is not killed, though the read still ends at the deadline; a process in uninterruptible sleep ignores the kill until its system call returns; a hostile feed that keeps every read failing keeps the last good agenda until it changes | `tests/agenda.test.mjs` (the command, the limit OmaCal sees, fail closed, a descendant that keeps the pipe, an OmaCal that ignores SIGTERM, run with a GNU `timeout`, `gnutimeout` on the CI runner; without one it is skipped locally and fails on CI, the exit codes) |
| OmaCal agenda: a meeting changed while its card is open | The link Join opens, the text on the card | After each refresh the agenda card follows its meeting (`Logic.followShown`): changed fields update the card with a note and the usual selection rule for the new link; removed, declined, quiet or moved meetings get a closing card without a link; a card the user or the shell closed never reopens; when the shell cannot say whether the card is open, a change hides it; during a `hold` (at most 60 s) the card keeps what it shows and is followed once when the hold ends. How `follow()` applies that to a real agenda is checked by review only (see the change `fix-0-3-1-manual-review`, design, known limit); that `test` and `preview` cards are not followed is pinned by a unit test and checked live | `tests/agenda.test.mjs` (including `test` and `preview` forgetting the agenda card), `tests/live.sh --refresh` (a test card across a refresh) |
| OmaCal agenda: `quiet` | Whether a meeting gets a card, the grouping of invitations, the `status` counts, the panel's next meeting, the next character's time, the closing line of an open card | Set by OmaCal from the user's own quiet list, matched on the title; only `quiet === true` skips (`Logic.ALERT_RULES`, `Logic.alertRefusal`), anything else counts as not quiet. It can only take a card away, never add one, open a link or run anything; it is never shown or put in `status`, the journal names only the rule (`quiet`) beside the quoted event id (`Logic.newRefusals`), and the closing line is fixed text (`Logic.noticeText`). Known limits: every event whose title matches the list is skipped, an accepted or organized meeting as well as an invitation whose title the inviter chose (the list is the user's own, and a "contains" entry can catch a real meeting); `quiet` does not say whether OmaCal still reminds of the event | `tests/agenda.test.mjs`, `tests/payload.test.mjs`, `tests/characters.test.mjs` |
| Keys while the card opens | Joining or dismissing | Input is ignored for a second after the card opens or moves to another monitor, after it gets the keyboard back (an unlock, after a card opened under the lock), and after every key pressed while ignored, decided at the moment of the input (`Logic.isGuarded`) | `tests/card.test.mjs`, `tests/style.test.mjs` (every input handler of `Alert.qml` asks `guardedNow()`; the key item's focus handler restarts the guard), `tests/live.sh` (keys) |
| IPC payload (`summon`, same user) | The overlay | `Logic.normalizePayload` checks every field again with the config's ranges (`dim` 0 to 1, seconds 0 to 3600, anything but `true` false for `fullTenseIntro` and `returnWhenStarted`), `joinHosts` included; the `notice` passes only with a known kind and known field names, a countdown of 1 to 60 whole seconds and a moved-to time a `Date` holds (`Logic.normalizeNotice`), and its line is built from a fixed vocabulary, never from payload text (`Logic.noticeText`); `still` passes only as a whole `nowMs` a `Date` holds and a whole `frame` from 0 (`Logic.normalizeStill`), and fixes only what the card draws: the input guard keeps the real clock, so `Esc`, Dismiss, Join and `shell hide` close a still card as any other, and the service never sends it | `tests/payload.test.mjs`, `tests/style.test.mjs` |
| `ominous.json`, `state.json`, `themes.json` | Behavior and theme file names | A text over its cap is not parsed and reads as a file that cannot be read: `ominous.json` over `Logic.MAX_CONFIG_CHARS` (1 MiB) gives the defaults with an error (`Logic.parseConfig`), `state.json` and `themes.json` over `Logic.MAX_STATE_CHARS` (64 KiB) give no saved mode and no saved theme (`Logic.savedMode`, `Logic.parseThemeOverrides`); `Logic.checkConfig` (a refused value falls back to its default and is reported in `ignoredValues`), `Logic.resolveMode`; a theme name is a slug (`Logic.isThemeName`), never a path; a strategy name is never a professional theme (`Logic.checkConfig`, `Logic.parseThemeOverrides`), so it never reaches a file path | `tests/config.test.mjs`, `tests/characters.test.mjs` |
| `service.json` (written only by the service; anyone with the user's rights can edit it) | The defaults epoch, the playful character's file name | `Logic.parseServiceState`: a text over 64 KiB is not parsed (read as broken: epoch 1, alerts go on); the epoch a whole number from 1 to 1000000 (a newer one is kept and never lowered by `adopt`, the latest known applied); names only through `Logic.isCharacterName` (a slug, never a strategy, never a name every object has such as `__proto__`), lists deduplicated and capped at 64; names out of the pool are dropped when the pool is computed (`Logic.rotationPool`, `Logic.nextCharacter`); a name reaches only `userDir/<name>.json` and `shippedDir/<name>.json` (`ThemeSlot.qml`), and an empty name gives no path | `tests/characters.test.mjs` |
| User theme file names | The pool and the theme list | `Logic.themeCatalog`: only slugs (`Logic.isThemeName`), never a name every object has (`__proto__.json` is skipped), names kept in an object without a prototype | `tests/characters.test.mjs` |
| User theme files | Colors, caption and sprite; the shell's thread | A file over `Logic.MAX_THEME_CHARS` (1 MiB) is not parsed (`Logic.parseThemeText`, which `components/ThemeFile.qml` calls), and every theme in the catalog is read for its emoji; `Logic.normalizeTheme`: colors only (at most 40 characters), captions one cleaned line of 80 characters (`Logic.cleanText`) drawn clipped, sprites at most 40x40 cells and 64 frames per phase, `loopFrom` a whole frame index or 0 | `tests/themes.test.mjs`, `tests/config.test.mjs` (the cap, `Logic.parseThemeText`) |
| OmaCal calendar list (`omacal calendars --json`), for the panel's Calendars menu | The panel's text; the service's memory and time | Run only by the service, at start, on `calendars` and when the panel opens: a fixed argument list built by the agenda's own builder (`Logic.omacalCommand`), with its memory limit (`ulimit -d`), stopped at `Logic.CALENDARS_TIMEOUT_SECONDS` (10 s) and killed 5 s later as the agenda read is (GNU `timeout` signals the whole process group, and a `TERM` trap keeps `bash` waiting, so the kill also reaches an OmaCal that ignores SIGTERM; uutils `timeout -k` would kill only `bash`; the agenda row's known limits apply: `ignore_rlimit_data`, `setsid`, a grandchild that ignores SIGTERM after its parent exited, uninterruptible sleep), at most 64 KiB and one byte read (`Logic.CALENDARS_COMMAND`), and an output over 64 KiB counted in UTF-8 bytes (`Logic.utf8Over`, as the agenda's) is no list; a read that fails is logged and the list stays as it was; `Logic.parseCalendars` keeps each `summary` as one cleaned line (`cleanText`, 80 characters), lowercase as `calendars` matches, at most 64, and anything unreadable as no list; the menu shows them as plain text and a tick saves the lowercase name through `set`, checked as `calendars` | `tests/agenda.test.mjs` (the command, an OmaCal that ignores SIGTERM and one that obeys it, run with a GNU `timeout`, `gnutimeout` on the CI runner; without one they are skipped locally and fail on CI; a failed read logged and the list kept), `tests/panel.test.mjs` |
| A host typed in the panel's Join hosts field | `joinHostsAdd`, so Join first for that host | Sent through `set` as a JSON list and checked as `joinHosts` (`Logic.checkHostList`); a refused entry refuses the whole command; what Join opens is still only `https://` (`Logic.safeUrl`) | `tests/config.test.mjs` |
| `overrides.json` (written only by the service, from the panel or `set`; anyone with the user's rights can edit it) | The settings in use (calendars and join hosts included), the `config` comment, `status` | `Logic.parseOverrides`: a text over 65536 characters or not a JSON object is ignored whole; only the keys of `Logic.OVERRIDE_KEYS`, a `set` argument over the same cap, or a result the reader would ignore, is refused; each key checked as the same key of `ominous.json` (`Logic.checkOverride`: hosts as `joinHosts`, at most 253 characters, service names from `Logic.JOIN_SERVICE_NAMES`, at most 64 entries a list, `dim` also `null` for the theme's veil); `joinHosts` itself is never set from the panel; a refused value or unknown key is dropped and listed in `ignoredOverrides`; the service writes it whole and atomically, and the overlay never reads it (a card gets its values through the checked payload) | `tests/config.test.mjs` |
| Calendar names and join hosts (`ominous.json`, `overrides.json`, OmaCal); theme `emoji`; the status's `lastError` (the last agenda read's error, from the service or the parsed `status` reply) | Text in the bar panel | Calendar names (`ominous.json`, `overrides.json`, OmaCal) and hosts reach the panel's `MultiSelect` menus as options, already checked: a calendar as one cleaned line (`Logic.cleanText`, 80 characters; `Logic.calendarKey` for the value, at most 64 calendars), a host as `Logic.checkHostList` keeps it (letters, digits, `-` and `.`, at most 253 characters); every `Text` of `MultiSelect`, `Button`, `Dropdown` and the panel is PlainText, and the panel's own `Text` shows only counts and fixed words; an `emoji` is one emoji or nothing (`Logic.themeEmoji`: at most 8 UTF-16 units, emoji code points and joiners only, else 👤); apart from those menu options, only fixed labels from `Logic.PANEL_ROWS` and `PANEL_TEXT`, slug theme names, checked emoji and numbers reach the `qs.Ui` controls; the header shows the next start's time (`Logic.clockLabel`) or a fixed `PANEL_TEXT` line, its tooltip at most a fixed `PANEL_TEXT` text, never a title; `lastError` is only compared with "omacal exited with 127" (`Logic.panelModel`), never shown | `tests/panel.test.mjs`, `tests/themes.test.mjs`, `tests/style.test.mjs` (the panel's `Text` items, no string of its own in `SettingsPanel.qml`) |
| Panel commands; "Open config"; "Terminal commands" | Processes the bar widget starts; the reply line of the panel | Through the service's `command()` when the bar gives `serviceFor`, which runs only the verbs `Logic.COMMANDS` marks `panel` (looked up with `Logic.commandOf`: own keys only, a string first) and refuses any other as an unknown command, else `omarchy-shell ominous <verb> <spec>` as an argument list, never a shell; the spec is checked by the same functions as the IPC (`Logic.setCommand`, `resetCommand`, `modeCommand`, `themeCommand`, `excludeCommand`); the editor gets `ominous.json`'s fixed path as one argument (`omarchy-launch-editor`); "Terminal commands" starts `omarchy-launch-floating-terminal-with-presentation` with fixed words (`omarchy-shell`, `ominous`, `help;`, `exec`, `bash`), which the launcher joins into one `bash -c` line with nothing to expand: the list, then an interactive shell; the `status` reply is collected whole and refused over 256 KiB, and the reply of `save` or `reset "all"` is shown as one cleaned plain-text line (`Logic.cleanText`, 300 characters; through IPC, the reply is collected whole and cut to its first 4 KiB); during a `demo` every command that changes something (`Logic.demoRefuses`) is refused at the top of its `cmd*` function, so the panel on both paths and a terminal get the same refusal, and `status` is built from fixed values only (`Logic.demoStatus`) | `tests/style.test.mjs` (argument lists only), `tests/demo.test.mjs`, `tests/live.sh` (`set`, `reset`, `mode`, `save`, `help`, `demo`) |
| `ominous.json`, `overrides.json`, `state.json`, `themes.json` (all editable with the user's rights), on `save` | `ominous.json` and `ominous.json.bak` (written by the service); the three state files cleared | Only on an explicit `save` (the panel asks first). `Logic.saveRefusal` writes nothing for a file over 1 MiB (read on the shell's thread), one that does not parse, is no object, or holds a value Ominous ignores; a file that differs from the text Ominous last read is refused too. `Logic.saveDocument` keeps the file's own object and writes only the checked values in use (the same checks as the panel's keys, `mode`, theme slugs), never `joinHosts`; the text is `JSON.stringify` under a fixed comment (`Logic.savedConfigText`). The backup is the old text, written first. Writes are atomic and blocking, and follow a link at either path (measured, design of `save-config-and-panel-more`), so a link only redirects the user's own file. The file is read back with the install's epoch and compared (`Logic.settingsDiff`); a missing, broken or partly ignored read-back counts as different; only then are the state files cleared, else the old text is put back; a watcher read that started before the write is read again: every watched file (`ominous.json` and the four state files) is read one read at a time (`ReadGate`), by a view that only reads, and the service writes through a separate writer; a read is skipped only as a late echo of one of the service's own saves still on its way (`Logic.isOwnEcho`); a hand edit back to an earlier text is applied once that save is no longer pending. Known limit: a hand edit that writes exactly the text of one of those saves while it is still on its way (between the writer's `setText` and `onSaved` or `onSaveFailed`, typically milliseconds) is skipped as that echo, and only the next change to the file is read; a file over 1 MiB is refused before it is parsed | `tests/config.test.mjs`, `tests/live.sh` (`save`, its refusal) |
| Long text from a calendar | The card's size | Elided or capped (title lines, captions, sprite size); every `Text` in `Alert.qml` whose body reads `root.title`, `root.location` or `root.calendar` also has its own `clip: true`, so combining marks stacked on a letter cannot draw outside it | `tests/live.sh` (long title), `tests/style.test.mjs` (clip) |

The browser is started by `omarchy-launch-browser`. In Omarchy 4.6 it builds `launch_args`
from its arguments, turning only an argument that is exactly `--private` into the browser's
private flag, then first tries `omarchy-cmd-browser-handoff "$browser_exec" "${launch_args[@]}"`,
which hands the arguments, NUL-separated, to one of the Chromium builds it lists when already
running; only when that fails does it run `systemd-run … uwsm-app -- "$browser_exec"
"${launch_args[@]}"`. Omarchy 4.5 passed `"${@/--private/$private_flag}"` to the same two
commands instead. Each layer was read for what it could make of a link:

- The handoff separates arguments with NUL; `Logic.safeUrl` refuses control characters, NUL
  included, so a link stays one argument.

- `systemd-run` expands `${VAR}` in the arguments, so a `$` could change the host the browser
  opens; `uwsm-app` starts the browser through a second `systemd-run`, with the same expansion.
  `Logic.safeUrl` refuses any link with a `$`.
- `systemd-run` does not expand systemd's `%` specifiers (`%h`, `%u`, `%t`...) in those
  arguments: it sends the command to systemd over D-Bus (`StartTransientUnit`) as an argument
  list, and specifiers belong to unit-file parsing. Checked on systemd 262 through the real chain:
  `systemd-run --user --wait --quiet --collect uwsm-app -- bash -c 'printf "%s\n" "$1" > "$2"' _
  'https://%h@meet.google.com/a?x=%20y' <file>` writes the link unchanged. So `%` stays allowed
  in the path, query and user part, where percent-encoding is common in meeting links;
  `Logic.safeUrl` refuses it only in the host, which the browser would decode into another host
  than the one shown.
- Launchers before Omarchy 4.6 (`"${@/--private/$private_flag}"`) replace the first `--private`
  inside every argument, the link included, with the browser's private flag
  (`meet--private.example` would open `meet--incognito.example`); 4.6 replaces only an argument
  that is exactly `--private`, which a link starting with `https://` never is. `Logic.safeUrl`
  refuses any link with `--private`, which stays for the older launchers.
- `uwsm-app` runs the command its daemon sends back with `eval`, but the daemon builds it with
  Python's `shlex.join`, which quotes every argument: no shell syntax in a link reaches a shell.
- The link always starts with `https://`, so it cannot be read as an option.

Invitations a minute or more apart still alert one by one, as any calendar reminder does: the
grouping bounds a flood at one card per minute of start times, it does not stop it.

Title, place, calendar name and caption are drawn clipped to their lines, so stacked combining
marks cannot cover the buttons.

The IPC is reachable only by the same user, who already has full access, so it is not a trust
boundary; its payload is still checked, so a hand-made one behaves like a real alert.

## APIs not allowed

None of these is in the plugin, and `tests/style.test.mjs` fails when one appears in a `.qml`
file, a `.js` file at the root or a module of `logic/`, because each runs or loads something from
a string:

- `eval(`
- `createQmlObject`
- `openUrlExternally`
- `Loader`
- `Image`
- `AnimatedImage`
- `XMLHttpRequest`
- `ToolTip`
- `Qt.createComponent`
- `Qt.include`
- `FontLoader`
- `BorderImage`
- `AnimatedSprite`
- `MediaPlayer`
- `Video`
- `SoundEffect`
- `Function(`

`ToolTip` is Qt's own, whose text can be read as rich text: use the shell's `PanelToolTip`, which shows plain text.
To use one, argue it in this section first (what data reaches it and why that is safe), and
change the list here and in the test in the same change.

## Auditing before a release

The audit before a release is full, narrowed or skipped. The `ominous-release` skill, step 2.5
("Review and audit"), decides the level and holds the procedure, the record and what stops a
release.
