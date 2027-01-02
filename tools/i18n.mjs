#!/usr/bin/env node
// The texts of the card and the panel in i18n/, for the tools and the tests. English is edited only
// in i18n/<area>/reference.json, beside the rules of each text; this script writes the file that
// Omarchy reads from it:
//   tools/i18n.mjs          write i18n/<area>/en.json, and make every language follow the texts that
//                           are gone or have another key
//   tools/i18n.mjs --check  write nothing; exit 1 if a file differs from its reference
// It also keeps the records of i18n/, which say who vouches for a text; the plugin reads none of
// them. A <key> names one text, or every text whose key goes on after it with a dot; a command that
// is refused writes nothing. What each command is for, and who decides to run it:
// docs/contributing/translations.md.
//   tools/i18n.mjs status [<code>]              the labels of every language, or of the texts of one
//   tools/i18n.mjs status [<code>] --check      exit 1 while a released language, or this one, is open
//   tools/i18n.mjs texts <code> <key>...        a numbered list for a person
//   tools/i18n.mjs texts <code> [--blind]       the list for two checkers: every label nobody has read;
//                                               --blind: the longer ones, without the English
//   tools/i18n.mjs read <code> <key>...         a person who speaks the language has read them, today;
//                                               a fallback among them is left out, and counted
//   tools/i18n.mjs checked <code> [--contested <key>...]
//                                               two checkers have read that list, and contest these
// The maintainer's word; without a code, in every language that needs it:
//   tools/i18n.mjs fallback [<code>] <key>...      the English on purpose, written before or not
//   tools/i18n.mjs same-meaning [<code>] <key>...  the English changed, and means the same
//   tools/i18n.mjs reopen [<code>] <key>...        nobody vouches for them any more; without a code, a
//                                                  fallback stays one
// How other projects write the short labels, in evidence/<code>.json; the only command that uses the
// network:
//   tools/i18n.mjs measure <code>               about two minutes
// Also gives the texts of a language as components/Texts.qml gives them in the shell (textsOf).
import { createHash } from "node:crypto"
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs"
import { pathToFileURL } from "node:url"
import { localDay } from "../logic/dates.mjs"
import { RELEASED_LANGUAGES, listSeparator, showsLanguage, withDigits } from "../logic/languages.mjs"
import { HIDDEN_CHARACTERS } from "../logic/values.mjs"
/** @import { Texts } from "../view/texts.mjs" */
import { writeOrCheck } from "./generated.mjs"
/** @typedef {string | Object<string, string>} Entry  A text, or its plural forms by category. */
/**
 * @typedef {Object} Reading  A text's entry in the record of what a person has read: the first three
 *     fields, or the last alone.
 * @property {string} [en]  markOf the English they read.
 * @property {string} [text]  markOf the translation they read.
 * @property {string} [read]  The day, as 2026-01-31.
 * @property {string} [fallback]  The day the maintainer chose the English.
 */
/**
 * @typedef {Object} Evidence  How other projects translate a label.
 * @property {number} sources  The projects counted.
 * @property {Object<string, number>} used  The three translations most of them use, as `plain` gives them.
 */
/**
 * @typedef {Object} Checked  What two checkers said of a label.
 * @property {string} en  markOf the English they read.
 * @property {string} text  markOf the translation they read.
 * @property {boolean} contested  At least one of them contests it.
 */
/** @typedef {{first?: {labels: number, contested: number}, labels?: Object<string, Checked>}} Check  The record of the checks of a language. */
/** @typedef {{code: string, texts: Object<string, Entry>, record: Object<string, Reading>, evidence: Object<string, Evidence>, check: Check}} Language */
/**
 * @typedef {Object} Known  What is known of a text in a language.
 * @property {string} key
 * @property {"open" | "checked" | "read" | "fallback"} label
 * @property {string} why  Why it is open, or the day it was read or left in English; "" for a checked one.
 * @property {number} weight  How much it needs a person, from 0 to 1.
 * @property {boolean} [common]  Only for a common label with evidence here: ours is among the three most used.
 */

