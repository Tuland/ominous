// The languages that show by themselves, a language asked for by a command, the choice of an English
// text for a count, and how a language writes digits and lists. Which texts exist, and who vouches for them, is not known here: i18n/ and
// tools/i18n.mjs.

import { hasOwn, unique } from "./values.mjs"

/**
 * The languages shown to everybody, beside English. How one gets in:
 * docs/contributing/translations.md. None goes out because a text of it changed.
 */
export var RELEASED_LANGUAGES = ["it", "pt-BR"]

/**
 * Whether the texts of a language may show.
 *
 * @param {string} code The language's code, such as "it" or "pt-BR".
 * @param {boolean} allowAi The user's `allowAiTranslations`.
 * @returns {boolean}
 */
export function showsLanguage(code, allowAi) {
  return code === "en" || allowAi === true || RELEASED_LANGUAGES.indexOf(code) >= 0
}

/** The form of a language's code, as Omarchy checks it (`omarchy language`): "it", "fil", "pt-BR". */
export var LANGUAGE_CODE_RE = /^[a-z]{2,3}(-[A-Za-z]{2})?$/

/**
 * Whether a value has the form of a language's code. The code ends up in the path of a file of
 * i18n/, so nothing else is accepted.
 *
 * @param {*} code The candidate.
 * @returns {boolean}
 */
export function isLanguageCode(code) { return typeof code === "string" && LANGUAGE_CODE_RE.test(code) }

/**
 * The languages there are texts for, English included, sorted.
 *
 * @param {string[]} files The file names of a folder of i18n/; `reference.json` is no language.
 * @returns {string[]}
 */
export function languageCodes(files) {
  return unique(["en"].concat(files.map(function(f) { return f.replace(/\.json$/, "") }).filter(isLanguageCode))).sort()
}

/**
 * The language a word of a command asks for (`lang=<code>`).
 *
 * @param {string|undefined} word A word of the argument.
 * @param {string[]} languages The languages there are (languageCodes).
 * @returns {?{code: string, known: boolean}} The code as typed and whether it is one of them; null
 *     for any other word.
 */
export function askedLanguage(word, languages) {
  if (!word || word.indexOf("lang=") !== 0) return null
  var code = word.slice("lang=".length)
  return { code: code, known: languages.indexOf(code) >= 0 }
}

/**
 * The code under which Omarchy lists a language: its own, else the first one of a country (es-MX for es).
 *
 * @param {string} code The language's code.
 * @param {string[]} listed The codes of Omarchy's list.
 * @returns {string} "" when Omarchy does not have the language.
 */
export function listedLanguage(code, listed) {
  var codes = listed.filter(isLanguageCode)
  return codes.indexOf(code) >= 0 ? code : codes.filter(function(c) { return c.indexOf(code + "-") === 0 })[0] || ""
}

/**
 * The text of an English entry for a count: "one" for 1, else "other", the two forms English has.
 *
 * @param {string | {one?: string, other?: string} | undefined} entry A text, or its plural forms.
 * @param {*=} count The count, for an entry with plural forms; a fraction and the sign do not count.
 * @returns {string} "" for no entry.
 */
export function englishForm(entry, count) {
  if (!entry) return ""
  if (typeof entry === "string") return entry
  return (Math.abs(Math.trunc(Number(count) || 0)) === 1 ? entry.one : "") || entry.other || ""
}

/**
 * A text with the digits of a language in place of 0 to 9.
 *
 * @param {string} text The text.
 * @param {string} zero The language's zero, as Omarchy's list of languages gives it; "" for "0".
 * @returns {string}
 */
export function withDigits(text, zero) {
  if (!zero || zero === "0") return text
  return text.replace(/[0-9]/g, function(d) { return String.fromCharCode(zero.charCodeAt(0) + Number(d)) })
}

/** What goes between the items of a list, for the languages that do not use a comma and a space. */
export var LIST_SEPARATORS = { ar: "\u060c ", fa: "\u060c ", ur: "\u060c ", ja: "\u3001", "zh-CN": "\u3001", "zh-TW": "\u3001", th: " " }

/**
 * What goes between the items of a list in a language.
 *
 * @param {string} code The language's code.
 * @returns {string}
 */
export function listSeparator(code) {
  return hasOwn(LIST_SEPARATORS, code) ? LIST_SEPARATORS[/** @type {keyof typeof LIST_SEPARATORS} */ (code)] : ", "
}
