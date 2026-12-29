# Tasks

## 1. Helpers by subject

- [x] 1.1 Create `logic/links.mjs` with the names of design, decision 1, moved without touching
  their bodies, a header comment, and its line in `logic/index.mjs`; the modules that use them
  import from it. Verify: `mise exec -- tests/run.sh --unit` and `mise exec -- tools/lint.sh` pass.
- [x] 1.2 The same for `logic/dates.mjs` (`isDateMs`, `pad2`, `localDay`), and `inlineJson` moves
  to `logic/values.mjs`. Verify: as 1.1.
- [x] 1.3 Bring the docs that name the modules in line: the Layout table of
  `docs/contributing/development.md`, the header of `logic/values.mjs`, the module list in
  `logic/index.mjs`, and `patterns.md` of the `ominous-design` skill (`hostOf`). Verify: a search
  for each moved name beside its old file, archives excluded, finds nothing.

## 2. One place per rule

- [x] 2.1 Add `unique` with a unit test (order of first appearance, empty list) and use it in the
  six places of decision 2, `links.mjs` included. Verify: the test fails when `unique` returns its
  input unchanged; the unit tests pass.
- [x] 2.2 Add `commandText` with a unit test (spaces, empty, null, undefined) and use it in the
  nine functions of decision 3; `setCommand` stays as it is. Verify: the test fails when the trim
  is taken out; the unit tests pass.
- [x] 2.3 Add `CONFIG_PATH` and `STATE_DIR` and read them in `Service.qml`, `Alert.qml` and
  `BarWidget.qml`. One test pins the two values and the four QML lines, and reads the two lines of
  `tests/live.sh` against the constants (decision 4). Verify: the test fails with a path written
  back by hand, with the `/` missing in one QML line, and with another path in `tests/live.sh`;
  the lint passes.
- [x] 2.4 `parseThemeText` uses `parseCappedJson`; `DEMO_REFUSED` and `demoRefuses` are removed,
  their tests ask `commandRefusal`, and the security map names it. Verify: the pinned list of
  refused commands is unchanged in the test; the unit tests pass.
