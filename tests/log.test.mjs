// The lines the service and the card write to the shell's log (logic/log.mjs): their text,
// their level, and that nothing read from outside but a quoted key or id reaches them.
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { L, cfg, now, ev } from "./helpers.mjs"

// Text that must never reach a line: calendar data and refused values.
const SECRETS = ["Budget review", "Room 7", "work@example.com", "Family", "Team calendar"]

/**
 * Fails when a line holds a secret or a line break.
 *
 * @param {{line: string, warn: boolean}} e The builder's result.
 */
function clean(e) {
  for (const text of SECRETS) assert.ok(!e.line.includes(text), e.line)
  assert.ok(!e.line.includes("\n"), e.line)
}

describe("log lines", () => {
  test("closingLogLine: the quoted id and the closing kind, never calendar text", () => {
    const s = L.shownFor(ev({ title: "Budget review", location: "Room 7", calendar: "work@example.com", eventId: "ev-1" }), cfg)
    for (const kind of L.CLOSING_KINDS.filter((k) => k !== "moved"))
      assert.equal(L.closingLogLine("ev-1", L.closingFollow(s, kind, 0).payload, now), 'card for event "ev-1" closing: ' + kind)
    const moved = L.closingLogLine("ev-1", L.closingFollow(s, "moved", now + 600_000).payload, now)
    assert.equal(moved, 'card for event "ev-1" closing: moved')
    assert.equal(L.closingLogLine(null, L.closingFollow(s, "removed", 0).payload, now), "card for event none closing: removed")
    assert.equal(L.closingLogLine("ev-1", { title: "Budget review", notice: { kind: "changed", fields: ["title"] } }, now), "")
    assert.equal(L.closingLogLine("ev-1", { title: "Budget review" }, now), "")
    for (const kind of L.CLOSING_KINDS) {
      const line = L.closingLogLine("ev-1", L.closingFollow(s, kind, now + 600_000).payload, now)
      for (const text of ["Budget review", "Room 7", "work@example.com"]) assert.ok(!line.includes(text), kind + " " + text)
    }
    // Only the closing kinds reach the line; anything else gives no line.
    for (const kind of ["Budget review", "removed\nBudget review", "changed", 3, undefined])
      assert.equal(L.closingLogLine("ev-1", { notice: { kind, closeInSeconds: 15 } }, now), "", String(kind))
    // The id is quoted: a hostile one cannot forge a line; an invalid one reads as none.
    const removed = L.closingFollow(s, "removed", 0).payload
    assert.equal(L.closingLogLine('ev"1\nx', removed, now), "card for event " + L.quoted('ev"1\nx') + " closing: removed")
    assert.ok(!L.closingLogLine('ev"1\nx', removed, now).includes("\n"))
    for (const bad of ["", NaN, {}]) assert.equal(L.closingLogLine(bad, removed, now), "card for event none closing: removed")
  })


  test("alert and refusal: the event id quoted, a summon refused is a warning", () => {
    assert.deepEqual(L.alertLine("211", true), { line: 'alert for event "211"', warn: false })
    assert.deepEqual(L.alertLine("211", false), { line: 'alert for event "211" (summon failed)', warn: true })
    assert.deepEqual(L.refusalLine("211", "quiet"), { line: 'no alert for event "211": quiet', warn: false })
    const hostile = L.alertLine('ev"1\nBudget review', true)
    assert.equal(hostile.line, "alert for event " + L.quoted('ev"1\nBudget review'))
    assert.ok(!hostile.line.includes("\n"))
    assert.deepEqual(L.summonUnavailableLine(), { line: "shell cannot summon overlays", warn: true })
  })

  test("unknown keys and ignored values: keys only, never a value", () => {
    assert.deepEqual(L.unknownKeysLine([]), L.NO_LOG_LINE)
    assert.deepEqual(L.unknownKeysLine(["leed"]), { line: 'unknown key in ominous.json (ignored): "leed"', warn: true })
    assert.equal(L.unknownKeysLine(["a", "b\nc"]).line, 'unknown keys in ominous.json (ignored): "a", "b\\nc"')
    const c = L.parseConfig(JSON.stringify({ calendars: "Family", leadSeconds: 9999 }))
    const e = L.ignoredValuesLine("ominous.json", c.ignoredKeys)
    assert.deepEqual(e, { line: "ominous.json values ignored, the default is used: calendars, leadSeconds", warn: true })
    clean(e)
    assert.ok(!e.line.includes("9999"))
    const many = Array.from({ length: 65 }, (_, i) => "Team calendar " + i)
    const o = L.parseOverrides(JSON.stringify({ calendars: many }))
    assert.deepEqual(L.ignoredValuesLine("overrides.json", o.ignoredKeys), { line: "overrides.json values ignored: calendars", warn: true })
    assert.deepEqual(L.ignoredValuesLine("overrides.json", []), L.NO_LOG_LINE)
    const k = L.parseConfig(JSON.stringify({ themes: { "a\nb": "Family" } }))
    clean(L.ignoredValuesLine("ominous.json", k.ignoredKeys))
  })

  test("errors, start-up steps and saves are warnings", () => {
    assert.deepEqual(L.configErrorLine(""), L.NO_LOG_LINE)
    assert.deepEqual(L.configErrorLine(L.CONFIG_UNREADABLE), { line: "config cannot be read, using defaults", warn: true })
    assert.deepEqual(L.themeErrorLine(""), L.NO_LOG_LINE)
    assert.equal(L.themeErrorLine('theme "marine" is not valid JSON or cannot be read').warn, true)
    assert.deepEqual(L.dirCheckFailedLine("/s"), { line: "could not check whether /s existed: the old defaults (epoch 1)", warn: true })
    assert.deepEqual(L.mkdirNotStartedLine("/s"), { line: "could not start mkdir for /s", warn: true })
    assert.deepEqual(L.mkdirFailedLine("/s", "/t"), { line: "could not create /s or /t", warn: true })
    assert.deepEqual(L.saveFailedLine("state.json", "/s"), { line: "could not save the mode", warn: true })
    assert.deepEqual(L.saveFailedLine("themes.json", "/s"), { line: "could not save the theme choice", warn: true })
    assert.deepEqual(L.saveFailedLine("overrides.json", "/s"), { line: "could not save /s/overrides.json", warn: true })
    assert.deepEqual(L.saveFailedLine("service.json", "/s"), { line: "could not save /s/service.json", warn: true })
  })

  test("sourceChangeLine: a change of the meetings' source, not OmaCal's first read", () => {
    assert.deepEqual(L.sourceChangeLine("", "omacal"), L.NO_LOG_LINE)
    assert.deepEqual(L.sourceChangeLine("calendarFile", "calendarFile"), L.NO_LOG_LINE)
    assert.deepEqual(L.sourceChangeLine("omacal", "calendarFile"), { line: "meetings from the calendar file", warn: false })
    assert.deepEqual(L.sourceChangeLine("", "calendarFile"), { line: "meetings from the calendar file", warn: false })
    assert.deepEqual(L.sourceChangeLine("calendarFile", "omacal"), { line: "meetings from OmaCal", warn: false })
    assert.deepEqual(L.sourceChangeLine("calendarFile", ""), { line: "no meeting source", warn: false })
    assert.deepEqual(Object.keys(L.SOURCE_CHANGE_TEXTS).sort(), ["", ...L.AGENDA_SOURCES.map((x) => x.name)].sort())
  })

  test("followLogLine: every outcome but keep, by the quoted id; a refused update is a warning", () => {
    const s = L.shownFor(ev({ title: "Budget review", location: "Room 7", calendar: "work@example.com", eventId: "ev-1" }), cfg)
    assert.deepEqual(L.followLogLine("ev-1", "keep", false, null, now), L.NO_LOG_LINE)
    assert.deepEqual(L.followLogLine("ev-1", "forget", false, null, now), { line: 'card for event "ev-1": forget', warn: false })
    assert.deepEqual(L.followLogLine("ev-1", "close", false, null, now), { line: 'card for event "ev-1": close', warn: false })
    assert.deepEqual(L.followLogLine(null, "close", false, null, now), { line: "card for event none: close", warn: false })
    const changed = { title: "Budget review", notice: { kind: "changed", fields: ["title"] } }
    assert.deepEqual(L.followLogLine("ev-1", "update", true, changed, now), { line: 'card for event "ev-1": update', warn: false })
    assert.deepEqual(L.followLogLine("ev-1", "update", false, changed, now),
                     { line: 'card for event "ev-1": update refused by the shell, card hidden', warn: true })
    for (const kind of L.CLOSING_KINDS) {
      const e = L.followLogLine("ev-1", "update", true, L.closingFollow(s, kind, now + 600_000).payload, now)
      assert.deepEqual(e, { line: 'card for event "ev-1" closing: ' + kind, warn: false })
      clean(e)
    }
  })

  // Lists that must agree: the closing kinds are the notice kinds that count down to close.
  test("CLOSING_KINDS: every notice kind but changed, and each one counts down", () => {
    assert.deepEqual([...L.CLOSING_KINDS].sort(), L.NOTICE_KINDS.filter((k) => k !== "changed").sort())
    const s = L.shownFor(ev({ eventId: "ev-1" }), cfg)
    for (const kind of L.CLOSING_KINDS) assert.ok(L.closingUntil(L.closingFollow(s, kind, now + 600_000).payload, now) > 0, kind)
  })

  test("state files, hold and demo: a line when they change, none otherwise", () => {
    assert.deepEqual(L.stateFileLine("state.json", '{"mode":"playful"}', "", []), { line: "state.json applied", warn: false })
    assert.deepEqual(L.stateFileLine("state.json", "a", "a", ["a"]), L.NO_LOG_LINE)
    assert.deepEqual(L.stateFileLine("themes.json", "b", "a", ["b"]), { line: "themes.json: own write skipped", warn: false })
    assert.deepEqual(L.stateFileLine("service.json", "b", "a", ["c"]), { line: "service.json applied", warn: false })
    assert.deepEqual(L.holdLine(0, now + 30_000, now), { line: "alerts held for 30 s", warn: false })
    assert.deepEqual(L.holdLine(now + 5_000, 0, now), { line: "hold ended", warn: false })
    assert.deepEqual(L.holdLine(0, 0, now), L.NO_LOG_LINE)
    assert.deepEqual(L.demoLine("", "basic"), { line: 'demo "basic" started', warn: false })
    assert.deepEqual(L.demoLine("basic", ""), { line: "demo ended", warn: false })
    assert.deepEqual(L.demoLine("", ""), L.NO_LOG_LINE)
  })

  test("guardLine: a fixed plain line", () => {
    assert.deepEqual(L.guardLine(), { line: "card ignored input while it guarded against typing", warn: false })
  })

  test("errorChangeLine: an error once, its recovery once, nothing when nothing changed", () => {
    const ok = { error: "" }, large = { error: "tooLarge" }, timedOut = { error: "timedOut" }
    const exited = (exitCode) => ({ error: "exited", exitCode })
    assert.deepEqual(L.errorChangeLine("omacal", ok, large), { line: "agenda too large", warn: true })
    assert.deepEqual(L.errorChangeLine("omacal", large, large), L.NO_LOG_LINE)
    assert.deepEqual(L.errorChangeLine("omacal", large, timedOut), { line: "omacal timed out", warn: true })
    assert.deepEqual(L.errorChangeLine("omacal", timedOut, ok), { line: "agenda read again", warn: false })
    assert.deepEqual(L.errorChangeLine("omacal", ok, ok), L.NO_LOG_LINE)
    assert.deepEqual(L.errorChangeLine("omacal", exited(1), exited(2)), { line: "omacal exited with 2", warn: true })
    assert.deepEqual(L.errorChangeLine("omacal", exited(2), exited(2)), L.NO_LOG_LINE)
    assert.deepEqual(L.errorChangeLine("calendars", large, ok), { line: "calendar list read again", warn: false })
    assert.deepEqual(L.errorChangeLine("calendarFile", large, ok), { line: "calendar file read again", warn: false })
  })
})
