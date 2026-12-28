// The open card: following its meeting after a refresh, the hold, the timing of its phases,
// its notices and their lines, its keys and the screen it opens on.

import { alertRefusal, eventKey } from "./agenda.mjs"
import { eventPayload } from "./payloads.mjs"
import { hasOwn, isDateMs, pad2, valuesByName } from "./values.mjs"
/** @import { AgendaEvent, AgendaSourceName } from "./agenda.mjs" */
/** @import { Config } from "./config.mjs" */
/** @import { Phase, PhaseLook } from "./themes.mjs" */

// ---------------------------------------------------------------- The open card
// After each refresh, the agenda card on screen follows its meeting: see followShown.

// fullTenseIntro never moves tense for an intro longer than this.
export var MAX_STRETCH_INTRO_MS = 15000
// With fullTenseIntro, a relaxed phase shorter than this is skipped: the card opens in tense.
export var MIN_RELAXED_MS = 1000

// How long a card that follows a removed, cancelled, declined, quiet or moved meeting stays before
// closing.
export var CLOSING_SECONDS = 15
// The longest any wait for new alerts lasts: a hold (the `hold` command) or a closing card's
// countdown (normalizeNotice). A wait further away than this counts as over, so a
// wall clock stepped back cannot stretch it.
export var HOLD_MAX_SECONDS = 60
// The card fields a "changed" note can name, in the order it names them, with the payload key
// each one stands for.
export var NOTICE_FIELDS = [["title", "title"], ["end", "endMs"], ["place", "location"], ["calendar", "calendar"], ["link", "url"]]
/**
 * Each kind of notice, and the card line it shows (before the closing countdown): only a fixed
 * vocabulary, field names and a time, never text from the calendar or from the payload's sender.
 * Read only by own keys (NOTICE_KINDS, noticeText), so `__proto__` or `toString` is no kind.
 *
 * @type {Object<string, (n: Notice, nowMs: number) => string>}
 */
export var NOTICES = {
  changed: function(n) { return "Changed in your calendar: " + n.fields.join(", ") },
  moved: function(n, nowMs) { return "Moved to " + clockLabel(n.movedToMs, nowMs) },
  removed: function() { return "Removed from your calendar" },
  cancelled: function() { return "Cancelled in your calendar" },
  declined: function() { return "Declined in your calendar" },
  quiet: function() { return "Quiet in OmaCal" }
}
export var NOTICE_KINDS = Object.keys(NOTICES)
/**
 * The notice kinds of a card that counts down to close (closingFollow): every kind of NOTICES
 * but "changed". A test ties the two lists.
 */
export var CLOSING_KINDS = /** @type {const} */ (["moved", "removed", "cancelled", "declined", "quiet"])
/** What the card on screen does after a refresh: Follow.action. */
export var FOLLOW_ACTIONS = /** @type {const} */ (["keep", "forget", "close", "update"])
export var FOLLOW_ACTION = valuesByName(FOLLOW_ACTIONS)
export var WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

/**
 * @typedef {Object} ScreenInfo  A screen the shell lists: its name, position and logical size.
 * @property {string} name The connector name, e.g. "eDP-1", or "FALLBACK" for the placeholder.
 * @property {number} [x] Left edge in the compositor's layout; may be negative.
 * @property {number} [y] Top edge in the compositor's layout; may be negative.
 * @property {number} width Logical width.
 * @property {number} height Logical height.
 */

/**
 * @typedef {"changed"|"moved"|"removed"|"cancelled"|"declined"|"quiet"} NoticeKind
 */

/**
 * @typedef {typeof CLOSING_KINDS[number]} ClosingKind
 */

/**
 * @typedef {typeof FOLLOW_ACTIONS[number]} FollowAction
 */

