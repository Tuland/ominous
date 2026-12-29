// What the card says: its headline, time line, countdown, notice, link warning and key hints, and
// the words of the made-up meetings of `test` and `preview`.

import { pad2 } from "../logic/dates.mjs"
import { displayHost } from "../logic/links.mjs"
import { hasOwn } from "../logic/values.mjs"
import { text } from "./texts.mjs"
/** @import { Notice, NoticeKind } from "../logic/card.mjs" */

export var WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

/**
 * A time as "HH:mm", local.
 *
 * @param {number} ms The time, epoch milliseconds.
 * @returns {string} "" for a time a Date cannot hold: a payload can carry any number.
 */
export function clockTime(ms) {
  var d = new Date(ms)
  return isFinite(d.getTime()) ? pad2(d.getHours()) + ":" + pad2(d.getMinutes()) : ""
}

/**
 * A time as "HH:mm" in local time, with the weekday first ("Tue 09:00") when it is not today.
 *
 * @param {number} ms The time, epoch milliseconds.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {string}
 */
export function clockLabel(ms, nowMs) {
  var d = new Date(ms)
  return d.toDateString() === new Date(nowMs).toDateString() ? clockTime(ms) : WEEKDAYS[d.getDay()] + " " + clockTime(ms)
}

/**
 * The card's first line: whether the meeting has started, and its calendar.
 *
 * @param {boolean} started Whether the meeting has started.
 * @param {string} calendar The calendar's name, or "".
 * @returns {string}
 */
export function headline(started, calendar) {
  return text(started ? "ui.card.headline.started" : "ui.card.headline.before") + (calendar !== "" ? "  \u00b7  " + calendar : "")
}

/**
 * The card's title: the meeting's, or a word for one without.
 *
 * @param {string} title The meeting's title, "" for none.
 * @returns {string}
 */
export function cardTitle(title) {
  return title !== "" ? title : text("ui.card.untitled")
}

/**
 * The line under the title: from when to when, and where.
 *
 * @param {number} startMs Meeting start, epoch milliseconds.
 * @param {number} endMs Meeting end, epoch milliseconds, or 0 when unknown.
 * @param {string} location The place, or "".
 * @returns {string}
 */
export function timeLine(startMs, endMs, location) {
  return clockTime(startMs) + (endMs > 0 ? " \u2013 " + clockTime(endMs) : "") + (location !== "" ? "   " + location : "")
}

/**
 * The countdown text: "in 0:42", "now", "started 1:05 ago". Minutes are not capped at 59
 * because the lead time can be up to an hour.
 *
 * @param {number} startMs Meeting start, epoch milliseconds.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {string}
 */
export function countdown(startMs, nowMs) {
  var diff = Math.round((Number(startMs) - nowMs) / 1000)
  if (diff === 0) return text("ui.card.countdown.now")
  var abs = Math.abs(diff)
  return text(diff > 0 ? "ui.card.countdown.before" : "ui.card.countdown.started", [Math.floor(abs / 60) + ":" + pad2(abs % 60)])
}

/**
 * A countdown text with the same letters the card shows in this part of the meeting, for
 * measuring how far its ink reaches below the line: "in 0:01" before the start, "started 0:01
 * ago" after it. Taken from the phase, not from the live text, so the layout changes in the same
 * instant as the phase, not a second later when "now" turns into "started 0:01 ago".
 *
 * @param {boolean} started Whether the meeting has started (the angry phase).
 * @returns {string}
 */
export function countdownSample(started) {
  return countdown(0, started ? 1000 : -1000)
}

/** The word of each card field a "changed" note names, by its id in NOTICE_FIELDS (a test ties them). */
export var NOTICE_FIELD_TEXTS = {
  title: "ui.card.field.title",
  end: "ui.card.field.end",
  place: "ui.card.field.place",
  calendar: "ui.card.field.calendar",
  link: "ui.card.field.link"
}

