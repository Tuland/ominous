// text(), which gives a text of the card or of the bar panel in the language in use, with its values
// in place. The texts are in i18n/: English and the rules of each one in i18n/<area>/reference.json.
// The replies of the terminal commands are English in every language: they are in terminal.mjs.

/**
 * @typedef {Object} Texts  The texts in the language in use: components/Texts.qml in the shell,
 *     tools/i18n.mjs under node. Always a parameter: a QML binding follows a change of language only
 *     through what it is given.
 * @property {(key: string, count?: *) => string} find  The text for a key (`ui.card.*`, `ui.panel.*`),
 *     in the plural form for a count; "" for a key no language has.
 * @property {(day: number) => string} weekday  The short name of a day, 0 for Sunday, as Date.getDay().
 */

/**
 * A text with its values in place. A text is a whole sentence or label, with `%1`, `%2` where its
 * values go, never a piece to join to another. Looked up when it is called, never kept by a table: a
 * table holds the key.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {string} key A key of i18n/; any other gives the key itself, so a mistake shows.
 * @param {*[]=} values What `%1`, `%2` stand for, in order; the first is also the count of a text
 *     with plural forms.
 * @returns {string} Plain text. A value is put in as it is: a `%1` inside it stays.
 */
export function text(texts, key, values) {
  var given = values || []
  return (texts.find(key, given[0]) || key).replace(/%([1-9])/g, function(mark, n) { return Number(n) <= given.length ? String(given[Number(n) - 1]) : mark })
}