/**
 * @typedef {Object} Notice  A note on the card about a change in the calendar (normalizeNotice).
 * @property {NoticeKind} kind
 * @property {string[]} fields  For "changed": the names of the changed card fields, in order.
 * @property {number} closeInSeconds  Seconds until the card closes by itself, or 0 for never.
 * @property {number} movedToMs  For "moved": the new start, epoch milliseconds; else 0.
 */

/**
 * @typedef {Object} Shown  What the service remembers of the agenda card it opened.
 * @property {string} key  eventKey of its event.
 * @property {?string} eventId  The event's id as a string, or null when it has no valid one.
 * @property {boolean} single  Whether the event is known not to recur (`recurring === false`).
 * @property {Object<string, *>} fields  eventPayload of its event: what the card shows.
 * @property {Config} cfg  The config when the card first opened: alertability is judged with it.
 * @property {AgendaSourceName} source  The source of its event.
 */

/**
 * @typedef {Object} Follow  What to do with the open card after a refresh (followShown).
 * @property {FollowAction} action
 * @property {Object<string, *>} [payload]  For "update": the meeting part of the payload, with its notice.
 * @property {?Shown} [next]  For "update": what to remember once the summon succeeds.
 */

/**
 * An event's id as a string, or null when it has none a match can rely on.
 *
 * @param {*} id The event's `eventId`.
 * @returns {?string}
 */
export function validEventId(id) {
  if (typeof id === "number" && isFinite(id)) return String(id)
  if (typeof id === "string" && id !== "") return id
  return null
}

/**
 * What the service remembers of an agenda card once its summon succeeds.
 *
 * @param {AgendaEvent} ev The card's event.
 * @param {Config} cfg The config to judge alertability with: the one in use when the card first opened.
 * @returns {Shown}
 */
export function shownFor(ev, cfg) {
  return { key: eventKey(ev), eventId: validEventId(ev.eventId), single: ev.recurring === false, fields: eventPayload(ev), cfg: cfg,
           source: ev.source }
}

/**
 * The names of the card fields that differ between two meeting payloads, in NOTICE_FIELDS order.
 *
 * @param {Object<string, *>} a One payload's meeting part.
 * @param {Object<string, *>} b The other's.
 * @returns {string[]}
 */
export function changedFields(a, b) {
  return NOTICE_FIELDS.filter(function(f) { return a[f[1]] !== b[f[1]] }).map(function(f) { return f[0] })
}

/**
 * Why a meeting that no longer alerts closes its card, from alertRefusal: a refusal that
 * CLOSING_KINDS names ("cancelled", "declined", "quiet", in ALERT_RULES order) names itself, any
 * other reads as removed; "" for a meeting that still alerts.
 *
 * @param {AgendaEvent} ev The meeting as the new agenda holds it.
 * @param {Config} cfg The config the card opened with.
 * @returns {ClosingKind | ""} A closing kind, or "".
 */
export function closingKind(ev, cfg) {
  var refusal = alertRefusal(ev, cfg)
  if (refusal === "") return ""
  var named = CLOSING_KINDS.filter(function(k) { return k === refusal })[0]
  return named || "removed"
}

/**
 * The card that says the meeting is gone, cancelled, declined, quiet or moved: the values the user has been
 * reading, no link, and a note that closes the card after CLOSING_SECONDS.
 *
 * @param {Shown} shown The card on screen.
 * @param {ClosingKind} kind The closing kind.
 * @param {number} movedToMs For "moved", the new start; else 0.
 * @returns {Follow}
 */
export function closingFollow(shown, kind, movedToMs) {
  /** @type {Object<string, *>} */
  var payload = Object.assign({}, shown.fields)
  payload.url = ""
  /** @type {Object<string, *>} */
  var notice = { kind: kind, closeInSeconds: CLOSING_SECONDS }
  if (kind === "moved") notice.movedToMs = movedToMs
  payload.notice = notice
  return { action: "update", payload: payload, next: null }
}

/**
 * What the calendar did to the meeting of the card on screen, without asking whether the card
 * is still open. The rules apply in order; the first that matches wins.
 *
 * @param {Shown} shown The card on screen.
 * @param {AgendaEvent[]} events The new agenda.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {Follow}
 */
