# Tasks

## 1. Removed texts leave the records

- [x] 1.1 In `tools/i18n.mjs`: the function that finds the entries of a language's records the English no
  longer has, its use by `tests/language-checks.mjs` in place of `goneIn`, and the removal in the run without
  arguments (design 4); the header of the script says so. Verify, in `tests/i18n-folder.test.mjs`, on copies
  of the script and of what it reads (`program()` there: it never touches the real `i18n/`), one test for each
  scenario of "Removed texts leave the records", through the command line: a text taken out of the English and
  of both languages leaves both review records, is named once for each with its language and record, every
  other entry is identical to before, and `problems()` finds nothing; the same for a record of the checks, with
  its first count unchanged; with nothing removed no record is written (same bytes) and none is named;
  `--check` changes none. The two tests that name a gone text still pass.
  Done: four tests; `program()` moved to the top of the file, since two groups use it.
- [x] 1.2 `docs/contributing/translations.md`: how to remove a text (its entry out of the reference and of
  every language, then `tools/i18n.mjs`), and that the entry of a renamed text is moved by hand first. Verify:
  followed word by word on a copy of the script and of what it reads, as in 1.1 and never on the real `i18n/`,
  the steps for a removed text leave `problems()` empty, and those for a renamed one keep its mark and date;
  `tests/docs.test.mjs` passes.
  Done: both followed on a copy; the renamed text kept its mark and its date, and `problems()` was empty.

## 2. The two texts

- [x] 2.1 `ui.panel.unsaved` in English, Italian and Brazilian Portuguese (design 1), then `tools/i18n.mjs`;
  `docs/panel.md` and the line already under Unreleased in `CHANGELOG.md` say that it names what to open.
  Verify: the three texts in `git diff` are those of design 1, letter by letter; the test in
  `tests/panel.test.mjs` holds the new English line; `docs/panel.md` and `CHANGELOG.md` both say to open
  **More settings**; `tests/i18n.test.mjs` passes (two lines at most, in every language); `tools/i18n.mjs
  status` prints no change of status for this text.
  Done: both languages stayed `reviewed`, with this text to read.
- [x] 2.2 `ui.card.button.back`: the Italian label, the note in `i18n/card/reference.json`, the rejected words
  (design 2). Verify: the line of buttons passes its test in every language, and a copy with "Riporta qui" put
  back fails with the reason; `i18n/card/en.json` and `i18n/card/pt-BR.json` are unchanged;
  `tools/i18n.mjs status` says that Italian is now `ai`, for this text alone, and the user is told.
  Done: the tool also listed the panel's line to read, of weight 0.5, which lowers no status. The user was told.
- [x] 2.3 Record what the user read on 2026-12-30 (design 3): `tools/i18n.mjs reviewed it` for the two keys, and
  `reviewed pt-BR ui.panel.unsaved`. Verify: `status` says `reviewed` with nothing to read for both languages,
  `i18n/status.json` is unchanged, `i18n/reviews/` changes only in those three entries, and
  `mise exec -- tests/run.sh --unit` passes.
  Done: unit 1643/1643 on 2026-12-30.

## 3. The tasks of mise

- [x] 3.1 `mise.toml`: the six tasks of design 5, and its header comment. `docs/contributing/development.md`:
  one paragraph beside "`mise.toml` pins". Verify: `mise tasks` lists seven with their descriptions;
  `mise run test:unit`, `test:no-writes`, `lint` and `i18n --check` pass; `mise run test:live --bogus` and
  `mise run test --bogus` end with the usage line of `tests/run.sh` and status 2, which shows that the options
  arrive, and touch nothing of the session.
  Done: seven tasks; both refusals gave status 2 before any check.

## 4. What reloadPlugins renews

- [x] 4.1 Tell the user, then measure as design 6 says. Verify: the table (part, numbers in each of the three
  steps) is written here with the Omarchy version, with 1 for every part in the first; the five files are
  identical to their copies; the shell is restarted at the end, `status` answers, `holdSeconds` and
  `demoSeconds` are 0.
  Done, 2026-12-30, Omarchy 4.6.3, Qt 6.12.1. The numbers each part printed:

  | Part | 1. Before the edit | 2. Edited, no reload | 3. After `reloadPlugins` |
  |---|---|---|---|
  | `Service.qml` | 1 | nothing | 1 |
  | `BarWidget.qml` | 1 | nothing | 1 |
  | `components/SettingsPanel.qml` | 1 | nothing | 1 |
  | `Alert.qml` | 1 | 1 | 1 |
  | `view/panel.mjs` | 1 | nothing | nothing |

  Every part was built again from the old code, and the module was not even read again. The cause: the shell
  clears its component cache only `if (typeof Qt.clearComponentCache === "function")`, and in this Qt
  `typeof Qt.clearComponentCache` is `undefined` (asked in a file of one line, outside the shell).
