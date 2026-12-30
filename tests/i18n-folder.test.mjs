// The rules of tests/language-checks.mjs and the records of tools/i18n.mjs, on copies of
// tests/i18n-sample/ in a temporary folder: each rule must catch a language made wrong on purpose.
// Never on i18n/: a language or a label added there changes nothing here.
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { after, describe, test } from "node:test"
import { pathToFileURL } from "node:url"
import { AREAS, TELL, WEIGHTS, allAreas, blindList, check, english, languages, listToCheck, measure, plain, readJson, recordStatus, report, review, standingOf, statusChanges, tally, unread, wouldChange } from "../tools/i18n.mjs"
import { FILE_MAX, hasWords, problems } from "./language-checks.mjs"

const temporary = mkdtempSync(join(tmpdir(), "ominous-i18n-"))
after(() => rmSync(temporary, { recursive: true, force: true }))

const DAY = "2026-01-31"
/** The sample as the tool would keep it: with the English files, every text read by a person, and no evidence. */
const SAMPLE = pathToFileURL(join(temporary, "sample") + "/")
cpSync(new URL("i18n-sample/", import.meta.url), SAMPLE, { recursive: true })
for (const area of Object.keys(AREAS)) writeFileSync(new URL(area + "/en.json", SAMPLE), JSON.stringify(english(area, SAMPLE), null, 2) + "\n")
for (const name of ["evidence", "rejected"]) mkdirSync(new URL(name, SAMPLE))
review("reviewed", languages(SAMPLE), ["ui", "theme"], DAY, SAMPLE)
recordStatus(SAMPLE)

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

  test("the copy itself has no problem", () => { for (const code of ["en", "it", "pt-BR"]) assert.deepEqual(problems(code, copyWith({})), []) })
})

