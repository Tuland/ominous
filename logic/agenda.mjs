// The agenda and the calendar list: which events alert and when, OmaCal's calendar list, and
// the status snapshot. Each meeting source reads its own data: logic/sources/.

import { isDateMs } from "./dates.mjs"
import { safeUrl } from "./links.mjs"
import { CALENDAR_TEXT_MAX, MAX_CALENDARS, calendarKey, cleanText, utf8Over, valuesByName } from "./values.mjs"
import { OMACAL_SOURCE, boundedCommand, omacalScript } from "./sources/omacal.mjs"
import { CALENDAR_FILE_SOURCE, calendarFileWindow } from "./sources/calendar-file.mjs"
/** @import { CalendarFile } from "./sources/calendar-file.mjs" */
/** @import { Config } from "./config.mjs" */

// ---------------------------------------------------------------- Read errors

/** The kinds of a failed read of a meeting source, or of OmaCal's calendar list. */
export var AGENDA_ERRORS = /** @type {const} */ (["notFound", "timedOut", "exited", "tooLarge", "unreadable", "missing"])

/** @typedef {typeof AGENDA_ERRORS[number]} AgendaError */

/** @typedef {typeof OMACAL_SOURCE.name | typeof CALENDAR_FILE_SOURCE.name} AgendaSourceName */

/** @typedef {AgendaSourceName | "calendars"} ReadName  What was read. */

/**
 * @typedef {{error: (AgendaError | ""), exitCode?: number}} ReadResult  A read's error kind, ""
 *     when it worked, and the exit code of a command that exited with another.
 */

/**
 * For each kind, the text `lastError` and the log give it, by what was read; "{code}" is the exit
 * code.
 *
 * @type {Record<AgendaError, Object<string, string>>}
 */
export var AGENDA_ERROR_TEXTS = {
  notFound: { omacal: "omacal exited with 127" },
  timedOut: { omacal: "omacal timed out", calendarFile: "calendar file timed out" },
  exited: { omacal: "omacal exited with {code}", calendars: "omacal calendars exited with {code}" },
  tooLarge: { omacal: "agenda too large", calendarFile: "calendar file too large", calendars: "calendar list too large" },
  unreadable: { omacal: "unreadable omacal output", calendarFile: "unreadable calendar file", calendars: "calendar list not readable" },
  missing: { calendarFile: "no calendar file" }
}

/**
 * The text of a read's error, "" when it worked.
 *
 * @param {ReadName} read What was read.
 * @param {ReadResult} result The read.
 * @returns {string}
 */
export function agendaErrorText(read, result) {
  if (result.error === "") return ""
  return AGENDA_ERROR_TEXTS[result.error][read].replace("{code}", String(result.exitCode))
}

// ---------------------------------------------------------------- Source

// How far ahead the calendar file's meetings are read, as `omacal agenda --days 2` reads.
export var AGENDA_AHEAD_SECONDS = 172800

/**
 * The source of the meetings in use, the only place that picks it. OmaCal whenever its command
 * runs; the calendar file only when the command is not found and the file is there; after any
 * other OmaCal failure, the source before.
 *
 * @param {AgendaSourceName | ""} previous The source before, "" for none yet.
 * @param {AgendaError | ""} omacalError The last OmaCal read's error.
 * @param {boolean} fileThere Whether the calendar file is there.
 * @returns {AgendaSourceName | ""}
 */
export function chooseSource(previous, omacalError, fileThere) {
  if (omacalError === "") return OMACAL_SOURCE.name
  if (omacalError !== "notFound") return previous
  return fileThere ? CALENDAR_FILE_SOURCE.name : ""
}

// ---------------------------------------------------------------- Agenda

// A meeting that started at most this long ago still alerts: covers a
// suspend, a shell restart or an OmaCal sync that lands a little late.
export var GRACE_SECONDS = 120
// Invitations the user has not confirmed that start within this of an alert share its card,
// so a flood of them gives at most one card per minute of start times (not of wall clock).
export var GROUP_SECONDS = 60

/**
 * The meetings in use after a read of the calendar file, which is read only while OmaCal is not
 * found. A removed file takes its meetings with it; with no file ever, OmaCal's read before
 * stay.
 *
 * @param {AgendaSourceName | ""} source The source before.
 * @param {AgendaEvent[]} events The meetings in use before.
 * @param {CalendarFile} file The file as just read.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {{source: (AgendaSourceName | ""), events: AgendaEvent[], unread: number, complete: boolean}}
 *     unread and complete as calendarFileWindow.
 */
export function afterCalendarFile(source, events, file, nowMs) {
  var next = chooseSource(source, "notFound", file.present)
  if (next !== CALENDAR_FILE_SOURCE.name)
    return { source: next, events: source === CALENDAR_FILE_SOURCE.name ? [] : events, unread: 0, complete: true }
  var found = calendarFileWindow(file, nowMs - GRACE_SECONDS * 1000, nowMs + AGENDA_AHEAD_SECONDS * 1000)
  return { source: next, events: found.events, unread: found.unread, complete: found.complete }
}