export function calendarFollow(shown, events, nowMs) {
  var list = (events || []).filter(function(e) { return e && typeof e === "object" })
  var same = null
  for (var i = 0; i < list.length && !same; i++)
    if (eventKey(list[i]) === shown.key) same = list[i]
  if (same) {
    var kind = closingKind(same, shown.cfg)
    if (kind !== "") return closingFollow(shown, kind, 0)
    if (isOver(Number(same.endMs) || 0, nowMs)) return { action: "close" }
    /** @type {Object<string, *>} */
    var fields = eventPayload(same)
    var changed = changedFields(shown.fields, fields)
    if (changed.length === 0) return { action: "keep" }
    // Without an id, the key alone could belong to another event at the same start.
    if (shown.eventId === null) return closingFollow(shown, "removed", 0)
    fields.notice = { kind: "changed", fields: changed }
    return { action: "update", payload: fields, next: shownFor(same, shown.cfg) }
  }
  // Another start for the same meeting. Only `recurring === false`, for the card's event and the
  // candidate, counts: OmaCal does not say whether the occurrences of a series share an id, and a
  // cancelled one must not read as moved. A start a Date cannot hold is never a candidate.
  var old = Number(shown.fields.startMs)
  /** @type {?AgendaEvent} */
  var best = null
  for (var j = 0; j < list.length && shown.eventId !== null && shown.single; j++) {
    var e = list[j], start = Number(e.startMs)
    if (validEventId(e.eventId) !== shown.eventId || e.recurring !== false || start === old) continue
    if (!isDateMs(start)) continue
    if (!best || Math.abs(Number(e.startMs) - old) < Math.abs(Number(best.startMs) - old)) best = e
  }
  if (!best) return closingFollow(shown, "removed", 0)
  var bestKind = closingKind(best, shown.cfg)
  return bestKind === "" ? closingFollow(shown, "moved", Number(best.startMs)) : closingFollow(shown, bestKind, 0)
}

/**
 * What to do, after a refresh, with the agenda card on screen. "keep" leaves it; "forget" drops
 * what is remembered (the card was dismissed or closed); "close" hides it (its meeting is over,
 * or the shell cannot say whether it is open); "update" summons `payload` and remembers `next`.
 *
 * While alerts are held (the `hold` command), the card is left as it is: only "forget" or
 * "keep"; the service follows it once more when the hold ends. A card of another source than the
 * agenda's is forgotten as it is: its ids mean nothing there. An incomplete agenda (a series of
 * the calendar file past its bounds) keeps the card: a missing meeting may only be unread.
 *
 * @param {?Shown} shown The card the service opened from the agenda, or null.
 * @param {?boolean} isOpen Whether the card is on screen; null when the shell cannot tell.
 * @param {AgendaEvent[]} events The new agenda.
 * @param {{source: (AgendaSourceName | ""), complete: boolean}} agenda Where `events` come from, and
 *     whether they are all of them.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {boolean=} held Whether alerts are held (default no).
 * @returns {Follow}
 */
export function followShown(shown, isOpen, events, agenda, nowMs, held) {
  if (!shown) return { action: "keep" }
  if (isOpen === false) return { action: "forget" }
  if (held === true) return { action: "keep" }
  if (shown.source !== agenda.source) return { action: "forget" }
  if (!agenda.complete) return { action: "keep" }
  var r = calendarFollow(shown, events, nowMs)
  // Unknown: never leave old values on screen, never reopen a card the user dismissed.
  return isOpen !== true && r.action !== "keep" ? { action: "close" } : r
}

/**
 * When the countdown of a card the service just summoned ends: `nowMs` plus the payload's
 * `notice.closeInSeconds`, or 0 when the card has no countdown. Read after every summon that
 * succeeded, so any other card (an alert, a test, a preview, a changed meeting) clears it.
 *
 * @param {Object<string, *>} payload The payload the shell accepted.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {number} Epoch milliseconds, or 0.
 */
