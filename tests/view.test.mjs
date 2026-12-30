// What the card, the panel and the terminal say (view/): the texts that were written in the QML
// files, text(), the reply of every outcome, and the rules that keep texts in view/ only.
import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { describe, test } from "node:test"
import { blank } from "../tools/code-metrics.mjs"
import { L, T, TEXTS, V, plain, shippedCharacters } from "./helpers.mjs"

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8")
const at = (h, m) => new Date(2026, 11, 9, h, m).getTime()   // local time

// The texts below were literals of the QML files up to 2fb9d70, copied from there before they moved.
describe("the card's lines", () => {
  test("the headline: whether it started, then the calendar", () => {
    assert.equal(V.headline(T, false, ""), "MEETING")
    assert.equal(V.headline(T, true, ""), "MEETING STARTED")
    assert.equal(V.headline(T, false, "Work"), "MEETING  ·  Work")
    assert.equal(V.headline(T, true, "Work"), "MEETING STARTED  ·  Work")
  })

  test("the title, or a word for a meeting without one", () => {
    assert.equal(V.cardTitle(T, "Weekly sync"), "Weekly sync")
    assert.equal(V.cardTitle(T, L.eventPayload({ title: "  " }).title), "Meeting")
  })

  test("the time and place", () => {
    assert.equal(V.timeLine(at(9, 5), 0, ""), "09:05")
    assert.equal(V.timeLine(at(9, 5), at(10, 0), ""), "09:05 – 10:00")
    assert.equal(V.timeLine(at(9, 5), at(10, 0), "Room 1"), "09:05 – 10:00   Room 1")
    assert.equal(V.timeLine(at(23, 59), 0, "Room 1"), "23:59   Room 1")
  })

  test("a time that is no time is empty, as Qt writes it", () => {
    for (const ms of [NaN, Infinity, 1e300, 8.7e15]) assert.equal(V.clockTime(ms), "", String(ms))
  })

  test("the buttons and the mode switch", () => {
    assert.equal(V.text(T, "ui.card.button.join", ["Meet"]), "Join on Meet")
    assert.equal(V.text(T, "ui.card.button.dismiss"), "Dismiss")
    assert.equal(V.text(T, "ui.card.button.back"), "Back")
    assert.equal(V.text(T, "ui.card.button.nextMonitor"), "Next monitor")
    assert.equal(V.text(T, "ui.card.mode.playful"), "Playful")
  })

  test("the keys", () => {
    const hints = (o) => V.keyHints(T, { aside: false, hasLink: false, canMove: false, ...o })
    assert.equal(hints({}), "Enter  confirm    Esc  dismiss    M  mode")
    assert.equal(hints({ hasLink: true }), "← →  choose    Enter  confirm    Esc  dismiss    M  mode")
    assert.equal(hints({ canMove: true }), "Enter  confirm    Esc  dismiss    M  mode    N  next monitor")
    assert.equal(hints({ hasLink: true, canMove: true }), "← →  choose    Enter  confirm    Esc  dismiss    M  mode    N  next monitor")
    assert.equal(hints({ aside: true, hasLink: true, canMove: true }), "\udb80\udf0c  Keyboard free")
  })
})

