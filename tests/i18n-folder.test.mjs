// The rules of tests/language-checks.mjs and the records of tools/i18n.mjs, on copies of
// tests/i18n-sample/ in a temporary folder: each rule must catch a language made wrong on purpose.
// Never on i18n/: a language or a label added there changes nothing here.
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, describe, test } from "node:test"
import { pathToFileURL } from "node:url"
import { AREAS, WEIGHTS, allAreas, blindList, english, fallBack, keepMeaning, knownTexts, languageLabel, languages, listForPerson, listToCheck, measure, openTexts, plain, readJson, recordCheck, recordRead, reopen, report, table, tally, textsOf } from "../tools/i18n.mjs"
import { L } from "../tools/logic.mjs"
import { FILE_MAX, hasWords, problems, rulesProblems } from "./language-checks.mjs"

const temporary = mkdtempSync(join(tmpdir(), "ominous-i18n-"))
after(() => rmSync(temporary, { recursive: true, force: true }))

// The sample has two released languages and the Spanish of world() is none, whichever the plugin releases.
const RELEASED = ["it", "pt-BR"]
L.RELEASED_LANGUAGES.splice(0, Infinity, ...RELEASED)

const DAY = "2026-01-31"
/** The sample as the tool would keep it: with the English files, every text read by a person, and no evidence. */
const SAMPLE = pathToFileURL(join(temporary, "sample") + "/")
cpSync(new URL("i18n-sample/", import.meta.url), SAMPLE, { recursive: true })
for (const area of Object.keys(AREAS)) writeFileSync(new URL(area + "/en.json", SAMPLE), JSON.stringify(english(area, SAMPLE), null, 2) + "\n")
for (const name of ["evidence", "rejected"]) mkdirSync(new URL(name, SAMPLE))
for (const code of languages(SAMPLE)) recordRead(code, ["ui", "theme"], DAY, SAMPLE)

let copies = 0
/** A fresh copy of the sample, with some files changed: a function gets the file's object and edits it. */
const copyWith = (edits) => {
  const path = join(temporary, String(copies++))
  cpSync(SAMPLE, path, { recursive: true })
  const folder = pathToFileURL(path + "/")
  for (const [file, edit] of Object.entries(edits)) {
    const content = readJson(file, folder)
    edit(content)
    writeFileSync(new URL(file, folder), JSON.stringify(content))
  }
  return folder
}

/** Writes a file of a copy, from what it holds now. */
const change = (folder, file, edit) => {
  const content = readJson(file, folder)
  edit(content)
  writeFileSync(new URL(file, folder), JSON.stringify(content))
}
const bytes = (folder, path) => readFileSync(new URL(path, folder), "utf8")
/** Every file of a copy, as it is on disk. */
const allFiles = (folder) => Object.fromEntries(readdirSync(folder, { recursive: true }).filter((path) => path.endsWith(".json")).sort().map((path) => [path, bytes(folder, path)]))
/** That a call is refused with these words, and changes no file. */
const refused = (folder, call, said) => {
  const before = allFiles(folder)
  assert.throws(call, { message: said })
  assert.deepEqual(allFiles(folder), before, "a refused command writes nothing")
}

describe("a wrong rule is named", () => {
  const cases = [
    ["an attribute with a wrong name", "card/reference.json", (r) => { r["ui.card.untitled"].notes = "x" }, ["card/reference.json ui.card.untitled: no attribute 'notes'"]],
    ["the same under a start of several keys", "reference.json", (r) => { r.ui = { disambiguations: { title: "x" } } }, ["reference.json ui: no attribute 'disambiguations'"]],
    ["a word that no text has", "card/reference.json", (r) => { r["ui.card.button"].disambiguation = { dismiss: "x", zebra: "x" } }, ["card/reference.json ui.card.button: no English text has 'zebra'"]],
    ["a word of another text", "card/reference.json", (r) => { r["ui.card.untitled"].disambiguation = { dismiss: "x" } }, ["card/reference.json ui.card.untitled: no English text has 'dismiss'"]],
    ["a rule for nothing", "card/reference.json", (r) => { r["ui.card.nowhere"] = { note: "x" } }, ["card/reference.json ui.card.nowhere: neither a text nor the start of one"]],
    ["a rule in the file of another area", "card/reference.json", (r) => { r["ui.panel"] = { note: "x" } }, ["card/reference.json ui.panel: neither a text nor the start of one"]]
  ]
  for (const [name, file, edit, said] of cases) test(name, () => { assert.deepEqual(rulesProblems(copyWith({ [file]: edit })), said) })

  test("nothing to say of the sample", () => { assert.deepEqual(rulesProblems(SAMPLE), []) })
})

describe("a wrong language is named", () => {
  /** The check, the Italian file it is tried on, the edit, and what the problems must say. */
  const cases = [
    ["a text the English lacks", "card/it.json", (t) => { t["ui.card.extra"] = "x" }, "it ui.card.extra: not in the English of card"],
    ["a text in the wrong area", "themes/it.json", (t) => { t["ui.card.untitled"] = "Riunione" }, "it ui.card.untitled: not in the English of themes"],
    ["an empty text", "card/it.json", (t) => { t["ui.card.untitled"] = "" }, "it ui.card.untitled: empty"],
    ["a mark lost", "card/it.json", (t) => { t["ui.card.button.join"] = "Entra" }, "it ui.card.button.join: has the marks '', the English '%1'"],
    ["a mark lost in one plural form", "panel/it.json", (t) => { t["ui.panel.value.changes"].one = "una modifica" }, "it ui.panel.value.changes: has the marks '', the English '%1'"],
    ["a plural form missing", "panel/it.json", (t) => { delete t["ui.panel.value.changes"].one }, "it ui.panel.value.changes: no plural form 'one'"],
    ["no plural forms", "panel/it.json", (t) => { t["ui.panel.value.changes"] = "%1 modifiche" }, "it ui.panel.value.changes: no plural forms"],
    ["a name translated", "panel/it.json", (t) => { t["ui.panel.header.starting"] = "Minaccioso si sta avviando" }, "it ui.panel.header.starting: lost the name Ominous"],
    ["a text too long", "card/it.json", (t) => { t["ui.card.aside.keyboardFree"] = "x".repeat(200) }, "it ui.card.aside.keyboardFree: 200 columns, at most 60"],
    ["a Japanese text, 2 columns for each letter", "card/it.json", (t) => { t["ui.card.aside.keyboardFree"] = "カード".repeat(10) + "。" }, "it ui.card.aside.keyboardFree: 62 columns, at most 60"],
    ["a Korean text with a name: 34 columns, and 27 more", "card/it.json", (t) => { t["ui.card.aside.keyboardFree"] = "회회회회회 ominous.json 회회회회회" + "x".repeat(27) }, "it ui.card.aside.keyboardFree: 61 columns, at most 60"],
    ["Chinese between signs of every language: 10 columns, and 51 more", "card/it.json", (t) => { t["ui.card.aside.keyboardFree"] = "“会会会会”" + "x".repeat(51) }, "it ui.card.aside.keyboardFree: 61 columns, at most 60"],
    ["a text too long only with its longest value", "card/it.json", (t) => { t["ui.card.field.calendar"] = "x".repeat(40) }, "it ui.card.notice.changed: "],
    ["a line of buttons too long", "card/it.json", (t) => { t["ui.card.button.dismiss"] = "Chiudi questo avviso adesso" }, "it ui.card.button: a line of "],
    ["a panel text on three lines", "panel/it.json", (t) => { t["ui.panel.file.tooLarge"] = Array(3).fill("x".repeat(35)).join(" ") }, "it ui.panel.file.tooLarge: too many lines: "],
    ["a panel text on three lines, without a space", "panel/it.json", (t) => { t["ui.panel.file.tooLarge"] = "会".repeat(55) }, "it ui.panel.file.tooLarge: too many lines: "],
    ["a direction override", "card/it.json", (t) => { t["ui.card.untitled"] = "Riu\u202enione" }, "it ui.card.untitled: a control or direction character"],
    ["a line break", "card/it.json", (t) => { t["ui.card.untitled"] = "Riu\nnione" }, "it ui.card.untitled: not the line breaks of the English"],
    ["a file too large", "themes/it.json", (t) => { t["theme.boss.angry"] = "x".repeat(FILE_MAX) }, "it themes/it.json: over 65536 bytes"],
    ["an English button among translated ones, and the line too long", "card/it.json", (t) => { delete t["ui.card.button.nextMonitor"]; t["ui.card.button.join"] = "Entra adesso in %1" }, "it ui.card.button: a line of "],
    ["a reading of a text that is gone", "read/it.json", (t) => { t["ui.card.gone"] = { fallback: DAY } }, "it ui.card.gone: in the read record, not in the English"],
    ...[["with a field left out", { en: "0123456789ab", read: DAY }], ["with one field more", { en: "0123456789ab", text: "0123456789ab", read: DAY, by: "me" }], ["with a mark that is none", { en: "0123456789ab", text: "yes", read: DAY }],
      ["with a day that does not exist", { fallback: "2026-02-30" }], ["with both", { read: DAY, fallback: DAY }], ["empty", {}], ["that is no object", true]].map(([how, entry]) =>
      ["an entry of the read record " + how, "read/it.json", (t) => { t["ui.card.untitled"] = entry }, "it ui.card.untitled: not a valid entry of the read record"])
  ]
  for (const [name, file, edit, said] of cases)
    test(name, () => {
      const found = problems("it", copyWith({ [file]: edit }))
      assert.ok(found.some((line) => line.startsWith(said)), said + " is not in: " + found.join("\n"))
    })

  test("a text missing, a file missing or no record is no fault of form", () => {
    const folder = copyWith({ "card/it.json": (t) => { delete t["ui.card.untitled"] }, "card/reference.json": (r) => { r["ui.card.extra"] = { en: "Extra", max: 40 } } })
    assert.deepEqual(problems("it", folder), [])
    for (const path of ["themes/it.json", "read/it.json"]) rmSync(new URL(path, folder))
    assert.deepEqual(problems("it", folder), [])
  })

  test("a hidden character in a language that is not released", () => {
    const folder = world()
    change(folder, "card/es.json", (t) => { t["ui.card.untitled"] = "Reu\u202enión" })
    assert.deepEqual(problems("es", folder), ["es ui.card.untitled: a control or direction character"])
  })

  test("the copy itself has no problem", () => { for (const code of ["en", "it", "pt-BR"]) assert.deepEqual(problems(code, copyWith({})), []) })
})

