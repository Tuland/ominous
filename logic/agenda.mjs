// The agenda and the calendar list: the OmaCal commands and their bounds, reading their
// output, which events alert and when, and the status snapshot.

import { CALENDAR_TEXT_MAX, MAX_CALENDARS, calendarKey, cleanText, safeUrl } from "./values.mjs"
/** @import { Config } from "./config.mjs" */

// ---------------------------------------------------------------- Agenda

// A meeting that started at most this long ago still alerts: covers a
// suspend, a shell restart or an OmaCal sync that lands a little late.
export var GRACE_SECONDS = 120
// Invitations the user has not confirmed that start within this of an alert share its card,
// so a flood of them gives at most one card per minute of start times (not of wall clock).
export var GROUP_SECONDS = 60

// The most of OmaCal's output one agenda refresh accepts. The command reads one byte more, so a
// cut output is always over the limit and the shell never holds more than that.
export var AGENDA_MAX_BYTES = 1048576
// OmaCal builds the agenda from subscribed calendars whose publishers are untrusted, so a
// hostile feed could make it grow without end or never finish. Its private writable memory
// (heap and private anonymous mappings, not shared ones; `ulimit -d`, in KiB) and its wall clock
// are bounded.
export var AGENDA_DATA_LIMIT_KIB = 524288
// Seconds before the read gets SIGTERM, and seconds after that before SIGKILL: 35 s at most,
// under the 60 s poll, so a hung OmaCal does not block the next read while the signals can take
// effect.
export var AGENDA_TIMEOUT_SECONDS = 30
export var AGENDA_KILL_AFTER_SECONDS = 5
// What the service runs for the agenda: fixed strings with no outside data in them. `timeout` is
// outermost, so the deadline covers the whole read: GNU `timeout` (Omarchy's; uutils `timeout -k`
// kills only its direct child) signals the process group of the `bash` below, OmaCal and `head`
// and any descendant that keeps the pipe open, which would otherwise hold the read past OmaCal's
// own exit. Inside, `set -e` stops the read when `ulimit` fails, so OmaCal never runs unbounded;
// the memory limit covers OmaCal and `head`. The TERM trap keeps `bash`, the process `timeout`
// waits on, alive until the pipeline is gone, so a part that ignores SIGTERM still gets GNU
// `timeout`'s SIGKILL 5 s later (which ends `timeout` too); children get the default TERM action,
// as a trap with a command is not inherited. `head` bounds the bytes that reach the shell, and
// OmaCal gets SIGPIPE. See docs/contributing/security.md.
export var AGENDA_COMMAND = omacalCommand("agenda --days 2 --json", AGENDA_TIMEOUT_SECONDS, AGENDA_MAX_BYTES)

/**
 * The argument list that runs one OmaCal command within the agenda's bounds (AGENDA_COMMAND's
 * comment): `timeout` outermost with the 5 s kill, the memory limit, the TERM trap, and at most
 * `maxBytes` and one byte of output.
 *
 * @param {string} args OmaCal's arguments: fixed words, never outside data.
 * @param {number} timeoutSeconds The deadline.
 * @param {number} maxBytes The most bytes read; one more marks the output as cut.
 * @returns {string[]}
 */
