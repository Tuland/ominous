// The form every language of i18n/ must have, released or not, for the tests: problems() reads one
// language of a folder and names what is wrong with it. A text missing, or read by nobody, is no
// fault of form: tools/i18n.mjs status says which. English is checked too, against its own rules.
import { statSync } from "node:fs"
import { AREAS, FOLDER, allAreas, english, goneIn, readJson } from "../tools/i18n.mjs"
import { L } from "../tools/logic.mjs"

/** The largest translation file, in bytes: the shell reads it whole, with no limit of its own. */
export const FILE_MAX = 64 * 1024
/** Characters on a line of the panel's small texts: its width beside the scroll bar, in the default font. */
export const PANEL_LINE = 55

/** A text's forms: itself, or one per plural category. */
const forms = (entry) => typeof entry === "string" ? [entry] : Object.values(entry)
/**
 * A text's length in characters, signs over and under a letter included. On the screen Arabic, Hindi and Urdu take less
 * room than this says; Tamil takes more, and a Chinese, Japanese or Korean character, 1 here, takes the 2 columns of
 * `i18n/reference.json`: a text in one of these that passes here may still be cut, so look at it.
 */
const width = (text) => [...text].length
const longest = (texts) => texts.reduce((a, b) => width(b) > width(a) ? b : a, "")
const marks = (text) => [...new Set(text.match(/%[1-9]/g))].sort().join(" ")

/** How many lines a text takes when it wraps between words. */
export const wrappedLines = (text, room = PANEL_LINE) => text.split(" ").reduce((all, word) => {
  const longer = all[all.length - 1] + " " + word
  return width(longer) <= room ? [...all.slice(0, -1), longer] : [...all, word]
}, [""]).filter((line) => line !== "").length

/**
 * Whether a text has a word or a phrase: whole words one after the other, in the lower case of the
 * language (Turkish "İptal" is "iptal"). The words are the language's own: `\b` takes an accented
 * letter for a space, and Japanese writes none.
 *
 * @param {string} text
 * @param {string} phrase
 * @param {string} code The language's code.
 * @returns {boolean}
 */
export function hasWords(text, phrase, code) {
  const segmenter = new Intl.Segmenter(code, { granularity: "word" })
  const [all, some] = [text, phrase].map((of) => [...segmenter.segment(of.normalize("NFC").toLocaleLowerCase(code))].filter((s) => s.isWordLike).map((s) => s.segment))
  return some.length > 0 && all.some((_, i) => some.every((word, j) => all[i + j] === word))
}

/** The texts a record names and the English no longer has, as [key, what is wrong]. */
const staleIn = (code, folder) => Object.entries(goneIn(code, folder)).flatMap(([name, keys]) => keys.map((key) => [key, "in the " + name + " record, not in the English"]))

const isMark = (mark) => typeof mark === "string" && /^[0-9a-f]{12}$/.test(mark)
/** A day that exists, as 2026-01-31. */
const isDay = (day) => typeof day === "string" && /^\d{4}-\d\d-\d\d$/.test(day) && !Number.isNaN(Date.parse(day)) && new Date(day).toISOString().startsWith(day)
/** An entry of each record, by its fields, as tools/i18n.mjs writes it: nothing missing and nothing more. */
const ENTRIES = {
  read: [{ en: isMark, text: isMark, read: isDay }, { fallback: isDay }],
  check: [{ en: isMark, text: isMark, contested: (it) => typeof it === "boolean" }]
}
const isEntry = (name, entry) => ENTRIES[name].some((fields) =>
  Object.keys(entry ?? {}).sort().join() === Object.keys(fields).sort().join() && Object.entries(fields).every(([field, is]) => is(entry[field])))

/** What is not as tools/i18n.mjs writes it in the two records, as [key, what is wrong]. */
function miswrittenIn(code, folder) {
  const { first, labels } = readJson("checks/" + code + ".json", folder)
  const counted = (first === undefined && labels === undefined)
    || ([first?.labels, first?.contested].every(Number.isInteger) && first.labels > 0 && first.contested >= 0 && first.contested <= first.labels)
  return [...counted ? [] : [["checks/" + code + ".json", "no valid count of the first check"]],
    ...Object.entries({ read: readJson("read/" + code + ".json", folder), check: labels ?? {} }).flatMap(([name, entries]) =>
      Object.keys(entries).filter((key) => !isEntry(name, entries[key])).map((key) => [key, "not a valid entry of the " + name + " record"]))]
}

