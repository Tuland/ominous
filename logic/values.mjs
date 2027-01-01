// Values: the checks that every other module runs on untrusted values (plain objects, numbers,
// cleaned text, theme names, capped JSON), the forms of a value as text, the calendar key, and a
// text's size in bytes.

/**
 * Whether a value is a plain object: an object that is neither null nor an array.
 *
 * @param {*} v Any value.
 * @returns {boolean}
 */
export function isPlainObject(v) {
  return !!v && typeof v === "object" && !Array.isArray(v)
}

/**
 * A number from a config or payload value. null, "" and booleans must not read as 0: a 0
 * tenseSeconds would silently drop the tense phase.
 *
 * @param {*} v Any value.
 * @returns {number} The number, or NaN for anything that is not a number or a numeric string.
 */
export function numberOrNaN(v) {
  return typeof v === "number" || (typeof v === "string" && v.trim() !== "") ? Number(v) : NaN
}

/**
 * One UTF-16 unit as a `\uXXXX` escape, lowercase hex (quoted, displayHost).
 *
 * @param {string} c One character.
 * @returns {string}
 */
export function unicodeEscape(c) { return "\\u" + ("0000" + c.charCodeAt(0).toString(16)).slice(-4) }

/**
 * A value as one short line of text for a log line or a comment: JSON text with every character
 * outside printable ASCII escaped (JSON.stringify leaves line separators and bidi controls
 * raw), cut at 40 characters with "…". It cannot end a `//` comment or forge a log line.
 *
 * @param {*} value A key name or any parsed JSON value.
 * @returns {string}
 */
export function quoted(value) {
  var text = JSON.stringify(value)
  if (text === undefined) text = String(value)
  text = text.replace(/[^\x20-\x7e]/g, unicodeEscape)
  // Cut at 39 characters, but not in the middle of a \uXXXX escape.
  if (text.length <= 40) return text
  var cut = text.slice(0, 39).replace(/\\u[0-9a-f]{0,3}$/, "")
  // An odd run of backslashes at the end is half of a "\\" escape.
  var slashes = (/\\*$/.exec(cut) || [""])[0].length
  return (slashes % 2 ? cut.slice(0, -1) : cut) + "\u2026"
}

/**
 * A closed set's values by name, for QML, which reads no type: `Logic.MODE.playful` is
 * "playful". QML compares with these, never with a string written by hand; a style test checks
 * every name QML reads is in the list.
 *
 * @template {string} T
 * @param {readonly T[]} list A closed set.
 * @returns {Readonly<Record<T, T>>}
 */
export function valuesByName(list) {
  return Object.freeze(list.reduce(function(o, v) { o[v] = v; return o }, /** @type {Record<T, T>} */ ({})))
}

/**
 * Whether an object has a key of its own (not one of its prototype's, such as `constructor`).
 *
 * @param {*} obj The object.
 * @param {string} key The key.
 * @returns {boolean}
 */
export function hasOwn(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key) }

/**
 * Whether two values write the same JSON: lists and objects compared by content, key order
 * included.
 *
 * @param {*} a A value.
 * @param {*} b A value.
 * @returns {boolean}
 */
export function sameJson(a, b) { return JSON.stringify(a) === JSON.stringify(b) }

/**
 * A deep copy of a JSON value: lists and objects copied, so the copy can change alone.
 *
 * @param {*} value A JSON value.
 * @returns {*}
 */
export function clone(value) { return JSON.parse(JSON.stringify(value)) }

/**
 * A value as JSON on one line, with a space after each comma and colon.
 *
 * @param {*} v A string, number, boolean, null, list or plain object.
 * @returns {string}
 */
export function inlineJson(v) {
  if (Array.isArray(v)) return "[" + v.map(inlineJson).join(", ") + "]"
  if (v && typeof v === "object")
    return "{" + Object.keys(v).map(function(/** @type {string} */ k) { return " " + JSON.stringify(k) + ": " + inlineJson(v[k]) }).join(",") + (Object.keys(v).length ? " " : "") + "}"
  return JSON.stringify(v)
}

/**
 * A list without its repeats: each value once, in the order it first appears.
 *
 * @template T
 * @param {T[]} list The list.
 * @returns {T[]} A new list.
 */
export function unique(list) {
  return list.filter(function(v, i) { return list.indexOf(v) === i })
}

/**
 * A command's argument as text, trimmed; "" when there is none.
 *
 * @param {*} spec The argument, as typed.
 * @returns {string}
 */
export function commandText(spec) { return String(spec === undefined || spec === null ? "" : spec).trim() }

/** A theme name: a plain slug, as the schema of ominous.json writes it (isThemeName). */
export var THEME_NAME_PATTERN = "^[a-z0-9_-]{1,40}$"
export var THEME_NAME_RE = new RegExp(THEME_NAME_PATTERN)

/**
 * Whether a string is a valid theme name. Theme names end up in a file path, so only a plain
 * slug is accepted.
 *
 * @param {*} name The candidate name.
 * @returns {boolean}
 */