describe("the evidence from other projects", () => {
  const TODAY = "2026-01-31"
  const row = (source, target, sources_count) => ({ source, target, sources_count })
  /** Measures a copy with a made-up server and no wait: `answer` gets the label asked, decoded, and the try. */
  const measured = async (answer, { code = "it", folder = copyWith({}) } = {}) => {
    const questions = [], waits = [], tries = {}
    const ask = async (url, options) => {
      const label = decodeURIComponent(url.split("/unit/")[1].split("?")[0])
      questions.push({ url, label, options })
      tries[label] = (tries[label] ?? 0) + 1
      const body = answer(label, tries[label])
      return body instanceof Response ? body : new Response(JSON.stringify(body))
    }
    const done = await measure(code, TODAY, folder, ask, async (seconds) => { waits.push(seconds) }).catch((error) => ({ error }))
    return { questions, waits, folder, ...done, evidence: readJson("evidence/" + code + ".json", folder) }
  }

  test("plain: capitals, spaces, accelerators, ellipses and final marks do not count", () => {
    for (const text of ["Next monitor", "next  monitor", "_Next monitor", "Ne&xt monitor", "Next monitor...", "Next monitor…", "NEXT MONITOR:", "Next monitor (N)", "Next monitor(_N)"])
      assert.equal(plain(text), "next monitor", text)
    assert.equal(plain("保存(_S)"), "保存")
    assert.equal(plain("né"), "né", "an accent stays")
  })

  test("plain: the capitals of the language", () => {
    for (const text of ["İptal", "İPTAL", "iptal"]) assert.equal(plain(text, "tr"), "iptal", text)
    for (const text of ["Kapalı", "KAPALI"]) assert.equal(plain(text, "tr"), "kapalı", text)
  })

  test("what is asked: one exact question for each short label, with a capital", async () => {
    const { questions, waits } = await measured(() => [], { code: "pt-BR" })
    const urls = questions.map((q) => q.url)
    for (const label of ["Dismiss", "Meeting", "Next%20monitor"])
      assert.ok(urls.includes("https://amagama-live.translatehouse.org/api/v1/en/pt_BR/unit/" + label + "?min_similarity=100&max_candidates=30"), label)
    assert.equal(new Set(urls).size, urls.length, "a label two texts share is asked once")
    for (const { options } of questions) { assert.equal(options.redirect, "error"); assert.ok(options.signal instanceof AbortSignal) }
    assert.deepEqual(waits, questions.map(() => 0.3), "one at a time, with a pause")
  })

  test("never asked: a name, a value, a line break, a fourth word, a character's line", async () => {
    const folder = copyWith({ "card/reference.json": (r) => {
      r["ui.card.untitled"].en = "Open Ominous"; r["ui.card.field.title"].en = "at %1"
      r["ui.card.field.end"].en = "one\ntwo"; r["ui.card.field.place"].en = "one two three four"; r["ui.card.field.calendar"].en = "one two three"
    }, "themes/reference.json": (r) => { r["theme.boss.angry"].en = "Late" } })
    const labels = (await measured(() => [], { folder })).questions.map((q) => q.label)
    for (const label of ["Open ominous", "At %1", "One\ntwo", "One two three four", "Late"]) assert.ok(!labels.includes(label), label)
    assert.ok(labels.includes("One two three"))
  })

  test("tally: spellings added together, three at most, equals in alphabetical order", () => {
    const rows = [row("Dismiss", "Ignora", 5), row("_Dismiss", "I_gnora", 2), row("dismiss", "Chiudi", 4), row("Dismiss", "Zitto", 1), row("Dismiss", "Annulla", 1)]
    assert.deepEqual(tally(rows, "dismiss"), { sources: 13, used: { ignora: 7, chiudi: 4, annulla: 1 } })
    assert.equal(tally([], "dismiss"), undefined)
    assert.deepEqual(tally([row("Dismiss", "__proto__", 2)], "dismiss").sources, 2)
  })

  test("tally: the capitals of the language, and the English ones of the label", () => {
    const rows = [row("Disable", "Kapalı", 5), row("DISABLE", "KAPALI", 2), row("Disable", "İptal", 3), row("Disable", "iptal", 1)]
    assert.deepEqual(tally(rows, "disable", "tr"), { sources: 11, used: { "kapalı": 7, iptal: 4 } })
  })

  test("tally: a row that is not a label is left out", () => {
    const bad = [row("Dismiss", "Chi\u202eudi", 1), row("Dismiss", "Chi\u001b[2Judi", 1), row("Dismiss", "x".repeat(61), 1), row("Dismiss", "", 1), row("Dismiss", "...", 1), row("Dismiss", 7, 1),
      row("Dismissed", "Chiuso", 1), row(undefined, "Chiudi", 1), row("Dismiss", "Chiudi", 0), row("Dismiss", "Chiudi", -1), row("Dismiss", "Chiudi", 1.5), row("Dismiss", "Chiudi", "9"), row("Dismiss", "Chiudi", 2 ** 60), null, "Chiudi"]
    for (const one of bad) assert.equal(tally([one], "dismiss"), undefined, JSON.stringify(one))
    assert.deepEqual(tally([...bad, row("Dismiss", "Chiudi", 1)], "dismiss"), { sources: 1, used: { chiudi: 1 } })
  })

  test("what is written: today's date, and only the labels with an answer", async () => {
    const { evidence, asked, found } = await measured((label) => label === "Dismiss" ? [row("Dismiss", "Chiudi", 3)] : [])
    assert.deepEqual(evidence, { asked: TODAY, labels: { dismiss: { sources: 3, used: { chiudi: 3 } } } })
    assert.deepEqual([asked > 1, found], [true, 1])
  })

  /** An answer whose body is over the limit, given in parts and never whole. */
  const endless = () => new Response(new ReadableStream({ pull(to) { to.enqueue(new Uint8Array(64 * 1024).fill(32)) } }))
  for (const [name, fails, said] of [
    ["refused three times", () => new Response("", { status: 429 }), "status 429"],
    ["no answer within the time", () => { throw new DOMException("The operation was aborted due to timeout", "TimeoutError") }, "timeout"],
    ["an answer over the size", endless, "an answer over 262144 bytes"],
    ["an answer that is not JSON", () => new Response("<html>\u001b[2J"), "not a JSON list"],
    ["an answer that is not a list", () => ({ source: "Dismiss" }), "not a JSON list"]
  ])
    test("the command fails, names the label and leaves the old file: " + name, async () => {
      const old = { asked: "2025-01-31", labels: { title: { sources: 1, used: { titolo: 1 } } } }
      const folder = copyWith({})
      await measured(() => [], { folder })
      writeFileSync(new URL("evidence/it.json", folder), JSON.stringify(old))
      const { error, evidence, waits } = await measured((label) => label === "Dismiss" ? fails() : [], { folder })
      assert.match(error.message, /"dismiss" failed: /)
      assert.ok(error.message.includes(said) && !error.message.includes("\u001b"), error.message)
      assert.deepEqual(waits.slice(-2), [3, 8], "tried again twice")
      assert.deepEqual(evidence, old)
    })

  test("refused once, then answered: not a failure", async () => {
    const { error, evidence } = await measured((label, nth) => label !== "Dismiss" ? [] : nth === 1 ? new Response("", { status: 429 }) : [row("Dismiss", "Chiudi", 3)])
    assert.equal(error, undefined)
    assert.equal(evidence.labels.dismiss.sources, 3)
  })

  test("a language that does not exist, a path included: nothing asked, nothing written", async () => {
    for (const code of ["xx", "../card/it", "en", ""]) {
      const folder = copyWith({})
      const before = readFileSync(new URL("card/it.json", folder), "utf8")
      const { error, questions } = await measured(() => [], { code, folder })
      assert.match(error.message, /^no such language or text: /)
      assert.equal(questions.length, 0)
      assert.ok(!existsSync(new URL("evidence/xx.json", folder)))
      assert.equal(readFileSync(new URL("card/it.json", folder), "utf8"), before)
    }
  })
})

/** Evidence that `ours` projects of `all` write a label as `text`, and the others another way. */
const says = (text, ours, all) => ({ sources: all, used: { [plain(text)]: ours, "another way": all - ours } })
/**
 * A copy with no evidence but the one given ({ language: { label: Evidence } }), and Spanish: the
 * Italian texts under another code, so far read by nobody.
 */
