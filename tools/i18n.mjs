#!/usr/bin/env node
// The texts of the card and the panel in i18n/, for the tools and the tests. English is edited only
// in i18n/<area>/reference.json, beside the rules of each text; this script writes the file that
// Omarchy reads from it:
//   tools/i18n.mjs          write i18n/<area>/en.json, and take the texts that are gone out of the records
//   tools/i18n.mjs --check  write nothing; exit 1 if a file differs from its reference
// It also keeps the records of i18n/, which say how far a language can be trusted; a <key> names one
// text, or every text whose key goes on after it with a dot. What a person who speaks the language
// has read, in reviews/<code>.json:
//   tools/i18n.mjs reviewed <code> <key>...   a person has read them, today
//   tools/i18n.mjs valid <code> <key>...      still right after a small edit: the date stays
//   tools/i18n.mjs reread <key>...            a rule changed: to read again in every language
// How other projects write the short labels, in evidence/<code>.json; the only command that uses the
// network:
//   tools/i18n.mjs measure <code>             about two minutes
// What two reviewers said of the labels no person has read, in checks/<code>.json:
//   tools/i18n.mjs texts <code> [--blind]     the labels they read; --blind: some, without the English
//   tools/i18n.mjs checked <code> [<key>...]  they have read them all, and contest these
// The status of each language, computed from the three; status.json holds the last one the user was
// told, and a unit test fails while the two differ:
//   tools/i18n.mjs status                     each language's status and the texts to read
//   tools/i18n.mjs status <key>...            what the status would be if these texts changed
//   tools/i18n.mjs status --record            the user has been told: write status.json
// Also gives the texts of a language as components/Texts.qml gives them in the shell (textsOf).
import { createHash } from "node:crypto"
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { pathToFileURL } from "node:url"
import { localDay } from "../logic/dates.mjs"
import { HIDDEN_CHARACTERS } from "../logic/values.mjs"
import { writeOrCheck } from "./generated.mjs"
/** @typedef {string | Object<string, string>} Entry  A text, or its plural forms by category. */
/**
 * @typedef {Object} Review  A text's entry in a record.
 * @property {string} mark  markOf the texts read; "" when a rule changed since.
 * @property {string} lastReview  The day a person last read it, as 2026-01-31.
 */
/**
 * @typedef {Object} Evidence  How other projects translate a label.
 * @property {number} sources  The projects counted.
 * @property {Object<string, number>} used  The three translations most of them use, as `plain` gives them.
 */
/**
 * @typedef {Object} Checked  What two reviewers said of a label.
 * @property {string} mark  markOf the texts they read.
 * @property {string} en  The mark of the English alone.
 * @property {boolean} contested  At least one of them contests it.
 */
/** @typedef {{first?: {labels: number, contested: number}, labels?: Object<string, Checked>}} Check  The record of the checks of a language. */
/** @typedef {{texts: Object<string, Entry>, record: Object<string, Review>, evidence: Object<string, Evidence>, check: Check}} Language */
/**
 * @typedef {Object} Known  What is known of a text in a language.
 * @property {string} key
 * @property {"" | "new" | "changed" | "read again"} why  Why a person has to read it; "" when it is read.
 * @property {"" | "passed" | "contested"} check  What two reviewers said of it as it is now; "" for nothing.
 * @property {number} weight  How much it needs a person, from 0 to 1.
 * @property {boolean} [common]  Only for a common label with evidence here: ours is among the three most used.
 */
/**
 * @typedef {Object} Standing  A language's status, with what it comes from.
 * @property {"ai" | "partial" | "reviewed"} status
 * @property {Known[]} texts
 * @property {Known[]} toRead  The ones a person has to read, the heaviest first.
 * @property {Known[]} heavy  The ones among them of weight WEIGHTS.heavy or more.
 * @property {Known[]} unchecked  The labels that neither a person has read nor two reviewers have passed.
 * @property {number} share  The part of the labels' weight a person has read.
 * @property {Check["first"]} first
 */

/**
 * The limits of the weights and of the statuses. They were chosen, not measured: what would change
 * them is how many labels a person changes after the reviewers passed them ("a person changed", in
 * `status`), in the first languages where that is known. The spec has the same numbers.
 */
export const WEIGHTS = {
  /** From this weight on, a person has to read the text. */
  heavy: 0.8,
  /** The part of the labels' weight a person has read in a `reviewed` language. */
  reviewed: 0.9,
  /** The part of the labels the first check may contest in a `partial` one. */
  contested: 0.2,
  /** The weight of a label nobody else translates. */
  unknown: 0.5,
  /** Under this weight, in the two languages below, a label is common. */
  common: 0.4,
  /** The languages people have read, which say how hard a label is anywhere. */
  readIn: ["it", "pt-BR"]
}

/** The folders of i18n/, each with how its keys start: a translator reads the rules of one alone. */
export const AREAS = { card: "ui.card.", panel: "ui.panel.", themes: "theme." }

/** The texts Ominous ships; the tests pass a folder of their own. */
export const FOLDER = new URL("../i18n/", import.meta.url)