describe("the replies the service built", () => {
  const said = (verb, outcome, reply) => assert.equal(V.replyText(verb, outcome), reply)

  test("refused before it runs, whatever the command", () => {
    for (const verb of Object.keys(L.COMMANDS)) {
      said(verb, { kind: "demo" }, "demo running: nothing changed")
      said(verb, { kind: "not-ready" }, "not ready yet, try again")
    }
    said("status", { kind: "unknown-command", verb: "status" }, 'unknown command "status"')
    said("a\nb", { kind: "unknown-command", verb: "a\nb" }, 'unknown command "a\\nb"')
  })

  test("save", () => {
    said("save", { kind: "nothing", failed: [] }, "nothing to save: ominous.json already gives the settings in use")
    said("save", { kind: "nothing", failed: ["state.json", "themes.json"] },
         "nothing to save: ominous.json already gives the settings in use; could not clear state.json, themes.json")
    said("save", { kind: "saved", keys: ["mode", "dim"], backup: false, failed: [] }, "saved to ominous.json: mode, dim")
    said("save", { kind: "saved", keys: ["mode"], backup: true, failed: ["state.json"] },
         "saved to ominous.json: mode; the file as it was is in ominous.json.bak; could not clear state.json")
    said("save", { kind: "unreadable" }, "nothing saved: ominous.json cannot be read")
    said("save", { kind: "changed" }, "nothing saved: ominous.json changed since Ominous read it; try again")
    said("save", { kind: "not-written", file: "ominous.json.bak" }, "nothing saved: could not write ominous.json.bak")
    said("save", { kind: "not-written", file: "ominous.json" }, "nothing saved: could not write ominous.json")
    said("save", { kind: "restored", keys: ["mode", "dim"] }, "nothing saved: ominous.json read back different (mode, dim); the old file is back")
    said("save", { kind: "restored", keys: [] }, "nothing saved: ominous.json read back different (the file); the old file is back")
    said("save", { kind: "not-restored", keys: ["mode"] },
         "nothing saved: ominous.json read back different (mode); could not put the old file back: it is in ominous.json.bak")
  })

  test("the rest", () => {
    const all = "every panel setting, the saved mode and the saved characters back to ominous.json or the default; applies from the next alert"
    said("reset", { ...L.resetCommand("all", {}), failed: [] }, all)
    said("reset", { ...L.resetCommand("all", {}), failed: ["overrides.json"] }, "could not clear overrides.json; the rest is " + all)
    said("mode", L.modeCommand("playful"), "mode: playful; applies from the next alert")
    said("demo", L.demoCommand("0"), "demo ended")
    said("demo", L.demoCommand("basic 5"), "ok")
    said("calendars", { kind: "reading" }, "reading the calendars")
    for (const verb of ["test", "preview"]) {
      said(verb, { kind: "ok" }, "ok")
      said(verb, { kind: "failed" }, "failed")
    }
  })
})

// Design of texts-out-of-logic, decision 5: the panel's line holds 55 characters.
describe("the panel's line after a save or a reset", () => {
  const FILE = "state.json"

  test("each outcome of a save, of a reset of every setting and of a refusal has its line", () => {
    assert.deepEqual(Object.keys(V.RESULT_LINES.save).sort(), [...L.OUTCOMES.save].sort())
    assert.deepEqual(Object.keys(V.RESULT_LINES).sort(), ["reset", "save"])
    assert.deepEqual(Object.keys(V.RESULT_LINES.reset), ["all"])
    // A panel command that exists is never unknown.
    assert.deepEqual(Object.keys(V.REFUSED_LINES).sort(), L.COMMAND_REFUSALS.filter((k) => k !== "unknown-command").sort())
  })

  test("the lines", () => {
    const line = (verb, o) => V.resultLine(T, verb, o)
    assert.equal(line("save", { kind: "saved", keys: ["mode"], backup: true, failed: [] }), "Saved to ominous.json")
    assert.equal(line("save", { kind: "saved", keys: ["mode"], backup: true, failed: [FILE, "themes.json"] }),
                 "Saved, but could not clear state.json, themes.json")
    assert.equal(line("save", { kind: "nothing", failed: [] }), "Nothing to save: ominous.json already has it all")
    assert.equal(line("save", { kind: "nothing", failed: [FILE] }), "Nothing to save, but could not clear state.json")
    assert.equal(line("save", { kind: "ignored", keys: ["leadSeconds", "dim"] }), "Not saved: first fix leadSeconds, dim in ominous.json")
    assert.equal(line("save", { kind: "not-written", file: "ominous.json.bak" }), "Not saved: ominous.json.bak cannot be written")
    assert.equal(line("save", { kind: "restored", keys: [] }), "Not saved: the check failed, the old file is back")
    assert.equal(line("reset", { ...L.resetCommand("all", {}), failed: [] }), "All settings are back to ominous.json or the default")
    assert.equal(line("reset", { ...L.resetCommand("all", {}), failed: [FILE] }), "Not all reset: could not clear state.json")
    assert.equal(line("reset", { kind: "demo" }), "A demo is running: nothing changed")
    assert.equal(line("save", { kind: "not-ready" }), "Not ready yet. Try again")
    assert.equal(line("reset", L.resetCommand("dim", {})), "", "a reset of one setting shows no line")
  })

  test("a line without a value fits, whole", () => {
    const fixed = Object.keys(TEXTS).filter((k) => k.startsWith("ui.panel.result.") && !TEXTS[k].includes("%1"))
    assert.ok(fixed.length > 0)
    for (const k of fixed) assert.ok(V.text(T, k).length <= 55, k + ": " + V.text(T, k).length)
  })

  test("a refused key with a line break stays one line", () => {
    const refusal = L.saveRefusal(L.parseConfig(JSON.stringify({ themes: { "a\nb": "x" } })))
    assert.equal(L.cleanText(V.resultLine(T, "save", refusal), V.RESULT_LINE_MAX), 'Not saved: first fix themes."a\\nb" in ominous.json')
  })
})

