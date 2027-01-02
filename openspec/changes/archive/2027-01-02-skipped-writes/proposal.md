# Proposal

## Why

`save` says that the old `ominous.json` is in `ominous.json.bak`, and never writes that file: in
0.4.0, in 0.5.0 and today. The comments a user wrote in `ominous.json` are lost. The same fault
skips other saves without a word: after professional in the panel, `M` on the card and professional
again, `state.json` keeps playful, and the mode is lost at the next restart. Every writer of Ominous
has it, because Quickshell's `FileView.setText` compares the new text with what that view last read or
wrote, not with the file, and returns without writing and without a signal when they are equal.

## What Changes

- **Fix:** every save of the service and of the card reaches its file, whatever Ominous last wrote or
  read there and whatever changed the file meanwhile: a hand edit, a deletion (which
  `docs/configuration.md` tells users to do), the card's `M`, or three quick changes of which the last
  equals the first.
- **Fix:** after such a save the file is followed again. Today the skipped save stays "on its way" for
  ever, so a later deletion of the file, and some hand edits, are ignored until the shell restarts.
- **Fix:** `save` writes `ominous.json.bak`, reads it back, and touches `ominous.json` only when the
  backup holds the old text. When it does not, nothing is saved or cleared, with the reply that exists
  today: "nothing saved: could not write ominous.json.bak".
- An empty `ominous.json` has nothing to keep: `save` writes no backup and names none in its reply.
- **Fix:** `reset "all"` and `save` clear a mode saved with `M` after an earlier clear; today they say
  they did, and the mode is back at the next restart.
- **Fix:** on the first start of a new install, the second save of `service.json` no longer starts
  inside the callback of the first, where its own signal is lost.
- **Fix:** a file that changes while the service reads it is followed afterwards. Today the service can stop
  following it until the shell restarts (since 0.4.0): hand edits and the card's `M` are ignored, and the
  next save writes over them. Found by the tests of this change, and the same trap of `FileView`: an
  operation started inside its own callback is lost. Added to the change with the user's yes.
- **Fix:** a theme file saved by an editor is read once it is whole. Today a save that empties the file and
  then writes it can leave the theme broken, with the default one in its place, until the next save: about
  one save in twenty with Neovim. It was first left out as rare; measured on single saves, it is not. Added
  to the change with the user's yes.
- **Tests:** the real service runs offscreen, with a made-up home folder, as a block of the live checks;
  a unit test keeps every write in one component.
- No new key, command, file of the user or panel text.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `configuration`: a new requirement, "Every save reaches its file"; "The save keeps a backup" now asks
  to read the backup back before `ominous.json` is touched, and says what happens when it cannot be
  written and when the old file is empty. "Saved files followed after every change", which already asks
  for the second fault's fix, gets the scenario that was missing.
- `alert-themes`: a new requirement, "A saved theme is in use".

## Impact

- `components/FileWriter.qml`: new, the only place that writes a file.
- `Service.qml`: the writers of `state.json`, `themes.json`, `overrides.json` and `service.json`,
  `writeNow`, `saveFile`, `saveWrite`, `saveReadBack`, `cmdSave`, when the epoch becomes known, and how
  `ReadGate` reads again after a stale read.
- `Alert.qml`: the writer of `state.json`.
- `components/ThemeFile.qml`: when a changed theme file is read.
- Tests: `tests/live.sh` (a new block, `writes`, and checks in `save` and `keys`), `tests/writes.qml`,
  `tests/style.test.mjs`.
- Docs: `docs/configuration.md`, `docs/custom-themes.md`, `docs/contributing/development.md`, `docs/contributing/security.md`,
  `CHANGELOG.md` (Fixed), which tells who ran `save` with 0.4.0 or 0.5.0 that there is no backup.
