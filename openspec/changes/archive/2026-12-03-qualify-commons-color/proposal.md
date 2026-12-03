# Proposal

## Why

The marketplace's Omarchy compatibility check flags Ominous with `qt612-unqualified-color`
("needs-fixes" on the public listing, and a warning on every verification request): Qt 6.12,
shipped with Omarchy 4.5 and 4.6+, adds its own `QtQuick` `Color` type, which can shadow the
shell theme's `Color` singleton when it is used unqualified. Ominous uses `Color.*` bare in
`Alert.qml` and five components (19 references). It renders correctly today on Qt 6.12.0
(live checks pass), but Omarchy's own plugins already use `Commons.Color` (209 references against
3 bare ones), and the next verification request should carry no warning.

## What Changes

- Every QML file that uses the theme's colors writes `Commons.Color.*`, through `import qs.Commons
  as Commons`; files that also use `Style`, `Util` or `Border` keep `import qs.Commons` beside it
  (the shell's own plugins do the same; only `Color` collides with a Qt type), and
  `PixelSprite.qml`, which uses only `Color`, keeps the qualified import alone (qmllint fails on
  an unused import).
- `tests/style.test.mjs` fails on a bare `Color.<anything>` in any QML file (stricter than the
  marketplace's check, whose member list misses `Color.notifications` and `Color.flatColor`), so
  the warning cannot come back.
- No change to what the card looks like or does. Released as 0.3.5; its commit is the one
  submitted in a fresh marketplace verification request (the previous one, #14910, was closed).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None: a compatibility refactor with no behavior change (`skip_specs: true`).

## Impact

- `Alert.qml`, `components/ActionButton.qml`, `components/LinkNotice.qml`,
  `components/ModeSwitch.qml`, `components/PixelSprite.qml`, `components/ProgressLine.qml`,
  `tests/style.test.mjs`, the agent notes in `CLAUDE.md`.