describe("the panel's line, with any number of refused keys", () => {
  const line = (themes) => V.resultLine(T, "save", L.saveRefusal(L.parseConfig(JSON.stringify({ themes }))))

  test("names five, and counts the rest", () => {
    assert.equal(line({ a: 1, b: 1, c: 1, d: 1, e: 1 }),
                 "Not saved: first fix themes.a, themes.b, themes.c, themes.d, themes.e in ominous.json")
    assert.equal(line({ a: 1, b: 1, c: 1, d: 1, e: 1, f: 1, g: 1 }),
                 "Not saved: first fix themes.a, themes.b, themes.c, themes.d, themes.e and 2 more in ominous.json")
  })

  test("is never cut, whatever the keys", () => {
    for (const key of ["k".repeat(300), "\u202e\n\"".repeat(100), "\u{1F600}".repeat(100)]) {
      const themes = Object.fromEntries(Array.from({ length: 1000 }, (_, i) => [i + key, 1]))
      const s = line(themes)
      assert.ok(s.endsWith(" and 995 more in ominous.json"), s)
      assert.equal(L.cleanText(s, V.RESULT_LINE_MAX), s)
    }
  })
})

describe("text()", () => {
  test("fills the marks once, and leaves one with no value", () => {
    assert.equal(V.text(T, "ui.card.notice.closing", ["Moved to %1", 3]), "Moved to %1 - closing in 3 s")
    assert.equal(V.text(T, "ui.card.button.join"), "Join on %1")
    assert.equal(V.text(T, "ui.card.button.join", ["$&"]), "Join on $&")
  })

  test("one or other, by the first value", () => {
    const counted = Object.keys(TEXTS).filter((k) => typeof TEXTS[k] !== "string")
    assert.ok(counted.length > 0)
    for (const k of counted) {
      const { one, other } = TEXTS[k]
      for (const [n, want] of [[1, one], ["1", one], [0, other], [2, other], [11, other]])
        assert.equal(V.text(T, k, [n]), want.replaceAll("%1", String(n)), k + " " + n)
    }
  })

  test("a day of the week, 0 for Sunday as Date.getDay()", () => {
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    assert.deepEqual(days.map((_, i) => T.weekday(i)), days)
    // 6 December 2026 is a Sunday; at() gives the 9th, a Wednesday.
    for (const [i, day] of days.entries())
      assert.equal(V.clockLabel(T, new Date(2026, 11, 6 + i, 9, 0).getTime(), new Date(2026, 11, 20).getTime()), day + " 09:00")
  })

  test("an unknown key is its own text, and nothing comes from the prototype", () => {
    for (const k of ["ui.card.none", "toString", "constructor", "__proto__"]) assert.equal(V.text(T, k), k)
  })
})