const world = (evidence = {}) => {
  const folder = copyWith({})
  for (const area of Object.keys(AREAS)) cpSync(new URL(area + "/it.json", folder), new URL(area + "/es.json", folder))
  for (const code of [...WEIGHTS.readIn, "es"]) writeFileSync(new URL("evidence/" + code + ".json", folder), JSON.stringify({ asked: "2026-01-31", labels: evidence[code] ?? {} }))
  return folder
}
const read = (folder, code, ...names) => recordRead(code, names, DAY, folder)
const textIn = (folder, code, key) => knownTexts(code, folder).find((text) => text.key === key)
const weightOf = (folder, code, key) => textIn(folder, code, key).weight
/** A text's label, with the reason when it is open: "open, new". */
const labelIn = (folder, code, key) => { const { label, why } = textIn(folder, code, key); return label === "open" ? label + ", " + why : label }
/** The label of a language. */
const language = (folder, code) => languageLabel(knownTexts(code, folder))
const keysOf = (folder, code, test) => knownTexts(code, folder).filter(test).map(({ key }) => key)
const isLabelKey = (key) => key.startsWith("ui.")
const near = (value, wanted, what) => assert.ok(Math.abs(value - wanted) < 0.005, what + ": " + value + ", not " + wanted)
/** The soldier's lines. */
const MARINE = ["relaxed", "tense", "angry"].map((phase) => "theme.marine." + phase)
/** "Title": "Titolo" in Italian and in this Spanish, "Título" in Portuguese. */
const TITLE = "ui.card.field.title"
/** "Title" as nearly every project writes it, in the two languages people have read. */
const EASY = { it: { title: says("Titolo", 390, 400) }, "pt-BR": { title: says("Título", 390, 400) } }

describe("the weight of a text", () => {
  test("a common label is close to 0", () => {
    const folder = world({ ...EASY, es: { title: says("Titolo", 390, 400) } })
    assert.ok(weightOf(folder, "es", TITLE) < 0.05)
    assert.equal(textIn(folder, "es", TITLE).common, true)
  })

  test("a label counts as the others write it, in the capitals of its language", () => {
    const folder = world(EASY)
    for (const area of Object.keys(AREAS)) cpSync(new URL(area + "/it.json", folder), new URL(area + "/tr.json", folder))
    change(folder, "card/tr.json", (t) => { t[TITLE] = "KAPALI" })
    writeFileSync(new URL("evidence/tr.json", folder), JSON.stringify({ asked: DAY, labels: { title: { sources: 400, used: { "kapalı": 390 } } } }))
    assert.ok(weightOf(folder, "tr", TITLE) < 0.05)
    assert.equal(textIn(folder, "tr", TITLE).common, true)
  })

  test("easy elsewhere, not here: the higher of the two", () => {
    const folder = world({ ...EASY, es: { title: says("Titolo", 20, 400) } })
    near(weightOf(folder, "es", TITLE), 0.95, "Spanish")
    assert.ok(weightOf(folder, "it", TITLE) < 0.05, "Italian keeps its own")
  })

  test("easy here, not elsewhere: its own evidence never makes it lighter", () => {
    const folder = world({ it: { title: says("Titolo", 0, 400) }, "pt-BR": { title: says("Título", 0, 400) }, es: { title: says("Titolo", 400, 400) } })
    near(weightOf(folder, "es", TITLE), 0.995, "Spanish")
  })

  test("no evidence for a language: the mean of the two read, one half for the one without", () => {
    near(weightOf(world({ it: { title: says("Titolo", 0, 400) }, "pt-BR": { title: says("Título", 400, 400) } }), "es", TITLE), 0.5, "both")
    near(weightOf(world({ it: { title: says("Titolo", 400, 400) } }), "es", TITLE), 0.25, "Italian alone")
    assert.equal(weightOf(world(), "es", TITLE), 0.5)
  })

  test("a single project that agrees: near one half", () => {
    const one = (text) => ({ title: { sources: 1, used: { [plain(text)]: 1 } } })
    near(weightOf(world({ it: one("Titolo"), "pt-BR": one("Título") }), "es", TITLE), 0.4, "one project")
  })

  test("what a character says is 1, a new character's line too, and so is every key under a mark", () => {
    const folder = world()
    change(folder, "themes/reference.json", (r) => { r["theme.newcomer.relaxed"] = { en: "Hello", max: 40 } })
    change(folder, "card/reference.json", (r) => { r["ui.card.field"] = { needsPerson: true } })
    const texts = knownTexts("es", folder)
    for (const { key, weight } of texts.filter(({ key }) => key.startsWith("theme.") || key.startsWith("ui.card.field."))) assert.equal(weight, 1, key)
    assert.ok(texts.some(({ key }) => key === "theme.newcomer.relaxed"))
  })

  test("a text that is not written has no evidence of its own", () => {
    const folder = world({ ...EASY, es: { title: says("Titolo", 20, 400) } })
    change(folder, "card/es.json", (texts) => { delete texts[TITLE] })
    assert.ok(weightOf(folder, "es", TITLE) < 0.05)
  })

  test("the English changes: the old evidence no longer counts", () => {
    const folder = world(EASY)
    change(folder, "card/reference.json", (r) => { r[TITLE].en = "Heading" })
    assert.equal(weightOf(folder, "es", TITLE), 0.5)
  })

  test("a word every object has is not taken for evidence", () => {
    const folder = world(EASY)
    change(folder, "card/it.json", (texts) => { texts[TITLE] = "constructor" })
    near(weightOf(folder, "it", TITLE), 0.995, "nobody writes it so")
    change(folder, "card/reference.json", (r) => { r[TITLE].en = "constructor" })
    assert.equal(weightOf(folder, "it", TITLE), 0.5)
  })
})

describe("the texts a language gives (textsOf)", () => {
  const DISMISS = "ui.card.button.dismiss"
  const days = (texts) => [0, 2].map(texts.weekday)

  test("a language not released: English, weekdays too; its own with the key on", () => {
    const folder = world()
    const [off, on] = [false, true].map((allowAi) => textsOf("es", allowAi, folder))
    assert.deepEqual([off.find(DISMISS), off.find("ui.panel.value.changes", 1), ...days(off)], ["Dismiss", "%1 change", "Sun", "Tue"])
    assert.deepEqual([on.find(DISMISS), on.find("ui.panel.value.changes", 1), ...days(on)], [readJson("card/it.json", folder)[DISMISS], readJson("panel/it.json", folder)["ui.panel.value.changes"].one, "dom", "mar"])
    assert.equal(textsOf("it", false, folder).find(DISMISS), on.find(DISMISS), "a released one needs no key")
  })

  test("Omarchy has only the language of a country: the one of every country, its weekdays too, with the key on", () => {
    const folder = world()
    const [off, on] = [false, true].map((allowAi) => textsOf("es-MX", allowAi, folder))
    assert.deepEqual([off.find(DISMISS), ...days(off)], ["Dismiss", "Sun", "Tue"])
    assert.deepEqual([on.find(DISMISS), ...days(on)], [readJson("card/es.json", folder)[DISMISS], "dom", "mar"])
  })

  test("a text missing in Brazilian Portuguese: not from a Portuguese nobody released, unless asked", () => {
    const folder = world()
    change(folder, "card/pt-BR.json", (texts) => { delete texts[DISMISS] })
    writeFileSync(new URL("card/pt.json", folder), JSON.stringify({ [DISMISS]: "Fechar isto" }))
    assert.deepEqual([false, true].map((allowAi) => textsOf("pt-BR", allowAi, folder).find(DISMISS)), ["Dismiss", "Fechar isto"])
    assert.deepEqual(days(textsOf("pt-BR", false, folder)), ["dom.", "ter."])
  })

  test("asked for one preview: its own texts though not released, then English, never a base language", () => {
    const folder = world()
    change(folder, "card/pt-BR.json", (texts) => { delete texts[DISMISS] })
    writeFileSync(new URL("card/pt.json", folder), JSON.stringify({ [DISMISS]: "Fechar isto" }))
    const [es, br, none] = ["es", "pt-BR", "da"].map((code) => textsOf(code, false, folder, true))
    assert.deepEqual([es.find(DISMISS), es.find("ui.panel.value.changes", 1), ...days(es)], [readJson("card/it.json", folder)[DISMISS], readJson("panel/it.json", folder)["ui.panel.value.changes"].one, "dom", "mar"])
    assert.deepEqual([br.find(DISMISS), ...days(br)], ["Dismiss", "dom.", "ter."])
    assert.deepEqual([none.find(DISMISS), ...days(none)], ["Dismiss", "Sun", "Tue"])
  })
})

