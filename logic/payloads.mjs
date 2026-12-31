// The payloads the overlay receives: built from an event and the config, and checked again on
// arrival (normalizePayload), for real alerts, test and preview cards and still cards.

import { HOLD_MAX_SECONDS, NOTICE_FIELDS, NOTICE_KINDS } from "./card.mjs"
import { DEFAULTS, MODES, TIMING_MAX_SECONDS, isVeil } from "./config.mjs"
import { normalizeTheme } from "./themes.mjs"
import { isDateMs } from "./dates.mjs"
import { askedLanguage, isLanguageCode } from "./languages.mjs"
import { hostList, resolveJoinHosts, safeUrl } from "./links.mjs"
import { CALENDAR_TEXT_MAX, MEETING_TEXT_MAX, cleanText, commandText, hasOwn, numberOrNaN } from "./values.mjs"
/** @import { AgendaEvent } from "./agenda.mjs" */
/** @import { Notice } from "./card.mjs" */
/** @import { Config } from "./config.mjs" */
/** @import { OUTCOMES } from "./panel.mjs" */
/** @import { Theme } from "./themes.mjs" */

// ---------------------------------------------------------------- Payloads
// What travels from Service.qml to Alert.qml through the shell's summon.

/**
 * @typedef {Object} Payload  What the overlay shows, after normalizePayload.
 * @property {string} title
 * @property {number} startMs
 * @property {number} endMs
 * @property {string} location
 * @property {string} calendar
 * @property {string} url  An https link, or "".
 * @property {?number} dim
 * @property {number} leadSeconds
 * @property {number} tenseSeconds
 * @property {boolean} fullTenseIntro
 * @property {boolean} returnWhenStarted  Bring the card back when set aside and the meeting starts.
 * @property {string} mode
 * @property {{professional: Theme, playful: Theme}} themes
 * @property {string[]} joinHosts  The recognized join hosts.
 * @property {boolean} allowAiTranslations  Use a language that is not released too.
 * @property {string} language  The language of this card alone, or "" for Omarchy's: only `preview`
 *     and the screenshot tools name one.
 * @property {?Notice} notice  What changed in the calendar since the card first opened, or null.
 * @property {?Still} still  A fixed clock and frame for a screenshot (normalizeStill), or null.
 */

/**
 * @typedef {Object} Still  A card held still for a screenshot: only screenshot tools send it.
 * @property {number} nowMs  The time the card draws with, epoch milliseconds; it never advances.
 * @property {number} frame  The sprite frame shown in every phase (stillFrame).
 */

/**
 * The meeting part of a payload: title, place and calendar each as one cleaned line, between
 * the times given, and the link given.
 *
 * @param {*} m Holds title, location and calendar; untrusted.
 * @param {number} startMs The start.
 * @param {number} endMs The end.
 * @param {string} url A safe link (safeUrl), or "".
 * @returns {{title: string, startMs: number, endMs: number, location: string, calendar: string, url: string}}
 */
export function meetingPart(m, startMs, endMs, url) {
  return { title: cleanText(m.title, MEETING_TEXT_MAX), startMs: startMs, endMs: endMs,
           location: cleanText(m.location, MEETING_TEXT_MAX), calendar: cleanText(m.calendar, CALENDAR_TEXT_MAX), url: url }
}

/**
 * The meeting part of a payload, from an OmaCal agenda event.
 *
 * @param {AgendaEvent} ev The event.
 * @returns {Object} title, startMs, endMs, location, calendar (each as one cleaned line) and a safe url.
 */
export function eventPayload(ev) {
  return meetingPart(ev, Number(ev.startMs), Number(ev.endMs) || 0, safeUrl(ev.conference))
}

/**
 * The look part of a payload: timing, dimming, the mode, both themes (already normalized), the
 * recognized join hosts and whether a language that is not released may show.
 *
 * @param {Config} cfg The config.
 * @param {string} mode The mode in use.
 * @param {{professional: Theme, playful: Theme}} themes The theme of each mode.
 * @returns {Object}
 */
export function look(cfg, mode, themes) {
  return { dim: cfg.dim, leadSeconds: cfg.leadSeconds, tenseSeconds: cfg.tenseSeconds,
           fullTenseIntro: cfg.fullTenseIntro, returnWhenStarted: cfg.returnWhenStarted, mode: mode,
           themes: themes, joinHosts: resolveJoinHosts(cfg), allowAiTranslations: cfg.allowAiTranslations }
}

/** The parts of a look a card keeps while it is open: its timing and its veil. */
export var CARD_TIMING_KEYS = ["leadSeconds", "tenseSeconds", "fullTenseIntro", "dim", "returnWhenStarted"]

