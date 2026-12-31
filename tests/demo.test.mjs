// The panel demo (`demo` command): its argument, the synthetic status, the refused commands and
// the panel's rectangle in a capture.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { describe, test } from "node:test"
import { L, T, V, plain, rows, row, shippedCharacters } from "./helpers.mjs"

const start = new Date(2026, 11, 9, 10, 0).getTime()   // local time
const run = (o = {}) => ({ ready: true, holdSeconds: 0, demoStartMs: start, demoSeconds: 20, demoPanel: null, demoLanguage: "", ...o })
const scenes = ["basic", "more", "strategy", "changed", "file"]
const LANGUAGES = ["en", "it", "pt-BR"]
const demo = (spec) => L.demoCommand(spec, LANGUAGES)

describe("demo command", () => {
  test("each scene with whole seconds from 1 to 60 starts", () => {
    assert.deepEqual(Object.keys(L.DEMO_SCENES), scenes)
    for (const s of scenes) assert.deepEqual(plain(demo(s + " 30")), { kind: "started", scene: s, seconds: 30, language: "" })
    assert.deepEqual(plain(demo("basic 1")), { kind: "started", scene: "basic", seconds: 1, language: "" })
    assert.deepEqual(plain(demo("basic 60")), { kind: "started", scene: "basic", seconds: 60, language: "" })
    assert.deepEqual(plain(demo("  more   30 ")), { kind: "started", scene: "more", seconds: 30, language: "" })
  })

  test("0 ends a demo", () => {
    assert.deepEqual(plain(demo("0")), { kind: "ended", scene: "", seconds: 0, language: "" })
    assert.deepEqual(plain(demo(" 0 ")), { kind: "ended", scene: "", seconds: 0, language: "" })
  })

  test("anything else is refused, with the scenes named", () => {
    for (const bad of ["party 30", "more 61", "more 0", "more 1.5", "more", "abc", "", undefined, null,
                       "more 30 x", "MORE 30", "constructor 30", "__proto__ 30", "more -5", "more 0x1"]) {
      const r = demo(bad)
      assert.deepEqual(plain(r), { kind: "usage" }, String(bad) + " is refused")
      for (const s of scenes) assert.ok(V.replyText("demo", r).includes(s), "the reply names " + s)
    }
  })
})

describe("demo in a language", () => {
  test("one there are texts for, after the seconds", () => {
    assert.deepEqual(plain(demo("more 20 lang=it")), { kind: "started", scene: "more", seconds: 20, language: "it" })
    assert.deepEqual(plain(demo(" more  20   lang=pt-BR ")), { kind: "started", scene: "more", seconds: 20, language: "pt-BR" })
    for (const bad of ["more lang=it 20", "lang=it more 20", "more 20 it", "more 20 lang=it x", "0 lang=it", "party 20 lang=xx", "more 61 lang=it"])
      assert.deepEqual(plain(demo(bad)), { kind: "usage" }, bad)
  })

  test("any other is refused, with the ones there are", () => {
    for (const code of ["xx", "", "reference", "../it"])
      assert.deepEqual(plain(demo("more 20 lang=" + code)), { kind: "language", asked: code, languages: LANGUAGES })
    assert.equal(V.replyText("demo", demo("more 20 lang=xx")), 'no texts in "xx"; lang= takes one of: en, it, pt-BR')
  })

  test("the status carries it to the panel", () => {
    assert.deepEqual(["", "it"].map((demoLanguage) => L.demoStatus("basic", run({ demoLanguage })).demo.language), ["", "it"])
  })
})

