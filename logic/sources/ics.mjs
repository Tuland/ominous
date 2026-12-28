// The iCalendar reader (RFC 5545), by format only: it knows no path and runs no process. It
// reads a calendar export into events of the agenda's shape, within fixed bounds, and counts the
// events it does not read. A "wall" time is a date and time's fields taken as if UTC, so day
// arithmetic on it never meets a change of offset.

import { hasOwn } from "../values.mjs"
/** @import { AgendaError, AgendaEvent } from "../agenda.mjs" */

// The properties an event's join link is read from: the first one the event holds. Never a
// setting; DESCRIPTION, URL and the place are free text and are not read for a link.
export var LINK_PROPERTIES = ["X-GOOGLE-CONFERENCE", "X-MICROSOFT-SKYPETEAMSMEETINGURL", "CONFERENCE"]
// The bounds against a hostile file: the most events it may hold (and occurrences one window
// gives), the most dates its series may exclude, the most steps one series is walked, the most all
// series together are, in one read or one window, and the most changes of offset its time zones
// describe. A step is one day a period of a rule looks at.
export var ICS_MAX_EVENTS = 20000
export var ICS_MAX_EXCLUSIONS = 20000
export var ICS_MAX_STEPS = 10000
export var ICS_MAX_TOTAL_STEPS = 100000
export var ICS_MAX_ZONE_CHANGES = 256
// The most values one part of a rule lists: a month has 31 days.
export var ICS_MAX_LIST = 32
export var ICS_DAY_MS = 86400000
// A longer duration is no meeting: it reads as none, so an end stays a time a Date holds.
export var ICS_MAX_LENGTH_MS = 36600 * ICS_DAY_MS
export var ICS_WEEKDAYS = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"]
export var ICS_FREQUENCIES = ["DAILY", "WEEKLY", "MONTHLY", "YEARLY"]
export var ICS_RULE_PARTS = ["FREQ", "INTERVAL", "COUNT", "UNTIL", "BYDAY", "BYMONTHDAY", "BYMONTH", "BYSETPOS", "WKST"]
// The properties kept; every other one is never stored.
export var ICS_KEPT = ["UID", "DTSTART", "DTEND", "DURATION", "SUMMARY", "LOCATION", "STATUS", "RRULE", "RDATE",
                "EXDATE", "RECURRENCE-ID", "ORGANIZER", "ATTENDEE", "X-WR-CALNAME", "TZID",
                "TZOFFSETFROM", "TZOFFSETTO"].concat(LINK_PROPERTIES)
// An owner's PARTSTAT as the agenda's `response`; any other is an invitation not answered.
export var ICS_ANSWERS = /** @type {Object<string, string>} */ ({ ACCEPTED: "accepted", DECLINED: "declined", TENTATIVE: "tentative" })

/**
 * @typedef {{name: string, params: string, value: string}} IcsProperty
 *
 * @typedef {Object} IcsComponent  A VEVENT as scanned.
 * @property {Object<string, IcsProperty>} first  The first of each kept property.
 * @property {IcsProperty[]} exdates
 * @property {IcsProperty[]} attendees
 * @property {boolean} added  Whether it adds dates (RDATE), which are not read.
 *
 * @typedef {{props: Object<string, string>, dates: string[]}} IcsObservance  One STANDARD or
 *     DAYLIGHT part of a VTIMEZONE, as scanned.
 *
 * @typedef {{start: number, from: number, to: number, rule: ?IcsRule, dates: number[]}} IcsChange
 *     A change of offset: its first onset (wall), the offsets before and after (ms), and the
 *     rule or dates that repeat it.
 *
 * @typedef {{changes: IcsChange[], years: Object<number, {at: number, from: number, to: number}[]>}} IcsZone
 *     A time zone of the file; `years` caches the changes around a year.
 *
 * @typedef {{kind: ("date"|"local"|"utc"|"zone"), zone?: IcsZone}} IcsForm  How a wall time
 *     becomes an instant.
 *
 * @typedef {{wall: number, form: IcsForm}} IcsTime
 *
 * @typedef {Object} IcsRule  A recurrence rule.
 * @property {string} freq  One of ICS_FREQUENCIES.
 * @property {number} interval
 * @property {number} count  0 when the rule has none.
 * @property {?{wall: number, utc: boolean, date: boolean}} until
 * @property {{n: number, day: number}[]} byDay  The weekday (0 Sunday) and its place, 0 for every one.
 * @property {number[]} byMonthDay
 * @property {number[]} byMonth
 * @property {number[]} bySetPos
 * @property {number} weekStart
 *
 * @typedef {Omit<AgendaEvent, "source">} IcsEvent
 *
 * @typedef {Object} IcsItem  An event or a series that can still give an occurrence.
 * @property {Object<string, *>} fields  What every occurrence shares.
 * @property {string} uid  The event's UID, shared by a series and its changed occurrences.
 * @property {string} id  The eventId of an event; of a series, the part before the start.
 * @property {?IcsRule} rule  A series' rule; null for one event.
 * @property {IcsForm} form  The start's form.
 * @property {number} wall  The start, wall.
 * @property {number} length  Milliseconds; of wall time for an all-day event.
 * @property {number} untilMs  The last instant a series may start at.
 * @property {number} untilWall  The wall time a series' starts stay under.
 * @property {Object<number, boolean>} excluded  The instants the series skips.
 * @property {Object<number, boolean>} excludedDays  The days (wall midnight) it skips.
 *
 * @typedef {{name: string, items: IcsItem[], unread: number}} IcsCalendar
 */

