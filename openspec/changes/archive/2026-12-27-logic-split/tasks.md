# Tasks

## 1. The modules, beside `Logic.js`

- [x] 1.1 Create `logic/` with the nine modules of D2 and `logic/index.mjs` (D1, D6):
  - each section moves verbatim from `Logic.js` into its module (D2);
  - the names of the Constants section, the typedefs at the top of `Logic.js` and the four
    functions of D2 go straight to the modules that own them (D2, D3); the typedefs further
    down move with their sections;
  - `export ` goes before every top-level declaration (D4);
  - the `// ---- <Section>` markers stay;
  - each module gets a header comment;
  - `index.mjs` holds no code but `export * from` lines, under a header with the opening
    comment of `Logic.js` and one line per module.

  `Logic.js` stays until group 4, because node, the tests and the lint still read it. Verify:
  a node one-liner lists the top-level names and the `@typedef` names of `Logic.js` and of
  `logic/*.mjs`. The two sides hold the same 241 names and the same 22 typedefs, each declared
  once.
- [x] 1.2 Add the `import` lines and the `/** @import */` type lines each module needs. Verify:
  - `node --input-type=module -e 'import * as L from "./logic/index.mjs"; ...'` prints 241 names,
    none of them `undefined`;
  - the `tsc` command of D8 on `logic/*.mjs` (through `mise exec --`) passes.
- [x] 1.3 The equivalence check of D10, comparing the current `L` (the `vm` load of `Logic.js`)
  with the modules imported natively. Verify: it prints no difference in names, kinds, function
  texts or values. Write the command and its output under this task.

  Command (`L` is still the `vm` load of `Logic.js` here):

  ```
  node --input-type=module -e '
  import { L as oldL } from "./tools/logic.mjs"
  import * as newL from "./logic/index.mjs"
  const isRe = (x) => Object.prototype.toString.call(x) === "[object RegExp]"
  const text = (v) => JSON.stringify(v, (k, x) => typeof x === "function" || isRe(x) ? "<" + String(x) + ">" : x)
  const a = Object.keys(oldL).sort(), b = Object.keys(newL).sort(), diffs = []
  for (const n of a) if (!b.includes(n)) diffs.push("missing: " + n)
  for (const n of b) if (!a.includes(n)) diffs.push("extra: " + n)
  let fns = 0, vals = 0
  for (const n of a.filter((x) => b.includes(x))) {
    const o = oldL[n], v = newL[n]
    if (typeof o !== typeof v) diffs.push("kind: " + n)
    else if (typeof o === "function") { fns++; if (String(o) !== String(v)) diffs.push("text: " + n) }
    else { vals++; if (text(o) !== text(v)) diffs.push("value: " + n) }
  }
  console.log(JSON.stringify({ names: a.length, functions: fns, values: vals, diffs }))'
  ```

  Output: `{"names":241,"functions":175,"values":66,"diffs":[]}`. The same comparison, run against
  a copy of the modules with one function body, one regular expression and one notice line
  changed and one value removed, reported all four.

## 2. The QML reads the modules: the first load inside Quickshell

- [x] 2.1 The seven QML files import `logic/index.mjs` (`../logic/index.mjs` from
  `components/`) as `Logic`. Verify:
  - `mise exec -- tools/lint.sh` prints `qmllint: clean`;
  - unit tests: `mise exec -- tests/run.sh --unit` passes;
  - the live check: tell the user first, then
    `mise exec -- tests/run.sh --live --restart --only status,preview` passes, and `status`
    shows `holdSeconds` 0.

  If Quickshell does not load the modules, stop and take the plan back to the user
  (design, Risks).

  Done: `qmllint: clean`; unit 1010/1010; live `--only status,preview` 16/16 after a restart,
  `holdSeconds` 0 and `demoSeconds` 0. The first live try failed its readiness check (status
  read ok, then no answer on the IPC target), as already seen once in card-behavior-fixes; the
  rerun with `--restart` passed. Quickshell logged
  `qt.qml.usedbeforedeclared: ... logic/panel.mjs:490:49 Variable "DEMO_REFUSAL" is used before
  its declaration at 535:12` (the QML engine checks modules; it never did for `Logic.js`), so
  `DEMO_REFUSAL` moved, unchanged, above `commandRefusal`. The next shell start logged no such
  warning, and the equivalence check still printed no difference.

## 3. Node and tsc read the modules