- [x] 2.5 Run the comparison of decision 7, with its table of inputs. Verify: no difference beyond
  the names and functions it lists, no different result, and both breaks reported when it runs
  against the broken copy; write the commands and their output here.

  Command, from the repository root: `node compare.mjs "$PWD" "$PWD/logic/index.mjs"`, with this
  `compare.mjs`:

  ```js
  // node compare.mjs <repository> <index.mjs of the new logic>
  import { pathToFileURL } from "node:url"
  const { logicAt, showAt } = await import(pathToFileURL(process.argv[2] + "/tools/logic.mjs"))
  const old = logicAt("c6de60e"), now = await import(pathToFileURL(process.argv[3]))
  const CHANGED = ["reconcileBag", "joinServicesRemoved", "joinHostsRemoved", "joinHostsAdded", "icsNumbers", "holdCommand",
    "demoCommand", "previewPayload", "themeCommand", "nextCommand", "excludeCommand", "defaultsCommand", "resetCommand", "modeCommand", "parseThemeText"]
  const isRe = (x) => Object.prototype.toString.call(x) === "[object RegExp]"
  const text = (v) => JSON.stringify(v, (k, x) => typeof x === "function" || isRe(x) ? "<" + String(x) + ">" : x === undefined ? "<undefined>" : x)
  const a = Object.keys(old), b = Object.keys(now), diffs = []
  const removed = a.filter((n) => !b.includes(n)).sort(), added = b.filter((n) => !a.includes(n)).sort()
  const texts = a.filter((n) => b.includes(n) && typeof old[n] === "function" && String(old[n]) !== String(now[n])).sort()
  for (const n of a.filter((x) => b.includes(x) && typeof old[x] !== "function")) if (text(old[n]) !== text(now[n])) diffs.push("value: " + n)
  if (text(texts) !== text([...CHANGED].sort())) diffs.push("function texts: " + texts)

  const seeded = (seed) => () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648 }
  const calls = Object.fromEntries(CHANGED.map((n) => [n, 0]))
  /** Calls a function of both sides; `args` builds fresh arguments from the side's own logic. */
  const same = (name, args) => {
    calls[name]++
    const run = (L) => { try { return text(L[name](...args(L))) } catch (e) { return "threw " + e.message } }
    const x = run(old), y = run(now)
    if (x !== y) diffs.push("result: " + name + " " + text(args(now)).slice(0, 120) + "\n  old " + x.slice(0, 160) + "\n  new " + y.slice(0, 160))
  }
  const NOW = new Date(2026, 11, 29, 10, 0).getTime(), catalog = ["boss", "classic", "marine", "shiba"]
  const spaced = (list) => [...list.flatMap((t) => [t, "  " + t + "  ", "\t" + t + "\n"]), "", "   ", null, undefined, "nope", "__proto__"]
  for (const s of spaced(["0", "1", "30", "60", "61", "1.5"])) same("holdCommand", () => [s, NOW])
  for (const s of spaced([...Object.keys(now.DEMO_SCENES).map((x) => x + " 30"), "0", "basic 0", "basic  61", "basic"])) same("demoCommand", () => [s])
  for (const s of spaced(["relaxed", "tense playful", "angry professional Quarterly planning", "relaxed  two  spaces"])) same("previewPayload", () => [s, NOW])
  for (const s of spaced(["marine", "marine playful", "classic professional", "shuffle", "shuffle professional", "reset", "reset playful", "a b c"]))
    for (const mode of ["playful", "professional"]) same("themeCommand", () => [s, { playful: "boss" }, [...catalog], mode])
  for (const s of spaced(["leadSeconds", "dim", "all", "joinHosts"])) same("resetCommand", () => [s, { leadSeconds: 30, dim: null }])
  for (const s of spaced(["professional", "playful"])) same("modeCommand", () => [s])
  for (const s of spaced(["boss", "marine", "shiba", "classic"]))
    for (const [pinned, exclude] of [["", []], ["boss", []], ["", ["boss"]], ["marine", ["boss", "shiba"]]])
      for (const playful of ["shuffle", "daily", "marine"]) {
        const ctx = (L) => ({ state: L.withState(L.parseServiceState(""), { pinned, exclude: [...exclude] }), catalog, professional: "classic", playful, next: "marine" })
        for (const verb of ["next", "pin"]) same("nextCommand", (L) => [verb, s, ctx(L)])
        for (const verb of ["exclude", "include", "excluded"]) same("excludeCommand", (L) => [verb, s, ctx(L)])
      }
  for (const s of spaced(["latest", "1", "2", "3"]))
    for (const verb of ["defaults", "adopt"]) for (const epoch of [null, 1, 2])
      same("defaultsCommand", (L) => [verb, s, { state: L.withState(L.parseServiceState(""), { epoch }), setKeys: [], savedMode: false, savedThemes: {} }])

  const svc = (L, n) => L.menuValue("service", n), host = (L, h) => L.menuValue("host", h)
  const configs = [(L) => L.defaultsFor(L.LATEST_EPOCH),
    (L) => ({ ...L.defaultsFor(L.LATEST_EPOCH), joinServicesRemove: ["Zoom", "Zoom", "Gone", "Gone"], joinHostsRemove: ["zoom.us", "zoom.us", "own.example.com"], joinHostsAdd: ["own.example.com", "own.example.com"] }),
    () => ({ joinHosts: ["meet.google.com", "own.example.com", "own.example.com"], joinServicesRemove: ["Teams", "Teams"], joinHostsAdd: [], joinHostsRemove: ["zoom.us", "x.example.com", "x.example.com"] }),
    () => ({})]
  const ticks = [() => [], (L, c) => L.joinChoices(c).ticked, (L, c) => L.joinChoices(c).options.map((o) => o.value),
    (L) => [svc(L, "Meet"), host(L, "own.example.com"), host(L, "own.example.com"), host(L, "new.example.com"), host(L, "new.example.com"), host(L, "zoom.us")]]
  for (const cfg of configs) for (const on of ticks) {
    same("joinServicesRemoved", (L) => [[...on(L, cfg(L))], cfg(L)])
    same("joinHostsRemoved", (L) => [[...on(L, cfg(L))], cfg(L)])
    for (const gone of [[], ["Meet"], ["Zoom", "Teams"]]) same("joinHostsAdded", (L) => [[...on(L, cfg(L))], cfg(L), [...gone]])
  }
  for (const bag of [["boss", "marine", "boss"], ["gone", "shiba", "gone"], [], ["marine"], ["shiba", "shiba", "shiba"]])
    for (const round of [[], ["boss"], ["boss", "marine", "shiba"]]) for (const pool of [["boss", "marine", "shiba"], ["marine"], []])
      for (const seed of [1, 7, 42]) same("reconcileBag", (L) => [L.withState(L.parseServiceState(""), { last: "shiba", bag: [...bag], round: [...round] }), [...pool], seeded(seed)])
  for (const v of ["1", "1,2,1,3,2", "-1,1,-1", "0", "32", "x,1", "", "1,", "+5,5", Array(600).fill("1").join(",")])
    for (const signed of [true, false]) same("icsNumbers", () => [v, 31, signed])
  const theme = (n) => showAt("c6de60e", "themes/" + n + ".json"), cap = old.MAX_THEME_CHARS, small = '{"progress":true}'
  for (const t of [theme("marine"), theme("classic"), small, '{"emoji":"🐕"}', "{broken", "null", "7", "[]", '"x"', "", small + " ".repeat(cap - small.length), small + " ".repeat(cap - small.length + 1)])
    same("parseThemeText", () => [t])

  console.log(JSON.stringify({ names: b.length, added, removed, changedTexts: texts.length, calls: Object.values(calls).reduce((x, y) => x + y), uncalled: CHANGED.filter((n) => !calls[n]), diffs: diffs.length }))
  for (const d of diffs.slice(0, 6)) console.log(d)
  console.log("functions with a different result: " + [...new Set(diffs.filter((d) => d.startsWith("result")).map((d) => d.split(" ")[1]))].join(", "))
  ```

  Output on the working tree:

  ```
  {"names":445,"added":["CONFIG_PATH","STATE_DIR","commandText","unique"],"removed":["DEMO_REFUSED","demoRefuses"],"changedTexts":15,"calls":1600,"uncalled":[],"diffs":0}
  ```

  Output on a copy of `logic/` where `unique` returns `list.slice()` and `commandText` does not
  trim: `"diffs":438`, in `JOIN_SERVICE_NAMES`, `CONFIG_FIELDS` and the results of 13 of the 15
  functions. The other two do not depend on the two breaks: `themeCommand` also drops the empty
  words, and `parseThemeText` calls neither helper.

