# Tasks

Groups 1 to 4 go in order, each finished before the next begins. Group 4 can be left out without
touching the others.

## 1. Texts to `view/`, every string the same

- [x] 1.1 Before moving anything, write the texts of `2fb9d70` down as literals in a new
  `tests/view.test.mjs`: every text of the QML files with its separators (card headline, time and
  place line, Join button, buttons, key hints, "Keyboard free", "Playful", a row's label with its
  value) and every reply built in `Service.qml` (save, reset all, mode, demo, calendars, "ok",
  "failed", unknown command). After telling the user, record the live replies of design, decision 8.
  Verify: the literals equal the lines of `git show 2fb9d70:<file>`; the recorded output is kept for
  1.9.
- [x] 1.2 Create `view/texts.mjs` with `TEXTS` and `text()`, and `view/index.mjs`, which gains a
  line with each module of 1.3 to 1.5; `tools/logic.mjs` and `tests/helpers.mjs` export `V`. Teach
  `view/` to every check that reads `logic/`: `tsc` in `tools/lint.sh`, `tools/code-metrics.mjs`,
  and in `tests/style.test.mjs` the module, JSDoc, API, `Intl` and import tests, with top-level
  names unique across both folders. Verify: a module with an undeclared type, a forbidden API, or a
  name of `logic/` put in `view/` on purpose makes each check fail, then is removed; unit tests on
  `text()` cover arguments, `one`, `other` and an unknown key.
- [x] 1.3 Move the card's texts to `view/card.mjs` (design, decision 1), the QML ones included
  (`formatTime` leaves `Alert.qml`): `Alert.qml` and `Service.qml` import `View`, and
  `ModeSwitch.qml` gets its label from the card; `NOTICE_FIELDS` keeps ids; `testPayload` and
  `previewPayload` take their words as the last argument, which `Service.qml` passes. "Meeting"
  stays in the payload for now. Verify: 1.1's literals pass; `countdownSample`, which moves with
  `countdown`, still gives its letters; the tests of the card, payloads, hosts and tools pass, and
  `tools/still-payload.mjs` prints the same payload.
- [x] 1.4 Move `panelModel` and its texts to `view/panel.mjs`, with keys in `PANEL_ROWS` and the
  buttons; `joinEntries` returns kinds; `SettingsPanel.qml` and `BarWidget.qml` read `View`. "1
  changes" stays for now. Verify: `tests/panel.test.mjs` passes with no expected text changed, and
  `tests/docs.test.mjs` checks the labels and tooltips with their keys resolved: it fails with a
  label changed in `TEXTS` only.
- [x] 1.5 The functions of design, decision 4, and the `cmd*` functions return outcomes, and
  `view/terminal.mjs` words them; each IPC function prints `View.replyText`; `command()` still gives
  the panel the terminal's text in this group. Verify: a test ties the reply table to `COMMANDS`,
  and each verb's kinds to its texts; both fail when an entry is removed; the literals of 1.1 pass.
- [x] 1.6 `themeCatalog` gives `folder`, and `checkConfig` keeps refusals as data for `keysSet`
  (design, decision 3). Verify: unit tests for a user's theme over a shipped one, for a refused
  whole value and for a list with one refused entry; `status` has the same keys and values.
- [x] 1.7 Add the two tests of the rules: no text literal in any QML file, and the one on `logic/`
  of design, decision 2 ("Meeting" is listed until 2.3); every key used exists in `TEXTS`, and every
  key of `TEXTS` is used. Verify: each fails with a text put back by hand, an unknown key and an
  unused key.
- [x] 1.8 Bring the rules and docs in line: `docs/contributing/design.md` ("The rules, reworded"),
  `security.md` (the shipped path `view/`, the functions that changed name, the API list's
  sentence), `development.md`, `CLAUDE.md`, `openspec/config.yaml`, and the `ominous-design`,
  `ominous-refactor` and `ominous-release` skills (shipped files, code files, lookups). Verify: a
  search for each moved name beside its old module, archives excluded, finds nothing; the docs
  tests pass.
