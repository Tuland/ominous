#!/usr/bin/env node
// Inspects the pixel grids of a theme, read only: a frame or a crop of it, the cells that differ
// between two frames or since a git revision, where a letter or color sits, and the palette.
//   tools/grid-inspect.mjs show    <theme> <phase> <frame> [--rows A-B] [--cols A-B] [--mean]
//   tools/grid-inspect.mjs diff    <theme> <phase> <a> <b> [--bands A-B,C-D,...]
//   tools/grid-inspect.mjs diff    <theme> <phase> <a> [--ref <rev>] [--bands A-B,...]
//   tools/grid-inspect.mjs diff    <theme> [--ref <rev>]
//   tools/grid-inspect.mjs find    <theme> <letter-or-value>
//   tools/grid-inspect.mjs palette <theme>
//   tools/grid-inspect.mjs phases  <theme>
//   tools/grid-inspect.mjs mirror  <theme> <phase> <frame> [--rows A-B]
//   tools/grid-inspect.mjs photo   <png> --crop k,x0,y0 (--rows A-B | --band A-B) --cols A-B [--below N] [--theme T]
// mirror finds a frame's symmetry axis from its silhouette and lists the mirrored cells that
// differ; show --mean adds the mean lightness of the cells shown, measured as photo measures it;
// phases gives each phase's frames, size, loopFrom, frameMs, and intro and loop seconds; photo
// measures a reference image (8-bit RGB or RGBA PNG) under the 40-cell grid of the drafts'
// pipeline, cut at --crop (k pixels a cell, the grid's corner at x0,y0).
// <theme> is a shipped theme name (themes/<name>.json) or a path to a theme file ending in .json.
// The theme goes through Logic.normalizeTheme, so the tool sees what the card sees. Rows, columns
// and frames count from 0; a range A-B includes both ends. Before reading a shipped theme from
// the working tree it runs `tools/draw-themes.py --check` (which writes nothing) and warns when
// the theme files are out of date with tools/art/. It writes no file.
// Exit status: 0 done, 1 the theme or the image cannot be read (or has no sprite), or git failed;
// 2 bad usage.
// Agents: .claude/skills/ominous-theme/inspect.md.
import { closeSync, constants, fstatSync, openSync, readFileSync, readSync } from "node:fs"
import { execFileSync } from "node:child_process"
import { fileURLToPath, pathToFileURL } from "node:url"
import { resolve } from "node:path"
import { inflateSync } from "node:zlib"
import { L, checkRevision, showAt } from "./logic.mjs"

const ROOT = fileURLToPath(new URL("../", import.meta.url))
const PHASES = ["relaxed", "tense", "angry"]

const USAGE = `usage:
  tools/grid-inspect.mjs show    <theme> <phase> <frame> [--rows A-B] [--cols A-B] [--mean]
  tools/grid-inspect.mjs diff    <theme> <phase> <a> <b> [--bands A-B,C-D,...]
  tools/grid-inspect.mjs diff    <theme> <phase> <a> [--ref <rev>] [--bands A-B,...]
  tools/grid-inspect.mjs diff    <theme> [--ref <rev>]
  tools/grid-inspect.mjs find    <theme> <letter-or-value>
  tools/grid-inspect.mjs palette <theme>
  tools/grid-inspect.mjs phases  <theme>
  tools/grid-inspect.mjs mirror  <theme> <phase> <frame> [--rows A-B]
  tools/grid-inspect.mjs photo   <png> --crop k,x0,y0 (--rows A-B | --band A-B) --cols A-B [--below N] [--theme T]
<theme>: a shipped theme name, or a path to a theme file ending in .json.
<phase>: relaxed, tense or angry. Numbers count from 0; A-B includes both ends.
diff with one frame compares it with the same frame at HEAD, or at --ref <rev>; with no phase,
the whole theme: per phase the frame counts, the changed frames and the other fields that differ,
then the palette and the other top-level keys.
show --mean adds the mean lightness of the cells with a #rrggbb value, as photo measures it.
photo: --crop is the pipeline's crop (k > 0 pixels a cell, x0 and y0 whole numbers); --band takes
fractional rows (e.g. 18.25-19.2) and prints one line per column; --below N counts the pixels
whose lightness is under N; --theme T adds the nearest palette letter.`