/**
 * One content line as its property name, parameters and value; the first ":" outside double
 * quotes ends the parameters.
 *
 * @param {string} line An unfolded line.
 * @returns {?IcsProperty} Null for a property that is not kept, or a line with no value.
 */
export function icsLine(line) {
  var semi = line.indexOf(";"), colon = line.indexOf(":")
  var end = semi >= 0 && semi < colon ? semi : colon
  if (end < 0) return null
  var name = line.slice(0, end).toUpperCase()
  if (ICS_KEPT.indexOf(name) < 0) return null
  // A quoted parameter may hold ":": only then is each character looked at.
  var quote = end === colon ? -1 : line.indexOf('"', end)
  if (quote >= 0 && quote < colon) {
    var inQuotes = false
    for (colon = quote; colon < line.length && (inQuotes || line[colon] !== ":"); colon++)
      if (line[colon] === '"') inQuotes = !inQuotes
    if (colon === line.length) return null
  }
  return { name: name, params: line.slice(end, colon), value: line.slice(colon + 1) }
}

/**
 * A parameter's value, without its quotes.
 *
 * @param {string} params A property's parameters, from their first ";".
 * @param {string} key The parameter's name.
 * @returns {string} "" when it has none.
 */
export function icsParam(params, key) {
  var m = new RegExp(";" + key + "=(\"[^\"]*\"|[^;]*)", "i").exec(params)
  return m ? m[1].replace(/^"|"$/g, "") : ""
}

/**
 * A TEXT value without its escapes.
 *
 * @param {string} value The value.
 * @returns {string}
 */
export function icsText(value) {
  return value.replace(/\\([\\;,nN])/g, function(all, c) { return c === "n" || c === "N" ? "\n" : c })
}

/**
 * The calendar's events and time zones, with only the kept properties. Components inside an
 * event, such as its alarms, are skipped.
 *
 * @param {string} text The file's text.
 * @returns {{error: "", name: string, events: IcsComponent[], zones: {id: string, parts: IcsObservance[]}[]}
 *     | {error: AgendaError}} "unreadable" for a text that is not one complete VCALENDAR,
 *     "tooLarge" past ICS_MAX_EVENTS or ICS_MAX_EXCLUSIONS.
 */
export function icsScan(text) {
  var lines = text.replace(/^\ufeff/, "").replace(/\r?\n[ \t]/g, "").split(/\r?\n/)
  /** @type {string[]} */
  var stack = []
  /** @type {IcsComponent[]} */
  var events = []
  /** @type {{id: string, parts: IcsObservance[]}[]} */
  var zones = []
  var name = "", closed = false, excluded = 0
  /** @type {?IcsComponent} */
  var event = null
  /** @type {?{id: string, parts: IcsObservance[]}} */
  var zone = null
  /** @type {?IcsObservance} */
  var part = null
  for (var i = 0; i < lines.length; i++) {
    var line = lines[i]
    if (line === "") continue
    var head = line.slice(0, 6).toUpperCase()
    if (head === "BEGIN:") {
      var kind = line.slice(6).trim().toUpperCase()
      if (stack.length === 0 && (kind !== "VCALENDAR" || closed)) return { error: "unreadable" }
      stack.push(kind)
      if (stack.length === 2 && kind === "VEVENT") event = { first: Object.create(null), exdates: [], attendees: [], added: false }
      if (stack.length === 2 && kind === "VTIMEZONE") zone = { id: "", parts: [] }
      if (stack.length === 3 && zone && (kind === "STANDARD" || kind === "DAYLIGHT")) part = { props: Object.create(null), dates: [] }
      continue
    }
    if (head.slice(0, 4) === "END:") {
      if (stack.pop() !== line.slice(4).trim().toUpperCase()) return { error: "unreadable" }
      if (stack.length === 0) closed = true
      if (stack.length === 1 && event) {
        if (events.length === ICS_MAX_EVENTS) return { error: "tooLarge" }
        events.push(event)
        event = null
      }
      if (stack.length === 1 && zone) { zones.push(zone); zone = null }
      if (stack.length === 2 && part && zone) { zone.parts.push(part); part = null }
      continue
    }
    if (stack.length === 0) return { error: "unreadable" }
    var p = icsLine(line)
    if (!p) continue
    if (stack.length === 1) {
      if (p.name === "X-WR-CALNAME") name = icsText(p.value).trim()
    } else if (part && stack.length === 3) {
      if (p.name === "RDATE") for (var date of p.value.split(",")) part.dates.push(date)
      else part.props[p.name] = p.value
    } else if (zone && stack.length === 2) {
      if (p.name === "TZID") zone.id = icsText(p.value)
    } else if (event && stack.length === 2) {
      if (p.name === "EXDATE") {
        excluded += p.value.split(",").length
        if (excluded > ICS_MAX_EXCLUSIONS) return { error: "tooLarge" }
        event.exdates.push(p)
      }
      else if (p.name === "ATTENDEE") event.attendees.push(p)
      else if (p.name === "RDATE") event.added = true
      else if (!event.first[p.name]) event.first[p.name] = p
    }
  }
  return closed ? { error: "", name: name, events: events, zones: zones } : { error: "unreadable" }
}

