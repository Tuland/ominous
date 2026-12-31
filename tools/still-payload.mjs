#!/usr/bin/env node
// Prints the payload of a still card for tools/shoot-card.sh, built from logic/.
//   tools/still-payload.mjs <mode> <phase> <theme-file> <title> <link> <notice> <frame> [language]
// The card and the character's lines are in <language> (default "en"), released or not, as in a
// `preview` with `lang=`: whoever takes a picture of a language asks for it. A theme file whose name is no shipped character's keeps its
// own captions.
// <notice> is empty (none) or any kind of NOTICE_KINDS in logic/card.mjs; STILL_NOTICES has one sample
// for each (tests/tools.test.mjs checks that the two lists match). Every time comes from a fixed
// clock face of today, never from now, so the same arguments give the same picture: the meeting
// runs 10:00-10:30, relaxed and tense are drawn at 09:50:30, angry at 10:01:35, a move goes to
// 13:00. The phase is held as `preview` holds it (Logic.PREVIEW_PHASES). A closing notice carries
// no link, as the service sends it (Logic.closingFollow). Exit status: 0 done, 2 bad usage.
import { readFileSync } from "node:fs"
import { basename } from "node:path"
import { pathToFileURL } from "node:url"
import { FOLDER, textsOf } from "./i18n.mjs"
import { L, V } from "./logic.mjs"

/**
 * Today at a local wall-clock time, in epoch milliseconds.
 *
 * @param {number} hour
 * @param {number} minute
 * @param {number} [second]
 * @returns {number}
 */
export function at(hour, minute, second = 0) {
  const t = new Date()
  t.setHours(hour, minute, second, 0)
  return t.getTime()
}

/**
 * One sample notice per kind of NOTICE_KINDS, as Logic.normalizeNotice gives it back; `changed` is the
 * longest one, with every field. A closing
 * countdown long enough for the capture (the still card holds it anyway).
 */
export const STILL_NOTICES = {
  changed: { kind: "changed", fields: L.NOTICE_FIELDS.map(([name]) => name), closeInSeconds: 0, movedToMs: 0 },
  moved: { kind: "moved", fields: [], closeInSeconds: 60, movedToMs: at(13, 0) },
  removed: { kind: "removed", fields: [], closeInSeconds: 60, movedToMs: 0 },
  cancelled: { kind: "cancelled", fields: [], closeInSeconds: 60, movedToMs: 0 },
  declined: { kind: "declined", fields: [], closeInSeconds: 60, movedToMs: 0 },
  quiet: { kind: "quiet", fields: [], closeInSeconds: 60, movedToMs: 0 },
}

/**
 * The payload of a still card.
 *
 * @param {{mode: string, phase: string, themeFile: string, title: string, link: string, notice: string, frame: number, language?: string}} a
 *   `notice` is "" for none; `language` is a language's code, "en" when left out; the card of one without texts is in English.
 * @returns {{payload?: Object<string, *>, error?: string}} The payload, or why the arguments are refused.
 */
export function stillPayload({ mode, phase, themeFile, title, link, notice, frame, language = "en" }) {
  if (!L.MODES.includes(mode)) return { error: "mode must be one of: " + L.MODES.join(", ") }
  if (!L.PHASES.includes(phase)) return { error: "phase must be one of: " + L.PHASES.join(", ") }
  if (notice !== "" && !Object.hasOwn(STILL_NOTICES, notice)) return { error: "notice must be one of: " + L.NOTICE_KINDS.join(", ") }
  if (!L.isLanguageCode(language)) return { error: "language must be a code, such as it or pt-BR" }
  const sample = notice === "" ? null : STILL_NOTICES[notice]
  // The config defaults, with the values that hold the phase on top, as `preview` does.
  const config = L.normalizeConfig({})
  const timing = { leadSeconds: config.leadSeconds, tenseSeconds: config.tenseSeconds, ...L.PREVIEW_PHASES[phase].overrides }
  const read = (file) => JSON.parse(readFileSync(file, "utf8"))
  const lines = V.characterLines(textsOf(language, false, FOLDER, true), basename(themeFile, ".json"))
  return {
    payload: {
      notice: sample, title, location: "Room 4", calendar: "work",
      url: sample && sample.closeInSeconds > 0 ? "" : link,
      startMs: at(10, 0), endMs: at(10, 30),
      still: { nowMs: phase === "angry" ? at(10, 1, 35) : at(9, 50, 30), frame },
      leadSeconds: timing.leadSeconds, tenseSeconds: timing.tenseSeconds,
      dim: 1, mode, language,
      themes: { professional: read("themes/classic.json"), playful: L.withCaptions({ phases: {}, ...read(themeFile) }, undefined, lines) },
    },
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, phase, themeFile, title, link, notice, frame, language] = process.argv.slice(2)
  const r = stillPayload({ mode, phase, themeFile, title, link, notice: notice || "", frame: Number(frame || 0), language: language || undefined })
  if (r.error) {
    console.error(r.error)
    process.exit(2)
  }
  console.log(JSON.stringify(r.payload))
}