/**
 * The timing and veil of a payload, kept by the service for the card on screen.
 *
 * @param {Object<string, *>} payload A payload or a look.
 * @returns {Object<string, *>}
 */
export function cardTiming(payload) {
  /** @type {Object<string, *>} */
  var out = {}
  CARD_TIMING_KEYS.forEach(function(k) { if (payload && payload[k] !== undefined) out[k] = payload[k] })
  return out
}

/**
 * The look of an update to the card on screen: the timing and veil it opened with, over the
 * mode, themes, join hosts and languages in use at this agenda read, so a timing or veil changed
 * meanwhile waits for the next card and a mode switched on the card stays.
 *
 * @param {Object<string, *>} lookNow The look built now (look()).
 * @param {?Object<string, *>} timing The open card's cardTiming, or null to keep lookNow's.
 * @returns {Object<string, *>} A new object.
 */
export function followLook(lookNow, timing) {
  /** @type {Object<string, *>} */
  var out = Object.assign({}, lookNow)
  if (timing) CARD_TIMING_KEYS.forEach(function(t) { if (timing[t] !== undefined) out[t] = timing[t] })
  return out
}

/**
 * What the overlay makes of a payload's notice. Anyone who can call the shell's IPC can send
 * one, so only known kinds and field names pass, the countdown is bounded and the moved-to time
 * must be a date; anything else means no notice.
 *
 * @param {*} n The payload's `notice`.
 * @returns {?Notice}
 */
export function normalizeNotice(n) {
  if (!n || typeof n !== "object" || NOTICE_KINDS.indexOf(n.kind) < 0) return null
  /** @type {Notice} */
  var out = { kind: n.kind, fields: [], closeInSeconds: 0, movedToMs: 0 }
  if (out.kind === "changed") {
    var given = Array.isArray(n.fields) ? n.fields : []
    out.fields = NOTICE_FIELDS.map(function(f) { return f[0] }).filter(function(name) { return given.indexOf(name) >= 0 })
    if (out.fields.length === 0) return null
  }
  var c = n.closeInSeconds
  if (typeof c === "number" && Math.floor(c) === c && c >= 1 && c <= HOLD_MAX_SECONDS) out.closeInSeconds = c
  if (out.kind === "moved") {
    var m = n.movedToMs
    if (!(typeof m === "number" && isDateMs(m))) return null
    out.movedToMs = m
  }
  return out
}

/**
 * What the overlay makes of a payload's `still`: a fixed drawing time and a pinned sprite
 * frame, for screenshots. Anything but an object with a whole `nowMs` in (0, 8.64e15] and a
 * whole `frame` from 0 means a normal card.
 *
 * @param {*} s The payload's `still`.
 * @returns {?Still}
 */
export function normalizeStill(s) {
  if (!s || typeof s !== "object") return null
  var t = s.nowMs, f = s.frame
  if (!(typeof t === "number" && Math.floor(t) === t && isDateMs(t))) return null
  if (!(typeof f === "number" && Math.floor(f) === f && f >= 0 && f <= Number.MAX_SAFE_INTEGER)) return null
  return { nowMs: t, frame: f }
}

/**
 * The frame a still card shows in a phase: the pinned one, or the first when the phase has
 * fewer frames.
 *
 * @param {number} frame The pinned frame (normalizeStill).
 * @param {number} frameCount How many frames the phase has.
 * @returns {number}
 */
export function stillFrame(frame, frameCount) {
  return frame >= 0 && frame < frameCount ? frame : 0
}

/**
 * What the overlay makes of a payload. Anyone who can call the shell's IPC can summon it, so
 * every field is checked again and a bad one gets its default.
 *
 * @param {*} p The parsed payload.
 * @returns {Payload}
 */
export function normalizePayload(p) {
  p = p && typeof p === "object" ? p : {}
  var lead = numberOrNaN(p.leadSeconds), tense = numberOrNaN(p.tenseSeconds)
  var themes = p.themes && typeof p.themes === "object" ? p.themes : {}
  return Object.assign(meetingPart(p, Number(p.startMs) || 0, Number(p.endMs) || 0, safeUrl(p.url)), {
    // The config's ranges again: a payload can come from any caller of the shell's IPC.
    dim: isVeil(p.dim) ? p.dim : null,
    leadSeconds: isFinite(lead) && lead >= 0 && lead <= TIMING_MAX_SECONDS ? lead : DEFAULTS.leadSeconds,
    tenseSeconds: isFinite(tense) && tense >= 0 && tense <= TIMING_MAX_SECONDS ? tense : DEFAULTS.tenseSeconds,
    fullTenseIntro: p.fullTenseIntro === true,
    returnWhenStarted: p.returnWhenStarted === true,
    mode: p.mode === "playful" ? "playful" : "professional",
    joinHosts: Array.isArray(p.joinHosts) ? hostList(p.joinHosts) : DEFAULTS.joinHosts.slice(),
    allowAiTranslations: p.allowAiTranslations === true,
    language: isLanguageCode(p.language) ? p.language : "",
    notice: normalizeNotice(p.notice),
    still: normalizeStill(p.still),
    // normalizeTheme({}) is never null: an empty object is a valid, empty theme.
    themes: { professional: normalizeTheme(themes.professional) || /** @type {Theme} */ (normalizeTheme({})),
              playful: normalizeTheme(themes.playful) || /** @type {Theme} */ (normalizeTheme({})) }
  })
}