/** @param {string} path From the folder. @param {URL} [folder] @returns {*} The JSON file there; {} without one, as Omarchy reads it. */
export const readJson = (path, folder = FOLDER) => {
  let text
  try { text = readFileSync(new URL(path, folder), "utf8") } catch { return {} }
  return JSON.parse(text)
}

/**
 * The English texts of an area, in the order of its reference.
 *
 * @param {string} area A key of AREAS.
 * @param {URL} [folder]
 * @returns {Object<string, Entry>}
 */
export const english = (area, folder = FOLDER) => Object.fromEntries(Object.entries(readJson(area + "/reference.json", folder))
  .filter(([, rules]) => rules.en !== undefined).map(([key, rules]) => [key, rules.en]))

/** The files this script owns, by path from the repository root, with their expected text. */
export const generated = () => Object.fromEntries(Object.keys(AREAS)
  .map((area) => ["i18n/" + area + "/en.json", JSON.stringify(english(area), null, 2) + "\n"]))

/** @param {(area: string) => Object<string, *>} read @returns {Object<string, *>} What it gives for every area, as one object. */
export const allAreas = (read) => Object.assign({}, ...Object.keys(AREAS).map(read))

/**
 * The languages with a file in any area, sorted, English aside.
 *
 * @param {URL} [folder]
 * @returns {string[]}
 */
export const languages = (folder = FOLDER) => [...new Set(Object.keys(AREAS).flatMap((area) => readdirSync(new URL(area + "/", folder))))]
  .filter((file) => file.endsWith(".json") && !["en.json", "reference.json"].includes(file)).map((file) => file.slice(0, -5)).sort()

/**
 * The texts of a language, with the two functions of components/Texts.qml, read from the same files
 * in the same order: the language, its base language, English.
 *
 * @param {string} code The language's code, such as "it" or "pt-BR".
 * @returns {{find: (key: string, count?: *) => string, weekday: (day: number) => string}}
 */
export function textsOf(code) {
  const layers = [...new Set([code, code.split("-")[0], "en"])].map((language) => ({
    texts: allAreas((area) => readJson(area + "/" + language + ".json")),
    form: new Intl.PluralRules(language)
  }))
  // A language with no texts of its own has English days too.
  const days = new Intl.DateTimeFormat(Object.keys(Object.assign({}, ...layers.slice(0, -1).map((l) => l.texts))).length ? code : "en", { weekday: "short", timeZone: "UTC" })
  return {
    find(key, count) {
      for (const { texts, form } of layers) {
        const entry = Object.hasOwn(texts, key) ? texts[key] : ""
        const text = typeof entry === "string" ? entry : entry[form.select(Math.abs(Math.trunc(Number(count) || 0)))] || entry.other
        if (text) return text
      }
      return ""
    },
    // 4 January 1970 was a Sunday, day 0.
    weekday: (day) => days.format(new Date(Date.UTC(1970, 0, 4 + day)))
  }
}

/** @param {string} key @returns {boolean} Whether it is a character's line, and not a label. */
const isLine = (key) => key.startsWith(AREAS.themes)

/** @param {string} key @param {string} start @returns {boolean} Whether `start` names the key, or a key above it. */
const isUnder = (key, start) => key === start || key.startsWith(start + ".")

/** @param {Entry} entry @returns {string[]} The text, or its plural forms. */
const formsOf = (entry) => typeof entry === "string" ? [entry] : Object.values(entry)

/** @param {Object<string, *>} object @param {string} key @returns {*} Its own value, never one every object has. */
const valueOf = (object, key) => Object.hasOwn(object, key) ? object[key] : undefined

/** @param {string[]} codes @param {string[]} names @param {URL} folder @returns {string[]} The keys named. @throws {Error} For a language or a key that does not exist. */
function keysNamed(codes, names, folder) {
  const keys = Object.keys(allAreas((area) => english(area, folder)))
  const wrong = [...codes.filter((code) => !languages(folder).includes(code)), ...names.filter((name) => !keys.some((key) => isUnder(key, name)))]
  if (wrong.length > 0) throw new Error("no such language or text: " + wrong.join(", "))
  return keys.filter((key) => names.some((name) => isUnder(key, name)))
}

/** @param {Object<string, *>} entries @param {string} [indent] @returns {string} Them as JSON, one on each line. */
const linesOf = (entries, indent = "") => "{\n" + Object.entries(entries)
  .map(([key, entry]) => indent + "  " + JSON.stringify(key) + ": " + JSON.stringify(entry)).join(",\n") + "\n" + indent + "}"

/** @param {string} path @param {URL} folder @param {string} text Writes a record, and its folder when it is the first there. */
function writeRecord(path, folder, text) {
  const file = new URL(path, folder)
  mkdirSync(new URL(".", file), { recursive: true })
  writeFileSync(file, text + "\n")
}

/** @param {string} code @param {URL} folder @returns {Language} */
const languageIn = (code, folder) => ({ texts: allAreas((area) => readJson(area + "/" + code + ".json", folder)),
                                        record: readJson("reviews/" + code + ".json", folder),
                                        evidence: readJson("evidence/" + code + ".json", folder).labels ?? {},
                                        check: readJson("checks/" + code + ".json", folder) })