## 3. The "Design" page

- [x] 3.1 Move the section to `docs/contributing/design.md`, headings one level up, and leave one
  pointer line in `development.md`. Verify: the text of the page and of the old section
  (`git show c6de60e:docs/contributing/development.md`) are equal once the heading marks are
  dropped; write the command and its output here.

  Command and output:

  ```
  diff <(git show c6de60e:docs/contributing/development.md | sed -n '/^## Design$/,/^## Security$/p' \
         | sed '$d' | sed 's/^#* //' | sed -e :a -e '/^\n*$/{$d;N;ba' -e '}') \
       <(sed 's/^#* //' docs/contributing/design.md) && echo "same text"
  same text
  ```

- [x] 3.2 Update every pointer of decision 6. Verify: a search for `"Design" section of` followed
  by `development.md`, `development.md", "Design"`, `development.md, "Design"`, `its "Design"
  section` and `(#design)`, line breaks folded, `openspec/changes/` excluded, finds nothing (short
  mentions such as "Design, Complexity" stay); `tests/docs.test.mjs` passes, with its five homes on
  the new page.

## 4. The manifest's description

- [x] 4.1 Write the text of the proposal in both descriptions of `manifest.json`, and make
  `tests/packaging.test.mjs` ask for every word of the spec and for the two descriptions to be
  equal. Verify: the test fails without each of "Google Calendar", "iCloud" and "CalDAV", one at a
  time, and fails when the two texts differ; then it passes.

## 5. The `ominous-refactor` skill

- [x] 5.1 Steps 2 and 3: one reader in a separate context instead of two, merged with the
  author's own findings. Done before this change was opened. Verify: the skill names one reader in
  both steps.

## 6. Whole-change checks

- [x] 6.1 `mise exec -- tests/run.sh --unit` and `mise exec -- tools/lint.sh` pass on the finished
  diff, and `openspec validate tidy-helpers --strict` passes.
- [x] 6.2 After telling the user, `mise exec -- tests/run.sh --live --restart --only status,mode`
  passes on the running shell. Verify: the output of `omarchy-shell ominous config` and the mode in
  `status`, taken before the first restart with the new code and again after the run, are equal, so
  the same files are read; `status` shows `holdSeconds` 0 and `demoSeconds` 0.

  Done: unit 1401/1401, lint clean; live `--only status,mode` 12/12 after a restart (ready after
  5.1 s); the printed config and the mode equal before and after, `holdSeconds` 0, `demoSeconds` 0.

## 7. Review

- [x] 7.1 Review of the change's own diff, read against its proposal, specs and design, against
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

  Outcome: security, no finding. Code, no blocker and no should-fix; two nits. "Design below" in
  the three skill files read as a place in the same file: fixed ("from here on").
  `parseThemeText` no longer throws on null or undefined: left, as its one caller always passes a
  string and decision 7 compares strings. No Design finding.

## Workflow follow-up

- Archive the change after the Review group is ticked, on the user's explicit request.
- After archiving, read "When a release is worth it" in `.claude/skills/ominous-release/SKILL.md`.
