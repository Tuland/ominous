# Tasks

## 1. Versioned defaults (spec configuration: "Versioned defaults", "A new install and an upgrade are told apart", "No card before the epoch is known", "Printing the complete config", "Example config file"; alert-themes: "Broken themes never break the alert", "Professional and playful modes")

- [x] 1.1 In `Logic.js`, set the latest defaults in `CONFIG_FIELDS` (`mode` `playful`, `themes.playful` `shuffle`), add `LATEST_EPOCH`, `EPOCH_DEFAULTS` (epoch 1: `professional`, `marine`), `defaultsFor(epoch)` merging `themes` key by key, and `FALLBACK_THEMES`; make `checkConfig`, `normalizeConfig` and `parseConfig` take the epoch (unknown or newer: the latest known); `parseConfig` also returns `setKeys`. Verify: unit tests per epoch (unset keys, set keys win, epoch 1 has `themes.professional` `classic`, `config` round trip at epoch 1 and 2, `setKeys`); existing tests that assert the old defaults run at epoch 1.
- [x] 1.2 `ThemeSlot.qml` and `formatThemeList` use `FALLBACK_THEMES`, not `DEFAULTS.themes`. Verify: unit test for "Unknown theme name at the latest epoch" (`pickTheme` falls back to `marine`); `mise exec -- tools/lint.sh` clean.
- [x] 1.3 Add `Logic.parseServiceState` (untrusted: epoch a whole number >= 1, newer kept; pinned, exclude, last, `pickers.shuffle.bag`; names through `isThemeName`, never a strategy name, lists capped at 64 and deduplicated) and `Logic.initialEpoch(folderExisted, mkdirOk, savedText)`; `parseThemeOverrides` refuses a strategy name for professional. Verify: unit tests for a new install, an upgrade, a failed `mkdir`, a broken file (epoch 1), a newer epoch (kept, latest applied), `__proto__`, oversized and duplicate values.
- [x] 1.4 In `Service.qml`: `test -d` on the state folder before the `mkdir`; read or create `service.json` (`atomicWrites`, written only by the service); keep `ominous.json`'s text and parse it again when the epoch changes; a `ready` flag (epoch known, config parsed with it, `state.json`, `themes.json`, `service.json` loaded or failed, both theme folder models `Ready`) gates `tick()`, `test`, `preview`, `theme` and the new IPC commands; with an empty name `ThemeSlot.qml` leaves its user and shipped paths empty. Verify: `mise exec -- tools/lint.sh` clean; live and manual checks in tasks 4.2 and 4.3.
- [x] 1.5 Regenerate `docs/ominous.schema.json` and `docs/ominous.example.jsonc` (latest epoch); `docs/configuration.md`: the epochs, the new defaults, `service.json` in the "Choices made while using it" table; `README.md`: the uninstall line for `~/.local/state/ominous` says deleting it starts again with the latest defaults; `docs/development.md` "Security": a row for `service.json` (names after `isThemeName`, never a strategy, paths only `userDir/<name>.json` and `shippedDir/<name>.json`). Verify: `mise exec -- tests/run.sh --unit` green (drift and docs tests).

## 2. Pool and strategies (spec character-rotation: "Strategies", "The pool", "Shuffle", "Daily", "The next character is fixed in advance")

