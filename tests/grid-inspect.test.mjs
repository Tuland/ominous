// tools/grid-inspect.mjs: its commands as pure functions, then the script itself in a subprocess
// (arguments, exit codes, git, the stale check in a temporary copy of the repository).
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { execFileSync, spawnSync } from "node:child_process"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import assert from "node:assert/strict"
import { after, describe, test } from "node:test"
import { InspectError, diff, diffSince, find, loadTheme, palette, safe, show } from "../tools/grid-inspect.mjs"

const ROOT = fileURLToPath(new URL("../", import.meta.url))
const TOOL = ROOT + "tools/grid-inspect.mjs"
const rawOf = (name) => JSON.parse(readFileSync(ROOT + "themes/" + name + ".json", "utf8"))
const marine = loadTheme(rawOf("marine"))
const scratch = mkdtempSync(join(tmpdir(), "grid-inspect-"))
after(() => rmSync(scratch, { recursive: true, force: true }))

/**
 * Runs the tool as a script.
 *
 * @param {string[]} args Its arguments.
 * @param {string} [tool] The script, by default the checkout's.
 * @param {string} [cwd] The working directory.
 * @returns {{status: ?number, stdout: string, stderr: string}}
 */
const run = (args, tool = TOOL, cwd = ROOT, env = process.env) => spawnSync(process.execPath, [tool, ...args], { cwd, env, encoding: "utf8" })
// The environment without the GIT_ variables a git hook exports (the pre-push hook runs these
// tests): with GIT_DIR set, a git command in the temporary copy would write to the checkout.
const noGit = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")))

/**
 * Asserts that a call throws an InspectError with this status and a message matching re.
 *
 * @param {Function} fn The call.
 * @param {number} status The exit status.
 * @param {RegExp} re The message.
 */
const throwsWith = (fn, status, re) => assert.throws(fn, (e) => e instanceof InspectError && e.status === status && re.test(e.message))

/**
 * A small theme, 3x2, with the given palette and phase frames.
 *
 * @param {Object<string, string>} pal The palette.
 * @param {Object<string, string[][]>} frames Frames per phase.
 * @returns {*}
 */
const tiny = (pal, frames) => ({ palette: pal, phases: Object.fromEntries(Object.entries(frames).map(([p, f]) => [p, { frames: f }])) })

describe("grid-inspect: show", () => {
  test("a full frame: 40 numbered rows of exactly 40 letters", () => {
    const lines = show(marine, "relaxed", "0").split("\n")
    const rows = lines.slice(3)
    assert.equal(rows.length, 40)
    rows.forEach((l, r) => {
      assert.equal(l.slice(0, 5), String(r).padStart(3, " ") + "  ")
      assert.equal(l.slice(5), marine.phases.relaxed.frames[0][r])
      assert.equal(l.slice(5).length, 40)
    })
  })

  test("a crop, with its column numbers", () => {
    const lines = show(marine, "tense", "3", "28-30", "10-12").split("\n")
    assert.match(lines[0], /rows 28-30, cols 10-12/)
    assert.equal(lines[1].trim() + lines[2].trim(), "111012")
    assert.deepEqual(lines.slice(3).map((l) => l.slice(5)), [28, 29, 30].map((r) => marine.phases.tense.frames[3][r].slice(10, 13)))
  })

  test("bad numbers and phases are usage errors naming the valid range", () => {
    throwsWith(() => show(marine, "sleepy", "0"), 2, /unknown phase sleepy/)
    throwsWith(() => show(marine, "tense", "12"), 2, /from 0 to 11, not 12/)
    throwsWith(() => show(marine, "tense", "1.5"), 2, /whole number/)
    throwsWith(() => show(marine, "tense", "0", "30-20"), 2, /starts after it ends/)
    throwsWith(() => show(marine, "tense", "0", "0-40"), 2, /from 0 to 39/)
    throwsWith(() => show(marine, "tense", "0", null, "x"), 2, /range A-B/)
  })

  test("a phase with no frames in an otherwise valid sprite", () => {
    const t = loadTheme(tiny({ a: "#000000" }, { relaxed: [["aa"]] }))
    throwsWith(() => show(t, "angry", "0"), 2, /no frames in angry/)
  })
})