describe("the label of a text", () => {
  const [KEY, JOIN] = ["ui.card.untitled", "ui.card.button.join"]
  const write = (folder, code, text) => change(folder, "card/" + code + ".json", (texts) => { texts[KEY] = text })
  const english = (folder, text) => change(folder, "card/reference.json", (r) => { r[KEY].en = text })
  const label = (folder, code = "es", key = KEY) => labelIn(folder, code, key)

  test("not written, and a fallback, whatever the English becomes", () => {
    const folder = world()
    change(folder, "card/es.json", (texts) => { delete texts[KEY] })
    assert.equal(label(folder), "open, not written")
    fallBack("es", [KEY], "2026-02-28", folder)
    assert.deepEqual([label(folder), textIn(folder, "es", KEY).why], ["fallback", "2026-02-28"])
    english(folder, "Meet")
    assert.equal(label(folder), "fallback")
    write(folder, "es", "Reunión")
    assert.equal(label(folder), "open, new", "written after a fallback")
  })

  test("new, then read, with the day", () => {
    const folder = world()
    assert.equal(label(folder), "open, new")
    recordRead("es", [KEY], "2026-02-28", folder)
    assert.deepEqual([label(folder), textIn(folder, "es", KEY).why], ["read", "2026-02-28"])
  })

  test("checked by two, unless it needs a person", () => {
    const folder = world()
    recordCheck("es", [], folder)
    assert.deepEqual([label(folder), label(folder, "es", JOIN)], ["checked", "open, needs a person"])
    read(folder, "es", JOIN)
    assert.equal(label(folder, "es", JOIN), "read")
  })

  test("contested, until a check passes it or a person reads it as it is", () => {
    const folder = world()
    recordCheck("es", [KEY, TITLE], folder)
    assert.deepEqual([label(folder), label(folder, "es", TITLE)], ["open, contested", "open, contested"])
    read(folder, "es", TITLE)
    recordCheck("es", [], folder)
    assert.deepEqual([label(folder), label(folder, "es", TITLE)], ["checked", "read"])
  })

  test("the English changes: open in every language that was read or checked", () => {
    const folder = world()
    recordCheck("es", [], folder)
    english(folder, "Meet")
    for (const code of ["es", "it", "pt-BR"]) assert.equal(label(folder, code), "open, English changed", code)
  })

  test("the translation changes: open there alone, until it is read again", () => {
    const folder = world()
    write(folder, "it", "Incontro")
    assert.deepEqual([label(folder, "it"), label(folder, "pt-BR")], ["open, text changed", "read"])
    english(folder, "Meet")
    assert.equal(label(folder, "it"), "open, both changed")
    read(folder, "it", KEY)
    assert.equal(label(folder, "it"), "read")
  })

  test("two checkers pass a text a person had read before it changed: checked", () => {
    const folder = world()
    write(folder, "it", "Incontro")
    recordCheck("it", [], folder)
    assert.equal(label(folder, "it"), "checked")
    english(folder, "Meet"); recordCheck("it", [], folder)
    assert.equal(label(folder, "it"), "checked", "with the English of today, beside an older reading")
  })

  test("a record written by hand passes nothing by leaving something out", () => {
    const folder = world()
    recordCheck("es", [], folder)
    for (const [edit, said] of [[(entry) => { delete entry.contested }, "open, contested"], [(entry) => { entry.contested = 0 }, "open, contested"], [(entry) => { entry.contested = false }, "checked"], [(entry) => { delete entry.en }, "open, new"]]) {
      change(folder, "checks/es.json", (c) => { edit(c.labels[KEY]) })
      assert.equal(label(folder), said)
    }
  })
})

describe("the label of a language", () => {
  test("read whole; one text in English makes it settled, one that changes open", () => {
    const folder = world()
    assert.deepEqual(["it", "es"].map((code) => language(folder, code)), ["read", "open"])
    fallBack("it", [TITLE], DAY, folder)
    assert.equal(language(folder, "it"), "settled")
    change(folder, "card/it.json", (texts) => { texts["ui.card.untitled"] = "Incontro" })
    assert.equal(language(folder, "it"), "open")
    read(folder, "it", "ui.card.untitled")
    assert.equal(language(folder, "it"), "settled")
  })

  test("written by an agent and checked twice: open for what needs a person, settled when that is in English", () => {
    const folder = world()
    recordCheck("es", [], folder)
    assert.equal(language(folder, "es"), "open")
    read(folder, "es", "ui")
    assert.equal(language(folder, "es"), "open", "the lines of the characters")
    fallBack("es", ["theme"], DAY, folder)
    assert.equal(language(folder, "es"), "settled")
  })
})

describe("read", () => {
  const KEY = "ui.card.untitled"
  test("the record keeps the order of the English, and what others had read", () => {
    const folder = copyWith({ "read/it.json": (record) => { delete record[KEY] } })
    recordRead("it", [KEY], "2026-02-28", folder)
    const record = readJson("read/it.json", folder)
    assert.deepEqual([record[KEY].read, record[TITLE].read], ["2026-02-28", DAY])
    for (const mark of [record[KEY].en, record[KEY].text]) assert.match(mark, /^[0-9a-f]{12}$/)
    assert.deepEqual(Object.keys(record), Object.keys(allAreas((area) => english(area, folder))))
    assert.deepEqual(problems("it", folder), [])
  })

  test("a key and all that goes on after its dot; the start of a name is not the start of a key", () => {
    const folder = world()
    read(folder, "es", "ui.panel.button.more", "ui.card.field")
    assert.deepEqual(keysOf(folder, "es", ({ label }) => label === "read"), ["ui.card.field.title", "ui.card.field.end", "ui.card.field.place", "ui.card.field.calendar", "ui.card.field.link", "ui.panel.button.more"], "and not moreChanged")
  })

  test("refused: an unknown language or key, a text that is not there", () => {
    const folder = world()
    refused(folder, () => recordRead("xx", [KEY], DAY, folder), "no such language or text: xx")
    refused(folder, () => recordRead("es", [KEY, "ui.card.untitle"], DAY, folder), "no such language or text: ui.card.untitle")
    change(folder, "card/es.json", (texts) => { delete texts[KEY] })
    refused(folder, () => recordRead("es", [TITLE, KEY], DAY, folder), "not written in es, so not read: " + KEY)
    fallBack("es", ["theme.marine"], DAY, folder)
    refused(folder, () => recordRead("es", ["ui", "theme"], DAY, folder), "not written in es, so not read: " + KEY)
  })

  test("a whole language: the texts in English on purpose are left out, and keep their label", () => {
    const folder = world()
    fallBack("es", ["theme.marine"], "2026-02-28", folder)
    assert.deepEqual(recordRead("es", ["ui", "theme"], DAY, folder), { read: 41, fallback: 3 })
    assert.deepEqual(MARINE.map((key) => textIn(folder, "es", key)).map(({ label, why }) => [label, why]), MARINE.map(() => ["fallback", "2026-02-28"]))
    assert.equal(language(folder, "es"), "settled")
    change(folder, "themes/es.json", (texts) => { texts[MARINE[0]] = "Todo en orden." })
    assert.deepEqual(recordRead("es", ["theme"], DAY, folder), { read: 7, fallback: 2 }, "one written after all is read as any other")
    assert.deepEqual(problems("es", folder), [])
  })

  test("refused: a name with nothing under it but texts in English on purpose", () => {
    const folder = world()
    fallBack("es", ["theme.marine"], DAY, folder)
    refused(folder, () => recordRead("es", ["theme.marine"], DAY, folder), "in English on purpose in es: theme.marine")
    refused(folder, () => recordRead("es", ["ui", "theme.marine"], DAY, folder), "in English on purpose in es: theme.marine")
  })
})

describe("fallback", () => {
  const KEY = "ui.card.untitled"
  const NEW = ["relaxed", "tense", "angry"].map((phase) => "theme.newcomer." + phase)
  const newcomer = (folder) => {
    change(folder, "themes/reference.json", (r) => { for (const key of NEW) r[key] = { en: "Hello", max: 40 } })
    change(folder, "themes/en.json", (texts) => { for (const key of NEW) texts[key] = "Hello" })
  }

  test("a new character's lines, in each released language where they are open", () => {
    const folder = world()
    newcomer(folder)
    assert.deepEqual(openTexts(L.RELEASED_LANGUAGES, folder), ["it", "pt-BR"].flatMap((code) => NEW.map((key) => code + " " + key + ": open, not written")))
    assert.deepEqual(fallBack(undefined, ["theme.newcomer"], DAY, folder), ["it", "pt-BR"].flatMap((code) => NEW.map((key) => code + " " + key + ": in English; it was not written")))
    assert.deepEqual([openTexts(L.RELEASED_LANGUAGES, folder), labelIn(folder, "es", NEW[0])], [[], "open, not written"])
    const card = textsOf("it", false, folder)
    assert.deepEqual([card.find(NEW[0]), card.find("theme.boss.angry")], ["Hello", readJson("themes/it.json", folder)["theme.boss.angry"]])
    for (const code of ["it", "pt-BR"]) assert.deepEqual(problems(code, folder), [])
  })

  test("a wrong text that was read: taken out and printed, the rest of the file byte for byte", () => {
    const folder = world()
    // As a person or the tool writes it; the sample may not be.
    writeFileSync(new URL("card/it.json", folder), JSON.stringify(readJson("card/it.json", folder), null, 2) + "\n")
    const before = allFiles(folder)
    const text = readJson("card/it.json", folder)[KEY]
    assert.deepEqual(fallBack("it", [KEY], "2026-02-28", folder), ["it " + KEY + ": in English; it was " + JSON.stringify(text)])
    const after = allFiles(folder)
    assert.deepEqual(Object.keys(after).filter((path) => after[path] !== before[path]), ["card/it.json", "read/it.json"])
    assert.equal(after["card/it.json"], before["card/it.json"].replace("  " + JSON.stringify(KEY) + ": " + JSON.stringify(text) + ",\n", ""))
    assert.deepEqual(readJson("read/it.json", folder)[KEY], { fallback: "2026-02-28" })
  })

  test("a text two checkers had passed, written again as it was: open", () => {
    const folder = world()
    recordCheck("es", [], folder)
    const text = readJson("card/es.json", folder)[KEY]
    fallBack("es", [KEY], DAY, folder)
    change(folder, "card/es.json", (texts) => { texts[KEY] = text })
    assert.equal(labelIn(folder, "es", KEY), "open, new")
  })

  test("refused: open in no released language, already in English, one name of two", () => {
    const folder = world()
    refused(folder, () => fallBack(undefined, [KEY], DAY, folder), "open in no released language: " + KEY)
    newcomer(folder)
    refused(folder, () => fallBack(undefined, ["theme.newcomer", KEY], DAY, folder), "open in no released language: " + KEY)
    fallBack("it", [KEY], DAY, folder)
    refused(folder, () => fallBack("it", [KEY], DAY, folder), "already in English in it: " + KEY)
    refused(folder, () => fallBack("xx", [KEY], DAY, folder), "no such language or text: xx")
  })
})

