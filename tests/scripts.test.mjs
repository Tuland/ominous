// The tests that run a program: tests/live.sh --dry-run, and tools/logic.mjs reading Logic.js at a
// git revision. They create temporary folders, so tests/run.sh --no-writes skips this file.
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { spawnSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { L, read } from "./helpers.mjs"
import { logicAt, showAt } from "../tools/logic.mjs"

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

describe("tools/logic.mjs logicAt", () => {
  test("logicAt(HEAD) exposes the functions of HEAD's index, in a context of its own", () => {
    const old = logicAt("HEAD")
    // The index at the top of Logic.js at HEAD: `//   Section ..... name, name (CONSTANT)`.
    const names = [...showAt("HEAD", "Logic.js").matchAll(/^\/\/ {3}\S.*? \.{3,} (.*)$/gm)]
      .flatMap((m) => m[1].replace(/\([^)]*\)/g, "").split(",")).map((n) => n.trim()).filter(Boolean)
    assert.ok(names.includes("previewPayload"), "found the index")
    for (const name of names) assert.equal(typeof old[name], "function", name)
    assert.notEqual(old.previewPayload, L.previewPayload)
  })

  test("a refused revision throws before git runs", () => {
    for (const rev of ["", "-p", "HEAD:Logic.js", "HEAD\n"]) {
      assert.throws(() => logicAt(rev), /refused: it must not be empty/, JSON.stringify(rev))
    }
  })

  test("an unknown revision throws with git's reason", () => {
    assert.throws(() => logicAt("no-such-revision-here"), /git show no-such-revision-here:Logic\.js failed: .*(invalid object name|unknown revision|bad revision|does not exist)/i)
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