/**
 * @typedef {Object} AgendaEvent  One event of `omacal agenda --json` (untrusted input).
 * @property {string} eventId
 * @property {number} startMs
 * @property {number} endMs
 * @property {string} title
 * @property {string} location
 * @property {string} calendar
 * @property {string} calendarId
 * @property {string} conference  The join link, if any.
 * @property {boolean} allDay
 * @property {string} response  The user's answer, e.g. "declined".
 * @property {boolean} [quiet]  Whether the title is on the user's OmaCal quiet list.
 * @property {boolean} organizer  Whether the user organizes it.
 * @property {boolean} recurring  Whether it is an occurrence of a recurring series.
 * @property {boolean} [cancelled]  Whether the calendar marks it cancelled.
 * @property {AgendaSourceName} source  The source it was read from.
 */

/**
 * @typedef {Object} AlertRule  One reason an event does not alert (ALERT_RULES).
 * @property {string} refuses  The rule's name, as alertRefusal gives it.
 * @property {(ev: AgendaEvent, cfg: Config) => boolean} test  True when the rule refuses the event.
 */

/**
 * Whether an event's start is one a Date can hold: status prints it with toISOString, which
 * throws beyond 8.64e15.
 *
 * @param {AgendaEvent} ev The event.
 * @returns {boolean}
 */
export function hasDateStart(ev) {
  var start = Number(ev.startMs)
  return isDateMs(start)
}

/**
 * Whether an event is in a calendar `calendars` lists, by name or id; every calendar when the
 * list is empty. The list names OmaCal's calendars: the events of another source all pass.
 *
 * @param {AgendaEvent} ev The event.
 * @param {Config} cfg The config.
 * @returns {boolean}
 */
export function inChosenCalendars(ev, cfg) {
  if (cfg.calendars.length === 0 || ev.source !== OMACAL_SOURCE.name) return true
  var name = calendarKey(String(ev.calendar || ""))
  var id = calendarKey(String(ev.calendarId))
  return cfg.calendars.indexOf(name) >= 0 || cfg.calendars.indexOf(id) >= 0
}

/** What a source answers to a rule of ALERT_RULES: applied to its events, or not at all. */
export var RULE_ANSWERS = /** @type {const} */ (["applies", "notImplemented"])
export var RULE_ANSWER = valuesByName(RULE_ANSWERS)

/** @typedef {typeof RULE_ANSWERS[number]} RuleAnswer */

/** The meeting sources, in order of priority. Each answers every rule of ALERT_RULES. */
export var AGENDA_SOURCES = [OMACAL_SOURCE, CALENDAR_FILE_SOURCE]

/** Each source's rule answers by its name, with no prototype, so no name reads Object's. */
export var SOURCE_RULES = AGENDA_SOURCES.reduce(function(all, source) {
  all[source.name] = source.rules
  return all
}, /** @type {Record<string, Record<string, RuleAnswer>>} */ (Object.create(null)))

/**
 * The reasons an event does not alert, in order: the first rule whose test is true refuses it.
 * A source whose data does not give a rule's fact skips it. The order is also the precedence of
 * a closing card's line (closingKind): the reasons the card names, cancelled, declined then
 * quiet, come first.
 *
 * @type {AlertRule[]}
 */
export var ALERT_RULES = [
  // A cancelled meeting is the stronger fact than the answer the user gave it.
  { refuses: "cancelled", test: function(ev, cfg) { return ev.cancelled === true } },
  { refuses: "declined", test: function(ev, cfg) { return ev.response === "declined" } },
  // OmaCal sets it for the titles on the user's Quiet events list; only the boolean true counts.
  { refuses: "quiet", test: function(ev, cfg) { return ev.quiet === true } },
  { refuses: "allDay", test: function(ev, cfg) { return !!ev.allDay } },
  { refuses: "badStart", test: function(ev, cfg) { return !hasDateStart(ev) } },
  // The same rule as the Join button: only an https conference link counts.
  { refuses: "noLink", test: function(ev, cfg) { return cfg.onlyWithLink && safeUrl(ev.conference) === "" } },
  { refuses: "calendar", test: function(ev, cfg) { return !inChosenCalendars(ev, cfg) } }
]

/**
 * Why an agenda event does not alert: the name of the first rule of ALERT_RULES that its source
 * applies and that refuses it, "notEvent" for an entry that is not an object, "unknownSource"
 * for an event of no source of AGENDA_SOURCES, or "" when it alerts.
 *
 * @param {*} ev The event (untrusted).
 * @param {Config} cfg The config.
 * @returns {string}
 */