export function closingUntil(payload, nowMs) {
  var n = payload && payload.notice
  var s = n && typeof n === "object" ? Number(n.closeInSeconds) : 0
  return s > 0 ? nowMs + s * 1000 : 0
}

/**
 * Whether new alerts wait: until a closing card's countdown ends or the card is gone (so its
 * note can be read), or until a hold (the `hold` command, with `isOpen` null) ends. Nothing is
 * claimed while they wait, so a due meeting alerts right after. With `isOpen` null only the
 * time counts. A wait more than HOLD_MAX_SECONDS away counts as over: the bound if the wall
 * clock steps back.
 *
 * @param {number} closingUntilMs From closingUntil; 0 when no countdown is on.
 * @param {?boolean} isOpen Whether the card is on screen; null when the shell cannot tell.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {boolean}
 */
export function holdsAlerts(closingUntilMs, isOpen, nowMs) {
  return nowMs < closingUntilMs && closingUntilMs - nowMs <= HOLD_MAX_SECONDS * 1000 && isOpen !== false
}

/**
 * Reads the `hold` command: whole seconds from 0 to HOLD_MAX_SECONDS, digits only. 0 ends the
 * hold.
 *
 * @param {string} arg The argument, as typed.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {{untilMs: number, message: string}|{error: string}} When the hold ends (0 for none)
 *     and what to print, or why the argument is refused.
 */
export function holdCommand(arg, nowMs) {
  var t = String(arg === undefined || arg === null ? "" : arg).trim()
  var s = /^[0-9]{1,3}$/.test(t) ? Number(t) : NaN
  if (!(s >= 0 && s <= HOLD_MAX_SECONDS)) return { error: "hold takes whole seconds from 0 to " + HOLD_MAX_SECONDS + " (0 ends the hold)" }
  return s === 0 ? { untilMs: 0, message: "hold ended" } : { untilMs: nowMs + s * 1000, message: "ok" }
}

/**
 * The whole seconds left in a hold, rounded up; 0 when it is over or, after a clock step back,
 * further away than HOLD_MAX_SECONDS (the same bound as holdsAlerts).
 *
 * @param {number} untilMs When the hold ends, epoch milliseconds; 0 for none.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {number}
 */
export function holdLeft(untilMs, nowMs) {
  return holdsAlerts(untilMs, null, nowMs) ? Math.ceil((untilMs - nowMs) / 1000) : 0
}

// ---------------------------------------------------------------- Timing on the card

/**
 * Which phase the card is in: "relaxed" until `tenseSeconds` before the start, "tense" until
 * the start, "angry" from then on. A missing start never leaves "relaxed".
 *
 * @param {number} startMs Meeting start, epoch milliseconds.
 * @param {number} nowMs The moment to classify, epoch milliseconds.
 * @param {number} tenseSeconds How long before the start the card turns tense.
 * @returns {Phase}
 */
export function phase(startMs, nowMs, tenseSeconds) {
  var start = Number(startMs)
  if (!(start > 0)) return "relaxed"
  if (nowMs >= start) return "angry"
  return nowMs >= start - tenseSeconds * 1000 ? "tense" : "relaxed"
}

/**
 * How long a tense phase's intro lasts: the frames before `loopFrom`, times the frame interval.
 *
 * @param {?PhaseLook} spec The tense phase of a normalized theme, or null.
 * @returns {number} Milliseconds; 0 without frames or with `loopFrom` 0.
 */
export function tenseIntroMs(spec) {
  if (!spec || !spec.frames || spec.frames.length === 0 || !(spec.loopFrom > 0)) return 0
  return spec.loopFrom * spec.frameMs
}

