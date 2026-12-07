#!/usr/bin/env node
// Inspects the pixel grids of a theme, read only: a frame or a crop of it, the cells that differ
// between two frames or since a git revision, where a letter or color sits, and the palette.
//   tools/grid-inspect.mjs show    <theme> <phase> <frame> [--rows A-B] [--cols A-B]
//   tools/grid-inspect.mjs diff    <theme> <phase> <a> <b> [--bands A-B,C-D,...]
//   tools/grid-inspect.mjs diff    <theme> <phase> <a> [--ref <rev>] [--bands A-B,...]
//   tools/grid-inspect.mjs find    <theme> <letter-or-value>
//   tools/grid-inspect.mjs palette <theme>
// <theme> is a shipped theme name (themes/<name>.json) or a path to a theme file ending in .json.
// The theme goes through Logic.normalizeTheme, so the tool sees what the card sees. Rows, columns
// and frames count from 0; a range A-B includes both ends. Before reading a shipped theme from
// the working tree it runs `tools/draw-themes.py --check` (which writes nothing) and warns when
// the theme files are out of date with tools/art/. It writes no file.
// Exit status: 0 done, 1 the theme cannot be read or has no sprite, or git failed; 2 bad usage.
// Agents: .claude/skills/ominous-theme/inspect.md.
import { readFileSync } from "node:fs"
import { execFileSync } from "node:child_process"
import vm from "node:vm"
import { fileURLToPath, pathToFileURL } from "node:url"
import { resolve } from "node:path"

const ROOT = fileURLToPath(new URL("../", import.meta.url))
const L = {}
vm.runInNewContext(readFileSync(new URL("../Logic.js", import.meta.url), "utf8").replace(".pragma library", ""), L)
const PHASES = ["relaxed", "tense", "angry"]

const USAGE = `usage:
  tools/grid-inspect.mjs show    <theme> <phase> <frame> [--rows A-B] [--cols A-B]
  tools/grid-inspect.mjs diff    <theme> <phase> <a> <b> [--bands A-B,C-D,...]
  tools/grid-inspect.mjs diff    <theme> <phase> <a> [--ref <rev>] [--bands A-B,...]
  tools/grid-inspect.mjs find    <theme> <letter-or-value>
  tools/grid-inspect.mjs palette <theme>
<theme>: a shipped theme name, or a path to a theme file ending in .json.
<phase>: relaxed, tense or angry. Numbers count from 0; A-B includes both ends.
diff with one frame compares it with the same frame at HEAD, or at --ref <rev>.`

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
 * @returns {string}
 */
export function show(theme, phase, frame, rows = null, cols = null) {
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
  return out.join("\n")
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
  let count = 0
  for (let r = 0; r < left.rows; r++) {
    for (let c = 0; c < left.cols; c++) {
      if (x[r][c] === y[r][c]) continue
      count++
      const line = `${r},${c}: ${withValue(left, x[r][c])} -> ${withValue(right, y[r][c])}`
      const g = groups.findIndex(([r0, r1]) => r >= r0 && r <= r1)
      ;(g < 0 ? outside : lines[g]).push(line)
    }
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
 * Runs a command without a shell and returns its stdout.
 *
 * @param {string} cmd The program.
 * @param {string[]} args Its arguments.
 * @returns {{ok: boolean, out: string}} ok false when it could not run or exited non-zero; out
 *     is then its stdout and stderr, or why it could not run.
 */
function run(cmd, args) {
  // Without the GIT_ variables a git hook exports (GIT_DIR, GIT_WORK_TREE...), git finds the
  // repository from ROOT, the one this tool belongs to.
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")))
  try {
    return { ok: true, out: execFileSync(cmd, args, { cwd: ROOT, env: env, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 64 << 20 }) }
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
  if (!rev || rev.startsWith("-") || rev.includes(":") || /[^\x20-\x7e]/.test(rev)) {
    throw new InspectError(`revision ${safe(rev)} refused: it must not be empty, start with -, contain : or hold characters outside printable ASCII`, 2)
  }
  const r = run("git", ["show", `${rev}:themes/${name}.json`])
  if (!r.ok) throw new InspectError(`git show ${safe(rev)}:themes/${name}.json failed: ${safe(r.out)}`, 1)
  return parseTheme(r.out, `${rev}:themes/${name}.json`)
}

/**
 * Splits the arguments into positionals and the options that take a value.
 *
 * @param {string[]} args The command line after the command.
 * @param {string[]} allowed The options this command accepts.
 * @returns {{pos: string[], opt: Object<string, string>}}
 * @throws {InspectError} Status 2 for an unknown option or one without a value.
 */
function parseArgs(args, allowed) {
  const pos = [], opt = /** @type {Object<string, string>} */ ({})
  for (let i = 0; i < args.length; i++) {
    if (!args[i].startsWith("--")) { pos.push(args[i]); continue }
    const name = args[i].slice(2)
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
    const { pos, opt } = parseArgs(rest, ["rows", "cols"])
    need(pos, [3])
    return show(readTheme(pos[0]).theme, pos[1], pos[2], opt.rows ?? null, opt.cols ?? null)
  }
  if (cmd === "diff") {
    const { pos, opt } = parseArgs(rest, ["ref", "bands"])
    need(pos, [3, 4])
    if (pos.length === 4) {
      if (opt.ref !== undefined) throw new InspectError("--ref compares one frame with itself at a revision: give one frame", 2)
      return diff(readTheme(pos[0]).theme, pos[1], pos[2], pos[3], opt.bands ?? null)
    }
    const rev = opt.ref ?? "HEAD"
    if (!L.isThemeName(pos[0])) throw new InspectError("a revision can be read only for a shipped theme name, not a path", 2)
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