/**
 * A DATE or DATE-TIME value as a wall time.
 *
 * @param {string} value The value.
 * @returns {?{wall: number, utc: boolean, date: boolean}} Null for any other text or a day the
 *     month does not have.
 */
export function icsWall(value) {
  var m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z?))?$/.exec(value.trim())
  if (!m) return null
  var wall = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0))
  if (new Date(wall).getUTCDate() !== +m[3]) return null
  return { wall: wall, utc: m[7] === "Z", date: m[4] === undefined }
}

/**
 * A UTC offset such as "+0100", in milliseconds.
 *
 * @param {string} value The value.
 * @returns {number} NaN for any other text.
 */
export function icsUtcOffset(value) {
  var m = /^([+-])(\d{2})(\d{2})(\d{2})?$/.exec(value.trim())
  return m ? (m[1] === "-" ? -1000 : 1000) * (+m[2] * 3600 + +m[3] * 60 + +(m[4] || 0)) : NaN
}

/**
 * A DURATION value in milliseconds; a negative one, or any other text, is 0.
 *
 * @param {string} value The value.
 * @returns {number}
 */
export function icsDuration(value) {
  var m = /^\+?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(value.trim())
  if (!m) return 0
  return 1000 * ((+(m[1] || 0) * 7 + +(m[2] || 0)) * 86400 + +(m[3] || 0) * 3600 + +(m[4] || 0) * 60 + +(m[5] || 0))
}

/**
 * The whole numbers of one rule part, each once.
 *
 * @param {string} value The part's value, such as "1,-1".
 * @param {number} limit The largest size a number may have.
 * @param {boolean} signed Whether it may be negative.
 * @returns {?number[]} Null when a value is not such a number, or past ICS_MAX_LIST values.
 */
export function icsNumbers(value, limit, signed) {
  var texts = value.split(",")
  if (texts.length > ICS_MAX_LIST) return null
  var numbers = texts.map(function(t) { return /^[+-]?\d+$/.test(t) ? Number(t) : 0 })
  if (numbers.some(function(n) { return n === 0 || Math.abs(n) > limit || (n < 0 && !signed) })) return null
  return numbers.filter(function(n, i) { return numbers.indexOf(n) === i })
}

/**
 * The BYDAY part of a rule.
 *
 * @param {string} value The part's value, such as "MO,-1FR".
 * @returns {?{n: number, day: number}[]} Null when a value is not a weekday with an optional
 *     place, or past ICS_MAX_LIST values.
 */
export function icsWeekdayList(value) {
  var texts = value.split(",")
  if (texts.length > ICS_MAX_LIST) return null
  var days = texts.map(function(t) {
    var m = /^([+-]?\d{1,2})?(SU|MO|TU|WE|TH|FR|SA)$/.exec(t)
    return m ? { n: Number(m[1] || 0), day: ICS_WEEKDAYS.indexOf(m[2]) } : null
  })
  return days.every(Boolean) ? /** @type {{n: number, day: number}[]} */ (days) : null
}

/**
 * A recurrence rule the reader can walk.
 *
 * @param {string} value An RRULE value.
 * @returns {?IcsRule} Null for a frequency under a day, a part outside ICS_RULE_PARTS, a value
 *     out of its range, or parts that do not go together.
 */
export function icsRule(value) {
  /** @type {Object<string, string>} */
  var parts = Object.create(null)
  var texts = value.toUpperCase().split(";").filter(Boolean)
  for (var i = 0; i < texts.length; i++) {
    var equals = texts[i].indexOf("="), key = texts[i].slice(0, equals)
    if (equals < 0 || ICS_RULE_PARTS.indexOf(key) < 0) return null
    parts[key] = texts[i].slice(equals + 1)
  }
  var interval = "INTERVAL" in parts ? icsNumbers(parts.INTERVAL, 1000, false) : [1]
  var count = "COUNT" in parts ? icsNumbers(parts.COUNT, 1e9, false) : [0]
  var until = "UNTIL" in parts ? icsWall(parts.UNTIL) : null
  var byDay = "BYDAY" in parts ? icsWeekdayList(parts.BYDAY) : []
  var byMonthDay = "BYMONTHDAY" in parts ? icsNumbers(parts.BYMONTHDAY, 31, true) : []
  var byMonth = "BYMONTH" in parts ? icsNumbers(parts.BYMONTH, 12, false) : []
  var bySetPos = "BYSETPOS" in parts ? icsNumbers(parts.BYSETPOS, 366, true) : []
  var weekStart = "WKST" in parts ? ICS_WEEKDAYS.indexOf(parts.WKST) : 1
  var freq = parts.FREQ
  if (ICS_FREQUENCIES.indexOf(freq) < 0 || !interval || !count || ("UNTIL" in parts && !until)) return null
  if (!byDay || !byMonthDay || !byMonth || !bySetPos || weekStart < 0) return null
  var placed = byDay.some(function(d) { return d.n !== 0 })
  if (placed && (freq === "DAILY" || freq === "WEEKLY" || byMonthDay.length > 0)) return null
  // A weekday's place in the whole year is not read; neither is a month day in a week.
  if ((freq === "YEARLY" && byDay.length > 0 && byMonth.length === 0) || (freq === "WEEKLY" && byMonthDay.length > 0)) return null
  return { freq: freq, interval: interval[0], count: count[0], until: until, byDay: byDay, byMonthDay: byMonthDay,
           byMonth: byMonth, bySetPos: bySetPos, weekStart: weekStart }
}

