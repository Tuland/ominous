// The tools' copies of the plugin's values: tools/capture.sh against Logic.js and Alert.qml, the
// sample notices of tools/still-payload.mjs against NOTICE_KINDS, and the blocks of tests/live.sh.
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { L, plain, read } from "./helpers.mjs"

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
