# Development

Keep the checkout elsewhere and symlink it into `~/.config/omarchy/plugins/io.github.tuland.ominous`.
After editing QML, run `omarchy restart shell`, or `omarchy-shell shell reloadPlugins` (Omarchy
4.6 and later) to rebuild every plugin from fresh code without a restart: it closes an open card,
and the next summon runs the new code. `rescanPlugins` is not enough: an overlay already summoned
once keeps its old code through it. Saving a file reloads nothing.

Ominous targets the current Omarchy release and is tested on it. A shell API newer than an older
release is read only after checking that it exists, with the old behavior as the fallback, and
never through version checks; shell internals that change between releases are not used.
Omarchy documents no compatibility policy for third-party plugins and the manifest has no
minimum version, so this is the project's own rule.

`mise.toml` pins `node`, `shellcheck`, `typescript`, `mypy` and `uv` (which installs
`mypy`), the tools whose version changes a result; the CI
installs the same versions from it. With [mise](https://mise.jdx.dev) active in your shell,
run `mise trust` and `mise install` once in the checkout, and every command there uses them.
Without mise, the tests still run with the system's tools, but a different version may report
what the CI does not, or the reverse.

`mise run setup` fetches the third-party tools used only for drawing characters, into folders
git ignores (`tools/setup-dev.sh`). Today that is [codixel](https://github.com/mankidev/codixel)
(MIT), a Claude Code skill for pixel art, pinned to one commit and written to
`.claude/skills/codixel/`; nothing from it is checked out or run by the script, and the plugin
never ships it. Run it once if you draw; the tests and the CI do not need it. To move to a newer
commit, read its code first (as was done for the pinned one), then change the SHA in the script.

Tools used only for development: `node` (unit tests), `python3` (scripts and the character
generator), `qmllint` (Qt 6, at `/usr/lib/qt6/bin/qmllint`), `shellcheck`, `tsc` and `mypy`
(static checks),
`grim` (screenshots), `wtype` (the `--keys` checks) and ImageMagick (`magick`, for
`preview.png` and `docs/images/`).

## Layout

| Path | What it is |
|---|---|
| `Logic.js` | Every decision, as pure functions with no QML types, indexed by section at the top. Anything with a decision in it goes here, with a unit test. |
| `Service.qml` | Polls OmaCal, summons the card, watches the config, state and theme files, answers the `ominous` IPC target. |
| `Alert.qml` | The card: window, layout, keys, the mode's state file. |
| `components/` | QML pieces with explicit properties in and signals out: `ActionButton`, `ModeSwitch`, `LinkNotice`, `ProgressLine`, `PixelSprite`, `PhaseSprite`, `ThemeSlot`, `ThemeFile`; `SettingsPanel` for the bar panel. |
| `themes/` | The shipped themes. |
| `tools/draw-themes.py` | Draws the shipped characters and writes their JSON. |
| `tools/art/<theme>/` | The text grids of a redrawn character, one `<phase>.txt` per phase, read by `tools/draw-themes.py` (`marine`, `shiba` and `boss`). |
| `tools/grid-inspect.mjs` | Inspects the frames of `themes/<theme>.json`, read only: a crop, what changed between frames or since a git revision, where a color sits, the palette, a frame's mirror symmetry; and a reference PNG measured under the cell grid. For agents: `.claude/skills/ominous-theme/inspect.md`. |
| `tools/setup-dev.sh` | Fetches the development-only third-party tools (`mise run setup`). |
| `.claude/skills/codixel/`, `drafts/` | Ignored by git: the fetched pixel-art skill, and the drafts made while exploring new art (reference images, draft scripts, comparison sheets). A unit test checks that both stay ignored. |
| `tools/make-config-docs.mjs` | Writes `docs/ominous.example.jsonc` and `docs/ominous.schema.json` from the config declaration in `Logic.js` (`--check` only compares); a unit test fails when they are stale. |
| `.githooks/pre-push` | The pre-push hook: runs the unit checks before every push except a deletion. |
| `tools/lint.sh` | Static checks: `qmllint` on the QML, `shellcheck` on the scripts, `tsc` on the JSDoc types of `Logic.js`, `mypy` on the Python. |
| `tools/shoot-card.sh` | Photographs one theme in one phase: a synthetic card on an opaque veil, never the desktop. Holds real alerts while it runs (`hold`) and stops if a card is already on screen; `make-preview.sh` and `theme-check.sh` hold them for their whole run. Every shot is a still card: the payload's `still: {nowMs, frame}` holds the card at a fixed time and one sprite frame, with no animation, no jolt and no closing by itself, so the same arguments give the same picture (start 10:00, end 10:30; relaxed and tense drawn at 09:50:30, angry at 10:01:35, local time). `OMINOUS_SHOOT_FRAME=<n>` picks the frame (default 0; the phase's first when it has fewer); `OMINOUS_SHOOT_WAIT=<seconds>` (0 to 30) waits longer (or shorter) than the default 1.6 s for the veil to turn opaque before the capture. Only screenshot tools send `still`; the input guard keeps the real clock. |
| `tools/shoot-panel.sh` | Photographs the bar panel in one `demo` scene (`basic`, `more`, `strategy`, `changed`): made-up data only, cropped to the panel card from the rectangle the widget reports (`demoPanel`), corners outside its radius transparent, never the bar or the desktop. Holds real alerts while it runs and stops if a card is on screen; the panel opens on the focused monitor and takes the keyboard for a few seconds (at most 20). Only on Omarchy's own bar. |
| `tools/render-frames.py` | Renders a theme's frames as pictures, exactly as the card draws them (one PPM per frame, a cell size, over a background color): the faces and strips of `make-doc-images.sh` and `make-preview.sh` need no screenshot. |
| `tools/make-doc-images.sh`, `docs/images/` | The pictures of the README and the docs, and the script that makes them: `cards` (two still cards, `shoot-card.sh`), `panels` (the four demo scenes, `shoot-panel.sh`) and `art` (each character's faces, filmstrip and angry animation, rendered from the theme files). `cards` and `panels` need the running shell and the Omarchy theme `ethereal`, and hold real alerts; `art` runs anywhere and gives the same bytes on every run. |
| `tools/make-preview.sh`, `preview.png` | The marketplace picture (1600x900) and the script that composes it: the title and tagline, the shiba's and the boss's faces relaxed and angry (`render-frames.py`, the showcase frames), the marine's relaxed card behind its angry card (`shoot-card.sh`), the mode hint, over the background picture. Only under the Omarchy theme `ethereal` (it writes nothing otherwise) and with JetBrains Mono Nerd Font; holds real alerts. |
| `tools/preview/background.jpg`, `background.md` | The background of `preview.png`, generated by the author, and the note on its origin with the prompts (`tests/packaging.test.mjs` checks both). |
| `.claude/skills/ominous-theme/` | The agent skill for drawing and reviewing characters. |
| `.agents/skills/` | The OpenSpec skills. `openspec update` links them into `.claude/skills/openspec-*`; git ignores the links, because the marketplace refuses a plugin folder that holds a symlink (a unit test checks that git tracks none). |
| `tests/` | Unit tests by concern (`*.test.mjs`), live checks against the running shell, and `run.sh`. |
| `openspec/` | Specs and changes. |

### The service's cycle

```mermaid
flowchart TD
  poll["Every 60 s: omacal agenda --json<br/>(Logic.readAgenda)"] --> follow["Follow the agenda card on screen<br/>(Logic.followShown: keep, forget, close, update)"]
  follow --> tick
  timer["Every 5 s"] --> tick{"tick(): a hold,<br/>or a closing card counting down?"}
  tick -- "yes" --> wait(["Wait for the next tick"])
  tick -- "no" --> due{"A meeting in its alert window,<br/>not alerted yet? (Logic.claimDue)"}
  due -- "no" --> wait
  due -- "yes" --> summon["shell.summon(id, payload)<br/>both themes; the next character<br/>when a strategy is on"]
  summon --> card["Alert.qml: Logic.normalizePayload,<br/>then the card on the drawing clock"]
```

An agenda read that fails keeps the last agenda and skips the follow; a tick also waits while
the next playful character's file is loading. The first tick after a `hold` ends follows the
agenda card before anything else. `test` and
`preview` summon a card straight from the command, and the screenshot tools summon a still card
(`still` in the payload, set only by `tools/shoot-card.sh`): its drawing clock stays at
`still.nowMs` and its sprite on one frame, while the input guard keeps the real clock.

### Settings

Ominous follows what OmaCal's agenda says about an event, with no setting of its own: all-day,
declined and quiet events never alert; OmaCal's settings for its own views and reminders are
not copied. Ominous's keys are for the card: when it appears, how it looks, which calendars and
links deserve one. Every key is declared in `CONFIG_FIELDS` and set in `ominous.json`. A
**panel key** can be set from the panel too: one that people change often and understand at a
glance. These are the keys of `OVERRIDE_KEYS`, saved in `overrides.json`, and `mode` and
`themes`, saved in `state.json` and `themes.json` (`PANEL_ROWS` is the panel's layout, not
this list). Any other key is a **file-only key** ("—" in the Panel column of
`docs/configuration.md`, as `joinHosts`), documented and tested the same. An escape hatch from
an OmaCal fact, added only after a real request, is a file-only key whose default follows
OmaCal. A file-only key may move to the panel later; a panel key never leaves it, since what
people saved from the panel would stop applying. The user decides, before a change is written:

- when a field only approximates what they want (`quiet` says a title is listed, not whether
  OmaCal still reminds of it);
- when its meaning is weak for a full-screen card (an event shown as Free);
- when OmaCal changes what a field means;
- when following a field could silence every card;
- which list a new key belongs to, when that is unclear.

## Checks

```bash
tests/run.sh                 # all checks: unit + art check + lint + live against the running shell
tests/run.sh --unit          # unit + art check + lint; needs no shell
tools/lint.sh                # lint only: qmllint, shellcheck, tsc, mypy
tests/run.sh --live --restart --keys   # live only, after a QML edit; --keys also types M on the card
tests/run.sh --restart --refresh       # all checks; --refresh also checks that a test card stays open
                                       # across an agenda refresh (about a minute). Run before a release
tests/theme-check.sh <dir>   # the card under a light and a dark Omarchy theme, screenshots in <dir>;
                             # puts your Omarchy theme back and proves it
```

`tools/lint.sh` runs `qmllint` with the shell's modules on its import path (through a
temporary `qs` link to `/usr/share/omarchy/shell`). Three categories come from how the shell
and Quickshell describe their own types, so they print as info and never fail:
`missing-property`, `signal-handler-parameters`, `uncreatable-type`. Any other finding fails.
Where the shell is not installed, as on GitHub, `qmllint` is skipped with a notice and the rest
still runs. `tsc` (strict) checks a copy of `Logic.js` without its `.pragma library` line, which
is not JavaScript; `mypy --strict` checks `tools/*.py`. Both come from `mise.toml`, so a
missing one fails with a hint to run `mise install`.

Every `tests/run.sh` adds a line to `tests/results.log` (not committed): date, commit, results
and what failed. On GitHub, `.github/workflows/tests.yml` runs `tests/run.sh --unit` on every
push and pull request; the live checks need a running shell and stay local.

A `pre-push` hook runs `tests/run.sh --unit` (through `mise exec` when mise is installed) and
blocks a push that fails it. Git does not enable hooks by itself: run
`git config core.hooksPath .githooks` once in each checkout. `git push --no-verify` skips it on
purpose.

The live checks use your real session: the card shows up and grabs the keyboard several times,
for a few seconds each, and for about a minute in a row with `--refresh` (longer if the agenda
is not read).
They restore the state files and any user theme they touch, and check that `ominous.json` is
unchanged.

## Code style

Every function, component and script has a doc comment, in the styles of the Google style
guides; `tests/style.test.mjs` checks they are there. Say what it does, what it takes and what
it gives back. A one-line function with a clear name gets one summary line. Comments inside
the code are for a why that the code cannot show.

- **JavaScript** (`Logic.js`): JSDoc with types, one `@param` per parameter and `@returns`.
  Shared shapes are `@typedef`s at the top (`Config`, `AgendaEvent`, `Theme`, `Payload`, `Mode`,
  `Phase`). The types are checked by `tsc`: make them precise instead of silencing it. Untrusted
  input (a parsed file or payload) is `*`; an empty object that fills up gets a
  `/** @type {...} */` line above it.

  ```js
  /**
   * What Enter does. Without a link it can only dismiss, whatever is selected.
   *
   * @param {number} selected 0 = Join, 1 = Dismiss.
   * @param {string} url The safe join link, or "".
   * @returns {string} "join" or "dismiss".
   */
  ```
- **QML**: a `/** */` block above the root object saying what the component is, its `In:`
  (properties) and `Out:` (signals, or what it writes). Every function has typed parameters
  and return value, and a JSDoc block without types, since they are in the signature.

  ```qml
  /**
   * Opens the overlay with a payload.
   *
   * @param payload The payload object.
   * @returns Whether the shell accepted it.
   */
  function summon(payload: var): bool {
  ```
- **Bash**: a header comment after the shebang (what the script does and how to call it),
  and the Google Shell Style Guide block above each function (`Globals:`, `Arguments:`,
  `Outputs:`, `Returns:`, each only when it applies); a one-line function gets one `#` line.
  A check in `tests/live.sh` is described by its `check "..."` line.
- **Python**: Google style docstrings (`Args:`, `Returns:`) on the module and every function,
  and type hints everywhere, checked by `mypy --strict`.

## Security

The reasons for this setup, the alternatives turned down and how to copy it to another project are
in [review-gates.md](review-gates.md); this section is the map for this plugin.

The plugin shows and acts on data it does not control: the calendar's owner can write a
meeting's title, place, calendar name and link. Reviews look at that path at three levels:

| When | What | Where it is triggered |
|---|---|---|
| Every push | Unit tests, lint, art check | `.githooks/pre-push`, and the CI |
| End of every change | Code review and security review of the change's diff, against its proposal and specs and the map below | The last task group, "Review", required by `rules.tasks` in `openspec/config.yaml` |
| Before every release | Audit at the level decided in order: the whole code (full) when no valid full audit is on record, or the environment changed (a field missing from the record counts as a change), or the release brings a new name (a command, file, IPC verb or input field the code at the last full audit does not use); otherwise the diff since the last full audit plus the whole map rows of every source a changed shipped file handles, of every rule a changed check holds and of every row this section changed (narrowed) when the shipped code changed beyond comments, or the checks (`tests/`, `.githooks/`, `.github/`) or this section changed; otherwise skipped, but never right after a release whose fixes were only re-checked. Then an update of the map | The "Review and audit" step of the `ominous-release` skill; a blocker or a should-fix stops the release, and its fixes take the audit-fix path |

### The map: untrusted data to its uses

Which sources each shipped file handles. A narrowed audit reads, for every shipped file its diff
touches, the whole map rows of these sources; a touched shipped file with no line here makes the
audit full. A file that starts handling another source updates its line in the same change.

| Shipped path | Sources it handles (the map's "Source" column) |
|---|---|
| `Service.qml` | Every source but "Keys while the card opens": it reads the agenda, the calendar list, every state and theme file, builds the IPC payload and the `status` reply, logs, and runs the panel commands (`command()`), `set` and `save` |
| `Alert.qml` | "OmaCal agenda: title, place, calendar name, link", "OmaCal agenda: link", "OmaCal agenda: a meeting changed while its card is open", "Keys while the card opens", "IPC payload", "`ominous.json`, `state.json`, `themes.json`" (it writes `state.json`), "User theme files" (captions and sprites through the payload), "Long text from a calendar" |
| `BarWidget.qml` | "Calendar names and join hosts", "Panel commands", "OmaCal agenda: title and link" (the `status` reply, read whole), "OmaCal calendar list", "A host typed in the panel's Join hosts field", "`overrides.json`", "`ominous.json`, `overrides.json`, `state.json`, `themes.json` (all editable with the user's rights), on `save`" |
| `components/ActionButton.qml`, `components/LinkNotice.qml`, `components/ModeSwitch.qml`, `components/PhaseSprite.qml`, `components/PixelSprite.qml`, `components/ProgressLine.qml` (the card's pieces) | The sources of `Alert.qml` |
| `components/SettingsPanel.qml` (the panel's content) | The sources of `BarWidget.qml` |
| `components/ThemeSlot.qml`, `components/ThemeFile.qml` (the service's theme reads) | "User theme files", "User theme file names", "`service.json`" (the character's file name) |
| `Logic.js`, and any other `.js` file at the root | Every source |
| `themes/` | "User theme files" (the shipped ones go through the same checks) |
| `manifest.json` (beyond its `version` line) | Every source: it names the files the shell loads |

| Source | Used for | Rule | Held by |
|---|---|---|---|
| OmaCal agenda: title, place, calendar name, link | Text on the card | Every `Text`, `Label`, `TextEdit` and `TextArea` is `Text.PlainText` (rich text can load remote images); title, place and calendar name are one cleaned line of bounded length (`Logic.cleanText`), so line breaks and direction overrides cannot reshape or reorder the card | `tests/style.test.mjs`, `tests/payload.test.mjs` |
| OmaCal agenda: link | Opening the browser | `Logic.safeUrl` (`https://` only, at most 2048 characters, with a host, no spaces, `\`, control characters; no `$` or `--private` anywhere, no `%` in the host) and an argument list, never a shell; Join is the default only for a host in `joinHosts`, and the host shown is the one opened, with every character outside printable ASCII escaped and the length capped (`Logic.linkHost`, `Logic.displayHost`, `Logic.joinTarget`); "recognized" means the service, not the meeting | `tests/hosts.test.mjs`, `tests/agenda.test.mjs` |
| OmaCal agenda: title and link | The journal and `status` | Only the event id is logged, quoted (`Logic.quoted`), with at most a fixed rule name (`Logic.newRefusals`, once per event and start); `status` never prints a title | `tests/style.test.mjs` (log lines, a check of each line, not of the data flow), `tests/agenda.test.mjs` (`status` of an agenda with titles) |
| OmaCal agenda: number of events | The card taking the screen and the keyboard | One card per group: when an alert fires, every unconfirmed event (not accepted, not organized) starting within the next minute counts as alerted (`Logic.claimDue`), so a flood gives at most one card per minute of start times (not of wall clock); a confirmed event always gets its own card and wins a tie; a start a `Date` cannot hold is not alertable | `tests/agenda.test.mjs` |
| OmaCal agenda: size of the output | The shell's memory | The command reads at most 1 MiB and one byte (`Logic.AGENDA_COMMAND`, `head -c`); more than 1 MiB, counted in UTF-8 bytes, is refused as "agenda too large" and the events read before stay in use (`Logic.readAgenda`). No cap on the number of events: within 1 MiB the work per tick is linear, and a cap could push out a meeting the user accepted | `tests/agenda.test.mjs` (the command under a stub `omacal`, the byte count, the kept events) |
| OmaCal agenda: what OmaCal builds before printing (huge titles, dense recurrences) | Memory and time of the agenda child; refreshes stopping | OmaCal runs with at most 512 MiB of private writable memory (`ulimit -d`: heap and private anonymous mappings; not shared mappings, libraries or the stack) and the whole read is stopped at 30 s, then killed 5 s later (`timeout -k 5 30`, outermost; GNU `timeout`, the one Omarchy ships, signals its whole process group, which holds `bash`, OmaCal, `head` and any descendant that keeps the pipe open, while uutils `timeout -k` kills only `bash`), all in the fixed argument list (`Logic.AGENDA_COMMAND`); `set -e` means a limit that cannot be set stops the read instead of running OmaCal unbounded. A deadline reads as "omacal timed out"; the kill 5 s later (a `TERM` trap keeps `bash` waiting so it reaches a part that ignores SIGTERM) as "omacal exited with 9" (Quickshell reports a process killed by a signal with the signal's number); an OmaCal killed by the kernel's OOM killer as "omacal exited with 137" (`bash` reports its child's death); an allocation the limit refuses as whatever code OmaCal then exits with (an abort is 134); the events read before stay in use, and the read ends before the next 60 s poll. Known limits: the boot option `ignore_rlimit_data` turns the mmap side of the limit into a log line; a child that leaves the process group (`setsid`), or a grandchild that ignores SIGTERM after its parent exited, is not killed, though the read still ends at the deadline; a process in uninterruptible sleep ignores the kill until its system call returns; a hostile feed that keeps every read failing keeps the last good agenda until it changes | `tests/agenda.test.mjs` (the command, the limit OmaCal sees, fail closed, a descendant that keeps the pipe, an OmaCal that ignores SIGTERM, run with a GNU `timeout`, `gnutimeout` on the CI runner; without one it is skipped locally and fails on CI, the exit codes) |
| OmaCal agenda: a meeting changed while its card is open | The link Join opens, the text on the card | After each refresh the agenda card follows its meeting (`Logic.followShown`): changed fields update the card with a note and the usual selection rule for the new link; removed, declined, quiet or moved meetings get a closing card without a link; a dismissed card never reopens; when the shell cannot say whether the card is open, a change hides it; during a `hold` (at most 60 s) the card keeps what it shows and is followed once when the hold ends. How `follow()` applies that to a real agenda is checked by review only (see the change `fix-0-3-1-manual-review`, design, known limit); that `test` and `preview` cards are not followed is pinned by a unit test and checked live | `tests/agenda.test.mjs` (including `test` and `preview` forgetting the agenda card), `tests/live.sh --refresh` (a test card across a refresh) |
| OmaCal agenda: `quiet` | Whether a meeting gets a card, the grouping of invitations, the `status` counts, the panel's next meeting, the next character's time, the closing line of an open card | Set by OmaCal from the user's own quiet list, matched on the title; only `quiet === true` skips (`Logic.ALERT_RULES`, `Logic.alertRefusal`), anything else counts as not quiet. It can only take a card away, never add one, open a link or run anything; it is never shown or put in `status`, the journal names only the rule (`quiet`) beside the quoted event id (`Logic.newRefusals`), and the closing line is fixed text (`Logic.noticeText`). Known limits: every event whose title matches the list is skipped, an accepted or organized meeting as well as an invitation whose title the inviter chose (the list is the user's own, and a "contains" entry can catch a real meeting); `quiet` does not say whether OmaCal still reminds of the event | `tests/agenda.test.mjs`, `tests/payload.test.mjs`, `tests/characters.test.mjs` |
| Keys while the card opens | Joining or dismissing | Input is ignored for a second after the card opens or moves to another monitor, after it gets the keyboard back (an unlock, after a card opened under the lock), and after every key pressed while ignored, decided at the moment of the input (`Logic.isGuarded`) | `tests/card.test.mjs`, `tests/style.test.mjs` (every input handler of `Alert.qml` asks `guardedNow()`; the key item's focus handler restarts the guard), `tests/live.sh` (keys) |
| IPC payload (`summon`, same user) | The overlay | `Logic.normalizePayload` checks every field again with the config's ranges (`dim` 0 to 1, seconds 0 to 3600, anything but `true` false for `fullTenseIntro` and `returnWhenStarted`), `joinHosts` included; the `notice` passes only with a known kind and known field names, a countdown of 1 to 60 whole seconds and a moved-to time a `Date` holds (`Logic.normalizeNotice`), and its line is built from a fixed vocabulary, never from payload text (`Logic.noticeText`); `still` passes only as a whole `nowMs` a `Date` holds and a whole `frame` from 0 (`Logic.normalizeStill`), and fixes only what the card draws: the input guard keeps the real clock, so `Esc`, Dismiss, Join and `shell hide` close a still card as any other, and the service never sends it | `tests/payload.test.mjs`, `tests/style.test.mjs` |
| `ominous.json`, `state.json`, `themes.json` | Behavior and theme file names | `Logic.checkConfig` (a refused value falls back to its default and is reported in `ignoredValues`), `Logic.resolveMode`; a theme name is a slug (`Logic.isThemeName`), never a path; a strategy name is never a professional theme (`Logic.checkConfig`, `Logic.parseThemeOverrides`), so it never reaches a file path | `tests/config.test.mjs`, `tests/characters.test.mjs` |
| `service.json` (written only by the service; anyone with the user's rights can edit it) | The defaults epoch, the playful character's file name | `Logic.parseServiceState`: a text over 64 KiB is not parsed (read as broken: epoch 1, alerts go on); the epoch a whole number from 1 to 1000000 (a newer one is kept and never lowered by `adopt`, the latest known applied); names only through `Logic.isCharacterName` (a slug, never a strategy, never a name every object has such as `__proto__`), lists deduplicated and capped at 64; names out of the pool are dropped when the pool is computed (`Logic.rotationPool`, `Logic.nextCharacter`); a name reaches only `userDir/<name>.json` and `shippedDir/<name>.json` (`ThemeSlot.qml`), and an empty name gives no path | `tests/characters.test.mjs` |
| User theme file names | The pool and the theme list | `Logic.themeCatalog`: only slugs (`Logic.isThemeName`), never a name every object has (`__proto__.json` is skipped), names kept in an object without a prototype | `tests/characters.test.mjs` |
| User theme files | Colors, caption and sprite; the shell's thread | A file over `Logic.MAX_THEME_CHARS` (1 MiB) is not parsed (`components/ThemeFile.qml`), and every theme in the catalog is read for its emoji; `Logic.normalizeTheme`: colors only (at most 40 characters), captions one cleaned line of 80 characters (`Logic.cleanText`) drawn clipped, sprites at most 40x40 cells and 64 frames per phase, `loopFrom` a whole frame index or 0 | `tests/themes.test.mjs` |
| OmaCal calendar list (`omacal calendars --json`), for the panel's Calendars menu | The panel's text; the service's memory and time | Run only by the service, at start, on `calendars` and when the panel opens: a fixed argument list with the agenda's memory limit (`ulimit -d`), stopped at 10 s and killed 5 s later as the agenda read is (GNU `timeout` signals the whole process group, and a `TERM` trap keeps `bash` waiting, so the kill also reaches an OmaCal that ignores SIGTERM; uutils `timeout -k` would kill only `bash`; the agenda row's known limits apply: `ignore_rlimit_data`, `setsid`, a grandchild that ignores SIGTERM after its parent exited, uninterruptible sleep), at most 64 KiB and one byte read (`Logic.CALENDARS_COMMAND`); a read that fails is logged and the list stays as it was; `Logic.parseCalendars` keeps each `summary` as one cleaned line (`cleanText`, 80 characters), lowercase as `calendars` matches, at most 64, and anything unreadable as no list; the menu shows them as plain text and a tick saves the lowercase name through `set`, checked as `calendars` | `tests/agenda.test.mjs` (the command, an OmaCal that ignores SIGTERM and one that obeys it, run with a GNU `timeout`, `gnutimeout` on the CI runner; without one they are skipped locally and fail on CI; a failed read logged and the list kept), `tests/panel.test.mjs` |
| A host typed in the panel's Join hosts field | `joinHostsAdd`, so Join first for that host | Sent through `set` as a JSON list and checked as `joinHosts` (`Logic.checkHostList`); a refused entry refuses the whole command; what Join opens is still only `https://` (`Logic.safeUrl`) | `tests/config.test.mjs` |
| `overrides.json` (written only by the service, from the panel or `set`; anyone with the user's rights can edit it) | The settings in use (calendars and join hosts included), the `config` comment, `status` | `Logic.parseOverrides`: a text over 65536 characters or not a JSON object is ignored whole; only the keys of `Logic.OVERRIDE_KEYS`, a `set` argument over the same cap, or a result the reader would ignore, is refused; each key checked as the same key of `ominous.json` (`Logic.checkOverride`: hosts as `joinHosts`, at most 253 characters, service names from `Logic.JOIN_SERVICE_NAMES`, at most 64 entries a list, `dim` also `null` for the theme's veil); `joinHosts` itself is never set from the panel; a refused value or unknown key is dropped and listed in `ignoredOverrides`; the service writes it whole and atomically, and the overlay never reads it (a card gets its values through the checked payload) | `tests/config.test.mjs` |
| Calendar names and join hosts (`ominous.json`, `overrides.json`, OmaCal); theme `emoji`; the status's `lastError` (the last agenda read's error, from the service or the parsed `status` reply) | Text in the bar panel | Calendar names (`ominous.json`, `overrides.json`, OmaCal) and hosts reach the panel's `MultiSelect` menus as options, already checked: a calendar as one cleaned line (`Logic.cleanText`, 80 characters; `Logic.calendarKey` for the value, at most 64 calendars), a host as `Logic.checkHostList` keeps it (letters, digits, `-` and `.`, at most 253 characters); every `Text` of `MultiSelect`, `Button`, `Dropdown` and the panel is PlainText, and the panel's own `Text` shows only counts and fixed words; an `emoji` is one emoji or nothing (`Logic.themeEmoji`: at most 8 UTF-16 units, emoji code points and joiners only, else 👤); apart from those menu options, only fixed labels from `Logic.PANEL_ROWS` and `PANEL_TEXT`, slug theme names, checked emoji and numbers reach the `qs.Ui` controls; the header shows the next start's time (`Logic.clockLabel`) or a fixed `PANEL_TEXT` line, its tooltip at most a fixed `PANEL_TEXT` text, never a title; `lastError` is only compared with "omacal exited with 127" (`Logic.panelModel`), never shown | `tests/panel.test.mjs`, `tests/themes.test.mjs`, `tests/style.test.mjs` (the panel's `Text` items, no string of its own in `SettingsPanel.qml`) |
| Panel commands; "Open config"; "Terminal commands" | Processes the bar widget starts; the reply line of the panel | Through the service's `command()` when the bar gives `serviceFor`, else `omarchy-shell ominous <verb> <spec>` as an argument list, never a shell; the spec is checked by the same functions as the IPC (`Logic.setCommand`, `resetCommand`, `modeCommand`, `themeCommand`, `excludeCommand`); the editor gets `ominous.json`'s fixed path as one argument (`omarchy-launch-editor`); "Terminal commands" starts `omarchy-launch-floating-terminal-with-presentation` with fixed words (`omarchy-shell`, `ominous`, `help;`, `exec`, `bash`), which the launcher joins into one `bash -c` line with nothing to expand: the list, then an interactive shell; the `status` reply is collected whole and refused over 256 KiB, and the reply of `save` or `reset "all"` is shown as one cleaned plain-text line (`Logic.cleanText`, 300 characters; through IPC, the reply is collected whole and cut to its first 4 KiB); during a `demo` every command that changes something (`Logic.demoRefuses`) is refused at the top of its `cmd*` function, so the panel on both paths and a terminal get the same refusal, and `status` is built from fixed values only (`Logic.demoStatus`) | `tests/style.test.mjs` (argument lists only), `tests/demo.test.mjs`, `tests/live.sh` (`set`, `reset`, `mode`, `save`, `help`, `demo`) |
| `ominous.json`, `overrides.json`, `state.json`, `themes.json` (all editable with the user's rights), on `save` | `ominous.json` and `ominous.json.bak` (written by the service); the three state files cleared | Only on an explicit `save` (the panel asks first). `Logic.saveRefusal` writes nothing for a file over 1 MiB (read on the shell's thread), one that does not parse, is no object, or holds a value Ominous ignores; a file that differs from the text Ominous last read is refused too. `Logic.saveDocument` keeps the file's own object and writes only the checked values in use (the same checks as the panel's keys, `mode`, theme slugs), never `joinHosts`; the text is `JSON.stringify` under a fixed comment (`Logic.savedConfigText`). The backup is the old text, written first. Writes are atomic and blocking, and follow a link at either path (measured, design of `save-config-and-panel-more`), so a link only redirects the user's own file. The file is read back with the install's epoch and compared (`Logic.settingsDiff`); a missing, broken or partly ignored read-back counts as different; only then are the state files cleared, else the old text is put back; a watcher read that started before the write is read again, one read at a time (`ReadGate`, as for `state.json` and `themes.json`); a file over 1 MiB is refused before it is parsed | `tests/config.test.mjs`, `tests/live.sh` (`save`, its refusal) |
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

### APIs not allowed

None of these is in the plugin, and `tests/style.test.mjs` fails when one appears in a `.qml` or
`Logic.js` file, because each runs or loads something from a string:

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

### Auditing before a release

The `ominous-release` skill ("Review and audit") holds the procedure and its commands; this is
what it decides. `<C>` is the commit an audit read (for this release, `HEAD` when the audit runs
or the skip is decided, whatever the level), `<F>` the last commit of the audit-fix change when
there was one, the base the `<C>` of the newest valid full record. The record is the newest
release tag, ancestor of the release, with a line `Audit: full at <C>`, optionally followed by
`, fixes re-checked at <F>`. It is valid only when `<C>`, and `<F>` when present, each resolve to
one commit that is an ancestor of the release (`git rev-parse --verify`,
`git merge-base --is-ancestor`), `<C>` is an ancestor of `<F>` when there is one, and the tag differs from `<F>` (else `<C>`) only in
`CHANGELOG.md`, the `version` line of `manifest.json` and `preview.png`; else it counts as no
record. `v0.4.0`, written before these rules, names the fix commit `4a4317e` as `<C>`: the
release after it is at least narrowed, and its brief includes `git diff 3679395 4a4317e`.

1. **Full**, when there is no valid record, or the environment measured now differs from the
   record's or has a field the record lacks, or the diff since the base brings a **new name**:
   an external command, a file, an IPC verb or an input field that the code at the base does
   not use. The skill gives the inventory of the diff, the four `git grep` lookups in the code
   at the base, and the rule that a match counts only on a line that does the same thing (runs
   the command, reads or writes the file, defines the verb, reads the field from data of the
   same class, defines the verb in the `IpcHandler` or as a `case` of `command()`); any doubt
   counts as new.
2. Otherwise **narrowed**, when the shipped files (the QML files, `components/`, every `.js`
   file at the root, `themes/`, `manifest.json` except its `version` line) differ from the base beyond comments,
   or the checks (`tests/`, `.githooks/`, `.github/`) differ, or this "Security" section
   differs: the audit reads the diff since the base and, whole (the functions each rule cites,
   their QML callers, the twin command builder), the map rows of the sources the table above
   gives for every shipped file the diff touches, the rows whose "Held by" names a check the
   diff touches, and the rows the diff of this section touches. Its verdict says in one line whether it met a new
   name; a yes, or no such line, makes it full.
3. Otherwise **skipped**, and the user is told the base and the files compared. Any doubt on
   "comments only" counts as narrowed. Never skipped right after a release whose record has
   re-checked fixes: the fix has not been in a full read.

Neither elapsed time nor the version class is a reason: an unchanged line can break in a new
context (Qt 6.12 did), and the context is checked directly. The annotated tag records the level
and the commits; after a full audit it also records the environment, the packages behind every
command the map follows:

```
Audit: full at <C>, fixes re-checked at <F>
Environment: omarchy <v>, qt6-base <v>, qt6-declarative <v>, quickshell <v>, systemd <v>, uwsm <v>, bash <v>, <owner of timeout> <v>, browser <package> <v>, omacal sha256 <12 hex>, marketplace <short sha>
```

or `Audit: narrowed from vX.Y.Z at <C>, fixes re-checked at <F>` / `Audit: skipped, comments
only since vX.Y.Z at <C>`; with no fix, the `, fixes re-checked at <F>` part is left out. The
`ominous-release` skill gives the command for each field. A full audit goes as follows.

Walk the map over the whole code, not the diff. For every place where calendar, IPC, config,
state or theme data enters (every file of the table of sources above), follow it to every use:
a `Text`, a process or `execDetached`, a file path, a log line, `status`. A use not in the map
is a finding, and so is a line in the map that no longer holds. Check that the browser is
started with an argument list and that nothing built from the data reaches a shell. Run the
tests that hold each rule, then update the map and the table of sources.

A blocker or a should-fix stops the release; a map line that claims a guarantee the code does
not give is always should-fix. A nit does not: it goes to the maintainer's backlog, or is fixed
with the others when it is map wording. The findings are fixed in one **audit-fix change** per
audit, limited to the files of the listed fixes, their tests, the map and file-to-source lines they name,
the change's own folder, spec deltas and the changelog; its re-check ties every hunk to a listed
finding, and a hunk with none makes it an ordinary change. It has a plan review only for a fix with a
design choice; its review is the auditor's re-check of the fix, plus a code review when a fix
changes logic. The re-check is the audit of the fix: the audit runs again, full, only when the
re-check finds a fault outside the fix; a change that grows beyond its list becomes an ordinary
change, and the level is decided again, never lower.

A doubt on a mechanical check (the record, the lookups, the table of sources, the verdict line,
"comments only", the allowed paths) takes the heavier path without asking. A judgment that
picks a lighter path (nit rather than should-fix, no code review or no plan review for an audit
fix) comes with a confidence from 0 to 1 and a reason that cites a file, line or command; below
0.80, or with no citation, the agent asks the maintainer. It always asks when an environment
field cannot be measured or comes out empty, and when a finding is marked both a nit and a
guarantee of the map.

## Drawing the shipped characters

`marine`, `shiba` and `boss` are drawn in `tools/draw-themes.py`. Change the art there and
rerun it; never edit their JSON by hand, because `tests/run.sh` fails when the two differ.

Every character goes through drafts: reference images (CC0, public domain or own) and draft scripts using
codixel (`mise run setup`) in `drafts/`, candidates compared on PNG sheets, then the chosen
frames exported as text grids to `tools/art/<theme>/<phase>.txt` (rows of palette letters,
frames separated by one empty line). The script reads the grids from `tools/art/<theme>/`
(`read_grids`) and keeps each palette, captions, timings and `shake`. A palette color may carry
alpha (`#rrggbbaa`, the shiba's storm mist, the boss's smoke). Each
character is also summed up in `tools/art/<theme>/character.json`, with the keys and labels of
`tools/art/characters.schema.json` (checked by `tests/themes.test.mjs`), and its animation in
`tools/art/<theme>/storyboard.json`: the phases cut into scenes and beats with stable ids
(`tense.intro.closeup`), what each shows, and which frames are identical. Its format and the
animation standards (frame times, intro lengths, the close-up) are in
`tools/art/storyboard.schema.json`; the same test checks each storyboard against its theme file.
Two keys choose what the pictures show: `angry.showcase` in `character.json`, the angry frame
that stands for the character in still pictures (README, docs, marketplace picture), and `film`
in each phase of `storyboard.json`, the frames of the character's filmstrip with a caption of
one or two lowercase words each (`{"frame": 10, "caption": "laugh"}`). Every shipped character shows the same
number of tiles, split the same way around `loopFrom` (relaxed 1; tense 3 + 1; angry 3 + 3), so
the strips compare column by column; the counts are the schema's `filmCounts`.
A grid that breaks the contract (an unknown letter, a short row, trailing spaces, a size over
40x40 or 64 frames) stops the script with its file and line. The
[ominous-theme skill](../.claude/skills/ominous-theme/SKILL.md) has the rules and the steps.

```bash
tools/draw-themes.py --show  # write the themes and print every frame as text, to review
tools/draw-themes.py --check # exit 1 if a theme file differs from the script
tools/shoot-card.sh shiba playful angry /tmp/shiba.png   # look at one theme in one phase
```

## Releasing

The plugin ID, `io.github.tuland.ominous`, is permanent once listed on the
[Omarchy plugin marketplace](https://plugins.omarchy.org): never change it. An agent follows
the `ominous-release` skill, which also proposes the version from what changed.

1. Every user-visible change is listed under `Unreleased` in [CHANGELOG.md](../CHANGELOG.md)
   (Keep a Changelog). Choose the version with SemVer: fix = patch, addition = minor, a break
   = major (a minor while in 0.x).
2. Audit at the level "Auditing before a release" above decides; a blocker or a should-fix
   stops the release and is fixed through the audit-fix change described there. Check that every new `ominous.json` key is in the changelog.
3. Rename `Unreleased` to the version and date, set the same `version` in `manifest.json`
   (`tests/packaging.test.mjs` fails if they differ), and run `tests/run.sh --restart --refresh`. If
   the card looks different, also run `tests/theme-check.sh <dir>` and `tools/make-preview.sh`
   (under the Omarchy theme `ethereal`), and look at `preview.png` before committing it.
4. Commit `Release X.Y.Z` on `main`, check that nothing but the release commit's files changed
   since the audited commit (`<F>` after an audit-fix change, else `<C>`), and push `main` only. Two gates on that commit: the GitHub `tests`
   workflow is green, and the marketplace's scripts (`validate-plugin-update.mjs`, or
   `validate-submission.mjs` for a new listing, and `security-baseline.mjs`) pass with no
   compatibility warning. Then tag that commit `vX.Y.Z` (annotated, with the audit record), push
   the tag, and publish a GitHub release with the changelog section.
5. Tell the marketplace, and answer a maintainer's review within seven days. While the submission is still in review, edit its issue so the bots
   validate the new commit, and answer the maintainer with what changed. Once the plugin is
   listed, use the marketplace's "Plugin verification" form, "Verify and publish a newer
   upstream commit", with the release commit; until it is approved the site shows the new
   version as unverified.
6. The first time only, with the repository public, submit it through the marketplace's
   [plugin submission form](https://github.com/omacom/omarchy-plugin-marketplace/issues/new?template=submit-plugin.yml):
   category **Productivity**, tags **quickshell** and **hyprland**. The marketplace reads the
   name, description, version and license from `manifest.json`, and the picture from
   `preview.png`.