describe("same-meaning", () => {
  const KEY = "ui.card.untitled"
  const english = (folder, text) => change(folder, "card/reference.json", (r) => { r[KEY].en = text })
  const write = (folder, code, text) => change(folder, "card/" + code + ".json", (texts) => { texts[KEY] = text })

  test("read, checked and contested stay as they were, with the day", () => {
    const folder = world()
    recordCheck("es", [KEY], folder)
    english(folder, "Meeting:")
    assert.deepEqual(keepMeaning(undefined, [KEY], folder), ["es " + KEY + ": same meaning, contested", "it " + KEY + ": same meaning, read on " + DAY, "pt-BR " + KEY + ": same meaning, read on " + DAY])
    assert.deepEqual(["es", "it", "pt-BR"].map((code) => labelIn(folder, code, KEY)), ["open, contested", "read", "read"])
    assert.equal(textIn(folder, "it", KEY).why, DAY)
    recordCheck("es", [], folder)
    english(folder, "Meeting")
    assert.deepEqual(keepMeaning("es", [KEY], folder), ["es " + KEY + ": same meaning, checked"])
    assert.deepEqual(["es", "it"].map((code) => labelIn(folder, code, KEY)), ["checked", "open, English changed"])
  })

  test("where the translation changed too it stays open, and the command says so", () => {
    const folder = world()
    english(folder, "Meeting:")
    write(folder, "it", "Incontro")
    assert.deepEqual(keepMeaning(undefined, [KEY], folder), ["pt-BR " + KEY + ": same meaning, read on " + DAY, "it " + KEY + ": still open, its translation changed too"])
    assert.deepEqual(["it", "pt-BR"].map((code) => labelIn(folder, code, KEY)), ["open, both changed", "read"])
    refused(folder, () => keepMeaning("it", [KEY], folder), "it " + KEY + ": still open, its translation changed too\nnothing to keep: " + KEY)
  })

  test("languages read with two different English texts: refused without a language, one at a time with it", () => {
    const folder = world()
    recordCheck("es", [], folder)
    english(folder, "Appointment")
    read(folder, "it", KEY)
    english(folder, "Appointment,")
    refused(folder, () => keepMeaning(undefined, [KEY], folder), KEY + " was read with different English texts: es and pt-BR with one, it with another. Name one language")
    keepMeaning("it", [KEY], folder)
    assert.deepEqual(["es", "it", "pt-BR"].map((code) => labelIn(folder, code, KEY)), ["open, English changed", "read", "open, English changed"])
  })

  test("in one language, a check older than the reading is not brought along", () => {
    const folder = world()
    recordCheck("es", [], folder)
    english(folder, "Appointment")
    read(folder, "es", KEY)
    english(folder, "Appointment,")
    const { en } = readJson("checks/es.json", folder).labels[KEY]
    keepMeaning("es", [KEY], folder)
    assert.deepEqual([labelIn(folder, "es", KEY), readJson("checks/es.json", folder).labels[KEY].en], ["read", en])
  })

  test("refused: nothing changed, an unknown key", () => {
    const folder = world()
    refused(folder, () => keepMeaning(undefined, [KEY], folder), "nothing to keep: " + KEY)
    refused(folder, () => keepMeaning(undefined, ["ui.card.nothing"], folder), "no such language or text: ui.card.nothing")
  })
})

describe("reopen", () => {
  const KEY = "ui.card.untitled"
  test("one language, or all of them; the check goes too, and its first count stays", () => {
    const folder = world()
    recordCheck("es", [KEY], folder)
    assert.deepEqual(reopen("it", [KEY], folder), ["it " + KEY + ": open"])
    assert.deepEqual(["it", "pt-BR"].map((code) => labelIn(folder, code, KEY)), ["open, new", "read"])
    const { first } = readJson("checks/es.json", folder)
    assert.deepEqual(reopen(undefined, [KEY], folder), ["es " + KEY + ": open", "pt-BR " + KEY + ": open"])
    assert.deepEqual(["es", "it", "pt-BR"].map((code) => labelIn(folder, code, KEY)), ["open, new", "open, new", "open, new"])
    assert.deepEqual(readJson("checks/es.json", folder).first, first)
    for (const code of ["es", "it", "pt-BR"]) assert.deepEqual(problems(code, folder), [])
  })

  test("a fallback in every language: it stays, and the command names it", () => {
    const folder = world()
    fallBack("es", ["theme.marine"], "2026-02-28", folder)
    assert.deepEqual(reopen(undefined, ["theme.marine"], folder),
      [...["it", "pt-BR"].flatMap((code) => MARINE.map((key) => code + " " + key + ": open")), ...MARINE.map((key) => "es " + key + ": still in English")])
    assert.deepEqual(["es", "it", "pt-BR"].map((code) => labelIn(folder, code, MARINE[2])), ["fallback", "open, new", "open, new"])
    assert.equal(textIn(folder, "es", MARINE[2]).why, "2026-02-28")
    refused(folder, () => reopen(undefined, ["theme.marine"], folder), MARINE.map((key) => "es " + key + ": still in English\n").join("") + "in no record: theme.marine")
  })

  test("a fallback in the language named: the choice is taken back, to write again", () => {
    const folder = world()
    fallBack("es", ["theme.marine"], DAY, folder)
    assert.deepEqual(reopen("es", ["theme.marine"], folder), MARINE.map((key) => "es " + key + ": open"))
    assert.equal(labelIn(folder, "es", MARINE[2]), "open, not written")
  })

  test("a text written after a fallback is reopened as any other", () => {
    const folder = world()
    fallBack("es", [KEY], DAY, folder)
    change(folder, "card/es.json", (texts) => { texts[KEY] = "Reunión" })
    assert.ok(reopen(undefined, [KEY], folder).includes("es " + KEY + ": open"))
    assert.ok(!Object.hasOwn(readJson("read/es.json", folder), KEY))
  })

  test("refused: in no record", () => {
    const folder = world()
    refused(folder, () => reopen("es", [KEY], folder), "in no record: " + KEY)
  })
})

/**
 * A copy of what the script needs, so that the command line itself runs on a copy of the sample (world()),
 * with the sample's released languages: its folder, and a function that runs it.
 */
const program = () => {
  const root = join(temporary, "program" + copies++)
  for (const path of ["tools/i18n.mjs", "tools/generated.mjs", "logic"]) cpSync(new URL("../" + path, import.meta.url), join(root, path), { recursive: true })
  const file = join(root, "logic/languages.mjs"), source = readFileSync(file, "utf8"), list = /(?<=RELEASED_LANGUAGES = )\[[^\]]*\]/
  assert.match(source, list)
  writeFileSync(file, source.replace(list, JSON.stringify(RELEASED)))
  cpSync(world(), join(root, "i18n"), { recursive: true })
  const run = (...args) => {
    // A server that calls "Title" another way in 500 projects, and no pause.
    const stub = "data:text/javascript," + encodeURIComponent("globalThis.setTimeout = (f) => setImmediate(f); globalThis.fetch = async (url) => new Response(url.includes('/Title?') ? '[{\"source\":\"Title\",\"target\":\"Altro\",\"sources_count\":500}]' : '[]')")
    const { status, stdout, stderr } = spawnSync(process.execPath, ["--import", stub, join(root, "tools/i18n.mjs"), ...args], { encoding: "utf8" })
    return { status, lines: stdout.split("\n").slice(0, -1), stderr }
  }
  return { folder: pathToFileURL(join(root, "i18n") + "/"), run }
}

