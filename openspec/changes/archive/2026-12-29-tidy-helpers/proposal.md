# Proposal

## Why

The next changes of this release move every visible text out of the logic and then translate it.
They touch most of `logic/` and the "Design" rules. Three things would blur their diffs, and are
cheaper to put in order first:
- `logic/values.mjs` holds two subjects: the checks of untrusted values, and the meeting links
  and hosts (14 of its 29 functions). Date helpers sit in three modules.
- Some rules are written several times: a list without duplicates (6 places), a command's
  argument as text (9), the paths of `ominous.json` and of the state folder (2 each).
- `docs/contributing/development.md` holds layout, checks, code style and the "Design" rules
  that every Review grades on, in one page of about 5100 words.

Separately, the manifest's description lost the calendar services it used to name (Google
Calendar, iCloud, CalDAV) when the calendar file was added, and the test that guarded one of them
was relaxed with it. These are words people search for, and they are still true.

## What Changes

- **Helpers by subject.** Links and hosts move from `logic/values.mjs` to `logic/links.mjs`, and
  the date helpers of `values.mjs` and `characters.mjs` to `logic/dates.mjs`. `inlineJson` moves
  from `logic/config.mjs` to `logic/values.mjs`. Every function keeps its name and its result.
- **One place per rule.** The copies above read one helper or one constant, and `parseThemeText`
  uses the capped JSON read that already exists. Two exports with no shipped caller
  (`DEMO_REFUSED`, `demoRefuses`) are removed.
- **The "Design" section gets its own page**, `docs/contributing/design.md`, moved word for word.
  Every pointer to it is updated; the archived changes stay as they are.
- **The manifest names the calendar services again**, in both descriptions: "Meeting alerts from
  OmaCal (Google Calendar, iCloud, CalDAV) or an exported calendar file: a big card in the middle
  of the screen before each meeting, professional or with angry pixel-art faces." The unit test
  asks for each service by name.
- **A code-quality round has one separate reader instead of two** (`ominous-refactor` skill, steps
  2 and 3). Already edited, before this change was opened; recorded here.

Not in this change: the visible texts. Copies inside a text ("nothing saved: ...", "applies from
the next alert"), texts built in QML and decisions that read a text belong to the next change.

Project-rule files this change touches, for the user to know: `CLAUDE.md`,
`openspec/config.yaml`, `docs/contributing/security.md`, and the "Design" section itself. In each
one only a pointer or a function name changes, never a rule.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-packaging`: a new requirement on what the manifest's description names.

## Impact

- Shipped code: `logic/values.mjs`, `logic/config.mjs`, `logic/overrides.mjs`,
  `logic/card.mjs`, `logic/characters.mjs`, `logic/panel.mjs`, `logic/payloads.mjs`,
  `logic/themes.mjs`, `logic/agenda.mjs`, `logic/sources/`, `logic/index.mjs`, the new
  `logic/links.mjs` and `logic/dates.mjs`; one path line each in `Service.qml` (two),
  `Alert.qml` and `BarWidget.qml`. No behavior changes.
- `manifest.json`: the two descriptions.
- Docs and rules: `docs/contributing/design.md` (new), `docs/contributing/development.md`,
  `docs/contributing/security.md`, `README.md` (the index of pages), `CLAUDE.md`,
  `openspec/config.yaml`, the `ominous-design` and `ominous-refactor` skills.
- Tests and tools: `tests/docs.test.mjs`, `tests/panel.test.mjs`, `tests/style.test.mjs`,
  `tests/demo.test.mjs`, `tests/packaging.test.mjs`, unit tests for the two helpers and the
  paths, a comment in `tools/code-metrics.mjs`.
- `CHANGELOG.md`: one line under "Changed" for the description. Nothing else changes for the user.