// Lists that must agree: COMMANDS and OUTCOMES in logic/panel.mjs, the reply tables in
// view/terminal.mjs, and the kinds the code gives.
describe("every outcome has its words", () => {
  const verbs = Object.keys(L.OUTCOMES)

  test("each command that replies with a text is in one reply table", () => {
    const named = Object.keys(L.COMMANDS).filter((n) => n !== "status")   // `status` prints the status itself
    assert.deepEqual([...Object.keys(V.REPLIES), ...Object.keys(V.REPORTS)].sort(), named.sort())
    assert.deepEqual(Object.keys(V.REPLIES).sort(), [...verbs].sort())
  })

  test("each kind has a reply, and no reply is left without a kind", () => {
    for (const verb of verbs) assert.deepEqual(Object.keys(V.REPLIES[verb]).sort(), [...L.OUTCOMES[verb]].sort(), verb)
    assert.deepEqual(Object.keys(V.REFUSAL_REPLIES).sort(), [...L.COMMAND_REFUSALS].sort())
    // A shared word would hide a command's own outcome behind the refusal's text.
    for (const verb of verbs) for (const k of L.OUTCOMES[verb]) assert.ok(!L.COMMAND_REFUSALS.includes(k), verb + " " + k)
  })

  test("the kinds the code gives are the declared ones, all of them", () => {
    const code = [...["overrides", "themes", "card", "payloads", "panel"].map((f) => "logic/" + f + ".mjs"), "Service.qml"].map((f) => {
      const b = blank(read(f))
      const quotedIn = (from, to) => [...b.strings].filter(([i]) => i > from && i < to).map(([, s]) => s)
      return { file: f, all: [...b.strings.values()], kinds: [...b.code.matchAll(/\bkind: ([^,}\n]*)/g)].flatMap((m) => quotedIn(m.index, m.index + m[0].length)) }
    })
    const known = [...Object.values(L.OUTCOMES).flat(), ...L.COMMAND_REFUSALS, ...L.NOTICE_KINDS, ""]
    for (const c of code) assert.deepEqual(c.kinds.filter((k) => !known.includes(k)), [], c.file)
    // OUTCOMES itself holds each kind once per command: one more place must give it.
    const given = code.flatMap((c) => c.all)
    for (const k of new Set([...Object.values(L.OUTCOMES).flat(), ...L.COMMAND_REFUSALS])) {
      const declared = [...Object.values(L.OUTCOMES), L.COMMAND_REFUSALS].filter((list) => list.includes(k)).length
      assert.ok(given.filter((s) => s === k).length > declared, "nothing gives the outcome " + k)
    }
  })
})