export function isThemeName(name) {
  return typeof name === "string" && THEME_NAME_RE.test(name)
}

/**
 * A state file's text parsed, or the value itself when it is already parsed: a text over `max`
 * characters is not parsed (a huge file never blocks the shell's thread), and a text that is
 * not JSON gives null.
 *
 * @param {*} raw The file's text, or an already parsed value; untrusted.
 * @param {number} max The longest text parsed.
 * @returns {*}
 */
export function parseCappedJson(raw, max) {
  if (typeof raw !== "string") return raw
  try { return raw.length <= max ? JSON.parse(raw) : null } catch (e) { return null }
}

/** The longest calendar name or id kept (cleanText): the card, the menu and the `calendars` key. */
export var CALENDAR_TEXT_MAX = 80

/** The longest meeting title or place kept (cleanText). */
export var MEETING_TEXT_MAX = 200

/**
 * What a text never shows as it is: control characters and line breaks, line and paragraph
 * separators, text-direction marks and overrides, zero-width spaces. The zero-width joiners are
 * not here: emoji sequences need them.
 */
export var HIDDEN_CHARACTERS = /[\u0000-\u001f\u007f-\u009f\u061c\u200b\u200e\u200f\u2028-\u202e\u2060\u2066-\u2069\ufeff]/g

/**
 * The letters of the scripts written from right to left: Hebrew, Arabic and their neighbours, without
 * their digits, which have no direction of their own; then those of the higher planes, by the first
 * half of their pair.
 */
export var RIGHT_TO_LEFT_RE = /[\u0590-\u065f\u066a-\u06ef\u06fa-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]|[\ud802\ud803\ud83a\ud83b][\udc00-\udfff]/

/**
 * Whether a text holds a letter of a script written from right to left.
 *
 * @param {string} text The text.
 * @returns {boolean}
 */
export function hasRightToLeft(text) { return RIGHT_TO_LEFT_RE.test(text) }

/**
 * The letters and signs of the scripts that hang them from one line: Devanagari (Hindi), Bengali and
 * Gurmukhi (Punjabi), without their digits, which hang from nothing.
 */
export var HUNG_LETTERS_RE = /[\u0900-\u0965\u0970-\u09e5\u09f0-\u0a65\u0a70-\u0a7f\ua8e0-\ua8ff]/

/**
 * Whether space between the letters of a text would break a word: its script joins them, or hangs
 * them from one line. Every script written from right to left counts, Hebrew too, which does not join.
 *
 * @param {string} text The text.
 * @returns {boolean}
 */
export function hasJoinedLetters(text) { return hasRightToLeft(text) || HUNG_LETTERS_RE.test(text) }

/**
 * Calendar text for the card: HIDDEN_CHARACTERS become a space, runs of white space collapse, and
 * the result is cut at `max` characters. A calendar's owner cannot stretch the card with line
 * breaks or reorder what is shown.
 *
 * @param {*} value The title, place or calendar name, or a theme caption.
 * @param {number} max The most characters to keep.
 * @returns {string} One line, possibly empty.
 */
export function cleanText(value, max) {
  var text = String(value || "").replace(HIDDEN_CHARACTERS, " ").replace(/\s+/g, " ").trim().slice(0, max)
  // Do not leave half of a surrogate pair at the cut.
  return /[\ud800-\udbff]$/.test(text) ? text.slice(0, -1) : text
}

/**
 * A character's line as one cleaned line of at most 80 characters: a theme's `caption` and the
 * lines of `captions` alike.
 *
 * @param {string} text The line; untrusted.
 * @returns {string}
 */
export function cleanCaption(text) { return cleanText(text, 80) }

/**
 * How `calendars` holds a calendar name or id, and how a meeting's is compared with it: one
 * cleaned line (cleanText), trimmed, lowercase, with one "i" for the four Turkish ones. The menu, the
 * file and the agenda agree on it. Turkish has an i with a dot and one without, each with its capital
 * (İ i, I ı), and lower case takes them for other languages' letters; a name does not say its language.
 *
 * @param {string} name A name or id; untrusted.
 * @returns {string}
 */
export function calendarKey(name) {
  return cleanText(name, CALENDAR_TEXT_MAX).trim().toLowerCase().replace(/i\u0307|\u0131/g, "i")
}

/** The most calendars the panel offers. */
export var MAX_CALENDARS = 64

/**
 * Whether a text takes more than `max` bytes in UTF-8. A lone surrogate counts as the three
 * bytes of the U+FFFD it is written as.
 *
 * @param {string} text The text.
 * @param {number} max The limit, in bytes.
 * @returns {boolean}
 */
export function utf8Over(text, max) {
  var bytes = 0
  for (var i = 0; i < text.length && bytes <= max; i++) {
    var c = text.charCodeAt(i)
    if (c < 0x80) bytes += 1
    else if (c < 0x800) bytes += 2
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length && text.charCodeAt(i + 1) >= 0xdc00 && text.charCodeAt(i + 1) <= 0xdfff) { bytes += 4; i++ }
    else bytes += 3
  }
  return bytes > max
}