/** The texts that have a word or a phrase turned down for them, as [key, what is wrong]. */
const rejectedIn = (code, folder, texts) => Object.entries(readJson("rejected/" + code + ".json", folder)).flatMap(([start, words]) =>
  Object.keys(texts).filter((key) => key === start || key.startsWith(start + ".")).flatMap((key) =>
    Object.entries(words).filter(([word]) => forms(texts[key]).some((text) => hasWords(text, word, code))).map(([word, { why }]) => [key, L.cleanText("has the rejected '" + word + "': " + why, 300)])))

/** The marks that stand for other texts of the same language: the longest they can become there. */
const OWN_TEXTS = {
  "ui.card.notice.changed": { "%1": (starting) => starting("ui.card.field.").join(", ") },
  "ui.card.notice.closing": { "%1": (starting) => longest(starting("ui.card.notice.", ["ui.card.notice.changed", "ui.card.notice.closing"])) },
  "ui.panel.note.resetGives": { "%1": (starting) => longest(starting("ui.panel.value.")) }
}

/**
 * What is wrong with a language.
 *
 * @param {string} code The language's code, "en" included.
 * @param {URL} [folder] i18n/, or a test's copy of it.
 * @returns {string[]} One line per problem, naming the text; empty when the language is right.
 */
export function problems(code, folder = FOLDER) {
  const found = []
  const say = (key, what) => { found.push(code + " " + key + ": " + what) }
  const en = allAreas((area) => english(area, folder))
  const rules = allAreas((area) => readJson(area + "/reference.json", folder))
  const { names } = readJson("reference.json", folder)
  const texts = allAreas((area) => readJson(area + "/" + code + ".json", folder))
  const known = Object.keys(texts).filter((key) => Object.hasOwn(en, key))
  // What shows: the English of a text the language lacks.
  const onScreen = { ...en, ...texts }

  for (const area of Object.keys(AREAS)) {
    const path = area + "/" + code + ".json"
    if (statSync(new URL(path, folder), { throwIfNoEntry: false })?.size > FILE_MAX) say(path, "over " + FILE_MAX + " bytes")
    for (const key of Object.keys(readJson(path, folder))) if (!Object.hasOwn(english(area, folder), key)) say(key, "not in the English of " + area)
  }

  for (const [key, what] of [...staleIn(code, folder), ...miswrittenIn(code, folder), ...rejectedIn(code, folder, texts)]) say(key, what)

  // With each mark at its longest: a text on the same screen, or the reference's example.
  const starting = (start, but = []) => Object.keys(en).filter((key) => key.startsWith(start) && !but.includes(key)).map((key) => longest(filled(key)))
  const filled = (key) => forms(onScreen[key]).map((text) => Object.entries(rules[key].args || {}).reduce((out, [mark, arg]) =>
    out.replaceAll(mark, () => OWN_TEXTS[key]?.[mark]?.(starting) ?? (arg.control && onScreen[arg.control]) ?? arg.example), text))

  for (const key of known) {
    const plural = typeof en[key] !== "string"
    if (plural !== (typeof texts[key] !== "string")) { say(key, plural ? "no plural forms" : "plural forms the English does not have"); continue }
    const asked = plural ? new Set(Array.from({ length: 1001 }, (_, n) => new Intl.PluralRules(code).select(n))) : []
    for (const form of asked) if (!texts[key][form]) say(key, "no plural form '" + form + "'")
    const model = forms(en[key]).at(-1)
    for (const text of forms(texts[key])) {
      if (text === "") say(key, "empty")
      if (marks(text) !== marks(model)) say(key, "has the marks '" + marks(text) + "', the English '" + marks(model) + "'")
      for (const name of names) if (model.includes(name) && !text.includes(name)) say(key, "lost the name " + name)
      if (text.replaceAll("\n", "").search(L.HIDDEN_CHARACTERS) >= 0) say(key, "a control or direction character")
      if (text.split("\n").length !== model.split("\n").length) say(key, "not the line breaks of the English")
    }
    const { max } = rules[key]
    for (const text of max ? filled(key) : []) {
      if (width(text) > max) say(key, width(text) + " characters, at most " + max + ": " + text)
      if (key.startsWith("ui.panel.") && max > PANEL_LINE && wrappedLines(text) > Math.ceil(max / PANEL_LINE)) say(key, "too many lines: " + text)
    }
  }
  for (const [start, { group }] of Object.entries(rules)) {
    for (const line of group ? group.lines : []) {
      const shown = line.replace(/\{([^}]+)\}/g, (_, key) => Object.hasOwn(en, key) ? longest(filled(key)) : "")
      if (width(shown) > group.max) say(start, "a line of " + width(shown) + " characters, at most " + group.max + ": " + shown)
    }
  }
  return found
}
