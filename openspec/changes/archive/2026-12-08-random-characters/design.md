# Design

## Context

See proposal.md for the problem. What the code does today:

- `Logic.CONFIG_FIELDS` declares every key once; `DEFAULTS`, `normalizeConfig`, `formatConfig`,
  the JSON Schema and the example file come from it. `mode` defaults to `professional`,
  `themes` to `{ professional: "classic", playful: "marine" }`.
- `Service.qml` runs `mkdir -p ~/.local/state/ominous ~/.config/omarchy/ominous/themes` at
  start (since 0.2.0), then watches `state.json` (the mode, written only by `Alert.qml`) and
  `themes.json` (the `theme` command's choice, written only by the service).
  `Logic.resolveMode` and `Logic.resolveThemes` combine them with the config.
- Each mode has a `ThemeSlot` that loads and watches the theme file for a name;
  `withLook()` puts both modes' loaded themes in every payload, so the card's switch needs no
  round trip. `follow()` re-summons the open agenda card after each agenda refresh with
  `withLook()` again.
- `themeCatalog` lists the theme files of both folders (`FolderListModel`, loaded
  asynchronously); `themeCommand` validates a `theme` call against it.
- APIs that run or load code from a string are not allowed (`tests/style.test.mjs`), so users
  cannot add strategies of their own: the register is ours, and `pin "<theme>"` is the way in
  for an external sequence.

## Goals / Non-Goals

**Goals:**
- Every decision a pure, unit-tested function in `Logic.js`, randomness injected; the QML
  files stay glue.
- One mechanism for every future default change and new key (epochs), not a one-off migration.
- Every command a settings UI will need returns data first, text second.

**Non-Goals:**
- Strategies for the professional mode.
- An `exclude` key in `ominous.json` (two sources would need a merge rule; nobody asked for
  the lists in dotfiles).
- A theme tag and flag to keep out characters that may upset someone (a future filter in the
  same pool chain).
- A `pin`-to-skip command (`pin "<theme>"` covers it).
- Any change to `Alert.qml`, the payload format or the theme format.

## Decisions

### Epochs as a table of overrides

`CONFIG_FIELDS` keeps the latest defaults. A table `EPOCH_DEFAULTS` lists, per older epoch,
only the keys whose default differs: `{ 1: { mode: "professional", themes: { playful: "marine" } } }`.
`defaultsFor(epoch)` merges the two key by key, `themes` included (epoch 1 keeps
`themes.professional` `classic` from the latest). `checkConfig`, `normalizeConfig` and
`parseConfig` take the epoch; `formatConfig` prints the already resolved config, so it needs no
epoch and `config` still reads back to the same thing.
The schema and the example file use the latest epoch. A future change of a default adds one
entry; a new key gets an entry for each older epoch only when its default would change their
behavior (e.g. a new feature that is on by default).

*Alternatives:* writing the old defaults into `ominous.json` (the user's file, which Ominous
never writes; it would also freeze every default, wanted improvements included); a snapshot of
the old defaults in a state file (same freezing, more to keep in step); just changing the
default (changes the card of every user who never set the key).

### Fallback themes stay fixed

`ThemeSlot.fallbackName` reads `Logic.DEFAULTS.themes[mode]` today; with `shuffle` as the latest
default that would load `shuffle.json`, which does not exist, and a broken playful theme would
end in the empty theme. A constant `FALLBACK_THEMES = { professional: "classic", playful:
"marine" }` replaces it in `ThemeSlot.qml`, `formatThemeList` ("falls back to") and the empty
pool, whatever the epoch.

### Telling an upgrade from a new install

Before the `mkdir`, a `Process` runs `test -d ~/.local/state/ominous` (path as an argument, no
shell). Exit 0: the folder existed, epoch 1. Exit 1: absent; the run uses the latest epoch only
once the `mkdir` succeeds and `service.json` is saved. Any other exit, or a `test` that does not
start: epoch 1. In every case the `mkdir -p` of both folders still runs. A failing `mkdir` or save gives epoch 1 for the run, logged, nothing saved as latest.
`test` cannot tell "absent" from "cannot stat"; a home where the state folder cannot be stat'ed
also fails the `mkdir`, so it lands on epoch 1 too. Every version since 0.2.0 creates the folder
at service start (checked on the `v0.2.0` tag), so an existing folder means Ominous ran before.
The decision is used only when `service.json` has no valid epoch.
`Logic.initialEpoch(folderExisted, mkdirOk, savedText)` holds the rule.

*Alternatives:* `mkdir -v` output (its message is translated by the locale); looking at
`state.json` or `themes.json` (a user who never touched the switch or the `theme` command has
neither).

### `service.json`

One file, written only by the service, `atomicWrites` like `themes.json`:

```json
{ "defaults": 2, "pinned": "boss", "exclude": ["shiba"], "last": "marine",
  "pickers": { "shuffle": { "bag": ["boss", "marine"] } } }
```

`Logic.parseServiceState` reads it as untrusted input: names through `isThemeName` and never a
strategy name, lists capped (64 names) and without duplicates, anything invalid dropped. A valid
epoch is a whole number >= 1; one newer than this version knows is kept and not rewritten; any
other value is a broken file (epoch 1, rewritten). A pin, a bag entry or an exclusion that is
not a theme on disk, or is the professional theme, is dropped when the pool is computed.
`parseThemeOverrides` refuses a strategy name for professional too, so `themes.json` cannot
send one to the slot's file path. `docs/development.md` "Security" gets a row for
`service.json`. The in-memory text is the truth, the file catches
up (as `theme` does today). `themes.json` stays as it is: merging it would mean a migration for
nothing.

*Alternative:* one file per concern (`defaults.json`, `random.json`): more files to watch for
one owner.

### Gate alerts until everything is read

The service keeps `ominous.json`'s text and parses it again whenever the epoch changes. A
`ready` flag opens only when the epoch is known, `ominous.json` has been parsed with it,
`state.json`, `themes.json` and `service.json` have each loaded or failed, and both theme folder
models are `Ready`. Until then `tick()` returns early, the IPC commands answer "not ready yet",
and the playful slot's name is empty (never a strategy name, so no `shuffle.json` is looked up);
with an empty name `ThemeSlot` leaves the user and shipped paths empty, never `<dir>/.json`.
The wait is a few file reads at start.

### The pool, then the strategy

`Logic.rotationPool(catalog, professionalTheme, exclude)` = catalog names minus the professional
theme, the excluded names and the strategy names. Strategies never see what is filtered, so a
future filter (a tag) is one more step here.

### The strategy register

```
STRATEGIES = {
  shuffle: { peek(pool, st, atMs, rand) -> { name, state },
             consume(pool, st, shown, rand) -> state },
  daily:   { ... }
}
```

`peek` gives the next character and may return an updated state (a reconciled bag, a new
round dealt); the service saves it at once, wherever the peek happened (a tick that returns
before `claimDue`, a pool change, the `next` command), so the same state always gives the same
next character until a real card consumes it; `consume` runs after a real card. `Logic.nextCharacter(serviceState, pool,
strategy, atMs, rand)` applies the pin first, then the strategy, then the empty-pool fallback
(`marine`, with an error string for `themeError`).

- `shuffle`: `reconcileBag(bag, pool, last, rand)` drops names not in the pool, inserts new pool
  names at random places, and when the bag is empty deals a new round (Fisher-Yates) whose
  first name is swapped with a random later one if it equals `last`. `consume` removes the shown
  name from the bag wherever it is (a pinned character shown counts as shown).
- `daily`: highest random weight. Each pool name scores `fnv1a(localDate + "|" + name)`; the
  highest wins. If it equals the character of the last earlier day a real card showed, the
  second wins. That character is the one piece of state (`pickers.daily`: `day`, `name`, `prev`),
  written by the first real card of a day; later cards of the day keep the day's pick (a pin
  included). A stateless version (recomputing earlier days' picks) cannot keep "excluding
  another character leaves today unchanged": the chain of earlier days moves with the pool. The date is `YYYY-MM-DD`
  from `getFullYear`/`getMonth`/`getDate` of `atMs` in local time, never `toISOString` or a
  locale format; yesterday is the calendar day before (`setDate(getDate() - 1)`), never
  `atMs - 86400000`, which lands two days back just after a 23-hour day (2026-03-30 00:30 in
  Rome gives the 28th). Tests run under
  `TZ=Europe/Rome` around the 2026 DST changes.

*Alternatives for daily:* `hash(date) % pool.length` (any pool change moves today's
character); no state, recomputing the earlier days (measured: about one exclusion in nine moved
today's character).

### Which time a pick is for

One pick time for the slot, the card and the `next` command: the start of the event
`Logic.nextDue` would alert now (inside its window, not fired, a started one in its grace
included), else the next alertable start in the future, else now. So the event a card is about
to open for is the one the slot was already loaded for. Only `daily` cares; for
it, a card for a meeting just after midnight shows the new day's character, and a meeting
already started (inside its grace) keeps its start day's character.

### Loading the next character ahead

The playful `ThemeSlot`'s name is the next character (or the fixed theme), so its file is
already loaded when a card fires. On a real alert the service builds the payload, then keeps
the playful theme object it sent with `shown` (`shownPlayful`), then consumes; the slot moves on
to the new next. `follow()` builds its payload with `shownPlayful`, so an agenda refresh keeps
the card's character. `test` and `preview` use the slot as it is and consume nothing. When the
slot's name has just changed and its file is still loading (`picked.pending`), `tick()` returns
before `claimDue`, so the event is not marked fired and the next tick, 5 s later, opens it; a
theme that fails to load falls back to `FALLBACK_THEMES` (`marine`) as today. `status` reports
`cardCharacter`, the playful theme name of the last summoned card, so tests can check what a
card carried without looking at it.

*Alternative:* a second playful slot for the card on screen (two watched files for one theme
object already in memory).

### Consume on every real card

A real alert consumes the next character whatever the mode, because the payload carries the
playful theme even in professional mode (the switch can show it). A user who stays in
professional moves the bag without seeing it, which is harmless.

### Reserved names

`STRATEGY_NAMES` (`shuffle`, `daily`) are never theme names: `themeCatalog` marks a user file
with that name `shadowed by strategy`, the pool leaves it out, `normalizeConfig` refuses a
strategy for `themes.professional` (reported in `ignoredValues`), `themeCommand` accepts a
strategy for playful only.

### Commands: data, then text

Showing and acting are separate commands (`next` / `pin`, `excluded` / `exclude` / `include`,
`defaults` / `adopt`), like `themes` / `theme`: Quickshell's IPC has no optional arguments, and
`omarchy-shell ominous theme` without one answers "Too few arguments" (measured 2026-12-08).

`nextCommand`, `excludeCommand` and `defaultsCommand`, each with a verb, return plain objects
(`{ ok, error?, state?, ... }`); `formatNext`, `formatExclude`, `formatDefaults` turn them into
text. The IPC functions in `Service.qml` call both and save the returned state. `defaultsCommand`
needs to know which keys the user chose: `parseConfig` adds `setKeys` (top-level keys and
`themes.<mode>` present and valid in `ominous.json`), and the service passes whether
`state.json` holds a mode and which modes `themes.json` overrides.

## Risks / Trade-offs

- [The next theme's file is still loading when an alert is due (just after a pick)] -> `tick()`
  waits before claiming the event (at most a few seconds); a file that fails gives `marine`
  (`FALLBACK_THEMES`), never the empty theme.
- [The process dies between the `mkdir` and the save of `service.json` on a new install] -> the
  next start sees the folder and picks epoch 1: the old defaults, the safe side;
  `adopt "latest"` fixes it.
- [A user deletes `~/.local/state/ominous/` by hand, as the README's uninstall lines say] -> the
  next start counts as a new install (latest epoch); README and `docs/configuration.md` say so.
- [A downgrade to 0.3.5] -> it ignores `service.json` and applies its own defaults, which are
  epoch 1; going up again reads the saved epoch.
- [Randomness is untestable live] -> unit tests with a seeded generator; live checks use
  `pin "<theme>"` to make the card deterministic.
- [The bag holds names of themes that later vanish] -> reconciled on every peek.

## Migration Plan

No manual step. On the first start of the new version an existing install gets epoch 1 and
keeps its card; a new install gets epoch 2. `CHANGELOG.md` and `docs/configuration.md` tell
existing users to run `omarchy-shell ominous defaults` and `adopt "latest"` to opt in.
Rollback: install the previous version; `service.json` is left behind unused.
