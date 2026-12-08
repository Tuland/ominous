# Proposal

## Why

Ominous ships three playful characters, and more will follow, but a card shows only the one
`themes.playful` names, and new users start in the professional mode, so most never meet them.
Changing that default must not change the card for anyone already using Ominous, and the next
default change will face the same problem: today there is no way to tell an upgrade from a new
install, nor to move to the new defaults on purpose.

## What Changes

- **Strategies for the playful character.** `themes.playful` may name a strategy instead of a
  theme. The strategies are a fixed register in `Logic.js`, each a pure function:
  - `shuffle`: a shuffle bag. Every character shows once per round, in random order; a new round
    never starts with the character the last card showed.
  - `daily`: one character per local day, the same all day, never the same as the last earlier
    day with a card.
  Strategy names are reserved: a user theme file with that name is shown as shadowed.
- **The pool.** A strategy draws from every theme on disk (shipped and user) except the
  professional mode's theme and the excluded ones. With one character left it always shows
  that one; with none it falls back to `marine`, and `status` says why.
- **The next character is known in advance.** It is fixed before the card opens, saved, and
  survives shell restarts. With `shuffle` only a real alert moves it on, with `daily` only the
  date: `test` and `preview` show it without consuming it. Further summons of the same card (an agenda refresh) keep its character.
- **New IPC commands** (each backed by a `Logic.js` function that returns data, and a separate
  one that turns the data into text, so a future settings UI can use the data):
  - `next` prints the next character (for the time of the next meeting); `pin "<theme>"` pins
    it for the next real card, repeats allowed.
  - `exclude "<theme>"` / `include "<theme>"` take a character out of the pool or back in;
    `excluded` lists them. An exclusion that would leave fewer than two characters is
    refused.
  - `defaults` shows what moving to the latest defaults would change, key by key, and which keys
    stay as they are because the user chose them; `adopt "latest"` (or `adopt "<n>"`) applies
    it.
- **Versioned defaults ("epochs").** The defaults a user gets depend on the epoch saved in
  `~/.local/state/ominous/service.json`, a new state file only the service writes (with the
  strategy state, the pinned next and the exclusions). A new install starts at the latest epoch;
  an install that ran 0.2.0 or later (its state folder exists) starts at epoch 1, the defaults
  up to 0.3.5. Only keys left at their default follow the epoch; values set in `ominous.json`,
  the mode saved by the switch and the `theme` command's choice always win. Future default
  changes and new keys add an epoch instead of changing existing users' cards.
- **New defaults (epoch 2):** `mode` `playful` and `themes.playful` `shuffle`. **BREAKING** only
  for new installs' first card, by design; existing users keep professional and `marine` until
  they run `adopt "latest"`.
- `theme "shuffle"` / `theme "daily"` choose a strategy for playful; a strategy for professional
  is refused.
- `status` adds the defaults epoch (and whether a newer one exists), the strategy, the next
  character and the excluded ones; `themes` marks the pool, the excluded and the next.

## Capabilities

### New Capabilities

- `character-rotation`: strategies for the playful character, the pool and its exclusions, the
  next character (shown, pinned, consumed), and the `next`, `pin`, `excluded`, `exclude`, `include` commands.

### Modified Capabilities

- `configuration`: versioned defaults (epochs), how a new install and an upgrade are told apart,
  the `defaults` and `adopt` commands, and `config` printing the defaults of the user's epoch.
- `alert-themes`: the mode and playful defaults depend on the epoch; `themes.playful` and
  `theme` accept a strategy name; `status` and `themes` report the rotation.

## Impact

- `Logic.js`: epoch defaults table, the strategy register (`shuffle`, `daily`), pool,
  reconcile, next, exclude/include and defaults command functions, `service.json` parsing; the
  config declaration's `mode` and `themes` defaults (so the schema and the example file follow).
- `Service.qml`: tells an upgrade from a new install before creating the state folder, reads
  and writes `service.json`, loads the next character's theme ahead of the card, keeps the shown
  card's character across follow-up summons, consumes the next on a real alert, new IPC
  functions.
- `components/ThemeSlot.qml`: the fallback theme no longer follows the config defaults (`classic`
  and `marine`, fixed).
- `tests/`: unit tests for every new function (seeded random, rounds with 2, 3 and 30
  characters), live checks for the new commands.
- `docs/`: `configuration.md`, `themes.md`, `usage.md`, the "Security" section of
  `development.md` (`service.json`), schema and example regenerated; `README.md` uninstall note;
  `CHANGELOG.md` says how existing users opt in.
- No change to `Alert.qml`, the theme format or the shipped art.
