#!/usr/bin/env node
// Measures the code for a refactor round, read only: the size of each function against its
// file's median, the string literals compared with ===, !==, ==, != or after `case`, and the
// number literals repeated in at least three places.
//   tools/code-metrics.mjs [file...]
// With no file it reads logic/*.mjs, the root *.qml and components/*.qml.
// There is no parser: one pass blanks comments and string, template and regex literals, keeping
// line breaks (so line numbers stay right) and the quotes around each string literal, and the
// three measures read what is left. Limits: arrow functions are not measured; a `/` starts a
// regex literal when it follows an operator, an opening bracket or a keyword such as `return`,
// which is a heuristic. A measuring aid for the ominous-refactor skill, not a check: nothing
// fails on its numbers. It writes no file and runs no program.
// Exit status: 0 done, 1 a file cannot be read, 2 bad usage.
import { readFileSync, readdirSync } from "node:fs"
import { relative, resolve } from "node:path"
import { fileURLToPath, pathToFileURL } from "node:url"

const ROOT = fileURLToPath(new URL("../", import.meta.url))
// A function is listed when it has at least MIN_LINES lines and MIN_RATIO times its file's median.
const MIN_LINES = 20
const MIN_RATIO = 3
// A number is listed when it appears in at least MIN_PLACES places (0, 1 and 2 never are).
const MIN_PLACES = 3
const REGEX_KEYWORDS = new Set(["return", "typeof", "case", "in", "of", "delete", "void", "throw",
  "new", "instanceof", "else", "do", "yield", "await"])
const USAGE = "usage: tools/code-metrics.mjs [file...]\n" +
  "With no file: logic/*.mjs, the root *.qml and components/*.qml."

/**
 * Blanks comments and string, template and regex literals, keeping line breaks and the quotes
 * around each string literal: one character out for each character in.
 *
 * @param {string} text The source.
 * @returns {{code: string, strings: Map<number, string>, closes: Map<number, number>}} The
 *   blanked text, the content of each closed string literal by the index of its closing quote,
 *   and the index of each closing quote by the index of its opening one.
 */
