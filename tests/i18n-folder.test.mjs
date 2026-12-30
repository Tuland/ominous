// The rules of tests/language-checks.mjs and the review commands of tools/i18n.mjs, on a copy of
// i18n/ in a temporary folder: each rule must catch a language made wrong on purpose.
import assert from "node:assert/strict"
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, describe, test } from "node:test"
import { pathToFileURL } from "node:url"
import { FOLDER, languages, readJson, review, unread } from "../tools/i18n.mjs"
import { FILE_MAX, problems } from "./language-checks.mjs"

const temporary = mkdtempSync(join(tmpdir(), "ominous-i18n-"))
after(() => rmSync(temporary, { recursive: true, force: true }))

let copies = 0
/** A fresh copy of i18n/, with some files changed: a function gets the file's object and edits it. */
const copyWith = (edits) => {
  const path = join(temporary, String(copies++))
  cpSync(FOLDER, path, { recursive: true })
  const folder = pathToFileURL(path + "/")
  for (const [file, edit] of Object.entries(edits)) {
    const content = readJson(file, folder)
    edit(content)
    writeFileSync(new URL(file, folder), JSON.stringify(content))
  }
  return folder
}

describe("a wrong language is named", () => {
  /** The check, the Italian file it is tried on, the edit, and what the problems must say. */
  const cases = [
    ["a text missing", "card/it.json", (t) => { delete t["ui.card.untitled"] }, "it ui.card.untitled: missing"],
    ["a text the English lacks", "card/it.json", (t) => { t["ui.card.extra"] = "x" }, "it ui.card.extra: not in the English of card"],
    ["a text in the wrong area", "themes/it.json", (t) => { t["ui.card.untitled"] = "Riunione" }, "it ui.card.untitled: not in the English of themes"],
    ["an empty text", "card/it.json", (t) => { t["ui.card.untitled"] = "" }, "it ui.card.untitled: empty"],
    ["a mark lost", "card/it.json", (t) => { t["ui.card.button.join"] = "Entra" }, "it ui.card.button.join: has the marks '', the English '%1'"],
    ["a mark lost in one plural form", "panel/it.json", (t) => { t["ui.panel.value.changes"].one = "una modifica" }, "it ui.panel.value.changes: has the marks '', the English '%1'"],
    ["a plural form missing", "panel/it.json", (t) => { delete t["ui.panel.value.changes"].one }, "it ui.panel.value.changes: no plural form 'one'"],
    ["no plural forms", "panel/it.json", (t) => { t["ui.panel.value.changes"] = "%1 modifiche" }, "it ui.panel.value.changes: no plural forms"],
    ["a name translated", "panel/it.json", (t) => { t["ui.panel.header.starting"] = "Minaccioso si sta avviando" }, "it ui.panel.header.starting: lost the name Ominous"],
    ["a text too long", "card/it.json", (t) => { t["ui.card.aside.keyboardFree"] = "x".repeat(200) }, "it ui.card.aside.keyboardFree: 200 characters, at most 60"],
    ["a text too long only with its longest value", "card/it.json", (t) => { t["ui.card.field.calendar"] = "x".repeat(40) }, "it ui.card.notice.changed: "],
    ["a line of buttons too long", "card/it.json", (t) => { t["ui.card.button.dismiss"] = "Chiudi questo avviso adesso" }, "it ui.card.button: a line of "],
    ["a panel text on three lines", "panel/it.json", (t) => { t["ui.panel.file.tooLarge"] = Array(3).fill("x".repeat(35)).join(" ") }, "it ui.panel.file.tooLarge: too many lines: "],
    ["a direction override", "card/it.json", (t) => { t["ui.card.untitled"] = "Riu\u202enione" }, "it ui.card.untitled: a control or direction character"],
    ["a line break", "card/it.json", (t) => { t["ui.card.untitled"] = "Riu\nnione" }, "it ui.card.untitled: not the line breaks of the English"],
    ["a file too large", "themes/it.json", (t) => { t["theme.boss.angry"] = "x".repeat(FILE_MAX) }, "it themes/it.json: over 65536 bytes"],
    ["a review of a text that is gone", "reviews/it.json", (t) => { t["ui.card.gone"] = { mark: "", lastReview: "2026-01-31" } }, "it ui.card.gone: in the review record, not in the English"],
    ["no review record", "reviews/it.json", (t) => { for (const key of Object.keys(t)) delete t[key] }, "it reviews/it.json: no review record"]
  ]
  for (const [name, file, edit, said] of cases)
    test(name, () => {
      const found = problems("it", copyWith({ [file]: edit }))
      assert.ok(found.some((line) => line.startsWith(said)), said + " is not in: " + found.join("\n"))
    })

  test("a file missing", () => {
    const folder = copyWith({})
    rmSync(new URL("themes/it.json", folder))
    assert.ok(problems("it", folder).includes("it themes/it.json: no such file"))
  })

  test("the copy itself has no problem", () => { assert.deepEqual(problems("it", copyWith({})), []) })
})

