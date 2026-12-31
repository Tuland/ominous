// The tools' copies of the plugin's values: tools/capture.sh against logic/ and Alert.qml, the
// sample notices of tools/still-payload.mjs against NOTICE_KINDS, the blocks of tests/live.sh, and
// the test files tests/run.sh --no-writes skips.
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { existsSync, readdirSync } from "node:fs"
import { L, TEXTS, plain, read } from "./helpers.mjs"

/** A shell variable's value as tools/capture.sh assigns it (`NAME=value` at the start of a line). */
const captureValue = (name) => (read("tools/capture.sh").match(new RegExp("^" + name + "=(\\S+)$", "m")) || [])[1]

describe("tools/capture.sh", () => {
  test("CAPTURE_HOLD_SECONDS is the longest hold the plugin takes", () => {
    assert.equal(Number(captureValue("CAPTURE_HOLD_SECONDS")), L.HOLD_MAX_SECONDS)
  })

  test("ALERT_LAYER is the card's layer namespace in Alert.qml", () => {
    const qml = read("Alert.qml").match(/^\s*WlrLayershell\.namespace:\s*"([^"]+)"/m)
    assert.ok(qml, "Alert.qml declares WlrLayershell.namespace")
    assert.equal(captureValue("ALERT_LAYER"), qml[1])
  })

  test("the scripts that source it write neither the hold nor the namespace", () => {
    const sourcing = ["tools/shoot-card.sh", "tools/shoot-panel.sh", "tools/make-preview.sh", "tools/make-doc-images.sh", "tests/theme-check.sh"]
    const hold = "ominous hold " + captureValue("CAPTURE_HOLD_SECONDS"), layer = captureValue("ALERT_LAYER")
    for (const file of sourcing) {
      const text = read(file)
      assert.match(text, /^source .*capture\.sh"?$/m, file + " sources tools/capture.sh")
      assert.ok(!text.includes(hold), file + " writes `" + hold + "`: use hold_alerts or can_hold")
      assert.ok(!text.includes(layer), file + " writes " + layer + ": use ALERT_LAYER")
    }
  })
})

describe("tools/still-payload.mjs", async () => {
  const { STILL_NOTICES, stillPayload } = await import("../tools/still-payload.mjs")
  const args = { mode: "playful", phase: "tense", themeFile: "themes/marine.json", title: "t", link: "https://meet.google.com/x", frame: 0 }

  test("one sample notice for each kind of NOTICE_KINDS", () => {
    assert.deepEqual(Object.keys(STILL_NOTICES), plain(L.NOTICE_KINDS))
  })

  test("each sample survives normalizeNotice unchanged", () => {
    for (const [kind, n] of Object.entries(STILL_NOTICES)) assert.deepEqual(plain(L.normalizeNotice(n)), n, kind)
  })

  test("a closing sample carries no link, any other keeps it", () => {
    for (const [kind, n] of Object.entries(STILL_NOTICES)) {
      const { payload } = stillPayload({ ...args, notice: kind })
      assert.equal(payload.url, n.closeInSeconds > 0 ? "" : args.link, kind)
    }
    assert.ok(Object.values(STILL_NOTICES).some((n) => n.closeInSeconds > 0), "some sample closes")
    assert.equal(stillPayload({ ...args, notice: "" }).payload.url, args.link)
  })

  test("the card and the character's line are in the language asked for, English without one", () => {
    const shot = (language) => stillPayload({ ...args, notice: "", language })
    const line = (r) => r.payload.themes.playful.phases.tense.caption
    assert.deepEqual(["it", undefined, "fi"].map((language) => shot(language).payload.language), ["it", "en", "fi"])
    assert.deepEqual(["it", undefined, "fi"].map((language) => line(shot(language))), ["In arrivo!", TEXTS["theme.marine.tense"], TEXTS["theme.marine.tense"]])
    for (const language of ["reference", "../it", ""]) assert.match(shot(language).error, /^language must be a code/, language)
  })

  test("each phase is held as preview holds it", () => {
    for (const phase of L.PHASES) {
      const { payload } = stillPayload({ ...args, phase, notice: "" })
      const { overrides } = L.previewPayload(L.previewCommand(phase, []), 0)
      assert.deepEqual([payload.leadSeconds, payload.tenseSeconds], [overrides.leadSeconds ?? 60, overrides.tenseSeconds ?? 15], phase)
    }
  })
})

describe("tests/live.sh --only", () => {
  test("BLOCKS names every block the script starts, in the order they run, and no other", () => {
    const text = read("tests/live.sh")
    const listed = (text.match(/^BLOCKS=\(([^)]*)\)$/m) || [])[1]
    assert.ok(listed, "tests/live.sh declares BLOCKS=(...)")
    // `block ""` starts `afterwards`, which always runs and is no block of --only.
    const started = [...text.matchAll(/^block "([^"]*)"$/gm)].map((m) => m[1]).filter((b) => b !== "")
    assert.deepEqual(started, listed.trim().split(/\s+/))
  })
})

/** The node:fs functions that write: a name with one of these prefixes, or createWriteStream. */
const FS_WRITE = /^(write|append|mkdir|mkdtemp|rm|unlink|rename|copyFile|cp|symlink|link|chmod|chown|truncate|utimes)|^createWriteStream$/

/**
 * Whether a test file's imports let it write or run a program: node:child_process, a write
 * function of node:fs, a default or namespace import of node:fs, or anything from node:fs/promises.
 * @param {string} text the test file's source
 * @returns {boolean}
 */
function importsWrites(text) {
  for (const m of text.matchAll(/^import\s+(\{[^}]*\}|[^{}\n]+?)\s+from\s+["'](?:node:)?(fs\/promises|fs|child_process)["']/gm)) {
    const [, what, mod] = m
    if (mod !== "fs") return true
    const named = what.match(/^\{([\s\S]*)\}$/)
    if (!named) return true
    if (named[1].split(",").map((n) => n.trim().split(/\s+as\s+/)[0]).some((n) => FS_WRITE.test(n))) return true
  }
  return false
}

describe("tests/run.sh --no-writes", () => {
  const listed = (read("tests/run.sh").match(/^WRITING_TESTS=\(([^)]*)\)$/m) || [])[1]

  test("WRITING_TESTS names exactly the test files whose imports write or run a program", () => {
    assert.ok(listed, "tests/run.sh declares WRITING_TESTS=(...)")
    const names = listed.trim().split(/\s+/)
    for (const n of names) assert.ok(existsSync(new URL(n + ".test.mjs", import.meta.url)), "tests/" + n + ".test.mjs exists")
    const writing = readdirSync(new URL(".", import.meta.url)).filter((f) => f.endsWith(".test.mjs"))
      .filter((f) => importsWrites(read("tests/" + f))).map((f) => f.replace(/\.test\.mjs$/, ""))
    assert.deepEqual([...names].sort(), writing.sort())
  })

  test("the import check sees each form", () => {
    assert.ok(importsWrites('import { spawnSync } from "node:child_process"'))
    assert.ok(importsWrites('import {\n  readFileSync,\n  writeFileSync,\n} from "node:fs"'))
    assert.ok(importsWrites('import { rmSync as gone } from "fs"'))
    assert.ok(importsWrites('import fs from "node:fs"'))
    assert.ok(importsWrites('import * as fs from "node:fs"'))
    assert.ok(importsWrites('import { readFile } from "node:fs/promises"'))
    assert.ok(!importsWrites('import { existsSync, readFileSync, readdirSync } from "node:fs"'))
  })
})