- [x] 1.9 Run the comparison of design, decision 8. Verify: no difference, and both deliberate
  breaks reported; after telling the user, `mise exec -- tests/run.sh --live --restart --only
  status,mode,settings,save,themes,theme-commands,characters,preview,link,closing,demo` passes, the
  commands of 1.1 print the same, and the journal has no new QML warning. Write the commands and
  their output here.

  Done 2026-12-29. The comparison runs the unit tests of `2fb9d70` on its own `logic/`, and
  repeats each call on the working tree with the same arguments (a random source given by a test
  gives the same values again), worded or mapped as decision 8 says:

  ```
  moved to view/: 56 names; gone: DEMO_REFUSAL, PANEL_TEXT
  added to logic/: OUTCOMES, COMMAND_REFUSALS, JOIN_NOTES
  old tests: pass 1297 fail 0; 78247 calls of 183 functions run on both
  NO DIFFERENCE
  ```

  The two breaks, each in its own copy: one letter in `ui.panel.value.fileList` gives a different
  `panelModel`; one in the reply `not-set` gives a different `resetCommand`. The QML files of
  `2fb9d70` hold 35 text literals: all are in `tests/view.test.mjs` but `"HH:mm"`, a format that
  `clockTime` replaced. `stillPayload` gives the same 96 payloads. The live run: 68 passed, 0
  failed, ready after 4.2 s. The recorded commands print the same 219 lines. The journal's QML
  warnings (three names used before their declaration, a binding loop on `serviceState`) are the
  ones of the days before; two of the three names now come from `view/panel.mjs`, and were put
  above their first use after the run.

## 2. Kinds in place of texts, on the panel and in the payload

- [x] 2.1 `command()` returns the outcome, and the panel shows the line of design, decision 5, for a
  save and a reset of every setting. Without the service object it shows the printed reply. Verify:
  a test ties the table to the outcome kinds and checks that every line without a value is at most
  55 characters; a refused key with a line break stays one line.
- [x] 2.2 `BarWidget.qml` puts the rows back after a refusal by reading `root.status.demoScene`
  (design, decision 3) in place of the reply. Verify: `tests/style.test.mjs` finds no comparison
  with a text of `view/` in QML; live, with a demo running, a click on a row shows the scene's
  value again, with the service object and with `service` forced to null in a local edit that is
  then undone.

  Done 2026-12-29, with real clicks under `demo basic`: a click on a switch and one on
  "Professional" leave every row as before, with the service object and without it.
- [x] 2.3 An event without a title carries an empty title, and `Alert.qml` shows the title through
  `view/card.mjs`, which writes "Meeting" (design, decision 3). Verify: the payload tests expect "",
  a test of `view/card.mjs` expects "Meeting", and a card shot without a title shows it.
- [x] 2.4 Update `docs/panel.md` where it says what the line shows. Verify: after telling the user,
  the `save` block of the live checks passes, and a save and a refused save from the panel show
  their lines whole.

  Done 2026-12-29: `save` 7 passed. With real clicks: "Not saved: first fix leadSeconds in
  ominous.json" (a refused `leadSeconds` in the file) and "Saved to ominous.json", both whole; a save
  in a demo says "A demo is running: nothing changed", without the service object the command's own
  "demo running: nothing changed". The result closes with its button, by click and with `Tab`, then
  `Enter`; the line about the file stays, and the next `Tab` reaches the first control. The files
  were put back, byte for byte.

## 3. Visible changes

- [x] 3.1 The panel texts of design, decision 6, with the old label under "Retired terms";
  `docs/panel.md`, `docs/configuration.md` and `docs/glossary.md` follow. Verify: the tests'
  expected texts change only for the rows of that table; "1 change" and "2 changes" are tested; the
  docs tests pass.
- [x] 3.2 The five captions in `tools/draw-themes.py`, the theme files written again, and
  `docs/themes.md`. Verify: the diff of the theme files is the five `caption` lines; the art checks
  pass; card shots of the five phases show each caption whole.