/** @param {string} code @param {URL} folder @param {Check["first"]} first @param {Object<string, Checked>} labels Writes the record of the checks; a missing first result is null, and the tests name it. */
const writeChecks = (code, folder, first, labels) => writeRecord("checks/" + code + ".json", folder,
  "{\n  \"first\": " + JSON.stringify(first ?? null) + ",\n  \"labels\": " + linesOf(labels, "  ") + "\n}")

// ---------------------------------------------------------------- The texts that are gone

/**
 * The texts the records of a language still name and the English no longer has.
 *
 * @param {string} code
 * @param {URL} [folder]
 * @returns {{review: string[], check: string[]}} Their keys, by record.
 */
export function goneIn(code, folder = FOLDER) {
  const en = allAreas((area) => english(area, folder))
  const { record, check } = languageIn(code, folder)
  /** @param {Object<string, *>} entries @returns {string[]} */
  const gone = (entries) => Object.keys(entries).filter((key) => !Object.hasOwn(en, key))
  return { review: gone(record), check: gone(check.labels ?? {}) }
}

/**
 * Takes the texts that are gone out of the records of every language, and writes only the records
 * that lose one: after reading them all, so that a broken one stops it before any is written.
 *
 * @param {URL} [folder]
 * @returns {string[]} One line for each entry taken out.
 * @throws {Error} For an area with no English texts: its reference is missing, not its texts removed.
 */
export function dropGone(folder = FOLDER) {
  const empty = Object.keys(AREAS).filter((area) => Object.keys(english(area, folder)).length === 0)
  if (empty.length > 0) throw new Error("no English texts, nothing written: " + empty.map((area) => "i18n/" + area + "/reference.json").join(", "))
  const records = languages(folder).map((code) => ({ code, ...languageIn(code, folder), gone: goneIn(code, folder) }))
  return records.flatMap(({ code, record, check, gone }) => {
    /** @param {Object<string, *>} entries @param {string[]} keys @returns {Object<string, *>} */
    const without = (entries, keys) => Object.fromEntries(Object.entries(entries).filter(([key]) => !keys.includes(key)))
    if (gone.review.length > 0) writeRecord("reviews/" + code + ".json", folder, linesOf(without(record, gone.review)))
    if (gone.check.length > 0) writeChecks(code, folder, check.first, without(check.labels ?? {}, gone.check))
    return Object.entries(gone).flatMap(([name, keys]) => keys.map((key) => code + " " + key + ": gone from the English, taken out of the " + name + " record"))
  })
}

// ---------------------------------------------------------------- What a person has read

/**
 * What ties a review to the two texts it was about.
 *
 * @param {Entry} en The English text.
 * @param {Entry} translation Its translation.
 * @returns {string} The first 12 hexadecimal digits of their SHA-256.
 */
export const markOf = (en, translation) => hash([en, translation])

/** @param {Entry[]} texts @returns {string} */
const hash = (texts) => createHash("sha256").update(JSON.stringify(texts)).digest("hex").slice(0, 12)

/**
 * The texts of a language a person has to read, and why.
 *
 * @param {string} code The language's code.
 * @param {URL} [folder]
 * @returns {{key: string, why: "new"|"changed"|"read again"}[]}
 */
export function unread(code, folder = FOLDER) {
  const { texts, record } = languageIn(code, folder)
  return Object.entries(allAreas((area) => english(area, folder))).flatMap(([key, en]) => {
    const entry = record[key]
    if (!entry) return [{ key, why: "new" }]
    if (entry.mark === "") return [{ key, why: "read again" }]
    return entry.mark === markOf(en, texts[key]) ? [] : [{ key, why: "changed" }]
  })
}

/** The review commands: a text's next entry, from the one it has and its mark now; undefined for none. */
const REVIEWS = {
  /** @param {Review | undefined} _ @param {string} mark @param {string} today @returns {Review | undefined} */
  reviewed: (_, mark, today) => ({ mark, lastReview: today }),
  /** @param {Review | undefined} entry @param {string} mark @returns {Review | undefined} */
  valid: (entry, mark) => entry && { ...entry, mark },
  /** @param {Review | undefined} entry @returns {Review | undefined} */
  reread: (entry) => entry && { ...entry, mark: "" }
}

/**
 * Runs a review command on the records, all of it or, on an error, nothing.
 *
 * @param {keyof typeof REVIEWS} command
 * @param {string[]} codes The languages.
 * @param {string[]} names Keys, or the starts of keys before a dot.
 * @param {string} today As 2026-01-31.
 * @param {URL} [folder]
 * @throws {Error} For a language or a key that does not exist, or a `valid` on a text never read.
 */
