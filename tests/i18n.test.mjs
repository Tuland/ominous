// The texts of i18n/: each English file against the reference it comes from, and every language
// against the rules of tests/language-checks.mjs. tests/i18n-folder.test.mjs shows that each rule bites.
// Nothing here fails for a text that is missing or that nobody has read: that is
// `tools/i18n.mjs status --check`, a check of its own.
import assert from "node:assert/strict"
import { existsSync, readdirSync, statSync } from "node:fs"
import { describe, test } from "node:test"
import { FOLDER, WEIGHTS, allAreas, english, generated, languages, plain, readJson } from "../tools/i18n.mjs"
import { L, V, read } from "./helpers.mjs"
import { FILE_MAX, hasWords, problems, rulesProblems, wrappedLines } from "./language-checks.mjs"

describe("the English texts", () => {
  for (const [path, text] of Object.entries(generated()))
    test(path + " matches its reference", () => {
      assert.equal(read(path), text, path + " is out of date: run tools/i18n.mjs")
    })

  test("the rules of the texts are well written", () => { assert.deepEqual(rulesProblems(), []) })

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
    assert.deepEqual([27, 28, 54, 55].map((letters) => wrappedLines("会".repeat(letters))), [1, 2, 2, 3], "no space, and 2 columns for each letter")
    assert.deepEqual(["会", "회"].map((letter) => wrappedLines(Array(4).fill(letter.repeat(20)).join(" "))), [3, 4], "Korean breaks at its spaces alone")
  })
})

describe("which languages show", () => {
  test("each released language has texts", () => {
    for (const code of L.RELEASED_LANGUAGES) assert.ok(languages().includes(code), code + " is released and has no texts in i18n/")
  })

  test("English and the released ones always, another only when the user asks with a true", () => {
    for (const code of ["en", ...L.RELEASED_LANGUAGES]) for (const allowAi of [false, true]) assert.equal(L.showsLanguage(code, allowAi), true, code)
    assert.deepEqual([false, true, "true", 1, undefined].map((allowAi) => L.showsLanguage("xx", allowAi)), [false, true, false, false, false])
  })

  test("Omarchy's code for a language: its own, else the one of a country", () => {
    const listed = ["en", "es-MX", "pt", "pt-BR", "zh-CN", "zh-TW", "es-../x"]
    assert.deepEqual(["pt", "pt-BR", "es", "zh", "e", "xx"].map((code) => L.listedLanguage(code, listed)), ["pt", "pt-BR", "es-MX", "zh-CN", "", ""])
    assert.deepEqual([L.listedLanguage("es", ["es-../x"]), L.listedLanguage("../x", ["../x"])], ["", ""], "not a code")
  })

  test("English by itself: the text, or the plural form for a count", () => {
    const days = { one: "%1 day", other: "%1 days" }
    assert.deepEqual([0, 1, 2, -1, "1", 1.5, undefined].map((n) => L.englishForm(days, n)), ["%1 days", "%1 day", "%1 days", "%1 day", "%1 day", "%1 day", "%1 days"])
    assert.deepEqual([L.englishForm("Back"), L.englishForm("Back", 1), L.englishForm({ other: "%1 days" }, 1), L.englishForm(undefined, 1)], ["Back", "Back", "%1 days", ""])
  })

  test("the letters written from right to left, and no digit", () => {
    for (const s of ["\u05d7\u05d3\u05e8", "\u0627\u062a\u0627\u0642", "a \u067e", "\ufefb", "\u{10900}", "\u{1e900}"]) assert.equal(L.hasRightToLeft(s), true, s)
    for (const s of ["", "Room 4", "\u039a\u03b1\u03b9", "\u0e2b\u0e49\u0e2d\u0e07", "\u4f1a\u8b70", "\u0661\u0662", "\u06f1\u06f2", "\u{1F600}", "\u{1F468}\u200d\u{1F469}"]) assert.equal(L.hasRightToLeft(s), false, s)
  })

  test("the letters that no space may part: joined, or hung from one line; no digit", () => {
    const joined = { Hindi: "\u0915\u093e\u0930\u094d\u092f", Bengali: "\u0995\u09be\u099c", Punjabi: "\u0a15\u0a70\u0a2e", "a rare Hindi sign": "\ua8f2",
                     Arabic: "\u0627\u062a\u0627\u0642", Hebrew: "\u05d7\u05d3\u05e8" }
    for (const [name, s] of Object.entries(joined)) for (const text of [s, "MEETING  \u00b7  " + s + " 2"]) assert.equal(L.hasJoinedLetters(text), true, name)
    const apart = { Latin: "Caf\u00e9 4", Cyrillic: "\u0417\u0443\u0441\u0442\u0440\u0456\u0447", Thai: "\u0e2b\u0e49\u0e2d\u0e07", Tamil: "\u0b95\u0bc2\u0b9f\u0bcd\u0b9f\u0bae\u0bcd", Japanese: "\u4f1a\u8b70", emoji: "\u{1F600}", nothing: "",
                    digits: "12 \u0967\u0968 \u09e7\u09e8 \u0a67\u0a68 \u0661\u0662" }
    for (const [name, s] of Object.entries(apart)) assert.equal(L.hasJoinedLetters(s), false, name)
  })

  test("a language's digits", () => {
    assert.deepEqual([L.withDigits("09:30", "0"), L.withDigits("09:30", ""), L.withDigits("09:30", "\u06f0"), L.withDigits("2 / 3", "\u09e6")],
                     ["09:30", "09:30", "\u06f0\u06f9:\u06f3\u06f0", "\u09e8 / \u09e9"])
  })

  test("the separator of a list is the one of the language", () => {
    // Between the first two of four, as some languages put a word near the end; a direction mark in it is not ours.
    const known = (code) => new Intl.ListFormat(code).formatToParts(["a", "b", "c", "d"])[1].value.replace(/\u200f/g, "")
    for (const code of ["en", ...L.RELEASED_LANGUAGES, ...Object.keys(L.LIST_SEPARATORS)].filter((c) => c !== "ar"))
      assert.equal(L.listSeparator(code), known(code), code)
    // In Arabic, "and" goes between all the items there: the comma is ours.
    assert.deepEqual([L.listSeparator("ar"), L.listSeparator("toString")], ["\u060c ", ", "])
  })
})

