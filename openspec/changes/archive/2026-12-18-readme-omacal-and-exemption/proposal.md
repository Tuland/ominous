# Proposal

## Why

A user who installs Ominous without OmaCal gets no alerts and no explanation: the README says
Ominous needs OmaCal, but not that installing Ominous leaves OmaCal out, and the bar panel then
reads "No meeting ahead", as if the calendar were empty. 0.4.0 is the first release with the
panel, so both should ship in it. While the README is open, the OpenSpec exemption in `CLAUDE.md`
gets a kind for README text that only explains what the code already does, since today even a
reworded sentence there needs a change.

## What Changes

- README: under "Requirements", a sentence that installing Ominous does not install OmaCal and
  that OmaCal is installed first, from its own site; in the box at the top, after "no OmaCal, no
  alerts", "Ominous does not install it." No package-manager command anywhere.
- Bar panel: when the last agenda read failed because the `omacal` command was not found (exit
  code 127), the header line reads "OmaCal not found" instead of "No meeting ahead", with a
  tooltip that says Ominous reads meetings from OmaCal and names omacal.app as plain text. The
  icon's tooltip, built from the same line, follows. The notice lasts while the last agenda read
  ended that way; any later read that ends otherwise takes it away.
- `CLAUDE.md`: the OpenSpec exemption gains README text that explains behavior the code already
  has, except every part of the README a `plugin-packaging` requirement binds, any command the
  README tells the user to run, and what it says Ominous reads, stores or opens, or never shows,
  which always open a change. This edits a project rule (the exemption itself); the user asked
  for it.
- `docs/development.md`, "Security" map: the panel row says the header shows the next start's
  time or a fixed line, its tooltip at most a fixed text, never a title, and names `lastError`
  as an input that is only compared, never shown. A project-rule file (the security map), edited here
  because the change adds such a line.
- Docs: `docs/panel.md` and `docs/glossary.md` name the new line.
- Tests: a README check for the new sentence, and unit tests for the header line.
- `CHANGELOG.md`, under Unreleased: the README sentence and the panel line (not the exemption,
  which users do not see).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `plugin-packaging`: "Declared dependencies" also requires the README to say that installing
  Ominous does not install OmaCal.
- `bar-panel`: "Panel header" gains the "OmaCal not found" line and its tooltip.

## Impact

- `README.md`, `CLAUDE.md`, `CHANGELOG.md`, `docs/panel.md`, `docs/glossary.md`,
  `docs/development.md` ("Security").
- `Logic.js` (`PANEL_TEXT`, `panelModel`), `components/SettingsPanel.qml` (a tooltip on the
  header line).
- `tests/panel.test.mjs`, `tests/packaging.test.mjs`.
- No new config key, IPC command or file. `status` is unchanged: it already reports
  `lastError`.