export function review(command, codes, names, today, folder = FOLDER) {
  const en = allAreas((area) => english(area, folder))
  const keys = new Set(keysNamed(codes, names, folder))
  const records = codes.map((code) => {
    const { texts, record } = languageIn(code, folder)
    const next = Object.keys(en).map((key) => /** @type {const} */ ([key, keys.has(key) ? REVIEWS[command](record[key], markOf(en[key], texts[key]), today) : record[key]]))
    const never = next.filter(([key, entry]) => command === "valid" && keys.has(key) && !entry).map(([key]) => key)
    if (never.length > 0) throw new Error("never read in " + code + ", so not valid: " + never.join(", "))
    return { code, entries: Object.fromEntries(next.filter(([, entry]) => entry)) }
  })
  for (const { code, entries } of records) writeRecord("reviews/" + code + ".json", folder, linesOf(entries))
}

// ---------------------------------------------------------------- How other projects write a label

/** amaGama, the public translation memory of free software: it needs no account. */
const SERVER = "https://amagama-live.translatehouse.org/api/v1/en/"
/** The longest source or translation accepted, in characters: longer ones are not labels. */
const LABEL_MAX = 60
/** The largest answer, in bytes. */
const ANSWER_MAX = 256 * 1024
/** The longest wait for an answer, in seconds. */
const ANSWER_SECONDS = 10
/** The seconds between two questions: the server refuses several at once. */
const PAUSE = 0.3
/** The seconds before each new try of a question that failed. */
const RETRIES = [3, 8]

/**
 * A text as it is compared with the ones of other projects: lower case, one space, no accelerator
 * (`_Save`, `S&ave`, `(S)`), no ellipsis or final mark.
 *
 * @param {string} text
 * @returns {string}
 */
export const plain = (text) => text.normalize("NFC").replace(/\([_&]?\p{L}\)|[_&](?=\p{L})/gu, "").toLowerCase()
  .replace(/…|\.\.\./g, "").replace(/\s+/g, " ").replace(/^[ .:!?。：！？]+|[ .:!?。：！？]+$/g, "")

/** @param {Entry} en @returns {boolean} At most three words, with no value and no line break. */
const isShort = (en) => typeof en === "string" && !/%[1-9]|\n/.test(en) && en.split(" ").length <= 3

/** @param {*} text From outside. @returns {boolean} Whether it can be a label. */
const isLabel = (text) => typeof text === "string" && text.length <= LABEL_MAX && text.search(HIDDEN_CHARACTERS) < 0 && plain(text) !== ""

/**
 * What an answer says of a label. The rows are data from outside: what is not a label, another
 * source or a wrong count is left out.
 *
 * @param {*[]} rows The answer: a source, its target and how many projects have them, in each.
 * @param {string} label Ours, in English.
 * @returns {Evidence | undefined} undefined when no row is left.
 */
export function tally(rows, label) {
  /** @type {Map<string, number>} */
  const projects = new Map()
  for (const row of rows) {
    const { source, target, sources_count: count } = row ?? {}
    if (!isLabel(source) || !isLabel(target) || plain(source) !== plain(label) || !Number.isSafeInteger(count) || count < 1) continue
    projects.set(plain(target), (projects.get(plain(target)) ?? 0) + count)
  }
  if (projects.size === 0) return undefined
  const all = [...projects].sort(([a, m], [b, n]) => n - m || (a < b ? -1 : 1))
  return { sources: all.reduce((sum, [, n]) => sum + n, 0), used: Object.fromEntries(all.slice(0, 3)) }
}

/** @param {Response} answer @returns {Promise<*[]>} Its rows. @throws {Error} When it is not a list we can read whole. */
async function rowsOf(answer) {
  if (answer.status !== 200) throw new Error("status " + answer.status)
  const parts = []
  let size = 0
  for await (const part of answer.body) {
    size += part.length
    if (size > ANSWER_MAX) throw new Error("an answer over " + ANSWER_MAX + " bytes")
    parts.push(part)
  }
  let rows
  try { rows = JSON.parse(Buffer.concat(parts).toString("utf8")) } catch { /* said below, without its words */ }
  if (!Array.isArray(rows)) throw new Error("not a JSON list")
  return rows
}

/**
 * One question to the server, tried again when it fails.
 *
 * @param {string} url
 * @param {typeof fetch} ask
 * @param {(seconds: number) => Promise<void>} wait
 * @returns {Promise<*[]>} The rows of its answer.
 * @throws {Error} When the last try fails too.
 */
async function rowsAt(url, ask, wait) {
  const once = async () => rowsOf(await ask(url, { redirect: "error", signal: AbortSignal.timeout(ANSWER_SECONDS * 1000) }))
  for (const pause of RETRIES) {
    try { return await once() } catch { await wait(pause) }
  }
  return once()
}

/**
 * Asks how other projects write each short label, and writes evidence/<code>.json: all of it or, on
 * an error, nothing. Our names, and the labels with a value, are never sent.
 *
 * @param {string} code The language's code.
 * @param {string} today As 2026-01-31.
 * @param {URL} [folder]
 * @param {typeof fetch} [ask]
 * @param {(seconds: number) => Promise<void>} [wait]
 * @returns {Promise<{asked: number, found: number}>} The labels asked, and the ones with an answer.
 * @throws {Error} For a language that does not exist, or a question that keeps failing.
 */