/** An error with the exit status it ends the tool with: 1 for data, 2 for usage. */
export class InspectError extends Error {
  /**
   * @param {string} message What went wrong, already safe to print.
   * @param {number} status The exit status.
   */
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

/**
 * Makes a string from a theme safe to print: every character outside printable ASCII becomes
 * \uXXXX, with no quotes and no truncation, so a theme cannot send terminal control sequences.
 *
 * @param {*} value The text.
 * @returns {string}
 */
export function safe(value) {
  return String(value).replace(/[^\x20-\x7e]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"))
}

/**
 * Cleans a parsed theme file as the card does and keeps it only if it has a sprite.
 *
 * @param {*} raw The parsed theme file.
 * @returns {*} The normalized theme.
 * @throws {InspectError} "no sprite" (status 1) when the card would show no sprite: none in the
 *     file, or one Logic.normalizeTheme dropped.
 */
export function loadTheme(raw) {
  const theme = L.normalizeTheme(raw)
  if (!theme || !theme.cols) throw new InspectError("no sprite", 1)
  return theme
}

/**
 * A phase's frames.
 *
 * @param {*} theme A theme from loadTheme.
 * @param {string} phase The phase name.
 * @returns {string[][]} Its frames, each a list of rows.
 * @throws {InspectError} Status 2 for an unknown phase or a phase with no frames.
 */
export function framesOf(theme, phase) {
  if (!PHASES.includes(phase)) throw new InspectError(`unknown phase ${safe(phase)}: relaxed, tense or angry`, 2)
  const frames = theme.phases[phase].frames
  if (!frames.length) throw new InspectError(`no frames in ${phase}`, 2)
  return frames
}

/**
 * Reads a whole number from 0 to max.
 *
 * @param {string} text The argument.
 * @param {string} what What it counts, for the message.
 * @param {number} max The largest valid value.
 * @returns {number}
 * @throws {InspectError} Status 2, naming the valid range.
 */
export function whole(text, what, max) {
  const n = /^\d{1,9}$/.test(String(text)) ? Number(text) : NaN
  if (!(n <= max)) throw new InspectError(`${what} must be a whole number from 0 to ${max}, not ${safe(text)}`, 2)
  return n
}

/**
 * Reads an inclusive range A-B, both ends from 0 to max.
 *
 * @param {string} text The argument.
 * @param {string} what What it counts, for the message.
 * @param {number} max The largest valid value.
 * @returns {number[]} [A, B].
 * @throws {InspectError} Status 2 for a malformed range, an end out of range or A > B.
 */
export function range(text, what, max) {
  const m = /^(\d{1,9})-(\d{1,9})$/.exec(String(text))
  if (!m) throw new InspectError(`${what} must be a range A-B from 0 to ${max}, not ${safe(text)}`, 2)
  const a = whole(m[1], what, max), b = whole(m[2], what, max)
  if (a > b) throw new InspectError(`${what} range ${a}-${b} starts after it ends (valid: 0 to ${max})`, 2)
  return [a, b]
}

/**
 * A frame, or a crop of it, with row numbers on the left and column numbers above.
 *
 * @param {*} theme A theme from loadTheme.
 * @param {string} phase The phase name.
 * @param {string} frame The frame number.
 * @param {?string} rows An optional row range A-B.
 * @param {?string} cols An optional column range A-B.
 * @param {boolean} [mean] Add a line with the mean lightness of the cells shown that have an
 *     opaque #rrggbb value (luma, as photo measures it); transparent cells and roles are counted
 *     apart.
 * @returns {string}
 */
export function show(theme, phase, frame, rows = null, cols = null, mean = false) {
  const frames = framesOf(theme, phase)
  const f = whole(frame, "frame", frames.length - 1)
  const [r0, r1] = rows === null ? [0, theme.rows - 1] : range(rows, "rows", theme.rows - 1)
  const [c0, c1] = cols === null ? [0, theme.cols - 1] : range(cols, "cols", theme.cols - 1)
  const numbers = []
  for (let c = c0; c <= c1; c++) numbers.push(String(c).padStart(2, " "))
  const out = [`${phase} frame ${f} of ${frames.length}, ${theme.cols}x${theme.rows}, rows ${r0}-${r1}, cols ${c0}-${c1}`,
               "     " + numbers.map((n) => n[0]).join(""),
               "     " + numbers.map((n) => n[1]).join("")]
  for (let r = r0; r <= r1; r++) out.push(String(r).padStart(3, " ") + "  " + safe(frames[f][r].slice(c0, c1 + 1)))
  if (mean) {
    const ls = [], cells = (r1 - r0 + 1) * (c1 - c0 + 1)
    for (let r = r0; r <= r1; r++) {
      for (const letter of frames[f][r].slice(c0, c1 + 1)) {
        const value = Object.prototype.hasOwnProperty.call(theme.palette, letter) ? theme.palette[letter] : null
        const rgb = value === null ? null : rgbOf(value)
        if (rgb) ls.push(luma(rgb))
      }
    }
    out.push(ls.length ? `mean L ${Math.round(ls.reduce((t, l) => t + l, 0) / ls.length)} over ${ls.length} of ${cells} cells (the rest transparent or a role)`
                       : `mean L none: no cell of the ${cells} has a #rrggbb value`)
  }
  return out.join("\n")
}

/**
 * Each phase's timing: frame count, size, loopFrom, frameMs, and the seconds of its intro (the
 * frames before loopFrom, played once) and of one loop, as Logic.normalizeTheme gives them.
 *
 * @param {*} theme A theme from loadTheme.
 * @returns {string}
 */
export function phases(theme) {
  return PHASES.map((p) => {
    const { frames, loopFrom, frameMs } = theme.phases[p]
    const secs = (/** @type {number} */ n) => String(Math.round(n * frameMs) / 1000)
    return `${p}: ${frames.length} frames, ${theme.cols}x${theme.rows}, loopFrom ${loopFrom}, frameMs ${frameMs}, intro ${secs(loopFrom)} s, loop ${secs(frames.length - loopFrom)} s`
  }).join("\n")
}

/**
 * Reads --bands: inclusive row ranges, comma separated.
 *
 * @param {?string} text The argument, or null for none.
 * @param {number} max The last row.
 * @returns {number[][]} The ranges.
 */
function bandsOf(text, max) {
  return text === null ? [] : String(text).split(",").map((part) => range(part, "bands", max))
}

/**
 * A letter with its palette value, for a diff line.
 *
 * @param {*} theme The theme the letter comes from.
 * @param {string} letter The letter.
 * @returns {string}
 */
function withValue(theme, letter) {
  const value = Object.prototype.hasOwnProperty.call(theme.palette, letter) ? theme.palette[letter] : "not in the palette"
  return `${safe(letter)} (${safe(value)})`
}

/**
 * The cells that differ between two frames of the same size.
 *
 * @param {string[]} x A frame, a list of rows.
 * @param {string[]} y A frame of the same size.
 * @returns {number[][]} The cells that differ, as [row, column], row by row.
 */
function changedCells(x, y) {
  const cells = []
  for (let r = 0; r < x.length; r++) {
    for (let c = 0; c < x[r].length; c++) if (x[r][c] !== y[r][c]) cells.push([r, c])
  }
  return cells
}

/**
 * The cells that differ between frame a of one theme and frame b of another (or the same).
 * Frames of different sizes are reported with both sizes and not compared.
 *
 * @param {*} left A theme from loadTheme.
 * @param {*} right A theme from loadTheme.
 * @param {string} phase The phase name.
 * @param {number} a The frame of left.
 * @param {number} b The frame of right.
 * @param {string} title The header line.
 * @param {?string} bands Optional row bands, A-B,C-D.
 * @returns {string}
 */
function compare(left, right, phase, a, b, title, bands) {
  if (left.cols !== right.cols || left.rows !== right.rows) {
    return `${title}\nsizes differ: ${left.cols}x${left.rows} and ${right.cols}x${right.rows}; not compared`
  }
  const groups = bandsOf(bands, left.rows - 1)
  const lines = groups.map(() => []), outside = []
  const x = left.phases[phase].frames[a], y = right.phases[phase].frames[b]
  const cells = changedCells(x, y), count = cells.length
  for (const [r, c] of cells) {
    const line = `${r},${c}: ${withValue(left, x[r][c])} -> ${withValue(right, y[r][c])}`
    const g = groups.findIndex(([r0, r1]) => r >= r0 && r <= r1)
    ;(g < 0 ? outside : lines[g]).push(line)
  }
  const out = [title, `${count} cell${count === 1 ? "" : "s"} differ`]
  if (!groups.length) return out.concat(outside).join("\n")
  groups.forEach(([r0, r1], g) => out.push(`rows ${r0}-${r1}: ${lines[g].length}`, ...lines[g]))
  out.push(`in no band: ${outside.length}`, ...outside)
  return out.join("\n")
}

/**
 * The cells that differ between two frames of one phase.
 *
 * @param {*} theme A theme from loadTheme.
 * @param {string} phase The phase name.
 * @param {string} a The first frame number.
 * @param {string} b The second frame number.
 * @param {?string} bands Optional row bands, A-B,C-D.
 * @returns {string}
 */
export function diff(theme, phase, a, b, bands = null) {
  const frames = framesOf(theme, phase)
  const fa = whole(a, "frame", frames.length - 1), fb = whole(b, "frame", frames.length - 1)
  bandsOf(bands, theme.rows - 1)
  return compare(theme, theme, phase, fa, fb, `${phase}: frame ${fa} -> frame ${fb}`, bands)
}

/**
 * The cells that differ between a frame at a git revision and the same frame now. A phase whose
 * frame count differs is reported with both counts and not compared.
 *
 * @param {*} then The theme at the revision, from loadTheme.
 * @param {*} now The theme now, from loadTheme.
 * @param {string} phase The phase name.
 * @param {string} a The frame number.
 * @param {string} rev The revision, for the header.
 * @param {?string} bands Optional row bands, A-B,C-D.
 * @returns {string}
 */
export function diffSince(then, now, phase, a, rev, bands = null) {
  const frames = framesOf(now, phase)
  const old = framesOf(then, phase)
  const f = whole(a, "frame", frames.length - 1)
  const title = `${phase}: frame ${f} at ${safe(rev)} -> now`
  bandsOf(bands, now.rows - 1)
  if (old.length !== frames.length) {
    return `${title}\nframe counts differ: ${old.length} at ${safe(rev)}, ${frames.length} now; not compared`
  }
  return compare(then, now, phase, f, f, title, bands)
}

/**
 * A whole theme against the same theme at a git revision: per phase, the frame counts, the
 * frames that changed with their count of changed cells, and the other fields that differ; then
 * the palette letters added, removed or changed, and the other top-level keys that differ.
 *
 * @param {*} then The theme at the revision, from loadTheme.
 * @param {*} now The theme now, from loadTheme.
 * @param {string} name The theme's name, for the header.
 * @param {string} rev The revision, for the header.
 * @returns {string}
 */
export function diffTheme(then, now, name, rev) {
  const at = safe(rev), value = (/** @type {*} */ v) => safe(JSON.stringify(v) ?? "none")
  const sameSize = then.cols === now.cols && then.rows === now.rows
  const out = [`${safe(name)}: whole theme at ${at} -> now`]
  if (!sameSize) out.push(`sizes differ: ${then.cols}x${then.rows} at ${at}, ${now.cols}x${now.rows} now; frames not compared`)
  for (const phase of PHASES) {
    const old = then.phases[phase], cur = now.phases[phase], lines = []
    const shared = Math.min(old.frames.length, cur.frames.length)
    for (let f = 0; sameSize && f < shared; f++) {
      const n = changedCells(old.frames[f], cur.frames[f]).length
      if (n) lines.push(`  frame ${f}: ${n} cell${n === 1 ? "" : "s"} differ`)
    }
    for (let f = shared; f < cur.frames.length; f++) lines.push(`  frame ${f}: added`)
    for (let f = shared; f < old.frames.length; f++) lines.push(`  frame ${f}: removed`)
    // The phase's other fields, as Logic.normalizeTheme gives them (color, caption, frameMs...).
    for (const k of new Set([...Object.keys(cur), ...Object.keys(old)].filter((k) => k !== "frames"))) {
      if (JSON.stringify(old[k]) !== JSON.stringify(cur[k])) lines.push(`  ${k}: ${value(old[k])} -> ${value(cur[k])}`)
    }
    out.push(`${phase}: ${old.frames.length} frame${old.frames.length === 1 ? "" : "s"} at ${at}, ${cur.frames.length} now${lines.length ? "" : ", unchanged"}`, ...lines)
  }
  const has = (/** @type {*} */ o, /** @type {string} */ k) => Object.prototype.hasOwnProperty.call(o, k)
  const pal = []
  for (const k of [...new Set([...Object.keys(then.palette), ...Object.keys(now.palette)])].sort()) {
    if (!has(then.palette, k)) pal.push(`  ${safe(k)}: added ${safe(now.palette[k])}`)
    else if (!has(now.palette, k)) pal.push(`  ${safe(k)}: removed ${safe(then.palette[k])}`)
    else if (then.palette[k] !== now.palette[k]) pal.push(`  ${safe(k)}: ${safe(then.palette[k])} -> ${safe(now.palette[k])}`)
  }
  out.push(pal.length ? "palette:" : "palette: unchanged", ...pal)
  const keys = [...new Set([...Object.keys(then), ...Object.keys(now)])].filter((k) => k !== "phases" && k !== "palette").sort()
    .filter((k) => JSON.stringify(then[k]) !== JSON.stringify(now[k]))
  out.push(`other keys that differ: ${keys.length ? keys.map(safe).join(", ") : "none"}`)
  return out.join("\n")
}

/**
 * Where a letter, or the letters of a palette value, sit: per phase and frame, the count, the
 * bounding box and the cells. One character is always a letter; anything longer is a palette
 * value compared as written.
 *
 * @param {*} theme A theme from loadTheme.
 * @param {string} query A letter, or a palette value such as #8e1f12 or transparent.
 * @returns {string}
 */
export function find(theme, query) {
  const letters = query.length === 1 ? [query]
    : Object.keys(theme.palette).filter((k) => theme.palette[k] === query)
  const head = query.length === 1 ? `letter ${withValue(theme, query)}`
    : `value ${safe(query)}: letters ${letters.length ? letters.map(safe).join(" ") : "none"}`
  const out = [head]
  let total = 0
  for (const phase of PHASES) {
    theme.phases[phase].frames.forEach((frame, f) => {
      const cells = []
      // One cell per UTF-16 unit, as the card reads a row (charAt in components/PixelSprite.qml).
      frame.forEach((row, r) => { for (let c = 0; c < row.length; c++) if (letters.includes(row.charAt(c))) cells.push([r, c]) })
      if (!cells.length) return
      total += cells.length
      const rs = cells.map(([r]) => r), cs = cells.map(([, c]) => c)
      out.push(`${phase} ${f}: ${cells.length} cell${cells.length === 1 ? "" : "s"}, rows ${Math.min(...rs)}-${Math.max(...rs)}, cols ${Math.min(...cs)}-${Math.max(...cs)}`,
               "  " + cells.map(([r, c]) => `${r},${c}`).join(" "))
    })
  }
  out.splice(1, 0, `${total} cell${total === 1 ? "" : "s"} in all`)
  return out.join("\n")
}

/**
 * The palette: each letter with its value and its cells per phase, the letters that share a
 * value, the letters no frame uses, and the letters frames use that the palette lacks.
 *
 * @param {*} theme A theme from loadTheme.
 * @returns {string}
 */
export function palette(theme) {
  /** @type {Object<string, Object<string, number>>} */
  const counts = Object.create(null)
  for (const phase of PHASES) {
    for (const frame of theme.phases[phase].frames) {
      for (const row of frame) {
        for (let c = 0; c < row.length; c++) {
          const ch = row.charAt(c)
          counts[ch] = counts[ch] || { relaxed: 0, tense: 0, angry: 0 }
          counts[ch][phase]++
        }
      }
    }
  }
  const keys = Object.keys(theme.palette)
  const out = [`${keys.length} letters`]
  for (const k of keys) {
    const n = counts[k] || { relaxed: 0, tense: 0, angry: 0 }
    out.push(`${safe(k)}  ${safe(theme.palette[k])}  relaxed ${n.relaxed}, tense ${n.tense}, angry ${n.angry}`)
  }
  /** @type {Object<string, string[]>} */
  const byValue = Object.create(null)
  for (const k of keys) (byValue[theme.palette[k]] = byValue[theme.palette[k]] || []).push(k)
  const shared = Object.keys(byValue).filter((v) => byValue[v].length > 1)
  out.push("shared values: " + (shared.length ? shared.map((v) => `${safe(v)} (${byValue[v].map(safe).join(" ")})`).join(", ") : "none"))
  const unused = keys.filter((k) => !counts[k])
  out.push("unused letters: " + (unused.length ? unused.map(safe).join(" ") : "none"))
  const missing = Object.keys(counts).filter((ch) => !keys.includes(ch))
  out.push("letters not in the palette: " + (missing.length
    ? missing.map((ch) => `${safe(ch)} (${counts[ch].relaxed + counts[ch].tense + counts[ch].angry} cells)`).join(", ") : "none"))
  return out.join("\n")
}

/**
 * The lightness of a color, as the drafts' pipeline measures it (its `luma`), on 0-255.
 *
 * @param {number[]} rgb The red, green and blue channels.
 * @returns {number}
 */
export function luma(rgb) {
  return 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2]
}

/**
 * The channels of an opaque #rrggbb palette value, or null for anything else (a role such as
 * accent, transparent, a value with alpha).
 *
 * @param {string} value The palette value.
 * @returns {?number[]}
 */
function rgbOf(value) {
  const m = /^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/.exec(String(value))
  return m ? [1, 2, 3].map((i) => parseInt(m[i], 16)) : null
}

/**
 * A cell's letter with its value and, for an opaque #rrggbb value, its lightness.
 *
 * @param {*} theme The theme the letter comes from.
 * @param {string} letter The letter.
 * @returns {string}
 */
function withLightness(theme, letter) {
  const value = Object.prototype.hasOwnProperty.call(theme.palette, letter) ? theme.palette[letter] : null
  const rgb = value === null ? null : rgbOf(value)
  return `${safe(letter)} (${value === null ? "not in the palette" : safe(value)}${rgb ? ", L " + Math.round(luma(rgb)) : ""})`
}

/**
 * Whether a letter draws a cell: in the palette with a value other than transparent.
 *
 * @param {*} theme The theme.
 * @param {string} letter The letter.
 * @returns {boolean}
 */
function filled(theme, letter) {
  return Object.prototype.hasOwnProperty.call(theme.palette, letter) && theme.palette[letter] !== "transparent"
}

/**
 * Names an axis from the sum s of a row's first and last filled columns.
 *
 * @param {number} s The sum.
 * @returns {string}
 */
function axisName(s) {
  return s % 2 === 0 ? `column ${s / 2} (odd width: c -> ${s}-c)` : `between columns ${(s - 1) / 2} and ${(s + 1) / 2} (even width: c -> ${s}-c)`
}

/**
 * A frame's mirror symmetry: the axis found from the silhouette (the most common sum of each
 * row's first and last filled columns), the rows whose silhouette has another centre, and per
 * row the mirrored pairs (c, s-c) whose letters differ, with their lightness.
 *
 * @param {*} theme A theme from loadTheme.
 * @param {string} phase The phase name.
 * @param {string} frame The frame number.
 * @param {?string} rows An optional row range A-B; by default every row.
 * @returns {string}
 */
export function mirror(theme, phase, frame, rows = null) {
  const frames = framesOf(theme, phase)
  const f = whole(frame, "frame", frames.length - 1)
  const [r0, r1] = rows === null ? [0, theme.rows - 1] : range(rows, "rows", theme.rows - 1)
  const grid = frames[f]
  /** @type {Array<?number>} */
  const sums = []
  /** @type {Map<number, number>} */
  const tally = new Map()
  for (let r = r0; r <= r1; r++) {
    let a = -1, b = -1
    for (let c = 0; c < theme.cols; c++) if (filled(theme, grid[r].charAt(c))) { if (a < 0) a = c; b = c }
    sums[r] = a < 0 ? null : a + b
    if (a >= 0) tally.set(a + b, (tally.get(a + b) || 0) + 1)
  }
  const title = `${phase} frame ${f} of ${frames.length}, ${theme.cols}x${theme.rows}, rows ${r0}-${r1}`
  if (!tally.size) return `${title}\nno filled cell in these rows`
  let s = -1, best = 0
  // Ties go to the sum seen first, from the top row down.
  for (const [k, n] of tally) if (n > best) { s = k; best = n }
  const counted = [...tally.values()].reduce((t, n) => t + n, 0)
  const out = [title, `axis: ${axisName(s)}, from ${best} of ${counted} rows with a cell`]
  const other = []
  for (let r = r0; r <= r1; r++) if (sums[r] !== null && sums[r] !== s) other.push(`${r} (axis ${/** @type {number} */ (sums[r]) / 2})`)
  out.push("rows with another centre: " + (other.length ? other.join(", ") : "none"))
  let total = 0
  const lines = []
  for (let r = r0; r <= r1; r++) {
    for (let c = Math.max(0, s - (theme.cols - 1)); c < s - c; c++) {
      const x = grid[r].charAt(c), y = grid[r].charAt(s - c)
      if (x === y) continue
      total++
      lines.push(`${r},${c}: ${withLightness(theme, x)} | ${r},${s - c}: ${withLightness(theme, y)}`)
    }
  }
  out.push(`${total} pair${total === 1 ? "" : "s"} differ`, ...lines)
  return out.join("\n")
}

/** The largest image file photo reads, in bytes, and the largest side, in pixels. */
export const PNG_MAX_BYTES = 64 << 20, PNG_MAX_SIDE = 8192

/**
 * Decodes a PNG: 8-bit RGB or RGBA, not interlaced, any of the five filters. Ancillary chunks
 * are skipped; any other critical chunk, color type, bit depth or interlace is refused. The
 * inflated data is capped at the exact size the header gives, so a crafted file cannot exhaust
 * memory.
 *
 * @param {Buffer} data The file's bytes.
 * @returns {{w: number, h: number, px: Uint8Array}} The size and the pixels, RGBA row by row.
 * @throws {InspectError} Status 1, naming what is wrong.
 */
export function decodePng(data) {
  const SIG = [137, 80, 78, 71, 13, 10, 26, 10]
  if (data.length < 8 || SIG.some((b, i) => data[i] !== b)) throw new InspectError("not a PNG file", 1)
  let pos = 8, w = 0, h = 0, bpp = 0, ended = false
  const idat = []
  while (!ended) {
    if (pos + 12 > data.length) throw new InspectError("truncated PNG: no IEND chunk", 1)
    const len = data.readUInt32BE(pos), type = data.toString("latin1", pos + 4, pos + 8)
    if (len > data.length - pos - 12) throw new InspectError(`PNG chunk ${safe(type)} runs past the end of the file`, 1)
    const body = data.subarray(pos + 8, pos + 8 + len)
    if (!w && type !== "IHDR") throw new InspectError("PNG does not start with IHDR", 1)
    if (type === "IHDR") {
      if (w || len !== 13) throw new InspectError("bad PNG IHDR chunk", 1)
      w = body.readUInt32BE(0); h = body.readUInt32BE(4)
      const depth = body[8], color = body[9], interlace = body[12]
      if (!w || !h || w > PNG_MAX_SIDE || h > PNG_MAX_SIDE) throw new InspectError(`PNG size ${w}x${h} refused: each side from 1 to ${PNG_MAX_SIDE}`, 1)
      if (depth !== 8) throw new InspectError(`PNG bit depth ${depth} refused: only 8`, 1)
      if (color !== 2 && color !== 6) throw new InspectError(`PNG color type ${color} refused: only RGB (2) or RGBA (6)`, 1)
      if (body[10] !== 0 || body[11] !== 0) throw new InspectError("PNG compression or filter method refused: only 0", 1)
      if (interlace !== 0) throw new InspectError("interlaced PNG refused", 1)
      bpp = color === 6 ? 4 : 3
    } else if (type === "IDAT") idat.push(body)
    else if (type === "IEND") ended = true
    else if (!(data[pos + 4] & 0x20)) throw new InspectError(`PNG critical chunk ${safe(type)} refused`, 1)
    pos += 12 + len
  }
  const stride = w * bpp, size = h * (1 + stride)
  let raw
  try { raw = inflateSync(Buffer.concat(idat), { maxOutputLength: size }) } catch (e) { throw new InspectError("PNG image data cannot be inflated, or is larger than its size", 1) }
  if (raw.length !== size) throw new InspectError("truncated PNG image data", 1)
  const cur = new Uint8Array(stride), prev = new Uint8Array(stride), px = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    const at = y * (1 + stride), filter = raw[at]
    if (filter > 4) throw new InspectError(`PNG filter ${filter} refused`, 1)
    for (let i = 0; i < stride; i++) {
      const x = raw[at + 1 + i], a = i >= bpp ? cur[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0
      let v = x
      if (filter === 1) v = x + a
      else if (filter === 2) v = x + b
      else if (filter === 3) v = x + ((a + b) >> 1)
      else if (filter === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c)
        v = x + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)
      }
      cur[i] = v & 255
    }
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4
      px[o] = cur[x * bpp]; px[o + 1] = cur[x * bpp + 1]; px[o + 2] = cur[x * bpp + 2]; px[o + 3] = bpp === 4 ? cur[x * bpp + 3] : 255
    }
    prev.set(cur)
  }
  return { w, h, px }
}

