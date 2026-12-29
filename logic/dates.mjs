// Dates: the bound of a time, two digits, and the local calendar day.

/**
 * Whether a time is one a Date can hold, after the epoch: a number in (0, 8.64e15]. Only the
 * bound: each caller reads its value its own way first.
 *
 * @param {number} ms A time, epoch milliseconds.
 * @returns {boolean}
 */
export function isDateMs(ms) {
  return ms > 0 && ms <= 8.64e15
}

/**
 * A number below 100 as two digits: 7 is "07".
 *
 * @param {number} n A whole number from 0 to 99.
 * @returns {string}
 */
export function pad2(n) { return (n < 10 ? "0" : "") + n }

/**
 * A local calendar day as YYYY-MM-DD, `offset` days from the day of `ms`; built from the
 * calendar, never by adding 24 hours, which skips or repeats a day around a DST change.
 *
 * @param {number} ms Epoch milliseconds.
 * @param {number} offset Days to add (negative for earlier).
 * @returns {string}
 */
export function localDay(ms, offset) {
  var d = new Date(ms)
  var day = new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, 12)
  return day.getFullYear() + "-" + pad2(day.getMonth() + 1) + "-" + pad2(day.getDate())
}