/**
 * The effective tense threshold. Without `fullTenseIntro` it is `tenseSeconds`. With it, tense
 * starts early enough for the whole intro, never before the card opened, and a relaxed phase
 * that would be left under MIN_RELAXED_MS is skipped (the card opens in tense). An intro over
 * MAX_STRETCH_INTRO_MS is never stretched for, nor is a card that opens at or after the start;
 * `tenseSeconds` 0 keeps tense off.
 *
 * @param {number} tenseSeconds The configured threshold.
 * @param {boolean} fullTenseIntro Whether tense may start earlier for its intro.
 * @param {number} introMs The tense intro (tenseIntroMs).
 * @param {number} windowMs From the card's opening to the start.
 * @returns {number} Milliseconds before the start.
 */
export function tenseThresholdMs(tenseSeconds, fullTenseIntro, introMs, windowMs) {
  var configured = tenseSeconds * 1000
  if (tenseSeconds === 0) return 0
  if (fullTenseIntro !== true || !(introMs > 0) || introMs > MAX_STRETCH_INTRO_MS) return configured
  // A card that opens at or after the start has no time to stretch into.
  if (!(windowMs > 0)) return configured
  var threshold = Math.min(windowMs, Math.max(configured, introMs))
  return windowMs - threshold < MIN_RELAXED_MS ? windowMs : threshold
}

/**
 * The time tense has for its intro: from the threshold to the start, or from the sprite's last
 * restart if that came later. A restart older than the boundary (a clock entry) gives the
 * scheduled window, whatever tick noticed it; an arrival, a mode switch or new art inside tense
 * gives the real time left.
 *
 * @param {number} startMs Meeting start, epoch milliseconds.
 * @param {number} thresholdMs The effective tense threshold.
 * @param {number} restartMs When the sprite last restarted for a reason other than the phase.
 * @returns {number} Milliseconds; NaN when restartMs is not a number.
 */
export function tenseWindowMs(startMs, thresholdMs, restartMs) {
  return startMs - Math.max(startMs - thresholdMs, restartMs)
}

/**
 * The frame tense starts on: the first when the intro fits the window, else `loopFrom`, so the
 * intro plays whole or not at all.
 *
 * @param {?PhaseLook} spec The tense phase of a normalized theme, or null.
 * @param {number} windowMs The time tense has (tenseWindowMs).
 * @returns {number}
 */
export function tenseStartFrame(spec, windowMs) {
  var intro = tenseIntroMs(spec)
  return intro === 0 || windowMs >= intro ? 0 : /** @type {PhaseLook} */ (spec).loopFrom
}

/**
 * The threshold after a mode switch: the new theme's only while the card is relaxed, only
 * earlier than the current one, and only when the new intro fits the time left; never later.
 *
 * @param {Phase} phase The card's phase at the switch.
 * @param {number} currentMs The threshold in use.
 * @param {number} candidateMs tenseThresholdMs with the new theme and the time left.
 * @param {number} introMs The new theme's tense intro.
 * @param {number} timeLeftMs From the switch to the start.
 * @returns {number}
 */
export function latchedTenseThresholdMs(phase, currentMs, candidateMs, introMs, timeLeftMs) {
  return phase === "relaxed" && candidateMs > currentMs && introMs <= timeLeftMs ? candidateMs : currentMs
}

/**
 * Whether a payload makes a new card, which latches its tense threshold, restarts its sprite and
 * may jolt: any payload on a closed card, and one without a notice (an alert, a test, a preview)
 * even over an open card. A notice only updates the card on screen (Service follows its meeting).
 *
 * @param {boolean} wasOpen Whether the card was already open.
 * @param {?Object} notice The payload's notice (normalizePayload), or null.
 * @returns {boolean}
 */
export function isNewCard(wasOpen, notice) {
  return wasOpen !== true || !notice
}

/**
 * The progress line's fill: before the start the share of the lead time already elapsed,
 * after it the share of the meeting already gone. No end time or no lead = full.
 *
 * @param {number} startMs Meeting start, epoch milliseconds.
 * @param {number} endMs Meeting end, epoch milliseconds, or 0.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {number} leadSeconds How long before the start the card appears.
 * @returns {number} 0..1.
 */
