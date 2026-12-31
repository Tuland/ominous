// What the card says: its headline, time line, countdown, notice, link warning and key hints, and
// the words of the made-up meetings of `test` and `preview`.

import { PHASES } from "../logic/config.mjs"
import { pad2 } from "../logic/dates.mjs"
import { displayHost } from "../logic/links.mjs"
import { hasOwn } from "../logic/values.mjs"
import { isolate, line, list, text } from "./texts.mjs"
/** @import { Notice, NoticeKind } from "../logic/card.mjs" */
/** @import { Lines } from "../logic/config.mjs" */
/** @import { Texts } from "./texts.mjs" */

/**
 * A time as "HH:mm", local.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {number} ms The time, epoch milliseconds.
 * @returns {string} "" for a time a Date cannot hold: a payload can carry any number.
 */
export function clockTime(texts, ms) {
  var d = new Date(ms)
  return isFinite(d.getTime()) ? texts.digits(pad2(d.getHours()) + ":" + pad2(d.getMinutes())) : ""
}

/**
 * A time as "HH:mm" in local time, with the weekday first ("Tue 09:00") when it is not today.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {number} ms The time, epoch milliseconds.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {string}
 */
export function clockLabel(texts, ms, nowMs) {
  var d = new Date(ms)
  return d.toDateString() === new Date(nowMs).toDateString() ? clockTime(texts, ms) : line(texts, texts.weekday(d.getDay()) + " " + clockTime(texts, ms))
}

/**
 * The card's first line: whether the meeting has started, and its calendar.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {boolean} started Whether the meeting has started.
 * @param {string} calendar The calendar's name, or "".
 * @returns {string}
 */
export function headline(texts, started, calendar) {
  return text(texts, started ? "ui.card.headline.started" : "ui.card.headline.before") + (calendar !== "" ? "  \u00b7  " + isolate(texts, calendar) : "")
}

/**
 * The card's title: the meeting's, or a word for one without.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {string} title The meeting's title, "" for none.
 * @returns {string}
 */
export function cardTitle(texts, title) {
  return title !== "" ? title : text(texts, "ui.card.untitled")
}

/**
 * The line under the title: from when to when, and where.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {number} startMs Meeting start, epoch milliseconds.
 * @param {number} endMs Meeting end, epoch milliseconds, or 0 when unknown.
 * @param {string} location The place, or "".
 * @returns {string}
 */
export function timeLine(texts, startMs, endMs, location) {
  return line(texts, clockTime(texts, startMs) + (endMs > 0 ? " \u2013 " + clockTime(texts, endMs) : "") + (location !== "" ? "   " + isolate(texts, location) : ""))
}

/**
 * The countdown text: "in 0:42", "now", "started 1:05 ago". Minutes are not capped at 59
 * because the lead time can be up to an hour.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {number} startMs Meeting start, epoch milliseconds.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {string}
 */
export function countdown(texts, startMs, nowMs) {
  var diff = Math.round((Number(startMs) - nowMs) / 1000)
  if (diff === 0) return text(texts, "ui.card.countdown.now")
  var abs = Math.abs(diff)
  return text(texts, diff > 0 ? "ui.card.countdown.before" : "ui.card.countdown.started", [texts.digits(Math.floor(abs / 60) + ":" + pad2(abs % 60))])
}

/**
 * A countdown text with the same letters the card shows in this part of the meeting, for
 * measuring how far its ink reaches below the line: "in 0:01" before the start, "started 0:01
 * ago" after it. Taken from the phase, not from the live text, so the layout changes in the same
 * instant as the phase, not a second later when "now" turns into "started 0:01 ago".
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {boolean} started Whether the meeting has started (the angry phase).
 * @returns {string}
 */