export async function measure(code, today, folder = FOLDER, ask = fetch, wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000))) {
  keysNamed([code], [], folder)
  const { names } = readJson("reference.json", folder)
  const short = Object.entries(allAreas((area) => english(area, folder)))
    .filter(([key, en]) => !isLine(key) && isShort(en) && !names.some((/** @type {string} */ name) => en.includes(name)))
  const labels = [...new Set(short.map(([, en]) => plain(/** @type {string} */ (en))))]
  /** @type {Object<string, Evidence>} */
  const found = {}
  for (const label of labels) {
    // Most projects write a label with a capital, and the server tells "Title" from "title".
    const url = SERVER + code.replaceAll("-", "_") + "/unit/" + encodeURIComponent(label[0].toUpperCase() + label.slice(1)) + "?min_similarity=100&max_candidates=30"
    const rows = await rowsAt(url, ask, wait).catch((e) => { throw new Error("no evidence written, \"" + label + "\" failed: " + e.message) })
    const evidence = tally(rows, label)
    if (evidence) found[label] = evidence
    await wait(PAUSE)
  }
  writeRecord("evidence/" + code + ".json", folder, "{\n  \"asked\": " + JSON.stringify(today) + ",\n  \"labels\": " + linesOf(found, "  ") + "\n}")
  return { asked: labels.length, found: Object.keys(found).length }
}

// ---------------------------------------------------------------- The weight and the status

/** The statuses of a language, from the least read. */
const STATUSES = /** @type {const} */ (["ai", "partial", "reviewed"])

/**
 * How much the evidence of a language says that a label needs a person: 1 minus the centre of the
 * Wilson interval at 95% for the part of the projects that write it as we do. With many projects it
 * is that part; with few it stays near one half, so a rare label never looks easy.
 *
 * @param {Language} language
 * @param {string} key
 * @param {Entry} en
 * @returns {number | undefined} undefined without evidence.
 */
function measured({ texts, evidence }, key, en) {
  const found = /** @type {Evidence | undefined} */ (typeof en === "string" ? valueOf(evidence, plain(en)) : undefined)
  if (!found) return undefined
  const ours = texts[key]
  const share = (typeof ours === "string" ? valueOf(found.used, plain(ours)) ?? 0 : 0) / found.sources
  const spread = 1.96 ** 2 / found.sources
  return 1 - (share + spread / 2) / (1 + spread)
}

/** @param {Language} language @param {string} key @param {Entry} en @returns {Known["check"]} */
function checkOf({ texts, check }, key, en) {
  const entry = check.labels?.[key]
  if (!entry || entry.mark !== markOf(en, texts[key])) return ""
  // Only a clear "no" passes: the file can be written by hand.
  return entry.contested === false ? "passed" : "contested"
}

/**
 * What is known of each text of a language, in the order of the English.
 *
 * @param {string} code The language's code.
 * @param {URL} folder
 * @param {string[]} [changed] The keys to take as changed since anybody read them.
 * @returns {Known[]}
 */
function knownTexts(code, folder, changed = []) {
  const language = languageIn(code, folder)
  const readIn = WEIGHTS.readIn.map((other) => languageIn(other, folder))
  const why = Object.fromEntries(unread(code, folder).map((text) => [text.key, text.why]))
  const uncalculable = Object.entries(allAreas((area) => readJson(area + "/reference.json", folder))).filter(([, rules]) => rules.calculable === false).map(([start]) => start)
  return Object.entries(allAreas((area) => english(area, folder))).map(([key, en]) => {
    const text = changed.includes(key) ? { why: "changed", check: "" } : { why: why[key] ?? "", check: checkOf(language, key, en) }
    const everywhere = uncalculable.some((start) => isUnder(key, start)) ? 1
      : readIn.reduce((sum, other) => sum + (measured(other, key, en) ?? WEIGHTS.unknown), 0) / readIn.length
    const here = measured(language, key, en)
    const common = everywhere < WEIGHTS.common && here !== undefined && Object.hasOwn(language.texts, key)
      ? { common: Object.hasOwn(language.evidence[plain(/** @type {string} */ (en))].used, plain(String(language.texts[key]))) } : {}
    return { key, ...text, ...common, weight: text.why !== "" && text.check === "contested" ? 1 : Math.max(everywhere, here ?? 0) }
  })
}

/** @param {number} part @returns {string} As a percentage, never rounded up to a limit it does not reach. */
const percent = (part) => Math.floor(part * 100 + 1e-9) + "%"

/** @param {Known[]} texts @returns {string} Up to five by name; more, counted. */
function namesOf(texts) {
  if (texts.length <= 5) return texts.map(({ key, weight }) => key + " (" + weight.toFixed(2) + ")").join(", ")
  const lines = texts.filter(({ key }) => isLine(key)).length
  return [[lines, "lines"], [texts.length - lines, "labels"]].filter(([n]) => n !== 0).map((part) => part.join(" ")).join(" and ")
}

/**
 * What a language lacks for a status; the rules of the three statuses are here.
 *
 * @param {typeof STATUSES[number]} status
 * @param {Omit<Standing, "status">} standing
 * @returns {string[]} One reason for each condition not met.
 */
