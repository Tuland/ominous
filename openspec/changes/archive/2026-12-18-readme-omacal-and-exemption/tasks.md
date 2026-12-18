# Tasks

## 1. README: OmaCal is installed apart

- [x] 1.1 In `README.md`, add to the top box, after "no OmaCal, no alerts", "Ominous does not
  install it."; under "Requirements", after the OmaCal item, "Installing Ominous does not install
  OmaCal: install it first, from its own site." No package-manager command anywhere. Verify:
  `git diff README.md` shows only these two sentences.
- [x] 1.2 In `tests/packaging.test.mjs`, beside "states its requirements, OmaCal among them",
  a test with separate asserts: the top box holds "Ominous does not install it."; the OmaCal
  item of "Requirements" holds "Installing Ominous does not install OmaCal: install it first,
  from its own site."; the README has no `pacman`, `yay`, `paru` or `omarchy-pkg-add`. Verify: it passes with
  1.1, and fails when either sentence is removed (try once each, then restore).

## 2. Panel: "OmaCal not found"

- [x] 2.1 In `Logic.js`, add `PANEL_TEXT.omacalMissing` ("OmaCal not found") and
  `PANEL_TEXT.omacalMissingTip` (design.md, "Tooltip"); in `panelModel`, after the not-ready
  return, with no next start and `status.lastError === "omacal exited with 127"`, set the header
  line to the notice and `header.tip` to the tooltip text; `header.tip` is "" in every other
  case, the not-ready header included. Update the JSDoc: the return type, the 127 rule, and the
  sentence that says only `nextStart` is read (now `nextStart` and `lastError`). Verify:
  `mise exec -- tests/run.sh --unit` passes, including `tsc`.
- [x] 2.2 In `tests/panel.test.mjs`, tests with `lastError` from `L.readAgenda([], "", 127).error`:
  no next start gives "OmaCal not found", the tooltip naming omacal.app and the icon tooltip
  ending with the notice; a next start keeps "Next meeting …" and `tip` ""; another error (124,
  137) keeps "No meeting ahead" and `tip` ""; a status with `ready: false` and the 127 `lastError` gives
  "Ominous is starting" and `tip` "". Verify: they pass, and fail when the 127 branch in
  `panelModel` is removed (try once, then restore).
- [x] 2.3 In `components/SettingsPanel.qml`, add `HoverTip { tip: panel.model.header.tip }` to
  the header line, and mention it in the header comment. Verify: `mise exec -- tools/lint.sh`
  clean, `tests/style.test.mjs` passes, and `grep -n "header.tip" components/SettingsPanel.qml`
  finds the binding.
- [x] 2.4 In `docs/panel.md`, after the header sentence, say that without OmaCal the line reads
  "OmaCal not found", with what the tooltip says; in `docs/glossary.md`, add **OmaCal not found**
  to the "Panel" section; in `docs/development.md` ("Security"), the panel row as in design.md
  ("Security map row"), a project-rule file edited inside this change. Verify:
  `tests/docs.test.mjs` passes; `grep -n "OmaCal not found"` finds the term in
  `docs/glossary.md` and the line in `docs/panel.md`, and `grep -n "omacal.app" docs/panel.md`
  finds the tooltip text.
- [x] 2.5 Live: tell the user that `tools/shoot-panel.sh` runs a demo and holds alerts, then
  `omarchy restart shell`, `mise exec -- tests/run.sh --live --restart` and
  `tools/shoot-panel.sh basic <scratchpad>/panel-basic.png`. Verify: live checks pass, the header
  looks as before in the shot, and `omarchy-shell ominous status` shows `holdSeconds` 0 and
  `demoSeconds` 0.

## 3. CLAUDE.md: README text in the exemption

- [x] 3.1 In `CLAUDE.md`, add the README kind to the OpenSpec exemption list, worded as in
  design.md ("Exemption text"), right after the `docs/` kind. This is a project-rule edit (the
  exemption itself), asked for by the user. Verify: `git diff CLAUDE.md` shows only that clause,
  and `tests/packaging.test.mjs` still passes (it reads `CLAUDE.md` for the plugin ID). Then tell
  the user the final wording, as `CLAUDE.md` asks for any edit of a project-rule file.

## 4. Review

- [x] 4.1 Code and security review of this change's diff (`git diff` plus untracked files), read
  against the proposal, the specs, the design and the "Security" section of
  `docs/development.md`. The points to check: the notice shows no meeting data and opens
  nothing (plain text only, no URL handling); the README names no install command; the
  exemption clause keeps out every part a `plugin-packaging` requirement binds; the security
  map row still matches what the header can show.
  - Two Cursor reviewers start together in herdr, `diff-review` and `security-review`, each in
    its own pane, with their re-check rounds. A blocker, or a fix that rewrites a large part,
    gets a fresh full round. No other code review of the same diff.
  - Fix what holds, and take decisions to the user.

  Verify: neither verdict leaves a should-fix or a blocker; `mise exec -- tests/run.sh --unit`
  passes after the fixes.

## Workflow follow-up

- Archive the change, then add under `## [Unreleased]` in `CHANGELOG.md` the README sentence and
  the "OmaCal not found" line (not the exemption).
- Commit when the user asks; then release 0.4.0 (`ominous-release` skill).
