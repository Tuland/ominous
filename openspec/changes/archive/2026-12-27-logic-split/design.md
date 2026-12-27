# Design

## Context

`Logic.js` is a QML script (`.pragma library`) with 241 top-level declarations: 175 functions
and 66 values. They live in 16 sections, marked `// ---- <Section>` and listed in an index at
the top. Three kinds of reader load it:
- QML: `Service.qml`, `Alert.qml`, `BarWidget.qml` and four files of `components/`, as
  `import "Logic.js" as Logic`;
- node: `tools/logic.mjs`, which runs it in a `vm` context (`L`, `logicAt(rev)`), and through it
  `tests/helpers.mjs` and the Node tools;
- `tsc`, through `tools/lint.sh`, on a copy without the pragma line.

Facts measured during the explore (2026-12-27). A reviewer reopens one only with a new
measurement, not from documentation:
- **Qt 6.12.1 imports ES modules from QML.** The checks ran under `QT_QPA_PLATFORM=offscreen
  QT_FORCE_STDERR_LOGGING=1 qml6`.
  - Test: a QML file imported `logic/index.mjs`. That module did `export * from` two modules,
    and those two import each other. Output: `qml: RESULT Moved to t5/2 t7/2 true undefined`.
    So a re-exported function works, a re-exported constant works, a call across the cycle
    works, and a missing name reads `undefined`.
  - Test: `export var`, a non-exported helper and a `/** @import */` comment. Output:
    `qml: R2 A.EXAMPLE,B.EXAMPLE 6 undefined FIELDS,HOSTS,lead`. The helper stays hidden, and
    `Object.keys` lists only the exports.
- **A name that two modules both export disappears silently.**
  - node: the namespace held `[ 'Y' ]`, with `X` dropped;
  - QML: `qml: DUP undefined 3`.
  - Neither one raised an error.
- **qmllint warns on re-exported names, but the lint does not fail.** It reports
  `Member "clockLabel" not found on type "index" [missing-property]` on them.
  `tools/lint.sh` already runs it with `--missing-property info`. For a `.pragma library` file,
  qmllint checks no member either.
- **tsc 7.0.2 checks types across the modules.** With `--module nodenext --moduleResolution
  nodenext` it resolved a `/** @import { Config } from "./shared.mjs" */` typedef and reported
  `TS2322: Type 'number' is not assignable to type 'string'` for a wrong use.
- **`Logic.js` already runs in strict mode.** It loads under node with `"use strict"`
  prepended. No top-level value is reassigned after its declaration.
- **The marketplace baseline scans `.mjs` with the same rules as `.js`**
  (scripts/security-baseline-analysis.mjs:704, marketplace f4778bf).

## Goals / Non-Goals

**Goals:**
- **No behavior change, proven mechanically.** Every function's source text is identical
  before and after the split, and every value is equal.
- **QML call sites stay unchanged.**
- **No check reads less after the split than before it.**

**Non-Goals:**
- Renaming, rewriting or tidying any function. Each function moves verbatim, so the
  equivalence check can prove the split.
- Narrowing the release audit per module. The security map keeps one row for the whole logic,
  "Every source", exactly as strong as today.
- Removing the `plain()` and spread workarounds from the tests. They stay harmless, and
  `logicAt` still returns objects from another realm.

## Decisions

### D1. ES modules behind one facade

`logic/index.mjs` holds no code but `export * from "./<module>.mjs"` lines, under the header
comment of D6. Every QML file imports
`logic/index.mjs` (`../logic/index.mjs` from `components/`) as `Logic`. Both paths resolve to
the same file, so the engine keeps a single instance, as it does today with `.pragma library`.

The extension is `.mjs` because the repository has no `package.json`: node would read a `.js`
file as CommonJS. QML accepts `.mjs` (measured). The folder is `logic/`, in lower case like
`components/` and `themes/`.

Alternatives:
- **Several `.pragma library` files joined by `.import`.** Every reference across sections
  would need a qualifier (hundreds of edits), node would need a loader that emulates `.import`,
  and `tsc` cannot follow it.
- **Keep one file.** It solves nothing in the proposal.

### D2. The modules

