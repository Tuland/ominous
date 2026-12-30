// The tests that run a program: tests/live.sh --dry-run, the picture scripts out of English, and
// tools/logic.mjs reading the logic at a git revision. They create temporary folders, so
// tests/run.sh --no-writes skips this file.
import assert from "node:assert/strict"
import { after, describe, test } from "node:test"
import { spawnSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { L, read } from "./helpers.mjs"
import { logicAt, logicFrom } from "../tools/logic.mjs"

const ROOT = new URL("..", import.meta.url).pathname
/** tests/live.sh's blocks, in the order they run. */
const BLOCKS = read("tests/live.sh").match(/^BLOCKS=\(([^)]*)\)$/m)[1].split(" ")

/**
 * Runs tests/live.sh --dry-run with these options, under a fresh HOME and an empty TMPDIR.
 * @param {string[]} args the options after --dry-run
 * @param {(home: string) => void} [prepare] sets up files in HOME first
 * @returns {{status: number|null, out: string, err: string, plan: Object<string,string>, tmpLeft: string[]}}
 */
function dryRun(args, prepare) {
  const dir = mkdtempSync(join(tmpdir(), "ominous-dry-"))
  const home = join(dir, "home"), tmp = join(dir, "tmp")
  mkdirSync(home); mkdirSync(tmp)
  try {
    if (prepare) prepare(home)
    const r = spawnSync("bash", [join(ROOT, "tests/live.sh"), "--dry-run", ...args],
                        { encoding: "utf8", env: { PATH: process.env.PATH, HOME: home, TMPDIR: tmp } })
    const plan = {}
    for (const line of r.stdout.split("\n")) {
      const m = line.match(/^(blocks|afterwards checks|user files backed up and restored): (.*)$/)
      if (m) plan[m[1]] = m[2]
      for (const g of line.matchAll(/(refresh|keys|restart): (on \([^)]*\)|off|yes|no)/g)) plan[g[1]] = g[2]
    }
    return { status: r.status, out: r.stdout, err: r.stderr, plan, tmpLeft: readdirSync(tmp) }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

describe("tests/live.sh --dry-run", () => {
  test("no option lists every block but refresh and keys, in order", () => {
    const r = dryRun([])
    assert.equal(r.status, 0, r.err)
    assert.equal(r.plan.blocks, BLOCKS.filter((b) => b !== "refresh" && b !== "keys").join(", "))
    assert.deepEqual([r.plan.refresh, r.plan.keys, r.plan.restart], ["off", "off", "no"])
    assert.equal(r.plan["afterwards checks"], "always")
  })

  test("naming refresh in --only turns it on, with that reason", () => {
    const r = dryRun(["--only", "preview,refresh"])
    assert.equal(r.plan.blocks, "preview, refresh")
    assert.equal(r.plan.refresh, "on (named in --only)")
    assert.equal(r.plan.keys, "off")
  })

  test("--keys and --refresh turn their block on by flag", () => {
    const r = dryRun(["--keys", "--refresh"])
    assert.equal(r.plan.blocks, BLOCKS.join(", "))
    assert.deepEqual([r.plan.refresh, r.plan.keys], ["on (flag)", "on (flag)"])
  })

  test("a flag with an --only list that does not name its block leaves it off", () => {
    for (const flag of ["--refresh", "--keys"]) {
      const r = dryRun([flag, "--only", "preview"])
      assert.equal(r.plan.blocks, "preview", flag)
      assert.deepEqual([r.plan.refresh, r.plan.keys], ["off", "off"], flag)
    }
  })

  test("--restart is reported, not done", () => {
    assert.equal(dryRun(["--restart", "--only", "status"]).plan.restart, "yes")
  })

  test("the user files are BACKUP_NAMES, with ominous.json only when neither it nor its .bak is a link", () => {
    const base = "state.json, themes.json, service.json, overrides.json, marine.json"
    assert.equal(dryRun([]).plan["user files backed up and restored"], base + ", ominous.json, ominous.json.bak")
    const linked = dryRun([], (home) => {
      mkdirSync(join(home, ".config/omarchy"), { recursive: true })
      symlinkSync("/nonexistent", join(home, ".config/omarchy/ominous.json.bak"))
    })
    assert.equal(linked.plan["user files backed up and restored"], base)
  })

  test("an unknown block is a usage error, before the plan", () => {
    const r = dryRun(["--only", "preview,nope"])
    assert.equal(r.status, 2)
    assert.equal(r.out, "")
    assert.match(r.err, /^usage: /)
  })

  test("it creates no backup folder", () => {
    for (const args of [[], ["--keys", "--refresh", "--restart"]]) assert.deepEqual(dryRun(args).tmpLeft, [])
  })
})

/** The last commit with Logic.js, before the logic was split into logic/. */
const PRE_SPLIT = "8e630ee837d7c77ced0ce9096315ad79af33036c"
/** Whether this checkout holds it: the GitHub checkout is shallow and holds only HEAD. */
const HAS_PRE_SPLIT = spawnSync("git", ["cat-file", "-e", PRE_SPLIT + "^{commit}"], {
  cwd: ROOT, env: Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")))
}).status === 0

describe("tools/logic.mjs logicAt", () => {
  test("the working tree's modules, joined the way logicAt reads a revision, match L", () => {
    const joined = logicFrom((path) => read(path))
    // Functions and regular expressions inside a value compare by their source text.
    const text = (v) => JSON.stringify(v, (k, x) => typeof x === "function" || Object.prototype.toString.call(x) === "[object RegExp]" ? String(x) : x)
    assert.deepEqual(Object.keys(joined).sort(), Object.keys(L).sort())
    for (const name of Object.keys(L)) {
      if (typeof L[name] === "function") assert.equal(String(joined[name]), String(L[name]), name)
      else assert.equal(text(joined[name]), text(L[name]), name)
    }
    assert.notEqual(joined.previewPayload, L.previewPayload)
  })

  test("logicAt(HEAD) gives the functions in a context of its own", () => {
    const old = logicAt("HEAD")
    assert.equal(typeof old.previewPayload, "function")
    assert.notEqual(old.previewPayload, L.previewPayload)
  })

  test("a revision before the split loads Logic.js", { skip: !HAS_PRE_SPLIT && "the checkout does not hold " + PRE_SPLIT }, () => {
    const old = logicAt(PRE_SPLIT)
    assert.equal(typeof old.previewPayload, "function")
    assert.ok(Array.isArray(old.AGENDA_COMMAND), "AGENDA_COMMAND")
  })

  test("a refused revision throws before git runs", () => {
    for (const rev of ["", "-p", "HEAD:Logic.js", "HEAD\n"]) {
      assert.throws(() => logicAt(rev), /refused: it must not be empty/, JSON.stringify(rev))
    }
  })

  test("an unknown revision throws with git's reason", () => {
    assert.throws(() => logicAt("no-such-revision-here"), /git show no-such-revision-here:logic\/index\.mjs failed: .*(invalid object name|unknown revision|bad revision)/i)
  })

  test("it reads this repository, whatever GIT_DIR and GIT_WORK_TREE say", () => {
    const dir = mkdtempSync(join(tmpdir(), "ominous-git-"))
    const saved = { dir: process.env.GIT_DIR, tree: process.env.GIT_WORK_TREE }
    try {
      process.env.GIT_DIR = join(dir, "no-such-repo"); process.env.GIT_WORK_TREE = dir
      assert.equal(typeof logicAt("HEAD").previewPayload, "function")
    } finally {
      for (const [k, v] of [["GIT_DIR", saved.dir], ["GIT_WORK_TREE", saved.tree]]) {
        if (v === undefined) delete process.env[k]; else process.env[k] = v
      }
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe("the pictures are made in English only", () => {
  const dir = mkdtempSync(join(tmpdir(), "ominous-english-"))
  after(() => rmSync(dir, { recursive: true, force: true }))
  const REAL = !spawnSync("omarchy", ["language"]).error

  /** A program of our own named `name`, first in PATH. */
  const stub = (name, body) => writeFileSync(join(dir, name), "#!/bin/sh\n" + body + "\n", { mode: 0o755 })
  const run = (command, env) => spawnSync("bash", command, { cwd: ROOT, encoding: "utf8", env: { ...process.env, ...env } })

  /** What need_english answers with a language file that holds this text (null for no file). */
  const need = (text) => {
    const file = join(dir, "language")
    rmSync(file, { force: true })
    if (text !== null) writeFileSync(file, text)
    return run(["-c", "source tools/capture.sh; need_english; echo went on"], { OMARCHY_LANGUAGE_FILE: file })
  }

  test("no file, an unknown code and en go on; it stops and says why", { skip: !REAL && "no omarchy command here" }, () => {
    for (const text of [null, "xx\n", "", "en\n"]) assert.deepEqual([need(text).status, need(text).stdout], [0, "went on\n"], JSON.stringify(text))
    const it = need("it\n")
    assert.deepEqual([it.status, it.stdout], [1, ""])
    assert.match(it.stderr, /in English \(now: it\)/)
  })

  test("without Omarchy's command the language is unknown: stop", () => {
    stub("omarchy", "exit 127")
    const r = run(["-c", "source tools/capture.sh; need_english; echo went on"], { PATH: dir + ":" + process.env.PATH })
    assert.deepEqual([r.status, r.stdout], [1, ""])
    assert.match(r.stderr, /now: unknown/)
  })

  for (const script of [["tools/make-preview.sh"], ["tools/make-doc-images.sh", "cards"], ["tools/make-doc-images.sh", "panels"]])
    test(script.join(" ") + " in Italian holds no alert and writes nothing", () => {
      const called = join(dir, "called")
      stub("omarchy", "echo it")
      stub("omarchy-shell", "echo \"$@\" >> " + called)
      const pictures = () => ["preview.png", "docs/images/card-playful.png", "docs/images/panel-basic.png"].map((f) => statSync(join(ROOT, f)).mtimeMs)
      const before = pictures()
      const r = run(script, { PATH: dir + ":" + process.env.PATH })
      assert.equal(r.status, 1, r.stdout + r.stderr)
      assert.match(r.stderr, /in English \(now: it\)/)
      assert.ok(!existsSync(called), "the shell was not asked for anything")
      assert.deepEqual(pictures(), before)
    })
})