/**
 * The days of one month a monthly or yearly rule gives.
 *
 * @param {IcsRule} rule The rule.
 * @param {number} year The year.
 * @param {number} month The month, 0 for January; past 11 it runs into the next years.
 * @param {number} startDay The start's day of the month, used when the rule names no day.
 * @returns {number[]} Wall midnights.
 */
export function icsMonthDays(rule, year, month, startDay) {
  var first = Date.UTC(year, month, 1), length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  var firstDay = new Date(first).getUTCDay()
  var days = rule.byMonthDay.map(function(n) { return n > 0 ? n : length + n + 1 })
  if (rule.byMonthDay.length === 0) {
    if (rule.byDay.length === 0) days = [startDay]
    else for (var d = 1; d <= length; d++) days.push(d)
  }
  return days.filter(function(n) {
    if (n < 1 || n > length) return false
    return rule.byDay.length === 0 || rule.byDay.some(function(b) {
      var place = b.n > 0 ? Math.floor((n - 1) / 7) + 1 : -Math.floor((length - n) / 7) - 1
      return b.day === (firstDay + n - 1) % 7 && (b.n === 0 || b.n === place)
    })
  }).map(function(n) { return first + (n - 1) * ICS_DAY_MS })
}

/**
 * Whether a day of a daily or weekly rule passes its month, month day and weekday parts.
 *
 * @param {IcsRule} rule The rule.
 * @param {number} day A wall midnight.
 * @returns {boolean}
 */
export function icsDayPasses(rule, day) {
  if (rule.byMonth.length === 0 && rule.byMonthDay.length === 0 && rule.byDay.length === 0) return true
  var date = new Date(day), month = date.getUTCMonth(), n = date.getUTCDate()
  var length = new Date(Date.UTC(date.getUTCFullYear(), month + 1, 0)).getUTCDate()
  if (rule.byMonth.length > 0 && rule.byMonth.indexOf(month + 1) < 0) return false
  if (rule.byMonthDay.length > 0 && rule.byMonthDay.indexOf(n) < 0 && rule.byMonthDay.indexOf(n - length - 1) < 0) return false
  return rule.byDay.length === 0 || rule.byDay.some(function(b) { return b.day === date.getUTCDay() })
}

/**
 * The days one period of a rule gives, BYSETPOS applied.
 *
 * @param {IcsRule} rule The rule.
 * @param {number} start The series' start, wall.
 * @param {number} period Days, weeks, months or years (by `freq`) after the start's.
 * @returns {number[]} Wall midnights, in order.
 */
export function icsPeriodDays(rule, start, period) {
  var day = Math.floor(start / ICS_DAY_MS) * ICS_DAY_MS
  // One day, the common case: nothing to sort, and BYSETPOS can only keep it or not.
  if (rule.freq === "DAILY" && rule.bySetPos.length === 0) {
    var only = day + period * ICS_DAY_MS
    return icsDayPasses(rule, only) ? [only] : []
  }
  var date = new Date(start), year = date.getUTCFullYear(), month = date.getUTCMonth(), n = date.getUTCDate()
  /** @type {number[]} */
  var days = []
  if (rule.freq === "DAILY") {
    days = [day + period * ICS_DAY_MS].filter(function(d) { return icsDayPasses(rule, d) })
  } else if (rule.freq === "WEEKLY") {
    var first = day + (7 * period - (date.getUTCDay() - rule.weekStart + 7) % 7) * ICS_DAY_MS
    var weekdays = rule.byDay.length > 0 ? rule.byDay.map(function(b) { return b.day }) : [date.getUTCDay()]
    days = weekdays.map(function(w) { return first + (w - rule.weekStart + 7) % 7 * ICS_DAY_MS })
      .filter(function(d) { return icsDayPasses(rule, d) })
  } else if (rule.freq === "MONTHLY") {
    var number = new Date(Date.UTC(year, month + period, 1)).getUTCMonth() + 1
    if (rule.byMonth.length === 0 || rule.byMonth.indexOf(number) >= 0) days = icsMonthDays(rule, year, month + period, n)
  } else {
    var months = rule.byMonth.length > 0 ? rule.byMonth.map(function(m) { return m - 1 })
      : rule.byMonthDay.length > 0 ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : [month]
    months.forEach(function(m) { days = days.concat(icsMonthDays(rule, year + period, m, n)) })
  }
  days.sort(function(a, b) { return a - b })
  days = days.filter(function(d, i) { return d !== days[i - 1] })
  if (rule.bySetPos.length === 0) return days
  var picked = rule.bySetPos.map(function(p) { return days[p > 0 ? p - 1 : days.length + p] })
  return days.filter(function(d) { return picked.indexOf(d) >= 0 })
}