export function countdownSample(texts, started) {
  return countdown(texts, 0, started ? 1000 : -1000)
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
 * @type {Record<NoticeKind, (texts: Texts, n: Notice, nowMs: number) => string>}
 */
export var NOTICES = {
  changed: function(texts, n) {
    return text(texts, "ui.card.notice.changed", [list(texts, n.fields.map(function(f) {
      return text(texts, NOTICE_FIELD_TEXTS[/** @type {keyof typeof NOTICE_FIELD_TEXTS} */ (f)])
    }))])
  },
  moved: function(texts, n, nowMs) { return text(texts, "ui.card.notice.moved", [clockLabel(texts, n.movedToMs, nowMs)]) },
  removed: function(texts) { return text(texts, "ui.card.notice.removed") },
  cancelled: function(texts) { return text(texts, "ui.card.notice.cancelled") },
  declined: function(texts) { return text(texts, "ui.card.notice.declined") },
  quiet: function(texts) { return text(texts, "ui.card.notice.quiet") }
}

/**
 * The note line on the card, built only from a fixed vocabulary, field names and a time: no
 * text from the calendar or from the payload's sender.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {?Notice} notice The normalized notice, or null.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {number} closesAtMs When the card closes by itself, or 0.
 * @returns {string} "" without a notice, or for a kind NOTICES lacks.
 */
export function noticeText(texts, notice, nowMs, closesAtMs) {
  if (!notice || typeof notice.kind !== "string" || !hasOwn(NOTICES, notice.kind)) return ""
  var said = NOTICES[notice.kind](texts, notice, nowMs)
  return closesAtMs > 0 ? text(texts, "ui.card.notice.closing", [said, Math.max(0, Math.ceil((closesAtMs - nowMs) / 1000))]) : said
}

/**
 * The line over the buttons that warns about a link Ominous does not recognize. It never names the
 * host, which is on the Join button.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {{host: string, recognized: boolean}} target The link, as joinTarget gives it.
 * @returns {string} "" without a link or for a recognized one.
 */
export function linkWarning(texts, target) {
  if (target.host === "" || target.recognized) return ""
  return text(texts, displayHost(target.host) === target.host ? "ui.card.link.unknown" : "ui.card.link.lookalike")
}

/**
 * The line of keys under the buttons. Set aside, the card has no keyboard: a keyboard glyph
 * (nf-md-keyboard, U+F030C, drawn by the Nerd Font like the shell's own icons) says so.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {{aside: boolean, hasLink: boolean, canMove: boolean}} card Whether the card is set
 *     aside, has a link to join, and can move to another monitor.
 * @returns {string}
 */
export function keyHints(texts, card) {
  if (card.aside) return line(texts, "\udb80\udf0c  " + text(texts, "ui.card.aside.keyboardFree"))
  /** @param {string} key @param {string} does The key of its text. */
  var hint = function(key, does) { return isolate(texts, key) + "  " + isolate(texts, text(texts, does)) }
  var hints = [hint(text(texts, "ui.card.key.enter"), "ui.card.hint.confirm"), hint(text(texts, "ui.card.key.escape"), "ui.card.hint.dismiss"),
               hint("M", "ui.card.hint.mode")]
  if (card.hasLink) hints.unshift(hint("\u2190 \u2192", "ui.card.hint.choose"))
  if (card.canMove) hints.push(hint("N", "ui.card.hint.nextMonitor"))
  return line(texts, hints.join("    "))
}

/**
 * The built-in lines of a character (Logic.withCaptions).
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {string} name A theme's name.
 * @returns {Lines} Only the phases that have a line: none for a theme of the user's own.
 */
export function characterLines(texts, name) {
  /** @type {Lines} */
  var lines = {}
  PHASES.forEach(function(p) {
    var said = texts.find("theme." + name + "." + p)
    if (said !== "") lines[p] = said
  })
  return lines
}

/**
 * The words of the made-up meeting of `test` (testPayload).
 *
 * @param {Texts} texts The texts in the language in use.
 * @returns {{title: string, location: string, calendar: string}}
 */
export function testMeeting(texts) {
  return { title: text(texts, "ui.card.test.title"), location: text(texts, "ui.card.test.place"), calendar: text(texts, "ui.card.test.calendar") }
}

/**
 * The words of the made-up meeting of `preview` (previewPayload), when no title is given.
 *
 * @param {Texts} texts The texts in the language in use.
 * @returns {{title: string, location: string, calendar: string}}
 */
export function previewMeeting(texts) {
  return { title: text(texts, "ui.card.test.previewTitle"), location: text(texts, "ui.card.test.place"), calendar: text(texts, "ui.card.test.previewCalendar") }
}