/**
 * The card line of each kind of notice (NOTICE_KINDS), before the closing countdown: only a fixed
 * vocabulary, field names and a time, never text from the calendar or from the payload's sender.
 * Read only by own keys (noticeText), so `__proto__` or `toString` is no kind.
 *
 * @type {Record<NoticeKind, (n: Notice, nowMs: number) => string>}
 */
export var NOTICES = {
  changed: function(n) {
    return text("ui.card.notice.changed", [n.fields.map(function(f) {
      return text(NOTICE_FIELD_TEXTS[/** @type {keyof typeof NOTICE_FIELD_TEXTS} */ (f)])
    }).join(", ")])
  },
  moved: function(n, nowMs) { return text("ui.card.notice.moved", [clockLabel(n.movedToMs, nowMs)]) },
  removed: function() { return text("ui.card.notice.removed") },
  cancelled: function() { return text("ui.card.notice.cancelled") },
  declined: function() { return text("ui.card.notice.declined") },
  quiet: function() { return text("ui.card.notice.quiet") }
}

/**
 * The note line on the card, built only from a fixed vocabulary, field names and a time: no
 * text from the calendar or from the payload's sender.
 *
 * @param {?Notice} notice The normalized notice, or null.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {number} closesAtMs When the card closes by itself, or 0.
 * @returns {string} "" without a notice, or for a kind NOTICES lacks.
 */
export function noticeText(notice, nowMs, closesAtMs) {
  if (!notice || typeof notice.kind !== "string" || !hasOwn(NOTICES, notice.kind)) return ""
  var line = NOTICES[notice.kind](notice, nowMs)
  return closesAtMs > 0 ? text("ui.card.notice.closing", [line, Math.max(0, Math.ceil((closesAtMs - nowMs) / 1000))]) : line
}

/**
 * The line over the buttons that warns about a link Ominous does not recognize. It never names the
 * host, which is on the Join button.
 *
 * @param {{host: string, recognized: boolean}} target The link, as joinTarget gives it.
 * @returns {string} "" without a link or for a recognized one.
 */
export function linkWarning(target) {
  if (target.host === "" || target.recognized) return ""
  return text(displayHost(target.host) === target.host ? "ui.card.link.unknown" : "ui.card.link.lookalike")
}

/**
 * The line of keys under the buttons. Set aside, the card has no keyboard: a keyboard glyph
 * (nf-md-keyboard, U+F030C, drawn by the Nerd Font like the shell's own icons) says so.
 *
 * @param {{aside: boolean, hasLink: boolean, canMove: boolean}} card Whether the card is set
 *     aside, has a link to join, and can move to another monitor.
 * @returns {string}
 */
export function keyHints(card) {
  if (card.aside) return "\udb80\udf0c  " + text("ui.card.aside.keyboardFree")
  var hints = [text("ui.card.key.enter") + "  " + text("ui.card.hint.confirm"),
               text("ui.card.key.escape") + "  " + text("ui.card.hint.dismiss"), "M  " + text("ui.card.hint.mode")]
  if (card.hasLink) hints.unshift("\u2190 \u2192  " + text("ui.card.hint.choose"))
  if (card.canMove) hints.push("N  " + text("ui.card.hint.nextMonitor"))
  return hints.join("    ")
}

/**
 * The words of the made-up meeting of `test` (testPayload).
 *
 * @returns {{title: string, location: string, calendar: string}}
 */
export function testMeeting() {
  return { title: text("ui.card.test.title"), location: text("ui.card.test.place"), calendar: text("ui.card.test.calendar") }
}

/**
 * The words of the made-up meeting of `preview` (previewPayload), when no title is given.
 *
 * @returns {{title: string, location: string, calendar: string}}
 */
export function previewMeeting() {
  return { title: text("ui.card.test.previewTitle"), location: text("ui.card.test.place"), calendar: text("ui.card.test.previewCalendar") }
}
