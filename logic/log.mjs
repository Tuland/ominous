// The lines the service and the card write to the shell's log, and their level. Each builder
// takes key names, event ids, the paths of the service's own folders, numbers and fixed words,
// and never a title, place, link, calendar name or a value read from a file.

/** @import { AgendaSourceName, ReadName, ReadResult } from "./agenda.mjs" */
/** @import { FollowAction } from "./card.mjs" */
import { agendaErrorText } from "./agenda.mjs"
import { CLOSING_KINDS, closingUntil, validEventId } from "./card.mjs"
import { isOwnEcho } from "./config.mjs"
import { quoted } from "./values.mjs"

/**
 * One log line and its level: a warning for something that failed or was refused. An empty
 * line writes nothing.
 *
 * @typedef {{line: string, warn: boolean}} LogEvent
 */

/**
 * A line at the plain level.
 *
 * @param {string} line The line.
 * @returns {LogEvent}
 */
export function plain(line) { return { line: line, warn: false } }

/**
 * A line at the warning level.
 *
 * @param {string} line The line.
 * @returns {LogEvent}
 */
export function warning(line) { return { line: line, warn: true } }

/** No line: the service writes nothing. */
export var NO_LOG_LINE = plain("")

/**
 * An alert for an event: the card opened, or the shell refused it.
 *
 * @param {*} eventId The event's id, from the agenda; quoted.
 * @param {boolean} ok Whether the shell accepted the card.
 * @returns {LogEvent}
 */
export function alertLine(eventId, ok) {
  var line = "alert for event " + quoted(eventId)
  return ok ? plain(line) : warning(line + " (summon failed)")
}

/**
 * Why a meeting in its alert window gets no card (Logic.newRefusals).
 *
 * @param {*} eventId The event's id, from the agenda; quoted.
 * @param {string} reason The rule's fixed name.
 * @returns {LogEvent}
 */
export function refusalLine(eventId, reason) {
  return plain("no alert for event " + quoted(eventId) + ": " + reason)
}

/**
 * The shell offers no summon function: no card can open.
 *
 * @returns {LogEvent}
 */
export function summonUnavailableLine() { return warning("shell cannot summon overlays") }

/**
 * The unknown keys of ominous.json, each quoted; no line without any.
 *
 * @param {string[]} keys From parseConfig's unknownKeys.
 * @returns {LogEvent}
 */
export function unknownKeysLine(keys) {
  if (keys.length === 0) return NO_LOG_LINE
  return warning("unknown key" + (keys.length > 1 ? "s" : "") + " in ominous.json (ignored): "
                 + keys.map(function(k) { return quoted(k) }).join(", "))
}

/**
 * The keys whose values a settings file gave and Ominous ignored: keys only, never a value (a
 * value is file contents, a calendar name among them); no line without any.
 *
 * @param {"ominous.json" | "overrides.json"} file The file read.
 * @param {string[]} keys Its ignoredKeys, already escaped (parseConfig, parseOverrides).
 * @returns {LogEvent}
 */
export function ignoredValuesLine(file, keys) {
  if (keys.length === 0) return NO_LOG_LINE
  var what = file === "ominous.json" ? "ominous.json values ignored, the default is used: " : "overrides.json values ignored: "
  return warning(what + keys.join(", "))
}

/**
 * ominous.json could not be read or parsed; the defaults are used.
 *
 * @param {string} error A fixed reason (parseConfig, CONFIG_UNREADABLE); none, no line.
 * @returns {LogEvent}
 */
export function configErrorLine(error) { return error === "" ? NO_LOG_LINE : warning(error) }

/** The reason ominous.json cannot be read, for `status` and the log. */
export var CONFIG_UNREADABLE = "config cannot be read, using defaults"

/**
 * A theme file or the rotation has an error; a slug theme name at most.
 *
 * @param {string} error The theme error `status` shows; none, no line.
 * @returns {LogEvent}
 */
export function themeErrorLine(error) { return error === "" ? NO_LOG_LINE : warning(error) }

/**
 * The start-up step that checks whether the state folder existed could not start.
 *
 * @param {string} stateDir The service's state folder.
 * @returns {LogEvent}
 */
export function dirCheckFailedLine(stateDir) {
  return warning("could not check whether " + stateDir + " existed: the old defaults (epoch 1)")
}

/**
 * The start-up `mkdir` could not start.
 *
 * @param {string} stateDir The service's state folder.
 * @returns {LogEvent}
 */
export function mkdirNotStartedLine(stateDir) { return warning("could not start mkdir for " + stateDir) }

/**
 * The start-up `mkdir` failed.
 *
 * @param {string} stateDir The service's state folder.
 * @param {string} themesDir The user themes folder.
 * @returns {LogEvent}
 */
export function mkdirFailedLine(stateDir, themesDir) {
  return warning("could not create " + stateDir + " or " + themesDir)
}

/**
 * A state file the service or the card could not write.
 *
 * @param {"state.json" | "themes.json" | "overrides.json" | "service.json"} file The file.
 * @param {string} stateDir The service's state folder.
 * @returns {LogEvent}
 */
export function saveFailedLine(file, stateDir) {
  if (file === "state.json") return warning("could not save the mode")
  if (file === "themes.json") return warning("could not save the theme choice")
  return warning("could not save " + stateDir + "/" + file)
}