describe("the record of what a person has read", () => {
  const why = (folder, code = "it") => Object.fromEntries(unread(code, folder).map((u) => [u.key, u.why]))
  const KEY = "ui.card.untitled"
  /** A copy where a person has read every text of every language. */
  const readCopy = () => {
    const folder = copyWith({})
    review("reviewed", languages(folder), ["ui", "theme"], "2026-01-31", folder)
    return folder
  }
  const edit = (folder, file, key, text) => {
    const content = readJson(file, folder)
    writeFileSync(new URL(file, folder), JSON.stringify({ ...content, [key]: text }))
  }

  test("new, then read; the record keeps the order of the English and the day", () => {
    const folder = copyWith({ "reviews/it.json": (record) => { delete record[KEY] } })
    assert.deepEqual(why(folder), { [KEY]: "new" })
    review("reviewed", ["it"], [KEY], "2026-01-31", folder)
    assert.deepEqual(why(folder), {})
    const record = readJson("reviews/it.json", folder)
    assert.equal(record[KEY].lastReview, "2026-01-31")
    assert.match(record[KEY].mark, /^[0-9a-f]{12}$/)
    assert.deepEqual(Object.keys(record), Object.keys(readJson("reviews/it.json")))
  })

  test("a change of the translation or of the English makes it unread; valid keeps the date", () => {
    const folder = readCopy()
    edit(folder, "card/it.json", KEY, "Incontro")
    assert.deepEqual(why(folder), { [KEY]: "changed" })
    assert.deepEqual(why(folder, "pt-BR"), {})
    review("valid", ["it"], [KEY], "2026-02-28", folder)
    assert.deepEqual(why(folder), {})
    assert.equal(readJson("reviews/it.json", folder)[KEY].lastReview, "2026-01-31")
    edit(folder, "card/reference.json", KEY, { en: "Meet" })
    assert.deepEqual([why(folder), why(folder, "pt-BR")], [{ [KEY]: "changed" }, { [KEY]: "changed" }])
  })

  test("reread empties the mark in every language, for a key and all that goes on after its dot", () => {
    const folder = readCopy()
    review("reread", languages(folder), ["ui.card.field"], "2026-02-28", folder)
    for (const code of languages(folder)) {
      assert.deepEqual(Object.values(why(folder, code)), Array(5).fill("read again"), code)
      assert.equal(readJson("reviews/" + code + ".json", folder)["ui.card.field.end"].lastReview, "2026-01-31")
    }
  })

  test("the start of a name is not the start of a key", () => {
    const folder = readCopy()
    review("reread", ["it"], ["ui.panel.button.more"], "2026-02-28", folder)
    assert.deepEqual(why(folder), { "ui.panel.button.more": "read again" }, "and not moreChanged")
  })

  test("an unknown language or key, or a text never read called valid: refused, and nothing written", () => {
    const folder = copyWith({ "reviews/it.json": (record) => { delete record[KEY] } })
    const before = JSON.stringify(readJson("reviews/it.json", folder))
    assert.throws(() => review("reviewed", ["xx"], [KEY], "2026-01-31", folder), /no such language or text: xx/)
    assert.throws(() => review("reviewed", ["it"], [KEY, "ui.card.untitle"], "2026-01-31", folder), /no such language or text: ui\.card\.untitle/)
    assert.throws(() => review("valid", ["it"], ["ui.card"], "2026-01-31", folder), /never read in it, so not valid: ui\.card\.untitled/)
    assert.equal(JSON.stringify(readJson("reviews/it.json", folder)), before)
  })
})
