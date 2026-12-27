# Proposal

## Why

The code-quality research of 2026-12-27 (shipped code: `logic/`, the root QML, `components/`)
found closed sets of strings compared as loose literals, rules written in several places, a
163-line `panelModel`, lists with no invariant test, and logs that are both too loud and too
quiet: the agenda error is written on every 60 s poll, refused config values (calendar names
among them) reach the journal, and a card that is forgotten, closed or updated by `follow`
leaves no line. The translations change that follows needs one place per rule and per string,
so the cleanup comes first.

## What Changes

- **Logs follow the shell's own event model** (as Omarchy's `idle` and `lock` plugins do): one
  line per change of state, always on, never the same line twice in a row; failures are
  warnings (`console.warn`), events are plain lines. Every line is built in `logic/` from keys,
  event ids and fixed words only.
- New lines: what `follow` did with the card on screen (forget, close, update, a failed
  update), a state file applied or the service's own write skipped, a hold and a demo started
  and ended, a calendar list that could not be read (with its reason), and input the card
  ignored while its input guard ran (after it opened, moved, or got the keyboard back).
- The agenda read error is logged when it changes, and once more when reads work again, not on
  every poll.
- **Refused values no longer reach the journal**: `ominous.json` and `overrides.json` refusals
  are logged by key name only; the values stay in `status` (`ignoredValues`,
  `ignoredOverrides`).
- `status` gains `lastEvent` and `lastEventAt`: the last line the service logged and when.
- Bug fix: `save` named the wrong key when a refused `themes` key held a `:`.
- Code quality, no behavior change: closed string sets as typed lists; `formatDefaults`,
  `formatNext` and `defaultsCommand` flattened; invariant tests for `STRATEGIES`, the closing
  kinds, the preview phases and the `status` shape; shared bounds and helpers for rules written
  two to five times (`hasOwn`, `sameJson`, `pad2` among them); `panelModel` split into helpers
  (reopening decision 9 of 2026-12-20-service-files-and-commands); small tidyings.
- Structure, no behavior change: functions that do several things become one function per
  responsibility. `formatDefaults` reads its set/show wording from one table instead of
  ternaries; the `status` shape is composed from parts that both `Service.qml` and `demoStatus`
  build; `normalizeSprite` checks the palette and each phase's frames in separate functions,
  with the common size checked over all frames; the panel's rows come from a table of builders by control. Every function the
  new complexity measure flags is fixed or kept with a reason in `design.md`.
- The measure and the rules that let those functions through change: `tools/code-metrics.mjs`
  counts branches, nesting depth and returns against an absolute threshold, not only lines
  against the file's median; the "Design" section counts a function over that threshold that
  answers more than one question as a named reason for new structure, and grades one that a diff adds or makes worse as a
  should-fix; the `ominous-refactor` skill names the smells to look for, judges a split by the
  questions each function answers, and ends with a measure and a separate reading after the
  change is applied.
- The lessons of the change go into the `ominous-design` skill's `patterns.md`, including a
  numeric target met by moving code instead of splitting it.

## Capabilities

### New Capabilities
- `service-log`: what the service writes to the shell's log and reports as its last event in
  `status`: which changes are logged, the levels, no repeated line, and what a line may hold.

### Modified Capabilities
- `configuration`: refused values of `ominous.json` and `overrides.json` are named in the shell
  log by key only; `status` still names key and value.

## Impact

- Code: every module of `logic/` and a new `logic/log.mjs`; `Service.qml`, `Alert.qml`,
  `components/SettingsPanel.qml`, `components/ActionButton.qml`, `components/ThemeFile.qml`.
  `BarWidget.qml` is not changed: it reads `status.demo`, which stays.
- `status` reply: two new keys (additive; the bar panel ignores them).
- Docs: `docs/usage.md` (logs, `status`), the "Layout" of `docs/contributing/development.md`
  (the new module), `docs/contributing/security.md` (the journal row names
  the shell's own log file under `/run/user/<uid>/quickshell/`, and `status` gets `lastEvent`),
  the "Design" section of `docs/contributing/development.md` (the two known log-rule breaks are
  fixed and leave the text; the complexity rule), `.claude/skills/ominous-design/patterns.md`
  and `SKILL.md`, `.claude/skills/ominous-refactor/SKILL.md`, the Review rule of
  `openspec/config.yaml`, `CHANGELOG.md`.
- Tools: `tools/code-metrics.mjs` (branches, nesting, returns) and `tests/code-metrics.test.mjs`.
- Tests: `tests/*.test.mjs` for the new lines, lists and helpers; `tests/style.test.mjs` for the
  log calls and the `status` shape; `tests/live.sh` checks the journal and `lastEvent` after a
  card with a made-up title.
- No new config key, command, dependency or file written.