describe("grid-inspect: diff", () => {
  test("a frame against itself: 0 cells", () => {
    assert.match(diff(marine, "angry", "5", "5"), /^angry: frame 5 -> frame 5\n0 cells differ$/)
  })

  test("two different frames: each changed cell with its letters and values", () => {
    const [x, y] = [marine.phases.angry.frames[0], marine.phases.angry.frames[20]]
    const expected = []
    for (let r = 0; r < 40; r++) for (let c = 0; c < 40; c++) if (x[r][c] !== y[r][c]) expected.push([r, c])
    assert.ok(expected.length > 0)
    const lines = diff(marine, "angry", "0", "20").split("\n")
    assert.equal(lines[1], `${expected.length} cells differ`)
    const [r, c] = expected[0]
    assert.equal(lines[2], `${r},${c}: ${x[r][c]} (${marine.palette[x[r][c]]}) -> ${y[r][c]} (${marine.palette[y[r][c]]})`)
  })

  test("bands: one change in each, one in neither, last", () => {
    const t = loadTheme(tiny({ a: "#000000", b: "#ffffff" }, { relaxed: [["aaa", "aaa", "aaa"], ["baa", "aba", "aab"]] }))
    assert.equal(diff(t, "relaxed", "0", "1", "0-0,2-2"),
      "relaxed: frame 0 -> frame 1\n3 cells differ\nrows 0-0: 1\n0,0: a (#000000) -> b (#ffffff)\n" +
      "rows 2-2: 1\n2,2: a (#000000) -> b (#ffffff)\nin no band: 1\n1,1: a (#000000) -> b (#ffffff)")
    throwsWith(() => diff(t, "relaxed", "0", "1", "0-3"), 2, /from 0 to 2/)
  })

  test("frames of another size or phases of another frame count are not compared", () => {
    const small = loadTheme(tiny({ a: "#000000" }, { angry: [["aa", "aa"]] }))
    assert.match(diffSince(small, loadTheme(tiny({ a: "#000000" }, { angry: [["aaa", "aaa"]] })), "angry", "0", "v1"),
      /sizes differ: 2x2 and 3x2; not compared$/)
    const raw = rawOf("marine")
    raw.phases.tense.frames = raw.phases.angry.frames
    assert.match(diffSince(marine, loadTheme(raw), "tense", "0", "HEAD"), /frame counts differ: 12 at HEAD, 34 now; not compared$/)
    throwsWith(() => diffSince(marine, loadTheme(raw), "tense", "0", "HEAD", "9-3"), 2, /starts after it ends/)
  })

  test("a theme without a sprite is \"no sprite\"", () => {
    throwsWith(() => loadTheme(rawOf("classic")), 1, /^no sprite$/)
    throwsWith(() => loadTheme(tiny({ ab: "#000000" }, { relaxed: [["aa"]] })), 1, /^no sprite$/)
  })
})

