# Development

Keep the checkout elsewhere and symlink it into `~/.config/omarchy/plugins/io.github.tuland.ominous`.
After editing the code, run `omarchy restart shell`. `omarchy-shell shell reloadPlugins` is not enough:
it builds every plugin again, but from the code the shell already holds in memory (measured on Omarchy
4.6.3 for the service, the bar icon, the panel, the card and a module of `view/`). Nor is `rescanPlugins`,
which keeps what is already loaded. Saving a file reloads nothing.

Ominous targets the current Omarchy release and is tested on it. A shell API newer than an older
release is read only after checking that it exists, with the old behavior as the fallback, and
never through version checks; shell internals that change between releases are not used.
Omarchy documents no compatibility policy for third-party plugins and the manifest has no
minimum version, so this is the project's own rule.

One exception: `Commons.Translations`, the object that reads `i18n/`, exists since Omarchy 4.5, and
Ominous does not load before it. A missing QML type stops the whole file, so its absence cannot be
checked for, and a reader of our own would copy Omarchy's, the plural rules of every language
included. The README's "Requirements" says it.

`mise.toml` pins `node`, `shellcheck`, `typescript`, `mypy` and `uv` (which installs
`mypy`), the tools whose version changes a result; the CI
installs the same versions from it. With [mise](https://mise.jdx.dev) active in your shell,
run `mise trust` and `mise install` once in the checkout, and every command there uses them.
Without mise, the tests still run with the system's tools, but a different version may report
what the CI does not, or the reverse.

`mise tasks` lists the frequent commands of this page as tasks, each with what it does. What follows the
name goes to the command, as in `mise run test:live --restart --keys`, and a task always uses the pinned
versions, in a script too.

`mise run fetch-dev-extras` fetches the third-party tools used only for drawing characters,
into folders git ignores (`tools/fetch-dev-extras.sh`). Today that is
[codixel](https://github.com/mankidev/codixel) (MIT), a Claude Code skill for pixel art, pinned
to one commit and written to `.claude/skills/codixel/`; nothing from it is checked out or run by
the script, and the plugin never ships it. Run it once if you draw; the tests and the CI do not
need it. To move to a newer commit, read its code first (as was done for the pinned one), then
change the SHA in the script.

Tools used only for development: `node` (unit tests), `python3` (scripts and the character
generator), `qmllint` (Qt 6, at `/usr/lib/qt6/bin/qmllint`), `shellcheck`, `tsc` and `mypy`
(static checks),
`grim` (screenshots), `wtype` (the `--keys` checks) and ImageMagick (`magick`, for
`preview.png` and `docs/images/`).

## Layout

The structure follows the shell's own plugins (`/usr/share/omarchy/shell/plugins/`): entry QML
files at the top, two folders of pure modules (`logic/` decides, `view/` words), the texts in `i18n/`, reusable pieces in `components/`. Where each kind of code
goes is in [design.md](design.md).

| Path | What it is |
|---|---|
| `logic/` | The pure functions, with no QML types, so node can run them: ES modules by area (`values`, `links`, `dates`, `languages`, `config`, `overrides`, `agenda`, `card`, `payloads`, `themes`, `characters`, `panel`, `log`; and `sources/`, below), each opening with a comment that says what it holds. `index.mjs` re-exports them all, and it is the only file QML imports (`import "logic/index.mjs" as Logic`). |
| `view/` | What a person reads, as pure functions too: `texts` (`text()`, which gives a text of `i18n/` with its values in place, and `isolate()`, `line()` and `list()`, which keep a line in order when it mixes scripts), `card` (the card's lines), `panel` (the bar panel's model: rows, header, buttons) and `terminal` (the replies of the commands, and `help`). `index.mjs` re-exports them, and it is the only file of the folder QML imports (`import "view/index.mjs" as View`). |
| `logic/sources/` | The meeting sources: `omacal.mjs` (OmaCal's bounded commands and agenda read), `calendar-file.mjs` (the calendar file) and `ics.mjs` (the iCalendar reader it uses). |
| `Service.qml` | Polls `omacal agenda --json` (or the calendar file without OmaCal) every 60 s, checks the alert window every 5 s, summons the overlay through the injected `shell.summon(id, payloadJson)`, watches the config, state and theme files; IPC target `ominous` (`test`, `preview`, `status`, `config`, `themes`, `theme`, `set`, `reset`, `mode`...), and `command()` / `statusObject()` for the bar panel, sharing the IPC handlers' functions. The mode lives in `~/.local/state/ominous/state.json` (written by the overlay and the service, each replacing it whole), the `theme` choice in `themes.json` and the panel's settings in `overrides.json` beside it (both written only by the service); `ominous.json` is written only by `save` (the panel's "Save to config file"), with a backup beside it (`config` only prints it). |
| `BarWidget.qml` | The bar icon (`md-bomb`) and its settings panel (`components/SettingsPanel.qml`): reaches the service through `shell.serviceFor`, else through the same IPC commands. |
| `Alert.qml` | The card: window, layout, keys, the mode's state file. `open(payloadJson)` / `close()`, a `PanelWindow` on `WlrLayer.Overlay`, theme tokens from `qs.Commons` (`Style`, `Util`, `Border`). |
| `components/` | QML pieces: `ActionButton`, `ModeSwitch`, `ProgressLine`, `PixelSprite`, `PhaseSprite` (frames and the angry jolt) for the card; `ThemeSlot` / `ThemeFile` (one mode's theme, watched) for the service; `FileWriter` (the only thing that writes a file) for the service and the card; `SettingsPanel` (the bar panel's content) and `TickMenu` (its menus of ticks) for `BarWidget.qml`; `Texts` (the texts in Omarchy's language, from `i18n/`) for all three. |
| `themes/` | The shipped themes. `marine`, `shiba` and `boss` are drawn by `tools/draw-themes.py`: change the art there and rerun it, never the JSON by hand (`tests/run.sh` fails if they differ). All three come from text grids in `tools/art/<theme>/`, exported from drafts and read by the script. |
| `i18n/` | The texts of the card and the panel, a folder for each area: `card`, `panel` and `themes` (the characters' lines). `reference.json` holds the English text of each key with its rules, and it is the only place where English is edited; `en.json` comes from it; `<code>.json` holds a language. The `reference.json` above them holds the rules for every text, and the names that are never translated; the other folders are records the plugin never reads: `read/` (what a person has read, and the texts left in English), `checks/` (what two checkers passed or contested), `evidence/` (how other projects write the short labels) and `rejected/` (the words turned down). Which languages show by themselves is not here: `logic/languages.mjs`. How to translate: [translations.md](translations.md). |
| `tools/i18n.mjs` | Writes each `en.json` of `i18n/` from its `reference.json` (`--check` only compares); a unit test fails when one is stale. The same run makes every language and its records follow a text that is gone or has another key. Keeps the records of `i18n/`, and computes from them the label and the weight of each text and the label of each language (`status`; [translations.md](translations.md)); only its `measure` uses the network. Gives the tests the texts of a language, as the shell gives them (`T` in `tests/helpers.mjs` is English). |
| `tools/draw-themes.py` | Draws the shipped characters and writes their JSON. |
| `tools/art/<theme>/` | The text grids of a redrawn character, one `<phase>.txt` per phase, read by `tools/draw-themes.py` (`marine`, `shiba` and `boss`). |
| `tools/grid-inspect.mjs` | Inspects the frames of `themes/<theme>.json`, read only: a crop, what changed between frames or since a git revision (one frame, or the whole theme), where a color sits, the palette, each phase's frames and timing (`phases`), a frame's mirror symmetry, the mean lightness of a crop (`show --mean`); and a reference PNG measured under the cell grid. For agents: `.claude/skills/ominous-theme/inspect.md`. |
| `tools/code-metrics.mjs` | Measures `logic/`, `view/` and the QML files, read only: each function's branches, nesting and returns against fixed thresholds, its size against its file's median, the string literals compared, and the repeated numbers. The Review reads the first numbers ("Design", "Complexity"); a code-quality round reads all of them (for agents: the `ominous-refactor` skill). |
| `tools/fetch-dev-extras.sh` | Fetches the development-only third-party tools (`mise run fetch-dev-extras`). |
| `.claude/skills/codixel/`, `drafts/` | Ignored by git: the fetched pixel-art skill, and the drafts made while exploring new art (reference images, draft scripts, comparison sheets). A unit test checks that both stay ignored. Never shipped. |
| `tools/logic.mjs` | Gives the Node tools and the tests the logic as `L`, imported from `logic/index.mjs`, and the texts as `V`, from `view/index.mjs` (`tests/helpers.mjs` re-exports both); `logicAt(rev)` loads the logic as it was at a git revision (`Logic.js`, at a revision before the split into `logic/`), and `showAt(rev, path)` reads any file there (`tools/grid-inspect.mjs` uses it). |
| `tools/make-config-docs.mjs` | Writes `docs/ominous.example.jsonc` and `docs/ominous.schema.json` from the config declaration in `logic/config.mjs` (`--check` only compares); a unit test fails when they are stale. |
| `tools/generated.mjs` | The part `tools/make-config-docs.mjs` and `tools/i18n.mjs` share: writing the files they own, or comparing them. |
| `.githooks/pre-push` | The pre-push hook: runs the unit checks before every push except a deletion. |
| `tools/lint.sh` | Static checks: `qmllint` on the QML, `shellcheck` on the scripts, `tsc` on the JSDoc types of `logic/` and `view/`, `mypy` on the Python. |
| `tools/capture.sh` | The capture helpers, sourced by `shoot-card.sh`, `shoot-panel.sh`, `make-preview.sh`, `make-doc-images.sh` and `tests/theme-check.sh`: the hold of real alerts, the check for the card's layer, the font lookup, the Omarchy theme's name and Omarchy's language (`tests/tools.test.mjs` ties its values to `logic/` and `Alert.qml`). |
| `tools/shoot-card.sh`, `tools/still-payload.mjs` | Photographs one theme in one phase, in Omarchy's language or in the one of `OMINOUS_SHOOT_LANG`: a synthetic card on an opaque veil, never the desktop. The payload comes from `still-payload.mjs`, built from `logic/`; the optional notice is any kind of `NOTICE_KINDS`. Holds real alerts while it runs (`hold`) and stops if a card is already on screen; `make-preview.sh` and `theme-check.sh` hold them for their whole run. Every shot is a still card: the payload's `still: {nowMs, frame}` holds the card at a fixed time and one sprite frame, with no animation, no jolt and no closing by itself, so the same arguments give the same picture (start 10:00, end 10:30; relaxed and tense drawn at 09:50:30, angry at 10:01:35, local time). `OMINOUS_SHOOT_FRAME=<n>` picks the frame (default 0; the phase's first when it has fewer); `OMINOUS_SHOOT_WAIT=<seconds>` (0 to 30) waits longer (or shorter) than the default 1.6 s for the veil to turn opaque before the capture. Only screenshot tools send `still`; the input guard keeps the real clock. |
| `tools/shoot-panel.sh` | Photographs the bar panel in one `demo` scene (`basic`, `more`, `strategy`, `changed`), in Omarchy's language or in the one of `OMINOUS_SHOOT_LANG`: made-up data only, cropped to the panel card from the rectangle the widget reports (`demoPanel`), corners outside its radius transparent, never the bar or the desktop. Holds real alerts while it runs and stops if a card is on screen; the panel opens on the focused monitor and takes the keyboard for a few seconds (at most 20). Only on Omarchy's own bar. |
| `tools/render-frames.py` | Renders a theme's frames as pictures, exactly as the card draws them (one PPM per frame, a cell size, over a background color): the faces and strips of `make-doc-images.sh` and `make-preview.sh` need no screenshot. |
| `tools/make-doc-images.sh`, `docs/images/` | The pictures of the README and the docs, and the script that makes them: `cards` (two still cards, `shoot-card.sh`), `panels` (the four demo scenes, `shoot-panel.sh`) and `art` (each character's faces, filmstrip and angry animation, rendered from the theme files). `cards` and `panels` need the running shell and the Omarchy theme `ethereal`, are in English whatever Omarchy's language, and hold real alerts; `art` runs anywhere and gives the same bytes on every run. |
| `tools/make-preview.sh`, `preview.png` | The marketplace picture (1600x900) and the script that composes it: the title and tagline, the shiba's and the boss's faces relaxed and angry (`render-frames.py`, the showcase frames), the marine's relaxed card behind its angry card (`shoot-card.sh`), the mode hint, over the background picture. Only under the Omarchy theme `ethereal` (it writes nothing otherwise) and with JetBrains Mono Nerd Font; in English whatever Omarchy's language; holds real alerts. |
| `tools/preview/background.jpg`, `background.md` | The background of `preview.png`, generated by the author, and the note on its origin with the prompts (`tests/packaging.test.mjs` checks both). |
| `.claude/skills/ominous-theme/` | The agent skill for drawing and reviewing characters. |
| `.claude/skills/ominous-release/`, `.claude/skills/ominous-design/`, `.claude/skills/ominous-refactor/`, `.claude/skills/ominous-i18n/` | The agent skills for cutting a release (with its audit), for applying the Design rules (`patterns.md`: how past changes applied them), for a code-quality round that ends in an OpenSpec change, and for writing the texts of a language. |
| `.agents/skills/` | The OpenSpec skills. `openspec update` links them into `.claude/skills/openspec-*`; git ignores the links, because the marketplace refuses a plugin folder that holds a symlink (a unit test checks that git tracks none). |
| `tests/` | Unit tests by concern (`*.test.mjs`) sharing `helpers.mjs` (and, for the languages, `language-checks.mjs`), `i18n-sample/` (a small `i18n/`, which `i18n-folder.test.mjs` copies and breaks on purpose), live checks against the running shell (`live.sh`, `theme-check.sh`), `writes.qml` (the block `writes` of `live.sh`: the real `Service.qml`, offscreen, saving in a made-up home folder), and `run.sh` to run them all. |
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
`themes`, saved in `state.json` and `themes.json` (`PANEL_ROWS`, in `view/panel.mjs`, is the panel's layout, not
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
tests/run.sh --no-writes     # the unit tests that write nothing, then the art check (below)
tools/lint.sh                # lint only: qmllint, shellcheck, tsc, mypy
tools/i18n.mjs status --check   # no text of a released language is open; the maintainer's, and apart from the unit tests
node tools/code-metrics.mjs  # the numbers design.md, "Complexity" grades on; read only, fails nothing
tests/run.sh --live --restart --keys   # live only, after an edit of the code; --keys also types M on the card
tests/run.sh --restart --refresh       # all checks; --refresh also checks that a test card stays open
                                       # across an agenda refresh (about a minute). Run before a release
tests/run.sh --live --only hold,demo   # only these blocks, plus the `afterwards` checks. Blocks: status,
    # language, writes, mode, settings, save, themes, theme-commands, characters, preview, link, closing,
    # refresh, hold, demo, keys (naming refresh or keys turns it on)
tests/live.sh --dry-run --only hold,demo   # print the plan (blocks, refresh/keys/restart, user files
    # backed up) and exit before any IPC call, backup, restart or keystroke
node --input-type=module -e 'import { L, logicAt } from "./tools/logic.mjs"; const old = logicAt("HEAD"); ...'
    # the logic as it was at a git revision, beside the working tree's L
tests/theme-check.sh <dir>   # the card under a light and a dark Omarchy theme, screenshots in <dir>;
                             # puts your Omarchy theme back and proves it
tools/shoot-panel.sh <scene> <out.png>  # the bar panel with made-up data (demo scene), cropped to the panel
omarchy restart shell        # after a change of the code: the shell keeps the old one in memory
omarchy-shell ominous test   # synthetic alert now
omarchy-shell ominous preview "angry playful"   # hold one phase/mode; add a long title to test fit
omarchy-shell shell hide io.github.tuland.ominous   # close it again (the card grabs the keyboard)
omarchy-shell ominous status # config, counts, next start, last error, holdSeconds
omarchy-shell ominous hold 30   # hold real alerts (at most 60 s, ends by itself); hold 0 ends it
```

`tools/lint.sh` runs `qmllint` with the shell's modules on its import path (through a
temporary `qs` link to `/usr/share/omarchy/shell`). Three categories come from how the shell
and Quickshell describe their own types, so they print as info and never fail:
`missing-property`, `signal-handler-parameters`, `uncreatable-type`. Any other finding fails.
Where the shell is not installed, as on GitHub, `qmllint` is skipped with a notice and the rest
still runs. `tsc` (strict) checks the modules of `logic/` and `view/` as they are, following their imports;
`mypy --strict` checks `tools/*.py`. Both come from `mise.toml`, so a
missing one fails with a hint to run `mise install`.

Every `tests/run.sh` but `--no-writes` adds a line to `tests/results.log` (not committed): date, commit, results
and what failed; a run with `--only` writes `(only <list>)` after its live count. A release, and a
task that asks for a whole run, needs a line without `only`. On GitHub, `.github/workflows/tests.yml` runs `tests/run.sh --unit` on every
push and pull request; the live checks need a running shell and stay local.

A second job there, "languages (for the maintainer)", runs `tools/i18n.mjs status --check`: it fails while
a released language has an `open` text, as after any change of the English. It is not one of the unit
tests, or the hook below would stop whoever changed the English, who cannot close it: the maintainer
does ([translations.md](translations.md#for-the-maintainer)), at the latest before a release.

`tests/run.sh --no-writes` is for reviewers who must not change anything. It runs every unit test
file not in `WRITING_TESTS` (a list in `tests/run.sh`) under Node's permission model, which denies
every file write and every child process at run time, then the art check. It skips the files that
write or run a program (it names them), the lint (it writes a temporary link for `qmllint`) and
the live checks, and it writes no temporary file and no `tests/results.log` line. A test file that
starts writing without being listed fails with `ERR_ACCESS_DENIED` and writes nothing;
`tests/tools.test.mjs` keeps the list true. `tests/run.sh --unit` stays the gate for changes and
releases.

Three options in this repository sound alike: `--check` compares generated files with what the
generator would write, writes nothing and exits 1 on a difference (`tools/draw-themes.py`,
`tools/make-config-docs.mjs`, `tools/i18n.mjs`); `--dry-run` prints what a command with effects would do and does
none of it (`tests/live.sh`; `tests/run.sh` refuses it, so `results.log` never records a run that
did not happen); `--no-writes` runs a checker under a guarantee that it writes nothing
(`tests/run.sh`).

A `pre-push` hook runs `tests/run.sh --unit` (through `mise exec` when mise is installed) and
blocks a push that fails it. Git does not enable hooks by itself: run
`git config core.hooksPath .githooks` once in each checkout. `git push --no-verify` skips it on
purpose.

The live checks use your real session: the card shows up and grabs the keyboard several times,
for a few seconds each, and for about a minute in a row with `--refresh` (longer if the agenda
is not read).
They restore the state files and any user theme they touch, and check that `ominous.json` is
unchanged.

With `--restart`, the checks wait by the clock, up to 60 s, until `status` says `ready: true`, and
print one `INFO restart: ready after N s` line, whose ready time `tests/run.sh` keeps in the live
column of `tests/results.log`. A failed restart check prints its diagnostics in
its failure reason, which `tests/results.log` keeps: the seconds the restart took and its exit
status, the seconds until `status` answered and until `ready: true`, whether the status read
failed, and the process ID and start time of the shell before and after. No shell log is copied.

Every `omarchy-shell` call of the live checks waits up to 10 s for its reply, not its default
2 s, through `OMARCHY_SHELL_IPC_TIMEOUT` (a value you export wins): once Ominous says
`ready: true` after a restart, the shell still stalls for about 2 s while it compiles the other
plugins' panels and bar widgets. No call is retried. The cost is a slow failure when the shell
hangs: about 11 s a call, so a wait that asks the shell in a loop (the `--refresh` one) takes far
longer to fail, and the restore at the end waits for its own calls first. When the shell does not
answer at all, the failure reason ends with `ipc:` and `omarchy-shell`'s own one-line message.

## See your language

The plugin in use must be your clone: the link at the top of this page.

Ask for the language, released or not. Omarchy keeps its own, and so do the real cards:

```bash
omarchy-shell ominous preview "angry playful lang=pt-BR"   # the card, in one phase; add a long title to test fit
omarchy-shell ominous demo "more 60 lang=pt-BR"            # the bar panel; stop on each control for its tooltip
OMINOUS_SHOOT_LANG=pt-BR tools/shoot-card.sh marine playful angry /tmp/card.png   # a picture of the card
OMINOUS_SHOOT_LANG=pt-BR tools/shoot-panel.sh more /tmp/panel.png                 # and of the panel
```

A change of a text shows as you save its file; a character's line, at the next `preview`.

This is the whole look: nobody needs to set Omarchy to the language. `tests/live.sh --only language` checks,
in a process of its own, that a language asked for gives the same texts, weekdays, direction, digits and lists
as Omarchy set to it, and that Omarchy still has the words of its own menus ("11 selected") in every language
of Ominous: they come from its files, in the language asked for. It runs before every release; run it after an
update of Omarchy too. What still follows Omarchy's language is not a text of Ominous, or needs no look:

- the side Omarchy's own menus open on;
- which plural form a count takes, in a language with more than two: Omarchy picks it, and you read every form in
  the list of `tools/i18n.mjs texts <code>`;
- the shape of some Chinese and Korean characters, which the font takes from the session.

Ominous picks no font: where Omarchy's own has no letters of a script, the system gives one, as in Omarchy's menus.
Urdu is then in the style of Arabic print, not in the slanted one its readers know from books.

## Code style

Every function, component and script has a doc comment, in the styles of the Google style
guides; `tests/style.test.mjs` checks they are there. Say what it does, what it takes and what
it gives back. A one-line function with a clear name gets one summary line. Comments inside
the code are for a why that the code cannot show.

- **JavaScript** (`logic/`, `view/`): JSDoc with types, one `@param` per parameter and `@returns`.
  Shared shapes are `@typedef`s near the top of the module that owns them (`Config`, `Mode`
  and `Phase` in `config.mjs`, `AgendaEvent` in `agenda.mjs`, `Theme` in `themes.mjs`, `Payload`
  in `payloads.mjs`); another module imports them with `/** @import { Config } from
  "./config.mjs" */`. The types are checked by `tsc`: make them precise instead of silencing it. Untrusted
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

## Design

The rules on where code goes and how it stays easy to change, with their grading, are in
[design.md](design.md).

## Security

The review levels, the map of untrusted data and the APIs not allowed are in
[security.md](security.md).

## Drawing the shipped characters

`marine`, `shiba` and `boss` are drawn in `tools/draw-themes.py`. Change the art there and
rerun it; never edit their JSON by hand, because `tests/run.sh` fails when the two differ.

Every character goes through drafts in `drafts/` (reference images and draft scripts using
codixel, `mise run fetch-dev-extras`), then the chosen frames are exported as text grids to
`tools/art/<theme>/<phase>.txt`, which the script reads. Each character is summed up in `tools/art/<theme>/character.json`
(`tools/art/characters.schema.json`) and its animation in `tools/art/<theme>/storyboard.json`
(`tools/art/storyboard.schema.json`); `tests/themes.test.mjs` checks both against the theme
file. The [ominous-theme skill](../../.claude/skills/ominous-theme/SKILL.md) has the rules, the
standards and the steps.

```bash
tools/draw-themes.py --show  # write the themes and print every frame as text, to review
tools/draw-themes.py --check # exit 1 if a theme file differs from the script
tools/shoot-card.sh shiba playful angry /tmp/shiba.png   # look at one theme in one phase
```

## Releasing

The plugin ID, `io.github.tuland.ominous`, is permanent once listed on the
[Omarchy plugin marketplace](https://plugins.omarchy.org): never change it. The
[`ominous-release` skill](../../.claude/skills/ominous-release/SKILL.md) holds the release: the
changelog, the version, the audit, the gates, the tag and the marketplace.