/**
 * Reads and decodes a PNG file, refusing one over the size limit before reading it.
 *
 * @param {string} file The path.
 * @param {number} [maxBytes] The size limit, PNG_MAX_BYTES unless a test lowers it.
 * @returns {{w: number, h: number, px: Uint8Array}}
 * @throws {InspectError} Status 1 when it cannot be read or decoded.
 */
export function readPng(file, maxBytes = PNG_MAX_BYTES) {
  let data
  let fd = -1
  try {
    // Non-blocking, so opening a fifo returns at once and is refused below instead of waiting
    // for a writer; reading a regular file is not affected.
    fd = openSync(file, constants.O_RDONLY | constants.O_NONBLOCK)
    // A regular file only: a device or a fifo has no size to check and may never end.
    const st = fstatSync(fd)
    if (!st.isFile()) throw new InspectError(`${safe(file)}: not a regular file`, 1)
    if (st.size > maxBytes) throw new InspectError(`${safe(file)}: ${st.size} bytes, over the ${maxBytes} a PNG may have`, 1)
    // Read at most one byte past the size checked, so a file that grows meanwhile is refused.
    const buf = Buffer.alloc(st.size + 1)
    let n = 0, got = 0
    while (n < buf.length && (got = readSync(fd, buf, n, buf.length - n, null)) > 0) n += got
    if (n > st.size) throw new InspectError(`${safe(file)}: grew while it was read`, 1)
    data = buf.subarray(0, n)
  } catch (e) {
    if (e instanceof InspectError) throw e
    throw new InspectError(`cannot read ${safe(file)}`, 1)
  } finally {
    if (fd >= 0) closeSync(fd)
  }
  try { return decodePng(data) } catch (e) {
    if (e instanceof InspectError) throw new InspectError(`${safe(file)}: ${e.message}`, 1)
    throw e
  }
}