describe("grid-inspect: find and palette", () => {
  test("one character is a letter: marine's #", () => {
    const out = find(marine, "#")
    assert.match(out, /^letter # \(#8e1f12\)\n\d+ cells in all/)
    assert.doesNotMatch(out, /^0 cells/m)
  })

  test("anything longer is a palette value as written", () => {
    const shiba = loadTheme(rawOf("shiba"))
    const letters = Object.keys(shiba.palette).filter((k) => shiba.palette[k] === "#1c1c3180")
    assert.ok(letters.length > 0)
    assert.match(find(shiba, "#1c1c3180"), new RegExp("^value #1c1c3180: letters " + letters.map((l) => "\\" + l).join(" ")))
    assert.match(find(marine, "transparent"), /^value transparent: letters \.\n[1-9]\d* cells in all/)
  })

  test("a letter in no frame: 0 cells, and a box for one that is there", () => {
    assert.equal(find(marine, "Z"), "letter Z (not in the palette)\n0 cells in all")
    const t = loadTheme(tiny({ a: "#000000", b: "#ffffff" }, { relaxed: [["aaa", "aba", "abb"]] }))
    assert.equal(find(t, "b"), "letter b (#ffffff)\n3 cells in all\nrelaxed 0: 3 cells, rows 1-2, cols 1-2\n  1,1 2,1 2,2")
  })

  test("columns count as the card reads a row: one UTF-16 unit per cell", () => {
    const t = loadTheme(tiny({ a: "#000000", b: "#ffffff" }, { relaxed: [["a\ud83d\ude00b"]] }))
    assert.match(find(t, "b"), /rows 0-0, cols 3-3/)
  })

  test("palette: one line per letter, counts that add up to every cell", () => {
    const lines = palette(marine).split("\n")
    const keys = Object.keys(marine.palette)
    assert.equal(lines[0], `${keys.length} letters`)
    const cells = { relaxed: 0, tense: 0, angry: 0 }
    for (const line of lines.slice(1, 1 + keys.length)) {
      const m = /relaxed (\d+), tense (\d+), angry (\d+)$/.exec(line)
      cells.relaxed += Number(m[1]); cells.tense += Number(m[2]); cells.angry += Number(m[3])
    }
    assert.deepEqual(cells, { relaxed: 1600, tense: 12 * 1600, angry: 34 * 1600 })
  })
})

describe("grid-inspect: untrusted text", () => {
  test("escape characters in a letter and in a value are printed escaped", () => {
    const t = loadTheme(tiny({ "\u001b": "\u001b[31m", a: "#000000" }, { relaxed: [["a\u001b"]] }))
    for (const out of [show(t, "relaxed", "0"), palette(t), find(t, "\u001b"), find(t, "\u001b[31m")]) {
      assert.doesNotMatch(out, /\u001b/)
      assert.match(out, /\\u001b/)
    }
    assert.equal(safe("ok \u0007"), "ok \\u0007")
  })

  test("palette values named like object properties are plain values", () => {
    const t = loadTheme(tiny({ a: "__proto__", b: "constructor", c: "toString" }, { relaxed: [["abc"]] }))
    assert.match(palette(t), /^a  __proto__  relaxed 1, tense 0, angry 0$/m)
  })

  test("a 40-cell row of printable letters stays 40 characters", () => {
    for (const line of show(marine, "angry", "33").split("\n").slice(3)) assert.equal(line.length, 45)
  })
})

describe("grid-inspect: the script", () => {
  test("no arguments: usage, exit 2", () => {
    const r = run([])
    assert.equal(r.status, 2)
    assert.match(r.stderr, /usage:/)
  })

  test("usage errors: exit 2 with the valid range, no stack trace", () => {
    for (const [args, message] of [
      [["show", "marine", "sleepy", "0"], /unknown phase sleepy: relaxed, tense or angry/],
      [["show", "marine", "tense", "99"], /frame must be a whole number from 0 to 11, not 99/],
      [["show", "marine", "tense", "0", "--rows", "9-3"], /rows range 9-3 starts after it ends \(valid: 0 to 39\)/],
      [["show", "marine", "tense", "0", "--cols", "0-40"], /cols must be a whole number from 0 to 39, not 40/],
      [["show", "marine", "tense", "x"], /frame must be a whole number from 0 to 11, not x/],
      [["show", "../x", "tense", "0"], /theme must be a shipped name or a path ending in \.json/],
      [["find", "marine"], /usage:/],
      [["show", "marine", "tense", "0", "--nope", "1"], /unknown option --nope/]]) {
      const r = run(args)
      assert.equal(r.status, 2, args.join(" "))
      assert.match(r.stderr, message, args.join(" "))
      assert.doesNotMatch(r.stderr, /\n\s+at /, args.join(" "))
    }
  })

  test("a refused revision: exit 2", () => {
    for (const rev of ["-p", "HEAD:Logic.js", "HEAD\u0007", ""]) {
      const r = run(["diff", "marine", "tense", "0", "--ref", rev])
      assert.equal(r.status, 2, JSON.stringify(rev))
    }
    assert.equal(run(["diff", ROOT + "themes/marine.json", "tense", "0", "--ref", "HEAD"]).status, 2)
  })

  test("a revision that does not exist: exit 1 with git's message", () => {
    const r = run(["diff", "marine", "tense", "0", "--ref", "no-such-revision"])
    assert.equal(r.status, 1)
    assert.match(r.stderr, /git show no-such-revision:themes\/marine\.json failed: fatal:/)
  })

  test("the theme at HEAD, read by git show, is the committed blob", () => {
    const blob = loadTheme(JSON.parse(execFileSync("git", ["show", "HEAD:themes/marine.json"], { cwd: ROOT, encoding: "utf8" })))
    assert.match(diffSince(blob, blob, "angry", "7", "HEAD"), /^angry: frame 7 at HEAD -> now\n0 cells differ$/)
    // The script compares the blob with the working tree's file: the same text as the pure
    // function on those two, whatever the working tree holds.
    const r = run(["diff", "marine", "angry", "7", "--ref", "HEAD"])
    assert.equal(r.status, 0)
    assert.equal(r.stdout, diffSince(blob, marine, "angry", "7", "HEAD") + "\n")
  })

  test("no sprite: exit 1, for classic and for a user theme the card drops", () => {
    assert.equal(run(["show", "classic", "relaxed", "0"]).status, 1)
    const file = join(scratch, "dropped.json")
    writeFileSync(file, JSON.stringify(tiny({ a: "#000000" }, { relaxed: [["aa", "a"]] })))
    const r = run(["show", file, "relaxed", "0"])
    assert.equal(r.status, 1)
    assert.match(r.stderr, /no sprite/)
  })

  test("git reads the tool's own repository, whatever GIT_DIR a hook exports", () => {
    const r = run(["diff", "marine", "relaxed", "0"], TOOL, scratch, { ...process.env, GIT_DIR: join(scratch, "no-such-repo"), GIT_WORK_TREE: scratch })
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /^relaxed: frame 0 at HEAD -> now\n0 cells differ/)
  })

  test("a path with #, ? or % is a file name, not part of a URL", () => {
    for (const name of ["a#b.json", "a?b.json", "100%.json"]) {
      cpSync(ROOT + "themes/marine.json", join(scratch, name))
      const r = run(["show", name, "relaxed", "0"], TOOL, scratch)
      assert.equal(r.status, 0, name + ": " + r.stderr)
    }
    const r = run(["show", "http://example.com/a.json", "relaxed", "0"], TOOL, scratch)
    assert.equal(r.status, 1)
    assert.doesNotMatch(r.stderr, /\n\s+at /)
  })

  test("the same output from another working directory", () => {
    const here = run(["show", "marine", "relaxed", "0"]), there = run(["show", "marine", "relaxed", "0"], TOOL, scratch)
    assert.equal(here.status, 0)
    assert.equal(there.stdout, here.stdout)
  })

  test("in a copy of the repository: frames not compared exit 0, and the stale check warns", () => {
    const copy = join(scratch, "repo")
    for (const p of ["Logic.js", "tools/grid-inspect.mjs", "tools/draw-themes.py", "tools/art", "themes"]) cpSync(ROOT + p, join(copy, p), { recursive: true })
    const git = (...args) => execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { cwd: copy, env: noGit, encoding: "utf8" })
    git("init", "-q")
    git("add", ".")
    git("commit", "-q", "-m", "copy")
    const tool = join(copy, "tools/grid-inspect.mjs")
    assert.equal(run(["show", "marine", "relaxed", "0"], tool, copy).stderr, "")

    const raw = JSON.parse(readFileSync(join(copy, "themes/marine.json"), "utf8"))
    raw.phases.tense.frames = raw.phases.tense.frames.slice(0, 5)
    writeFileSync(join(copy, "themes/marine.json"), JSON.stringify(raw))
    const counted = run(["diff", "marine", "tense", "0"], tool, copy)
    assert.equal(counted.status, 0)
    assert.match(counted.stdout, /frame counts differ: 12 at HEAD, 5 now; not compared/)
    assert.match(counted.stderr, /warning: tools\/draw-themes\.py --check did not pass/)

    const grid = join(copy, "tools/art/marine/relaxed.txt")
    const text = readFileSync(grid, "utf8")
    writeFileSync(grid, (text[0] === "." ? "#" : ".") + text.slice(1))
    git("checkout", "-q", "themes/marine.json")
    for (const theme of ["marine", join(copy, "themes/marine.json")]) {
      const r = run(["show", theme, "relaxed", "0"], tool, copy)
      assert.equal(r.status, 0, theme)
      assert.match(r.stderr, /warning: tools\/draw-themes\.py --check did not pass[\s\S]*marine/, theme)
    }
    const user = join(scratch, "user.json")
    cpSync(join(copy, "themes/marine.json"), user)
    assert.equal(run(["show", user, "relaxed", "0"], tool, copy).stderr, "")
  })
})

describe("grid-inspect: read only", () => {
  test("its imports are only what reading needs", () => {
    const imports = [...readFileSync(TOOL, "utf8").matchAll(/^import (.+) from "([^"]+)"$/gm)].map((m) => m[2] + " " + m[1])
    assert.deepEqual(imports.sort(), ["node:child_process { execFileSync }", "node:fs { readFileSync }", "node:path { resolve }",
                                      "node:url { fileURLToPath, pathToFileURL }", "node:vm vm"])
  })

  test("the checkout's git status does not change", () => {
    const status = () => execFileSync("git", ["status", "--porcelain"], { cwd: ROOT, encoding: "utf8" })
    const before = status()
    for (const args of [["show", "boss", "angry", "3"], ["diff", "boss", "angry", "1", "2"], ["diff", "shiba", "tense", "4"],
                        ["find", "shiba", "transparent"], ["palette", "boss"]]) assert.equal(run(args).status, 0, args.join(" "))
    assert.equal(status(), before)
  })
})