describe("the record of what a person has read", () => {
  const why = (folder, code = "it") => Object.fromEntries(unread(code, folder).map((u) => [u.key, u.why]))
  const KEY = "ui.card.untitled"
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
    assert.deepEqual(Object.keys(record), Object.keys(allAreas((area) => english(area, folder))))
  })

  test("a change of the translation or of the English makes it unread; valid keeps the date", () => {
    const folder = copyWith({})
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
    const folder = copyWith({})
    review("reread", languages(folder), ["ui.card.field"], "2026-02-28", folder)
    for (const code of languages(folder)) {
      assert.deepEqual(Object.values(why(folder, code)), Array(5).fill("read again"), code)
      assert.equal(readJson("reviews/" + code + ".json", folder)["ui.card.field.end"].lastReview, "2026-01-31")
    }
  })

  test("the start of a name is not the start of a key", () => {
    const folder = copyWith({})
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

/** Writes a file of a copy, from what it holds now. */
const change = (folder, file, edit) => {
  const content = readJson(file, folder)
  edit(content)
  writeFileSync(new URL(file, folder), JSON.stringify(content))
}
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
  recordStatus(folder)
  return folder
}
const read = (folder, code, ...names) => review("reviewed", [code], names, DAY, folder)
const weightOf = (folder, code, key) => standingOf(code, folder).texts.find((text) => text.key === key).weight
const statusIn = (folder, code) => standingOf(code, folder).status
const keysOf = (folder, code, test) => standingOf(code, folder).texts.filter(test).map(({ key }) => key)
const isLabelKey = (key) => key.startsWith("ui.")
const near = (value, wanted, what) => assert.ok(Math.abs(value - wanted) < 0.005, what + ": " + value + ", not " + wanted)
/** "Title": "Titolo" in Italian and in this Spanish, "Título" in Portuguese. */
const TITLE = "ui.card.field.title"
/** "Title" as nearly every project writes it, in the two languages people have read. */
const EASY = { it: { title: says("Titolo", 390, 400) }, "pt-BR": { title: says("Título", 390, 400) } }

describe("the weight of a text", () => {
  test("a common label is close to 0", () => {
    const folder = world({ ...EASY, es: { title: says("Titolo", 390, 400) } })
    assert.ok(weightOf(folder, "es", TITLE) < 0.05)
    assert.equal(standingOf("es", folder).texts.find(({ key }) => key === TITLE).common, true)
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
    change(folder, "card/reference.json", (r) => { r["ui.card.field"] = { calculable: false } })
    const { texts } = standingOf("es", folder)
    for (const { key, weight } of texts.filter(({ key }) => key.startsWith("theme.") || key.startsWith("ui.card.field."))) assert.equal(weight, 1, key)
    assert.ok(texts.some(({ key }) => key === "theme.newcomer.relaxed"))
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

describe("the status of a language", () => {
  test("read whole: reviewed, with no check by reviewers", () => {
    const folder = world()
    assert.equal(statusIn(folder, "es"), "ai")
    read(folder, "es", "ui", "theme")
    assert.equal(statusIn(folder, "es"), "reviewed")
  })

  test("a character's line not read, a new character's included: ai", () => {
    const folder = world()
    read(folder, "es", "ui", ...keysOf(folder, "es", ({ key }) => key.startsWith("theme.") && key !== "theme.boss.angry"))
    assert.equal(statusIn(folder, "es"), "ai")
    read(folder, "es", "theme")
    assert.equal(statusIn(folder, "es"), "reviewed")
    change(folder, "themes/reference.json", (r) => { r["theme.newcomer.relaxed"] = { en: "Hello", max: 40 } })
    assert.deepEqual(["es", "it"].map((code) => statusIn(folder, code)), ["ai", "ai"])
  })

  test("a heavy text changes: ai until a person reads it", () => {
    const folder = world()
    change(folder, "card/reference.json", (r) => { r["ui.card.button.join"].en = "Enter %1" })
    assert.equal(statusIn(folder, "it"), "ai")
    read(folder, "it", "ui.card.button.join")
    assert.equal(statusIn(folder, "it"), "reviewed")
  })

  test("a light label added to a language read whole: still reviewed, and named", () => {
    const folder = world()
    change(folder, "card/reference.json", (r) => { r["ui.card.extra"] = { en: "Extra words here", max: 40 } })
    assert.equal(statusIn(folder, "it"), "reviewed")
    assert.ok(report("it", folder).includes("    0.50  new         ui.card.extra"), report("it", folder).join("\n"))
  })

  test("the heavy texts read and the others checked by nobody: ai", () => {
    const folder = world()
    read(folder, "es", ...keysOf(folder, "es", ({ weight }) => weight >= WEIGHTS.heavy))
    assert.equal(statusIn(folder, "es"), "ai")
  })

  test("just at 90% of the labels' weight, and just under", () => {
    const folder = world()
    const light = keysOf(folder, "it", ({ key, weight }) => isLabelKey(key) && weight === 0.5)
    const all = standingOf("it", folder).texts.filter(({ key }) => isLabelKey(key)).reduce((sum, { weight }) => sum + weight, 0)
    const most = Math.floor(all * (1 - WEIGHTS.reviewed) / 0.5 + 1e-9)
    const without = (n) => { change(folder, "reviews/it.json", (record) => { for (const key of light.slice(0, n)) delete record[key] }); return statusIn(folder, "it") }
    assert.deepEqual([without(most), without(most + 1)], ["reviewed", "ai"])
  })

  test("a label just under 0.8 and just over, not read", () => {
    const nobody = (n) => ({ title: says("another word", 0, n) })
    for (const [projects, status] of [[5, "reviewed"], [6, "ai"]]) {
      const folder = world({ it: nobody(projects), "pt-BR": nobody(projects) })
      change(folder, "reviews/it.json", (record) => { delete record[TITLE] })
      near(weightOf(folder, "it", TITLE), projects === 5 ? 0.783 : 0.805, "the weight")
      assert.equal(statusIn(folder, "it"), status, projects + " projects")
    }
  })

  test("the report, with evidence and without", () => {
    const folder = world({ ...EASY, es: { title: says("Titolo", 390, 400) } })
    assert.deepEqual(report("it", folder), ["it: reviewed", "  read by a person: 9 of 9 lines of the characters, 100% of the labels' weight", "  common labels: 1 of 1 among the three most used translations", "  nothing to read"])
    read(folder, "es", "theme.boss", "ui.card.field.end")
    const lines = report("es", folder)
    assert.equal(lines[0], "es: ai")
    assert.match(lines[1], /^ {2}read by a person: 3 of 9 lines of the characters, 2% of the labels' weight$/)
    assert.equal(lines[2], "  common labels: 1 of 1 among the three most used translations")
    assert.equal(lines[3], "  " + (lines.length - 4) + " to read, the heaviest first:")
    const weights = lines.slice(4).map((line) => Number(line.trim().split(" ")[0]))
    assert.deepEqual(weights, [...weights].sort((a, b) => b - a))
    writeFileSync(new URL("evidence/es.json", folder), "{}")
    assert.equal(report("es", folder)[2], "  common labels: no evidence yet")
  })
})

/**
 * A copy of what the script needs, so that the command line itself runs on a copy of the sample (world()):
 * its folder, a function that runs it, and one that reads the recorded status.
 */
const program = () => {
  const root = join(temporary, "program" + copies++)
  for (const path of ["tools/i18n.mjs", "tools/generated.mjs", "logic"]) cpSync(new URL("../" + path, import.meta.url), join(root, path), { recursive: true })
  cpSync(world(), join(root, "i18n"), { recursive: true })
  const run = (...args) => {
    // A server that calls "Title" another way in 500 projects, and no pause.
    const stub = "data:text/javascript," + encodeURIComponent("globalThis.setTimeout = (f) => setImmediate(f); globalThis.fetch = async (url) => new Response(url.includes('/Title?') ? '[{\"source\":\"Title\",\"target\":\"Altro\",\"sources_count\":500}]' : '[]')")
    const { status, stdout, stderr } = spawnSync(process.execPath, ["--import", stub, join(root, "tools/i18n.mjs"), ...args], { encoding: "utf8" })
    return { status, lines: stdout.split("\n").slice(0, -1), stderr }
  }
  const folder = pathToFileURL(join(root, "i18n") + "/")
  return { folder, run, recorded: () => readFileSync(new URL("status.json", folder), "utf8") }
}

describe("a text that is gone leaves the records", () => {
  const GONE = "ui.card.untitled"
  const bytes = (folder, path) => readFileSync(new URL(path, folder), "utf8")
  /** Every record of a copy where Spanish has been checked, as it is on disk. */
  const records = (folder) => ["reviews/it.json", "reviews/pt-BR.json", "checks/es.json"].map((path) => bytes(folder, path))
  /** Takes a text out as the guide says: out of the reference and of every language. */
  const remove = (folder, key) => { for (const file of ["reference", "it", "pt-BR", "es"]) change(folder, "card/" + file + ".json", (texts) => { delete texts[key] }) }

  test("one that a person had read: named for each language, and nothing else changes", () => {
    const { folder, run } = program()
    const before = Object.fromEntries(["it", "pt-BR"].map((code) => [code, readJson("reviews/" + code + ".json", folder)]))
    remove(folder, GONE)
    assert.ok(problems("it", folder).includes("it " + GONE + ": in the review record, not in the English"))
    const { status, lines } = run()
    assert.equal(status, 0)
    assert.deepEqual(lines.filter((line) => line.includes(GONE)), ["it", "pt-BR"].map((code) => code + " " + GONE + ": gone from the English, taken out of the review record"))
    for (const code of ["it", "pt-BR"]) {
      const { [GONE]: gone, ...others } = before[code]
      assert.ok(gone)
      assert.equal(JSON.stringify(readJson("reviews/" + code + ".json", folder)), JSON.stringify(others))
      assert.deepEqual(problems(code, folder), [])
    }
    assert.deepEqual(run().lines.filter((line) => line.includes(GONE)), [], "named once")
  })

  test("one that two reviewers had checked: the count of the first check stays", () => {
    const { folder, run } = program()
    check("es", [TITLE], folder)
    const { first, labels: { [GONE]: gone, ...others } } = readJson("checks/es.json", folder)
    assert.ok(gone)
    remove(folder, GONE)
    assert.ok(run().lines.includes("es " + GONE + ": gone from the English, taken out of the check record"))
    assert.equal(JSON.stringify(readJson("checks/es.json", folder)), JSON.stringify({ first, labels: others }))
    assert.ok(!problems("es", folder).some((line) => line.includes("record") && line.includes(GONE)))
  })

  test("nothing gone: no record is written", () => {
    const { folder, run } = program()
    check("es", [], folder)
    // One line, not as the script writes it: written again, it would differ.
    for (const path of ["reviews/it.json", "checks/es.json"]) change(folder, path, () => {})
    const before = records(folder)
    assert.ok(!run().lines.some((line) => line.includes("record")))
    assert.deepEqual(records(folder), before)
  })

  test("only comparing: the records stay", () => {
    const { folder, run } = program()
    check("es", [], folder)
    remove(folder, GONE)
    const before = records(folder)
    assert.equal(run("--check").status, 1, "en.json is out of date")
    assert.deepEqual(records(folder), before)
  })

  test("a reference that is missing, or a broken record: an error, and nothing is written", () => {
    for (const spoil of [(folder) => rmSync(new URL("card/reference.json", folder)), (folder) => { remove(folder, GONE); writeFileSync(new URL("reviews/pt-BR.json", folder), "{") }]) {
      const { folder, run } = program()
      check("es", [], folder)
      spoil(folder)
      const files = () => [...records(folder), bytes(folder, "card/en.json")]
      const before = files()
      const { status, lines, stderr } = run()
      assert.deepEqual([status, lines], [1, []])
      assert.doesNotMatch(stderr, /\n\s+at /, "a message, not a stack")
      assert.deepEqual(files(), before)
    }
  })
})

describe("a change of status is never silent", () => {
  const JOIN = "ui.card.button.join"
  const JOIN_LINES = ["it: reviewed -> ai: to read " + JOIN + " (1.00)", "pt-BR: reviewed -> ai: to read " + JOIN + " (1.00)"]
  const editJoin = (folder) => change(folder, "card/reference.json", (r) => { r[JOIN].en = "Enter %1" })
  test("a language goes down: both statuses and the text to read", () => {
    const folder = world()
    assert.deepEqual(statusChanges(folder), [])
    editJoin(folder)
    assert.deepEqual(statusChanges(folder), JOIN_LINES)
  })

  test("recorded: the changes once more, then none, with no text read", () => {
    const folder = world()
    editJoin(folder)
    assert.deepEqual(recordStatus(folder), JOIN_LINES)
    assert.deepEqual(statusChanges(folder), [])
    assert.deepEqual(readJson("status.json", folder), { es: "ai", it: "ai", "pt-BR": "ai" })
  })

  test("a language comes, or goes", () => {
    const folder = copyWith({})
    recordStatus(folder)
    for (const area of Object.keys(AREAS)) cpSync(new URL(area + "/it.json", folder), new URL(area + "/es.json", folder))
    assert.match(statusChanges(folder).join("\n"), /^es: new -> ai: to read 9 lines and \d+ labels; no check by two reviewers$/)
    recordStatus(folder)
    for (const area of Object.keys(AREAS)) rmSync(new URL(area + "/es.json", folder))
    assert.deepEqual(statusChanges(folder), ["es: ai -> gone: no texts in i18n/"])
  })

  test("a light text changes: nothing to tell", () => {
    const folder = world()
    change(folder, "card/reference.json", (r) => { r[TITLE].en = "Heading" })
    assert.deepEqual(statusChanges(folder), [])
  })

  test("a mark, and too little read, are reasons too", () => {
    const folder = world()
    change(folder, "reviews/it.json", (record) => { delete record[TITLE] })
    change(folder, "card/reference.json", (r) => { r[TITLE].calculable = false })
    assert.deepEqual(statusChanges(folder), ["it: reviewed -> ai: to read " + TITLE + " (1.00)"])
    const other = world()
    change(other, "reviews/it.json", (record) => { for (const key of keysOf(other, "it", ({ weight }) => weight < WEIGHTS.heavy)) delete record[key] })
    assert.match(statusChanges(other).join("\n"), /^it: reviewed -> ai: \d+% of the labels' weight read$/)
  })

  test("asked before an edit: the languages that would change, a key at a time or all under a name", () => {
    const folder = world()
    assert.deepEqual(wouldChange([JOIN], folder), JOIN_LINES)
    assert.deepEqual(wouldChange([TITLE], folder), [])
    assert.match(wouldChange(["theme"], folder)[0], /^it: reviewed -> ai: to read 9 lines$/)
    assert.throws(() => wouldChange(["ui.card.buttons"], folder), /no such language or text: ui\.card\.buttons/)
    assert.deepEqual(statusChanges(folder), [])
  })

  test("the commands: each prints the change, up and down, and only --record writes it", () => {
    const { folder, run, recorded } = program()
    const before = recorded()
    editJoin(folder)
    const written = run()
    assert.deepEqual([written.status, written.lines.slice(0, 3)], [0, [...JOIN_LINES, TELL]])
    assert.ok(written.lines.includes("wrote i18n/card/en.json"))
    assert.deepEqual(statusChanges(folder), JOIN_LINES, "writing the English files is not enough")
    assert.deepEqual(run("status").lines.slice(-3), [...JOIN_LINES, TELL])
    assert.equal(recorded(), before)
    assert.deepEqual(run("status", "--record").lines, [...JOIN_LINES, "wrote i18n/status.json"])

    const up = (code) => new RegExp("^" + code + ": ai -> reviewed: \\d+ heavy texts read, 100% of the labels' weight read$")
    assert.match(run("reviewed", "it", JOIN).lines[0], up("it"))
    assert.match(run("valid", "pt-BR", JOIN).lines[1], up("pt-BR"))
    run("status", "--record")
    assert.equal(recorded(), before)
    assert.deepEqual(run("reviewed", "it", JOIN).lines, [], "nothing to tell")
    assert.deepEqual(run("reread", JOIN).lines, [...JOIN_LINES, TELL])
    run("reviewed", "it", JOIN); run("reviewed", "pt-BR", JOIN)

    read(folder, "es", ...keysOf(folder, "es", ({ weight }) => weight >= WEIGHTS.heavy))
    const checked = run("checked", "es").lines
    assert.match(checked[0], /^labels checked: \d+, contested: 0$/)
    assert.match(checked[1], /^es: ai -> partial: \d+ heavy texts read, the other labels passed, 0% contested at the first check$/)
    assert.equal(checked[2], TELL)
    assert.equal(recorded(), before)
    assert.deepEqual(run("texts", "es").lines, ["nothing to check"])
    change(folder, "checks/es.json", (c) => { c.labels = {}; delete c.first })

    change(folder, "reviews/it.json", (record) => { delete record[TITLE] })
    assert.deepEqual(statusChanges(folder), [])
    const [counts, line, tell] = run("measure", "it").lines
    assert.match(counts, /^labels asked: \d+, with an answer: 1$/)
    assert.match(line, /^it: reviewed -> ai: to read ui\.card\.field\.title \(1\.00\)$/)
    assert.equal(tell, TELL)
    assert.equal(recorded(), before)
  })

  test("the command line: what would change, an unknown key, wrong arguments", () => {
    const { run, recorded } = program()
    const before = recorded()
    assert.deepEqual(run("status", JOIN).lines, JOIN_LINES)
    assert.deepEqual(run("status", TITLE).lines, ["every language would keep its status"])
    assert.deepEqual([run("status", "ui.card.nothing").status, run("status", "ui.card.nothing").stderr], [1, "no such language or text: ui.card.nothing\n"])
    for (const args of [["nothing"], ["constructor"], ["status", "--record", "it"], ["measure"], ["measure", "it", "es"], ["reviewed", "it"], ["reread"], ["texts"], ["texts", "es", "--blnd"], ["checked"]])
      assert.deepEqual([run(...args).status, run(...args).stderr.split("\n")[0]], [2, "usage: tools/i18n.mjs [--check]"], args.join(" "))
    assert.equal(recorded(), before)
  })
})

describe("a check by two reviewers", () => {
  const [UNTITLED, BEFORE] = ["ui.card.untitled", "ui.card.countdown.before"]
  const heavyOf = (folder, code) => keysOf(folder, code, ({ weight }) => weight >= WEIGHTS.heavy)
  /** Spanish with its heavy texts read by a person, and nothing else. */
  const heavyRead = () => { const folder = world(); read(folder, "es", ...heavyOf(folder, "es")); return folder }
  /** The first `n` labels no person has read, none of them heavy. */
  const light = (folder, n) => keysOf(folder, "es", ({ key, why, weight }) => isLabelKey(key) && why !== "" && weight < WEIGHTS.heavy).slice(0, n)
  const write = (folder, key, text) => change(folder, (key.startsWith("ui.card.") ? "card" : "panel") + "/es.json", (texts) => { texts[key] = text })
  const record = (folder) => readJson("checks/es.json", folder)
  const labelsOf = (folder) => standingOf("es", folder).texts.filter(({ key }) => isLabelKey(key)).length

  test("a contested label weighs 1, until its text changes or a person reads it as it is", () => {
    const folder = heavyRead()
    assert.deepEqual(check("es", [UNTITLED, BEFORE], folder), { read: labelsOf(folder) - 5, contested: 2 })
    assert.deepEqual([UNTITLED, BEFORE, TITLE].map((key) => weightOf(folder, "es", key)), [1, 1, 0.5])
    assert.equal(weightOf(folder, "it", UNTITLED), 0.5, "in that language alone")
    write(folder, UNTITLED, "Reunión")
    read(folder, "es", BEFORE)
    assert.deepEqual([UNTITLED, BEFORE].map((key) => weightOf(folder, "es", key)), [0.5, 0.5])
  })

  test("from ai to partial and back: a check, a correction, a second check of what changed, a person", () => {
    const folder = heavyRead()
    assert.equal(statusIn(folder, "es"), "ai")
    check("es", [UNTITLED], folder)
    assert.equal(statusIn(folder, "es"), "ai", "one is contested")
    write(folder, UNTITLED, "Reunión")
    assert.equal(statusIn(folder, "es"), "ai", "written again, checked by nobody")
    const kept = record(folder).labels[BEFORE]
    assert.deepEqual(check("es", [], folder), { read: 1, contested: 0 })
    assert.deepEqual(record(folder).labels[BEFORE], kept, "the others keep their check")
    assert.deepEqual(record(folder).first, { labels: labelsOf(folder), contested: 1 }, "the first result stays")
    assert.equal(statusIn(folder, "es"), "partial")
    assert.match(statusChanges(folder).join("\n"), /^es: ai -> partial: 14 heavy texts read, the other labels passed, 2% contested at the first check$/)
    recordStatus(folder)
    change(folder, "card/reference.json", (r) => { r["ui.card.button.join"].en = "Enter %1" })
    assert.ok(statusChanges(folder).includes("es: partial -> ai: to read ui.card.button.join (1.00); not passed by two reviewers ui.card.button.join (1.00)"), statusChanges(folder).join("\n"))
    read(folder, "es", "ui.card.button.join")
    assert.equal(statusIn(folder, "es"), "partial")
    change(folder, "card/reference.json", (r) => { r[TITLE].en = "Heading" })
    assert.equal(statusIn(folder, "es"), "ai", "a light label nobody checked")
  })

  test("a person's reading takes a contested label out, and can make the language reviewed", () => {
    const folder = heavyRead()
    check("es", [UNTITLED], folder)
    read(folder, "es", UNTITLED)
    assert.equal(statusIn(folder, "es"), "partial")
    read(folder, "es", "ui")
    assert.equal(statusIn(folder, "es"), "reviewed")
  })

  test("20% of the labels contested at the first check, and one more, whatever comes later", () => {
    for (const [over, status] of [[0, "partial"], [1, "ai"]]) {
      const folder = heavyRead()
      const n = Math.floor(labelsOf(folder) * WEIGHTS.contested) + over
      const contested = light(folder, n)
      assert.equal(contested.length, n)
      check("es", contested, folder)
      for (const key of contested) write(folder, key, "otra cosa")
      assert.deepEqual(check("es", [], folder), { read: n, contested: 0 })
      assert.equal(statusIn(folder, "es"), status, n + " contested")
      if (over) assert.ok(statusChanges(folder).length === 0 && labelsOf(folder) === record(folder).first.labels)
      // A label added later does not move the limit.
      change(folder, "card/reference.json", (r) => { for (const i of [1, 2, 3, 4, 5]) r["ui.card.extra" + i] = { en: "Extra", max: 40 } })
      for (const i of [1, 2, 3, 4, 5]) write(folder, "ui.card.extra" + i, "Extra")
      check("es", [], folder)
      assert.equal(statusIn(folder, "es"), status, "with labels added later")
    }
  })

  test("the limit in numbers: 7 of 35, not 8", () => {
    for (const [contested, status] of [[7, "partial"], [8, "ai"]]) {
      const folder = heavyRead()
      check("es", [], folder)
      change(folder, "checks/es.json", (c) => { c.first = { labels: 35, contested } })
      assert.equal(statusIn(folder, "es"), status, String(contested))
    }
  })

  test("a record written by hand passes nothing by leaving something out", () => {
    const wrong = [
      [(c) => { c.first = {} }, "checks/es.json: no valid count of the first check"],
      [(c) => { c.first = { labels: 0, contested: 0 } }, "checks/es.json: no valid count of the first check"],
      [(c) => { c.first = { labels: 35 } }, "checks/es.json: no valid count of the first check"],
      [(c) => { delete c.labels[UNTITLED].contested }, UNTITLED + ": not a valid entry of the check record"],
      [(c) => { c.labels[UNTITLED].contested = 0 }, UNTITLED + ": not a valid entry of the check record"]
    ]
    for (const [edit, said] of wrong) {
      const folder = heavyRead()
      check("es", [], folder)
      assert.deepEqual([statusIn(folder, "es"), problems("es", folder).filter((line) => line.includes("check"))], ["partial", []])
      change(folder, "checks/es.json", edit)
      assert.equal(statusIn(folder, "es"), "ai", said)
      assert.ok(problems("es", folder).includes("es " + said), said)
    }
  })

  test("the labels a person has read are left alone, and a line of a character is no label", () => {
    const folder = heavyRead()
    read(folder, "es", UNTITLED)
    check("es", [], folder)
    assert.ok(!(UNTITLED in record(folder).labels) && !Object.keys(record(folder).labels).some((key) => key.startsWith("theme.")))
  })

  test("refused, with nothing written", () => {
    const folder = heavyRead()
    read(folder, "es", UNTITLED)
    for (const [code, names, said] of [["xx", [], "no such language or text: xx"], ["../card/it", [], "no such language or text: ../card/it"], ["es", ["ui.card.nothing"], "no such language or text: ui.card.nothing"],
      ["es", ["theme.boss.angry"], "not among the labels to check: theme.boss.angry"], ["es", [UNTITLED], "not among the labels to check: " + UNTITLED], ["it", [], "nothing to check in it"]])
      assert.throws(() => check(code, names, folder), { message: said })
    change(folder, "card/es.json", (texts) => { delete texts[TITLE] })
    assert.throws(() => check("es", [], folder), { message: "not written yet in es: " + TITLE })
    assert.ok(!existsSync(new URL("checks/es.json", folder)))
  })

  test("a check of a text that is gone is named", () => {
    const folder = heavyRead()
    check("es", [], folder)
    change(folder, "checks/es.json", (c) => { c.labels["ui.card.gone"] = { mark: "", en: "", contested: false } })
    assert.ok(problems("es", folder).includes("es ui.card.gone: in the check record, not in the English"))
  })

  test("the list to check: each label with all its rules, a shared entry once, before its first label", () => {
    const folder = heavyRead()
    read(folder, "es", UNTITLED)
    const lines = listToCheck("es", folder)
    const rules = { ...readJson("card/reference.json", folder), ...readJson("panel/reference.json", folder) }
    const keys = keysOf(folder, "es", ({ key, why }) => isLabelKey(key) && why !== "")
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

  test("after a correction only what changed is there; an unknown language is refused", () => {
    const folder = heavyRead()
    check("es", [UNTITLED], folder)
    assert.deepEqual(listToCheck("es", folder), [])
    write(folder, UNTITLED, "Reunión")
    assert.ok(listToCheck("es", folder).includes("  es: Reunión"))
    assert.deepEqual(blindList("es", folder), ["1. \"Reunión\"", "   where: Card, the title of a meeting that has none", ""], "short, but written again after being contested")
    for (const list of [listToCheck, blindList]) assert.throws(() => list("../card/it", folder), /no such language or text/)
  })

  test("blind: only the longer labels, with their values and forms, and nothing that tells the meaning", () => {
    const folder = heavyRead()
    change(folder, "card/reference.json", (r) => {
      Object.assign(r, { "ui.card.x1": { en: "one two three four", where: "W1", when: "SECRET" }, "ui.card.x2": { en: "one two three", where: "W2" }, "ui.card.x3": { en: "one\ntwo", where: "W3" },
        "ui.card.x4": { en: "in %1", where: "W4", args: { "%1": { is: "SECRET", example: "12:34" } } }, "ui.card.x5": { en: { one: "%1 day", other: "%1 days" }, where: "W5", args: { "%1": { is: "days", example: "7" } } } })
    })
    change(folder, "card/es.json", (texts) => { Object.assign(texts, { "ui.card.x1": "uno dos", "ui.card.x2": "tres", "ui.card.x3": "uno\ndos", "ui.card.x4": "en %1", "ui.card.x5": { one: "%1 día", many: "%1 de días", other: "%1 días" } }) })
    const lines = blindList("es", folder), text = lines.join("\n")
    for (const [shown, where] of [['"uno dos"', "W1"], ['"uno\\ndos"', "W3"], ['"en 12:34"', "W4"], ['"7 día" / "7 de días" / "7 días"', "W5"]])
      assert.ok(new RegExp("^\\d+\\. " + shown.replaceAll("\\", "\\\\") + "\n   where: " + where + "$", "m").test(text), shown)
    assert.ok(!text.includes("W2") && !text.includes("SECRET") && !/%[1-9]/.test(text) && !text.includes("ui.card.") && !text.includes("ui.panel."))
    assert.equal(lines.filter((line) => /^\d+\. /.test(line)).length, lines.filter((line) => line.startsWith("   where: ")).length)
  })

  test("a person changes what the reviewers passed: 3 of 20", () => {
    const folder = heavyRead()
    const keys = light(folder, 21)
    check("es", [keys[20]], folder)
    const said = () => report("es", folder).filter((line) => line.includes("a person changed"))
    assert.deepEqual(said(), [], "nothing to count yet")
    for (const key of keys.slice(0, 3)) write(folder, key, "otra cosa")
    read(folder, "es", ...keys)
    assert.deepEqual(said(), ["  a person changed 3 of the 20 labels the reviewers had passed"], "the contested one is not counted")

    // Contested, written again, passed by a second check, then changed by a person: it counts.
    const [again] = light(folder, 1)
    change(folder, "checks/es.json", (c) => { c.labels[again].contested = true })
    write(folder, again, "primera"); check("es", [], folder)
    write(folder, again, "segunda"); read(folder, "es", again)
    assert.deepEqual(said(), ["  a person changed 4 of the 21 labels the reviewers had passed"])

    // The English changes, before the person reads or after: out of both numbers.
    const area = (key) => (key.startsWith("ui.card.") ? "card" : "panel") + "/reference.json"
    change(folder, area(again), (r) => { r[again].en = "Another English" })
    assert.deepEqual(said(), ["  a person changed 3 of the 20 labels the reviewers had passed"], "to read again")
    read(folder, "es", again)
    assert.deepEqual(said(), ["  a person changed 3 of the 20 labels the reviewers had passed"], "read after the change")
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

  test("free in another text, and inside a longer word", () => {
    assert.deepEqual(found({ [KEY]: "Incontro" }, { "ui.card.button": "incontro", "ui.card.unt": "incontro" }), [])
    assert.deepEqual(found({ [KEY]: "Incontrovertibile" }, { [KEY]: "incontro" }), [])
  })

  test("a language that writes no spaces", () => {
    assert.ok(hasWords("設定を保存しました", "保存", "ja"))
    assert.ok(!hasWords("設定を開く", "保存", "ja"))
  })
})
