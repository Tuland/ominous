// The texts of i18n/: each English file against the reference it comes from, and every language
// against the rules of tests/language-checks.mjs. tests/i18n-folder.test.mjs shows that each rule bites.
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { generated, languages } from "../tools/i18n.mjs"
import { L, V, read } from "./helpers.mjs"
import { problems, wrappedLines } from "./language-checks.mjs"

describe("the English texts", () => {
  for (const [path, text] of Object.entries(generated()))
    test(path + " matches its reference", () => {
      assert.equal(read(path), text, path + " is out of date: run tools/i18n.mjs")
    })

  test("each text says how long it may be, alone or in a group, but the tooltips and the questions", () => {
    for (const area of ["card", "panel", "themes"]) {
      const rules = JSON.parse(read("i18n/" + area + "/reference.json"))
      const grouped = Object.values(rules).flatMap((r) => r.group ? r.group.lines : []).join()
      for (const [key, r] of Object.entries(rules)) {
        if (r.en === undefined || /^ui\.panel\.(tip|ask)\./.test(key)) continue
        assert.ok(r.max > 0 || grouped.includes("{" + key + "}"), key)
      }
    }
  })

  test("a panel text about something still to do may take two lines, no more", () => {
    const rules = JSON.parse(read("i18n/panel/reference.json"))
    for (const key of [...Object.values(V.CALENDAR_FILE_CAPTIONS), "ui.panel.unsaved", "ui.panel.header.noOmacalFix"]) assert.equal(rules[key].max, 110, key)
    assert.equal(rules["ui.panel.header.noOmacalFix"].args["%1"].example, "~/" + L.CALENDAR_FILE_PATH, "measured with the real path")
    assert.equal(wrappedLines("x".repeat(50) + " " + "y".repeat(50) + " " + "z".repeat(50)), 3, "the count itself")
    assert.equal(wrappedLines("one line"), 1)
  })
})

describe("every language", () => {
  for (const code of ["en", ...languages()])
    test(code + " is complete, and its texts fit", () => { assert.deepEqual(problems(code), []) })
})