| Module | Sections of `Logic.js` | Names moved in from elsewhere |
|---|---|---|
| `values.mjs` | Values and links | `JOIN_SERVICES`, `DEFAULT_JOIN_HOSTS`, `JOIN_SERVICE_NAMES`, `OPTIONAL_JOIN_HOSTS`, `HOST_PATTERN`; `calendarKey`, `MAX_CALENDARS` (from Agenda) |
| `config.mjs` | Config and saved state | `SCHEMA_HOST_PATTERN`, `TIMING_MAX_SECONDS`, `CONFIG_FIELDS`, `SCHEMA_URL`, `CONFIG_DOCS_URL`, `DEFAULTS`, `LATEST_EPOCH`, `EPOCH_DEFAULTS`, `FALLBACK_THEMES`, `STRATEGY_NAMES`, `MODES` |
| `overrides.mjs` | Panel settings, Saving to the file | |
| `agenda.mjs` | Agenda | `GRACE_SECONDS`, `GROUP_SECONDS`, `AGENDA_*`, `omacalCommand` |
| `card.mjs` | The open card, Timing on the card, Card input | `MAX_STRETCH_INTRO_MS`, `MIN_RELAXED_MS`, `CLOSING_SECONDS`, `HOLD_MAX_SECONDS`, `NOTICE_FIELDS`, `NOTICES`, `NOTICE_KINDS`, `WEEKDAYS` |
| `payloads.mjs` | Payloads | |
| `themes.mjs` | Themes, Theme commands | `PHASES`, `MAX_SPRITE`, `MAX_FRAMES`, `DEFAULT_FRAME_MS`, `THEME_USAGE` |
| `characters.mjs` | Characters | |
| `panel.mjs` | Bar panel, Commands, Panel demo | `joinChoices`, `joinDifferences` (from Values and links) |

The modules run from about 180 to 640 lines.

Alternatives:
- **Split `characters.mjs` (629 lines).** Rejected: Design flags a function far above the
  usual size, not a file, and a split with no named reason is new structure.
- **A module for untrusted input.** Rejected: it would pull pieces from four modules
  (`safeUrl`, `readAgenda`, `parseThemeText`, `normalizePayload`), and the security map already
  names the function each source goes through.
- **Split Timing from The open card.** Rejected: The open card reads Timing (`isOver`) and the
  notice table, and no named reason asks to part them.

### D3. Each name lives where its concept does

A value or a `@typedef` lives in the module that owns its concept, and a module that needs it
imports it. Types cross modules as `/** @import { Config } from "./config.mjs" */`. The
typedefs go as follows:
- `Mode`, `ThemeChoice`, `ConfigField`, `Config`: `config.mjs`;
- `AgendaEvent`, `AlertRule`: `agenda.mjs`;
- `ScreenInfo`, `Notice`, `Shown`, `Follow`: `card.mjs`;
- `Phase`, `PhaseLook`, `Theme`, `ThemeFileState`: `themes.mjs`;
- `Payload`, `Still`: `payloads.mjs`.

The typedefs written further down in `Logic.js` already sit in the section that owns them, and
they move with it:
- `ServiceState`, `CharacterPick`, `Strategy`, `RotationContext`, `CommandResult`:
  `characters.mjs`;
- `Command`: `panel.mjs`.

The four functions moved in D2 follow the same rule:
- `joinChoices` and `joinDifferences` build the panel's Join hosts menu. They read
  `PANEL_TEXT`, and only the Bar panel and `SettingsPanel.qml` call them.
- `calendarKey` is a cleaned name that both Config and Agenda read.
- `omacalCommand` builds the agenda's command.

Alternative: a short `shared.mjs` for the names that three or more modules use, plus the
typedefs. Rejected: every such name has an owner:
- `MODES`, `STRATEGY_NAMES`, `LATEST_EPOCH`, `DEFAULTS`, `FALLBACK_THEMES`,
  `TIMING_MAX_SECONDS`: `config.mjs`;
- `HOLD_MAX_SECONDS`: `card.mjs`;
- `PHASES`: `themes.mjs`.

A shared file would grow back into the hub that the Constants section is today.

### D4. What is exported

Every top-level declaration is exported at the split. So `Logic.<name>` and `L.<name>` keep
the same 241 names as today: QML, the tests and the tools may use any of them.

A later change may keep a new helper private. The uniqueness test of D8 covers every top-level
declaration, exported or not, because `logicAt` concatenates the modules (D7).

### D5. Cycles and load order

An ES module runs its imports first. Inside a cycle, a top-level initializer that reads the
other module gets `undefined` from a `var`, with no error. Measured on the D2 map (comments,
strings, object keys and parameters excluded): only two initializers read another module at
load time:
- `CONFIG_FIELDS` reads `DEFAULT_JOIN_HOSTS`, `OPTIONAL_JOIN_HOSTS` and `JOIN_SERVICE_NAMES`
  from `values`;
- `DEMO_MAX_SECONDS` reads `HOLD_MAX_SECONDS` from `card`.

`ALERT_RULES` names `safeUrl` only inside a function, and `DEMO_SCENES` holds a `look` key,
not a call. Neither initializer sits inside a cycle. Two cycles remain, each with references
only inside functions:
- `config` and `overrides`: `formatConfig` prints the overrides, and `checkOverride` calls
  `checkConfig`;
