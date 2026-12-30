#!/usr/bin/env node
// The texts of the card and the panel in i18n/, for the tools and the tests. English is edited only
// in i18n/<area>/reference.json, beside the rules of each text; this script writes the file that
// Omarchy reads from it:
//   tools/i18n.mjs          write i18n/<area>/en.json
//   tools/i18n.mjs --check  write nothing; exit 1 if a file differs from its reference
// It also keeps i18n/reviews/<code>.json, the record of what a person who speaks the language has
// read; a <key> names one text, or every text whose key goes on after it with a dot:
//   tools/i18n.mjs status                    each language's texts to read; never fails
//   tools/i18n.mjs reviewed <code> <key>...  a person has read them, today
//   tools/i18n.mjs valid <code> <key>...     still right after a small edit: the date stays
//   tools/i18n.mjs reread <key>...           a rule changed: to read again in every language
// Also gives the texts of a language as components/Texts.qml gives them in the shell (textsOf).
import { createHash } from "node:crypto"
import { readFileSync, readdirSync, writeFileSync } from "node:fs"
import { pathToFileURL } from "node:url"
import { localDay } from "../logic/dates.mjs"
import { writeOrCheck } from "./generated.mjs"
/** @typedef {string | Object<string, string>} Entry  A text, or its plural forms by category. */
/**
 * @typedef {Object} Review  A text's entry in a record.
 * @property {string} mark  markOf the texts read; "" when a rule changed since.
 * @property {string} lastReview  The day a person last read it, as 2026-01-31.
 */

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

// ---------------------------------------------------------------- What a person has read

/**
 * What ties a review to the two texts it was about.
 *
 * @param {Entry} en The English text.
 * @param {Entry} translation Its translation.
 * @returns {string} The first 12 hexadecimal digits of their SHA-256.
 */
export const markOf = (en, translation) => createHash("sha256").update(JSON.stringify([en, translation])).digest("hex").slice(0, 12)

/** @param {string} code @param {URL} folder @returns {{texts: Object<string, Entry>, record: Object<string, Review>}} */
const languageIn = (code, folder) => ({ texts: allAreas((area) => readJson(area + "/" + code + ".json", folder)),
                                        record: readJson("reviews/" + code + ".json", folder) })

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
  /** @param {string} name @returns {string[]} */
  const named = (name) => Object.keys(en).filter((key) => key === name || key.startsWith(name + "."))
  const keys = new Set(names.flatMap(named))
  const wrong = [...codes.filter((code) => !languages(folder).includes(code)), ...names.filter((name) => named(name).length === 0)]
  if (wrong.length > 0) throw new Error("no such language or text: " + wrong.join(", "))
  const records = codes.map((code) => {
    const { texts, record } = languageIn(code, folder)
    const next = Object.keys(en).map((key) => /** @type {const} */ ([key, keys.has(key) ? REVIEWS[command](record[key], markOf(en[key], texts[key]), today) : record[key]]))
    const never = next.filter(([key, entry]) => command === "valid" && keys.has(key) && !entry).map(([key]) => key)
    if (never.length > 0) throw new Error("never read in " + code + ", so not valid: " + never.join(", "))
    return { code, lines: next.filter(([, entry]) => entry).map(([key, entry]) => "  " + JSON.stringify(key) + ": " + JSON.stringify(entry)) }
  })
  for (const { code, lines } of records) writeFileSync(new URL("reviews/" + code + ".json", folder), "{\n" + lines.join(",\n") + "\n}\n")
}

/** Prints what is left to read in each language. */
function printStatus() {
  for (const code of languages()) {
    const left = unread(code)
    console.log(code + ": " + (left.length === 0 ? "nothing to read" : left.length + " to read"))
    for (const { key, why } of left) console.log("  " + why.padEnd(10) + "  " + key)
  }
}

/**
 * The command line: a review command, or the files this script owns.
 *
 * @param {string[]} args What follows the script's name.
 * @returns {number} The exit status of a review command.
 */
function main([command, ...args]) {
  if (command === "status" && args.length === 0) { printStatus(); return 0 }
  const [codes, names] = command === "reread" ? [languages(), args] : [args.slice(0, 1), args.slice(1)]
  if ((command !== "reviewed" && command !== "valid" && command !== "reread") || names.length === 0) {
    console.error("usage: tools/i18n.mjs [--check | status | reviewed <code> <key>... | valid <code> <key>... | reread <key>...]")
    return 2
  }
  try { review(command, codes, names, localDay(Date.now(), 0)) } catch (e) { console.error(/** @type {Error} */ (e).message); return 1 }
  return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href && process.argv.length > 2 && process.argv[2] !== "--check")
  process.exit(main(process.argv.slice(2)))
writeOrCheck(import.meta.url, generated)