/**
 * The first period of a series that can hold a wall time, by calendar arithmetic, so a walk
 * starts beside it instead of at the series' start.
 *
 * @param {IcsRule} rule The rule.
 * @param {number} start The series' start, wall.
 * @param {number} wall The wall time.
 * @returns {number} A multiple of the rule's interval, 0 at least.
 */
export function icsPeriodAt(rule, start, wall) {
  var a = new Date(start), b = new Date(wall)
  var years = b.getUTCFullYear() - a.getUTCFullYear()
  var days = Math.floor(wall / ICS_DAY_MS) - Math.floor(start / ICS_DAY_MS)
  var units = rule.freq === "DAILY" ? days
    : rule.freq === "WEEKLY" ? Math.floor((days + (a.getUTCDay() - rule.weekStart + 7) % 7) / 7)
    : rule.freq === "MONTHLY" ? years * 12 + b.getUTCMonth() - a.getUTCMonth()
    : years
  return Math.max(0, Math.floor(units / rule.interval)) * rule.interval
}

/**
 * The most days one period of a rule looks at: what walking it costs, in steps.
 *
 * @param {IcsRule} rule The rule.
 * @returns {number}
 */
export function icsPeriodCost(rule) {
  if (rule.freq === "DAILY") return 1
  if (rule.freq === "WEEKLY") return Math.max(1, rule.byDay.length)
  var month = rule.byMonthDay.length || (rule.byDay.length > 0 ? 31 : 1)
  if (rule.freq === "MONTHLY") return month
  return month * (rule.byMonth.length || (rule.byMonthDay.length > 0 ? 12 : 1))
}

/**
 * Walks a series period after period, giving each start from the series' own on to `take` until
 * it returns false.
 *
 * @param {IcsRule} rule The rule.
 * @param {number} start The series' start, wall.
 * @param {number} from The period to start at (icsPeriodAt).
 * @param {number} max The most steps to walk.
 * @param {(wall: number) => boolean} take Takes one start, wall.
 * @returns {number} The steps walked, or -1 when `max` stopped the walk.
 */
export function icsWalk(rule, start, from, max, take) {
  var time = start - Math.floor(start / ICS_DAY_MS) * ICS_DAY_MS, cost = icsPeriodCost(rule)
  for (var period = from, steps = cost; steps <= max; period += rule.interval, steps += cost) {
    var days = icsPeriodDays(rule, start, period)
    for (var i = 0; i < days.length; i++)
      if (days[i] + time >= start && !take(days[i] + time)) return steps
  }
  return -1
}

/**
 * The changes of a zone's offset around a year.
 *
 * @param {IcsZone} zone The zone.
 * @param {number} year The year.
 * @returns {{at: number, from: number, to: number}[]} In order; `at` is the instant of each.
 */
export function icsChangesAround(zone, year) {
  /** @type {{at: number, from: number, to: number}[]} */
  var list = []
  zone.changes.forEach(function(change) {
    var onsets = [change.start].concat(change.dates)
    var rule = change.rule
    if (rule) {
      var first = new Date(change.start).getUTCFullYear()
      var last = rule.until ? new Date(rule.until.wall).getUTCFullYear() : year
      var time = change.start - Math.floor(change.start / ICS_DAY_MS) * ICS_DAY_MS
      var until = rule.until ? rule.until.wall : Infinity, interval = rule.interval, startDay = new Date(change.start).getUTCDate()
      // A rule that ended before these years left the offset of its last onsets.
      var around = last < year - 1 ? [last - 1, last] : [year - 1, year]
      around.forEach(function(y) {
        if (!rule || y < first || (y - first) % interval !== 0) return
        icsMonthDays(rule, y, rule.byMonth[0] - 1, startDay).forEach(function(day) {
          if (day + time >= change.start && day + time - change.from <= until) onsets.push(day + time)
        })
      })
    }
    onsets.forEach(function(wall) { list.push({ at: wall - change.from, from: change.from, to: change.to }) })
  })
  return list.sort(function(a, b) { return a.at - b.at })
}

/**
 * The instant of a wall time. In a zone of the file, a time the clock skips moves forward by the
 * gap, and one it shows twice is the first.
 *
 * @param {IcsForm} form The time's form.
 * @param {number} wall The wall time.
 * @returns {number} Epoch milliseconds.
 */
