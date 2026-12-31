// The languages that show by themselves, and the choice of an English text for a count. Which texts
// exist, and who vouches for them, is not known here: i18n/ and tools/i18n.mjs.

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