/**
 * The palette letter nearest a color, by the pipeline's distance (2dR² + 4dG² + 3dB², codixel's
 * P.nearest), among the theme's opaque #rrggbb values.
 *
 * @param {*} theme A theme from loadTheme.
 * @param {number[]} rgb The color.
 * @returns {string} The letter with its value, or "none" for a palette with no such value.
 */
function nearestLetter(theme, rgb) {
  let best = null, bd = Infinity
  for (const k of Object.keys(theme.palette)) {
    const p = rgbOf(theme.palette[k])
    if (!p) continue
    const d = 2 * (rgb[0] - p[0]) ** 2 + 4 * (rgb[1] - p[1]) ** 2 + 3 * (rgb[2] - p[2]) ** 2
    if (d < bd) { bd = d; best = k }
  }
  return best === null ? "none" : `${safe(best)} (${safe(theme.palette[best])})`
}

/**
 * Reads --crop k,x0,y0.
 *
 * @param {string} text The argument.
 * @returns {number[]} [k, x0, y0].
 * @throws {InspectError} Status 2 for a malformed crop.
 */
export function cropOf(text) {
  const m = /^(\d{1,6}(?:\.\d{1,9})?),(-?\d{1,6}),(-?\d{1,6})$/.exec(String(text))
  if (!m || !(Number(m[1]) > 0)) throw new InspectError(`--crop must be k,x0,y0 (k > 0 pixels a cell, x0 and y0 whole numbers), not ${safe(text)}`, 2)
  return [Number(m[1]), Number(m[2]), Number(m[3])]
}