export function icsInstant(form, wall) {
  if (form.kind === "utc") return wall
  if (form.zone) {
    // A window stays within these years, and a time outside them is past or far off: one list
    // serves all of those, so at most 31 lists are made, whatever years the file names.
    var year = Math.min(2050, Math.max(2020, new Date(wall).getUTCFullYear()))
    var list = form.zone.years[year] || (form.zone.years[year] = icsChangesAround(form.zone, year))
    var low = 0, high = list.length
    while (low < high) {
      var middle = (low + high) >> 1
      if (list[middle].at + Math.max(list[middle].from, list[middle].to) <= wall) low = middle + 1
      else high = middle
    }
    return wall - (low > 0 ? list[low - 1].to : list[0].from)
  }
  var d = new Date(wall)
  return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()).getTime()
}

/**
 * A time zone of the file from its STANDARD and DAYLIGHT parts.
 *
 * @param {IcsObservance[]} parts The parts.
 * @returns {?IcsZone} Null when there is none, or one the reader cannot use.
 */
export function icsZone(parts) {
  /** @type {IcsChange[]} */
  var changes = []
  for (var i = 0; i < parts.length; i++) {
    var props = parts[i].props
    var start = icsWall(props.DTSTART || "")
    var from = icsUtcOffset(props.TZOFFSETFROM || ""), to = icsUtcOffset(props.TZOFFSETTO || "")
    var rule = props.RRULE ? icsRule(props.RRULE) : null
    var dates = parts[i].dates.map(icsWall)
    if (!start || isNaN(from) || isNaN(to) || dates.indexOf(null) >= 0) return null
    // A zone changes in one month of the year, which also keeps its onsets cheap to compute.
    if (props.RRULE && (!rule || rule.freq !== "YEARLY" || rule.count !== 0 || rule.byMonth.length !== 1)) return null
    changes.push({ start: start.wall, from: from, to: to, rule: rule,
                   dates: dates.map(function(d) { return d ? d.wall : 0 }) })
  }
  return changes.length > 0 ? { changes: changes, years: Object.create(null) } : null
}

/**
 * A date or date-time property's value as a wall time with its form.
 *
 * @param {string} value The value.
 * @param {string} params The property's parameters.
 * @param {Object<string, IcsZone>} zones The file's zones, by name.
 * @param {IcsForm} unzoned The form of a time with no zone: local, or the series' start's.
 * @returns {?IcsTime} Null for a value that is not a time, or a zone the file does not define.
 */
export function icsTime(value, params, zones, unzoned) {
  var t = icsWall(value)
  if (!t) return null
  if (t.date) return { wall: t.wall, form: { kind: "date" } }
  if (t.utc) return { wall: t.wall, form: { kind: "utc" } }
  var tzid = icsParam(params, "TZID")
  if (!tzid) return { wall: t.wall, form: unzoned }
  return zones[tzid] ? { wall: t.wall, form: { kind: "zone", zone: zones[tzid] } } : null
}

/**
 * A calendar user's address, lowercase.
 *
 * @param {string} value An ATTENDEE or ORGANIZER value.
 * @returns {string}
 */
export function icsAddress(value) {
  return value.trim().replace(/^mailto:/i, "").toLowerCase()
}

/**
 * Whether a VEVENT is marked cancelled.
 *
 * @param {Object<string, IcsProperty>} first The event's kept properties.
 * @returns {boolean}
 */
export function icsCancelled(first) {
  return !!first.STATUS && first.STATUS.value.trim().toUpperCase() === "CANCELLED"
}

/**
 * What every occurrence of an event shares.
 *
 * @param {IcsComponent} event The event.
 * @param {string} name The calendar's name.
 * @param {string} owner The owner's address, or "".
 * @returns {Object<string, *>} Fields of an AgendaEvent.
 */
export function icsFields(event, name, owner) {
  var first = event.first
  var link = LINK_PROPERTIES.filter(function(p) { return first[p] })[0]
  var me = owner ? event.attendees.find(function(a) { return icsAddress(a.value) === owner }) : undefined
  var answer = me ? icsParam(me.params, "PARTSTAT").toUpperCase() : ""
  return {
    title: first.SUMMARY ? icsText(first.SUMMARY.value) : "",
    location: first.LOCATION ? icsText(first.LOCATION.value) : "",
    calendar: name, calendarId: "",
    conference: link ? first[link].value.trim() : "",
    response: hasOwn(ICS_ANSWERS, answer) ? ICS_ANSWERS[answer] : "needsAction",
    organizer: owner !== "" && !!first.ORGANIZER && icsAddress(first.ORGANIZER.value) === owner,
    cancelled: icsCancelled(first)
  }
}

/**
 * The start, end and rule of one VEVENT, before its series' exclusions.
 *
 * @param {IcsComponent} event The event.
 * @param {Object<string, IcsZone>} zones The file's zones.
 * @returns {?IcsItem} Null when it has no readable start, end or rule. Its `uid`, `id` and
 *     `fields` are still empty.
 */