describe("every language", () => {
  for (const code of ["en", ...languages()])
    test(code + " has the form of its English, and its texts fit", () => { assert.deepEqual(problems(code), []) })

  test("each has the code of a language", () => {
    for (const code of languages()) assert.match(code, /^[a-z]{2,3}(-[A-Z][A-Za-z]{1,3})?$/)
  })

  test("the texts that need a person: two checkers are not enough for them", () => {
    const rules = allAreas((area) => readJson(area + "/reference.json"))
    assert.deepEqual(Object.keys(rules).filter((key) => "needsPerson" in rules[key]), [
      "ui.card.button.join", "ui.card.button.dismiss", "ui.card.link.unknown", "ui.card.link.lookalike",
      "ui.panel.seconds.appears", "ui.panel.choice.strategies", "ui.panel.ask.save", "ui.panel.ask.reset", "theme"])
    for (const { needsPerson } of Object.values(rules)) assert.ok(needsPerson === undefined || needsPerson === true)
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
      const code = path.slice("evidence/".length, -".json".length)
      assert.match(asked, /^\d{4}-\d\d-\d\d$/)
      assert.ok(Object.keys(labels).length > 0)
      for (const [label, { sources, used }] of Object.entries(labels)) {
        const counts = Object.values(used)
        assert.ok(label === plain(label) && label.length <= 60 && label.search(L.HIDDEN_CHARACTERS) < 0, JSON.stringify(label))
        assert.ok(counts.length >= 1 && counts.length <= 3 && [sources, ...counts].every((n) => Number.isSafeInteger(n) && n > 0), label)
        assert.ok(counts.reduce((sum, n) => sum + n, 0) <= sources, label)
        for (const text of Object.keys(used)) assert.ok(text.length <= 60 && text === plain(text, code) && text.search(L.HIDDEN_CHARACTERS) < 0, label)
      }
    })
})

test("no record is larger than a translation may be", () => {
  for (const name of ["read", "checks", "evidence", "rejected"])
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
          assert.ok(entry.why.trim() !== "" && ["person", "checkers"].includes(entry.by), start + " " + word)
          assert.ok(word.length <= WORD_MAX && entry.why.length <= WHY_MAX, start + ": too long")
          for (const text of [word, entry.why]) assert.ok(text.search(L.HIDDEN_CHARACTERS) < 0, start + ": a control or direction character")
        }
      }
    })
})