/**
 * Reads --band A-B: fractional rows of the 40-cell grid, A before B.
 *
 * @param {string} text The argument.
 * @returns {number[]} [A, B].
 * @throws {InspectError} Status 2 for a malformed band.
 */
function bandOf(text) {
  const m = /^(\d{1,2}(?:\.\d{1,6})?)-(\d{1,2}(?:\.\d{1,6})?)$/.exec(String(text))
  const a = m ? Number(m[1]) : NaN, b = m ? Number(m[2]) : NaN
  if (!(a < b && b <= 40)) throw new InspectError(`--band must be rows A-B from 0 to 40 with A before B, such as 18.25-19.2, not ${safe(text)}`, 2)
  return [a, b]
}

/**
 * Measures one rectangle of the image: pixel count, skipped pixels, mean, minimum and 10th
 * percentile lightness, and the optional below-count and nearest letters.
 *
 * @param {{w: number, h: number, px: Uint8Array}} img The image.
 * @param {number} xa First pixel column.
 * @param {number} xb Pixel column after the last.
 * @param {number} ya First pixel row.
 * @param {number} yb Pixel row after the last.
 * @param {?number} below The threshold, or null.
 * @param {*} theme A theme for the nearest letter, or null.
 * @returns {string}
 */
function measureRect(img, xa, xb, ya, yb, below, theme) {
  /** @type {number[][]} */
  const px = []
  // Only the part inside the image is walked; the rest is counted from its area, so a crop far
  // outside the image costs nothing.
  const x0 = Math.max(xa, 0), x1 = Math.min(xb, img.w), y0 = Math.max(ya, 0), y1 = Math.min(yb, img.h)
  let skipped = Math.max(0, xb - xa) * Math.max(0, yb - ya) - Math.max(0, x1 - x0) * Math.max(0, y1 - y0)
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const o = (y * img.w + x) * 4
      if (!img.px[o + 3]) { skipped++; continue }
      px.push([img.px[o], img.px[o + 1], img.px[o + 2]])
    }
  }
  const head = `${px.length} px` + (skipped ? ` (${skipped} skipped)` : "")
  if (!px.length) return head
  /**
   * Each channel's mean, rounded.
   *
   * @param {number[][]} list The pixels.
   * @returns {number[]}
   */
  const mean = (list) => [0, 1, 2].map((i) => Math.round(list.reduce((t, c) => t + c[i], 0) / list.length))
  const ls = px.map(luma).sort((a, b) => a - b)
  const parts = [head, `mean ${Math.round(ls.reduce((t, l) => t + l, 0) / ls.length)}`, `min ${Math.round(ls[0])}`,
                 `p10 ${Math.round(ls[Math.ceil(0.1 * ls.length) - 1])}`]
  const dark = below === null ? [] : px.filter((c) => luma(c) < below)
  if (below !== null) parts.push(`below ${below}: ${dark.length}`)
  if (theme) {
    parts.push(`nearest ${nearestLetter(theme, mean(px))}`)
    if (below !== null && dark.length) parts.push(`dark nearest ${nearestLetter(theme, mean(dark))}`)
  }
  return parts.join(", ")
}