- [x] 2.1 In `Logic.js`, add `STRATEGY_NAMES`, `rotationPool`, the `STRATEGIES` register with `shuffle` (`reconcileBag` dropping duplicates and names out of the pool, Fisher-Yates deal, first != `last`, `consume`) and `daily` (FNV-1a highest random weight on the local `YYYY-MM-DD`, not the character of the last earlier day with a card, recorded by the first card of a day), and `nextCharacter` (pin, strategy, empty pool: `marine` with an error, even if excluded). Randomness passed in. Verify: unit tests with a seeded generator: 1000 rounds with 2, 3 and 30 characters (each once per round, no repeat across rounds), joins and leaves mid-round, one and zero in the pool, daily stable within a day, different from the day before, unchanged when a non-winner is excluded, and under `TZ=Europe/Rome` on 2026-03-29/30 and 2026-10-25/26.
- [x] 2.2 Strategy names reserved: `themeCatalog` marks a user file `shadowed by strategy`, `normalizeConfig` refuses a strategy for `themes.professional` (in `ignoredValues`), `themeCommand` accepts a strategy for playful only and lists strategies when refusing a name. Verify: unit tests for each.
- [x] 2.3 In `Service.qml`, the playful `ThemeSlot`'s name is the next character (empty until `ready`); slot, card and `next` share one pick time (the `nextDue` event's start, else the next alertable start, else now); every peek that changes the strategy state saves it at once, so a `tick()` that returns before `claimDue` while the slot is `pending` finds the same next character 5 s later (unit test: peek twice on the saved state gives the same name); a real alert sends the slot's theme, keeps it as `shownPlayful` for `follow()`, consumes and saves; `test` and `preview` consume nothing; `status` reports `cardCharacter`. Verify: `mise exec -- tools/lint.sh` clean; live check in 4.2, manual check in 4.3.
- [x] 2.4 `docs/themes.md`: strategies, the pool, reserved names, the empty-pool fallback. Verify: `mise exec -- tests/run.sh --unit` green (`tests/docs.test.mjs` included).

## 3. Commands (spec character-rotation: "The next command", "Excluding characters", "Rotation commands return data and text"; configuration: "Moving to newer defaults", "Status reports the defaults epoch"; alert-themes: "Status reports mode and themes", "Theme commands with a strategy")

- [x] 3.1 In `Logic.js`, `nextCommand`, `excludeCommand`, `defaultsCommand` (each with a verb) returning data, and `formatNext`, `formatExclude`, `formatDefaults` returning text; `formatThemeList` names the strategy and marks pool, excluded and next. Verify: unit tests for every scenario in the specs (pin a repeat, refuse the professional theme, refuse a pin with a fixed theme, refuse an exclusion leaving fewer than two or of a name not in the pool, refuse including a name not excluded, drop an excluded pin, kept keys from `ominous.json`, the switch and `theme`, already latest, `adopt "1"`, refuse `adopt` with `0`/`99`/`soon`/empty), each checking the data and the text.
- [x] 3.2 In `Service.qml`, IPC functions `next`, `pin`, `excluded`, `exclude`, `include`, `defaults`, `adopt`, and `status` with the epoch, the latest epoch, the strategy, the next character, the excluded themes and `cardCharacter`, never a title. Verify: `mise exec -- tools/lint.sh` clean; live checks in 4.2.
- [x] 3.3 `docs/usage.md` lists the new commands; `CHANGELOG.md` `[Unreleased]`: random characters by default for new installs, the commands, and how existing users opt in (`defaults`, `adopt "latest"`). Verify: `mise exec -- tests/run.sh --unit` green (`tests/docs.test.mjs` checks the IPC commands).

## 4. Checks

- [x] 4.1 `mise exec -- tests/run.sh --unit` green; record the result line.
  Result (2026-12-08): `unit 582/582 | live - | OK`; qmllint, shellcheck, tsc, mypy clean.
- [x] 4.2 Add live checks to `tests/live.sh`, saving and restoring `service.json` and `themes.json`: first `theme shuffle` (this machine is at epoch 1, playful `marine`, where a pin is refused); then `pin "shiba"`, then `test`: `status` `cardCharacter` is `shiba` and `next` still prints `shiba`; same with `preview`; `exclude`/`include`/`excluded` round trip and a refused exclusion; `defaults` prints and changes nothing; `status` has the new fields and no title. Tell the user first (the shell restarts; a test card grabs the keyboard), then `mise exec -- tests/run.sh --live --restart`; all green, result line recorded, `status` shows `holdSeconds` 0.
  Result (2026-12-08): `unit - | live 41/41 | OK` (first run 41/42: the check split `preview`'s
  argument, fixed in `tests/live.sh`); `holdSeconds` 0.
