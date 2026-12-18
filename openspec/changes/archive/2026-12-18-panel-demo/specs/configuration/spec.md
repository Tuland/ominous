## MODIFIED Requirements

### Requirement: Status reports where each setting comes from
`omarchy-shell ominous status` SHALL report, for every key that `ominous.json` reads, where its
effective value comes from, in `sources`:
- `panel` for a value from `overrides.json`;
- `saved` for the mode or a theme saved by the card, the panel or the `theme` command;
- `ominous.json` for a value from the file;
- `default` for the rest.

`config` in `status` SHALL hold the effective values. During a demo, `sources` and `config` SHALL
be the demo's (`panel-demo`).

#### Scenario: Mixed sources
- **WHEN** `overrides.json` sets `leadSeconds`, `ominous.json` sets `tenseSeconds`, and nothing sets `dim`
- **THEN** `sources` shows `leadSeconds` `panel`, `tenseSeconds` `ominous.json` and `dim` `default`

#### Scenario: During a demo
- **WHEN** `overrides.json` sets `leadSeconds` 30 and a demo of the scene `basic` runs
- **THEN** `status` shows the demo's fixed values (`panel-demo`): `leadSeconds` at its default, with the source `default`