/**
 * A reference image under the 40-cell grid of the drafts' pipeline: cell (c, r) covers the pixels
 * with x in [x0 + floor(c*k), x0 + floor((c+1)*k)) and y likewise, as pipe.js's cellPixels on its
 * crop. One line per cell, or with a band one line per column over y in [y0 + floor(A*k),
 * y0 + floor(B*k)). Pixels outside the image or with alpha 0 are skipped and counted.
 *
 * @param {{w: number, h: number, px: Uint8Array}} img The image, from decodePng.
 * @param {{crop: string, rows?: ?string, band?: ?string, cols: string, below?: ?string, theme?: *}} opt
 *     The options as given on the command line, and the theme from loadTheme or null.
 * @returns {string}
 * @throws {InspectError} Status 2 for bad options.
 */
export function photo(img, opt) {
  if (opt.cols == null) throw new InspectError("photo needs --cols A-B", 2)
  if ((opt.rows == null) === (opt.band == null)) throw new InspectError("photo needs either --rows A-B or --band A-B, not both", 2)
  const [k, x0, y0] = cropOf(opt.crop)
  const [c0, c1] = range(opt.cols, "cols", 39)
  const below = opt.below == null ? null : whole(opt.below, "--below", 255)
  const theme = opt.theme || null
  const x = (/** @type {number} */ c) => x0 + Math.floor(c * k)
  const out = [`image ${img.w}x${img.h}, crop k=${k} x0=${x0} y0=${y0}, lightness 0.3R + 0.59G + 0.11B`]
  if (opt.band != null) {
    const [a, b] = bandOf(opt.band)
    out.push(`band rows ${a}-${b} (pixel rows ${y0 + Math.floor(a * k)}-${y0 + Math.floor(b * k) - 1})`)
    for (let c = c0; c <= c1; c++) out.push(`col ${c}: ` + measureRect(img, x(c), x(c + 1), y0 + Math.floor(a * k), y0 + Math.floor(b * k), below, theme))
    return out.join("\n")
  }
  const [r0, r1] = range(/** @type {string} */ (opt.rows), "rows", 39)
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) out.push(`${r},${c}: ` + measureRect(img, x(c), x(c + 1), y0 + Math.floor(r * k), y0 + Math.floor((r + 1) * k), below, theme))
  }
  return out.join("\n")
}

