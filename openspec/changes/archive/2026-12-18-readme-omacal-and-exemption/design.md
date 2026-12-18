# Design

## Context

The agenda read is `timeout … bash -c "set -e -o pipefail; …; omacal agenda … | head -c …"`
(`Logic.AGENDA_COMMAND`). With no `omacal` on the PATH, bash reports 127 for the pipeline and
`timeout` passes it on; measured on 2026-12-18 with
`env PATH=/usr/bin timeout -k 5 10 bash -c "set -e -o pipefail; …; omacal agenda --days 2 --json | head -c 1048577"`,
which printed `exit 127`. `Logic.readAgenda` turns any non-zero exit but 124 into
`"omacal exited with <code>"`, the Service replaces `lastError` with each read's result, failed
or not, and `statusObject()` (also the `status` reply the IPC path parses) already carries it.
`Logic.panelModel` builds the header line from `nextStart` only; the same line is the icon's
tooltip (`tooltip: title + separator + line`). `components/SettingsPanel.qml` already has
`HoverTip`, hidden when its text is "".

## Goals / Non-Goals

**Goals:**
- Tell a user with no OmaCal why the panel shows nothing, from data the status already has.
- Keep the change in `Logic.js` (decision, unit tested) with one line of QML glue.

**Non-Goals:**
- No check of OmaCal at install time, no install command, no link that opens a browser.
- No new `status` field, no change to the `lastError` text, no new demo scene.
- No notice on the card: the card only opens for a meeting, so without OmaCal it never opens.

## Decisions

- **Signal: `lastError === "omacal exited with 127"`, compared in `panelModel`.** The text comes
  from `readAgenda`, and the panel test builds its status from `L.readAgenda([], "", 127).error`,
  so the two cannot drift apart silently. Mapping 127 to a new message such as "omacal not
  found" in `readAgenda` would read better in the log, but it changes the `status` text that
  `tests/agenda.test.mjs` and the untrusted-input docs describe, for no gain in the panel.
- **The notice lasts while `lastError` is that text.** The Service replaces `lastError` at every
  read, failed or not, so a later 124 or 137 also takes the notice away; the line then says "No
  meeting ahead", which is what the panel says for any other error today.
- **Not before ready.** The 127 branch comes after the not-ready return in `panelModel`, so a
  panel opened during start still says "Ominous is starting" with no tip.
- **Only instead of "No meeting ahead".** With events read before OmaCal went missing, a next
  start still exists and its card still opens, so the header keeps the time. Alternative: the
  notice always wins on 127; rejected because it hides a time that is still true.
- **Tooltip as a field of the header (`header.tip`), "" otherwise.** `SettingsPanel.qml` adds
  `HoverTip { tip: panel.model.header.tip }` on the header line; nothing shows when it is "".
  Text: "Ominous reads your meetings from OmaCal, and the omacal command was not found. Install
  OmaCal from omacal.app; Ominous does not install it." Plain text: the panel opens no URL.
  The icon's tooltip needs no change: it already follows the line.
- **Two new `PANEL_TEXT` strings** (`omacalMissing`, `omacalMissingTip`), beside the panel's
  other fixed strings. `tests/docs.test.mjs` checks that the glossary names "OmaCal not found"
  (`PANEL_TEXT.omacalMissing`), as it does the panel's buttons; `docs/panel.md` is checked by
  the task's grep.
- **README check in `tests/packaging.test.mjs`**, beside "states its requirements, OmaCal among
  them": the top box holds "Ominous does not install it.", the OmaCal item of "Requirements"
  holds the whole sentence "Installing Ominous does not install OmaCal: install it first, from
  its own site.", and the README holds no `pacman`, `yay`, `paru` or `omarchy-pkg-add`. A
  source check in `tests/style.test.mjs` keeps the header line's `HoverTip` bound to
  `header.tip`.
- **Exemption text in `CLAUDE.md`**, one more kind in the list after "docs (`docs/`) or comments
  in shipped sources …", closed by the `plugin-packaging` requirements rather than by README
  sections: "README text (`README.md`) explaining behavior the code already has, unless it
  touches what a `plugin-packaging` requirement binds (the plugin ID, the install and removal
  commands and the files left behind, the box at the top, the Requirements list, any
  package-manager command, the bar icon command and what removing the icon does, the
  Characters section, the pictures, and anything a later `plugin-packaging` requirement binds),
  any command the README tells the user to run, or what it says Ominous reads, stores or opens,
  or never shows, which always open a change;". The carve-out sits in parentheses, not
  semicolons, so it does not read as more kinds of the list (diff review). The commands and the
  security claims (what Join opens, no token of its own, never a title) were added after the
  security review, by the user's choice: a README-only edit must not change them unreviewed. The rest of the rule (the agent tells the user and the user decides)
  applies as is. Alternative: a list of README sections only; rejected in plan review because
  it missed the top box, the plugin ID, the bar icon and the leftover files.
- **Security map row.** The panel row of `docs/development.md` ("Security") says the header
  shows only the next start's time; it becomes "the next start's time (`Logic.clockLabel`) or a
  fixed `PANEL_TEXT` line, its tooltip at most a fixed `PANEL_TEXT` text, never a title", which
  "No meeting ahead" already was, and its source column names the status's `lastError`, "only
  compared with "omacal exited with 127" (`Logic.panelModel`), never shown".
- **Verification without touching OmaCal.** The notice is checked by unit tests; the QML by
  `tools/lint.sh` and `tests/run.sh --live --restart`; the header's look by
  `tools/shoot-panel.sh basic` (same Text element, unchanged layout). Removing OmaCal from the
  user's session to see the notice live is not done.

## Risks / Trade-offs

- [127 also means an interpreter missing inside the `omacal` script, or `head` missing from the
  PATH while `omacal` ran] → The exit code cannot tell them apart; the notice stays. `head`
  comes with coreutils, which Omarchy always has; a broken OmaCal script is fixed by
  reinstalling OmaCal, where the notice points.
- [`readAgenda`'s text changes one day] → The panel test derives its status from `readAgenda`,
  so a changed text fails it.
- [The notice is never seen live before release] → Unit tests cover the decision; the QML line
  reuses `HoverTip`, already live elsewhere in the panel.