- [x] 3.1 `tools/logic.mjs` (D7):
  - `L` becomes the namespace import of `logic/index.mjs`;
  - `logicAt(rev)` reads either layout through the module walk, which takes a file reader;
  - `showAt` runs git with `LC_ALL=C`;
  - its header and doc comments follow.

  The tests follow:
  - `tests/scripts.test.mjs`: the working-tree concatenation test, `logicAt("HEAD")` in a
    context of its own, the pre-split commit test (skipped when the commit is missing), and the
    git messages that name `logic/index.mjs` (D8);
  - `tests/grid-inspect.test.mjs`: both copy lists copy `logic/` in place of `Logic.js`, and the
    comment that says `./logic.mjs` reads `Logic.js` follows;
  - the `plain()` comment in `tests/helpers.mjs`.

  Verify: `mise exec -- node --test tests/scripts.test.mjs tests/grid-inspect.test.mjs` passes,
  and so does `mise exec -- tests/run.sh --unit`.

  Done: 58/58 on the two files (the pre-split test ran), unit 1012/1012. Git has a second
  message for a path missing at a revision when the working tree holds it (`exists on disk, but
  not in 'HEAD'`); `logicAt` accepts both, and design D7 records it.
- [x] 3.2 `tools/lint.sh`: `lint_js_types` runs the `tsc` command of D8 on `logic/*.mjs`, with no
  copy, and its comment follows. Verify: `mise exec -- tools/lint.sh` prints `tsc: clean`.

## 4. Checks follow the code into `logic/`, and `Logic.js` goes

- [x] 4.1 `tests/style.test.mjs`, JSDoc and header comments:
  - every `function` and `export function` in `logic/*.mjs` has its block, with each `@param`
    and `@returns`;
  - every module opens with a `//` comment.

  Verify by a deliberate break: drop one `@returns` in a module and the test fails; restore it
  and the test passes.
- [x] 4.2 `tests/style.test.mjs`, the APIs not allowed: the scan reads every `.js` file at the
  root and every file in `logic/` (D8). Verify by a deliberate break: an `eval(` in a module
  fails the test; remove it and the test passes.
- [x] 4.3 `tests/style.test.mjs`, the lists: retire the test of the function index of
  `Logic.js`, and add the four invariants of D8:
  1. `index.mjs` re-exports exactly the modules in `logic/`;
  2. no top-level name is declared in two modules;
  3. the keys of `L` are the modules' exports, and none of them is `undefined`;
  4. QML imports only `logic/index.mjs`, as `Logic`.

  Verify each one by a deliberate break that fails it, then restore and see it pass:
  1. drop one `export * from` line;
  2. declare a name in a second module;
  3. two breaks: `export var PROBE = undefined` in a module; and the same name exported from a
     second module too, so that `L` loses it (invariant 2 fails too);
  4. import `logic/values.mjs` from a QML file.

  Done: each break failed its test (3b failed invariants 2 and 3, and `L` had no `PROBE`); with
  the files restored, the style test passes 350/350.
- [x] 4.4 `git rm Logic.js`. Then the docs that follow it:
  - `docs/contributing/development.md`, Layout: one row for `logic/` and its modules, the
    intro's "one pure logic folder", and the rows of `tools/logic.mjs`,
    `tools/make-config-docs.mjs`, `tools/lint.sh`, `tools/capture.sh` and `tools/shoot-card.sh`;
  - Checks: the `logicAt` command comment, the `tsc` paragraph, and what `--no-writes` skips
    in the lint;
  - Code style: the JavaScript bullet, with typedefs in the module that owns them;
  - the comments in `tools/` and `tests/` that name `Logic.js`;
  - the doc comment of `Alert.qml` ("The decisions are in Logic.js"), and the description of
    `MAX_STRETCH_INTRO_MS` in `tools/art/storyboard.schema.json`.

  Some mentions of `Logic.js` are about the layout before the split, and they stay on purpose:
  - the historical comment in `tests/themes.test.mjs`;
  - the pre-split branch of `logicAt` and its doc lines;
  - the precedent line of the `ominous-design` skill, which cites an archived change;
  - the refused-revision fixtures `HEAD:Logic.js` in `tests/scripts.test.mjs` and
    `tests/grid-inspect.test.mjs`, which test the refusal of `:`.

  Verify:
  - `mise exec -- tests/run.sh --unit` passes;
  - `git grep -n 'Logic\.js' -- ':!openspec/changes' ':!CHANGELOG.md'` shows only the lines left
    for group 5 and the mentions kept on purpose.

  Done: unit 1034/1034. The grep shows the lines of group 5 (the two skills, `CLAUDE.md`,
  `openspec/config.yaml`, `docs/contributing/security.md`, the "Design" and Architecture lines of
  `docs/contributing/development.md`) and the kept mentions: the pre-split branch of `logicAt`
  in `tools/logic.mjs`, its Layout row and its test in `tests/scripts.test.mjs`, the historical
  comment, the precedent line and the two refused-revision fixtures. The lint no longer copies a
  file but still writes the temporary `qs` link of `qmllint`, so `--no-writes` still skips it.