- `card` and `payloads`: `shownFor` and `calendarFollow` call `eventPayload`, and
  `normalizeNotice` reads `NOTICE_*` and `HOLD_MAX_SECONDS`.

`themes` is not in a cycle. `payloads` imports `normalizeTheme` and `PHASES` from it, and in
the themes code `phase` is a parameter and `progress` an object key.

The no-`undefined` test (D8) and the equivalence check (D10) catch a future initializer that
lands inside a cycle.

### D6. Headers, and the function index retired

- `index.mjs` keeps the opening comment of `Logic.js`: pure functions, the terms of
  `docs/glossary.md`, and the code names that differ from them. It adds one line per module
  saying what that module decides.
- Each module opens with a `//` comment on what it decides. A module made of several sections
  keeps their `// ---- <Section>` markers.
- The index of 175 function names is retired, together with its test. A file name and
  `grep -n '^export function' logic/` find a function now.

Alternative: one index per module, with a test that unites them. Rejected: it keeps nine hand
lists for what a grep gives.

### D7. Node: `L` and `logicAt`

**`L`.** In `tools/logic.mjs`, `L` becomes `import * as L from "../logic/index.mjs"`, a module
namespace in the same realm:
- its properties are read only;
- the objects they hold stay mutable, so the one test that changes `L.EPOCH_DEFAULTS[1]` and
  puts it back keeps working;
- the comment on `plain()` in `tests/helpers.mjs` changes: only `logicAt` gives objects from
  another realm now.

**`logicAt(rev)`:**
1. Read `logic/index.mjs` at `rev` through `showAt`.
2. If git says that the path does not exist at that revision, load `Logic.js` as today. That
   covers the revisions before the split. Any other git error propagates, as today. Git
   prints `fatal: path 'logic/index.mjs' does not exist in 'HEAD'`, or, when the working tree
   holds the file, `fatal: path 'logic/index.mjs' exists on disk, but not in 'HEAD'` (both
   measured). `showAt` runs git with `LC_ALL=C`, so the message stays in English whatever the
   user's locale.
3. Otherwise, start from `index.mjs` and follow its `export * from` lines, then each module's
   `import ... from "./x.mjs"` lines, depth first. A module already being visited, or already
   collected, is skipped, so the two cycles of D5 end the walk. Collect the modules in
   post-order, which is the order in which ES modules run. Inside a cycle the order does not
   change any load-time value, because the references there sit only inside functions (D5).
4. Remove the `import` lines and the `export ` keyword, concatenate the modules, and run the
   result in a fresh `vm` context, as today.

The concatenation keeps the same `var` hoisting and the same load order. It needs unique
top-level names (D8), single-line imports, and only `export function` and `export var`.

The walk in steps 3 and 4 takes a function that reads a file. `logicAt` passes it
`showAt(rev, ...)`, and a test passes it a read of the working tree. That test then compares
the result with the natively imported `L`: the same names, and an identical `String(fn)` for
every function. So the module path is tested before any revision holds `logic/`, and the test
fails as soon as the modules stop concatenating cleanly.

Alternatives:
- **Write the revision to a temporary folder and `import()` it.** It writes files, breaks
  `--no-writes`, and turns `logicAt` async.
- **`module.registerHooks` with a custom URL scheme.** It installs a hook for the whole process
  and needs more code.
- **`vm.SourceTextModule`.** It needs `--experimental-vm-modules`.

### D8. Checks

- **APIs not allowed** (`tests/style.test.mjs`): the scan reads every `.js` file at the root and
  every file in `logic/`, the same set the shipped-files definition names (D9).
- **JSDoc**: every `function` and `export function` in `logic/*.mjs` needs its block, with each
  `@param` and `@returns`, as today.
- **New invariants**, each proven by a deliberate break:
  1. `index.mjs` re-exports exactly the modules in `logic/`;
  2. no top-level name is declared in two modules;
  3. the keys of `L` are the union of the modules' `export` declarations, and none of them is
     `undefined`;
  4. every QML file that imports a JavaScript file imports only `logic/index.mjs`, as `Logic`;
  5. `logic/` holds only `.mjs` files side by side, and each module imports only its siblings
     (`import { ... } from "./<module>.mjs"`, no `import(`), so `logic/*.mjs` is every file of
     `logic/` for the scans, tsc, the release pathspecs and the walk of `logicAt`;
  6. modules declare top-level names only with `var` and `function`, the forms invariant 2 reads.
- **tsc** (`tools/lint.sh`): `tsc --noEmit --allowJs --checkJs --strict --target es2017 --lib
  es2017 --module nodenext --moduleResolution nodenext logic/*.mjs`, on the real files with no
  copy. The lint still writes the temporary `qs` link of qmllint.