/**
 * Runs a command without a shell and returns its stdout.
 *
 * @param {string} cmd The program.
 * @param {string[]} args Its arguments.
 * @returns {{ok: boolean, out: string}} ok false when it could not run or exited non-zero; out
 *     is then its stdout and stderr, or why it could not run.
 */
function run(cmd, args) {
  try {
    return { ok: true, out: execFileSync(cmd, args, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 }) }
  } catch (e) {
    const err = /** @type {*} */ (e)
    const out = (String(err.stdout || "") + String(err.stderr || "")).trim() || String(err.message)
    return { ok: false, out: out }
  }
}

/**
 * Warns on stderr when the theme files are out of date with tools/art/ (or the check cannot run).
 *
 * @param {string} root The repository to check.
 */
function staleCheck(root) {
  const r = run("python3", [root + "tools/draw-themes.py", "--check"])
  if (r.ok) return
  process.stderr.write("grid-inspect: warning: tools/draw-themes.py --check did not pass, the frames may be out of date with tools/art/:\n" +
                       r.out.split("\n").map((l) => "  " + safe(l)).join("\n") + "\n")
}

/**
 * Resolves the theme argument: a shipped name, or a path ending in .json.
 *
 * @param {string} arg The argument.
 * @returns {{file: string, name: ?string}} The file, and the shipped name when it is one.
 * @throws {InspectError} Status 2 for anything else.
 */
function resolveTheme(arg) {
  if (L.isThemeName(arg)) return { file: ROOT + "themes/" + arg + ".json", name: arg }
  if (!String(arg).endsWith(".json")) throw new InspectError(`theme must be a shipped name or a path ending in .json, not ${safe(arg)}`, 2)
  const file = resolve(process.cwd(), arg)
  const m = /^themes\/([^/]+)\.json$/.exec(file.startsWith(ROOT) ? file.slice(ROOT.length) : "")
  return { file: file, name: m && L.isThemeName(m[1]) ? m[1] : null }
}

/**
 * Parses a theme file's text.
 *
 * @param {string} text The text.
 * @param {string} where Where it came from, for the message.
 * @returns {*} The theme from loadTheme.
 * @throws {InspectError} Status 1 for broken JSON or no sprite.
 */
function parseTheme(text, where) {
  let raw
  try { raw = JSON.parse(text) } catch (e) { throw new InspectError(`${safe(where)}: not valid JSON`, 1) }
  try { return loadTheme(raw) } catch (e) { throw new InspectError(`${safe(where)}: no sprite`, 1) }
}