function lacks(status, { heavy, unchecked, share, first }) {
  if (status === "ai") return []
  const reasons = heavy.length > 0 ? ["to read " + namesOf(heavy)] : []
  if (status === "reviewed") return share >= WEIGHTS.reviewed ? reasons : [...reasons, percent(share) + " of the labels' weight read"]
  if (!first) return [...reasons, "no check by two reviewers"]
  if (unchecked.length > 0) reasons.push("not passed by two reviewers " + namesOf(unchecked))
  // Not `>`: a count that is missing or wrong is over the limit too.
  if (!(first.contested / first.labels <= WEIGHTS.contested)) reasons.push(first.contested + " of " + first.labels + " labels contested at the first check, over " + percent(WEIGHTS.contested))
  return reasons
}

/**
 * The status of a language, computed from its files.
 *
 * @param {string} code The language's code.
 * @param {URL} [folder]
 * @param {string[]} [changed] The keys to take as changed since anybody read them.
 * @returns {Standing}
 */
export function standingOf(code, folder = FOLDER, changed = []) {
  const texts = knownTexts(code, folder, changed)
  const labels = texts.filter(({ key }) => !isLine(key))
  /** @param {Known[]} some @returns {number} */
  const weigh = (some) => some.reduce((sum, { weight }) => sum + weight, 0)
  const toRead = texts.filter(({ why }) => why !== "").sort((a, b) => b.weight - a.weight)
  const standing = {
    texts, toRead,
    heavy: toRead.filter(({ weight }) => weight >= WEIGHTS.heavy),
    unchecked: labels.filter(({ why, check }) => why !== "" && check !== "passed"),
    share: weigh(labels.filter(({ why }) => why === "")) / weigh(labels),
    first: languageIn(code, folder).check.first
  }
  return { ...standing, status: STATUSES.findLast((status) => lacks(status, standing).length === 0) ?? "ai" }
}

/** What to do about the lines of statusChanges, for who reads them. */
export const TELL = "Tell the user, then record it: tools/i18n.mjs status --record"

/**
 * One line for a language whose status changes: going down, what it lacks for the one it had; going
 * up, what gave it the new one.
 *
 * @param {string} code
 * @param {string | undefined} was undefined for a new language.
 * @param {Standing | undefined} now undefined for a language with no texts any more.
 * @returns {string}
 */
function changeLine(code, was, now) {
  if (!now) return code + ": " + was + " -> gone: no texts in i18n/"
  const start = code + ": " + (was ?? "new") + " -> " + now.status + ": "
  const before = STATUSES.findIndex((status) => status === was)
  if (now.status === "ai" || STATUSES.indexOf(now.status) < before) return start + lacks(STATUSES[Math.max(before, 1)], now).join("; ")
  const read = now.texts.filter(({ why, weight }) => why === "" && weight >= WEIGHTS.heavy).length + " heavy texts read, "
  if (now.status === "reviewed" || !now.first) return start + read + percent(now.share) + " of the labels' weight read"
  return start + read + "the other labels passed, " + percent(now.first.contested / now.first.labels) + " contested at the first check"
}

/**
 * The languages whose status is not the one of status.json, the last the user was told.
 *
 * @param {URL} [folder]
 * @returns {string[]} One line for each, with both statuses and the reason.
 */
export function statusChanges(folder = FOLDER) {
  const recorded = readJson("status.json", folder)
  const codes = languages(folder)
  return [...new Set([...codes, ...Object.keys(recorded)])].sort().flatMap((code) => {
    const now = codes.includes(code) ? standingOf(code, folder) : undefined
    const was = valueOf(recorded, code)
    return now && now.status === was ? [] : [changeLine(code, was, now)]
  })
}

/**
 * Writes status.json, once the user has been told.
 *
 * @param {URL} [folder]
 * @returns {string[]} The changes it records, as statusChanges gives them.
 */
export function recordStatus(folder = FOLDER) {
  const changes = statusChanges(folder)
  writeRecord("status.json", folder, linesOf(Object.fromEntries(languages(folder).map((code) => [code, standingOf(code, folder).status]))))
  return changes
}

/**
 * The languages whose status would change if some texts did, asked before an edit.
 *
 * @param {string[]} names Keys, or the starts of keys before a dot.
 * @param {URL} [folder]
 * @returns {string[]} One line for each, as statusChanges gives them.
 * @throws {Error} For a key that does not exist.
 */
export function wouldChange(names, folder = FOLDER) {
  const keys = keysNamed([], names, folder)
  return languages(folder).flatMap((code) => {
    const [was, then] = [standingOf(code, folder).status, standingOf(code, folder, keys)]
    return then.status === was ? [] : [changeLine(code, was, then)]
  })
}

/**
 * How many labels a person wrote again among the ones two reviewers had passed: the measure WEIGHTS
 * waits for. Only where the person read the text as it is now, and the English is still the one of
 * the check.
 *
 * @param {string} code
 * @param {URL} folder
 * @returns {{passed: number, changed: number}}
 */