describe("demo status", () => {
  // Lists that must agree: STATUS_KEYS is the status reply's shape, built by statusJoin for both
  // Service.statusObject (tests/style.test.mjs) and a demo; a demo's status adds `demo`.
  test("the four parts give every key of STATUS_KEYS once, and only those", () => {
    const st = L.demoStatus("basic", run())
    const parts = [
      L.statusRun({ ready: true, lastEvent: "", lastEventAt: "", holdSeconds: 0, demoScene: "", demoSeconds: 0, demoPanel: null }),
      L.statusConfig({ config: st.config, file: st.config, overrides: {}, ignoredOverrides: [], setKeys: [], savedMode: false,
                       savedThemes: {}, unknownKeys: [], ignoredValues: [], configError: "" }),
      L.statusCharacters({ mode: "playful", themes: st.themes, themeError: "", epoch: 1, known: true, strategy: "",
                           next: "", excluded: [], characters: [], cardCharacter: "" }),
      L.statusAgenda({ calendarList: [], snapshot: { events: 0, upcomingAlertable: 0, nextStart: null }, lastFetchMs: 0, source: "",
                       omacal: { error: "" }, calendarFile: { error: "", changedMs: 0, unreadEvents: 0 } }),
    ]
    const keys = parts.flatMap((p) => Object.keys(p))
    assert.deepEqual([...keys].sort(), [...L.STATUS_KEYS].sort())
    assert.deepEqual(Object.keys(L.statusJoin(parts)), [...L.STATUS_KEYS])
  })

  test("the sources in status: the one in use, its error as lastError, the calendar file's facts", () => {
    const agenda = (source, omacal, calendarFile) => L.statusAgenda({
      calendarList: [{ name: "Work", value: "work" }], snapshot: { events: 0, upcomingAlertable: 0, nextStart: null },
      lastFetchMs: 0, source, omacal,
      calendarFile: { changedMs: 0, unreadEvents: 0, calendars: [{ name: "File", value: "file" }], ...calendarFile } })
    const file = agenda("calendarFile", { error: "notFound" }, { error: "tooLarge", changedMs: Date.UTC(2026, 11, 1), unreadEvents: 2 })
    assert.equal(file.lastError, "calendar file too large")
    assert.equal(file.agendaSource, "calendarFile")
    assert.deepEqual(plain(file.agendaSources), {
      omacal: { inUse: false, error: "notFound" },
      calendarFile: { inUse: true, error: "tooLarge", changedAt: "2026-12-01T00:00:00.000Z", unreadEvents: 2 } })
    assert.deepEqual(plain(file.calendarList), [{ name: "File", value: "file" }])
    const none = agenda("", { error: "notFound" }, { error: "" })
    assert.equal(none.lastError, "omacal exited with 127")
    assert.deepEqual(plain(none.calendarList), [{ name: "Work", value: "work" }])
    assert.deepEqual(plain(none.agendaSources.calendarFile), { inUse: false, error: "", changedAt: null, unreadEvents: 0 })
  })

  test("the user's allowAiTranslations does not come in: a demo has the default", () => {
    for (const s of Object.keys(L.DEMO_SCENES)) assert.equal(L.demoStatus(s, run()).config.allowAiTranslations, false, s)
  })

  test("its keys are STATUS_KEYS, then demo; nothing of the user's last line", () => {
    for (const s of Object.keys(L.DEMO_SCENES)) {
      const st = L.demoStatus(s, run())
      assert.deepEqual(Object.keys(st), [...L.STATUS_KEYS, "demo"], s)
      assert.equal(st.lastEvent, "")
      assert.equal(st.lastEventAt, null)
    }
  })

  test("each scene's look in the panel", () => {
    const basic = L.demoStatus("basic", run())
    const m = V.panelModel(T, basic, start)
    assert.equal(basic.demo.look.moreOpen, false)
    assert.equal(row(m, "themes.playful").value, "marine")
    assert.equal(row(m, "next"), undefined)
    assert.equal(m.moreChanged, false)
    assert.ok(!rows(m).some((r) => r.resettable === true), "nothing set from the panel")

    assert.equal(L.demoStatus("more", run()).demo.look.moreOpen, true)

    const strategy = L.demoStatus("strategy", run())
    const ms = V.panelModel(T, strategy, start)
    assert.equal(strategy.demo.look.moreOpen, true)
    assert.equal(row(ms, "themes.playful").value, "shuffle")
    assert.equal(row(ms, "next").value, "shiba")
    assert.equal(row(ms, "pool").display, "2 / 3")
    assert.deepEqual(plain(row(ms, "pool").value), ["marine", "shiba"])

    const changed = L.demoStatus("changed", run())
    const mc = V.panelModel(T, changed, start)
    assert.equal(changed.demo.look.moreOpen, false)
    assert.equal(row(mc, "leadSeconds").value, 120)
    assert.equal(row(mc, "leadSeconds").resettable, true)
    assert.equal(row(mc, "calendars").resettable, true)
    assert.equal(row(mc, "calendars").display, "1 / 2")
    assert.equal(row(mc, "dim").percent, 80)
    assert.equal(mc.moreChanged, true, "the Veil, behind More settings, was set here")
    // marine is not the default playful theme: saved, so "Save to config file" has something to
    // move and the line about the config file shows; strategy keeps the default and sets nothing.
    assert.deepEqual(scenes.map((s) => V.panelModel(T, L.demoStatus(s, run()), start).fileLine !== ""), [true, true, false, true, true])
    for (const s of scenes) {
      assert.equal(L.demoStatus(s, run()).mode, "playful")
      assert.equal(L.demoStatus(s, run()).demo.scene, s)
    }
  })

  test("each scene's top: the panel's own, More settings when open, or a row its panel shows", () => {
    assert.deepEqual(plain(scenes.map((s) => L.DEMO_SCENES[s].look.top)), ["", "more", "mode", "", ""])
    for (const s of scenes) {
      const st = L.demoStatus(s, run())
      const { moreOpen, top } = st.demo.look
      assert.equal(top, L.DEMO_SCENES[s].look.top)
      if (top === "") continue
      if (top === "more") { assert.equal(moreOpen, true, s); continue }
      const r = row(V.panelModel(T, st, start), top)
      assert.ok(r, s + ": its panel shows " + top)
      assert.ok(r.always || moreOpen, s + ": " + top + " is in view only with More settings open")
    }
    // The strategy's view holds what the scene is for: the section of the strategy and the next character.
    const strategy = V.panelModel(T, L.demoStatus("strategy", run()), start)
    const character = strategy.sections.find((sec) => sec.rows.some((r) => r.key === "mode"))
    assert.deepEqual(plain(character.rows.filter((r) => r.always).map((r) => r.key)), ["mode", "themes.playful", "next"])
  })

  test("file: the calendar file as the source, named work@example.com, three days old", () => {
    const st = L.demoStatus("file", run())
    assert.deepEqual([st.agendaSource, st.lastError, st.agendaSources.omacal.error], ["calendarFile", "", "notFound"])
    const m = V.panelModel(T, st, start)
    assert.equal(m.header.caption, "Calendar file, 3 days old")
    assert.deepEqual([row(m, "calendars").display, row(m, "calendars").caption], ["All calendars", "work@example.com"])
  })

  test("only fixed values: same arguments, same object; fixed calendars, hosts and characters", () => {
    for (const s of scenes) {
      const a = L.demoStatus(s, run()), b = L.demoStatus(s, run())
      assert.deepEqual(plain(a), plain(b))
      assert.deepEqual(plain(a.calendarList.map((c) => c.value)),
                       s === "file" ? ["work@example.com"] : ["personal", "work@example.com"])
      for (const c of a.config.calendars) assert.ok(["personal", "work@example.com"].includes(c))
      assert.deepEqual(plain(a.config.joinHosts), plain(L.DEFAULT_JOIN_HOSTS))
      for (const k of ["joinServicesRemove", "joinHostsAdd", "joinHostsRemove"]) assert.deepEqual(plain(a.config[k]), [])
      assert.deepEqual(plain(a.characters.map((c) => c.name)), shippedCharacters())
      assert.deepEqual(plain(a.themes), { professional: "classic", playful: L.DEMO_SCENES[s].playful })
      assert.equal(a.cardCharacter, "")
    }
  })

  test("DEMO_CHARACTERS names every shipped character, and no other", () => {
    // In the folders' order too: the demo's status lists them in this order.
    assert.deepEqual(plain(L.DEMO_CHARACTERS.map((c) => c.name)), shippedCharacters())
  })

  test("the characters' emoji are the shipped themes' own", () => {
    for (const c of L.DEMO_CHARACTERS) {
      const theme = JSON.parse(readFileSync(new URL("../themes/" + c.name + ".json", import.meta.url), "utf8"))
      assert.equal(c.emoji, theme.emoji, c.name)
    }
  })

  test("the run's own fields come from the run", () => {
    const panel = { monitor: "DP-1", x: 1, y: 2, width: 3, height: 4, radius: 5 }
    const s = L.demoStatus("basic", run({ ready: false, holdSeconds: 55, demoSeconds: 7, demoPanel: panel }))
    assert.equal(s.ready, false)
    assert.equal(s.holdSeconds, 55)
    assert.equal(s.demoScene, "basic")
    assert.equal(s.demoSeconds, 7)
    assert.deepEqual(plain(s.demoPanel), panel)
    assert.equal(V.panelModel(T, s, start).ready, false)
    assert.equal(L.demoStatus("basic", run()).demoPanel, null)
  })

  test("the next start: 30 minutes after the demo began, at most 23:59 that day, no weekday", () => {
    assert.equal(Date.parse(L.demoStatus("basic", run()).nextStart), start + 30 * 60_000)
    assert.equal(V.panelModel(T, L.demoStatus("basic", run()), start).header.line, "Next meeting 10:30")
    const late = new Date(2026, 11, 9, 23, 45).getTime()
    const s = L.demoStatus("basic", run({ demoStartMs: late }))
    assert.equal(Date.parse(s.nextStart), new Date(2026, 11, 9, 23, 59).getTime())
    assert.equal(V.panelModel(T, s, late).header.line, "Next meeting 23:59")
    assert.equal(V.panelModel(T, s, late + 10 * 60_000).header.line, "Next meeting 23:59")
  })
})