export function omacalCommand(args, timeoutSeconds, maxBytes) {
  return ["timeout", "-k", String(AGENDA_KILL_AFTER_SECONDS), String(timeoutSeconds),
          "bash", "-c", "set -e -o pipefail; ulimit -d " + AGENDA_DATA_LIMIT_KIB +
          "; trap 'wait; exit 143' TERM; omacal " + args + " | head -c " + (maxBytes + 1)]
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
 */

/**
 * @typedef {Object} AlertRule  One reason an event does not alert (ALERT_RULES).
 * @property {string} refuses  The rule's name, as alertRefusal gives it.
 * @property {(ev: AgendaEvent, cfg: Config) => boolean} test  True when the rule refuses the event.
 */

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
 * list is empty.
 *
 * @param {AgendaEvent} ev The event.
 * @param {Config} cfg The config.
 * @returns {boolean}
 */
export function inChosenCalendars(ev, cfg) {
  if (cfg.calendars.length === 0) return true
  var name = calendarKey(String(ev.calendar || ""))
  var id = calendarKey(String(ev.calendarId))
  return cfg.calendars.indexOf(name) >= 0 || cfg.calendars.indexOf(id) >= 0
}

/**
 * The reasons an event does not alert, in order: the first rule whose test is true refuses it.
 * The order is also the precedence of a closing card's line (closingKind): the reasons the card
 * names, declined then quiet, come first.
 *
 * @type {AlertRule[]}
 */
export var ALERT_RULES = [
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
 * Why an agenda event does not alert: the name of the first rule of ALERT_RULES that refuses
 * it, "notEvent" for an entry that is not an object, or "" when it alerts.
 *
 * @param {*} ev The event (untrusted).
 * @param {Config} cfg The config.
 * @returns {string}
 */
export function alertRefusal(ev, cfg) {
  if (!ev || typeof ev !== "object") return "notEvent"
  for (var i = 0; i < ALERT_RULES.length; i++)
    if (ALERT_RULES[i].test(ev, cfg)) return ALERT_RULES[i].refuses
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

/** The most OmaCal calendar-list output read, in bytes: far more than any real list. */
export var CALENDARS_MAX_BYTES = 65536

/** How long the calendar list's read may take, in seconds, before it is stopped. */
export var CALENDARS_TIMEOUT_SECONDS = 10

/**
 * OmaCal's calendar list for the bar panel, within the agenda's bounds (omacalCommand): stopped
 * after CALENDARS_TIMEOUT_SECONDS, and at most CALENDARS_MAX_BYTES and one byte of output reach
 * the shell.
 */
export var CALENDARS_COMMAND = omacalCommand("calendars --json", CALENDARS_TIMEOUT_SECONDS, CALENDARS_MAX_BYTES)

/**
 * The calendars the panel offers, from `omacal calendars --json`: untrusted, so each name is one
 * cleaned line (cleanText), names are compared case-insensitively as checkConfig keeps them, and
 * the list is capped. A command that failed gives no list (the panel keeps the one it had);
 * anything unreadable, or over CALENDARS_MAX_BYTES in UTF-8, gives an empty list. Each failure
 * has a fixed reason, for the log.
 *
 * @param {string} text What the command printed.
 * @param {number=} exitCode Its exit code; 0 when left out.
 * @returns {{list: ?{name: string, value: string}[], error: string}} list: name as shown, value as
 *     `calendars` holds it (lowercase), sorted by name; null when the command failed. error is ""
 *     when the list was read.
 */
export function parseCalendars(text, exitCode) {
  if (exitCode) return { list: null, error: "omacal calendars exited with " + exitCode }
  var s = String(text || "")
  // Bytes, as the command's `head` counts them and as readAgenda checks its own.
  if (utf8Over(s, CALENDARS_MAX_BYTES)) return { list: [], error: "calendar list too large" }
  /** @type {*} */
  var raw
  try { raw = JSON.parse(s) } catch (e) { return { list: [], error: "calendar list not readable" } }
  if (!raw || !Array.isArray(raw.data)) return { list: [], error: "calendar list not readable" }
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

/**
 * What an agenda refresh yields, from the command's output and exit code. The size is checked
 * first: a cut output usually makes the command exit with 141 (SIGPIPE), but not everywhere. A
 * UTF-8 sequence cut by the limit is read as U+FFFD, three bytes, so a cut output always counts
 * as over the limit. Exit 124 is `timeout` stopping the read at the deadline; the kill 5 s later
 * (9: Quickshell reports a process killed by a signal with its number) and an OOM kill keep the
 * generic message. On any error the previous events stay in use.
 *
 * @param {AgendaEvent[]} previous The events in use before this refresh.
 * @param {string} text What the command printed.
 * @param {number} exitCode Its exit code.
 * @returns {{events: AgendaEvent[], error: string}} error is "" on success.
 */
export function readAgenda(previous, text, exitCode) {
  text = String(text || "")
  if (utf8Over(text, AGENDA_MAX_BYTES)) return { events: previous, error: "agenda too large" }
  if (exitCode === 124) return { events: previous, error: "omacal timed out" }
  if (exitCode !== 0) return { events: previous, error: "omacal exited with " + exitCode }
  try {
    var parsed = JSON.parse(text)
    return { events: parsed && Array.isArray(parsed.data) ? parsed.data : [], error: "" }
  } catch (e) {
    return { events: previous, error: "unreadable omacal output" }
  }
}