/**
 * Reads a theme from the working tree, with the stale check for a shipped one.
 *
 * @param {string} arg The theme argument.
 * @returns {{theme: *, name: ?string}}
 */
function readTheme(arg) {
  const { file, name } = resolveTheme(arg)
  if (name) staleCheck(ROOT)
  let text
  try { text = readFileSync(file, "utf8") } catch (e) { throw new InspectError(`cannot read ${safe(file)}`, 1) }
  return { theme: parseTheme(text, file), name: name }
}

/**
 * Reads a shipped theme at a git revision.
 *
 * @param {string} name The shipped name.
 * @param {string} rev The revision.
 * @returns {*} The theme from loadTheme.
 * @throws {InspectError} Status 2 for a revision that could be read as an option or move the
 *     path; status 1 when git fails.
 */
function themeAt(name, rev) {
  const why = checkRevision(rev)
  if (why) throw new InspectError(`revision ${safe(rev)} refused: ${why}`, 2)
  let text
  try { text = showAt(rev, `themes/${name}.json`) } catch (e) { throw new InspectError(safe(String(/** @type {*} */ (e).message)), 1) }
  return parseTheme(text, `${rev}:themes/${name}.json`)
}

/**
 * Splits the arguments into positionals and the options that take a value.
 *
 * @param {string[]} args The command line after the command.
 * @param {string[]} allowed The options this command accepts.
 * @param {string[]} [flags] The options among them that take no value; given, they are "".
 * @returns {{pos: string[], opt: Object<string, string>}}
 * @throws {InspectError} Status 2 for an unknown option or one without a value.
 */
function parseArgs(args, allowed, flags = []) {
  const pos = [], opt = /** @type {Object<string, string>} */ ({})
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith("--")) { pos.push(args[i]); continue }
    const name = args[i].slice(2)
    if (flags.includes(name)) { opt[name] = ""; continue }
    if (!allowed.includes(name)) throw new InspectError(`unknown option ${safe(args[i])}\n${USAGE}`, 2)
    if (i + 1 >= args.length) throw new InspectError(`${safe(args[i])} needs a value`, 2)
    opt[name] = args[++i]
  }
  return { pos, opt }
}

/**
 * Runs one command.
 *
 * @param {string[]} argv The command line after the script.
 * @returns {string} What to print.
 * @throws {InspectError} On bad usage or unreadable data.
 */
export function main(argv) {
  const [cmd, ...rest] = argv
  /**
   * Checks the number of positionals.
   *
   * @param {string[]} pos The positionals.
   * @param {number[]} counts The accepted counts.
   */
  const need = (pos, counts) => { if (!counts.includes(pos.length)) throw new InspectError(USAGE, 2) }
  if (cmd === "show") {
    const { pos, opt } = parseArgs(rest, ["rows", "cols", "mean"], ["mean"])
    need(pos, [3])
    return show(readTheme(pos[0]).theme, pos[1], pos[2], opt.rows ?? null, opt.cols ?? null, opt.mean !== undefined)
  }
  if (cmd === "diff") {
    const { pos, opt } = parseArgs(rest, ["ref", "bands"])
    need(pos, [1, 3, 4])
    if (pos.length === 4) {
      if (opt.ref !== undefined) throw new InspectError("--ref compares one frame with itself at a revision: give one frame", 2)
      return diff(readTheme(pos[0]).theme, pos[1], pos[2], pos[3], opt.bands ?? null)
    }
    const rev = opt.ref ?? "HEAD"
    if (!L.isThemeName(pos[0])) throw new InspectError("a revision can be read only for a shipped theme name, not a path", 2)
    if (pos.length === 1) {
      if (opt.bands !== undefined) throw new InspectError("--bands needs one frame: give a phase and a frame", 2)
      const then = themeAt(pos[0], rev)
      return diffTheme(then, readTheme(pos[0]).theme, pos[0], rev)
    }
    const { theme } = readTheme(pos[0])
    return diffSince(themeAt(pos[0], rev), theme, pos[1], pos[2], rev, opt.bands ?? null)
  }
  if (cmd === "find") {
    const { pos } = parseArgs(rest, [])
    need(pos, [2])
    return find(readTheme(pos[0]).theme, pos[1])
  }
  if (cmd === "palette") {
    const { pos } = parseArgs(rest, [])
    need(pos, [1])
    return palette(readTheme(pos[0]).theme)
  }
  if (cmd === "phases") {
    const { pos } = parseArgs(rest, [])
    need(pos, [1])
    return phases(readTheme(pos[0]).theme)
  }
  if (cmd === "mirror") {
    const { pos, opt } = parseArgs(rest, ["rows"])
    need(pos, [3])
    return mirror(readTheme(pos[0]).theme, pos[1], pos[2], opt.rows ?? null)
  }
  if (cmd === "photo") {
    const { pos, opt } = parseArgs(rest, ["crop", "rows", "band", "cols", "below", "theme"])
    need(pos, [1])
    if (opt.crop === undefined) throw new InspectError("photo needs --crop k,x0,y0", 2)
    // Options first, so a usage error never waits on reading the image or the theme.
    photo({ w: 0, h: 0, px: new Uint8Array(0) }, { ...opt, theme: null })
    const theme = opt.theme === undefined ? null : readTheme(opt.theme).theme
    return photo(readPng(pos[0]), { ...opt, theme: theme })
  }
  throw new InspectError(USAGE, 2)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // A reader that stops early (`| head`) is not an error.
  process.stdout.on("error", (e) => { if (e.code === "EPIPE") process.exit(0); else throw e })
  try {
    process.stdout.write(main(process.argv.slice(2)) + "\n")
  } catch (e) {
    if (!(e instanceof InspectError)) throw e
    process.stderr.write("grid-inspect: " + e.message + "\n")
    process.exitCode = e.status
  }
}