/** The numbers of the weights. A weight orders what a person reads first, and decides nothing. */
export const WEIGHTS = {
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

/** @param {string} path From the folder. @param {URL} [folder] @returns {*} The JSON file there; {} without one, as Omarchy reads it. @throws {Error} For one that is not JSON, by name. */
export const readJson = (path, folder = FOLDER) => {
  let text
  try { text = readFileSync(new URL(path, folder), "utf8") } catch { return {} }
  try { return JSON.parse(text) } catch (e) { throw new Error("i18n/" + path + ": " + /** @type {Error} */ (e).message) }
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

// From Omarchy's list of languages, which is not there on GitHub: the languages written from right to
// left, and the zero of those with digits of their own. The live block "language" ties them to it.
const RIGHT_TO_LEFT = ["ar", "fa", "he", "ur"]
/** @type {Object<string, string>} */
const ZEROS = { bn: "\u09e6", fa: "\u06f0" }

/**
 * The texts of a language, with what components/Texts.qml gives, read from the same files
 * and with the same choice: the language, its base language, English, and English for a text of a
 * language that may not show. With `asked`, as with that component's own `asked`: the language, released
 * or not, then English.
 *
 * @param {string} code The language's code, such as "it" or "pt-BR".
 * @param {boolean} [allowAi] As `allowAiTranslations`: a language that is not released shows too.
 * @param {URL} [folder]
 * @param {boolean} [asked] For one preview or one demo: no base language, whatever `allowAi`.
 * @returns {Texts}
 */
export function textsOf(code, allowAi = false, folder = FOLDER, asked = false) {
  const layers = [...new Set(asked ? [code, "en"] : [code, code.split("-")[0], "en"])].map((language) => ({
    language, texts: allAreas((area) => readJson(area + "/" + language + ".json", folder)), form: new Intl.PluralRules(asked ? "en" : language)
  }))
  const english = layers[layers.length - 1]
  /** @param {(layer: typeof english) => *} has @returns {typeof english} The first layer that has what is asked, when it may show; else English. */
  const layerWith = (has) => {
    const first = layers.find(has)
    return first && showsLanguage(first.language, allowAi || asked) ? first : english
  }
  /** @param {typeof english} layer @param {string} key @param {*} count @returns {string} */
  const textIn = ({ texts, form }, key, count) => {
    const entry = Object.hasOwn(texts, key) ? texts[key] : ""
    return typeof entry === "string" ? entry : entry[form.select(Math.abs(Math.trunc(Number(count) || 0)))] || entry.other || ""
  }
  // A language with no text in the panel has English days, digits, direction and lists too.
  const shown = layerWith(({ texts }) => Object.keys(texts).some((key) => key.startsWith(AREAS.panel))) === english ? "en" : code
  const days = new Intl.DateTimeFormat(shown, { weekday: "short", timeZone: "UTC" })
  return {
    find: (key, count) => textIn(layerWith((layer) => textIn(layer, key, count) !== ""), key, count),
    // 4 January 1970 was a Sunday, day 0.
    weekday: (day) => days.format(new Date(Date.UTC(1970, 0, 4 + day))),
    rightToLeft: RIGHT_TO_LEFT.includes(shown),
    digits: (text) => withDigits(text, ZEROS[shown] || ""),
    separator: listSeparator(shown)
  }
}

/** @param {string} key @returns {boolean} Whether it is a character's line, and not a label. */
const isLine = (key) => key.startsWith(AREAS.themes)

/** @param {string} key @returns {string | undefined} The area its start says. */
const areaOf = (key) => Object.keys(AREAS).find((area) => key.startsWith(AREAS[/** @type {keyof typeof AREAS} */ (area)]))

/** @param {string} key @param {string} start @returns {boolean} Whether `start` names the key, or a key above it. */
export const isUnder = (key, start) => key === start || key.startsWith(start + ".")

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
const languageIn = (code, folder) => ({ code, texts: allAreas((area) => readJson(area + "/" + code + ".json", folder)),
                                        record: readJson("read/" + code + ".json", folder),
                                        evidence: readJson("evidence/" + code + ".json", folder).labels ?? {},
                                        check: readJson("checks/" + code + ".json", folder) })

/** @param {Object<string, *>} entries @param {URL} folder @returns {Object<string, *>} Them in the order of the English; a key it does not have, last. */
const inOrder = (entries, folder) => Object.fromEntries([...new Set([...Object.keys(allAreas((area) => english(area, folder))), ...Object.keys(entries)])]
  .filter((key) => Object.hasOwn(entries, key)).map((key) => [key, entries[key]]))

/** @param {string} code @param {URL} folder @param {Object<string, Reading>} entries Writes the record of what a person has read. */
const writeRead = (code, folder, entries) => writeRecord("read/" + code + ".json", folder, linesOf(inOrder(entries, folder)))

/** @param {string} code @param {URL} folder @param {Check["first"]} first @param {Object<string, Checked>} labels Writes the record of the checks; a missing first result is null, and the tests name it. */
const writeChecks = (code, folder, first, labels) => writeRecord("checks/" + code + ".json", folder,
  "{\n  \"first\": " + JSON.stringify(first ?? null) + ",\n  \"labels\": " + linesOf(inOrder(labels, folder), "  ") + "\n}")

/** @param {string} area @param {string} code @param {URL} folder @param {Object<string, Entry>} texts Writes the texts of a language. */
const writeTexts = (area, code, folder, texts) => writeRecord(area + "/" + code + ".json", folder, JSON.stringify(texts, null, 2))

/** @param {string} path @param {URL} folder @param {Object<string, Object<string, Object<string, string>>>} entries Writes rejected words, one on each line. */
const writeRejected = (path, folder, entries) => writeRecord(path, folder, "{\n" + Object.entries(entries).map(([start, words]) => "  " + JSON.stringify(start) + ": {\n"
  + Object.entries(words).map(([word, said]) => "    " + JSON.stringify(word) + ": {" + Object.entries(said).map((pair) => pair.map((part) => JSON.stringify(part)).join(": ")).join(", ") + "}").join(",\n")
  + "\n  }").join(",\n") + "\n}")

/** @param {Object<string, *>} entries @param {string[]} keys @returns {Object<string, *>} The others. */
const without = (entries, keys) => Object.fromEntries(Object.entries(entries).filter(([key]) => !keys.includes(key)))

// ---------------------------------------------------------------- Texts gone, texts with another key

/**
 * The texts the records of a language still name and the English no longer has.
 *
 * @param {string} code
 * @param {URL} [folder]
 * @returns {{read: string[], check: string[]}} Their keys, by record.
 */
export function goneIn(code, folder = FOLDER) {
  const en = allAreas((area) => english(area, folder))
  const { record, check } = languageIn(code, folder)
  /** @param {Object<string, *>} entries @returns {string[]} */
  const gone = (entries) => Object.keys(entries).filter((key) => !Object.hasOwn(en, key))
  return { read: gone(record), check: gone(check.labels ?? {}) }
}

/**
 * What happened to the keys since en.json was written. A text gone and a text new with the same
 * English are one that changed key, when there is one of each; with more, nobody can tell.
 *
 * @param {Object<string, Entry>} now The English of the references.
 * @param {URL} folder
 * @returns {{gone: string[], renamed: Map<string, string>, unsure: string[]}} `renamed` from the old
 *     key to the new; `gone` has the renamed ones too; `unsure` in words.
 */
function keyChanges(now, folder) {
  const before = allAreas((area) => readJson(area + "/en.json", folder))
  const gone = Object.keys(before).filter((key) => !Object.hasOwn(now, key))
  const added = Object.keys(now).filter((key) => !Object.hasOwn(before, key))
  const renamed = new Map(), unsure = []
  for (const key of added) {
    const text = JSON.stringify(now[key])
    const from = gone.filter((old) => JSON.stringify(before[old]) === text), to = added.filter((other) => JSON.stringify(now[other]) === text)
    if (from.length === 1 && to.length === 1) renamed.set(from[0], key)
    else if (from.length > 0) unsure.push(key + ": new, with the English of " + from.join(" and ") + ": which one changed key cannot be told, so it is to write again")
  }
  return { gone, renamed, unsure }
}

/**
 * The rejected words of a language after some texts went or changed key: the words of a text follow
 * it, the ones said of every text under a start too; a start goes with the last text under it.
 *
 * @param {Object<string, Object<string, *>>} rejected
 * @param {string[]} keys The keys of the English.
 * @param {{gone: string[], renamed: Map<string, string>}} changes
 * @returns {{next: Object<string, Object<string, *>>, said: string[]}} `said`: what changed, in words.
 */
function rejectedAfter(rejected, keys, { gone, renamed }) {
  /** @type {Object<string, Object<string, *>>} */
  const next = {}
  const said = []
  for (const [start, words] of Object.entries(rejected)) {
    const to = [...renamed].filter(([old, key]) => isUnder(old, start) && !isUnder(key, start)).map(([, key]) => key)
    const stays = keys.some((key) => isUnder(key, start)) || !gone.some((key) => isUnder(key, start))
    for (const key of stays ? [start, ...to] : to) next[key] = { ...next[key], ...words }
    if (to.length > 0) said.push(start + ": its words are " + (stays ? "also " : "") + "under " + to.join(", "))
    else if (!stays) said.push(start + ": gone from the English, taken out")
  }
  return { next, said }
}

/**
 * The entries of a file after some texts went or changed key. A new key the file has already keeps
 * its own entry.
 *
 * @template T
 * @param {Object<string, T>} entries
 * @param {Map<string, string>} renamed
 * @param {(key: string) => boolean} goes
 * @returns {{next: Object<string, T>, said: string[]}} `said`: what changed, in words.
 */
function entriesAfter(entries, renamed, goes) {
  const next = Object.entries(entries).flatMap(([key, entry]) => {
    const to = renamed.get(key)
    if (to === undefined) return goes(key) ? [] : [[key, entry]]
    return Object.hasOwn(entries, to) ? [] : [[to, entry]]
  })
  const said = Object.keys(entries).flatMap((key) => renamed.has(key) ? [key + ": now " + renamed.get(key)] : goes(key) ? [key + ": gone from the English, taken out"] : [])
  return { next: Object.fromEntries(next), said }
}

/**
 * The texts of a language after some went or changed key, by area: a key can change area too. A key
 * that was never in the English is somebody's mistake: it stays, and the tests name it.
 *
 * @param {Object<string, Object<string, Entry>>} files The texts of each area.
 * @param {{gone: string[], renamed: Map<string, string>}} changes
 * @returns {{area: string, next: Object<string, Entry>, said: string[]}[]}
 */
function textsAfter(files, { gone, renamed }) {
  const keys = [...renamed.values()]
  const after = Object.entries(files).map(([area, texts]) => ({ area, ...entriesAfter(texts, renamed, (key) => gone.includes(key)) }))
  const strays = after.flatMap(({ area, next }) => Object.entries(next).filter(([key]) => keys.includes(key) && areaOf(key) !== area))
  return after.map(({ area, next, said }) => ({ area, said, next: {
    ...Object.fromEntries(strays.filter(([key]) => areaOf(key) === area)),
    ...Object.fromEntries(Object.entries(next).filter(([key]) => !strays.some(([stray]) => stray === key)))
  } }))
}

/**
 * Makes every language follow the English after en.json was last written: a text that is gone leaves
 * its files, its records and its rejected words; one that changed key takes them all along. It
 * reads everything first, so that a broken file stops it before any is written, and writes only the
 * files where something changes.
 *
 * @param {URL} [folder]
 * @returns {string[]} One line for each file and text.
 * @throws {Error} For an area whose reference or en.json has no texts: the file is missing, not its
 *     texts removed, and without the old en.json nobody can tell which ones went.
 */
export function followEnglish(folder = FOLDER) {
  const areas = Object.keys(AREAS)
  const empty = areas.flatMap((area) => [
    ...(Object.keys(english(area, folder)).length === 0 ? [area + "/reference.json"] : []),
    ...(Object.keys(readJson(area + "/en.json", folder)).length === 0 ? [area + "/en.json"] : [])
  ])
  if (empty.length > 0) throw new Error("no English texts, nothing written: " + empty.map((path) => "i18n/" + path).join(", ") + " (take it back from git)")
  const en = allAreas((area) => english(area, folder))
  const changes = keyChanges(en, folder)
  /** @param {Object<string, *>} entries */
  const recordAfter = (entries) => entriesAfter(entries, changes.renamed, (key) => !Object.hasOwn(en, key))

  const files = languages(folder).flatMap((code) => {
    const old = Object.fromEntries(areas.map((area) => [area, readJson(area + "/" + code + ".json", folder)]))
    const { record, check } = languageIn(code, folder)
    const [read, checks] = [recordAfter(record), recordAfter(check.labels ?? {})]
    return [
      ...textsAfter(old, changes).map(({ area, next, said }) => ({ path: area + "/" + code + ".json", old: old[area], next, said, write: () => writeTexts(area, code, folder, next) })),
      { path: "read/" + code + ".json", old: record, ...read, write: () => writeRead(code, folder, read.next) },
      { path: "checks/" + code + ".json", old: check.labels ?? {}, ...checks, write: () => writeChecks(code, folder, check.first, checks.next) }
    ]
  })
  // The words of a language with no texts yet too.
  const rejected = (existsSync(new URL("rejected/", folder)) ? readdirSync(new URL("rejected/", folder)).sort() : []).map((file) => {
    const path = "rejected/" + file, old = readJson(path, folder), after = rejectedAfter(old, Object.keys(en), changes)
    return { path, old, ...after, write: () => writeRejected(path, folder, after.next) }
  })
  const changed = [...files, ...rejected].filter(({ old, next }) => JSON.stringify(old) !== JSON.stringify(next))
  for (const { write } of changed) write()
  return [...changed.flatMap(({ path, said }) => said.map((line) => "i18n/" + path + " " + line)), ...changes.unsure]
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
 * @param {string} [code] Its language, whose capitals it has: Turkish "İptal" is "iptal".
 * @returns {string}
 */
export const plain = (text, code = "en") => text.normalize("NFC").replace(/\([_&]?\p{L}\)|[_&](?=\p{L})/gu, "").toLocaleLowerCase(code)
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
 * @param {string} [code] The language of the targets.
 * @returns {Evidence | undefined} undefined when no row is left.
 */
export function tally(rows, label, code = "en") {
  /** @type {Map<string, number>} */
  const projects = new Map()
  for (const row of rows) {
    const { source, target, sources_count: count } = row ?? {}
    if (!isLabel(source) || !isLabel(target) || plain(source) !== plain(label) || !Number.isSafeInteger(count) || count < 1) continue
    const text = plain(target, code)
    projects.set(text, (projects.get(text) ?? 0) + count)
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
    const evidence = tally(rows, label, code)
    if (evidence) found[label] = evidence
    await wait(PAUSE)
  }
  writeRecord("evidence/" + code + ".json", folder, "{\n  \"asked\": " + JSON.stringify(today) + ",\n  \"labels\": " + linesOf(found, "  ") + "\n}")
  return { asked: labels.length, found: Object.keys(found).length }
}

// ---------------------------------------------------------------- The labels and the weight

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
function measured({ code, texts, evidence }, key, en) {
  const found = /** @type {Evidence | undefined} */ (typeof en === "string" ? valueOf(evidence, plain(en)) : undefined)
  if (!found) return undefined
  const ours = texts[key]
  const share = (typeof ours === "string" ? valueOf(found.used, plain(ours, code)) ?? 0 : 0) / found.sources
  const spread = 1.96 ** 2 / found.sources
  return 1 - (share + spread / 2) / (1 + spread)
}

/** @param {Entry} text @returns {string} What ties the entry of a record to a text: the first 12 hexadecimal digits of its SHA-256. */
export const markOf = (text) => createHash("sha256").update(JSON.stringify(text)).digest("hex").slice(0, 12)

/**
 * What the records say of a text that is written: the entry about the text as it is now; without one,
 * the one about its translation, then any. What a person read comes before what two checkers did.
 *
 * @param {Language} language
 * @param {string} key
 * @param {Entry} en
 * @returns {{entry: Reading & Partial<Checked>, english: boolean, translation: boolean} | undefined}
 *     `english` and `translation`: whether each changed since. undefined when nobody saw the text.
 */
function vouched({ texts, record, check }, key, en) {
  const [enNow, textNow] = [markOf(en), markOf(texts[key])]
  const all = [valueOf(record, key), valueOf(check.labels ?? {}, key)].filter((entry) => entry?.en !== undefined)
    .map((entry) => ({ entry, english: entry.en !== enNow, translation: entry.text !== textNow }))
  return all.find((one) => !one.english && !one.translation) ?? all.find((one) => !one.translation) ?? all[0]
}

/** @param {Pick<Language, "texts" | "record">} language @param {string} key @returns {string | undefined} The day the maintainer chose the English for it; undefined for any other text, one written after that too. */
const fallbackDay = ({ texts, record }, key) => Object.hasOwn(texts, key) ? undefined : valueOf(record, key)?.fallback

/**
 * The label of a text, with the reason or the day.
 *
 * @param {Language} language
 * @param {string} key
 * @param {Entry} en
 * @param {boolean} needsPerson Whether two checkers are not enough for it.
 * @returns {Pick<Known, "label" | "why">}
 */
function labelOf(language, key, en, needsPerson) {
  const day = fallbackDay(language, key)
  if (day) return { label: "fallback", why: day }
  if (!Object.hasOwn(language.texts, key)) return { label: "open", why: "not written" }
  const found = vouched(language, key, en)
  if (!found) return { label: "open", why: "new" }
  if (found.english || found.translation) return { label: "open", why: !found.translation ? "English changed" : found.english ? "both changed" : "text changed" }
  if (found.entry.read) return { label: "read", why: found.entry.read }
  // Only a clear "no" passes: the file can be written by hand.
  if (found.entry.contested !== false) return { label: "open", why: "contested" }
  return needsPerson ? { label: "open", why: "needs a person" } : { label: "checked", why: "" }
}

/**
 * What is known of each text of a language, in the order of the English.
 *
 * @param {string} code The language's code.
 * @param {URL} [folder]
 * @returns {Known[]}
 */
export function knownTexts(code, folder = FOLDER) {
  const language = languageIn(code, folder)
  const readIn = WEIGHTS.readIn.map((other) => languageIn(other, folder))
  const marked = Object.entries(allAreas((area) => readJson(area + "/reference.json", folder))).filter(([, rules]) => rules.needsPerson === true).map(([start]) => start)
  return Object.entries(allAreas((area) => english(area, folder))).map(([key, en]) => {
    const needsPerson = marked.some((start) => isUnder(key, start))
    const everywhere = needsPerson ? 1 : readIn.reduce((sum, other) => sum + (measured(other, key, en) ?? WEIGHTS.unknown), 0) / readIn.length
    const here = Object.hasOwn(language.texts, key) ? measured(language, key, en) : undefined
    const common = everywhere < WEIGHTS.common && here !== undefined
      ? { common: Object.hasOwn(language.evidence[plain(/** @type {string} */ (en))].used, plain(String(language.texts[key]), code)) } : {}
    const { label, why } = labelOf(language, key, en, needsPerson)
    return { key, label, why, ...common, weight: why === "contested" ? 1 : Math.max(everywhere, here ?? 0) }
  })
}

/** @param {Known[]} texts @returns {"open" | "settled" | "read"} The label of a language: the one of its weakest text. */
export const languageLabel = (texts) => texts.some(({ label }) => label === "open") ? "open" : texts.every(({ label }) => label === "read") ? "read" : "settled"

// ---------------------------------------------------------------- The report

/** The columns of the table, each with its width: fixed, so that two tables differ only where a language does. */
const COLUMNS = Object.entries({ language: 8, label: 7, released: 8, read: 4, checked: 7, fallback: 8, open: 4 })

/** @param {(string | number)[]} cells @returns {string} A row: words to the left, numbers to the right. */
const row = (cells) => cells.map((cell, i) => i < 3 ? String(cell).padEnd(COLUMNS[i][1]) : String(cell).padStart(COLUMNS[i][1])).join("  ")

/**
 * The table of `status`.
 *
 * @param {string[]} codes
 * @param {URL} [folder]
 * @returns {string[]} The heading and a row for each language.
 */
export const table = (codes, folder = FOLDER) => [row(COLUMNS.map(([name]) => name)), ...codes.map((code) => {
  const texts = knownTexts(code, folder)
  return row([code, languageLabel(texts), RELEASED_LANGUAGES.includes(code) ? "yes" : "no", ...COLUMNS.slice(3).map(([label]) => texts.filter((text) => text.label === label).length)])
})]

/** @param {string} code @param {URL} folder @returns {Known[]} The texts of a language that no person has read, the heaviest first. */
const notRead = (code, folder) => knownTexts(code, folder).filter(({ label }) => label !== "read").sort((a, b) => b.weight - a.weight)

/**
 * How many labels a person wrote again among the ones two checkers had passed: it says how far a
 * check can be trusted. Only where the person read the text as it is now, and the English is still
 * the one of the check.
 *
 * @param {string} code
 * @param {URL} folder
 * @returns {{passed: number, changed: number}}
 */
function overturned(code, folder) {
  const { texts, check } = languageIn(code, folder)
  const en = allAreas((area) => english(area, folder))
  const read = new Set(knownTexts(code, folder).filter(({ label }) => label === "read").map(({ key }) => key))
  const both = Object.entries(check.labels ?? {}).filter(([key, entry]) => read.has(key) && entry.contested === false && entry.en === markOf(en[key]))
  return { passed: both.length, changed: both.filter(([key, entry]) => entry.text !== markOf(texts[key])).length }
}

/**
 * What `status` prints of one language: its row, the numbers of its checks, and every text no person
 * has read.
 *
 * @param {string} code
 * @param {URL} [folder]
 * @returns {string[]} The lines.
 * @throws {Error} For a language that does not exist.
 */
export function report(code, folder = FOLDER) {
  keysNamed([code], [], folder)
  const { first } = languageIn(code, folder).check
  const common = knownTexts(code, folder).filter((text) => text.common !== undefined)
  const { passed, changed } = overturned(code, folder)
  const texts = notRead(code, folder)
  return [
    ...table([code], folder),
    ...first ? ["contested at the first check: " + first.contested + " of " + first.labels + " labels"] : [],
    ...passed === 0 ? [] : ["changed by a person after a check: " + changed + " of " + passed + " labels passed"],
    ...common.length === 0 ? [] : ["common labels among the three most used translations: " + common.filter((text) => text.common).length + " of " + common.length],
    ...texts.map(({ key, label, why, weight }) => label.padEnd(8) + "  " + why.padEnd(15) + "  " + weight.toFixed(2) + "  " + key)
  ]
}

/**
 * The open texts of some languages: what `status --check` fails for.
 *
 * @param {string[]} codes
 * @param {URL} [folder]
 * @returns {string[]} One line for each, with the reason.
 */
export const openTexts = (codes, folder = FOLDER) => codes.flatMap((code) => notRead(code, folder).filter(({ label }) => label === "open")
  .map(({ key, why }) => code + " " + key + ": open, " + why))

// ---------------------------------------------------------------- Who vouches for a text

/** @param {string[]} names @param {string[]} keys The texts a command has something to do for. @param {string} why @throws {Error} When a name has none: a command does all it is asked, or nothing. */
function refuseIdle(names, keys, why) {
  const idle = names.filter((name) => !keys.some((key) => isUnder(key, name)))
  if (idle.length > 0) throw new Error(why + ": " + idle.join(", "))
}

/**
 * Records that a person who speaks the language has read some texts as they are now. A fallback among
 * them is left as it is: nobody read a translation of it.
 *
 * @param {string} code
 * @param {string[]} names Keys, or the starts of keys before a dot.
 * @param {string} today As 2026-01-31.
 * @param {URL} [folder]
 * @returns {{read: number, fallback: number}} How many were recorded, and how many left out.
 * @throws {Error} For a language or a key that does not exist, a text that is not written, or a name
 *     with nothing under it but fallbacks.
 */
export function recordRead(code, names, today, folder = FOLDER) {
  const keys = keysNamed([code], names, folder)
  const language = languageIn(code, folder), { texts, record } = language
  const en = allAreas((area) => english(area, folder))
  const written = keys.filter((key) => !fallbackDay(language, key))
  const missing = written.filter((key) => !Object.hasOwn(texts, key))
  if (missing.length > 0) throw new Error("not written in " + code + ", so not read: " + missing.join(", "))
  refuseIdle(names, written, "in English on purpose in " + code)
  writeRead(code, folder, { ...record, ...Object.fromEntries(written.map((key) => [key, { en: markOf(en[key]), text: markOf(texts[key]), read: today }])) })
  return { read: written.length, fallback: keys.length - written.length }
}

/**
 * Records, with the day, that some texts of a language are in English on purpose, or of each released
 * one where they are open, and takes out the translations there are.
 *
 * @param {string | undefined} code
 * @param {string[]} names Keys, or the starts of keys before a dot.
 * @param {string} today As 2026-01-31.
 * @param {URL} [folder]
 * @returns {string[]} One line for each, with the translation taken out.
 * @throws {Error} For a language or a key that does not exist, or a name with nothing to take out.
 */
export function fallBack(code, names, today, folder = FOLDER) {
  const keys = keysNamed(code === undefined ? [] : [code], names, folder)
  const work = (code === undefined ? RELEASED_LANGUAGES : [code]).map((one) => ({
    one, ...languageIn(one, folder), files: Object.keys(AREAS).map((area) => ({ area, texts: readJson(area + "/" + one + ".json", folder) })),
    out: knownTexts(one, folder).filter(({ key, label }) => keys.includes(key) && (code === undefined ? label === "open" : label !== "fallback")).map(({ key }) => key)
  }))
  refuseIdle(names, work.flatMap(({ out }) => out), code === undefined ? "open in no released language" : "already in English in " + code)
  return work.filter(({ out }) => out.length > 0).flatMap(({ one, texts, record, check, files, out }) => {
    for (const file of files) if (out.some((key) => Object.hasOwn(file.texts, key))) writeTexts(file.area, one, folder, without(file.texts, out))
    writeRead(one, folder, { ...record, ...Object.fromEntries(out.map((key) => [key, { fallback: today }])) })
    if (out.some((key) => Object.hasOwn(check.labels ?? {}, key))) writeChecks(one, folder, check.first, without(check.labels ?? {}, out))
    return out.map((key) => one + " " + key + ": in English; it was " + (Object.hasOwn(texts, key) ? JSON.stringify(texts[key]) : "not written"))
  })
}

/**
 * Keeps what the records say of some texts whose English changed and still means the same. Where the
 * translation changed too, the text stays open.
 *
 * @param {string | undefined} code Every language without one.
 * @param {string[]} names Keys, or the starts of keys before a dot.
 * @param {URL} [folder]
 * @returns {string[]} One line for each text and language.
 * @throws {Error} For a language or a key that does not exist, a name with nothing to keep, or
 *     languages whose texts were read with different English ones: one meaning cannot be said of both.
 */
export function keepMeaning(code, names, folder = FOLDER) {
  const keys = keysNamed(code === undefined ? [] : [code], names, folder)
  const en = allAreas((area) => english(area, folder))
  const work = (code === undefined ? languages(folder) : [code]).map((one) => ({ one, language: languageIn(one, folder) }))
  const stale = work.flatMap(({ one, language }) => keys.flatMap((key) => {
    const found = Object.hasOwn(language.texts, key) ? vouched(language, key, en[key]) : undefined
    return found?.english ? [{ one, key, ...found }] : []
  }))
  for (const key of keys) {
    /** @type {Map<string | undefined, string[]>} */
    const readWith = new Map()
    for (const { one, entry } of stale.filter((text) => text.key === key)) readWith.set(entry.en, [...readWith.get(entry.en) ?? [], one])
    if (readWith.size > 1) throw new Error(key + " was read with different English texts: " + [...readWith.values()].map((codes, i) => codes.join(" and ") + " with " + (i === 0 ? "one" : "another")).join(", ") + ". Name one language")
  }
  const changed = stale.filter(({ translation }) => translation).map(({ one, key }) => one + " " + key + ": still open, its translation changed too")
  refuseIdle(names, stale.filter(({ translation }) => !translation).map(({ key }) => key), [...changed, "nothing to keep"].join("\n"))
  for (const { one, language: { record, check } } of work) {
    const kept = stale.filter((text) => text.one === one && !text.translation)
    /** @param {Object<string, *>} entries @returns {Object<string, *>} With the English of today, where it was the one of the entry that counts. */
    const updated = (entries) => Object.fromEntries(Object.entries(entries).map(([key, entry]) => [key,
      kept.some((text) => text.key === key && text.entry.en === entry.en && text.entry.text === entry.text) ? { ...entry, en: markOf(en[key]) } : entry]))
    if (kept.some(({ key }) => Object.hasOwn(record, key))) writeRead(one, folder, updated(record))
    if (kept.some(({ key }) => Object.hasOwn(check.labels ?? {}, key))) writeChecks(one, folder, check.first, updated(check.labels ?? {}))
  }
  return [...stale.filter(({ translation }) => !translation).map(({ one, key, entry }) => one + " " + key + ": same meaning, " + (entry.read ? "read on " + entry.read : entry.contested === false ? "checked" : "contested")), ...changed]
}

/**
 * Takes some texts out of both records: nobody vouches for them any more. In every language a fallback
 * stays, since an English text has nothing to read again; in the one named, the choice is taken back.
 *
 * @param {string | undefined} code Every language without one.
 * @param {string[]} names Keys, or the starts of keys before a dot.
 * @param {URL} [folder]
 * @returns {string[]} One line for each text and language.
 * @throws {Error} For a language or a key that does not exist, or a name with nothing to reopen.
 */
export function reopen(code, names, folder = FOLDER) {
  const keys = keysNamed(code === undefined ? [] : [code], names, folder)
  const work = (code === undefined ? languages(folder) : [code]).map((one) => {
    const language = languageIn(one, folder), { record, check } = language
    const stays = code === undefined ? keys.filter((key) => fallbackDay(language, key)) : []
    return { one, record, check, stays, out: keys.filter((key) => !stays.includes(key) && (Object.hasOwn(record, key) || Object.hasOwn(check.labels ?? {}, key))) }
  })
  const still = work.flatMap(({ one, stays }) => stays.map((key) => one + " " + key + ": still in English"))
  refuseIdle(names, work.flatMap(({ out }) => out), [...still, "in no record"].join("\n"))
  for (const { one, record, check, out } of work) {
    if (out.some((key) => Object.hasOwn(record, key))) writeRead(one, folder, without(record, out))
    if (out.some((key) => Object.hasOwn(check.labels ?? {}, key))) writeChecks(one, folder, check.first, without(check.labels ?? {}, out))
  }
  return [...work.flatMap(({ one, out }) => out.map((key) => one + " " + key + ": open")), ...still]
}

// ---------------------------------------------------------------- What checkers and people read

/**
 * The labels two checkers have to read: every one that is written and no person has read, at each
 * check. One that shares its verb with a corrected label is then read again beside it.
 *
 * @param {string} code
 * @param {URL} folder
 * @returns {string[]} Their keys.
 * @throws {Error} For a language that does not exist.
 */
function toCheck(code, folder) {
  keysNamed([code], [], folder)
  const { texts } = languageIn(code, folder)
  return knownTexts(code, folder).filter(({ key, label }) => !isLine(key) && label !== "read" && Object.hasOwn(texts, key)).map(({ key }) => key)
}

/**
 * Records that two checkers have read every label of toCheck. The guide says who they may be: the
 * script cannot know.
 *
 * @param {string} code
 * @param {string[]} names The labels at least one of them contests: keys, or the starts of keys before a dot.
 * @param {URL} [folder]
 * @returns {{labels: number, contested: number}}
 * @throws {Error} For a language or a key that does not exist, or a label that was not to check.
 */
export function recordCheck(code, names, folder = FOLDER) {
  const contested = keysNamed([code], names, folder)
  const keys = toCheck(code, folder)
  if (keys.length === 0) throw new Error("nothing to check in " + code)
  refuseIdle(names, keys, "not among the labels to check")
  const { texts, check } = languageIn(code, folder)
  const en = allAreas((area) => english(area, folder))
  const count = { labels: keys.length, contested: keys.filter((key) => contested.includes(key)).length }
  writeChecks(code, folder, check.first ?? count, { ...check.labels, ...Object.fromEntries(keys.map((key) => [key, { en: markOf(en[key]), text: markOf(texts[key]), contested: contested.includes(key) }])) })
  return count
}

/** @param {Entry} entry @param {*} rules Of its key. @param {Object<string, Entry>} texts Of the same language. @returns {string} Its forms, each quoted and with its values in place. */
const shown = (entry, rules, texts) => formsOf(entry).map((text) => JSON.stringify(Object.entries(rules.args ?? {})
  .reduce((out, [mark, arg]) => out.replaceAll(mark, () => String(texts[arg.control] ?? arg.example)), text))).join(" / ")

/** @param {Object<string, *>} entry @param {string[]} [but] @returns {string[]} The fields of a reference entry, one on each line. */
const fieldsOf = (entry, but = []) => Object.entries(entry).filter(([field]) => !but.includes(field))
  .map(([field, value]) => "  " + field + ": " + (typeof value === "string" ? value.replaceAll("\n", "\\n") : JSON.stringify(value)))

/**
 * The list both checkers read: each label of toCheck with its English, its translation and all its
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
 * The list one of the two reads first: the longer labels to check, and the ones contested before,
 * each with its values in place and where it shows. No key, no English, no `when`: they tell the
 * meaning.
 *
 * @param {string} code
 * @param {URL} [folder]
 * @returns {string[]} The lines.
 * @throws {Error} As toCheck.
 */
export function blindList(code, folder = FOLDER) {
  const { texts, check: { labels = {} } } = languageIn(code, folder)
  const rules = allAreas((area) => readJson(area + "/reference.json", folder))
  return toCheck(code, folder).filter((key) => !isShort(rules[key].en) || labels[key]?.contested)
    .flatMap((key, i) => [(i + 1) + ". " + shown(texts[key], rules[key], texts), "   where: " + rules[key].where, ""])
}

/**
 * The list for a person who speaks the language: the texts named, numbered, each with its English,
 * where it shows and when; which key each number is, at the end.
 *
 * @param {string} code
 * @param {string[]} names Keys, or the starts of keys before a dot.
 * @param {URL} [folder]
 * @returns {string[]} The lines.
 * @throws {Error} For a language or a key that does not exist.
 */
export function listForPerson(code, names, folder = FOLDER) {
  const keys = keysNamed([code], names, folder)
  const language = languageIn(code, folder), { texts } = language
  const en = allAreas((area) => english(area, folder))
  const rules = allAreas((area) => readJson(area + "/reference.json", folder))
  /** @param {string} key @returns {string} */
  const inPlace = (key) => fallbackDay(language, key) ? "(in English on purpose)" : "(not written: the English shows)"
  return [
    ...keys.flatMap((key, i) => [(i + 1) + ". " + (Object.hasOwn(texts, key) ? shown(texts[key], rules[key], texts) : inPlace(key)), "   English: " + shown(en[key], rules[key], en),
      ...["where", "when"].filter((field) => rules[key][field]).map((field) => "   " + field + ": " + rules[key][field]), ""]),
    "Keys, not for the person:", ...keys.map((key, i) => (i + 1) + ". " + key)
  ]
}

// ---------------------------------------------------------------- The command line

/** @returns {string} As 2026-01-31. */
const today = () => localDay(Date.now(), 0)

/** Where the maintainer finds what to do about an open text. */
const FOR_THE_MAINTAINER = "For the maintainer: docs/contributing/translations.md, \"For the maintainer\""

/** @param {string[]} args @returns {[string | undefined, string[]]} A language, when the first is one, and the rest. No key can be a code: each starts with an area's. */
const codeFirst = (args) => args.length === 0 || /^(ui|theme)(\.|$)/.test(args[0]) ? [undefined, args] : [args[0], args.slice(1)]

/** What each command prints, from its arguments; undefined for wrong ones. */
const COMMANDS = {
  /** @param {string[]} args @returns {string[] | undefined} @throws {Error} With --check, for an open text. */
  status: (args) => {
    const [code, ...more] = args.filter((arg) => arg !== "--check")
    if (more.length > 0 || code?.startsWith("-")) return undefined
    if (!args.includes("--check")) return code === undefined ? table(languages()) : report(code)
    if (code !== undefined) keysNamed([code], [], FOLDER)
    const open = openTexts(code === undefined ? RELEASED_LANGUAGES : [code])
    if (open.length > 0) throw new Error([...open, FOR_THE_MAINTAINER].join("\n"))
    return [(code ?? "every released language") + ": no text is open"]
  },
  /** @param {string[]} args @returns {string[] | undefined} */
  texts: ([code, ...rest]) => {
    if (code === undefined || (rest.includes("--blind") && rest.length > 1)) return undefined
    if (rest.length > 0 && rest[0] !== "--blind") return listForPerson(code, rest)
    const lines = rest.length === 1 ? blindList(code) : listToCheck(code)
    return lines.length === 0 ? ["nothing to check"] : lines
  },
  /** @param {string[]} args @returns {string[] | undefined} */
  read: ([code, ...names]) => {
    if (names.length === 0) return undefined
    const { read, fallback } = recordRead(code, names, today())
    return [code + ": " + read + " read" + (fallback > 0 ? ", " + fallback + " in English on purpose" : "")]
  },
  /** @param {string[]} args @returns {string[] | undefined} */
  checked: ([code, flag, ...names]) => {
    if (code === undefined || (flag !== undefined && (flag !== "--contested" || names.length === 0))) return undefined
    const { labels, contested } = recordCheck(code, names)
    return [code + ": " + labels + " labels checked, " + contested + " contested"]
  },
  /** @param {string[]} args @returns {string[] | undefined} */
  fallback: (args) => { const [code, names] = codeFirst(args); return names.length === 0 ? undefined : fallBack(code, names, today()) },
  /** @param {string[]} args @returns {string[] | undefined} */
  "same-meaning": (args) => { const [code, names] = codeFirst(args); return names.length === 0 ? undefined : keepMeaning(code, names) },
  /** @param {string[]} args @returns {string[] | undefined} */
  reopen: (args) => { const [code, names] = codeFirst(args); return names.length === 0 ? undefined : reopen(code, names) },
  /** @param {string[]} args @returns {Promise<string[]> | undefined} */
  measure: ([code, ...rest]) => code === undefined || rest.length > 0 ? undefined
    : measure(code, today()).then(({ asked, found }) => ["labels asked: " + asked + ", with an answer: " + found])
}

const USAGE = `usage: tools/i18n.mjs [--check]
       tools/i18n.mjs status [<code>] [--check]
       tools/i18n.mjs texts <code> [<key>... | --blind]
       tools/i18n.mjs read <code> <key>...
       tools/i18n.mjs checked <code> [--contested <key>...]
       tools/i18n.mjs fallback|same-meaning|reopen [<code>] <key>...
       tools/i18n.mjs measure <code>`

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
  // Not process.exit(): it would drop the lines that a full pipe has not taken yet.
  if (process.argv.length > 2 && process.argv[2] !== "--check") process.exitCode = await main(process.argv.slice(2))
  else {
    // Before the files below are written: the old ones say which texts are gone.
    if (process.argv.length === 2) {
      try { for (const line of followEnglish()) console.log(line) }
      catch (e) { console.error(/** @type {Error} */ (e).message); process.exit(1) }
    }
    writeOrCheck(import.meta.url, generated)
  }
}