/**
 * @typedef {{title: string, location: string, calendar: string}} MeetingWords  What a made-up
 *     meeting says (view/card.mjs).
 */

/**
 * The synthetic meeting of `test`: one minute out, half an hour long, with a link; the service
 * adds the look. No calendar is needed.
 *
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {MeetingWords} meeting What it says.
 * @returns {{title: string, startMs: number, endMs: number, location: string, calendar: string, url: string}}
 */
export function testPayload(nowMs, meeting) {
  return Object.assign({ startMs: nowMs + 60000, endMs: nowMs + 30 * 60000, url: "https://meet.google.com/" }, meeting)
}

/**
 * How `preview` shows each phase: where the meeting starts from now, and the settings that put
 * the card in that phase (relaxed and tense inside a 15-minute lead; angry 20 s after the
 * start). The keys are PHASES (a test ties them).
 *
 * @type {Object<string, {startInMs: number, overrides: Object<string, number>}>}
 */
export var PREVIEW_PHASES = {
  relaxed: { startInMs: 600000, overrides: { leadSeconds: 900, tenseSeconds: 0 } },
  tense: { startInMs: 600000, overrides: { leadSeconds: 900, tenseSeconds: TIMING_MAX_SECONDS } },
  angry: { startInMs: -20000, overrides: {} }
}

/**
 * @typedef {Object} PreviewAsked  What `preview` was asked for.
 * @property {string} phase  A key of PREVIEW_PHASES.
 * @property {string} mode  A mode, or "" for the one in use.
 * @property {string} language  A language's code, or "" for Omarchy's.
 * @property {string} title  The meeting's title, or "" for the made-up one.
 */

/**
 * What `preview "<phase> [mode] [lang=<code>] [title...]"` asks for. Each word counts only in its
 * place: a `lang=` after the title began is part of it.
 *
 * @param {string} spec The command's argument.
 * @param {string[]} languages The languages there are (languageCodes).
 * @returns {{kind: Exclude<typeof OUTCOMES.preview[number], "ok"|"failed">, asked?: string, languages?: string[]}|PreviewAsked}
 *     Why it is refused, for "language" with the code asked for and the ones there are; else what
 *     was asked.
 */
export function previewCommand(spec, languages) {
  var words = commandText(spec).split(/\s+/)
  if (!hasOwn(PREVIEW_PHASES, words[0])) return { kind: "usage" }
  var hasMode = /** @type {readonly string[]} */ (MODES).indexOf(words[1]) >= 0
  var rest = words.slice(hasMode ? 2 : 1)
  var asked = askedLanguage(rest[0], languages)
  if (asked && !asked.known) return { kind: "language", asked: asked.code, languages: languages }
  return { phase: words[0], mode: hasMode ? words[1] : "", language: asked ? asked.code : "", title: rest.slice(asked ? 1 : 0).join(" ") }
}

/**
 * The synthetic meeting of `preview`, which lands in one phase and stays there. Relaxed and tense
 * start ten minutes out: relaxed turns tense off (tenseSeconds 0, which also skips the full tense
 * intro), and tense stretches its threshold to cover them, so the phase holds instead of lasting
 * only tenseSeconds. Both turn angry at the synthetic start.
 *
 * @param {PreviewAsked} asked What was asked (previewCommand).
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {MeetingWords=} meeting What it says, its title only when none was asked.
 * @returns {{payload: Object, overrides: Object}} The overrides (mode, leadSeconds, tenseSeconds)
 *     replace the look's own.
 */
export function previewPayload(asked, nowMs, meeting) {
  var phase = PREVIEW_PHASES[asked.phase]
  return {
    payload: Object.assign({ startMs: nowMs + phase.startInMs, endMs: nowMs + 30 * 60000, url: "https://meet.google.com/", language: asked.language },
                           meeting, asked.title !== "" ? { title: asked.title } : {}),
    overrides: Object.assign(asked.mode !== "" ? { mode: asked.mode } : {}, phase.overrides)
  }
}
