// The texts of i18n/: each English file against the reference it comes from, and every language
// against the rules of tests/language-checks.mjs. tests/i18n-folder.test.mjs shows that each rule bites.
import assert from "node:assert/strict"
import { existsSync, readdirSync, statSync } from "node:fs"
import { describe, test } from "node:test"
import { FOLDER, TELL, WEIGHTS, allAreas, english, generated, languages, plain, readJson, statusChanges } from "../tools/i18n.mjs"
import { L, V, read } from "./helpers.mjs"
import { FILE_MAX, hasWords, problems, wrappedLines } from "./language-checks.mjs"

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

  test("each has the code of a language", () => {
    for (const code of languages()) assert.match(code, /^[a-z]{2,3}(-[A-Z][A-Za-z]{1,3})?$/)
  })

  test("no status changed without the user being told", () => {
    const changes = statusChanges()
    assert.deepEqual(changes, [], [...changes, TELL].join("\n"))
  })

  test("the texts whose weight is declared, not measured", () => {
    const rules = allAreas((area) => readJson(area + "/reference.json"))
    assert.deepEqual(Object.keys(rules).filter((key) => "calculable" in rules[key]), [
      "ui.card.button.join", "ui.card.button.dismiss", "ui.card.link.unknown", "ui.card.link.lookalike",
      "ui.panel.seconds.appears", "ui.panel.choice.strategies", "ui.panel.ask.save", "ui.panel.ask.reset", "theme"])
    for (const { calculable } of Object.values(rules)) assert.ok(calculable === undefined || calculable === false)
  })

  test("the languages every weight starts from are shipped, with their evidence", () => {
    for (const code of WEIGHTS.readIn) assert.ok(languages().includes(code) && existsSync(new URL("evidence/" + code + ".json", FOLDER)), code)
  })
})

/** The longest rejected word and the longest reason, in characters: agents read them, a test prints them. */
const [WORD_MAX, WHY_MAX] = [60, 160]

/** The files of a folder of records, by their path in i18n/, with what each holds. */
const records = (name) => existsSync(new URL(name + "/", FOLDER))
  ? readdirSync(new URL(name + "/", FOLDER)).map((file) => /** @type {const} */ ([name + "/" + file, readJson(name + "/" + file)])) : []

describe("the evidence from other projects", () => {
  for (const [path, { asked, labels }] of records("evidence"))
    test(path + " holds only what the script accepts from outside", () => {
      assert.match(asked, /^\d{4}-\d\d-\d\d$/)
      assert.ok(Object.keys(labels).length > 0)
      for (const [label, { sources, used }] of Object.entries(labels)) {
        const counts = Object.values(used)
        assert.ok(label === plain(label) && label.length <= 60 && label.search(L.HIDDEN_CHARACTERS) < 0, JSON.stringify(label))
        assert.ok(counts.length >= 1 && counts.length <= 3 && [sources, ...counts].every((n) => Number.isSafeInteger(n) && n > 0), label)
        assert.ok(counts.reduce((sum, n) => sum + n, 0) <= sources, label)
        for (const text of Object.keys(used)) assert.ok(text.length <= 60 && text === plain(text) && text.search(L.HIDDEN_CHARACTERS) < 0, label)
      }
    })
})

test("no record is larger than a translation may be", () => {
  for (const name of ["reviews", "checks", "evidence", "rejected"])
    for (const [path] of records(name)) assert.ok(statSync(new URL(path, FOLDER)).size <= FILE_MAX, path)
})

describe("the rejected words", () => {
  const keys = Object.keys(allAreas((area) => english(area)))
  for (const [path, rejected] of records("rejected"))
    test(path + " is well written, for a language not shipped yet too", () => {
      for (const [start, words] of Object.entries(rejected)) {
        assert.ok(keys.some((key) => key === start || key.startsWith(start + ".")), start)
        assert.ok(Object.keys(words).length > 0, start)
        for (const [word, entry] of Object.entries(words)) {
          assert.ok(hasWords(word, word, path.slice("rejected/".length, -".json".length)), start + " '" + word + "' has no word")
          assert.deepEqual(Object.keys(entry), ["why", "by"], start + " " + word)
          assert.ok(entry.why.trim() !== "" && ["person", "reviewers"].includes(entry.by), start + " " + word)
          assert.ok(word.length <= WORD_MAX && entry.why.length <= WHY_MAX, start + ": too long")
          for (const text of [word, entry.why]) assert.ok(text.search(L.HIDDEN_CHARACTERS) < 0, start + ": a control or direction character")
        }
      }
    })
})