describe("removed and renamed texts", () => {
  const [GONE, NEW] = ["ui.card.untitled", "ui.card.noTitle"]
  const CODES = ["es", "it", "pt-BR"]
  const reference = (folder, edit, area = "card") => change(folder, area + "/reference.json", edit)
  const remove = (folder, key) => reference(folder, (r) => { delete r[key] })
  /** Gives a text another key, in the same area or in another. */
  const rename = (folder, from, to, area = "card") => { const rules = readJson("card/reference.json", folder)[from]; remove(folder, from); reference(folder, (r) => { r[to] = rules }, area) }
  const reject = (folder, code, words) => writeFileSync(new URL("rejected/" + code + ".json", folder), JSON.stringify(words))
  const [VAGUE, LONG] = [{ vago: { why: "too vague", by: "person" } }, { lungo: { why: "too long", by: "checkers" } }]
  /** Without the lines on the English files, which the script always writes. */
  const said = ({ lines }) => lines.filter((line) => !line.startsWith("wrote "))
  /** Every file but the ones of the English. */
  const others = (folder) => Object.fromEntries(Object.entries(allFiles(folder)).filter(([path]) => !/\/(en|reference)\.json$/.test(path)))

  test("removed: out of every language, its records and its rejected words, and nothing else changes", () => {
    const { folder, run } = program()
    recordCheck("es", [TITLE], folder)
    reject(folder, "it", { [GONE]: VAGUE, "ui.card": LONG })
    reject(folder, "fil", { [GONE]: VAGUE })
    const before = Object.fromEntries(Object.entries(others(folder)).map(([path, text]) => [path, JSON.parse(text)]))
    remove(folder, GONE)
    const done = run()
    assert.equal(done.status, 0)
    assert.deepEqual(said(done).sort(), [...CODES.map((code) => "card/" + code), "read/it", "read/pt-BR", "checks/es", "rejected/it", "rejected/fil"].map((path) => "i18n/" + path + ".json " + GONE + ": gone from the English, taken out").sort())
    for (const [path, content] of Object.entries(before)) {
      delete content[GONE]
      if (path.startsWith("checks/")) delete content.labels[GONE]
      assert.equal(JSON.stringify(readJson(path, folder)), JSON.stringify(content), path)
    }
    assert.equal(readJson("checks/es.json", folder).first.contested, 1, "the count of the first check stays")
    for (const code of CODES) assert.deepEqual(problems(code, folder), [])
    assert.deepEqual(said(run()), [], "named once")
  })

  test("another key, the same English: the translations, the labels and the rejected words follow", () => {
    const { folder, run } = program()
    recordCheck("es", [GONE], folder)
    reject(folder, "it", { [GONE]: VAGUE, "ui.card": LONG })
    const texts = Object.fromEntries(CODES.map((code) => [code, readJson("card/" + code + ".json", folder)[GONE]]))
    rename(folder, GONE, NEW)
    assert.ok(said(run()).includes("i18n/read/it.json " + GONE + ": now " + NEW))
    for (const code of CODES) {
      assert.equal(readJson("card/" + code + ".json", folder)[NEW], texts[code])
      assert.deepEqual(problems(code, folder), [])
    }
    assert.deepEqual(CODES.map((code) => labelIn(folder, code, NEW)), ["open, contested", "read", "read"])
    assert.deepEqual(readJson("rejected/it.json", folder), { [NEW]: VAGUE, "ui.card": LONG })
  })

  test("a key that leaves the start its rejected words were said of takes them along", () => {
    const { folder, run } = program()
    reject(folder, "it", { "ui.card.untitled": VAGUE, "ui.card": LONG })
    rename(folder, GONE, "ui.panel.noTitle", "panel")
    assert.ok(said(run()).includes("i18n/rejected/it.json ui.card: its words are also under ui.panel.noTitle"))
    assert.deepEqual(readJson("rejected/it.json", folder), { "ui.panel.noTitle": { ...VAGUE, ...LONG }, "ui.card": LONG })
  })

  test("a key that changes area: the translation changes file", () => {
    const { folder, run } = program()
    const text = readJson("card/it.json", folder)[GONE]
    rename(folder, GONE, "ui.panel.noTitle", "panel")
    run()
    assert.deepEqual([readJson("card/it.json", folder)[GONE], readJson("card/it.json", folder)["ui.panel.noTitle"], readJson("panel/it.json", folder)["ui.panel.noTitle"]], [undefined, undefined, text])
    assert.deepEqual([problems("it", folder), labelIn(folder, "it", "ui.panel.noTitle")], [[], "read"])
  })

  test("already written under the new key: that one stays, and is not read", () => {
    const { folder, run } = program()
    rename(folder, GONE, NEW)
    change(folder, "card/it.json", (texts) => { texts[NEW] = "Un altro testo" })
    run()
    assert.deepEqual([readJson("card/it.json", folder)[NEW], labelIn(folder, "it", NEW), problems("it", folder)], ["Un altro testo", "open, text changed", []])
  })

  test("two keys gone and one new with the same English: open, and the command says why", () => {
    const { folder, run } = program()
    reference(folder, (r) => { r["ui.card.twin"] = { ...r[GONE] } })
    run()
    remove(folder, GONE); rename(folder, "ui.card.twin", NEW)
    assert.ok(said(run()).includes(NEW + ": new, with the English of " + GONE + " and ui.card.twin: which one changed key cannot be told, so it is to write again"))
    assert.equal(labelIn(folder, "it", NEW), "open, not written")
    reference(folder, (r) => { r["ui.card.a"] = { ...r[NEW] }; r["ui.card.b"] = { ...r[NEW] }; delete r[NEW] })
    assert.equal(said(run()).filter((line) => line.includes("cannot be told")).length, 2, "one gone and two new")
  })

  test("a start with no text left goes from the rejected words; one that never had any stays, for the tests to name", () => {
    const { folder, run } = program()
    reject(folder, "it", { "ui.card.field": VAGUE, "ui.card.feild": LONG })
    reference(folder, (r) => { for (const key of Object.keys(r)) if (key.startsWith("ui.card.field.")) delete r[key] })
    assert.ok(said(run()).includes("i18n/rejected/it.json ui.card.field: gone from the English, taken out"))
    assert.deepEqual(readJson("rejected/it.json", folder), { "ui.card.feild": LONG })
  })

  test("a key a translator misspelled stays in its file, and is named", () => {
    const { folder, run } = program()
    change(folder, "card/es.json", (texts) => { texts["ui.card.untitlde"] = "x" })
    run()
    assert.deepEqual(problems("es", folder), ["es ui.card.untitlde: not in the English of card"])
  })

  test("nothing removed: no language and no record is written, whatever its form", () => {
    const { folder, run } = program()
    recordCheck("es", [], folder)
    reject(folder, "it", { [GONE]: VAGUE })
    // One line, not as the script writes it: written again, it would differ.
    for (const path of ["read/it.json", "checks/es.json", "card/it.json"]) change(folder, path, () => {})
    const before = others(folder)
    assert.deepEqual(said(run()), [])
    assert.deepEqual(others(folder), before)
  })

  test("only comparing: every file stays", () => {
    const { folder, run } = program()
    remove(folder, GONE)
    const before = allFiles(folder)
    assert.equal(run("--check").status, 1, "en.json is out of date")
    assert.deepEqual(allFiles(folder), before)
  })

  test("a reference or an English file that is missing, a broken record or a broken English file: an error with its name, and nothing is written", () => {
    for (const [spoil, name] of [[(folder) => rmSync(new URL("card/reference.json", folder)), "i18n/card/reference.json"], [(folder) => rmSync(new URL("card/en.json", folder)), "i18n/card/en.json"], [(folder) => writeFileSync(new URL("read/pt-BR.json", folder), "{"), "i18n/read/pt-BR.json"], [(folder) => writeFileSync(new URL("card/en.json", folder), "<<<<<<<"), "i18n/card/en.json"]]) {
      const { folder, run } = program()
      remove(folder, GONE)
      spoil(folder)
      const before = allFiles(folder)
      const { status, lines, stderr } = run()
      assert.deepEqual([status, lines], [1, []])
      assert.ok(stderr.includes(name), stderr)
      assert.doesNotMatch(stderr, /\n\s+at /, "a message, not a stack")
      assert.deepEqual(allFiles(folder), before)
    }
  })
})

describe("the report", () => {
  test("a row for each language, always in the same form", () => {
    const folder = world()
    const before = table(languages(folder), folder)
    assert.deepEqual(before, [
      "language  label    released  read  checked  fallback  open",
      "es        open     no           0        0         0    44",
      "it        read     yes         44        0         0     0",
      "pt-BR     read     yes         44        0         0     0"])
    recordCheck("es", [], folder); read(folder, "es", "ui.card"); fallBack("es", ["theme"], DAY, folder)
    const after = table(languages(folder), folder)
    assert.deepEqual(after.filter((line, i) => line !== before[i]).map((line) => line.slice(0, 2)), ["es"], "only the language that changed")
    assert.equal(after[1].length, before[1].length)
  })

  test("of one language: its row, then every text no person has read, the heaviest first", () => {
    const folder = world({ ...EASY, es: { title: says("Titolo", 390, 400) } })
    assert.deepEqual(report("it", folder), [...table(["it"], folder), "common labels among the three most used translations: 1 of 1"])
    fallBack("it", ["ui.card.untitled", "theme.boss.angry"], "2026-02-28", folder)
    assert.deepEqual(report("it", folder).slice(3), ["fallback  2026-02-28       1.00  theme.boss.angry", "fallback  2026-02-28       0.50  ui.card.untitled"])
    recordCheck("es", ["ui.card.untitled"], folder)
    const lines = report("es", folder)
    assert.equal(lines[2], "contested at the first check: 1 of 35 labels")
    for (const line of ["open      contested        1.00  ui.card.untitled", "open      needs a person   1.00  ui.card.button.join", "open      new              1.00  theme.boss.angry", "checked                    0.50  ui.card.field.end"]) assert.ok(lines.includes(line), line + "\n" + lines.join("\n"))
    const weights = lines.slice(4).map((line) => Number(line.slice(27, 31)))
    assert.deepEqual([weights.length, weights], [44, [...weights].sort((a, b) => b - a)])
    assert.throws(() => report("xx", folder), /no such language or text: xx/)
  })

  test("a person changes what the checkers passed: 3 of 20", () => {
    const folder = world()
    const light = keysOf(folder, "es", ({ key, weight }) => isLabelKey(key) && weight < 1).slice(0, 21)
    const write = (key, text) => change(folder, (key.startsWith("ui.card.") ? "card" : "panel") + "/es.json", (texts) => { texts[key] = text })
    const said = () => report("es", folder).filter((line) => line.startsWith("changed by a person"))
    recordCheck("es", [light[20]], folder)
    assert.deepEqual(said(), [], "nothing to count yet")
    for (const key of light.slice(0, 3)) write(key, "otra cosa")
    read(folder, "es", ...light)
    assert.deepEqual(said(), ["changed by a person after a check: 3 of 20 labels passed"], "the contested one is not counted")

    // Contested, written again, passed by a second check, then changed by a person: it counts.
    const [again] = keysOf(folder, "es", ({ key, label, weight }) => isLabelKey(key) && label === "checked" && weight < 1)
    recordCheck("es", [again], folder)
    write(again, "primera"); recordCheck("es", [], folder)
    write(again, "segunda"); read(folder, "es", again)
    assert.deepEqual(said(), ["changed by a person after a check: 4 of 21 labels passed"])

    // The English changes, before the person reads or after: out of both numbers.
    change(folder, (again.startsWith("ui.card.") ? "card" : "panel") + "/reference.json", (r) => { r[again].en = "Another English" })
    assert.deepEqual(said(), ["changed by a person after a check: 3 of 20 labels passed"], "to read again")
    read(folder, "es", again)
    assert.deepEqual(said(), ["changed by a person after a check: 3 of 20 labels passed"], "read after the change")
  })
})