## 5. Rules and docs that name the logic file

These are project-rule files: `CLAUDE.md`, `openspec/config.yaml`,
`docs/contributing/security.md`, the `ominous-release` skill, and the "Design" section of
`docs/contributing/development.md`.

- [x] 5.1 The `ominous-release` skill, step 2.5 and step 3 (D9):
  - the shipped files add every file in `logic/`;
  - the code files and every pathspec of the Inventory and the lookups add `'logic/*.mjs'`
    (not `'*.mjs'`);
  - the file-names example names `logic/`;
  - the config-key comparison at release uses `logicAt(<tag>)` against `L`.

  `tests/docs.test.mjs` also checks the backticked `logic/` paths the skills name, beside
  `tools/`, `tests/` and the rest.

  Verify, with `31a10da` (Release 0.5.0, not tagged yet) in place of the tag and of `<base>`:
  - the comparison command, run as written, prints the key difference (none expected);
  - each pathspec command finds `omacalCommand` at that commit;
  - `mise exec -- node --test tests/docs.test.mjs` passes, and fails for a deliberately wrong
    `logic/` path in the skill (then restored).

  Done:
  - the comparison, run as written with `31a10da`, printed `{ added: [], removed: [] }`; it uses
    `CONFIG_FIELDS`, which `logicAt` also finds at `v0.4.0` and `v0.3.5`, so the old fallback to
    `DEFAULTS` by eye went;
  - at `31a10da` the command lookup finds `omacalCommand` in `Logic.js` (`*.js`), the file
    lookup `state.json` and the field lookup `"leadSeconds"`; on the working tree
    (`--untracked`) `logic/*.mjs` finds them in `logic/`, and the `.mjs` files of `tests/` stay
    out;
  - `tests/docs.test.mjs` 41/41; with `logic/nosuch.mjs` in the skill it failed ("the skill names
    a missing logic/nosuch.mjs"), then passed again once restored.
- [x] 5.2 `docs/contributing/security.md`: the table of shipped files gets the row "`logic/`, and
  any `.js` file at the root": Every source, and the paragraph above the APIs not allowed names
  `logic/`. Verify: `mise exec -- node --test
  tests/docs.test.mjs` passes, and no row of the table still names `Logic.js`.

  Done: `tests/docs.test.mjs` 41/41, and `docs/contributing/security.md` no longer names
  `Logic.js` anywhere.
- [x] 5.3 `CLAUDE.md`: the exemption for comments in shipped sources names `logic/`.
  `openspec/config.yaml`: the context line names `logic/`, edited through the `openspec` skill.
  Verify: `openspec validate logic-split --strict` passes.

  Done: the context line reads "The pure logic, ES modules in logic/, runs under node"; the
  change is valid, and the apply instructions carry the new line.
- [x] 5.4 `docs/contributing/development.md`, "Design": each example points to its module
  (`TIMING_MAX_SECONDS` in `logic/config.mjs`, `NOTICES` in `logic/card.mjs`, `isPlainObject` in
  `logic/values.mjs`), and Architecture says "Every decision goes in `logic/`". The
  `ominous-design` skill: the realm note says that only `logicAt` gives objects from another
  realm. Verify: `git grep -n 'Logic\.js' -- ':!openspec/changes' ':!CHANGELOG.md'` shows only
  the mentions kept on purpose (4.4).

  Done: unit passes. The grep shows the mentions kept on purpose, plus two new lines of the
  `ominous-release` skill that are about a base before the split (5.1): why `'*.js'` stays in
  the pathspecs, and that `logicAt` reads a tag in either layout.

## 6. Whole-change checks

- [x] 6.1 The equivalence check of D10 again, on the finished tree:
  `logicAt("8e630ee837d7c77ced0ce9096315ad79af33036c")` against `L`. Verify: no difference.
  Write the output under this task, for the Review brief.

  Command, on the finished tree (`Logic.js` removed, `L` imported natively from `logic/`):

  ```
  node --input-type=module -e '
  import { L as newL, logicAt } from "./tools/logic.mjs"
  const oldL = logicAt("8e630ee837d7c77ced0ce9096315ad79af33036c")
  const isRe = (x) => Object.prototype.toString.call(x) === "[object RegExp]"
  const text = (v) => JSON.stringify(v, (k, x) => typeof x === "function" || isRe(x) ? "<" + String(x) + ">" : x)
  const a = Object.keys(oldL).sort(), b = Object.keys(newL).sort(), diffs = []
  for (const n of a) if (!b.includes(n)) diffs.push("missing: " + n)
  for (const n of b) if (!a.includes(n)) diffs.push("extra: " + n)
  let fns = 0, vals = 0
  for (const n of a.filter((x) => b.includes(x))) {
    const o = oldL[n], v = newL[n]
    if (typeof o !== typeof v) diffs.push("kind: " + n)
    else if (typeof o === "function") { fns++; if (String(o) !== String(v)) diffs.push("text: " + n) }
    else { vals++; if (text(o) !== text(v)) diffs.push("value: " + n) }
  }
  console.log(JSON.stringify({ names: a.length, functions: fns, values: vals, diffs }))'
  ```

  Output: `{"names":241,"functions":175,"values":66,"diffs":[]}`.
- [x] 6.2 The gates:
  - `mise exec -- tests/run.sh --unit`;
  - `mise exec -- tests/run.sh --no-writes`;
  - `mise exec -- tools/lint.sh`.

  Then the full run with every live block, since every QML import changed: tell the user
  first, then `mise exec -- tests/run.sh --restart --refresh`. The script backs up and restores
  the user's files.

  Verify: everything passes, `tests/results.log` has a line without `only`, and `status` shows
  `holdSeconds` 0 and `demoSeconds` 0 afterwards.

  Done: `--unit` 1034/1034, `--no-writes` OK, lint clean; the full run printed `unit 1034/1034 |
  live 73/73 | OK`, its `tests/results.log` line has no `only`, and `status` showed
  `holdSeconds` 0 and `demoSeconds` 0 afterwards. The journal of that run has no
  `usedbeforedeclared` warning.

## 7. Review

- [x] 7.1 Code and security review of this change's diff (`git diff` plus untracked files), read
  against the proposal, the design, `docs/contributing/security.md` and the "Design" section of
  `docs/contributing/development.md`. The output of 6.1 goes into the brief as a settled fact
  (the command and its output). The reviewers then read the lines that did not move verbatim:
  - imports, exports and headers in `logic/`;
  - `tools/logic.mjs` and its tests;
  - the new invariants and the extended scans;
  - the rules and docs of group 5.

  How it runs:
  - Two reviewers in separate contexts start together, one for code and one for security, each
    with its re-check rounds. A blocker, or a fix that rewrites a large part, gets a fresh full
    round. No other code review of the same diff.
  - Fix what holds, and take decisions to the user.
  - Note here the outcome of every Design finding: fixed, closed by an argued exception, or
    decided by the user.

  Verify: neither verdict leaves a should-fix or a blocker, and `mise exec -- tests/run.sh
  --unit` passes after the fixes.

  Round 1:
  - security: 2 should-fix, 2 nits; code: ready, with 2 nits that are the two security
    should-fix. Both reviewers only read.
  - Fixed: `logic/` checks covered only `logic/*.mjs` while the rules name every file of
    `logic/` (a folder or a `.js` file there would ship unread); the name invariant read only
    `var` and `function`, so an `export const` clash would vanish from `L` unseen; the QML import
    check missed single quotes. Two new invariants (design D8, 5 and 6) and the wider QML regex,
    each proven by a deliberate break: a folder, a `.js` file, an import from `../tools/`, an
    `import(`, an `export const` and a single-quoted QML import each failed their test.
  - Not changed: comparing the names of `logicAt("HEAD")` with `L` (security nit) would fail
    whenever the working tree adds a name before its commit; the working-tree test of `logicFrom`
    already compares every name with `L`.
  - Design findings: none in this round (the two Design-adjacent findings were about checks, and
    were fixed).

  Re-check round: security, findings 1-3 resolved and 4 "not resolved; the reason holds", nothing
  new, verdict ready; code, both nits resolved, nothing new, verdict ready. Both reviewers only
  read (23 commands in all). `tests/run.sh --unit` 1036/1036 after the fixes.

## Workflow follow-up

- Archive the change after the Review group is ticked, on the user's explicit request.
- After archiving, read "When a release is worth it" in `.claude/skills/ominous-release/SKILL.md`.