- **`tests/grid-inspect.test.mjs`** copies `logic/` into its scratch repository in place of
  `Logic.js`.
- **`tests/scripts.test.mjs`**:
  - the test that read the retired index at `HEAD` becomes the working-tree test of D7;
  - `logicAt("HEAD")` still has to give functions in a context of its own;
  - the refused-revision, unknown-revision and `GIT_DIR` tests stay, with the path in the
    expected git message updated.

  A new test loads a revision before the split,
  `8e630ee837d7c77ced0ce9096315ad79af33036c` (the last commit with `Logic.js`), and checks a
  function there. The test is skipped when that commit is missing: the GitHub checkout is
  shallow and holds only `HEAD`. Locally it runs, and the release gates run locally.

### D9. Rules and docs

- **The `ominous-release` skill**, step 2.5:
  - Shipped files: the QML at the root, `components/`, every `.js` file at the root and every
    file in `logic/`, `themes/`, and `manifest.json` except its `version` line.
  - Code files add the pathspec `'logic/*.mjs'`, not `'*.mjs'`, both in the Inventory's diff
    and in the lookups. `tools/` and `tests/` hold `.mjs` files whose quoted names would make
    an agenda field look known at the base. `'*.js'` stays, so the lookups at a pre-split base
    still find a name in `Logic.js`. The file names example ("a path built in `Logic.js`")
    names `logic/`.
  - The config-key comparison at release (step 3) uses `logicAt(<tag>)` against `L`, which
    reads both layouts, in place of `git show <tag>:Logic.js | grep`.
- **`docs/contributing/security.md`**:
  - the table of shipped files gets the row "`logic/`, and any `.js` file at the root":
    Every source;
  - the APIs paragraph names `logic/`.
- **`CLAUDE.md`**: the exemption for comments in shipped sources names `logic/` in place of
  `Logic.js`.
- **`openspec/config.yaml`**: the context line names `logic/`. It is edited through the
  `openspec` skill.
- **`docs/contributing/development.md`**:
  - Layout: one row for `logic/` and its modules, and the intro says one pure logic folder;
  - Checks: tsc on the modules, and the `logicAt` command comment;
  - Code style: the JavaScript bullet, typedefs in the owning module;
  - Design: the examples point to their modules, and the Architecture bullet says `logic/`.
- **The audit of the 0.6.0 release.** The diff re-adds every logic line under new paths, so
  the inventory lists every name in `logic/`. The lookups at the base (v0.5.0, `Logic.js`)
  find them through `'*.js'`. The Omarchy upgrade to 4.6.3 already changes the audit's
  environment, which makes that audit full anyway.

### D10. Proof of no behavior change

One node command, run once in the change, with its output kept in the Review notes. It
compares `logicAt(<the commit before the split>)` with `L`:
- the same set of names;
- the same kind for each name;
- for every function, `String(fn)` identical: the source moved verbatim, and `export` is not
  part of a function's text;
- for every other value, the JSON identical, with the functions and regular expressions inside
  it written as their source text (`NOTICES` holds functions, and `HOST_PATTERN` is a regular
  expression; plain JSON would drop the first and empty the second).

Then the gates run: the unit tests, `--no-writes`, the lint, and a full live run with
`--restart`. Every QML import changed, so every live block counts. The live run is also the
first load inside Quickshell, the one part of D1 that `qml6` did not measure.

## Risks / Trade-offs

- **Quickshell may resolve or cache modules differently from `qml6`.** Mitigation: the second
  implementation group switches only the QML imports and checks them live after a shell
  restart, before node, the checks and the removal of `Logic.js` move. If the check fails, the
  plan goes back to the user before anything else.
- **A silent `undefined`, from a duplicate name or an initializer inside a cycle.** Mitigation:
  invariants 2 and 3 of D8, and the equivalence check of D10.
- **A review diff of about 4300 moved lines.** Mitigation: the D10 output goes into the brief
  as a settled fact, so the reviewers read the lines that are not moved verbatim: imports,
  exports, headers, tools, tests, docs.
- **History.** `git log --follow` stops at the split. `git log -- Logic.js` covers the time
  before it, and `git blame -C -C` follows moved lines.
- **Marketplace evidence names new paths.** The release's marketplace preview shows it before
  the update request.

## Migration Plan

One commit on `releases/0.6.0`: the modules, the QML imports, the tools, the tests and the
docs land together, because the QML cannot load half of a split. Users get it with 0.6.0,
when the plugin update replaces the folder and removes `Logic.js`. Rollback: revert the
commit.

## Open Questions

- Whether the security map should later get one row per module, which would let a narrowed
  audit read fewer sources. That needs a reviewed source list per module, and it can wait for
  a release whose audit would gain from it.
