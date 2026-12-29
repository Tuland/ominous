# Design

## Context

See proposal.md, "Why". The logic has been ES modules behind `logic/index.mjs` since
`2026-12-27-logic-split`: QML and the tests read `Logic.<name>` or `L.<name>`, so moving a name to
another module changes no caller outside `logic/`. Unit tests already check that the index
re-exports every module, that no name is declared twice and that none is `undefined`.

Counts below were taken on `c6de60e` with `git grep`.

## Goals / Non-Goals

**Goals:**
- No behavior change, proven by comparing the code before and after (decision 7).
- The diff of the next change shows texts moving, and nothing else.

**Non-Goals:**
- Visible texts, wherever they are built. `unknownLinkTip` moves with the links and `clockLabel`
  stays in `logic/card.mjs`: both are texts, and the next change gives them their final home.
- The bodies of the functions that move.

## Decisions

### 1. Two new modules, by subject

| Module | What it holds |
|---|---|
| `logic/links.mjs` | From `values.mjs`: `JOIN_SERVICES`, `DEFAULT_JOIN_HOSTS`, `JOIN_SERVICE_NAMES`, `JOIN_DIFF_KEYS`, `OPTIONAL_JOIN_HOSTS`, `HOST_PATTERN`; `safeUrl`, `hostOf`, `linkHost`, `displayHost`, `shortHost`, `resolveJoinHosts`, `hostsOfServices`, `isServiceHost`, `serviceHostsIn`, `checkHostList`, `hostList`, `hostIn`, `joinTarget`, `unknownLinkTip` |
| `logic/dates.mjs` | `isDateMs` and `pad2` from `values.mjs`, `localDay` from `characters.mjs` (the panel reads it from there today) |

`values.mjs` keeps the checks and the forms of a value, and receives `inlineJson` from
`config.mjs`, which three modules use.

The named reason ("New structure only with a named reason"): a planned change it makes easier. The
next change adds a folder of texts that reads links and dates, and must not import the whole of
`values.mjs`, or the characters, to get them. The checks on links are also the ones a security
review reads first, and they get one short file.

`links.mjs` imports from `values.mjs` (`unicodeEscape`, and `unique` once decision 2 adds it), never
the other way round, so `CONFIG_FIELDS` and `DEFAULT_JOIN_HOSTS` still find their values at load
time.

Alternatives:
- **A `helpers/` folder.** Rejected: "Architecture" allows a subfolder only for an extension point
  with a table.
- **Dates left in `values.mjs`.** Rejected: `localDay` would stay in `characters.mjs`, where the
  panel has to look for it.

### 2. A list without duplicates: `unique(list)`

`values.mjs` gets `unique(list)`: each value once, in the order of its first appearance. Six places
read it: `reconcileBag` (`logic/characters.mjs:228`), `joinServicesRemoved`, `joinHostsRemoved` and
`joinHostsAdded` (`logic/panel.mjs:765`, `781`, `799`), `icsNumbers` (`logic/sources/ics.mjs:259`)
and the value `JOIN_SERVICE_NAMES`. Three of them also filter by a second condition that depends
only on the value, so filtering first and then calling `unique` gives the same list.

Three loops that look alike stay (`logic/config.mjs:313` and `346`, `checkHostList`): they also
collect the refused entries, which is another job.

### 3. A command's argument: `commandText(spec)`

`values.mjs` gets `commandText(spec)`: the argument as trimmed text, "" for null or undefined.
Nine functions write it by hand, in two forms: `holdCommand` (`logic/card.mjs:287`),
`demoCommand` (`logic/panel.mjs:942`), `previewPayload` (`logic/payloads.mjs:234`), `themeCommand`
(`logic/themes.mjs:530`), `nextCommand`, `excludeCommand` and `defaultsCommand`
(`logic/characters.mjs:459`, `544`, `675`), `resetCommand` and `modeCommand`
(`logic/overrides.mjs:266`, `284`). The two forms differ only for `0`, `false` and `NaN`,
which cannot arrive: every IPC function and `Service.qml`'s `command()` declare the argument as
`string`. For a string, null and undefined the results are equal, so no check gets stricter or
looser.

`setCommand` (`logic/overrides.mjs:208`) stays as it is: it does not trim, because `setArguments`
measures the text as it arrived against its limit.

### 4. Paths: `CONFIG_PATH` and `STATE_DIR`

