// tools/code-metrics.mjs on fixed text: what the blanking pass hides, the three measures, and
// the exit statuses of main, called in process (tests/run.sh --no-writes refuses a child process).
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { main, report, scanText } from "../tools/code-metrics.mjs"

/** A function written with the keyword, of `lines` lines from its opening to its closing brace. */
const fn = (name, lines) => "function " + name + "() {\n" + "  x()\n".repeat(lines - 2) + "}\n"

describe("function sizes", () => {
  test("a function's lines run from its opening brace to its closing one, named or not", () => {
    const s = scanText(fn("big", 25) + "var t = { k: function (a) {\n  return a\n} }\n")
    assert.deepEqual(s.functions.map((f) => [f.name, f.line, f.lines]), [["big", 1, 25], ["(anonymous)", 26, 3]])
  })

  test("a typed QML signature may put the brace on the next line", () => {
    const s = scanText("Item {\n  function summon(payload: var): bool\n  {\n    a()\n    b()\n  }\n}\n")
    assert.deepEqual(s.functions.map((f) => [f.name, f.line, f.lines]), [["summon", 2, 4]])
  })

  test("braces inside strings, templates, regexes and comments do not count", () => {
    const s = scanText('function f() {\n  var a = "}"; var b = `}${"}"}`; var c = /}/; // }\n  /* } */\n}\n')
    assert.deepEqual(s.functions.map((f) => f.lines), [4])
  })

  test("listed only from 20 lines and 3 times the file's median", () => {
    const out = report([
      { name: "a.mjs", text: fn("small1", 3) + fn("small2", 3) + fn("small3", 3) + fn("big", 25) },
      { name: "b.mjs", text: fn("alone", 25) },
      { name: "c.mjs", text: fn("s1", 3) + fn("s2", 3) + fn("s3", 3) + fn("mid", 19) },
    ])
    assert.match(out, /a\.mjs:10 big: 25 lines \(file median 3\)/)
    assert.doesNotMatch(out, /alone|mid/)
  })
})

describe("function complexity", () => {
  /** The three counts of the first function in a text. */
  const counts = (text) => { const f = scanText(text).functions[0]; return [f.branches, f.nesting, f.returns] }

  test("if, else if, case, for, while and catch count once each; &&, || and ? do not", () => {
    assert.deepEqual(counts("function f(a) {\n  if (a) x()\n  else if (b) y()\n  switch (a) { case 1: break; case 3: break }\n" +
      "  for (;;) {}\n  while (a) {}\n  try {} catch (e) {}\n  return a && b || c ? d : e\n}\n"), [7, 2, 1])
  })

  test("object and array literals do not nest; blocks do", () => {
    assert.deepEqual(counts("function f() {\n  var o = { a: { b: [{ c: 1 }] } }\n  return { k: o }\n}\n"), [0, 1, 1])
    assert.deepEqual(counts("function f() {\n  if (a) {\n    for (;;) {\n      if (b) { return 1 }\n    }\n  }\n  return 2\n}\n"), [3, 4, 2])
  })

  test("a nested function is measured alone and left out of its parent", () => {
    const s = scanText("function outer() {\n  function inner() {\n    if (a) { if (b) return 1 }\n    return 2\n  }\n  return inner()\n}\n")
    assert.deepEqual(s.functions.map((f) => [f.name, f.branches, f.nesting, f.returns]), [["outer", 0, 1, 1], ["inner", 2, 2, 2]])
  })

  test("listed when one count reaches its threshold, not under", () => {
    const ifs = (n) => "function f" + n + "() {\n" + "  if (a) x()\n".repeat(n) + "}\n"
    const out = report([{ name: "a.mjs", text: ifs(6) + ifs(5) + "function r() {\n" + "  return 1; return 2; return 3; return 4; return 5; return 6; return 7\n}\n" }])
    assert.match(out, /a\.mjs:1 f6: 6 branches/)
    assert.match(out, /a\.mjs:\d+ r: 0 branches, nesting 1, 7 returns/)
    assert.doesNotMatch(out, / f5:/)
  })
})

describe("literal comparisons", () => {
  test("each operator, a reversed comparison and a case label count", () => {
    const s = scanText('if (a === "x" || b !== "y" || c == \'z\' || d != "w" || "v" === e) {}\nswitch (k) { case "u": break }\n')
    assert.deepEqual(s.comparisons.map((c) => c.value).sort(), ["u", "v", "w", "x", "y", "z"])
  })

  test("a comparison inside a comment, a string, a template or a regex does not count", () => {
    const s = scanText('// a === "x"\n/* b === "y" */\nvar s = "c === \'z\'"\nvar t = `d === "w"`\nvar r = /e === "v"/\n')
    assert.deepEqual(s.comparisons, [])
  })

  test("the report gives each literal's count and files, and a total per file", () => {
    const out = report([{ name: "a.mjs", text: 'a === "x"; b === "x"' }, { name: "b.qml", text: 'c === "x"' }])
    assert.match(out, /"x": 3 in a\.mjs, b\.qml/)
    assert.match(out, /a\.mjs 2/)
  })
})

describe("repeated numbers", () => {
  test("a number in 3 places is listed, in 2 it is not, and 0, 1 and 2 never are", () => {
    const out = report([
      { name: "a.mjs", text: "f(60, 60, 45, 2, 2, 2)" },
      { name: "b.qml", text: "width: 60; height: 45; x: 1; y: 1; z: 1" },
    ])
    assert.match(out, /^ {2}60: 3 in a\.mjs, b\.qml$/m)
    assert.doesNotMatch(out, /^ {2}(45|2|1):/m)
  })

  test("numbers inside a comment, a string, a template or a regex do not count", () => {
    const s = scanText('// 77\nvar a = "77"; var b = `77`; var c = /77/; /* 77 */ var d = x77\n')
    assert.deepEqual(s.numbers, [])
  })
})

describe("hostile input", () => {
  test("a megabyte of lines, functions or unclosed brackets is measured in linear time", () => {
    const t0 = Date.now()
    scanText("x = 99;\n".repeat(131072))
    scanText("function f() { a() }\n".repeat(20000))
    scanText("function f(\n".repeat(50000))
    scanText("/* a */ / ".repeat(50000))
    // Each took minutes when the line or the closing bracket was searched from the start.
    assert.ok(Date.now() - t0 < 5000, "took " + (Date.now() - t0) + " ms")
  })
})

describe("main", () => {
  /** Collects what main prints. */
  const sink = () => { const lines = []; return { lines, out: (s) => lines.push(s) } }

  test("prints four sections over the repository and returns 0", () => {
    const o = sink()
    assert.equal(main([], o.out, o.out), 0)
    const text = o.lines.join("\n")
    for (const title of ["Function complexity", "Function sizes", "Literal comparisons", "Repeated numbers"]) assert.ok(text.includes(title), title)
  })

  test("returns 2 for an unknown option and 1 for a file that does not exist", () => {
    const o = sink()
    assert.equal(main(["--nope"], o.out, o.out), 2)
    assert.equal(main(["tests/no-such-file.mjs"], o.out, o.out), 1)
  })
})