export function icsItem(event, zones) {
  var first = event.first
  var start = first.DTSTART ? icsTime(first.DTSTART.value, first.DTSTART.params, zones, { kind: "local" }) : null
  if (!start) return null
  var allDay = start.form.kind === "date"
  var end = first.DTEND ? icsTime(first.DTEND.value, first.DTEND.params, zones, { kind: "local" }) : null
  if (first.DTEND && !end) return null
  var duration = first.DURATION ? icsDuration(first.DURATION.value) : allDay ? ICS_DAY_MS : 0
  // An all-day event lasts whole days of wall time; any other, the time between its instants.
  var length = !end ? duration : allDay ? end.wall - start.wall : icsInstant(end.form, end.wall) - icsInstant(start.form, start.wall)
  var rule = first.RRULE && !first["RECURRENCE-ID"] ? icsRule(first.RRULE.value) : null
  if (first.RRULE && !first["RECURRENCE-ID"] && !rule) return null
  var untilMs = Infinity, untilWall = Infinity
  if (rule && rule.until) {
    if (rule.until.date) untilWall = rule.until.wall + ICS_DAY_MS
    else untilMs = icsInstant(rule.until.utc ? { kind: "utc" } : start.form, rule.until.wall)
  }
  return { fields: {}, uid: "", id: "", rule: rule, form: start.form, wall: start.wall, length: length > 0 && length <= ICS_MAX_LENGTH_MS ? length : 0,
           untilMs: untilMs, untilWall: untilWall, excluded: Object.create(null), excludedDays: Object.create(null) }
}

/**
 * Marks the occurrences a series skips: those its EXDATE names and those another VEVENT
 * replaces.
 *
 * @param {IcsItem} item The series.
 * @param {IcsProperty[]} times EXDATE and RECURRENCE-ID properties.
 * @param {Object<string, IcsZone>} zones The file's zones.
 * @returns {void}
 */
export function icsExclude(item, times, zones) {
  times.forEach(function(p) {
    // Only EXDATE lists several (counted at scan); a RECURRENCE-ID is one date.
    var values = p.name === "EXDATE" ? p.value.split(",") : [p.value]
    values.forEach(function(value) {
      var t = icsTime(value, p.params, zones, item.form)
      if (!t) return
      if (t.form.kind === "date") item.excludedDays[t.wall] = true
      else item.excluded[icsInstant(t.form, t.wall)] = true
    })
  })
}

/**
 * Walks a series with a COUNT to its last occurrence once, and ends it there.
 *
 * @param {IcsItem} item The series; its `untilMs` is set.
 * @param {number} max The most steps to walk.
 * @returns {number} The steps walked, or -1 past `max`.
 */
export function icsCountOut(item, max) {
  var rule = /** @type {IcsRule} */ (item.rule), left = rule.count, last = item.wall
  var steps = icsWalk(rule, item.wall, 0, max, function(wall) {
    last = wall
    return --left > 0
  })
  if (steps >= 0) item.untilMs = Math.min(item.untilMs, icsInstant(item.form, last))
  return steps
}

/**
 * Reads a calendar text into what can still give an occurrence. The owner is the attendee whose
 * address is the calendar's name, when that name is an address. A series with a rule the reader
 * does not walk, with added dates, with a change to "this and the following" occurrences, or
 * past the steps bounds is not read at all, and counted once.
 *
 * @param {string} text The file's text.
 * @param {number} nowMs Now; what ended more than a day before it is dropped.
 * @returns {{error: "", calendar: IcsCalendar} | {error: AgendaError}}
 */
