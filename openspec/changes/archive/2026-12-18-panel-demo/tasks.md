# Tasks

## 1. The demo's decisions (Logic)

- [x] 1.1 `Logic.demoCommand(spec)` and `DEMO_SCENES` (design decision 1): `0` ends; `"<scene>
  <seconds>"` with a known scene and 1 to 60 whole seconds starts; anything else is a fixed
  error that names the scenes. Listed in the index at the top of `Logic.js`, with typed JSDoc.
  Unit tests: each scene; `0`; the refused arguments of the spec ("Refused arguments");
  surrounding spaces. Verify: `mise exec -- tests/run.sh --unit` is green.
- [x] 1.2 `Logic.demoStatus(scene, run)` (design decisions 2 and 3): a whole status object from
  fixed values and the scene, with `demo: { scene, look }`, `demoScene`, `demoSeconds`,
  `demoPanel`, `ready` and `holdSeconds` from `run`. Unit tests:
  - `Logic.panelModel(demoStatus(...))` for each scene gives what the spec's "Each scene's
    look" names: only the always-visible rows for `basic`; "Picked from" 2 of 3 and the next
    character `shiba` for `strategy`; a Reset on "Card appears" and "Calendars" and the "More
    settings" hint for `changed`;
  - the object holds no value from outside its arguments: two calls with the same arguments
    give equal objects, and its calendars, hosts and character names are only the fixed ones;
  - `nextStart` is `demoStartMs` plus 30 minutes, at most 23:59 that day, and its header label
    has no weekday (a start at 23:45 included);
  - each scene's `look.top` is `""`, `"more"` with "More settings" open, or the key of a row its
    panel shows (behind "More settings" only when it is open).
  Verify: unit run green.
- [x] 1.3 `Logic.demoRefuses(verb)` and `Logic.demoPanelRect(rect, radius, ratio, monitor)`
  (design decisions 5 and 6). Unit tests: each refused verb and each verb that works
  (`status`, `config`, `themes`, `defaults`, `help`, `hold`, `demo`); a rectangle at ratio 1,
  1.25 and 2, rounded outward, with the radius scaled. Verify: unit run green.

## 2. The command in the service

- [x] 2.1 `Service.qml`: `demoScene`, `demoStartMs` and `demoUntilMs` in memory, the `demo` IPC
  function (doc comment, typed), the end at the very top of `tick()` (before the hold's
  return), `statusObject()` returning `Logic.demoStatus` while a demo runs, and `demoScene`
  empty, `demoSeconds` 0 and `demoPanel` null in the normal status. Live checks in
  `tests/live.sh`, each scenario of the spec's "Starting a demo for a bounded time", "A demo
  ends by itself" (with and without a hold; the shell restart in the `--restart` part) and "The
  run's own fields stay real". Verify: `mise exec -- tests/run.sh --live --restart` is green.
- [x] 2.2 The refusal (design decision 6) at the top of each refused `cmd*` function. Live checks:
  during a demo, `set "leadSeconds 120"`, `test` and `adopt` print the refusal and `defaults`
  prints as usual; after `demo 0`,
  `leadSeconds` is what it was and no card opened; during a demo, `status` lists only the fixed
  calendars, the built-in hosts and the shipped characters, even with a calendar and a host of
  the test's own set in `overrides.json` before the demo (then reset). Verify: live run green.
- [x] 2.3 Docs: `demo` in "Commands" of `docs/usage.md`, with its scenes, its 60 s cap, that it
  opens the panel and takes the keyboard while it runs, and that changing commands are refused
  meanwhile; the term in `docs/glossary.md`; one sentence in the "Panel commands" row of the
  security map in `docs/development.md` (refused during a demo, on every path). Verify:
  `tests/docs.test.mjs` green.

## 3. The panel follows the demo

- [x] 3.1 `BarWidget.qml` and `components/SettingsPanel.qml` (design decisions 2 to 4): the
  service looked up when the widget loads; the `status` binding reads `demoScene`; the widget on
  the focused monitor opens or takes over the panel without `togglePanel()`; `forget()` also
  closes every menu and dropdown and clears the host field; the scene's `look` applied, scrolled
  to its `top` (`SettingsPanel.sectionY`); on an empty scene the holder closes the panel; a close while holding the demo
  ends it; the service looked up again every 5 s while not found. No IPC target in the widget. Verify: unit run green; live, after telling the user
  that the panel will open and take the keyboard for a few seconds: `demo "more 5"` opens the
  panel with "More settings" open on the focused monitor and closes it by itself; with the
  Calendars menu open by hand, `demo "strategy 5"` closes the menu and shows "Picked from"; a
  click outside the panel during a demo ends it (`demoSeconds` 0).