/** Whether a running demo refuses a command, with everything else ready. */
const refusedInDemo = (verb) => L.commandRefusal(verb, { demo: true, ready: true, cardReady: true }) === "demo"

describe("during a demo", () => {
  test("the commands that change something are refused; the ones that print are not", () => {
    for (const v of ["set", "reset", "save", "mode", "theme", "pin", "exclude", "include", "adopt", "test", "preview", "calendars"])
      assert.equal(refusedInDemo(v), true, v)
    for (const v of ["status", "config", "themes", "defaults", "help", "hold", "demo", "next", "excluded"])
      assert.equal(refusedInDemo(v), false, v)
  })

  test("the refused verbs, as a set (pinned before the command table)", () => {
    assert.deepEqual(Object.keys(L.COMMANDS).filter(refusedInDemo).sort(),
      ["adopt", "calendars", "exclude", "include", "mode", "pin", "preview", "reset", "save", "set", "test", "theme"])
  })

  test("the panel's rectangle in a capture: scaled, rounded outward", () => {
    const rect = { x: 1531, y: 41, width: 380, height: 613.4 }
    assert.deepEqual(plain(L.demoPanelRect(rect, 12, 1, "DP-1")),
      { monitor: "DP-1", x: 1531, y: 41, width: 380, height: 614, radius: 12 })
    assert.deepEqual(plain(L.demoPanelRect(rect, 12, 1.25, "eDP-1")),
      { monitor: "eDP-1", x: 1913, y: 51, width: 476, height: 767, radius: 15 })
    assert.deepEqual(plain(L.demoPanelRect(rect, 12, 2, "eDP-1")),
      { monitor: "eDP-1", x: 3062, y: 82, width: 760, height: 1227, radius: 24 })
    assert.deepEqual(plain(L.demoPanelRect(rect, 12, 0, "DP-1")), plain(L.demoPanelRect(rect, 12, 1, "DP-1")))
  })
})