export function progress(startMs, endMs, nowMs, leadSeconds) {
  var start = Number(startMs), end = Number(endMs), lead = leadSeconds * 1000
  var f
  if (nowMs < start) f = lead > 0 ? 1 - (start - nowMs) / lead : 1
  else f = end > start ? (nowMs - start) / (end - start) : 1
  return isFinite(f) ? Math.min(1, Math.max(0, f)) : 0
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
  if (diff === 0) return "now"
  var abs = Math.abs(diff)
  var text = Math.floor(abs / 60) + ":" + pad2(abs % 60)
  return diff > 0 ? "in " + text : "started " + text + " ago"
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

/**
 * The part of a line's descent that its ink does not use, in whole pixels: the room under a
 * text that the next line can take. The ink reaches `inkBelow` pixels below the baseline (0 or
 * less when nothing hangs below it).
 *
 * @param {number} descent The font's descent, in pixels.
 * @param {number} inkBelow How far the ink reaches below the baseline, in pixels.
 * @returns {number} At least 0.
 */
export function unusedDescent(descent, inkBelow) {
  return Math.max(0, Math.floor(descent - Math.max(0, inkBelow)))
}

/**
 * Whether the meeting is over, so the card closes by itself.
 *
 * @param {number} endMs Meeting end, epoch milliseconds, or 0 when unknown.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {boolean}
 */
export function isOver(endMs, nowMs) {
  return endMs > 0 && nowMs >= endMs
}

/**
 * Whether the card closes by itself now: at the meeting's end, or when its note's countdown
 * runs out, whichever comes first.
 *
 * @param {number} endMs Meeting end, epoch milliseconds, or 0 when unknown.
 * @param {number} closesAtMs When the note's countdown ends, or 0 for none.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {boolean}
 */
export function shouldClose(endMs, closesAtMs, nowMs) {
  return isOver(endMs, nowMs) || (closesAtMs > 0 && nowMs >= closesAtMs)
}

/**
 * A time as the card shows it, "HH:mm" in local time, with the weekday first ("Tue 09:00")
 * when it is not today.
 *
 * @param {number} ms The time, epoch milliseconds.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {string}
 */
export function clockLabel(ms, nowMs) {
  var d = new Date(ms), today = new Date(nowMs)
  var hhmm = pad2(d.getHours()) + ":" + pad2(d.getMinutes())
  return d.toDateString() === today.toDateString() ? hhmm : WEEKDAYS[d.getDay()] + " " + hhmm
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
  var text = NOTICES[notice.kind](notice, nowMs)
  if (closesAtMs > 0) text += " - closing in " + Math.max(0, Math.ceil((closesAtMs - nowMs) / 1000)) + " s"
  return text
}

// ---------------------------------------------------------------- Card input

/**
 * Whether input is still swallowed. Keys and clicks right after the card appears are
 * ignored: it grabs focus mid-typing, and an Enter or a space already on its way must not join
 * or dismiss a meeting that has not been read yet. A key pressed while guarded starts the guard
 * again, so someone still typing stays guarded until they pause for `guardMs`.
 *
 * @param {number} openedAtMs When the card opened, epoch milliseconds.
 * @param {number} lastKeyMs When the last key swallowed by the guard was pressed, or 0.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {number} guardMs How long input is ignored, and how long a pause ends the guard.
 * @returns {boolean}
 */
export function isGuarded(openedAtMs, lastKeyMs, nowMs, guardMs) {
  return nowMs - Math.max(openedAtMs, lastKeyMs) < guardMs
}

/**
 * The button selected when the card opens. Join is the default only for a link to a recognized
 * host; Enter on any other card dismisses it.
 *
 * @param {string} url The safe join link, or "".
 * @param {boolean} recognized Whether the link's host is recognized (joinTarget).
 * @returns {number} 0 = Join, 1 = Dismiss.
 */
export function initialSelection(url, recognized) {
  return url !== "" && recognized ? 0 : 1
}

/**
 * The button selected after Left, Right or Tab: they flip between the buttons, if there are
 * two.
 *
 * @param {number} selected 0 = Join, 1 = Dismiss.
 * @param {string} url The safe join link, or "".
 * @returns {number}
 */
export function nextSelection(selected, url) {
  return url !== "" ? 1 - selected : selected
}

/**
 * What Enter does. Without a link it can only dismiss, whatever is selected.
 *
 * @param {number} selected 0 = Join, 1 = Dismiss.
 * @param {string} url The safe join link, or "".
 * @returns {string} "join" or "dismiss".
 */
export function activation(selected, url) {
  return selected === 0 && url !== "" ? "join" : "dismiss"
}

/**
 * Whether a screen the shell lists is a real monitor: Quickshell also lists a placeholder while
 * no output is left, named `FALLBACK`, or with no name or no size (as the 4.6 shell's own
 * OverlayWindow tells them apart).
 *
 * @param {ScreenInfo} screen The screen's name and logical size.
 * @returns {boolean}
 */
export function isRealScreen(screen) {
  return !!screen && typeof screen.name === "string" && screen.name !== "" && screen.name !== "FALLBACK"
    && Number(screen.width) > 0 && Number(screen.height) > 0
}

/**
 * The monitor the card goes on, as an index into `screens` (the shell's screens, in its order),
 * or -1 when there is none: the focused one, else the first real one; a placeholder screen
 * (isRealScreen) is never picked, even when it has the focus. Used for a new card and for a
 * card whose monitor is gone; a card whose monitor is still listed is not moved, so this is not
 * asked.
 *
 * @param {ScreenInfo[]} screens The listed screens.
 * @param {?string} focusedName The focused monitor's name, or null when unknown.
 * @returns {number}
 */
export function pickScreen(screens, focusedName) {
  var first = -1
  for (var i = 0; i < screens.length; i++) {
    if (!isRealScreen(screens[i])) continue
    if (focusedName !== null && screens[i].name === focusedName) return i
    if (first < 0) first = i
  }
  return first
}

/**
 * The monitor a card set aside goes to, as an index into `screens`, or -1 when fewer than two
 * real monitors are listed: the next real one after `currentName`, ordered by left edge, then
 * top edge, then name, wrapping after the last. When `currentName` is not a real listed monitor,
 * the first in that order. Placeholder screens (isRealScreen) are never picked.
 *
 * @param {ScreenInfo[]} screens The listed screens.
 * @param {?string} currentName The name of the card's monitor, or null.
 * @returns {number}
 */
export function nextScreen(screens, currentName) {
  var real = []
  for (var i = 0; i < screens.length; i++) if (isRealScreen(screens[i])) real.push(i)
  if (real.length < 2) return -1
  // A missing or non-numeric position counts as 0 (`Number(undefined) || 0`).
  real.sort(function(a, b) {
    var sa = screens[a], sb = screens[b]
    return (Number(sa.x) || 0) - (Number(sb.x) || 0) || (Number(sa.y) || 0) - (Number(sb.y) || 0)
      || (sa.name < sb.name ? -1 : sa.name > sb.name ? 1 : 0)
  })
  for (var k = 0; k < real.length; k++)
    if (screens[real[k]].name === currentName) return real[(k + 1) % real.length]
  return real[0]
}

/**
 * Whether a card set aside comes back now: its meeting has started, the card is open and set
 * aside, the config asks for it (`returnWhenStarted`), and it is not counting down to close (a
 * closing notice keeps the old start).
 *
 * @param {{started: boolean, opened: boolean, aside: boolean, returnWhenStarted: boolean, closesAtMs: number}} card The card's state.
 * @returns {boolean}
 */
export function returnsFromAside(card) {
  return card.started && card.opened && card.aside && card.returnWhenStarted && card.closesAtMs === 0
}
