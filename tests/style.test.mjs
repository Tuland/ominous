// Every function, component and script carries a doc comment in the repository's style
// (docs/contributing/development.md, "Code style"): JSDoc in logic/, view/ and QML, the Google Shell Style Guide
// in scripts, Google docstrings in Python. These checks read the source as text: they prove
// a comment is there and names each parameter, not that it is true.
import { lstatSync, readdirSync } from "node:fs"
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { posix } from "node:path"
import { L, V, read } from "./helpers.mjs"

const list = (dir, ext) => readdirSync(new URL("../" + dir + "/", import.meta.url)).filter((f) => f.endsWith(ext)).map((f) => dir + "/" + f)

/** Everything under a folder of modules, its subfolders included, by repository path. */
const entriesOf = (dir) => readdirSync(new URL("../" + dir + "/", import.meta.url), { recursive: true }).map((f) => dir + "/" + f).sort()

/** The folders of ES modules QML loads, and what tests call the exports of each. */
const MODULE_FOLDERS = { logic: L, view: V }

/** Every module of logic/ and view/, their subfolders included. */
const shippedModules = () => Object.keys(MODULE_FOLDERS).flatMap(entriesOf).filter((f) => f.endsWith(".mjs"))

/**
 * The comment block that ends on the line directly above line `i`, or "" when there is none.
 *
 * @param {string[]} lines The file's lines.
 * @param {number} i The index of the declaration's line.
 * @returns {string}
 */
function blockAbove(lines, i) {
  if (!/\*\/\s*$/.test(lines[i - 1] || "")) return ""
  let j = i - 1
  while (j >= 0 && !/^\s*\/\*\*/.test(lines[j])) j--
  return j < 0 ? "" : lines.slice(j, i).join("\n")
}

describe("logic/ and view/", () => {
  const files = shippedModules()
  const fns = files.flatMap((file) => {
    const lines = read(file).split("\n")
    return lines.map((l, i) => [file, lines, i, /^(?:export )?function (\w+)\(([^)]*)\)/.exec(l)]).filter(([, , , m]) => m)
  })

  test("has its functions", () => assert.ok(fns.length >= 30, "found the functions"))

  // The shell's QML engine has no Intl, and node does: a use would pass the tests and fail live.
  test("never uses Intl", () => {
    for (const file of files) assert.doesNotMatch(read(file), /\bIntl\b/, file)
  })

  for (const file of files)
    test(file + " opens with a // comment", () => assert.match(read(file).split("\n")[0], /^\/\/ \S/, file + " has no // comment on its first line"))

  for (const [file, lines, i, m] of fns) {
    test(file + ": " + m[1] + " has JSDoc with each @param and @returns", () => {
      const doc = blockAbove(lines, i)
      assert.ok(doc !== "", m[1] + " has no /** */ block directly above")
      for (const p of m[2].split(",").map((s) => s.trim()).filter((s) => s !== ""))
        assert.match(doc, new RegExp("@param \\{.*\\} " + p + "\\b"), m[1] + " documents @param " + p)
      assert.match(doc, /@returns \{/, m[1] + " documents @returns")
    })
  }
})