/** The line when a read works again, by what was read. */
export var READ_AGAIN_TEXTS = { omacal: "agenda read again", calendarFile: "calendar file read again",
                                calendars: "calendar list read again" }

/**
 * A read whose error repeats is logged when it changes: the error when its kind (and exit code)
 * differs from the last read's, a plain line when reads work again, and nothing otherwise.
 *
 * @param {ReadName} read What was read.
 * @param {ReadResult} previous The last read.
 * @param {ReadResult} current This read.
 * @returns {LogEvent}
 */
export function errorChangeLine(read, previous, current) {
  if (current.error === previous.error && current.exitCode === previous.exitCode) return NO_LOG_LINE
  if (current.error !== "") return warning(agendaErrorText(read, current))
  return plain(READ_AGAIN_TEXTS[read])
}

/** What the log says when the source of the meetings changes, by the new one. */
export var SOURCE_CHANGE_TEXTS = { omacal: "meetings from OmaCal", calendarFile: "meetings from the calendar file",
                                   "": "no meeting source" }

/**
 * The line for a change of the meetings' source (chooseSource). OmaCal's first read is the usual
 * start, not a change.
 *
 * @param {AgendaSourceName | ""} previous The source before, "" for none yet.
 * @param {AgendaSourceName | ""} current The source now.
 * @returns {LogEvent} Empty without a change.
 */
export function sourceChangeLine(previous, current) {
  if (previous === current || (previous === "" && current === "omacal")) return NO_LOG_LINE
  return plain(SOURCE_CHANGE_TEXTS[current])
}

/**
 * The journal line for a card that starts counting down to close: the quoted event id (`none`
 * without one) and the note's fixed kind (removed, cancelled, declined, quiet or moved), never the title or
 * other calendar text. Empty when the payload has no countdown, as for "changed", or when its
 * kind is not one of those five.
 *
 * @param {*} eventId The event id of the card being replaced; anything validEventId rejects reads as none.
 * @param {Object<string, *>} payload The payload the shell accepted.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {string} The line, or "".
 */
export function closingLogLine(eventId, payload, nowMs) {
  if (!(closingUntil(payload, nowMs) > 0)) return ""
  var kind = payload.notice.kind
  if (CLOSING_KINDS.indexOf(kind) < 0) return ""
  var id = validEventId(eventId)
  return "card for event " + (id !== null ? quoted(id) : "none") + " closing: " + kind
}

/**
 * What `follow` did with the agenda card on screen after a refresh, by the card's quoted event id
 * (`none` without one): forget, close, update, or an update the shell refused (a warning; the
 * card is then hidden). An update that starts a closing countdown gives the closing line. No line
 * for keep.
 *
 * @param {*} eventId The event id of the card on screen.
 * @param {FollowAction} action Logic.followShown's action.
 * @param {boolean} summoned For update: whether the shell accepted the new card.
 * @param {?Object<string, *>} payload For update: the payload sent.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {LogEvent}
 */
export function followLogLine(eventId, action, summoned, payload, nowMs) {
  if (action === "keep") return NO_LOG_LINE
  var id = validEventId(eventId)
  var card = "card for event " + (id !== null ? quoted(id) : "none")
  if (action !== "update") return plain(card + ": " + action)
  if (!summoned) return warning(card + ": update refused by the shell, card hidden")
  var closing = closingLogLine(eventId, payload || {}, nowMs)
  return plain(closing !== "" ? closing : card + ": update")
}

/**
 * A read of a watched state file: applied when its text changed, skipped when it is the late
 * echo of the service's own save (Logic.isOwnEcho), and no line when nothing changed.
 *
 * @param {"state.json" | "themes.json" | "overrides.json" | "service.json"} file The file.
 * @param {string} text The text read.
 * @param {string} current The text in memory.
 * @param {string[]} pending The texts of the saves on their way.
 * @returns {LogEvent}
 */
export function stateFileLine(file, text, current, pending) {
  if (isOwnEcho(text, current, pending)) return plain(file + ": own write skipped")
  return text === current ? NO_LOG_LINE : plain(file + " applied")
}

/**
 * A hold of real alerts that starts or ends (the `hold` command, or its time running out); no
 * line when there was no hold and none starts.
 *
 * @param {number} previousUntilMs When the hold in force ends, 0 for none.
 * @param {number} untilMs When the new hold ends, 0 for none.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {LogEvent}
 */
export function holdLine(previousUntilMs, untilMs, nowMs) {
  if (untilMs > 0) return plain("alerts held for " + Math.round((untilMs - nowMs) / 1000) + " s")
  return previousUntilMs !== 0 ? plain("hold ended") : NO_LOG_LINE
}

/**
 * A panel demo that starts or ends; no line when none ran and none starts.
 *
 * @param {string} previousScene The scene running, "" for none.
 * @param {string} scene The new scene, a name of DEMO_SCENES; "" when the demo ends.
 * @returns {LogEvent}
 */
export function demoLine(previousScene, scene) {
  if (scene !== "") return plain("demo " + quoted(scene) + " started")
  return previousScene !== "" ? plain("demo ended") : NO_LOG_LINE
}

/**
 * The card ignored input while its guard ran (Logic.isGuarded): one line each time the guard
 * starts, written by the card.
 *
 * @returns {LogEvent}
 */
export function guardLine() { return plain("card ignored input while it guarded against typing") }