function overturned(code, folder) {
  const { texts, check } = languageIn(code, folder)
  const en = allAreas((area) => english(area, folder))
  const toRead = new Set(unread(code, folder).map(({ key }) => key))
  const both = Object.entries(check.labels ?? {}).filter(([key, entry]) => Object.hasOwn(en, key) && !entry.contested && !toRead.has(key) && entry.en === hash([en[key]]))
  return { passed: both.length, changed: both.filter(([key, entry]) => entry.mark !== markOf(en[key], texts[key])).length }
}

/**
 * What `status` prints of a language.
 *
 * @param {string} code
 * @param {URL} [folder]
 * @returns {string[]} The lines.
 */
export function report(code, folder = FOLDER) {
  const { status, texts, toRead, share } = standingOf(code, folder)
  const lines = texts.filter(({ key }) => isLine(key))
  const common = texts.filter((text) => text.common !== undefined)
  const { passed, changed } = overturned(code, folder)
  return [
    code + ": " + status,
    "  read by a person: " + lines.filter(({ why }) => why === "").length + " of " + lines.length + " lines of the characters, " + percent(share) + " of the labels' weight",
    common.length === 0 ? "  common labels: no evidence yet" : "  common labels: " + common.filter((text) => text.common).length + " of " + common.length + " among the three most used translations",
    ...passed === 0 ? [] : ["  a person changed " + changed + " of the " + passed + " labels the reviewers had passed"],
    ...toRead.length === 0 ? ["  nothing to read"] : ["  " + toRead.length + " to read, the heaviest first:"],
    ...toRead.map(({ key, why, weight }) => "    " + weight.toFixed(2) + "  " + why.padEnd(10) + "  " + key)
  ]
}

// ---------------------------------------------------------------- What two reviewers check

/**
 * The labels two reviewers have to read: the ones no person has read and no check covers as they are.
 *
 * @param {string} code
 * @param {URL} folder
 * @returns {string[]} Their keys.
 * @throws {Error} For a language that does not exist, or a label not written yet.
 */
function toCheck(code, folder) {
  keysNamed([code], [], folder)
  const keys = knownTexts(code, folder).filter(({ key, why, check }) => !isLine(key) && why !== "" && check === "").map(({ key }) => key)
  const { texts } = languageIn(code, folder)
  const missing = keys.filter((key) => !Object.hasOwn(texts, key))
  if (missing.length > 0) throw new Error("not written yet in " + code + ": " + missing.join(", "))
  return keys
}

/**
 * Records that two reviewers have read every label of toCheck. The guide says who they may be: the
 * script cannot know.
 *
 * @param {string} code
 * @param {string[]} names The labels at least one of them contests: keys, or the starts of keys before a dot.
 * @param {URL} [folder]
 * @returns {{read: number, contested: number}}
 * @throws {Error} For a language or a key that does not exist, or a label that was not to check.
 */
export function check(code, names, folder = FOLDER) {
  const contested = keysNamed([code], names, folder)
  const read = toCheck(code, folder)
  const wrong = names.filter((name) => !read.some((key) => isUnder(key, name)))
  if (wrong.length > 0) throw new Error("not among the labels to check: " + wrong.join(", "))
  if (read.length === 0) throw new Error("nothing to check in " + code)
  const { texts, check: old } = languageIn(code, folder)
  const labels = Object.entries(allAreas((area) => english(area, folder))).filter(([key]) => !isLine(key))
  const entries = labels.map(([key, en]) => [key, read.includes(key) ? { mark: markOf(en, texts[key]), en: hash([en]), contested: contested.includes(key) } : old.labels?.[key]])
  const count = read.filter((key) => contested.includes(key)).length
  writeChecks(code, folder, old.first ?? { labels: labels.length, contested: count }, Object.fromEntries(entries.filter(([, entry]) => entry)))
  return { read: read.length, contested: count }
}

/** @param {Object<string, *>} entry @param {string[]} [but] @returns {string[]} The fields of a reference entry, one on each line. */
const fieldsOf = (entry, but = []) => Object.entries(entry).filter(([field]) => !but.includes(field))
  .map(([field, value]) => "  " + field + ": " + (typeof value === "string" ? value.replaceAll("\n", "\\n") : JSON.stringify(value)))

/**
 * The list both reviewers read: each label to check with its English, its translation and all its
 * rules. An entry shared by several labels comes once, before the first of them.
 *
 * @param {string} code
 * @param {URL} [folder]
 * @returns {string[]} The lines.
 * @throws {Error} As toCheck.
 */
export function listToCheck(code, folder = FOLDER) {
  const { texts } = languageIn(code, folder)
  const keys = toCheck(code, folder)
  const { names, ...root } = readJson("reference.json", folder)
  const rules = { ...root, "": { names, ...root[""] }, ...allAreas((area) => readJson(area + "/reference.json", folder)) }
  const shared = Object.keys(rules).filter((start) => rules[start].en === undefined).sort((a, b) => a.length - b.length)
  /** @type {Set<string>} */
  const said = new Set()
  return keys.flatMap((key) => {
    const above = shared.filter((start) => !said.has(start) && (start === "" || isUnder(key, start)))
    for (const start of above) said.add(start)
    return [
      ...above.flatMap((start) => ["For every text" + (start === "" ? "" : " under " + start), ...fieldsOf(rules[start]), ""]),
      key, ...fieldsOf({ English: rules[key].en, [code]: texts[key] }), ...fieldsOf(rules[key], ["en"]), ""
    ]
  })
}