- [x] 3.2 The rectangle (design decision 5): the holder calls `service.notePanelRect` once
  `drawnHeight` reached `contentHeight`; the service shows it as `demoPanel` through
  `Logic.demoPanelRect`, and drops it when the demo ends or the panel closes. Verify: live,
  `status` during a demo shows `demoPanel` on the focused monitor, null after `demo 0`.
- [x] 3.3 Check the rectangle against a capture: one `grim -o` of the focused monitor during
  `demo "basic 10"`, taken 1 s after `demoPanel` appeared, cropped to it, shows the whole panel
  card at full opacity and nothing of the bar; only the corner pixels outside `radius` show the
  wallpaper. Record the result under design decision 5. Verify: the crop, viewed, and the note
  in `design.md`.

- [x] 3.4 The line about the config file (added during apply, asked by the user): in
  `Logic.panelModel`, `fileLine` is the short line only while a source is `panel` or `saved`,
  else ""; its tooltip `PANEL_TEXT.fileLineTip`; `SettingsPanel` shows it only when not "". The
  demo's `marine` in `basic`, `more` and `changed` is a saved theme (not the default), so those
  show the line and `strategy` does not. Unit tests in `tests/panel.test.mjs` and `tests/demo.test.mjs`; docs
  (`docs/usage.md`, "Bar panel"). Verify: unit run green; the four shots, viewed: the line whole
  in `basic`, `more` and `changed`, absent in `strategy`.

## 4. The screenshot script

- [x] 4.1 `tools/shoot-panel.sh <scene> <out.png>` (design decision 7), with a doc comment in the
  Google Shell Style; `tools/lint.sh` covers it. Before running it, tell the user that it holds
  real alerts and opens the panel for up to 20 s. Verify: `tools/lint.sh` green; one shot per
  scene into the scratchpad, each viewed: only the panel, transparent corners, no calendar,
  host, character name or time of the user's; afterwards `status` shows `holdSeconds` 0 and
  `demoSeconds` 0.
- [x] 4.2 Refusals of the script: with a test card on screen, and with a scene the service
  refuses, it stops with a message and leaves no hold and no demo. Verify: both runs, then
  `status` shows `holdSeconds` 0 and `demoSeconds` 0.
- [x] 4.3 Docs: the script in `docs/development.md` beside `tools/shoot-card.sh`, and one line in
  the checks of `CLAUDE.md` ("Checking a change"). Verify: `tests/docs.test.mjs` green.

## 5. Review

- [x] 5.1 Run the code review and the security review of the change's diff (`git diff` plus new
  untracked files), read against the proposal, the specs, the design and the "Security" section
  of `docs/development.md`. The input is the `demo` argument (same user); the point to check is
  that no real value reaches the demo status, the panel or the shot, and that no command changes
  anything during a demo, from the panel or a terminal.
  - Two Cursor reviewers start together in herdr, `diff-review` and `security-review`, each in
    its own pane, with their re-check rounds. A blocker, or a fix that rewrites a large part,
    gets a fresh full round.
  - Fix what holds, and take decisions to the user.

  Verify: neither verdict leaves a should-fix or a blocker.
  Result (2026-12-18, grok-4.7-high, read-only, 11 commands in all, none beyond reading): no
  blocker. Fixed: a refused change in the demo panel now rebuilds the rows from the scene
  (`SettingsPanel.snapBack()`, on both paths), and a playful group or Veil "Custom" does not
  switch during a demo; the "Order on screen" scenario takes the line about the file only when
  there is something to save (delta); a second demo of the same scene refreshes the header; a
  panel on another monitor closes when a demo starts; `tools/shoot-panel.sh` drops the colour of
  the pixels its mask makes transparent. Kept, both reviewers agreeing: `next` during a demo (the
  tick runs the same bookkeeping every 5 s), the IPC-only panel (never a demo panel, no shot), the
  card's own mode switch (the user's real card). Final verdicts: no should-fix, no blocker.
  Unit 748/748, lint clean, live 66/66 after `omarchy restart shell`.

## Workflow follow-up

- Archive the change, then add `demo` and `tools/shoot-panel.sh` under `## [Unreleased]` in
  `CHANGELOG.md`; 0.4.0 still waits for the `docs-and-images` change.