describe("a check by two checkers", () => {
  const [UNTITLED, BEFORE] = ["ui.card.untitled", "ui.card.countdown.before"]
  const write = (folder, key, text) => change(folder, "card/es.json", (texts) => { texts[key] = text })
  const record = (folder) => readJson("checks/es.json", folder)

  test("a contested label weighs 1, until its text changes or a person reads it as it is", () => {
    const folder = world()
    assert.deepEqual(recordCheck("es", [UNTITLED, BEFORE], folder), { labels: 35, contested: 2 })
    assert.deepEqual([UNTITLED, BEFORE, TITLE].map((key) => weightOf(folder, "es", key)), [1, 1, 0.5])
    assert.equal(weightOf(folder, "it", UNTITLED), 0.5, "in that language alone")
    write(folder, UNTITLED, "Reunión")
    read(folder, "es", BEFORE)
    assert.deepEqual([UNTITLED, BEFORE].map((key) => weightOf(folder, "es", key)), [0.5, 0.5])
  })

  test("the first result stays: how many labels were read then, and how many contested", () => {
    const folder = world()
    read(folder, "es", TITLE)
    recordCheck("es", [UNTITLED], folder)
    write(folder, UNTITLED, "Reunión")
    assert.deepEqual(recordCheck("es", [], folder), { labels: 34, contested: 0 })
    assert.deepEqual(record(folder).first, { labels: 34, contested: 1 })
    assert.deepEqual(problems("es", folder), [])
  })

  test("the labels a person has read are left alone, and a line of a character is no label", () => {
    const folder = world()
    recordCheck("es", [], folder)
    const kept = record(folder).labels[UNTITLED]
    write(folder, UNTITLED, "Reunión"); read(folder, "es", UNTITLED)
    recordCheck("es", [], folder)
    assert.deepEqual(record(folder).labels[UNTITLED], kept, "what a person changed can still be counted")
    assert.ok(!Object.keys(record(folder).labels).some((key) => key.startsWith("theme.")))
  })

  test("refused: an unknown language or key, a label that was not to check, nothing to check", () => {
    const folder = world()
    read(folder, "es", UNTITLED)
    for (const [code, names, said] of [["xx", [], "no such language or text: xx"], ["../card/it", [], "no such language or text: ../card/it"], ["es", ["ui.card.nothing"], "no such language or text: ui.card.nothing"],
      ["es", ["theme.boss.angry"], "not among the labels to check: theme.boss.angry"], ["es", [UNTITLED], "not among the labels to check: " + UNTITLED], ["it", [], "nothing to check in it"]])
      refused(folder, () => recordCheck(code, names, folder), said)
  })

  test("a record that is not as the script writes it is named", () => {
    const wrong = [
      [(c) => { c.first = {} }, "checks/es.json: no valid count of the first check"],
      [(c) => { c.first = { labels: 0, contested: 0 } }, "checks/es.json: no valid count of the first check"],
      [(c) => { c.first = { labels: 35 } }, "checks/es.json: no valid count of the first check"],
      [(c) => { delete c.first }, "checks/es.json: no valid count of the first check"],
      [(c) => { delete c.labels[UNTITLED].contested }, UNTITLED + ": not a valid entry of the check record"],
      [(c) => { c.labels[UNTITLED].contested = 0 }, UNTITLED + ": not a valid entry of the check record"],
      [(c) => { c.labels["ui.card.gone"] = c.labels[UNTITLED] }, "ui.card.gone: in the check record, not in the English"]
    ]
    for (const [edit, said] of wrong) {
      const folder = world()
      recordCheck("es", [], folder)
      change(folder, "checks/es.json", edit)
      assert.deepEqual(problems("es", folder), ["es " + said])
    }
  })

  test("the list to check: each label with all its rules, a shared entry once, before its first label", () => {
    const folder = world()
    read(folder, "es", UNTITLED)
    const lines = listToCheck("es", folder)
    const rules = { ...readJson("card/reference.json", folder), ...readJson("panel/reference.json", folder) }
    const keys = keysOf(folder, "es", ({ key, label }) => isLabelKey(key) && label !== "read")
    assert.deepEqual(lines.filter((line) => keys.includes(line) || line === UNTITLED), keys)
    const at = lines.indexOf(TITLE)
    assert.deepEqual(lines.slice(at, lines.indexOf("", at)), [TITLE, "  English: title", "  es: titolo", ...Object.entries(rules[TITLE]).filter(([field]) => field !== "en").map(([field, value]) => "  " + field + ": " + (typeof value === "string" ? value : JSON.stringify(value)))])
    const before = lines.indexOf(BEFORE)
    assert.ok(rules[BEFORE].when && lines.slice(before, lines.indexOf("", before)).includes("  when: " + rules[BEFORE].when))
    for (const start of ["", ...["ui", "ui.card", "ui.card.notice", "ui.panel", "ui.panel.button"].map((s) => " under " + s)]) {
      const places = lines.flatMap((line, i) => line === "For every text" + start ? [i] : [])
      assert.equal(places.length, 1, start)
      const first = keys.find((key) => key.startsWith(start.replace(" under ", "") + (start ? "." : "")))
      assert.ok(places[0] < lines.indexOf(first), start)
    }
    assert.ok(lines.some((line) => line.startsWith("  names: ") && line.includes("Ominous")))
    assert.ok(!lines.some((line) => line.startsWith("For every text under theme")))
  })

  test("the whole list again after a correction, without what is not written; an unknown language is refused", () => {
    const folder = world()
    const all = listToCheck("es", folder)
    recordCheck("es", [UNTITLED], folder)
    assert.deepEqual(listToCheck("es", folder), all)
    write(folder, UNTITLED, "Reunión")
    assert.ok(listToCheck("es", folder).includes("  es: Reunión"))
    change(folder, "card/es.json", (texts) => { delete texts[TITLE] })
    assert.ok(!listToCheck("es", folder).includes(TITLE))
    for (const list of [listToCheck, blindList]) assert.throws(() => list("../card/it", folder), /no such language or text/)
  })

  test("blind: only the longer labels and the ones contested before, with their values and forms, and nothing that tells the meaning", () => {
    const folder = world()
    change(folder, "card/reference.json", (r) => {
      Object.assign(r, { "ui.card.x1": { en: "one two three four", where: "W1", when: "SECRET" }, "ui.card.x2": { en: "one two three", where: "W2" }, "ui.card.x3": { en: "one\ntwo", where: "W3" },
        "ui.card.x4": { en: "in %1", where: "W4", args: { "%1": { is: "SECRET", example: "12:34" } } }, "ui.card.x5": { en: { one: "%1 day", other: "%1 days" }, where: "W5", args: { "%1": { is: "days", example: "7" } } }, "ui.card.x6": { en: "one", where: "W6" } })
    })
    change(folder, "card/es.json", (texts) => { Object.assign(texts, { "ui.card.x1": "uno dos", "ui.card.x2": "tres", "ui.card.x3": "uno\ndos", "ui.card.x4": "en %1", "ui.card.x5": { one: "%1 día", many: "%1 de días", other: "%1 días" }, "ui.card.x6": "uno" }) })
    recordCheck("es", ["ui.card.x6"], folder)
    const lines = blindList("es", folder), text = lines.join("\n")
    for (const [shown, where] of [['"uno dos"', "W1"], ['"uno\\ndos"', "W3"], ['"en 12:34"', "W4"], ['"7 día" / "7 de días" / "7 días"', "W5"], ['"uno"', "W6"]])
      assert.ok(new RegExp("^\\d+\\. " + shown.replaceAll("\\", "\\\\") + "\n   where: " + where + "$", "m").test(text), shown)
    assert.ok(!text.includes("W2") && !text.includes("SECRET") && !/%[1-9]/.test(text) && !text.includes("ui.card.") && !text.includes("ui.panel."))
    assert.equal(lines.filter((line) => /^\d+\. /.test(line)).length, lines.filter((line) => line.startsWith("   where: ")).length)
  })

  test("for a person: the texts named, numbered, with the English, no rule for writers, and the keys at the end", () => {
    const folder = world()
    change(folder, "card/es.json", (texts) => { delete texts[UNTITLED] })
    const rules = readJson("card/reference.json", folder)
    const lines = listForPerson("es", ["ui.card.button.join", UNTITLED], folder), text = lines.join("\n")
    assert.deepEqual(lines.slice(-3), ["Keys, not for the person:", "1. " + UNTITLED, "2. ui.card.button.join"], "in the order of the English")
    const list = lines.slice(0, -3)
    assert.ok(list.some((line) => /^\d\. \(not written: the English shows\)$/.test(line)) && list.includes("   English: \"" + rules[UNTITLED].en + "\""), text)
    for (const field of ["where", "when"]) if (rules["ui.card.button.join"][field]) assert.ok(list.includes("   " + field + ": " + rules["ui.card.button.join"][field]), field)
    assert.ok(!/%[1-9]|ui\.card|max:|note:|must:/.test(list.join("\n")), text)
    assert.deepEqual(listForPerson("it", ["theme"], folder).filter((line) => /^\d+\. "/.test(line)).length, 9, "one that was read too")
    assert.throws(() => listForPerson("es", ["ui.card.nothing"], folder), /no such language or text/)
    fallBack("es", [UNTITLED], DAY, folder)
    const chosen = listForPerson("es", ["ui.card.button.join", UNTITLED], folder)
    assert.deepEqual(chosen.filter((line, i) => line !== lines[i]), ["1. (in English on purpose)"], "nothing else changes")
  })
})

describe("the command line", () => {
  const [KEY, JOIN] = ["ui.card.untitled", "ui.card.button.join"]

  test("status --check: fails for an open text of a released language, and for one named", () => {
    const { folder, run } = program()
    assert.deepEqual([run("status", "--check").status, run("status", "--check").lines], [0, ["every released language: no text is open"]], "Spanish is open, and not released")
    change(folder, "card/reference.json", (r) => { r[KEY].en = "Meet" })
    const { status, lines, stderr } = run("status", "--check")
    assert.deepEqual([status, lines], [1, []])
    assert.equal(stderr, "it " + KEY + ": open, English changed\npt-BR " + KEY + ": open, English changed\nFor the maintainer: docs/contributing/translations.md, \"For the maintainer\"\n")
    for (const code of ["en", ...languages(folder)]) assert.deepEqual(problems(code, folder), [], "the unit tests have nothing to say of it")
    assert.equal(run("status", "es", "--check").status, 1)
    run("same-meaning", KEY)
    assert.deepEqual(["it", "--check"].map((arg) => run("status", arg).status), [0, 0])
    assert.deepEqual(run("status", "--check", "it").lines, ["it: no text is open"])
  })

  test("each command says what it did", () => {
    const { folder, run } = program()
    assert.deepEqual(run("status").lines, table(languages(folder), folder))
    assert.deepEqual(run("status", "es").lines, report("es", folder))
    assert.deepEqual(run("checked", "es", "--contested", KEY, "ui.card.field").lines, ["es: 35 labels checked, 6 contested"])
    assert.deepEqual(run("texts", "es").lines, listToCheck("es", folder))
    assert.deepEqual(run("texts", "es", "--blind").lines, blindList("es", folder))
    assert.deepEqual(run("texts", "es", KEY).lines, listForPerson("es", [KEY], folder))
    assert.deepEqual(run("read", "es", KEY, JOIN).lines, ["es: 2 read"])
    assert.deepEqual(run("reopen", "es", KEY).lines, ["es " + KEY + ": open"])
    assert.match(run("fallback", "es", KEY).lines.join("\n"), new RegExp("^es " + KEY.replaceAll(".", "\\.") + ": in English; it was \"[^\"]+\"$"))
    assert.match(textIn(folder, "es", KEY).why, /^\d{4}-\d\d-\d\d$/)
    assert.deepEqual(run("reopen", KEY).lines, ["it " + KEY + ": open", "pt-BR " + KEY + ": open", "es " + KEY + ": still in English"], "a key first: every language")
    assert.deepEqual(run("read", "es", "ui", "theme").lines, ["es: 43 read, 1 in English on purpose"])
    assert.deepEqual(run("texts", "it", "--blind").lines, ["nothing to check"])
    assert.match(run("measure", "it").lines.join("\n"), /^labels asked: \d+, with an answer: 1$/)
  })

  test("a list longer than a pipe holds arrives whole", () => {
    const { folder, run } = program()
    change(folder, "card/reference.json", (r) => { r[KEY].note = "x".repeat(500_000) })
    const { status, lines } = run("texts", "es")
    assert.equal(status, 0)
    // Not deepEqual: a failure would print the whole list.
    assert.ok(lines.join("\n") === listToCheck("es", folder).join("\n"), lines.length + " lines arrived")
  })

  test("refused: what is wrong, with status 1; wrong arguments, with 2; nothing is written", () => {
    const { folder, run } = program()
    const before = allFiles(folder)
    for (const [args, said] of [[["status", "xx"], "no such language or text: xx"], [["status", "xx", "--check"], "no such language or text: xx"], [["read", "it", "ui.card.nothing"], "no such language or text: ui.card.nothing"], [["fallback", KEY], "open in no released language: " + KEY], [["fallback", "card.untitled", KEY], "no such language or text: card.untitled"]])
      assert.deepEqual([run(...args).status, run(...args).stderr], [1, said + "\n"], args.join(" "))
    // `checked es <key>` beside `read es <key>` would say the opposite.
    for (const args of [["nothing"], ["constructor"], ["status", "it", "es"], ["status", "--record"], ["measure"], ["measure", "it", "es"], ["read", "it"], ["texts"], ["texts", "es", "--blind", KEY], ["texts", "es", KEY, "--blind"], ["checked"], ["checked", "es", KEY], ["checked", "es", "--contested"], ["fallback"], ["fallback", "it"], ["same-meaning"], ["reopen", "it"]])
      assert.deepEqual([run(...args).status, run(...args).stderr.split("\n")[0]], [2, "usage: tools/i18n.mjs [--check]"], args.join(" "))
    assert.deepEqual(allFiles(folder), before)
  })
})

describe("rejected words", () => {
  const [KEY, CHANGES] = ["ui.card.untitled", "ui.panel.value.changes"]
  /** The problems of Italian with some texts, and words rejected for some keys. */
  const found = (texts, rejected, code = "it") => {
    const folder = copyWith({})
    change(folder, "card/" + code + ".json", (t) => { if (KEY in texts) t[KEY] = texts[KEY] })
    change(folder, "panel/" + code + ".json", (t) => { if (CHANGES in texts) t[CHANGES] = texts[CHANGES] })
    writeFileSync(new URL("rejected/" + code + ".json", folder), JSON.stringify(Object.fromEntries(Object.entries(rejected).map(([key, word]) => [key, { [word]: { why: "too vague", by: "person" } }]))))
    return problems(code, folder)
  }

  test("one that comes back is named with its reason, other capitals and a key above included", () => {
    for (const key of [KEY, "ui.card", "ui"])
      assert.deepEqual(found({ [KEY]: "Un INCONTRO" }, { [key]: "incontro" }), ["it " + KEY + ": has the rejected 'incontro': too vague"], key)
  })

  test("a phrase is its words in a row, and every plural form is read", () => {
    assert.equal(found({ [KEY]: "Da oggi, in poi" }, { [KEY]: "oggi in poi" }).length, 1)
    assert.deepEqual(found({ [KEY]: "In poi oggi" }, { [KEY]: "oggi in poi" }), [])
    assert.deepEqual(found({ [CHANGES]: { one: "%1 ritocco", other: "%1 modifiche" } }, { [CHANGES]: "ritocco" }), ["it " + CHANGES + ": has the rejected 'ritocco': too vague"])
  })

  test("another accent is another word, and an accent does not end one", () => {
    assert.deepEqual(found({ [KEY]: "Nao" }, { [KEY]: "não" }, "pt-BR"), [])
    assert.equal(found({ [KEY]: "Não" }, { [KEY]: "não" }, "pt-BR").length, 1)
    assert.deepEqual(found({ [KEY]: "Perché no" }, { [KEY]: "perch" }), [])
  })

  test("the capitals of the language, and two letters that stay two", () => {
    for (const text of ["İptal", "İPTAL", "Önce iptal"]) assert.ok(hasWords(text, "iptal", "tr"), text)
    assert.ok(hasWords("KAPALI", "kapalı", "tr"))
    assert.ok(!hasWords("Kapali", "kapalı", "tr"))
  })

  test("free in another text, and inside a longer word", () => {
    assert.deepEqual(found({ [KEY]: "Incontro" }, { "ui.card.button": "incontro", "ui.card.unt": "incontro" }), [])
    assert.deepEqual(found({ [KEY]: "Incontrovertibile" }, { [KEY]: "incontro" }), [])
  })

  test("a language that writes no spaces", () => {
    assert.ok(hasWords("設定を保存しました", "保存", "ja"))
    assert.ok(!hasWords("設定を開く", "保存", "ja"))
    assert.ok(hasWords("打开会议室", "会议", "zh-CN"), "two words for the test, in a longer one")
  })

  test("a particle glued to the word makes another word", () => {
    assert.ok(hasWords("회의 시작", "회의", "ko"))
    assert.ok(!hasWords("회의를 시작합니다", "회의", "ko"))
    assert.ok(hasWords("회의를 시작합니다", "회의를", "ko"))
  })
})
