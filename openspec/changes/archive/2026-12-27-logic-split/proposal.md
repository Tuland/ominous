# Proposal

## Why

`Logic.js` holds every decision of the plugin in one file of 4249 lines: 16 sections, 175
functions, 66 top-level values. It changes for many unrelated reasons (config, agenda, card
timing, themes, characters, the bar panel), and every change, review and audit opens the whole
file. Two tools exist only because the file is a QML script and not a JavaScript module:
- `tools/logic.mjs` runs it in a `vm` context, which hands the tests objects from another realm;
- `tools/lint.sh` gives `tsc` a temporary copy without the `.pragma library` line.

The i18n change that follows in this release adds strings across many sections. Splitting first
keeps that diff, and its review, to the modules it really touches.

## What Changes

- **`Logic.js` becomes the folder `logic/`, made of ES modules.**
  - Nine modules hold the sections, grouped by what they decide: `values`, `config`, `overrides`,
    `agenda`, `card`, `payloads`, `themes`, `characters` and `panel`.
  - `logic/index.mjs` only re-exports every module.
  - Every function and value keeps its name and its value, so nothing the plugin does changes.
- **Each name lives in the module that owns its concept.**
  - The Constants section and the shared `@typedef`s go to the modules that own them. There is
    no shared constants file.
  - Some names sit today in a section other than the one that uses them, and they move:
    - the Join hosts menu helpers go to `panel`;
    - the calendar key and its cap go to `values`;
    - the OmaCal command and its bounds go to `agenda`;
    - the notice table goes to `card`.
- **The QML keeps calling `Logic.<name>`.** The seven files that import `Logic.js` import
  `logic/index.mjs` under the same `Logic` name, and no call site changes.
- **Node loads the modules natively.**
  - `tools/logic.mjs` imports `logic/index.mjs`, with no `vm` for the working tree.
  - `logicAt(rev)` loads either layout: `Logic.js` at a revision before the split, the modules
    at one after it.
  - `tsc` checks the modules directly, with no temporary copy.
- **The checks follow the code into `logic/`.** Today several checks read only `Logic.js` or
  `*.js`. After the split they would pass while reading nothing:
  - the test of the APIs not allowed;
  - the JSDoc test;
  - the function-index test;
  - the type check;
  - the security map's table of shipped files;
  - the release audit's lists of shipped files and code files.

  Each one is extended in this change.
- **New invariant tests**, each proven by a deliberate break:
  - `index.mjs` re-exports every module;
  - no two modules declare the same top-level name. Measured: when two modules export the same
    name, it silently disappears, and the QML gets `undefined`;
  - no exported value is `undefined` once the modules are loaded;
  - QML imports only `logic/index.mjs`.
- **The function index at the top of `Logic.js` is retired.** A file name and
  `grep '^export function' logic/` find a function now, so a hand-written list of 175 names no
  longer pays for its test. `index.mjs` lists the modules with one line each.
- **Docs and rules follow.**
  - Files without project rules:
    - the layout, the checks and the code style in `docs/contributing/development.md`;
    - the comments in tools and tests that name `Logic.js`;
    - the realm note of the `ominous-design` skill.
  - Project-rule files:
    - the "Design" section of `docs/contributing/development.md`;
    - `docs/contributing/security.md` (the table of shipped files, the APIs not allowed);
    - the `ominous-release` skill (the shipped files, the code files and the audit's search
      paths, the config-key comparison at release);
    - the docs-and-comments exemption in `CLAUDE.md`;
    - the context in `openspec/config.yaml`.
- No user-visible change, so no `CHANGELOG.md` entry.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This is a refactor with no behavior change (`skip_specs: true`). No requirement names
the logic file. The one spec line that cites a function (`Logic.cleanText` in
`untrusted-input`) stays true: the QML still calls it under the same `Logic` name.

## Impact

- Shipped code:
  - `Logic.js` is removed, and `logic/*.mjs` is added;
  - the `Logic` import in `Service.qml`, `Alert.qml`, `BarWidget.qml` and four files of
    `components/` (`PhaseSprite`, `ThemeSlot`, `ThemeFile`, `SettingsPanel`).
- Tools and tests:
  - `tools/logic.mjs`, `tools/lint.sh`, `tests/helpers.mjs`;
  - `tests/style.test.mjs`, `tests/scripts.test.mjs`, `tests/grid-inspect.test.mjs`,
    `tests/docs.test.mjs` (the skill paths under `logic/`);
  - comments in `tools/` and `tests/`, the doc comment of `Alert.qml`, and one description in
    `tools/art/storyboard.schema.json`.
- Docs and rules: `docs/contributing/development.md`, `docs/contributing/security.md`,
  `.claude/skills/ominous-release/SKILL.md`, `.claude/skills/ominous-design/SKILL.md`,
  `CLAUDE.md`, `openspec/config.yaml`.
- Marketplace: its security baseline scans `.mjs` files with the same rules as `.js` files
  (`literalLauncherFiles`, scripts/security-baseline-analysis.mjs:704, marketplace f4778bf).
  The release's marketplace preview shows whether the evidence changes with the new paths.
- History: `git log --follow` does not follow one file into nine. `git log -- Logic.js` gives
  the history before the split, and `git blame -C -C` follows the moved lines.