- [x] 4.2 `docs/contributing/development.md`: the opening lines, and the line on `omarchy restart shell` under
  "Checks", say what 4.1 found. Verify: each statement about a reload on the page matches the table;
  `tests/docs.test.mjs` passes. If a part stays old, tell the user what that means after a marketplace
  update, which reloads in the same way, and write here that they were told.
  Done: every part stays old, so the page says to restart. The user was told on 2026-12-30: `omarchy plugin
  update` ends with the same reload, so who updates Ominous goes on with the old version until the shell
  restarts. What to do about it (a line in the README, a report to Omarchy) is for them to decide, apart.

## 5. On screen, and the whole run

- [x] 5.1 The Italian button on a real card, moved to the other monitor with `N`. Verify: a picture of the card
  alone shows the three buttons on one line and "Schermo di prima" whole, with Meet and with RingCentral, the
  longest name of a service.
  Done, 2026-12-30: both as said. A click on the button is not part of it: only its text changed, and no QML
  file nor module of `logic/` or `view/` is in the diff (agreed with the user).
- [x] 5.2 After the user agrees to the change of language (it restarts the shell and holds alerts), in English
  and under `ethereal`: `tools/make-doc-images.sh panels`. Keep only the pictures that show the changed
  line. Verify: `git status` shows `docs/images/panel-changed.png` and no picture without a reason written
  here; the line is whole and reads as in design 1; the language and the theme are the ones found at the
  start; `holdSeconds` and `demoSeconds` are 0.
  Done: `panel-basic.png` shows the line too, so it changed with `panel-changed.png`; the line takes two lines
  in both. `panel-more.png` and `panel-strategy.png` came out the same but for less than three pixels, and
  were put back. Italian and `ethereal` were found and left.
- [x] 5.3 The whole run with the final code: `mise exec -- tests/run.sh --restart`, told to the user first.
  Verify: its line in `tests/results.log` has no failure and no `only`.
  Done, 2026-12-30, in two parts, each with its line and no `only`: `--live --restart` 78/78 (shell ready after
  6 s), then `--unit` 1644/1644 after the fixes of the Review. Between the two only the tools, the tests and
  the docs changed, and one comment of `tests/live.sh`: nothing the shell loads.

## 6. Review

- [x] 6.1 Two reviewers in separate contexts, one for the code and one for security, on the whole diff, as
  `rules.tasks` in `openspec/config.yaml` says. The code review reads it against the proposal, the specs, this
  design and `docs/contributing/design.md` ("Grading a copy", "Complexity"); the security review against
  `docs/contributing/security.md`. Fix what holds, ask the same reviewers to check again, and take decisions
  to the user. Verify: no blocker or should-fix is left; the outcome of every finding, and of every Design
  finding by name, is written here; the unit tests pass after the last fix.
  Done, 2026-12-30: two rounds each, no blocker, no should-fix left; unit 1644/1644 after the last fix.
  Code, 5 should-fix. Fixed: the development page spoke of `logic/`, which was not measured; the guide forgot
  the rejected words of a removed text; the test of `--check` looked at one record of three; 4.2 did not say
  that the user had been told. The fifth named the tasks still open then, 5.1 and 5.3. Four nits, fixed: "after
  a QML edit" in three places, the Layout row of `tools/i18n.mjs`, a comment on a missing first result, and
  where the design said that `goneIn` lived.
  Security, 1 should-fix, fixed: a missing `reference.json` read as an area with no texts, and its records were
  emptied; now the command fails and writes nothing, and the spec has the scenario. Two nits: a broken record
  could stop the run halfway, fixed (all are read before one is written); a file named `it?.json` was answered,
  and the answer held (nothing is found there, so nothing is written, and a test refuses the name).
  The tests of the new code were tried against three breaks of it, and one failed each time.
  Design findings: none.