// A field misspelt in a text, or no longer given, reads as "undefined". tsc sees it where logic/
// makes the outcome (CommandOutcomes); it does not read Service.qml, which makes the others.
describe("no reply says \"undefined\"", () => {
  const NAMES = ["boss", "classic", "marine", "shiba"]
  const clean = (said, what) => {
    assert.ok(said.length > 0, what + " says nothing")
    assert.doesNotMatch(said, /undefined|null|NaN|\[object/, what)
  }

  /** The fields of an outcome that Service.qml writes: each must be in the function that writes it. */
  const fromService = (name, fields) => {
    const body = read("Service.qml").split("  function " + name + "(")[1].split("\n  }\n")[0]
    for (const k of Object.keys(fields)) assert.match(body, new RegExp("[{,]\\s*" + k + ": "), name + " gives no " + k)
    return fields
  }

  test("each outcome of each command, in the terminal and in the panel", () => {
    const theme = (spec) => L.themeCommand(spec, {}, NAMES, "professional")
    const set = (spec, values = {}) => L.setCommand(spec, values, L.normalizeConfig({}))
    const failed = ["state.json"]
    const keys = ["mode", "dim"]
    const outcomes = {
      test: [{ kind: "ok" }, { kind: "failed" }],
      preview: [L.previewPayload("no-phase", 0), { kind: "ok" }, { kind: "failed" }],
      themes: [fromService("cmdThemes", { kind: "list", catalog: NAMES.map((name) => ({ name, source: "shipped" })),
                                          effective: { professional: "classic", playful: "shuffle" }, rotation: { exclude: ["boss"], next: "shiba" } })],
      theme: ["", "shuffle professional", "nobody", "reset", "reset playful", "shiba playful", "marine professional"].map(theme),
      set: [set("x".repeat(L.MAX_OVERRIDES_CHARS + 1)), set(""), set("joinHosts []"), set("leadSeconds soon"),
            set("leadSeconds 90", { calendars: ["c".repeat(L.MAX_OVERRIDES_CHARS)] }), set("leadSeconds 60"), set("leadSeconds 90")],
      reset: [...["joinHosts", "dim", "leadSeconds"].map((key) => L.resetCommand(key, { leadSeconds: 90 })),
              { ...L.resetCommand("all", {}), ...fromService("cmdReset", { failed }) }],
      mode: ["", "playful"].map(L.modeCommand),
      hold: ["soon", "0", "30"].map((spec) => L.holdCommand(spec, 0)),
      demo: ["", "0", "basic 5"].map(L.demoCommand),
      config: [fromService("cmdConfig", { kind: "text", text: "{}" })],
      save: [{ kind: "unreadable" }, { kind: "changed" }, L.sizeRefusal(L.MAX_CONFIG_CHARS + 1), L.saveRefusal({ error: "broken", ignoredKeys: [] }),
             L.saveRefusal({ error: "", ignoredKeys: keys }), L.saveRefusal({ error: "", ignoredKeys: Array(9).fill("dim") }),
             fromService("saveWrite", { kind: "not-written", file: "ominous.json" }),
             ...["restored", "not-restored"].map((kind) => fromService("saveReadBack", { kind, keys })),
             fromService("cmdSave", { kind: "nothing", failed }), fromService("cmdSave", { kind: "saved", keys, backup: true, failed })],
      help: [{ kind: "text" }],
      calendars: [{ kind: "reading" }]
    }
    for (const [verb, kinds] of Object.entries(L.OUTCOMES)) {
      assert.deepEqual([...new Set(outcomes[verb].map((o) => o.kind))].sort(), [...kinds].sort(), verb)
      for (const o of outcomes[verb]) {
        clean(V.replyText(verb, o), verb + " " + o.kind)
        if (V.RESULT_LINES[verb]?.[o.kind]) clean(V.resultLine(T, verb, o), "the panel's " + verb + " " + o.kind)
      }
    }
    clean(V.replyText("nope", { kind: "unknown-command", verb: "nope" }), "unknown-command")
  })

  test("each report: next, pin, the pool and the defaults", () => {
    const state = (o) => ({ ...L.parseServiceState(""), ...o })
    const ctx = (o) => ({ state: state({ exclude: ["boss"] }), catalog: [...NAMES, "extra"], professional: "classic", playful: "shuffle", next: "shiba", ...o })
    const next = (verb, spec, o) => [verb, { ...fromService(verb === "pin" ? "cmdPin" : "cmdNext", { playful: ctx(o).playful }), ...L.nextCommand(verb, spec, ctx(o)) }]
    const pool = (verb, spec, o) => [verb, L.excludeCommand(verb, spec, ctx(o))]
    const defaults = (verb, spec, epoch) => [verb, L.defaultsCommand(verb, spec, { state: state({ epoch }), setKeys: ["dim"], savedMode: true, savedThemes: { playful: "shiba" }, panelKeys: ["leadSeconds"] })]
    const full = state({ exclude: Array.from({ length: L.MAX_STATE_NAMES }, (_, i) => "gone" + i) })
    const reports = [
      next("next", ""), next("next", "", { playful: "marine" }), next("pin", ""), next("pin", "shiba", { playful: "marine" }),
      ...["nobody", "classic", "boss", "shiba"].map((name) => next("pin", name)),
      pool("excluded", ""), pool("excluded", "", { state: state({}), catalog: [] }), pool("include", ""), pool("include", "shiba"), pool("include", "boss"),
      ...["", "nobody", "classic", "boss", "shiba"].map((name) => pool("exclude", name)),
      pool("exclude", "shiba", { catalog: NAMES }), pool("exclude", "shiba", { state: full }),
      ...[1, L.LATEST_EPOCH, L.LATEST_EPOCH + 1].map((epoch) => defaults("defaults", "", epoch)),
      ...["latest", "1", "nope"].map((spec) => defaults("adopt", spec, 1)), defaults("adopt", "latest", L.LATEST_EPOCH + 1)
    ]
    assert.deepEqual([...new Set(reports.map(([verb]) => verb))].sort(), Object.keys(V.REPORTS).sort())
    assert.deepEqual([...new Set(reports.map(([, d]) => d.reason).filter(Boolean))].sort(), [...L.REFUSE_REASONS].sort())
    assert.deepEqual([...new Set(reports.map(([, d]) => d.action))].sort(), [...L.COMMAND_ACTIONS].sort())
    for (const [verb, d] of reports) clean(V.replyText(verb, d), [verb, d.action, d.reason].join(" "))
  })
})

describe("the lists of view/ and of logic/ agree", () => {
  test("a card's word for each notice field, mode and kind of host", () => {
    assert.deepEqual(Object.keys(V.NOTICE_FIELD_TEXTS), L.NOTICE_FIELDS.map((f) => f[0]))
    assert.deepEqual(Object.keys(V.MODE_TEXTS), [...L.MODES])
    assert.deepEqual(Object.keys(V.JOIN_NOTE_TEXTS), [...L.JOIN_NOTES])
  })
})

// docs/contributing/design.md: user-visible text is built only in view/.
describe("texts are only in view/", () => {
  const files = (dir, end) => readdirSync(new URL("../" + dir, import.meta.url), { recursive: true }).filter((f) => f.endsWith(end)).map((f) => dir + f)
  const qml = [...["Alert.qml", "Service.qml", "BarWidget.qml"], ...files("components/", ".qml")]

  /** The string literals of a file outside its imports: the line, the content and the code before it. */
  const literals = (text) => {
    const b = blank(text)
    return [...b.closes].map(([open, close]) => {
      const start = b.code.lastIndexOf("\n", open) + 1
      return { line: text.slice(0, open).split("\n").length, s: b.strings.get(close), before: b.code.slice(start, open) }
    }).filter((l) => !/^\s*(import|export \*)/.test(l.before))
  }

  /** Two words or more, or a word that starts with a capital: what no id of ours looks like. */
  const reads = (s) => /[A-Za-z]\W*\s+\W*[A-Za-z]/.test(s)
  const SHOWN = /^\s*(?:readonly property string )?(?:text|label|description|tooltipText|tip|message|confirmText|cancelText|noSelectionText|placeholderText|title)\s*:/

  const textsInQml = (text) => literals(text)
    .filter((l) => !/Quickshell\.env\($/.test(l.before) && !/^ui\./.test(l.s))
    .filter((l) => reads(l.s) || /^[A-Z]/.test(l.s) || (SHOWN.test(l.before) && /[A-Za-z]/.test(l.s)))
    .map((l) => l.line + ": " + l.s)

  for (const file of qml)
    test(file + " writes no text", () => {
      assert.deepEqual(textsInQml(read(file)), [])
      assert.doesNotMatch(blank(read(file)).code, /`/, "a template literal, which this test does not read")
    })

  // The words that stay in logic/, for programs, the log or a file's format, by the top-level name
  // that holds them; "*" for a module that holds nothing else.
  const KEPT = {
    "logic/log.mjs": { "*": "the shell's log" },
    "logic/sources/calendar-file.mjs": { "*": "a shell command" },
    "logic/sources/omacal.mjs": { "*": "shell commands" },
    "logic/agenda.mjs": { AGENDA_ERROR_TEXTS: "status and the log: the last error", CALENDARS_COMMAND: "OmaCal's arguments" },
    "logic/characters.mjs": { nextCharacter: "status: themeError" },
    "logic/themes.mjs": { pickTheme: "status: themeError", themeCatalog: "status: the source of a character" },
    "logic/links.mjs": { JOIN_SERVICES: "names of services, stored in joinServicesRemove" },
    "logic/overrides.mjs": { parseOverrides: "status: ignoredOverrides", savedConfigText: "a comment of ominous.json" },
    "logic/config.mjs": { CONFIG_FIELDS: "comments of ominous.json", configHeader: "comments of ominous.json",
                          configSchema: "the schema of ominous.json", parseConfig: "status: configError" }
  }

  // A sentence that names a button or a setting takes the name from that control's own text.
  test("the controls a text names are the ones its reference declares, and only panelText() words it", () => {
    const rules = JSON.parse(read("i18n/panel/reference.json"))
    const named = Object.entries(rules).map(([key, r]) => [key, Object.values(r.args || {}).filter((a) => a.control)]).filter(([, args]) => args.length > 0)
    assert.deepEqual(Object.fromEntries(named.map(([key, args]) => [key, args.map((a) => a.control)])), V.NAMED_CONTROLS)
    for (const [key, args] of named) {
      const marks = Object.keys(rules[key].args)
      assert.deepEqual(marks.slice(-args.length), marks.filter((m) => rules[key].args[m].control), key + ": the names come after the values")
      const values = marks.slice(0, -args.length).map(() => "x")
      const said = V.panelText(T, key, values)
      for (const a of args) {
        assert.equal(a.example, TEXTS[a.control], key + ": the example is the label")
        assert.ok(said.includes("“" + V.text(T, a.control) + "”"), key + " names " + a.control)
      }
      assert.doesNotMatch(said, /%[1-9]/, key)
    }
    // A mark in quotation marks is a control's name, so it is declared as one.
    const quoted = Object.entries(TEXTS).filter(([, t]) => typeof t === "string" && /“/.test(t)).map(([key]) => key)
    assert.deepEqual(quoted.sort(), Object.keys(V.NAMED_CONTROLS).sort())
    const bare = [...qml, ...files("view/", ".mjs")].flatMap((f) => [...read(f).matchAll(/\btext\([\w.]+, "(ui\.[\w.]+)"/g)].map((m) => m[1]))
    assert.deepEqual(bare.filter((k) => Object.hasOwn(V.NAMED_CONTROLS, k)), [])
  })

  // A single lower-case word ("title", "link") can be an id too: the Review reads for those.
  const shown = Object.values(TEXTS).flatMap((t) => typeof t === "string" ? [t] : Object.values(t)).filter((t) => /^[A-Z]/.test(t))

  /** The texts of a module of logic/, each with the top-level name whose code holds it. */
  const textsInLogic = (text) => {
    const lines = blank(text).code.split("\n")
    return literals(text).filter((l) => reads(l.s) || shown.includes(l.s)).map((l) => {
      const above = lines.slice(0, l.line).findLast((c) => /^(export )?(var|function) /.test(c))
      return { name: /(?:var|function) (\w+)/.exec(above || "")?.[1] || "", at: l.line + ": " + l.s }
    })
  }

  test("logic/ holds only the words listed here, and each listed name still holds one", () => {
    const found = {}
    for (const file of files("logic/", ".mjs")) {
      const kept = KEPT[file] || {}
      const texts = textsInLogic(read(file))
      assert.deepEqual(kept["*"] ? [] : texts.filter((t) => !Object.hasOwn(kept, t.name)).map((t) => t.at), [], file)
      if (texts.length > 0) found[file] = kept["*"] ? ["*"] : [...new Set(texts.map((t) => t.name))].sort()
    }
    assert.deepEqual(found, Object.fromEntries(files("logic/", ".mjs").filter((f) => KEPT[f]).map((f) => [f, Object.keys(KEPT[f]).sort()])))
  })

  test("every key used is in i18n/, and every key of i18n/ is used", () => {
    const users = [...qml, ...files("view/", ".mjs")]
    const used = users.flatMap((f) => literals(read(f)).map((l) => l.s)).filter((s) => /^ui\..*\w$/.test(s))   // "ui.panel." is an area
    const lines = shippedCharacters().flatMap((name) => L.PHASES.map((phase) => "theme." + name + "." + phase))
    assert.deepEqual([...new Set(used), ...lines].sort(), Object.keys(TEXTS).sort())
  })

  test("the scans find what they look for", () => {
    assert.deepEqual(textsInQml('Text {\n  text: "ok"\n  tip: View.text("ui.card.x")\n  a: x ? "Dismiss" : Quickshell.env("HOME")\n  b: "a-b"\n}\n'),
                     ["2: ok", "4: Dismiss"])
    assert.deepEqual(plain(textsInLogic('import { a } from "./b c.mjs"\n// "not this"\nexport function f() {\n  return "a word" + "id" + "Dismiss"\n}\n')),
                     [{ name: "f", at: "4: a word" }, { name: "f", at: "4: Dismiss" }])
  })
})