- [x] 3.3 Remove every occurrence of the name of the old caption style, the one that cites it as an
  inspiration and the one that quotes the guard included, from `docs/themes.md`,
  `tools/art/characters.schema.json`, `tools/art/shiba/character.json` and the archived changes
  `2026-10-05-add-phased-themes`, `2026-11-26-shiba-storm`, `2026-11-27-boss-pressure` and
  `2026-11-28-marine-rebase`. The main spec follows when this change is archived. Verify: a search
  for the name in the text files finds only the guard in `tests/themes.test.mjs` and the main
  spec; the art checks pass; the diff of the archives touches only those sentences.
- [x] 3.4 The warning about an unrecognized link is a line over the buttons, and the "?", its tooltip
  and `components/LinkNotice.qml` go (design, decision 6, "The warning about a link"), with
  `docs/usage.md` and `docs/configuration.md`. The user chose it over a tooltip that wraps, after the
  shots of the first version. Verify: `tests/hosts.test.mjs` checks both texts, none for a recognized
  link, and that the host is never in them; card shots with an unrecognized host, one of 2000
  characters and one with characters outside ASCII show it whole, with nothing covered; a card with a
  recognized link looks as before.
- [x] 3.5 After telling the user, under the Omarchy theme `ethereal`, run the `cards` and `panels`
  parts of `tools/make-doc-images.sh`, and `tools/make-preview.sh`; keep only the pictures that
  changed. Verify: each kept picture is looked at and shows the new text; `status` shows
  `holdSeconds` 0 and `demoSeconds` 0; the packaging and docs tests pass.
- [x] 3.6 `CHANGELOG.md`, "Unreleased": the new label, the panel's line after a save or a reset, the
  corrected texts, the new captions, the warning about a link. Verify: each line says what the
  user sees.
- [x] 3.7 The card's buttons wrap inside the card, Dismiss and Next monitor together (design, decision
  6). Added on the user's request after the shots of 3.4, which showed "Next monitor" out of the card.
  Verify: the shots of 3.4 show every button inside the card, with two monitors.
- [x] 3.8 The panel says what to do on screen (design, decision 6, "What to do, on screen"), with
  `docs/panel.md`, `docs/glossary.md` and the rule in `docs/contributing/design.md`. Added on the
  user's request. Verify: `tests/panel.test.mjs` checks each text and that those about something
  still to do take two lines at most, `tests/style.test.mjs` that these lines wrap; panel shots show
  them whole. The result of a save or a reset can be closed, on the user's request too: checked with
  the clicks of 2.4.

  Done 2026-12-29. `demo` has no scene for a missing OmaCal, a refused calendar file or a long
  reply, so the shots used a local edit of `demoStatus` and of the panel's reply, undone after (same
  checksums). `panel-basic.png` and `panel-changed.png` of the docs were made again.

- [x] 3.9 `Esc` closes the bar panel (design, decision 6), with its line in `docs/panel.md` and in
  `CHANGELOG.md`, on the user's request. Verify, with real keys in the live panel: it closes just
  opened, from a control reached with `Tab`, after the result of a save is closed and during a demo,
  which ends; with a menu or a confirmation open it closes only that.

  Done 2026-12-29: the seven presses did what the spec says. A press after a row was built again did
  nothing at first (the keyboard was on the window); it closes the panel since `keysLost`.
- [x] 3.10 `Enter` answers the confirmations of the bar panel, on the user's request (design, decision
  6), with its lines in `docs/panel.md` and in `CHANGELOG.md`. Verify, with real keys during a demo,
  which refuses the command: for both confirmations, `Enter` asks; a second one cancels; held for a
  second it runs nothing; the arrow and `Enter` run it once; Space and a digit do nothing; the
  button keeps the keyboard after; the same with the pointer resting on the button that runs.

  Done 2026-12-29: 20 checks of 20. In the same second, a held `Tab` moved over several controls.

## 4. One menu of ticks

