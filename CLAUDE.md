# Ominous — agent notes

An Omarchy shell plugin (`io.github.tuland.ominous`, kinds `service` + `overlay` + `bar-widget`). See `README.md` and
`docs/` for what it does, `docs/development.md` for the layout and checks, `openspec/` for specs
and changes. User-facing changes update the matching page in `docs/` (`tests/docs.test.mjs`
checks config keys, IPC commands, themes and links).

## Layout

The structure follows the shell's own plugins (`/usr/share/omarchy/shell/plugins/`, read only —
never edit it): entry QML files at the top, one pure logic file, reusable pieces in `components/`.

- `Service.qml` — polls `omacal agenda --json` every 60 s, checks the alert window every 5 s,
  summons the overlay through the injected `shell.summon(id, payloadJson)`; IPC target
  `ominous` (`test`, `preview`, `status`, `config`, `themes`, `theme`, `set`, `reset`, `mode`...),
  and `command()` / `statusObject()` for the bar panel, sharing the IPC handlers' functions. The
  mode lives in `~/.local/state/ominous/state.json` (written by the overlay and the service, each
  replacing it whole), the `theme` choice in `themes.json` and the panel's settings in
  `overrides.json` beside it (both written only by the service); `ominous.json` is written
  only by `save` (the panel's "Save to config file"), with a backup beside it (`config` only
  prints it).
- `BarWidget.qml` — the bar icon (`md-bomb`) and its settings panel (`components/SettingsPanel.qml`):
  reaches the service through `shell.serviceFor`, else through the same IPC commands.
- `Alert.qml` — the overlay: `open(payloadJson)` / `close()`, a `PanelWindow` on
  `WlrLayer.Overlay`, theme tokens from `qs.Commons` (`Style`, `Util`, `Border`; colors always as
  `Commons.Color`, through `import qs.Commons as Commons`: Qt 6.12 shadows a bare `Color`).
- `Logic.js` — every decision, as pure functions with no QML types, so node can run them; an
  index at its top lists them by section. Anything with a decision in it goes here, with a unit
  test; the QML files stay glue.