export function alertRefusal(ev, cfg) {
  if (!ev || typeof ev !== "object") return "notEvent"
  var rules = SOURCE_RULES[ev.source]
  if (!rules) return "unknownSource"
  for (var i = 0; i < ALERT_RULES.length; i++)
    if (rules[ALERT_RULES[i].refuses] === RULE_ANSWER.applies && ALERT_RULES[i].test(ev, cfg)) return ALERT_RULES[i].refuses
  return ""
}

/**
 * Whether an agenda event may raise an alert: no rule of ALERT_RULES refuses it.
 *
 * @param {?AgendaEvent} ev The event.
 * @param {Config} cfg The config.
 * @returns {boolean}
 */
export function isAlertable(ev, cfg) {
  return alertRefusal(ev, cfg) === ""
}

/**
 * The key that remembers an alert: the event and its start, so a moved meeting alerts again.
 *
 * @param {AgendaEvent} ev The event.
 * @returns {string}
 */
export function eventKey(ev) {
  return String(ev.eventId) + ":" + String(ev.startMs)
}

/**
 * Whether the user confirmed an event: accepted it or organizes it. Anyone can send an
 * invitation; only a confirmed event is sure to be the user's own.
 *
 * @param {AgendaEvent} ev The event.
 * @returns {boolean}
 */
export function isConfirmed(ev) {
  return ev.response === "accepted" || ev.organizer === true
}

/**
 * The earliest alertable event inside its alert window that has not fired yet; at the same
 * start, a confirmed one first, so an invitation cannot take a real meeting's place.
 *
 * @param {AgendaEvent[]} events The agenda.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {Config} cfg The config.
 * @param {Object<string, number>} fired Keys of the alerts already shown.
 * @returns {?AgendaEvent} The event, or null.
 */
export function nextDue(events, nowMs, cfg, fired) {
  var best = null
  for (var i = 0; i < (events || []).length; i++) {
    var ev = events[i]
    // Alertability first: it refuses an entry that is not an object, before eventKey reads it.
    if (!isDueNow(ev, nowMs, cfg) || fired[eventKey(ev)]) continue
    var start = Number(ev.startMs), bestStart = best ? Number(best.startMs) : 0
    if (!best || start < bestStart || (start === bestStart && isConfirmed(ev) && !isConfirmed(best))) best = ev
  }
  return best
}

/**
 * Whether an event is alertable and inside its alert window: from `leadSeconds` before its
 * start to the end of the grace after it.
 *
 * @param {AgendaEvent} ev The event.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {Config} cfg The config.
 * @returns {boolean}
 */
export function isDueNow(ev, nowMs, cfg) {
  return isAlertable(ev, cfg) && inAlertWindow(ev, nowMs, cfg)
}

/**
 * Whether now is inside an event's alert window, alertable or not: from `leadSeconds` before
 * its start to the end of the grace after it.
 *
 * @param {AgendaEvent} ev The event.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {Config} cfg The config.
 * @returns {boolean}
 */
export function inAlertWindow(ev, nowMs, cfg) {
  var start = Number(ev.startMs)
  return nowMs >= start - cfg.leadSeconds * 1000 && nowMs < start + GRACE_SECONDS * 1000
}

/**
 * The events in their alert window that do not alert and were not reported yet, with the rule
 * that refused each, for one journal line per event and start. Marks them in `logged`
 * (eventKey -> start, pruned like `fired` by pruneFired). An entry that is not an object or
 * whose start is not a date has no window and is never reported. Never carries a title.
 *
 * @param {AgendaEvent[]} events The agenda.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {Config} cfg The config.
 * @param {Object<string, number>} logged Keys already reported; updated in place.
 * @returns {{eventId: *, reason: string}[]}
 */
export function newRefusals(events, nowMs, cfg, logged) {
  /** @type {{eventId: *, reason: string}[]} */
  var out = []
  for (var i = 0; i < (events || []).length; i++) {
    var ev = events[i]
    var reason = alertRefusal(ev, cfg)
    if (reason === "" || reason === "notEvent" || reason === "badStart") continue
    if (!inAlertWindow(ev, nowMs, cfg) || logged[eventKey(ev)]) continue
    logged[eventKey(ev)] = Number(ev.startMs)
    out.push({ eventId: ev.eventId, reason: reason })
  }
  return out
}

/**
 * The next event to alert for, marked in `fired` so it alerts once even though it stays in
 * its window. Every alertable event the user has not confirmed that starts within
 * GROUP_SECONDS after it is marked too: one card per group, so a flood of invitations gives at
 * most one card per minute of start times (not of wall clock). A confirmed event
 * always gets its own card.
 *
 * @param {AgendaEvent[]} events The agenda.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {Config} cfg The config.
 * @param {Object<string, number>} fired Keys of the alerts already shown; updated in place.
 * @returns {?AgendaEvent} The event, or null.
 */