`logic/config.mjs` gets both, relative to the home folder, as `CALENDAR_FILE_PATH` already is.
`Service.qml` and `BarWidget.qml` read the first, `Service.qml` and `Alert.qml` the second. If the
two copies of the state folder ever differed, the card would save the mode where the service does
not look. The paths written inside texts and comments stay for the next change.

One test ties the places that use them: the four QML lines are exactly `HOME`, a `/` and the
constant, and the two lines of `tests/live.sh`, which is bash and cannot read the constants, give
the same paths.

### 5. Other copies and dead code

- `parseThemeText` calls `parseCappedJson(text, MAX_THEME_CHARS)`, the same rule.
- `DEMO_REFUSED` and `demoRefuses` go: the service asks `commandRefusal`, and only the tests read
  these two. The tests on them ask `commandRefusal` with a demo running, so the pinned list of
  refused commands stays checked. The security map names `Logic.commandRefusal` in place of
  `Logic.demoRefuses`.

Left, with the reason:
- the refusal of names every object has (`logic/characters.mjs:53`, `logic/themes.mjs:432`): one
  call to `hasOwn` each, beside different conditions;
- the second size check in `saveRefusal`: it also guards the file read back after a save;
- the lenient `typeof x === "object"` checks: `isPlainObject` refuses arrays, so using it would
  change behavior.

### 6. The "Design" page, word for word

The section moves to `docs/contributing/design.md` with its headings one level up. No rule is
reworded, added or dropped, so the diff of the next change, which does edit "Design", shows only
that edit. `development.md` keeps one line that points to the page.

Pointers to update: `CLAUDE.md` (2), `openspec/config.yaml` (2), `development.md` (its Layout
section and table), the `ominous-design` skill (`SKILL.md`, `patterns.md`), the
`ominous-refactor` skill, `tests/docs.test.mjs` (5 homes and a comment), `tests/panel.test.mjs`,
`tests/style.test.mjs`, `tools/code-metrics.mjs`, and the README's index, where a unit test asks
for every page. Short mentions such as `Design, "Complexity"` stay valid. The archived changes
stay as they are: they name the page as it was.

### 7. How "no behavior change" is proven

One comparison between `c6de60e` (`logicAt`) and the working tree, over every exported name:
- **Names.** Added: `unique`, `commandText`, `CONFIG_PATH`, `STATE_DIR`. Removed: `DEMO_REFUSED`,
  `demoRefuses`. No other difference.
- **Function texts.** Changed: the five functions of decision 2, the nine of decision 3 and
  `parseThemeText`. Every other function has the same source text.
- **Values.** Every other export has the same value, `JOIN_SERVICE_NAMES` included.
- **Results of the 15 changed functions**, old and new called with the same arguments. Each call
  passes the whole argument list the function takes, built from the fixtures its unit tests use:

| Functions | What varies |
|---|---|
| the nine commands of decision 3 | the argument: every valid form, with spaces around it, empty, null, undefined, an unknown word; for the characters' commands, a context with and without a pinned and an excluded character |
| `joinServicesRemoved`, `joinHostsRemoved`, `joinHostsAdded` | the ticked values and the config: nothing ticked, everything ticked, a service and a host removed before, the same entry twice in each list |
| `reconcileBag` | a bag with a repeated name, one with a name out of the pool, an empty one; the same seeded random numbers on both sides |
| `icsNumbers` | a list with repeats, out of range, not numbers, empty |
| `parseThemeText` | always a string, as its one caller passes: a valid theme, one with an emoji, broken JSON, the four letters `null`, a text at the limit and one over it |

To show that the comparison can fail, it also runs once against a copy of the modules where
`unique` returns its input and `commandText` does not trim: it must report both.

The command and its output are written under the task that runs it.

## Risks / Trade-offs

- [A cycle between modules leaves a value `undefined` at load time] → the unit test that loads
  every module and refuses an `undefined` export; the direction fixed in decision 1.
- [A pointer to "Design" left behind] → a search for the forms that place the section in
  `development.md`, over the versioned files, changes excluded, must find nothing (task 3.2).
- [A path constant with a typing mistake would make Ominous start with empty settings] → the test
  of decision 4, and the printed config and the mode compared before and after the restart
  (task 6.2).
- [`git blame` stops at the move] → `git blame -C -C` follows moved lines, as after the split.