describe("the command table", () => {
  const all = { demo: false, ready: true, cardReady: true }
  test("the refusal order: a demo first, then not ready, then nothing", () => {
    assert.equal(L.commandRefusal("set", { demo: true, ready: false, cardReady: false }), "demo")
    assert.equal(L.commandRefusal("set", { ...all, ready: false }), "not-ready")
    assert.equal(L.commandRefusal("set", all), "")
    assert.equal(L.commandRefusal("themes", { demo: true, ready: true, cardReady: true }), "")
  })
  test("ready: card waits for the playful theme too; hold and demo never wait", () => {
    assert.equal(L.commandRefusal("test", { ...all, cardReady: false }), "not-ready")
    assert.equal(L.commandRefusal("preview", { ...all, cardReady: false }), "not-ready")
    assert.equal(L.commandRefusal("set", { ...all, cardReady: false }), "")
    for (const v of ["hold", "demo", "help", "status", "calendars"])
      assert.equal(L.commandRefusal(v, { demo: false, ready: false, cardReady: false }), "", v)
  })
  test("names every object has, and a non-string, are no command", () => {
    for (const v of ["__proto__", "constructor", "toString", "hasOwnProperty", 7, null, undefined, ["set"], { toString: () => "set" }]) {
      assert.equal(L.commandOf(v), null, String(v))
      assert.equal(L.commandRefusal(v, { demo: true, ready: false, cardReady: false }), "", String(v))
    }
  })
})