/**
 * The list one of the two reads first: the longer labels to check, and the ones written again after
 * being contested, each with its values in place and where it shows. No key, no English, no `when`:
 * they tell the meaning.
 *
 * @param {string} code
 * @param {URL} [folder]
 * @returns {string[]} The lines.
 * @throws {Error} As toCheck.
 */
export function blindList(code, folder = FOLDER) {
  const { texts, check: { labels = {} } } = languageIn(code, folder)
  const rules = allAreas((area) => readJson(area + "/reference.json", folder))
  return toCheck(code, folder).filter((key) => !isShort(rules[key].en) || labels[key]?.contested).flatMap((key, i) => {
    /** @param {string} text @returns {string} */
    const filled = (text) => Object.entries(rules[key].args ?? {}).reduce((out, [mark, arg]) => out.replaceAll(mark, () => String(texts[arg.control] ?? arg.example)), text)
    return [(i + 1) + ". " + formsOf(texts[key]).map((text) => JSON.stringify(filled(text))).join(" / "), "   where: " + rules[key].where, ""]
  })
}

// ---------------------------------------------------------------- The command line

/** @returns {string} As 2026-01-31. */
const today = () => localDay(Date.now(), 0)

/** @returns {string[]} The changes of status the user has not been told, and what to do about them. */
const untold = () => { const changes = statusChanges(); return changes.length === 0 ? [] : [...changes, TELL] }

/** What each command prints, from its arguments; undefined for wrong ones. */
const COMMANDS = {
  /** @param {string[]} args @returns {string[] | undefined} */
  status: (args) => {
    if (args.length === 0) return [...languages().flatMap((code) => report(code)), ...untold()]
    if (args[0] === "--record") return args.length > 1 ? undefined : [...recordStatus(), "wrote i18n/status.json"]
    const changes = wouldChange(args)
    return changes.length === 0 ? ["every language would keep its status"] : changes
  },
  /** @param {string[]} args @returns {string[] | undefined} */
  reviewed: ([code, ...names]) => names.length === 0 ? undefined : (review("reviewed", [code], names, today()), untold()),
  /** @param {string[]} args @returns {string[] | undefined} */
  valid: ([code, ...names]) => names.length === 0 ? undefined : (review("valid", [code], names, today()), untold()),
  /** @param {string[]} names @returns {string[] | undefined} */
  reread: (names) => names.length === 0 ? undefined : (review("reread", languages(), names, today()), untold()),
  /** @param {string[]} args @returns {Promise<string[]> | undefined} */
  measure: ([code, ...rest]) => code === undefined || rest.length > 0 ? undefined
    : measure(code, today()).then(({ asked, found }) => ["labels asked: " + asked + ", with an answer: " + found, ...untold()]),
  /** @param {string[]} args @returns {string[] | undefined} */
  texts: ([code, ...rest]) => {
    if (code === undefined || rest.length > 1 || (rest.length === 1 && rest[0] !== "--blind")) return undefined
    const lines = rest.length === 1 ? blindList(code) : listToCheck(code)
    return lines.length === 0 ? ["nothing to check"] : lines
  },
  /** @param {string[]} args @returns {string[] | undefined} */
  checked: ([code, ...names]) => {
    if (code === undefined) return undefined
    const { read, contested } = check(code, names)
    return ["labels checked: " + read + ", contested: " + contested, ...untold()]
  }
}

const USAGE = `usage: tools/i18n.mjs [--check]
       tools/i18n.mjs status [<key>... | --record]
       tools/i18n.mjs reviewed|valid <code> <key>...
       tools/i18n.mjs reread <key>...
       tools/i18n.mjs measure <code>
       tools/i18n.mjs texts <code> [--blind]
       tools/i18n.mjs checked <code> [<key>...]`

/**
 * The command line, for a command of the records.
 *
 * @param {string[]} args What follows the script's name.
 * @returns {Promise<number>} The exit status.
 */
async function main([command, ...args]) {
  try {
    const lines = Object.hasOwn(COMMANDS, command) ? await COMMANDS[/** @type {keyof typeof COMMANDS} */ (command)](args) : undefined
    if (lines === undefined) { console.error(USAGE); return 2 }
    for (const line of lines) console.log(line)
    return 0
  } catch (e) { console.error(/** @type {Error} */ (e).message); return 1 }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length > 2 && process.argv[2] !== "--check") process.exit(await main(process.argv.slice(2)))
  // The records and the status follow reference.json, not the files written below.
  if (process.argv.length === 2) {
    try { for (const line of [...dropGone(), ...untold()]) console.log(line) }
    catch (e) { console.error(/** @type {Error} */ (e).message); process.exit(1) }
  }
}
writeOrCheck(import.meta.url, generated)
