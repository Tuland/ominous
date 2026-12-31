// text(), which gives a text of the card or of the bar panel in the language in use, with its values
// in place, and the two functions that keep a line in order when it mixes scripts: isolate() and
// line(). Only they write a direction character. The texts are in i18n/: English and the rules of each one in i18n/<area>/reference.json.
// The replies of the terminal commands are English in every language: they are in terminal.mjs.

/**
 * @typedef {Object} Texts  The texts in the language in use: components/Texts.qml in the shell,
 *     tools/i18n.mjs under node. Always a parameter: a QML binding follows a change of language only
 *     through what it is given.
 * @property {(key: string, count?: *) => string} find  The text for a key (`ui.card.*`, `ui.panel.*`),
 *     in the plural form for a count; "" for a key no language has.
 * @property {(day: number) => string} weekday  The short name of a day, 0 for Sunday, as Date.getDay().
 * @property {boolean} rightToLeft  Whether the language is written from right to left.
 * @property {(text: string) => string} digits  A text with the language's digits in place of 0 to 9.
 * @property {string} separator  What goes between the items of a list.
 */

import { hasRightToLeft } from "../logic/values.mjs"

/**
 * A value kept to its place in a line: its letters do not change the order of what is around it.
 * Only where it matters, as the characters it adds make a line a little taller.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {string} value A name, a time, a key: anything that is not the line's own words.
 * @returns {string}
 */
export function isolate(texts, value) {
  return value !== "" && (texts.rightToLeft || hasRightToLeft(value)) ? "\u2068" + value + "\u2069" : value
}

/**
 * A line that reads in the direction of its language, whatever it opens with: Qt orders a line by its
 * first letter that has a direction. A text of more lines gets it for each.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {string} written The line, its values isolated.
 * @returns {string}
 */
export function line(texts, written) {
  if (!texts.rightToLeft) return written
  return written.split("\n").map(function(l) {
    // The first letter is two units of the string when it is of a higher plane.
    var opens = l === "" || l[0] === "\u200f" || hasRightToLeft(String.fromCodePoint(/** @type {number} */ (l.codePointAt(0))))
    return opens ? l : "\u200f" + l
  }).join("\n")
}

/**
 * The items of a list as one text, in order and with the language's separator.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {string[]} items The items.
 * @returns {string}
 */
export function list(texts, items) {
  // Its own direction said here: isolated items leave none for a line that takes the list as a value.
  return line(texts, items.map(function(i) { return isolate(texts, i) }).join(texts.separator))
}

/**
 * What a closed menu of ticks says, as Omarchy's own does: up to three ticks by name, more by their count.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {string[]} names The names of the ticks.
 * @param {string} counted Omarchy's text for that count, with `%1` where the number goes; for "", the number alone.
 * @returns {string}
 */
export function ticksLabel(texts, names, counted) {
  return names.length > 3 ? line(texts, (counted || "%1").replace("%1", texts.digits(String(names.length)))) : list(texts, names)
}

/**
 * A text with its values in place. A text is a whole sentence or label, with `%1`, `%2` where its
 * values go, never a piece to join to another. Looked up when it is called, never kept by a table: a
 * table holds the key.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {string} key A key of i18n/; any other gives the key itself, so a mistake shows.
 * @param {*[]=} values What `%1`, `%2` stand for, in order; the first is also the count of a text
 *     with plural forms.
 * @returns {string} Plain text. A value is put in as it is, isolated where it needs it: a `%1`
 *     inside it stays. A number gets the language's digits.
 */
export function text(texts, key, values) {
  var given = values || []
  return line(texts, (texts.find(key, given[0]) || key).replace(/%([1-9])/g, function(mark, n) {
    if (Number(n) > given.length) return mark
    var value = given[Number(n) - 1]
    return isolate(texts, typeof value === "number" ? texts.digits(String(value)) : String(value))
  }))
}