/**
 * What Service.qml says of its commands: the IPC functions and what each calls, command()'s
 * cases, and the verbs each cmd* function passes to guard.
 *
 * @param {string} src Service.qml's source.
 */
function serviceCommands(src) {
  const ipcSrc = src.slice(src.indexOf("IpcHandler {"))
  // Each IPC function on one line; what replyText words, with the function's own verb.
  const ipc = [...ipcSrc.matchAll(/function (\w+)\([^)]*\): string \{ return (.*) \}$/gm)]
    .map((m) => [m[1], (new RegExp('^View\\.replyText\\("' + m[1] + '", (.*)\\)$').exec(m[2]) || [, m[2]])[1]])
  const body = (name) => {
    const i = src.indexOf("function " + name + "(")
    return i < 0 ? "" : src.slice(i, src.indexOf("\n  }\n", i))
  }
  const cases = [...body("command").matchAll(/case "(\w+)":/g)].map((m) => m[1])
  // Each IPC verb served by a cmd* function: whether that function guards the verb.
  const unguarded = []
  for (const [verb, call] of ipc) {
    const m = /^root\.(cmd\w+)\(("(\w+)")?/.exec(call)
    if (!m) continue
    const fn = body(m[1])
    const ok = m[3] ? m[3] === verb && fn.includes("root.guard(verb)") : fn.includes('root.guard("' + verb + '")')
    if (!ok) unguarded.push(verb)
  }
  return { ipc: ipc.map((e) => e[0]), cases, unguarded }
}

describe("the command table agrees with Service.qml", () => {
  const src = readFileSync(new URL("../Service.qml", import.meta.url), "utf8")
  const r = serviceCommands(src)
  test("its verbs are the IPC functions", () => {
    assert.ok(r.ipc.length >= 20)
    assert.deepEqual([...Object.keys(L.COMMANDS)].sort(), [...r.ipc].sort())
  })
  test("its panel verbs are command()'s cases", () => {
    assert.deepEqual(Object.keys(L.COMMANDS).filter((v) => L.COMMANDS[v].panel).sort(), [...r.cases].sort())
  })
  test("every cmd* function guards the verbs it serves", () => {
    assert.deepEqual(r.unguarded, [])
  })
})