- [x] 4.1 Write down what the three menus do today, with real clicks in the live panel: tick and
  close, close without a tick, no calendar ticked, one character left, a host unticked and ticked
  again, the panel opened again with a menu open. The values in use are noted first and put back
  after. Verify: the table is written here.

  Done 2026-12-29, each step read from the live menu and from `overrides.json`:

  | Step | Calendars | Join hosts | Pool |
  |---|---|---|---|
  | opened, closed without a tick | nothing saved | nothing saved | nothing saved |
  | one tick changed, menu still open | not saved yet | not saved yet | not saved yet |
  | then closed | saved | `joinServicesRemove` holds the service | the character is out |
  | changed back, closed | as at the start | no difference saved | none out |
  | none ticked, or one left, closed | nothing saved, the tick comes back | not tried: any number may be unticked | nothing saved, the ticks come back |
  | one changed, the panel closed by its icon | saved | saved | saved |
  | the panel opened again | the new ticks, menu closed | the new ticks, menu closed | the new ticks, menu closed |
- [x] 4.2 Add `components/TickMenu.qml` (design, decision 7) and use it for the three menus; its
  line in the map of `security.md` and in `development.md`. Verify: the table of 4.1 gives the
  same results with the same clicks; lint and unit tests pass.

  Done 2026-12-29: the 31 lines printed by the same clicks are identical before and after.

## 5. Whole-change checks

- [x] 5.1 `mise exec -- tests/run.sh --unit`, the art checks and `mise exec -- tools/lint.sh` pass
  on the finished diff, and `openspec validate texts-out-of-logic --strict` passes.
  Done 2026-12-29: unit 1484 of 1484, art and lint clean, valid; live, `save` 7 and
  `link,demo,settings,closing,preview` 34 passed.
- [x] 5.2 `tools/code-metrics.mjs` lists no function of `view/` that answers more than one question,
  and no function of `logic/` with a higher count than on `2fb9d70`. Verify: both lists compared,
  the differences written here.
  Done 2026-12-29: no function's branches, nesting or returns rise. Two are longer: `themeCatalog`
  26 to 27 lines (the `folder` of decision 3), `joinHostsRow` 20 to 25, now in `view/panel.mjs` (it
  words the kinds of `joinEntries`).
- [x] 5.3 Add the lessons to `patterns.md` of the `ominous-design` skill: outcomes and their words
  in two tables, texts looked up when used. Verify: each pattern names where it is applied and what
  checks it, as the others do.
- [x] 5.4 `screen-checks.md` in the `ominous-design` skill, with its step in `SKILL.md`: the pictures to
  take and the defects found in this change's pictures and words, on the user's request. Verify: each
  entry names what was seen and how to catch it; the docs tests pass.

## 6. Review

- [x] 6.1 Review of the change's own diff, read against its proposal, specs and design, against
  `docs/contributing/security.md`, and against `docs/contributing/design.md`, graded as that page
  says. How it runs:
  - Two reviewers in separate contexts start together, one for code and one for security, with
    their re-check rounds. A blocker, or a fix that rewrites a large part, gets a fresh full
    round. No other code review of the same diff.
  - Fix what holds, and take decisions to the user.
  - Note here the outcome of every Design finding: fixed, closed by an argued exception, or
    decided by the user.

  Verify: neither verdict leaves a should-fix or a blocker; `mise exec -- tests/run.sh --unit`
  passes after the fixes.

  Done 2026-12-29: no blocker; both verdicts end with nothing open. The security reviewer's last
  round came before 3.10, which only the code reviewer read.
  - Fixed: the result of a save was cut at 300 characters with many refused keys (it names five and
    counts the rest); the scenario and two sentences about the 400 characters; seven sentences of the
    docs and the security map.
  - Design finding, fixed: no test tied `CALENDAR_FILE_CAPTIONS` to the errors of the file's read.
  - Closed by a measurement: a host with the Kelvin sign shows no warning about letters, as browsers
    read it as a plain k (a test holds it); the buttons of "More settings" are not built again every
    5 s, as a `Repeater` compares the content of its array.

## Workflow follow-up

- Archive the change after the Review group is ticked, on the user's explicit request.
- After archiving, read "When a release is worth it" in `.claude/skills/ominous-release/SKILL.md`.