describe("QML", () => {
  for (const file of ["Alert.qml", "Service.qml", "BarWidget.qml", ...list("components", ".qml")]) {
    const lines = read(file).split("\n")

    test(file + " starts its root object with a doc block", () => {
      const root = lines.findIndex((l) => /^[A-Z]\w* \{/.test(l))
      assert.ok(root > 0 && blockAbove(lines, root) !== "", file + " has no /** */ block above its root object")
    })

    test(file + " shows every Text, Label, TextEdit and TextArea as plain text", () => {
      // Qt's default AutoText renders a string that looks like markup as rich text, and rich
      // text loads <img> sources from the network: calendar data must never be parsed. Label is
      // a Text, TextEdit and TextArea show rich text too; TextInput and TextField do not.
      // An element is found wherever it starts (`contentItem: Text {`, `QQC.Label {`), and only
      // its own textFormat counts, not one of a nested element.
      const opening = /(?:^\s*|[:{]\s*)(?:\w+\.)?(Text|Label|TextEdit|TextArea)\s*\{/
      lines.forEach((l, i) => {
        const m = opening.exec(l)
        if (!m) return
        let depth = 0, j = i, own = false
        let line = l.slice(m.index + m[0].length - 1)
        do {
          // Only a textFormat written at depth 1, inside this element and not a nested one.
          for (const f of line.matchAll(/textFormat: Text\.PlainText/g)) {
            const before = line.slice(0, f.index)
            if (depth + (before.match(/\{/g) || []).length - (before.match(/\}/g) || []).length === 1) own = true
          }
          for (const ch of line) depth += ch === "{" ? 1 : ch === "}" ? -1 : 0
          j++
          line = lines[j] || ""
        } while (depth > 0 && j < lines.length)
        assert.ok(own, file + ":" + (i + 1) + " has a " + m[1] + " without its own textFormat: Text.PlainText")
      })
    })

    test(file + " documents every function", () => {
      lines.forEach((l, i) => {
        const m = /^\s*function (\w+)\(/.exec(l)
        if (m) assert.ok(blockAbove(lines, i) !== "", file + ": " + m[1] + " has no /** */ block directly above")
      })
    })
  }
})

describe("scripts", () => {
  for (const file of [...list("tests", ".sh"), ...list("tools", ".sh"), ...list(".githooks", "")]) {
    const text = read(file)
    const lines = text.split("\n")

    test(file + " has a header comment", () => {
      // The sourced tools/capture.sh names its shell for shellcheck instead of a shebang.
      assert.match(lines[0], file === "tools/capture.sh" ? /^# shellcheck shell=bash$/ : /^#!/)
      assert.match(lines[1], /^#/, file + " has no comment right after its first line")
    })

    test(file + " documents every function", () => {
      lines.forEach((l, i) => {
        const m = /^\s*([a-z_]+)\(\) *\{/.exec(l)
        if (!m) return
        // A check in tests/live.sh is described by its `check "..."` line instead.
        if (new RegExp('^\\s*check "[^"\\n]*" ' + m[1] + "\\b", "m").test(text)) return
        assert.match(lines[i - 1] || "", /^\s*#/, file + ": " + m[1] + " has no comment directly above")
      })
    })
  }
})

describe("Node tools", () => {
  // Declarations that need a JSDoc block: `function name(`, `export function name(` and
  // `export const name = (...) =>`, at the start of a line or indented.
  const declaration = /^\s*(?:export\s+)?(?:async\s+)?function\s+(\w+)\(|^\s*export\s+const\s+(\w+)\s*=\s*(?:async\s*)?\(/
  for (const file of list("tools", ".mjs")) {
    const lines = read(file).split("\n")

    test(file + " has a header comment", () => {
      const first = /^#!/.test(lines[0]) ? 1 : 0
      assert.match(lines[first] || "", /^\/\//, file + " has no // comment at the top (after the #! line)")
    })

    test(file + " documents every function", () => {
      const found = lines.map((l, i) => [i, declaration.exec(l)]).filter(([, m]) => m)
      // A module with no function at all has nothing to document.
      if (!/\bfunction\b|=>/.test(lines.join("\n"))) return
      assert.ok(found.length > 0, file + ": found its functions")
      for (const [i, m] of found) {
        assert.ok(blockAbove(lines, i) !== "", file + ": " + (m[1] || m[2]) + " has no /** */ block directly above")
      }
    })
  }
})

describe("Python", () => {
  for (const file of list("tools", ".py")) {
    test(file + " has a docstring on the module and every function", () => {
      const lines = read(file).split("\n")
      assert.match(lines[1], /^"""/, file + " has no module docstring")
      lines.forEach((l, i) => {
        const m = /^\s*def (\w+)\(/.exec(l)
        if (m) assert.match(lines[i + 1] || "", /^\s*"""/, file + ": " + m[1] + " has no docstring")
      })
    })
  }
})

describe("theme colors", () => {
  // Qt 6.12 (Omarchy 4.5 and later) adds a QtQuick `Color` type that can shadow the shell's
  // `Color` singleton when it is written bare; the marketplace's compatibility check flags it
  // (`qt612-unqualified-color`). Every reference goes through `Commons.Color`. Stricter than that
  // check, which knows only some members: any `Color.` not after `.`, a word character or `$`.
  const qml = ["Alert.qml", "Service.qml", "BarWidget.qml", ...list("components", ".qml")]
  // Code only: no block comments, no quoted strings, no `//` comments (strings first, so a `//`
  // inside a URL is not taken for a comment). Template literals stay, so a `${Color.x}` inside
  // one is still seen. ponytail: a `/*` inside a quoted string, or a `//` or `/*` inside a
  // template literal, can hide code after it; a left-to-right tokenizer would close that, if it
  // ever happens in this code (no QML file has a template literal in code today).
  const code = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, '""')
    .replace(/\/\/.*$/gm, "")
  for (const file of qml)
    test(file + " reaches theme colors as Commons.Color", () => {
      const bare = code(read(file)).match(/(?<![.\w$])Color\.\w+/)
      assert.equal(bare, null, file + " has a bare " + (bare && bare[0]) + "; write Commons.Color (import qs.Commons as Commons)")
    })
})

describe("the side a text starts on", () => {
  // Without an alignment, Qt puts a text on the side of its first letter: a Hebrew title would leave
  // the column of an English card.
  for (const file of ["Alert.qml", "components/SettingsPanel.qml"])
    test(file + ": every Text says its alignment", () => {
      const texts = [...read(file).matchAll(/^( *)(?:component \w+: )?Text \{\n([\s\S]*?)^\1\}/gm)].map((m) => m[2])
      assert.equal(texts.length, read(file).match(/\bText \{/g)?.length, "a Text this check does not see")
      for (const t of texts) assert.match(t, /^ *horizontalAlignment: Text\.AlignLeft$/m, t)
    })
})

/**
 * The pattern for one API not allowed: the name after a word boundary, and after it too unless
 * the name ends in "(".
 *
 * @param {string} api A name from the list, such as "eval(" or "Loader".
 * @returns {RegExp}
 */
function apiPattern(api) {
  const name = api.replace(/[.(]/g, "\\$&")
  return new RegExp("\\b" + (api.endsWith("(") ? name.slice(0, -2) + "\\s*\\(" : name + "\\b"))
}

/**
 * The source with comments, and optionally string contents, replaced by spaces; newlines and
 * offsets are kept, so braces and parentheses can be counted on the result.
 *
 * @param {string} text The QML or JavaScript source.
 * @param {boolean} strings Whether to blank the contents of string literals too.
 * @returns {string}
 */
function blank(text, strings) {
  let out = ""
  for (let i = 0; i < text.length; ) {
    const two = text.slice(i, i + 2)
    let end = i + 1
    if (two === "//") end = text.indexOf("\n", i) < 0 ? text.length : text.indexOf("\n", i)
    else if (two === "/*") end = text.indexOf("*/", i) < 0 ? text.length : text.indexOf("*/", i) + 2
    else if (text[i] === '"' || text[i] === "'" || text[i] === "`") {
      end = i + 1
      while (end < text.length && text[end] !== text[i]) end += text[end] === "\\" ? 2 : 1
      end = Math.min(end + 1, text.length)
      if (!strings) { out += text.slice(i, end); i = end; continue }
      out += text[i] + text.slice(i + 1, end - 1).replace(/[^\n]/g, " ") + text[end - 1]; i = end; continue
    } else { out += text[i]; i++; continue }
    out += text.slice(i, end).replace(/[^\n]/g, " "); i = end
  }
  return out
}

/**
 * The `Text` items of a QML source, each with its 1-based line, its whole body and the part of
 * the body that belongs to the item itself (not to items nested in it). Braces in strings and
 * comments do not count; an item whose braces never close is returned with `open: true`.
 *
 * @param {string} text The QML source.
 * @returns {{line: number, body: string, own: string, open: boolean}[]}
 */
function textBlocks(text) {
  const code = blank(text, true)
  const blocks = []
  for (const m of code.matchAll(/\bText\s*\{/g)) {
    const start = m.index + m[0].length - 1
    let depth = 0, own = "", k = start
    for (; k < code.length; k++) {
      if (code[k] === "{") depth++
      else if (code[k] === "}") { depth--; if (depth === 0) break }
      else if (depth === 1) own += code[k]
    }
    blocks.push({ line: code.slice(0, m.index).split("\n").length, body: code.slice(start, k + 1), own, open: depth !== 0 })
  }
  return blocks
}

/**
 * The 1-based lines of the `Text` items that show calendar text without their own `clip: true`,
 * and of any `Text` item that never closes.
 *
 * @param {string} text The QML source.
 * @returns {number[]}
 */
function unclippedCalendarText(text) {
  return textBlocks(text)
    .filter((b) => b.open || (/\broot\.(title|location|calendar)\b/.test(b.body) && !/^\s*clip:\s*true\b/m.test(b.own)))
    .map((b) => b.line)
}

// Every way QML writes to the shell's log: the service's writer, and the console.
const LOG_CALL = /\b(root\.event|root\.log|console\.(?:log|warn|info|debug|error))\s*\(/g

/**
 * Each log call of a source, with its argument (strings and comments kept in `arg`, the call
 * found on the masked text so a call named in a string or a comment does not count).
 *
 * @param {string} text The QML or JavaScript source.
 * @returns {{line: number, callee: string, arg: string}[]}
 */
function logCalls(text) {
  const code = blank(text, false)
  const masked = blank(text, true)
  const out = []
  for (const m of masked.matchAll(LOG_CALL)) {
    let depth = 0, k = m.index + m[0].length - 1
    for (; k < masked.length; k++) {
      if (masked[k] === "(") depth++
      else if (masked[k] === ")" && --depth === 0) break
    }
    out.push({ line: code.slice(0, m.index).split("\n").length, callee: m[1], arg: code.slice(m.index + m[0].length, k).trim() })
  }
  return out
}

/**
 * The 1-based lines of the log calls whose line is not built in logic/ (logic/log.mjs): a
 * `root.event` call passes a `Logic.` builder's result; the console is written only as
 * `"ominous: " + e.line` (the service's writer) or `"ominous: " + Logic.<builder>(...).line`;
 * `root.log` is gone.
 *
 * @param {string} text The QML source.
 * @returns {number[]}
 */
function looseLogCalls(text) {
  return logCalls(text).filter((c) => {
    if (c.callee === "root.event") return !/^Logic\.\w+\(/.test(c.arg)
    if (c.callee === "root.log") return true
    return !/^"ominous: " \+ (e\.line|Logic\.\w+\([^()]*\)\.line)$/.test(c.arg)
  }).map((c) => c.line)
}

/**
 * The 1-based lines of the log calls (`root.log(`, `console.*(`) that name `eventId` anywhere
 * outside a `Logic.quoted(...)`. A call may span lines. A `root.event` call passes the id to a
 * builder of logic/log.mjs, which quotes it (tests/log.test.mjs).
 *
 * @param {string} text The QML or JavaScript source.
 * @returns {number[]}
 */
function bareEventIdLogs(text) {
  const code = blank(text, false)
  const masked = blank(text, true)
  const found = []
  for (const m of masked.matchAll(LOG_CALL)) {
    if (m[1] === "root.event") continue
    let depth = 0, k = m.index + m[0].length - 1
    for (; k < masked.length; k++) {
      if (masked[k] === "(") depth++
      else if (masked[k] === ")" && --depth === 0) break
    }
    let call = code.slice(m.index, k + 1)
    let prev
    do { prev = call; call = call.replace(/\bLogic\.quoted\s*\([^()]*(\([^()]*\)[^()]*)*\)/g, "") } while (call !== prev)
    if (/\beventId\b/.test(call)) found.push(code.slice(0, m.index).split("\n").length)
  }
  return found
}

describe("APIs that run or load from a string", () => {
  // Argued in docs/contributing/security.md, which lists the same names.
  const forbidden = ["eval(", "createQmlObject", "openUrlExternally", "Loader", "Image", "AnimatedImage", "XMLHttpRequest", "ToolTip",
                     "Qt.createComponent", "Qt.include", "FontLoader", "BorderImage", "AnimatedSprite", "MediaPlayer", "Video", "SoundEffect",
                     "Function("]
  // The shipped code: every .js file at the root, every module of logic/ and view/, the QML.
  const files = [...list(".", ".js"), ...shippedModules(), ...list(".", ".qml"), ...list("components", ".qml")].map((f) => f.replace(/^\.\//, ""))

  for (const file of files)
    test(file + " uses none of them", () => {
      const text = blank(read(file), false)   // only code counts: a comment may name an API to say it is not used
      for (const api of forbidden) {
        assert.doesNotMatch(text, apiPattern(api), file + " uses " + api + "; argue it in docs/contributing/security.md first")
      }
    })

  test("a name matches only as a whole word, with its case", () => {
    assert.match('new Function("x")', apiPattern("Function("))
    assert.doesNotMatch("isFunction(", apiPattern("Function("))
    assert.doesNotMatch("function(k)", apiPattern("Function("))
    assert.match("Qt.include(", apiPattern("Qt.include"))
    assert.doesNotMatch("myeval(", apiPattern("eval("))
    assert.match("new Function (\"x\")", apiPattern("Function("))
    assert.match("new Function\n(\"x\")", apiPattern("Function("))
    assert.match(blank("new Function // build\n(\"x\")", false), apiPattern("Function("))
  })

  test("docs/contributing/security.md lists exactly these APIs", () => {
    const md = read("docs/contributing/security.md")
    const section = md.split("## APIs not allowed")[1].split("\n#")[0]
    const listed = [...section.matchAll(/^- `([^`]+)`$/gm)].map((m) => m[1])
    assert.deepEqual(listed, forbidden)
  })
})

describe("the journal", () => {
  // docs/contributing/security.md: a log line names an event by its id, never by its title,
  // place or calendar, which belong to whoever owns the calendar. A check of each log line,
  // not of the data flow: a value copied to a variable first would pass, so review still counts.
  for (const file of ["Service.qml", "Alert.qml", "BarWidget.qml", ...list("components", ".qml")])
    test(file + " logs no title, place or calendar name", () => {
      read(file).split("\n").forEach((l, i) => {
        if (/\b(root\.event|root\.log|console\.\w+)\(/.test(l))
          assert.doesNotMatch(l, /\.(title|location|calendar)\b/, file + ":" + (i + 1) + " logs calendar text")
      })
    })

  for (const file of ["Service.qml", "Alert.qml", "BarWidget.qml", ...list("components", ".qml")])
    test(file + " quotes every event id it logs (Logic.quoted)", () => {
      assert.deepEqual(bareEventIdLogs(read(file)), [], file + " logs an event id without Logic.quoted")
    })

  // Design, the log rule: every line is built in logic/ and unit tested there.
  for (const file of ["Service.qml", "Alert.qml", "BarWidget.qml", ...list("components", ".qml")])
    test(file + " writes only lines built in logic/", () => {
      assert.deepEqual(looseLogCalls(read(file)), [], file + " puts a log line together itself")
    })

  // The spec "The changes logged": the card's guard line comes once each time the guard starts.
  /**
   * The 1-based lines that start the card's input guard (set `root.openedAtMs` or
   * `root.guardKeyMs`) without resetting `root.guardLogged` on that line or the next two; the
   * extension by a key the guard ignored (right after `if (root.guardedNow()) {`) is no start.
   *
   * @param {string} text Alert.qml's source.
   * @returns {number[]}
   */
  function guardStartsWithoutReset(text) {
    const lines = blank(text, false).split("\n")
    const found = []
    lines.forEach((l, i) => {
      if (!/\broot\.(openedAtMs|guardKeyMs)\s*=[^=]/.test(l)) return
      if (i > 0 && /if \(root\.guardedNow\(\)\) \{\s*$/.test(lines[i - 1])) return
      if (!lines.slice(i, i + 3).some((x) => /\broot\.guardLogged\s*=\s*false\b/.test(x))) found.push(i + 1)
    })
    return found
  }

  test("Alert.qml resets the guard's line wherever the guard starts", () => {
    assert.deepEqual(guardStartsWithoutReset(read("Alert.qml")), [])
    assert.deepEqual(guardStartsWithoutReset("root.openedAtMs = now\nx\nroot.guardLogged = false"), [])
    assert.deepEqual(guardStartsWithoutReset("root.guardKeyMs = Date.now()\nx\ny\nroot.guardLogged = false"), [1])
    assert.deepEqual(guardStartsWithoutReset("if (root.guardedNow()) {\n  root.guardKeyMs = Date.now()"), [])
  })

  test("the check finds a log line put together in QML", () => {
    assert.deepEqual(looseLogCalls('root.event(Logic.alertLine(ev.eventId, ok))'), [])
    assert.deepEqual(looseLogCalls('console.warn("ominous: " + e.line)'), [])
    assert.deepEqual(looseLogCalls('console.warn("ominous: " + Logic.saveFailedLine("state.json", "").line)'), [])
    assert.deepEqual(looseLogCalls('root.event({ line: "x", warn: true })'), [1])
    assert.deepEqual(looseLogCalls('root.log("could not save")'), [1])
    assert.deepEqual(looseLogCalls('console.warn("ominous: could not save " + root.stateDir)'), [1])
    assert.deepEqual(looseLogCalls('console.log("ominous: " + root.title)'), [1])
    assert.deepEqual(looseLogCalls('x\n  console.info(\n "y")'), [2])
    assert.deepEqual(looseLogCalls('// console.log("x")\nconst s = "console.log(1)"'), [])
  })

  test("the check finds an event id logged bare", () => {
    assert.deepEqual(bareEventIdLogs('root.event(Logic.refusalLine(ev.eventId, r.reason))'), [])
    assert.deepEqual(bareEventIdLogs('console.warn("x " + eventId)'), [1])
    assert.deepEqual(bareEventIdLogs('root.log("alert for event " + ev.eventId)'), [1])
    assert.deepEqual(bareEventIdLogs('root.log("alert for event "\n  + ev.eventId)'), [1])
    assert.deepEqual(bareEventIdLogs('root.log(Logic.quoted(ev.eventId) + ev.eventId)'), [1])
    assert.deepEqual(bareEventIdLogs('console.log("x " + eventId)'), [1])
    assert.deepEqual(bareEventIdLogs('root.log("alert for event " + Logic.quoted(ev.eventId))'), [])
  })
})

// docs/contributing/design.md: a decision never reads text meant for the user.
// The part a test can see: no comparison with a string of two words or more.
const COMPARED = /(?:[!=]==?\s*|\bcase\s+)("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*')\s*[!=]==?/g

describe("decisions read kinds, not words", () => {
  /**
   * The 1-based lines of a source that compare a value with a string of two words or more.
   *
   * @param {string} text The QML or JavaScript source.
   * @returns {number[]}
   */
  const wordComparisons = (text) => blank(text, false).split("\n")
    .flatMap((l, i) => ([...l.matchAll(COMPARED)].some((m) => /\S \S/.test((m[1] || m[2]).slice(1, -1))) ? [i + 1] : []))

  for (const file of [...shippedModules(), "Service.qml", "Alert.qml", "BarWidget.qml", ...list("components", ".qml")])
    test(file + " compares no value with words", () => assert.deepEqual(wordComparisons(read(file)), [], file))

  // A name of view/ in a comparison, its closed set aside.
  const comparesView = (text) => blank(text, true).split("\n")
    .flatMap((l, i) => (/[=!]==?\s*View\.(?!PANEL_CONTROL\.)|View\.(?!PANEL_CONTROL\.)[\w.]+(\([^()]*\))?\s*[=!]==?|(indexOf|includes|startsWith|test|match)\(View\./.test(l) ? [i + 1] : []))

  for (const file of ["Service.qml", "Alert.qml", "BarWidget.qml", ...list("components", ".qml")])
    test(file + " compares nothing with a text of view/", () => assert.deepEqual(comparesView(read(file)), [], file))

  test("the check finds a comparison with a text of view/", () => {
    assert.deepEqual(comparesView('if (reply === View.REFUSAL_REPLIES.demo()) x()\nif (row.control === View.PANEL_CONTROL.veil) x()'), [1])
    assert.deepEqual(comparesView('x = View.text("a") !== reply\ny = s.indexOf(View.text("a"))\nz = View.text("a")'), [1, 2])
  })

  test("the check finds a comparison with words", () => {
    assert.deepEqual(wordComparisons('if (status.lastError === "omacal exited with 127") x()'), [1])
    assert.deepEqual(wordComparisons("x\ny = 'not ready' != reply"), [2])
    assert.deepEqual(wordComparisons('case "demo running: nothing changed": return'), [1])
    assert.deepEqual(wordComparisons('if (line[0] === " " || kind === "notFound") x = "two words"'), [])
    assert.deepEqual(wordComparisons('if (kind === "notFound") x = "two words" // y === "a b"'), [])
  })
})

describe("the panel's set commands", () => {
  // Every `set` argument the panel sends is built in logic/ (setSpec, joinHostsSpecs or
  // calendarsCommand, whose result the panel names `spec`), so parseSetValue reads them all.
  /**
   * The arguments of `panel.command("set", ...)` not built by Logic.setSpec or named `spec`.
   *
   * @param {string} text A QML source.
   * @returns {string[]}
   */
  const looseSets = (text) => [...text.matchAll(/panel\.command\("set",\s*([^\n]*)\)/g)]
    .map((m) => m[1]).filter((a) => !/^Logic\.setSpec\(/.test(a) && a !== "spec")

  test("components/SettingsPanel.qml builds no set argument by hand", () => {
    const src = read("components/SettingsPanel.qml")
    assert.ok((src.match(/panel\.command\("set"/g) || []).length >= 9)
    assert.deepEqual(looseSets(src), [])
  })

  test("the check finds a set argument built by hand", () => {
    assert.deepEqual(looseSets('panel.command("set", "dim " + v)'), ['"dim " + v'])
  })
})

describe("the status reply", () => {
  /** What each `return` of statusObject in a QML text returns, up to its first parenthesis. */
  function statusReturns(text) {
    const fn = text.slice(text.indexOf("function statusObject("))
    const body = fn.slice(0, fn.indexOf("\n  }\n"))
    return [...body.matchAll(/\breturn\s+([^(\n]*)/g)].map((m) => m[1].trim())
  }

  // The status shape lives in logic/ (statusJoin); QML only passes its properties to the parts.
  test("Service.statusObject returns the join of the four parts, or a demo's status, and holds no key", () => {
    const text = read("Service.qml")
    assert.deepEqual(statusReturns(text), ["Logic.demoStatus", "Logic.statusJoin"])
    const fn = text.slice(text.indexOf("function statusObject("), text.indexOf("function command("))
    for (const part of ["statusRun", "statusConfig", "statusCharacters", "statusAgenda"]) assert.ok(fn.includes("Logic." + part + "("), part)
  })

  test("the check finds a return of a literal", () => {
    const src = "  function statusObject(): var {\n    if (a) return Logic.demoStatus(x)\n    return {\n      ready: a\n    }\n  }\n"
    assert.deepEqual(statusReturns(src), ["Logic.demoStatus", "{"])
  })
})

describe("calendar text on the card", () => {
  // docs/contributing/security.md, "Long text from a calendar": elision bounds the lines,
  // clip keeps combining marks stacked on a letter from drawing outside its item.
  test("every Text of Alert.qml showing a title, place or calendar name clips", () => {
    assert.deepEqual(unclippedCalendarText(read("Alert.qml")), [])
  })

  test("the check finds a block that does not clip", () => {
    const bad = "Item {\n  Text {\n    text: root.title\n    elide: Text.ElideRight\n  }\n}\n"
    assert.deepEqual(unclippedCalendarText(bad), [2])
    const child = "Text {\n  text: root.title\n  Rectangle {\n    clip: true\n  }\n}\n"
    assert.deepEqual(unclippedCalendarText(child), [1])
    const brace = 'Text {\n  text: root.title + " {"\n  clip: true\n}\n'
    assert.deepEqual(unclippedCalendarText(brace), [])
    const braceBad = 'Text {\n  text: root.title + " {"\n}\nItem {\n  clip: true\n}\n'
    assert.deepEqual(unclippedCalendarText(braceBad), [1])
    assert.deepEqual(unclippedCalendarText("Text {\n  text: root.title\n"), [1])
    assert.deepEqual(unclippedCalendarText("Text\n{\n  text: root.location\n}\n"), [1])
  })
})

/**
 * What is wrong with the card's browser launch: anything but the one argument list.
 *
 * @param {string} src Alert.qml's source.
 * @returns {string[]} The problems, empty when the launch is the argument list only.
 */
function browserLaunchProblems(src) {
  const problems = []
  if (/Util\.execDetached|execDetached\(\s*[^\[\s]/.test(src)) problems.push("execDetached with a string")
  if (!/execDetached\(\["omarchy-launch-browser", root\.url\]\)/.test(src)) problems.push("no execDetached([\"omarchy-launch-browser\", root.url])")
  return problems
}

/**
 * The body of Service.qml's statusObject(), from its function's `{` to the matching `}`: the
 * JSDoc above it is left out.
 *
 * @param {string} src Service.qml's source.
 * @returns {string} The body, or "" when the function is not found or its braces do not close.
 */
function statusObjectBody(src) {
  const start = src.indexOf("{", src.indexOf("function statusObject("))
  if (src.indexOf("function statusObject(") < 0 || start < 0) return ""
  for (let i = start, depth = 0; i < src.length; i++) {
    if (src[i] === "{") depth++
    else if (src[i] === "}" && --depth === 0) return src.slice(start, i + 1)
  }
  return ""
}

/**
 * What is wrong with the status reply's reading of the agenda: root.events used anywhere but as
 * Logic.statusSnapshot's first argument, or a title read.
 *
 * @param {string} src Service.qml's source.
 * @returns {string[]} The problems, empty when the agenda goes only through statusSnapshot.
 */
function statusObjectProblems(src) {
  const body = statusObjectBody(src)
  if (body === "") return ["statusObject() not found"]
  const problems = []
  const all = (body.match(/root\.events\b/g) || []).length
  const through = (body.match(/Logic\.statusSnapshot\(root\.events\b/g) || []).length
  if (through !== 1 || all !== through) problems.push("root.events read outside Logic.statusSnapshot")
  if (/title/i.test(body)) problems.push("a title in the status reply")
  return problems
}

describe("the agenda in the card's link and the status reply", () => {
  // docs/contributing/security.md, "OmaCal agenda: link": the browser gets the URL as one argument.
  test("the card starts the browser from an argument list only", () => {
    assert.deepEqual(browserLaunchProblems(read("Alert.qml")), [])
  })

  test("the browser check finds a launch from a string", () => {
    const src = read("Alert.qml").replace('execDetached(["omarchy-launch-browser", root.url])', 'execDetached("omarchy-launch-browser " + root.url)')
    assert.deepEqual(browserLaunchProblems(src), ["execDetached with a string", "no execDetached([\"omarchy-launch-browser\", root.url])"])
  })

  // docs/contributing/security.md, "OmaCal agenda: title and link": the status IPC never prints a
  // meeting title; tests/agenda.test.mjs covers what statusSnapshot returns.
  test("the status reply reads the agenda only through Logic.statusSnapshot", () => {
    assert.deepEqual(statusObjectProblems(read("Service.qml")), [])
  })

  test("the status check finds the agenda passed on, and a title read", () => {
    const src = read("Service.qml")
    assert.notEqual(statusObjectBody(src), "")
    assert.doesNotMatch(statusObjectBody(src), /^\s*\*/m, "the body leaves out the JSDoc")
    const fields = src.replace("lastFetchMs: root.lastFetchMs,", "lastFetchMs: root.lastFetchMs, events: root.events,")
    assert.notEqual(fields, src)
    assert.deepEqual(statusObjectProblems(fields), ["root.events read outside Logic.statusSnapshot"])
    const title = src.replace("lastFetchMs: root.lastFetchMs,", "lastFetchMs: root.lastFetchMs, first: snapshot.title,")
    assert.notEqual(title, src)
    assert.deepEqual(statusObjectProblems(title), ["a title in the status reply"])
  })
})

describe("the card's input guard", () => {
  // docs/contributing/security.md: every key and click that can join, dismiss or flip the
  // mode asks guardedNow() at the moment of the input. ActionButton has no guard of its own.
  test("every input handler of Alert.qml asks guardedNow()", () => {
    const lines = read("Alert.qml").split("\n")
    const handlers = lines.map((l, i) => [i, l]).filter(([, l]) => /\b(onClicked|onActivated|onToggled|Keys\.onPressed)\s*:/.test(l))
    assert.ok(handlers.length >= 5, "found the handlers")
    for (const [i, l] of handlers) {
      if (/onClicked:\s*\{\s*\}/.test(l)) continue   // the card's own area only stops clicks reaching the veil
      const body = lines.slice(i, i + 4).join("\n")
      assert.match(body, /guardedNow\(\)/, "Alert.qml:" + (i + 1) + " handles input without guardedNow()")
    }
  })

  // A card opened under the lock is shown all along; only the keyboard coming back marks the
  // unlock, so the key item's focus handler is what restarts the guard then.
  test("the keyboard coming back restarts the guard", () => {
    assert.match(read("Alert.qml"), /onActiveFocusChanged:\s*if \(activeFocus\) \{ root\.guardKeyMs = Date\.now\(\); root\.guardLogged = false \}/)
  })
})

describe("a still card", () => {
  // docs/contributing/security.md: `still` fixes what the card draws, never the input guard,
  // and a still card never closes by itself. The QML stays glue, so these read the source.
  const alert = read("Alert.qml")
  const fn = (name) => alert.slice(alert.indexOf("function " + name + "("), alert.indexOf("\n  }\n", alert.indexOf("function " + name + "(")))

  test("the input guard keeps the real clock", () => {
    assert.match(fn("guardedNow"), /Logic\.isGuarded\(root\.openedAtMs, root\.guardKeyMs, Date\.now\(\)/)
    assert.match(fn("open"), /root\.openedAtMs = now\b/)
    assert.match(fn("open"), /var now = Date\.now\(\)/)
  })

  test("the drawing instant feeds what the card shows", () => {
    const open = fn("open")
    assert.match(open, /var drawMs = p\.still \? p\.still\.nowMs : now/)
    assert.match(open, /root\.nowMs = drawMs/)
    assert.match(open, /root\.closesAtMs = Logic\.closingUntil\(p, drawMs\)/)
    assert.match(open, /root\.startMs - drawMs\)/)
    assert.match(open, /sprite\.reset\(drawMs\)/)
    assert.doesNotMatch(open, /root\.nowMs = now\b|root\.startMs - root\.openedAtMs/)
    assert.match(fn("toggleMode"), /var now = root\.still \? root\.still\.nowMs : Date\.now\(\)/)
  })

  test("a payload without still clears it", () => {
    // In open()'s own body (four spaces), not under an `if (p.still)` that would keep an old pin.
    assert.match(fn("open"), /\n    root\.still = p\.still\n/)
  })

  test("the 250 ms timer neither moves the time nor closes while still", () => {
    const timer = alert.slice(alert.indexOf("interval: 250"), alert.indexOf("shouldClose", alert.indexOf("interval: 250")))
    assert.match(timer, /if \(root\.still\) return\s*\n\s*root\.nowMs = Date\.now\(\)/)
  })

  test("the progress line is not animated while still", () => {
    assert.match(alert, /animated: root\.opened && !root\.still && !root\.guarded/)
  })

  test("a pinned sprite has no frame timer and no jolt", () => {
    const sprite = read("components/PhaseSprite.qml")
    assert.match(alert, /pinnedFrame: root\.still \? root\.still\.frame : -1/)
    assert.match(sprite, /property real pinnedFrame: -1/, "a real: an int would wrap a frame past 2^31 negative")
    assert.match(sprite, /running: sprite\.running && !sprite\.pinned\b/)
    assert.match(sprite, /if \(!sprite\.pinned && sprite\.running && sprite\.hasArt && Logic\.joltOnEnter/)
    assert.match(sprite, /if \(!sprite\.pinned && Logic\.joltOnStep/)
    assert.match(sprite, /if \(sprite\.pinned\) return Logic\.stillFrame\(sprite\.pinnedFrame, /)
    // Every frame choice goes through firstFrame().
    assert.equal((sprite.match(/sprite\.frameIndex = /g) || []).length, (sprite.match(/sprite\.frameIndex = sprite\.firstFrame\(\)/g) || []).length + 1, "only step() sets a frame without firstFrame()")
  })
})

/**
 * The 1-based lines of the `Process` and `FileView` callbacks (`onExited`, `onLoaded`,
 * `onLoadFailed`, `onSaveFailed`) whose body does not start with `if (!<rootId>) return`, and
 * how many such callbacks the source has.
 *
 * @param {string} src A QML file.
 * @param {string} rootId The id of the file's root object.
 * @returns {{bad: number[], count: number}}
 */
function unguardedCallbacks(src, rootId) {
  const lines = src.split("\n")
  const guard = new RegExp("^\\s*if \\(!" + rootId + "\\) return\\s*$")
  const bad = []
  let count = 0
  lines.forEach((l, i) => {
    const m = /\bon(Exited|Loaded|LoadFailed|Saved|SaveFailed)\s*:(.*)$/.exec(l)
    if (!m) return
    count++
    const opens = /^\s*(function\s*\([^)]*\)\s*)?\{\s*$/.test(m[2])
    if (!opens || !guard.test(lines[i + 1] || "")) bad.push(i + 1)
  })
  return { bad, count }
}

describe("callbacks of a destroyed instance", () => {
  // The shell rebuilds plugins on a reload (`reloadPlugins`, which a marketplace update runs);
  // an instance destroyed while a process or a read runs still gets its callback, with
  // its root id null. Each such callback returns at once then.
  for (const [file, rootId] of [["Service.qml", "root"], ["Alert.qml", "root"], ["BarWidget.qml", "root"], ["components/ThemeFile.qml", "tf"]]) {
    test(file + " guards every Process and FileView callback", () => {
      const r = unguardedCallbacks(read(file), rootId)
      assert.ok(r.count >= 2, file + ": found the callbacks")
      assert.deepEqual(r.bad, [], file + ": callbacks without the guard")
    })
  }

  test("the check finds a callback without the guard", () => {
    assert.deepEqual(unguardedCallbacks("onExited: root.x = 1\n", "root").bad, [1])
    assert.deepEqual(unguardedCallbacks("onLoaded: {\n  root.x = text()\n}\n", "root").bad, [1])
    assert.deepEqual(unguardedCallbacks("onLoadFailed: function(e) {\n  if (!other) return\n}\n", "root").bad, [1])
    assert.deepEqual(unguardedCallbacks("onSaveFailed: {\n  if (!root) return\n}\n", "root"), { bad: [], count: 1 })
    assert.deepEqual(unguardedCallbacks("onExited: function(code) {\n  if (!tf) return\n}\n", "tf").bad, [])
    assert.deepEqual(unguardedCallbacks("onFileChanged: reload()\n", "root").count, 0)
    assert.deepEqual(unguardedCallbacks("onSaved: {\n  root.x = 1\n}\n", "root").bad, [1])
  })
})

/**
 * What breaks the rule of the watched files: a FileView with `watchChanges` reads on
 * `onFileChanged` only through its own ReadGate. That nothing writes through it is the rule of
 * `directWrites`.
 *
 * @param {string} src A QML source.
 * @returns {{faults: string[], watched: number}} The faults, and how many views watch.
 */
function watchedViewFaults(src) {
  const faults = []
  let watched = 0
  for (const m of src.matchAll(/^(\s*)FileView \{\n([\s\S]*?)^\1\}/gm)) {
    const body = m[2]
    const id = (/^\s*id: (\w+)\s*$/m.exec(body) || [])[1] || "?"
    if (!/^\s*watchChanges: true\s*$/m.test(body)) continue
    watched++
    const gate = new RegExp("ReadGate \\{ id: (\\w+); view: " + id + " \\}").exec(src)
    const reads = /^\s*onFileChanged: (\S+)\s*$/m.exec(body)
    if (!gate || !reads || reads[1] !== gate[1] + ".read()") faults.push(id + " does not read through its gate")
  }
  return { faults, watched }
}

describe("the watched files", () => {
  test("Service.qml: every watched FileView reads through its gate", () => {
    const r = watchedViewFaults(read("Service.qml"))
    assert.equal(r.watched, 5)
    assert.deepEqual(r.faults, [])
  })

  test("a stale read starts again after the view's own callback, where a reload does nothing", () => {
    const done = /function done\(\): bool \{\n([\s\S]*?)\n {4}\}/.exec(read("Service.qml"))
    assert.ok(done, "ReadGate has done()")
    // Still reading until then: a notice in between marks the read stale, and starts no second one.
    assert.match(done[1], /^ *reading = stale$/m)
    assert.match(done[1], /^ *Qt\.callLater\(function\(\) \{ if \(root\) view\.reload\(\) \}\)$/m)
    assert.equal((done[1].match(/\bre(ad|load)\(\)/g) || []).length, 1, "and nowhere else in it")
  })

  test("the check finds a view that reloads directly", () => {
    const ok = "ReadGate { id: g; view: f }\n  FileView {\n    id: f\n    watchChanges: true\n    onFileChanged: g.read()\n  }\n"
    assert.deepEqual(watchedViewFaults(ok), { faults: [], watched: 1 })
    assert.deepEqual(watchedViewFaults(ok.replace("g.read()", "reload()")).faults, ["f does not read through its gate"])
  })
})

describe("the theme files", () => {
  test("ThemeFile.qml reads a changed file once it is still, not at each notice", () => {
    const src = read("components/ThemeFile.qml")
    assert.match(src, /^ *Timer \{ id: settled; interval: 100; onTriggered: fileView\.reload\(\) \}$/m)
    assert.match(src, /^ *onFileChanged: settled\.restart\(\)$/m)
    assert.equal((src.match(/\breload\(\)/g) || []).length, 1, "and nowhere else")
  })
})

/**
 * The calls of FileView's own writes in a QML source. A FileView skips a text equal to the last one it read or
 * wrote, even when the file has changed since, so only components/FileWriter.qml calls them.
 *
 * @param {string} src A QML source.
 * @returns {string[]} The names called, or read to be called later.
 */
function directWrites(src) {
  return [...src.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "").matchAll(/\b(setText|setData|writeAdapter)\b/g)].map((m) => m[1])
}

describe("the files Ominous writes", () => {
  const writer = "components/FileWriter.qml"

  test("only FileWriter.qml writes through a FileView", () => {
    const files = ["Service.qml", "Alert.qml", "BarWidget.qml", ...list("components", ".qml")]
    assert.ok(files.includes(writer))
    assert.deepEqual(files.filter((f) => f !== writer).flatMap((f) => directWrites(read(f)).map((name) => f + ": " + name)), [])
  })

  test("FileWriter.qml forgets the last text before it writes", () => {
    assert.match(read(writer), /writer\.path = ""\n\s*writer\.path = writer\.file\n\s*writer\.setText\(text\)/)
    assert.match(read(writer), /^\s*preload: false$/m)
  })

  test("the check finds every form of a direct write, and no comment", () => {
    assert.deepEqual(directWrites("onExited: {\n  f.setText(t)\n}\n"), ["setText"])
    assert.deepEqual(directWrites("FileView { onLoaded: setText(t) }\n"), ["setText"])
    assert.deepEqual(directWrites("f.setData(d); f.writeAdapter()\n"), ["setData", "writeAdapter"])
    assert.deepEqual(directWrites("const w = f[\"setText\"]\n"), ["setText"])
    assert.deepEqual(directWrites("// f.setText(t)\n/** With its own setText. */\nw.write(t)\n"), [])
  })
})

describe("logic/ and view/: the modules behind each index.mjs", () => {
  // A name exported by two modules vanishes from `export *` with no error, and QML reads it as
  // undefined; logicAt joins the modules of logic/ into one script, so even private names must not
  // clash. A name in both folders would read as one thing and be two.
  const modules = shippedModules().filter((f) => !f.endsWith("/index.mjs"))
  const declared = modules.flatMap((f) => [...read(f).matchAll(/^(export )?(?:var|function) (\w+)/gm)]
    .map((m) => ({ file: f, name: m[2], exported: !!m[1] })))

  for (const [dir, exported] of Object.entries(MODULE_FOLDERS)) {
    const own = modules.filter((f) => f.startsWith(dir + "/"))

    test(dir + "/index.mjs re-exports exactly the modules in " + dir + "/, and holds no code", () => {
      const lines = read(dir + "/index.mjs").split("\n").filter((l) => l.trim() !== "" && !l.startsWith("//"))
      const named = lines.map((l) => /^export \* from "\.\/((?:[\w-]+\/)?[\w-]+\.mjs)"$/.exec(l))
      assert.deepEqual(lines.filter((l, i) => !named[i]), [], "lines in " + dir + "/index.mjs that are not `export * from`")
      assert.deepEqual(named.map((m) => dir + "/" + m[1]).sort(), [...own].sort())
    })

    test(dir + "/ exports every module's names, and none of them is undefined", () => {
      const names = declared.filter((d) => d.exported && d.file.startsWith(dir + "/")).map((d) => d.name)
      assert.deepEqual(Object.keys(exported).sort(), names.sort())
      assert.deepEqual(Object.keys(exported).filter((n) => exported[n] === undefined), [])
    })
  }

  test("each folder holds only modules, at most one folder deep; view/ imports logic/, never the reverse", () => {
    // The checks and tsc read logic/*.mjs, logic/*/*.mjs and view/*.mjs, and logicAt follows only a
    // relative `from "<path>.mjs"`: a deeper folder, another kind of file or another import would
    // go unread. Every module is re-exported by its index.mjs (above), so none is left unreached;
    // no module imports an index.mjs.
    const depths = { logic: 1, view: 0 }
    const odd = Object.keys(MODULE_FOLDERS).flatMap(entriesOf).filter((f) => {
      const depth = f.split("/").length - 2, most = depths[f.split("/")[0]]
      return lstatSync(new URL("../" + f, import.meta.url)).isDirectory() ? depth >= most : depth > most || !f.endsWith(".mjs")
    })
    assert.deepEqual(odd, [], "not a module, or too deep")
    for (const f of modules) {
      const text = read(f)
      const imports = text.split("\n").filter((l) => /^(import|export)\b.*\bfrom\s*["']/.test(l) || /^import\b/.test(l))
      for (const l of imports) {
        const m = /^import \{ [\w$, ]+ \} from "(\.\.?\/[\w\/-]+\.mjs)"$/.exec(l)
        const target = m ? posix.join(posix.dirname(f), m[1]) : ""
        assert.ok(modules.includes(target) && (f.startsWith("view/") || target.startsWith("logic/")), f + ": " + l)
      }
      assert.doesNotMatch(text, /\bimport\s*\(/, f + " imports at run time")
    }
  })

  test("modules declare top-level names only with var and function", () => {
    // The names above are read from `var` and `function` lines: a `const`, `let` or `class`, or an
    // `export { }`, would escape them, and a clash would vanish from L or V unseen.
    for (const f of modules) {
      const other = read(f).split("\n").filter((l) => /^(?:export\s+)?(?:const|let|class|async|default)\b|^export\s*(?:\{|\*|default)/.test(l))
      assert.deepEqual(other, [], f)
    }
  })

  test("no top-level name is declared in two modules", () => {
    const twice = declared.filter((d, i) => declared.findIndex((e) => e.name === d.name) !== i)
    assert.deepEqual(twice.map((d) => d.name + " (" + declared.filter((e) => e.name === d.name).map((e) => e.file).join(", ") + ")"), [])
  })

  test("QML imports only logic/index.mjs, as Logic, and view/index.mjs, as View", () => {
    const names = { "logic/index.mjs": "Logic", "view/index.mjs": "View" }
    for (const file of ["Alert.qml", "Service.qml", "BarWidget.qml", ...list("components", ".qml")]) {
      for (const m of read(file).matchAll(/^import ["']([^"']+\.m?js)["'](?: as (\w+))?/gm)) {
        const path = posix.join(posix.dirname(file), m[1])
        assert.ok(Object.hasOwn(names, path), file + " imports " + m[1])
        assert.equal(m[2], names[path], file + " imports " + m[1] + " as " + m[2])
      }
    }
  })
})

describe("the paths of ominous.json and of the state folder", () => {
  // One place for each path: logic/config.mjs. If the card's and the service's state folder ever
  // differed, the card would save the mode where the service does not look.
  const paths = [["configPath", "CONFIG_PATH", ".config/omarchy/ominous.json", ["Service.qml", "BarWidget.qml"]],
                 ["stateDir", "STATE_DIR", ".local/state/ominous", ["Service.qml", "Alert.qml"]]]
  const code = (file) => read(file).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")
  for (const [property, name, path, files] of paths) {
    test(name + " is " + path, () => assert.equal(L[name], path))
    for (const file of files)
      test(file + " reads " + property + " from Logic." + name, () =>
        assert.ok(code(file).split("\n").includes('  readonly property string ' + property + ': Quickshell.env("HOME") + "/" + Logic.' + name)))
    test("no QML file writes " + path + " outside a comment", () => {
      for (const file of ["Alert.qml", "Service.qml", "BarWidget.qml", ...list("components", ".qml")])
        assert.ok(!code(file).includes(path), file)
    })
  }
  test("tests/live.sh, which cannot read them, uses the same paths", () => {
    const lines = read("tests/live.sh").split("\n")
    assert.ok(lines.includes("CONFIG=$HOME/" + L.CONFIG_PATH), "CONFIG")
    assert.ok(lines.includes("STATE_DIR=$HOME/" + L.STATE_DIR), "STATE_DIR")
  })
})

describe("lists written by hand that must not fall behind", () => {
  test("every component is named in docs/contributing/development.md", () => {
    for (const file of list("components", ".qml")) {
      const name = file.replace(/^components\//, "").replace(/\.qml$/, "")
      for (const doc of ["docs/contributing/development.md"])
        assert.ok(read(doc).includes("`" + name + "`"), doc + " does not name the component `" + name + "`")
    }
  })

  // docs/contributing/design.md: a closed set of strings is one list with a
  // literal-union type. The type is derived from the list (one place).
  for (const [type, file, list] of [["Mode", "logic/config.mjs", "MODES"], ["Phase", "logic/config.mjs", "PHASES"],
                                    ["ThemeStatus", "logic/themes.mjs", "THEME_STATUSES"], ["ClosingKind", "logic/card.mjs", "CLOSING_KINDS"],
                                    ["FollowAction", "logic/card.mjs", "FOLLOW_ACTIONS"], ["PanelControl", "view/panel.mjs", "PANEL_CONTROLS"],
                                    ["NoticeKind", "logic/card.mjs", "NOTICE_KINDS"], ["JoinNote", "logic/panel.mjs", "JOIN_NOTES"],
                                    ["CommandRefusal", "logic/panel.mjs", "COMMAND_REFUSALS"],
                                    ["ConfigSource", "logic/overrides.mjs", "CONFIG_SOURCES"], ["RefuseReason", "logic/characters.mjs", "REFUSE_REASONS"],
                                    ["CommandAction", "logic/characters.mjs", "COMMAND_ACTIONS"]])
    test("the " + type + " type in " + file + " is derived from " + list, () => {
      const src = read(file)
      assert.match(src, new RegExp("@typedef \\{typeof " + list + "\\[number\\]\\} " + type + "$", "m"))
      assert.match(src, new RegExp("^export var " + list + " = /\\*\\* @type \\{const\\} \\*/ \\(\\[", "m"))
    })

  // QML reads no type: where it reads a value of these sets it uses Logic.MODE.playful, View.PANEL_CONTROL.veil and the
  // like (valuesByName), never a value written by hand, and every name it reads is in the list.
  const qmlSets = { MODE: L.MODES, PHASE: L.PHASES, THEME_STATUS: L.THEME_STATUSES, FOLLOW_ACTION: L.FOLLOW_ACTIONS, PANEL_CONTROL: V.PANEL_CONTROLS }
  /** The code lines of the tracked QML files, comments left out, as [file:line, text]. */
  const qmlLines = () => [...list(".", ".qml"), ...list("components", ".qml")].map((f) => f.replace(/^\.\//, "")).flatMap((f) => read(f).split("\n").map((l, i) => [f + ":" + (i + 1), l]))
    .filter(([, l]) => !/^\s*(\/\/|\*|\/\*)/.test(l))

  const setMembers = new Set(Object.values(qmlSets).flat())
  /**
   * Whether a QML line writes a value of these sets by hand where it is read as one: compared
   * (on .control, .phase, .mode, .action, .status or .readStatus with any string, or with a
   * member anywhere), assigned to or defaulting one of those properties, or joined into a text
   * with `+` (" playful"). Command verbs and keys that share a name (`case "mode":`,
   * `setSpec("calendars", ...)`) are no such position.
   */
  const writesSetValue = (l) =>
    /\.(control|phase|mode|action|status|readStatus)\s*[!=]==\s*"/.test(l) ||
    [...l.matchAll(/[!=]==\s*"([^"]*)"|"([^"]*)"\s*[!=]==/g)].some((m) => setMembers.has(m[1] ?? m[2])) ||
    /^\s*(?:readonly\s+)?(?:property\s+\w+\s+)?(phase|mode|readStatus|status|control):\s*"[^"]+"/.test(l) ||
    /\.(control|phase|mode|action|status|readStatus)\s*=\s*"/.test(l) ||
    [...l.matchAll(/\+\s*"([^"]*)"|"([^"]*)"\s*\+/g)].some((m) => setMembers.has((m[1] ?? m[2]).trim()))

  test("the check finds a closed set's value written by hand", () => {
    for (const l of ['visible: row.control === "veil"', 'visible: row.control === "viel"', 'if (x !== "tense") return',
                     'property string phase: "relaxed"', 'tf.readStatus = "missing"', 'panel.command("theme", v + " playful")'])
      assert.ok(writesSetValue(l), l)
    for (const l of ['case "mode": return root.cmdMode(spec)', 'panel.command("set", Logic.setSpec("calendars", []))',
                     'return "mode: " + r.mode', 'property string mode: ""', 'visible: row.control === View.PANEL_CONTROL.veil'])
      assert.ok(!writesSetValue(l), l)
  })

  test("QML compares a closed set's values through Logic, never with a value written by hand", () => {
    const bad = qmlLines().filter(([, l]) => writesSetValue(l))
    assert.deepEqual(bad.map(([at, l]) => at + " " + l.trim()), [])
  })

  /** The names of these sets a QML line reads (`View.PANEL_CONTROL.viel`) that are not in the list. */
  const unknownSetNames = (l) => [...l.matchAll(/\b((?:Logic|View)\.(MODE|PHASE|THEME_STATUS|FOLLOW_ACTION|PANEL_CONTROL))\.(\w+)/g)]
    .filter((m) => !qmlSets[m[2]].includes(m[3])).map((m) => m[1] + "." + m[3])

  test("the check finds a name not in its list", () => {
    assert.deepEqual(unknownSetNames("row.control === View.PANEL_CONTROL.viel || p === Logic.PHASE.angry"), ["View.PANEL_CONTROL.viel"])
  })

  test("every name QML reads of a closed set is in its list", () => {
    assert.deepEqual(qmlLines().flatMap(([at, l]) => unknownSetNames(l).map((n) => at + " " + n)), [])
  })
})

describe("the bar panel", () => {
  // docs/contributing/security.md: calendar names reach the panel as free strings, and every
  // label comes from View.PANEL_ROWS and i18n/, so the glossary check sees all of them.
  /** Each `Text {` block of a source, as [1-based line, block text]. */
  const textBlocks = (src) => {
    const lines = src.split("\n")
    const out = []
    lines.forEach((l, i) => {
      if (!/(?:^\s*|[:{]\s*)Text\s*\{/.test(l)) return
      let depth = 0, j = i, body = ""
      do {
        for (const ch of lines[j]) depth += ch === "{" ? 1 : ch === "}" ? -1 : 0
        body += lines[j] + "\n"
        j++
      } while (depth > 0 && j < lines.length)
      out.push([i + 1, body])
    })
    return out
  }

  for (const file of ["BarWidget.qml", "components/SettingsPanel.qml"])
    test(file + ": every Text is one elided line, but a Note, which wraps in a few", () => {
      const src = read(file)
      const note = src.slice(0, Math.max(0, src.indexOf("component Note: Text {"))).split("\n").length
      for (const [line, body] of textBlocks(src)) {
        assert.match(body, /elide: Text\.Elide\w+/, file + ":" + line + " does not elide")
        if (line === note && /wrapMode: Text\.Wrap\b/.test(body)) assert.match(body, /maximumLineCount: 10\b/)
        else assert.match(body, /maximumLineCount: 1\b/, file + ":" + line + " is not one line")
      }
    })

  // Design, "Strong rules": what the user has to do is on screen, whole, not in a tooltip.
  test("what tells the user something to do is a Note in the panel, and wraps on the card", () => {
    const panel = read("components/SettingsPanel.qml")
    for (const source of ["panel.model.header.caption", "panel.model.fileLine", "panel.reply"])
      assert.match(panel, new RegExp("Note \\{[^{}]*\\btext: " + source.replace(/\./g, "\\.") + "\\b"), source)
    const warning = textBlocks(read("Alert.qml")).filter(([, body]) => /text: View\.linkWarning\(/.test(body))
    assert.equal(warning.length, 1)
    assert.match(warning[0][1], /wrapMode: Text\.Wrap\b/)
    assert.doesNotMatch(warning[0][1], /elide|maximumLineCount/)
  })

  test("SettingsPanel.qml shows the model's tip on the header line", () => {
    const line = textBlocks(read("components/SettingsPanel.qml")).find(([, body]) => /text: panel\.model\.header\.line\b/.test(body))
    assert.ok(line, "the header line's Text")
    assert.match(line[1], /HoverTip \{ tip: panel\.model\.header\.tip \}/)
  })

  // "More settings" and the line about the config file are not in the model: a tooltip on them shows only here.
  test("SettingsPanel.qml gives a tooltip only to the header line, the buttons, the names of the rows and Reset", () => {
    const tips = [...read("components/SettingsPanel.qml").matchAll(/^.*?(?<!string )\btip: (.*?)(?: \})?$/gm)].map((m) => m[1])
    assert.deepEqual(tips, ["modelData.tooltip || \"\"", "panel.model.header.tip", "modelData.tooltip",
      "row.modelData.tooltip || \"\"", "View.panelText(panel.texts, \"ui.panel.tip.reset\")"])
  })

  test("SettingsPanel.qml bounds the seconds field by Logic's longest timing", () => {
    const src = read("components/SettingsPanel.qml")
    const field = src.slice(src.indexOf("NumberField {"), src.indexOf("}", src.indexOf("NumberField {")))
    assert.match(field, /visible: row\.control === View\.PANEL_CONTROL\.seconds/)
    assert.match(field, /\n\s*to: Logic\.TIMING_MAX_SECONDS\n/)
  })

  test("the widget starts processes from argument lists only", () => {
    const src = read("BarWidget.qml")
    assert.doesNotMatch(src, /command:\s*["'`]/, "a command written as one string")
    assert.doesNotMatch(src, /\b(bash|sh)["']\s*,\s*["']-l?c["']/, "a shell parses a command")
    assert.doesNotMatch(src, /Util\.execDetached|execDetached\(\s*[^\[\s]/, "execDetached with a string")
    assert.match(src, /command = next\[1\] === "" \? \["omarchy-shell", "ominous", next\[0\]\] : \["omarchy-shell", "ominous", next\[0\], next\[1\]\]/)
    assert.match(src, /execDetached\(\["omarchy-launch-editor", root\.configPath\]\)/)
    // The launcher joins its words into one bash -c line: only these fixed words, nothing from the panel.
    assert.match(src, /execDetached\(\["omarchy-launch-floating-terminal-with-presentation", "omarchy-shell", "ominous", "help;", "exec", "bash"\]\)/)
  })

  test("a theme file is parsed only by Logic.parseThemeText, which holds the size cap", () => {
    const src = read("components/ThemeFile.qml")
    assert.match(src, /const r = Logic\.parseThemeText\(text\(\)\)/)
    assert.doesNotMatch(src, /JSON\.parse/)
  })

  test("the checks find what they look for", () => {
    assert.equal(textBlocks("Text {\n  text: x\n}\n").length, 1)
  })
})

describe("the calendar file's read", () => {
  test("starts in one place, only when OmaCal was not found", () => {
    const service = read("Service.qml")
    assert.equal(service.split("calendarFileProc.running = true").length, 2)
    assert.match(service, /if \(r\.error === "notFound"\) \{\s*if \(!calendarFileProc\.running\) calendarFileProc\.running = true/)
  })
})