export function claimDue(events, nowMs, cfg, fired) {
  var ev = nextDue(events, nowMs, cfg, fired)
  if (!ev) return null
  var start = Number(ev.startMs)
  fired[eventKey(ev)] = start
  for (var i = 0; i < events.length; i++) {
    var other = events[i]
    if (!isAlertable(other, cfg) || isConfirmed(other)) continue
    var s = Number(other.startMs)
    if (s >= start && s < start + GROUP_SECONDS * 1000) fired[eventKey(other)] = s
  }
  return ev
}

/**
 * Forgets alerts older than a day, in place.
 *
 * @param {Object<string, number>} fired Alert keys to their start, epoch milliseconds.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {Object<string, number>} The same object.
 */
export function pruneFired(fired, nowMs) {
  var cutoff = nowMs - 24 * 3600 * 1000
  for (var k in fired)
    if (fired[k] < cutoff) delete fired[k]
  return fired
}

/**
 * The starts of the alertable meetings still ahead, in agenda order (status and the time a
 * character pick is for).
 *
 * @param {AgendaEvent[]} events The agenda.
 * @param {Config} cfg The config.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {number[]} Epoch milliseconds.
 */
export function upcomingStarts(events, cfg, nowMs) {
  return (events || []).filter(function(ev) { return isAlertable(ev, cfg) && Number(ev.startMs) > nowMs })
                       .map(function(ev) { return Number(ev.startMs) })
}

/**
 * What the `status` IPC says about the agenda: counts and times, never titles.
 *
 * @param {AgendaEvent[]} events The agenda.
 * @param {Config} cfg The config.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {{events: number, upcomingAlertable: number, nextStart: ?string}} nextStart is an
 *     ISO time, or null.
 */
export function statusSnapshot(events, cfg, nowMs) {
  var starts = upcomingStarts(events, cfg, nowMs)
  return { events: (events || []).length, upcomingAlertable: starts.length,
           nextStart: starts.length ? new Date(starts.reduce(function(a, b) { return Math.min(a, b) })).toISOString() : null }
}

/** The most OmaCal calendar-list output read, in bytes: far more than any real list. */
export var CALENDARS_MAX_BYTES = 65536

/** How long the calendar list's read may take, in seconds, before it is stopped. */
export var CALENDARS_TIMEOUT_SECONDS = 10

/**
 * OmaCal's calendar list for the bar panel, within the agenda's bounds (boundedCommand): stopped
 * after CALENDARS_TIMEOUT_SECONDS, and at most CALENDARS_MAX_BYTES and one byte of output reach
 * the shell.
 */
export var CALENDARS_COMMAND = boundedCommand(omacalScript("calendars --json", CALENDARS_MAX_BYTES), [],
                                              CALENDARS_TIMEOUT_SECONDS)

/**
 * The calendars the panel offers, from `omacal calendars --json`: untrusted, so each name is one
 * cleaned line (cleanText), names are compared case-insensitively as checkConfig keeps them, and
 * the list is capped. A command that failed gives no list (the panel keeps the one it had);
 * anything unreadable, or over CALENDARS_MAX_BYTES in UTF-8, gives an empty list. Each failure
 * has its error kind, for the log.
 *
 * @param {string} text What the command printed.
 * @param {number=} exitCode Its exit code; 0 when left out.
 * @returns {{list: ?{name: string, value: string}[], error: (AgendaError | ""), exitCode?: number}} list: name
 *     as shown, value as `calendars` holds it (calendarKey), sorted by name; null when the command
 *     failed. error is "" when the list was read.
 */
export function parseCalendars(text, exitCode) {
  if (exitCode) return { list: null, error: "exited", exitCode: exitCode }
  var s = String(text || "")
  // Bytes, as the command's `head` counts them and as readAgenda checks its own.
  if (utf8Over(s, CALENDARS_MAX_BYTES)) return { list: [], error: "tooLarge" }
  /** @type {*} */
  var raw
  try { raw = JSON.parse(s) } catch (e) { return { list: [], error: "unreadable" } }
  if (!raw || !Array.isArray(raw.data)) return { list: [], error: "unreadable" }
  var list = raw.data
  /** @type {{name: string, value: string}[]} */
  var out = []
  list.forEach(function(/** @type {*} */ c) {
    if (out.length >= MAX_CALENDARS || !c || typeof c !== "object") return
    // The agenda names a meeting's calendar by its summary, so that is what `calendars` matches.
    var name = cleanText(typeof c.summary === "string" ? c.summary : "", CALENDAR_TEXT_MAX)
    var value = calendarKey(name)
    if (value === "" || out.some(function(o) { return o.value === value })) return
    out.push({ name: name, value: value })
  })
  return { list: out.sort(function(a, b) { return a.name.localeCompare(b.name) }), error: "" }
}