export function readIcs(text, nowMs) {
  var scanned = icsScan(String(text || ""))
  if (scanned.error !== "") return { error: scanned.error }
  /** @type {Object<string, IcsZone>} */
  var zones = Object.create(null)
  var changes = 0
  scanned.zones.forEach(function(z) {
    z.parts.forEach(function(part) { changes += 1 + part.dates.length })
    var zone = changes <= ICS_MAX_ZONE_CHANGES ? icsZone(z.parts) : null
    if (zone) zones[z.id] = zone
  })
  var name = scanned.name
  var owner = /^[^\s@]+@[^\s@]+$/.test(name) ? name.toLowerCase() : ""
  /** @type {Object<string, boolean>} */
  var skipped = Object.create(null)
  /** @type {Object<string, IcsProperty[]>} */
  var replaced = Object.create(null)
  /** @type {Object<string, boolean>} */
  var cancelled = Object.create(null)
  var unread = 0, total = 0, past = nowMs - ICS_DAY_MS
  var skip = function(/** @type {string} */ uid) {
    if (!skipped[uid]) unread++
    skipped[uid] = true
  }
  // First what other VEVENTs of a series say about it: which occurrences they replace, what
  // leaves it unread, and whether the series is cancelled.
  scanned.events.forEach(function(event) {
    var uid = event.first.UID ? event.first.UID.value : "", id = event.first["RECURRENCE-ID"]
    if (!uid) return
    if (event.added || (id && icsParam(id.params, "RANGE"))) skip(uid)
    if (id) (replaced[uid] || (replaced[uid] = [])).push(id)
    else if (icsCancelled(event.first)) cancelled[uid] = true
  })
  /** @type {IcsItem[]} */
  var items = []
  scanned.events.forEach(function(event) {
    var uid = event.first.UID ? event.first.UID.value : "", id = event.first["RECURRENCE-ID"]
    if (uid && skipped[uid]) return
    var item = uid ? icsItem(event, zones) : null
    if (!item) {
      // A series left unread takes its changed occurrences with it, whichever comes first.
      if (uid && !id && event.first.RRULE) skip(uid)
      else unread++
      return
    }
    item.fields = icsFields(event, name, owner)
    item.uid = uid
    item.id = "file:" + uid
    if (id) {
      var original = icsTime(id.value, id.params, zones, item.form)
      if (!original) { unread++; return }
      item.id += "/" + icsInstant(original.form, original.wall)
      item.fields.recurring = true
      if (cancelled[uid]) item.fields.cancelled = true
    }
    if (item.rule) {
      icsExclude(item, event.exdates, zones)
      // Once: a UID repeated by many series must not cost its changed occurrences for each.
      icsExclude(item, replaced[uid] || [], zones)
      delete replaced[uid]
      if (item.rule.count > 0) {
        var max = Math.min(ICS_MAX_STEPS, ICS_MAX_TOTAL_STEPS - total)
        var steps = icsCountOut(item, max)
        total += steps < 0 ? max : steps
        if (steps < 0) { skip(uid); return }
      }
    }
    var lastStart = item.rule ? Math.min(item.untilMs, item.untilWall) : icsInstant(item.form, item.wall)
    if (lastStart + item.length >= past) items.push(item)
  })
  // A series skipped after a changed occurrence of it was taken: drop that one too.
  var kept = items.filter(function(item) { return !skipped[item.uid] })
  return { error: "", calendar: { name: name, items: kept, unread: unread } }
}

/**
 * One occurrence of an item as an event, when it is in the window: it starts before `toMs` and
 * has not ended at `fromMs`, or starts then or later.
 *
 * @param {IcsItem} item The item.
 * @param {number} wall The occurrence's start, wall.
 * @param {number} startMs The same instant.
 * @param {number} fromMs The window's start.
 * @param {number} toMs The window's end.
 * @returns {?IcsEvent}
 */
export function icsOccurrence(item, wall, startMs, fromMs, toMs) {
  var allDay = item.form.kind === "date"
  var endMs = allDay ? icsInstant(item.form, wall + item.length) : startMs + item.length
  if (startMs >= toMs || (startMs < fromMs && endMs <= fromMs)) return null
  return /** @type {IcsEvent} */ (Object.assign({ recurring: false }, item.fields, {
    eventId: item.rule ? item.id + "/" + startMs : item.id, startMs: startMs, endMs: endMs, allDay: allDay
  }, item.rule ? { recurring: true } : {}))
}

/**
 * The events of a read calendar in a window of time. A series past the steps bounds, or past
 * ICS_MAX_EVENTS occurrences in the window, gives no occurrence, is counted, and leaves the
 * window incomplete.
 *
 * @param {IcsCalendar} calendar From readIcs.
 * @param {number} fromMs The window's start.
 * @param {number} toMs The window's end.
 * @returns {{events: IcsEvent[], unread: number, complete: boolean}} unread counts what the file
 *     holds and the reader did not read.
 */
export function icsWindow(calendar, fromMs, toMs) {
  /** @type {IcsEvent[]} */
  var events = []
  var unread = calendar.unread, total = 0, complete = true
  // Two days cover any offset between wall time and the instant.
  var toWall = toMs + 2 * ICS_DAY_MS
  calendar.items.forEach(function(item) {
    var rule = item.rule
    if (!rule) {
      var one = icsOccurrence(item, item.wall, icsInstant(item.form, item.wall), fromMs, toMs)
      if (one) events.push(one)
      return
    }
    /** @type {IcsEvent[]} */
    var found = []
    var max = Math.min(ICS_MAX_STEPS, ICS_MAX_TOTAL_STEPS - total)
    var from = icsPeriodAt(rule, item.wall, fromMs - item.length - 2 * ICS_DAY_MS)
    var full = false
    var steps = icsWalk(rule, item.wall, from, max, function(wall) {
      if (wall > toWall || wall >= item.untilWall) return false
      var startMs = icsInstant(item.form, wall)
      if (startMs > item.untilMs) return false
      if (item.excluded[startMs] || item.excludedDays[Math.floor(wall / ICS_DAY_MS) * ICS_DAY_MS]) return true
      var occurrence = icsOccurrence(item, wall, startMs, fromMs, toMs)
      if (occurrence) found.push(occurrence)
      full = events.length + found.length > ICS_MAX_EVENTS
      return !full
    })
    total += steps < 0 ? max : steps
    if (steps < 0 || full) { unread++; complete = false }
    else for (var event of found) events.push(event)
  })
  return { events: events, unread: unread, complete: complete }
}
