// The calendar file as a meeting source, read only while OmaCal is not found: the user's export
// at a fixed path, the command that reads it within fixed bounds, and what each read gives.

import { isDateMs } from "../dates.mjs"
import { CALENDAR_TEXT_MAX, calendarKey, cleanText, utf8Over } from "../values.mjs"
import { AGENDA_TIMEOUT_SECONDS, boundedCommand } from "./omacal.mjs"
import { icsWindow, readIcs } from "./ics.mjs"
/** @import { AgendaError, AgendaEvent, RuleAnswer } from "../agenda.mjs" */
/** @import { IcsCalendar } from "./ics.mjs" */

/**
 * The calendar file as a meeting source, and its answer to each rule of ALERT_RULES:
 * "notImplemented" for a fact the file does not give (OmaCal's quiet events).
 *
 * @type {{name: "calendarFile", rules: Record<string, RuleAnswer>}}
 */
export var CALENDAR_FILE_SOURCE = {
  name: "calendarFile",
  rules: { cancelled: "applies", declined: "applies", quiet: "notImplemented", allDay: "applies", badStart: "applies",
           noLink: "applies", calendar: "applies" }
}

// Where the calendar file is, from the home folder. No setting and no command change it.
export var CALENDAR_FILE_PATH = ".config/omarchy/ominous.ics"
// The most of the file that is read. The command reads one byte more, so a longer file is
// always over the limit.
export var CALENDAR_FILE_MAX_BYTES = 8388608
// What the command runs, within the agenda read's bounds: fixed words, with the path as `$1` and
// the last read's stamp as `$2`. The stamp is the change time in nanoseconds, the size and the
// inode, so a new export is seen even in the same second or with an old change time. LC_ALL=C keeps
// the point in it: elsewhere `stat` can write a comma, which readCalendarFile refuses. Exit 3 is a
// missing file; the text follows the stamp line only when the stamp changed.
export var CALENDAR_FILE_SCRIPT = '[ -e "$1" ] || exit 3\n' +
  "s=$(LC_ALL=C stat -L -c '%.9Y %s %i' -- \"$1\")\n" +
  "printf '%s\\n' \"$s\"\n" +
  '[ "$s" = "$2" ] && exit 0\n' +
  "head -c " + (CALENDAR_FILE_MAX_BYTES + 1) + ' -- "$1"'

/**
 * @typedef {Object} CalendarFile  What the service keeps of the calendar file between reads.
 * @property {AgendaError | ""} error  The last read's error.
 * @property {boolean} present  Whether the file is there, read or not.
 * @property {string} stamp  The stamp of the text last read, so an unchanged file is not read
 *     again; "" after a failed run.
 * @property {number} changedMs  When the file last changed; 0 without one.
 * @property {?IcsCalendar} calendar  The last calendar read; kept while a newer file is refused.
 */

/** @type {CalendarFile} */
export var NO_CALENDAR_FILE = Object.freeze({ error: "", present: false, stamp: "", changedMs: 0, calendar: null })

/**
 * The argument list that reads the calendar file.
 *
 * @param {string} path The file's path.
 * @param {string} stamp The stamp of the last read, or "".
 * @returns {string[]}
 */
export function calendarFileCommand(path, stamp) {
  return boundedCommand(CALENDAR_FILE_SCRIPT, ["ominous-calendar-file", path, stamp], AGENDA_TIMEOUT_SECONDS)
}

/**
 * What one read of the calendar file gives, from the command's output and exit code. A refused
 * file keeps the calendar read before. Exit 124 is `timeout` stopping the read, 9 its kill.
 *
 * @param {CalendarFile} previous The file as it was.
 * @param {string} text What the command printed: the stamp line, then the file when it changed.
 * @param {number} exitCode Its exit code.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {CalendarFile} `previous` itself when the file did not change.
 */
export function readCalendarFile(previous, text, exitCode, nowMs) {
  if (exitCode === 3) return { error: "missing", present: false, stamp: "", changedMs: 0, calendar: null }
  text = String(text || "")
  var line = text.indexOf("\n")
  var stamp = /^(\d+\.\d+) \d+ \d+$/.exec(text.slice(0, line))
  if (exitCode !== 0 || !stamp)
    return { error: exitCode === 124 || exitCode === 9 ? "timedOut" : "unreadable", present: true, stamp: "",
             changedMs: previous.changedMs, calendar: previous.calendar }
  if (stamp[0] === previous.stamp) return previous
  var content = text.slice(line + 1)
  var read = utf8Over(content, CALENDAR_FILE_MAX_BYTES) ? { error: /** @type {const} */ ("tooLarge") } : readIcs(content, nowMs)
  // A time no Date holds would break `status`: it reads as none.
  var changed = Math.floor(Number(stamp[1]) * 1000)
  return { error: read.error, present: true, stamp: stamp[0], changedMs: isDateMs(changed) ? changed : 0,
           calendar: read.error === "" ? read.calendar : previous.calendar }
}

/**
 * The calendar file's meetings in a window of time, each saying it comes from the file.
 *
 * @param {CalendarFile} file The file as last read.
 * @param {number} fromMs The window's start.
 * @param {number} toMs The window's end.
 * @returns {{events: AgendaEvent[], unread: number, complete: boolean}} As icsWindow; none
 *     before a calendar was read.
 */
export function calendarFileWindow(file, fromMs, toMs) {
  if (!file.calendar) return { events: [], unread: 0, complete: true }
  var found = icsWindow(file.calendar, fromMs, toMs)
  return { events: found.events.map(function(e) { return Object.assign({ source: CALENDAR_FILE_SOURCE.name }, e) }),
           unread: found.unread, complete: found.complete }
}

/**
 * The calendar file's calendars, for the panel: its one calendar, when the file names it.
 *
 * @param {CalendarFile} file The file as last read.
 * @returns {{name: string, value: string}[]}
 */
export function calendarFileCalendars(file) {
  var name = cleanText(file.calendar ? file.calendar.name : "", CALENDAR_TEXT_MAX)
  return calendarKey(name) === "" ? [] : [{ name: name, value: calendarKey(name) }]
}