export function blank(text) {
  /** @type {string[]} */
  const out = []
  /** @type {Map<number, string>} */
  const strings = new Map()
  /** @type {Map<number, number>} */
  const closes = new Map()
  let i = 0
  // The index in `out` of the last character kept that is not white space, or -1.
  let last = -1

  /**
   * Copies the next character, or a space in its place (a line break stays), and moves on.
   *
   * @param {boolean} keep Whether to copy the character itself.
   */
  function take(keep) {
    const c = text[i++]
    out.push(keep || c === "\n" ? c : " ")
    if (keep && !/\s/.test(c)) last = out.length - 1
  }

  /**
   * Whether a `/` here starts a regex literal: after an operator, an opening bracket, a keyword
   * such as `return`, or at the start.
   *
   * @returns {boolean} True for a regex literal, false for a division.
   */
  function regexAllowed() {
    let k = last
    if (k < 0) return true
    if (!/[\w$]/.test(out[k])) return /[(,=:[!&|?{};+\-*%<>~^]/.test(out[k])
    let word = ""
    while (k >= 0 && /[\w$]/.test(out[k])) word = out[k--] + word
    return REGEX_KEYWORDS.has(word)
  }

  /**
   * Reads a string literal from its opening quote; its quotes stay unless inside a template.
   *
   * @param {string} quote The quote character.
   * @param {boolean} hidden Inside a template's `${...}`: blank the quotes too and record nothing.
   */
  function quoted(quote, hidden) {
    const open = i
    take(!hidden)
    let raw = ""
    while (i < text.length && text[i] !== quote && text[i] !== "\n") {
      if (text[i] === "\\" && i + 1 < text.length) { raw += text[i]; take(false) }
      raw += text[i]
      take(false)
    }
    if (text[i] !== quote) return
    if (!hidden) { strings.set(i, raw); closes.set(open, i) }
    take(!hidden)
  }

  /** Blanks a template literal from its backtick, the code of its `${...}` included. */
  function template() {
    take(false)
    while (i < text.length && text[i] !== "`") {
      if (text[i] === "\\") { take(false); if (i < text.length) take(false) }
      else if (text[i] === "$" && text[i + 1] === "{") {
        take(false); take(false)
        code(true)
        if (i < text.length) take(false)
      } else take(false)
    }
    if (i < text.length) take(false)
  }

  /** Blanks a regex literal from its opening slash, its flags included; it never spans lines. */
  function regex() {
    take(false)
    let inClass = false
    while (i < text.length && text[i] !== "\n") {
      const c = text[i]
      if (c === "\\") { take(false); if (i < text.length && text[i] !== "\n") take(false); continue }
      if (c === "[") inClass = true
      else if (c === "]") inClass = false
      else if (c === "/" && !inClass) { take(false); break }
      take(false)
    }
    while (i < text.length && /[a-z]/i.test(text[i])) take(false)
  }

  /**
   * Reads code up to the end, or inside a template's `${...}` up to its closing brace, which
   * it leaves for the caller.
   *
   * @param {boolean} hidden Inside a template: everything is blanked.
   */
  function code(hidden) {
    let depth = 0
    while (i < text.length) {
      const c = text[i]
      const d = text[i + 1]
      if (c === "/" && d === "/") { while (i < text.length && text[i] !== "\n") take(false) }
      else if (c === "/" && d === "*") {
        const end = text.indexOf("*/", i + 2)
        const stop = end < 0 ? text.length : end + 2
        while (i < stop) take(false)
      } else if (c === '"' || c === "'") quoted(c, hidden)
      else if (c === "`") template()
      else if (c === "/" && regexAllowed()) regex()
      else {
        if (hidden && c === "}" && depth === 0) return
        if (c === "{") depth++
        else if (c === "}") depth--
        take(!hidden)
      }
    }
  }

  code(false)
  return { code: out.join(""), strings: strings, closes: closes }
}

/**
 * Pairs every bracket of one kind with the one that closes it, in one pass.
 *
 * @param {string} code The blanked text.
 * @param {string} open The opening bracket.
 * @param {string} close The closing bracket.
 * @returns {Map<number, number>} The index of each closing bracket by its opening one's; an
 *   opening bracket never closed is missing.
 */
function pairs(code, open, close) {
  /** @type {Map<number, number>} */
  const map = new Map()
  /** @type {number[]} */
  const stack = []
  for (let k = 0; k < code.length; k++) {
    if (code[k] === open) stack.push(k)
    else if (code[k] === close && stack.length > 0) map.set(/** @type {number} */ (stack.pop()), k)
  }
  return map
}

/**
 * A function that gives the 1-based line of an index, by a binary search over the line starts.
 *
 * @param {string} code The text.
 * @returns {(index: number) => number} The line of an index.
 */
function lineFinder(code) {
  const starts = [0]
  for (let k = 0; k < code.length; k++) if (code[k] === "\n") starts.push(k + 1)
  return (index) => {
    let lo = 0
    let hi = starts.length - 1
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1
      if (starts[mid] <= index) lo = mid
      else hi = mid - 1
    }
    return lo + 1
  }
}

/**
 * Measures one source text.
 *
 * @param {string} text The source.
 * @returns {{functions: {name: string, line: number, lines: number}[],
 *   comparisons: {value: string, line: number}[], numbers: {value: string, line: number}[]}}
 *   Each function written with the `function` keyword (its line, and its lines from the opening
 *   brace to the closing one), each string literal compared, and each number literal other
 *   than 0, 1 and 2, in the order of the text.
 */
export function scanText(text) {
  const { code, strings, closes } = blank(text)
  const lineAt = lineFinder(code)
  const parens = pairs(code, "(", ")")
  const braces = pairs(code, "{", "}")
  const functions = []
  for (const m of code.matchAll(/\bfunction\b\s*\*?\s*([\w$]*)\s*\(/g)) {
    const params = parens.get((m.index ?? 0) + m[0].length - 1)
    if (params === undefined) continue
    const open = code.indexOf("{", params)
    // Between the parameters and the body, only a QML return type.
    if (open < 0 || !/^\s*(?::\s*[\w$.<>]+\s*)?$/.test(code.slice(params + 1, open))) continue
    const close = braces.get(open)
    if (close === undefined) continue
    functions.push({ name: m[1] || "(anonymous)", line: lineAt(m.index ?? 0),
      lines: lineAt(close) - lineAt(open) + 1 })
  }
  // A string literal right after an operator or `case` starts at its opening quote; one right
  // before an operator is found by its closing quote.
  const found = []
  for (const m of code.matchAll(/(?:===|!==|==|!=|\bcase)\s*["']/g)) {
    const end = closes.get((m.index ?? 0) + m[0].length - 1)
    if (end !== undefined) found.push(end)
  }
  for (const m of code.matchAll(/["']\s*(?:===|!==|==|!=)/g)) if (strings.has(m.index ?? 0)) found.push(m.index ?? 0)
  const comparisons = [...new Set(found)].sort((a, b) => a - b)
    .map((end) => ({ value: strings.get(end) ?? "", line: lineAt(end) }))
  const numbers = []
  for (const m of code.matchAll(/(?<![\w$.])(?:0[xX][\da-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)(?![\w$])/g))
    if (![0, 1, 2].includes(Number(m[0]))) numbers.push({ value: m[0], line: lineAt(m.index ?? 0) })
  return { functions: functions, comparisons: comparisons, numbers: numbers }
}

/**
 * The median of some numbers.
 *
 * @param {number[]} values The numbers.
 * @returns {number} The median, or 0 for none.
 */
function median(values) {
  if (values.length === 0) return 0
  const s = [...values].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

/**
 * Counts a key once more, with the file it was found in.
 *
 * @param {Map<string, {count: number, files: Set<string>}>} map The counts.
 * @param {string} key The key.
 * @param {string} file The file's name.
 */
function count(map, key, file) {
  const entry = map.get(key) ?? { count: 0, files: new Set() }
  entry.count++
  entry.files.add(file)
  map.set(key, entry)
}

/**
 * The counts as lines, largest first, then by key.
 *
 * @param {Map<string, {count: number, files: Set<string>}>} map The counts.
 * @param {(key: string) => string} label How a key is written.
 * @param {number} min The smallest count listed.
 * @returns {string[]} One indented line per key.
 */
function countLines(map, label, min) {
  return [...map].filter(([, e]) => e.count >= min)
    .sort((a, b) => b[1].count - a[1].count || (a[0] < b[0] ? -1 : 1))
    .map(([k, e]) => "  " + label(k) + ": " + e.count + " in " + [...e.files].join(", "))
}

/**
 * The three measures over some files, as plain text.
 *
 * @param {{name: string, text: string}[]} files Each file's name, as printed, and its text.
 * @returns {string} Three sections: function sizes, literal comparisons, repeated numbers.
 */
export function report(files) {
  const big = []
  /** @type {Map<string, {count: number, files: Set<string>}>} */
  const literals = new Map()
  /** @type {Map<string, {count: number, files: Set<string>}>} */
  const numbers = new Map()
  const perFile = []
  for (const f of files) {
    const s = scanText(f.text)
    const mid = median(s.functions.map((fn) => fn.lines))
    for (const fn of s.functions)
      if (fn.lines >= MIN_LINES && fn.lines >= MIN_RATIO * mid) big.push({ ...fn, file: f.name, median: mid })
    for (const c of s.comparisons) count(literals, c.value, f.name)
    if (s.comparisons.length > 0) perFile.push(f.name + " " + s.comparisons.length)
    for (const n of s.numbers) count(numbers, n.value, f.name)
  }
  big.sort((a, b) => b.lines - a.lines)
  const none = (lines) => lines.length > 0 ? lines : ["  (none)"]
  return [
    "Function sizes (at least " + MIN_LINES + " lines and " + MIN_RATIO + " times the file's median, largest first)",
    ...none(big.map((f) => "  " + f.file + ":" + f.line + " " + f.name + ": " + f.lines + " lines (file median " + f.median + ")")),
    "",
    "Literal comparisons (string literals after or before ===, !==, ==, != and after case)",
    ...none(countLines(literals, (k) => '"' + k + '"', 1)),
    "  per file: " + (perFile.join(", ") || "none"),
    "",
    "Repeated numbers (in at least " + MIN_PLACES + " places, other than 0, 1 and 2)",
    ...none(countLines(numbers, (k) => k, MIN_PLACES)),
  ].join("\n")
}

/**
 * The files read when none is given: logic/*.mjs, the root *.qml and components/*.qml.
 *
 * @returns {string[]} Their absolute paths, sorted within each folder.
 */
function defaultFiles() {
  const pick = (dir, ext) => readdirSync(ROOT + dir).filter((f) => f.endsWith(ext)).sort().map((f) => ROOT + dir + f)
  return [...pick("logic/", ".mjs"), ...pick("", ".qml"), ...pick("components/", ".qml")]
}

/**
 * Runs the tool.
 *
 * @param {string[]} argv The arguments: files, or none for the default files.
 * @param {(text: string) => void} out Prints the report or the usage.
 * @param {(text: string) => void} err Prints an error.
 * @returns {number} The exit status: 0 done, 1 a file cannot be read, 2 bad usage.
 */
export function main(argv, out, err) {
  if (argv.includes("--help") || argv.includes("-h")) { out(USAGE); return 0 }
  const option = argv.find((a) => a.startsWith("-"))
  if (option !== undefined) { err("code-metrics: unknown option " + JSON.stringify(option) + "\n" + USAGE); return 2 }
  const files = []
  for (const p of argv.length > 0 ? argv : defaultFiles()) {
    try {
      files.push({ name: relative(ROOT, resolve(p)), text: readFileSync(resolve(p), "utf8") })
    } catch (e) {
      err("code-metrics: cannot read " + JSON.stringify(p) + " (" + (/** @type {any} */ (e).code || "error") + ")")
      return 1
    }
  }
  out(report(files))
  return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // A reader that stops early (`| head`) is not an error.
  process.stdout.on("error", (e) => { if (/** @type {any} */ (e).code === "EPIPE") process.exit(0); else throw e })
  process.exitCode = main(process.argv.slice(2), (s) => process.stdout.write(s + "\n"), (s) => process.stderr.write(s + "\n"))
}