- [x] 4.3 Manual checks on this machine, telling the user first and restoring the user's own `service.json` afterwards (shown to them): (a) upgrade path: state folder present, `service.json` absent, shell restart: `service.json` has epoch 1 and the card opens as before; `adopt "latest"` moves to epoch 2; (b) a real alert with `shuffle`: `cardCharacter` is the former `next`, `next` moves on, and after an agenda refresh on the open card `cardCharacter` and the card's character are unchanged (watched on the card). Record the results.
  Result (a), 2026-12-08: with the state folder present and no `service.json`, a shell restart
  wrote `{"defaults":1,...}`; `status` showed epoch 1 of 2; a test card carried `boss` (the
  user's `theme` choice) as before; `defaults` listed nothing to change (mode and playful theme
  kept as the user's own choices); `adopt "latest"` wrote epoch 2 and changed nothing else; the
  epoch 1 file restored, shell restarted, `status` epoch 1, `holdSeconds` 0.
  Result (b), 2026-12-08: with `theme shuffle`, `next` printed `shiba`; a local-only test event
  (a row in OmaCal's database, no sync mutation, removed afterwards) raised a real alert:
  `cardCharacter` `shiba`, `next` then `marine`, `service.json` `last` `shiba`; after the next
  agenda refresh with the card still open, `cardCharacter` still `shiba`. The card's look was
  not photographed (no raw screenshots); `follow()` is read in the 5.1 review. Afterwards
  the calendar database and the 2-day agenda matched the backup (only OmaCal's own sync
  timestamps moved), the state files were restored byte for byte, `holdSeconds` 0.

## 5. Review

- [x] 5.1 Code review and security review of the change's diff (`git diff` plus new untracked files), read against proposal, specs and design and the "Security" section of `docs/development.md` (`service.json` is untrusted input; names reach file paths through `ThemeSlot`): two Cursor reviewers started together in herdr, `diff-review` and `security-review`, each in its own pane, with their re-check rounds (a fresh full round after a blocker or a fix that rewrites a large part). The diff review also checks `consume`, `shownPlayful` and `follow()`, which the live checks cannot see on the card. Fix what holds, take decisions to the user; verify no should-fix or blocker is left in either verdict.
  Result (2026-12-08): diff-review, 3 rounds: blocker `reconcileBag` (an empty bag with a short
  round list skipped `dealRound`, so a round could start with the last character) fixed with
  tests; should-fixes fixed: one save per real alert (`pickNextFrom`), stale reads of
  `service.json` skipped (`serviceSaving`, `serviceSeen`), `test`/`preview` wait for the playful
  file (`cardReady`) and `cardCharacter` names the theme actually sent (`shownName`), start-up
  steps go on when a process cannot start, `docs/themes.md` per strategy; nits: `config` gated,
  a newer saved epoch shown and never lowered by `adopt`. `status` and `hold` stay ungated
  (accepted: no concrete failure). Final verdict: nothing blocking.
  security-review, 4 rounds: `__proto__.json` polluting `Object.prototype` in `themeCatalog`
  (prototype-free map, own-key names skipped, `withState` on `Object.keys`), `service.json` over
  64 KiB read as broken, epoch range 1..1000000 documented, refused names `quoted()`, stale
  reads during saves; final verdict: closed, nothing new. Security table rows updated.
  After the fixes: `unit 587/587`, `live 42/42`, state files restored, `holdSeconds` 0.
  Reviewers ran read-only commands only (watcher: none suspicious).

## Workflow follow-up

- Archive the change; add its user-visible items under `[Unreleased]` in `CHANGELOG.md` (task 3.3) and say whether 0.4.0 is due (it waits for the bar widget and the docs and images changes).