- `components/` — QML pieces with explicit properties in and signals out, never reaching into the
  file that uses them: `ActionButton`, `ModeSwitch`, `LinkNotice` (the "?" and its tooltip), `ProgressLine`, `PixelSprite`,
  `PhaseSprite` (frames and the angry jolt) for the card; `ThemeSlot` / `ThemeFile` (one mode's theme, watched)
  for the service; `SettingsPanel` (the bar panel's content) for `BarWidget.qml`.
- `themes/` — the shipped themes. `marine`, `shiba` and `boss` are drawn by
  `tools/draw-themes.py`: change the art there and rerun it, never the JSON by hand
  (`tests/run.sh` fails if they differ). All three come from text grids in
  `tools/art/<theme>/`, exported from drafts and read by the script.
- `drafts/` and `.claude/skills/codixel/` — ignored by git: art drafts, and the pixel-art skill
  that `mise run setup` (`tools/setup-dev.sh`) fetches at a pinned commit. Never shipped.
- `tests/` — `*.test.mjs` unit tests by concern sharing `helpers.mjs`, plus `live.sh` and
  `theme-check.sh` against the running shell, and `run.sh` to run them all.

## Rules

- Everything in English: code, comments, UI strings, docs, commit messages.
- UI strings and docs use the terms of `docs/glossary.md`; a change that adds or renames a
  user-facing term updates it (`tests/docs.test.mjs` checks the panel labels and retired terms).
- No personal or employer data anywhere: no real emails, calendar names, meeting links, home
  paths. Use placeholders such as `work@example.com`.
- Calendar data is untrusted input: only `https://` URLs are ever opened (`Logic.safeUrl`), and Join is the default only for a host in `joinHosts` (`Logic.joinTarget`).
- Settings (`docs/development.md`, "Settings"): a fact OmaCal's agenda gives about an event is
  followed with no key; keys are for the card, in two lists (panel keys, file-only keys); the
  cases listed there go to the user before a change is written.
- The status IPC never prints meeting titles.
- Theme art is original: no traced or copied third-party art, no third-party names or trademarks in theme names; references only CC0, public domain or own (a photo or an image the author generated); only an own reference may be pixelated into shipped frames, and shipped art never resembles a recognizable person, character or mascot (`ominous-theme` skill).
- The plugin ID `io.github.tuland.ominous` is permanent (marketplace rule): never change it.
  `tests/packaging.test.mjs` checks every place it is written.
- `preview.png` comes only from `tools/make-preview.sh`: still cards from `tools/shoot-card.sh`
  and faces rendered from the theme files, over `tools/preview/background.jpg` (its origin in
  `background.md`), under the Omarchy theme `ethereal`; no desktop, no real data.
- Every change goes through OpenSpec (`openspec new change`, then the artifacts the schema asks
  for, checked with `openspec instructions`). Behavior, config, commands and packaging get spec
  deltas; tooling, tests, CI and agent skills set `skip_specs: true` in `.openspec.yaml`.
- OpenSpec is not needed only when the whole diff is one of these kinds, each fixed by paths:
  a release commit (only `CHANGELOG.md`, the `version` line of `manifest.json`, and
  `preview.png` from `tools/make-preview.sh`; e.g. `Release 0.3.5`); files regenerated by
  `openspec update` (the OpenSpec skills and commands; e.g. 6b08047, 632a9db); an edit in
  `.claude/skills/<name>/`, other than the OpenSpec skills, that changes no project rule;
  docs (`docs/`) or comments in shipped sources (`Logic.js`, QML, `components/`) explaining a
  rule the code already enforces (e.g. df948a6); README text (`README.md`) explaining behavior
  the code already has, unless it touches what a `plugin-packaging` requirement binds (the
  plugin ID, the install and removal commands and the files left behind, the box at the top,
  the Requirements list, any package-manager command, the bar icon command and what removing
  the icon does, the Characters section, the pictures, and anything a later `plugin-packaging`
  requirement binds), any command the README tells the user to run, or what it says Ominous
  reads, stores or opens, or never shows, which always open a change; `.gitignore`. A **project
  rule** is when a review or an audit runs and what it reads, what stops a release, the security
  map, the APIs not allowed, and this exemption itself.
  Counter-examples that needed a change: 9518b02 (a
  skill edit letting the release code review be skipped), a496e23 (a new rule in the map),
  5572a03 and abce744 (code and tests). `mise.toml`, `tools/`, `.github/` and test files are
  checks: they always open a change. A mixed diff opens a change. The agent never applies
  this exemption on its own judgment: before skipping OpenSpec it tells the user the kind, the
  files and why the diff changes no project rule, and the user decides. It says so explicitly
  when a file holds project rules (`.claude/skills/ominous-release/`, `CLAUDE.md`,
  `openspec/config.yaml`, the "Security" section of `docs/development.md`).
- After archiving a change, add its user-visible items under `## [Unreleased]` in
  `CHANGELOG.md`, and say whether a release is worth it now and which version. Releases follow
  the `ominous-release` skill (`.claude/skills/ominous-release/`); the version lives only in
  `manifest.json`.
- Every function, component and script has a doc comment (JSDoc in `Logic.js` and QML, the
  Google Shell Style Guide in scripts, Google docstrings in Python; see "Code style" in
  `docs/development.md`). QML functions are typed, and so are the JSDoc in `Logic.js` and the
  Python hints. `tests/style.test.mjs` checks the comments, `tools/lint.sh` (`qmllint`,
  `shellcheck`, `tsc`, `mypy`) the rest.
- Commits and pushes wait for the user to ask.
- Reviews at three levels (`docs/development.md`, "Security"): the `pre-push` hook runs the unit
  checks (enable with `git config core.hooksPath .githooks`); the last task group of every change
  is "Review" (code and security review of its diff, required by `openspec/config.yaml`); the
  `ominous-release` skill audits before a release, at the level its decision gives (full,
  narrowed or skipped by the record, the environment and new names, never on elapsed time or
  the version class). Only a blocker or a should-fix stops a release; its fixes take the
  skill's audit-fix path (no plan review without a design choice; the auditor's re-check, plus
  a code review when a fix changes logic). A doubt on a mechanical check takes the heavier
  path; a judgment that picks a lighter one comes with a confidence from 0 to 1 and a cited
  reason, and goes to the user below 0.80 or with no citation. The skill has the details and
  the cases that always go to the user. APIs that run or load from a
  string (`eval`, `Loader`, `Image`...) are not allowed; `tests/style.test.mjs` enforces it.

## Checking a change

`mise.toml` pins the development tools (`node`, `shellcheck`, `typescript`, `mypy`, `uv`) to the
CI's versions. A non-interactive shell does not
run mise's hook, so prefix the checks with `mise exec --` (e.g. `mise exec -- tests/run.sh --unit`).

```bash
tests/run.sh                     # everything: unit + art check + lint + live, one history line in tests/results.log
tests/run.sh --unit              # unit + art check + lint, no shell needed
tools/lint.sh                    # qmllint (QML), shellcheck (scripts), tsc (Logic.js types), mypy (Python)
tests/run.sh --live --restart    # live only, after a QML edit (add --keys to inject M keystrokes)
tests/run.sh --restart --refresh # all checks plus a test card across an agenda refresh (about a minute); the release steps run this
tests/theme-check.sh <dir>       # card under a light and a dark Omarchy theme, screenshots in <dir>; restores the theme and proves it
tools/shoot-panel.sh <scene> <out.png>  # the bar panel with made-up data (demo scene), cropped to the panel
omarchy restart shell            # QML changes: an already-summoned overlay keeps old code
omarchy-shell ominous test       # synthetic alert now
omarchy-shell ominous preview "angry playful"   # hold one phase/mode; add a long title to test fit
omarchy-shell shell hide io.github.tuland.ominous         # close it again (the card grabs the keyboard)
omarchy-shell ominous status     # config, counts, next start, last error, holdSeconds
omarchy-shell ominous hold 30    # hold real alerts (at most 60 s, ends by itself); hold 0 ends it
```

Live checks and screenshots touch the user's real session: the card grabs the keyboard (for
about a minute in a row with `--refresh`: say so first), so never inject keys unless the overlay
is open; restore any state file or theme you change.
Before holding real alerts, with `hold` or through `tools/shoot-card.sh`, `tools/shoot-panel.sh`,
`tools/make-preview.sh`, `tools/make-doc-images.sh` (its `cards` and `panels` parts) or
`tests/theme-check.sh`, say so to the user; afterwards check that
`status` shows `holdSeconds` 0 (and `demoSeconds` 0 after a `demo`). To
look at the card, use `tools/shoot-card.sh` (a synthetic card on an opaque veil), and at the
bar panel `tools/shoot-panel.sh` (made-up data), never a raw screenshot of the screen. For theme and character work, follow the `ominous-theme` skill
(`.claude/skills/ominous-theme/`).
