// What travels from Service.qml to Alert.qml, and the preview command.
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { readFileSync } from "node:fs"
import { L, cfg } from "./helpers.mjs"

describe("payload between Service and Alert", () => {
  const themes = { professional: L.normalizeTheme({ progress: true }), playful: L.normalizeTheme({ phases: { angry: { caption: "grr" } } }) }
  const roundTrip = (p) => L.normalizePayload(JSON.parse(JSON.stringify(p)))

  test("an agenda event becomes a meeting payload", () => {
    const p = L.eventPayload({ title: "Sync", startMs: 5, endMs: 9, location: "R1", calendar: "work", conference: "https://meet.google.com/x" })
    assert.equal(p.title, "Sync")
    assert.equal(p.endMs, 9)
    assert.equal(p.url, "https://meet.google.com/x")
    const bare = L.eventPayload({ startMs: "7" })
    assert.equal(bare.title, "Meeting")
    assert.equal(bare.startMs, 7)
    assert.equal(bare.endMs, 0)
    assert.equal(L.eventPayload({ startMs: 1, conference: "javascript:alert(1)" }).url, "")
    assert.equal(L.eventPayload({ startMs: 1, conference: "http://insecure.example/x" }).url, "")
  })

  test("what the service sends is what the overlay reads", () => {
    const cfgP = L.normalizeConfig({ leadSeconds: 120, tenseSeconds: 20, dim: 0.5, fullTenseIntro: true, returnWhenStarted: true })
    const sent = { ...L.eventPayload({ title: "Sync", startMs: 5000, endMs: 9000 }), ...L.look(cfgP, "playful", themes) }
    const got = roundTrip(sent)
    assert.equal(got.title, "Sync")
    assert.equal(got.startMs, 5000)
    assert.equal(got.leadSeconds, 120)
    assert.equal(got.tenseSeconds, 20)
    assert.equal(got.fullTenseIntro, true)
    assert.equal(got.returnWhenStarted, true)
    assert.equal(got.dim, 0.5)
    assert.equal(got.mode, "playful")
    assert.equal(got.themes.professional.progress, true)
    assert.equal(got.themes.playful.phases.angry.caption, "grr")
  })

  test("a bad payload gets defaults, never an error", () => {
    for (const bad of [null, undefined, "x", 3, [], {}]) {
      const p = L.normalizePayload(bad)
      assert.equal(p.title, "Meeting")
      assert.equal(p.leadSeconds, 60)
      assert.equal(p.tenseSeconds, 15)
      assert.equal(p.fullTenseIntro, false)
      assert.equal(p.returnWhenStarted, false)
      assert.equal(p.mode, "professional")
      assert.equal(p.dim, null)
      assert.equal(p.themes.playful.cols, 0)
    }
    const p = L.normalizePayload({ leadSeconds: -1, tenseSeconds: "soon", mode: "loud", dim: "0.5", url: "http://x.example" })
    assert.equal(p.leadSeconds, 60)
    assert.equal(p.tenseSeconds, 15)
    assert.equal(p.mode, "professional")
    assert.equal(p.dim, null)
    assert.equal(p.url, "")
    // The config's ranges hold for a payload too.
    const far = L.normalizePayload({ leadSeconds: 1e12, tenseSeconds: 3601, dim: 5 })
    assert.deepEqual([far.leadSeconds, far.tenseSeconds, far.dim], [60, 15, null])
    // Anything but true is false: the key only ever moves tense on request.
    for (const v of [1, "true", "yes", {}]) assert.equal(L.normalizePayload({ fullTenseIntro: v }).fullTenseIntro, false, JSON.stringify(v))
    for (const v of [1, "true", "yes", {}]) assert.equal(L.normalizePayload({ returnWhenStarted: v }).returnWhenStarted, false, JSON.stringify(v))
    const edge = L.normalizePayload({ leadSeconds: 3600, tenseSeconds: 0, dim: 1 })
    assert.deepEqual([edge.leadSeconds, edge.tenseSeconds, edge.dim], [3600, 0, 1])
  })

  test("themes in a payload are cleaned again", () => {
    const p = L.normalizePayload({ themes: { professional: "nonsense", playful: { palette: { ab: "x" }, phases: { relaxed: { frames: [["k"]], caption: "hi" } } } } })
    assert.equal(p.themes.professional.progress, false)
    assert.equal(p.themes.playful.cols, 0)                                                  // the broken sprite is dropped
    assert.equal(p.themes.playful.phases.relaxed.caption, "hi")
  })

  test("tense stays tense, relaxed stays relaxed, angry stays angry", () => {
    const at = 1_000_000
    for (const [phase, want] of [["relaxed", "relaxed"], ["tense", "tense"], ["angry", "angry"]]) {
      const r = L.previewPayload(phase, at)
      const p = roundTrip({ ...r.payload, ...L.look(cfg, "professional", themes), ...r.overrides })
      assert.equal(L.phase(p.startMs, at + 5 * 60_000, p.tenseSeconds), phase === "angry" ? "angry" : want, phase + " five minutes in")
      assert.equal(L.phase(p.startMs, at + 1000, p.tenseSeconds), want, phase + " right away")
    }
  })
})

describe("preview", () => {
  test("rejects anything but a phase first", () => {
    for (const bad of ["", "   ", "bogus", "playful angry", undefined, null])
      assert.match(L.previewPayload(bad, 0).error, /^usage: preview/, JSON.stringify(bad))
  })

  test("phase, optional mode, optional title", () => {
    const r = L.previewPayload("tense playful Weekly   sync  with the team", 1000)
    assert.equal(r.payload.title, "Weekly sync with the team")
    assert.equal(r.overrides.mode, "playful")
    assert.equal(r.overrides.tenseSeconds, 3600)
    assert.equal(r.overrides.leadSeconds, 900)
    const noMode = L.previewPayload("angry Late again", 1000)
    assert.equal(noMode.payload.title, "Late again")
    assert.equal(noMode.overrides.mode, undefined)                                          // the active mode is kept
    assert.equal(noMode.overrides.leadSeconds, undefined)
    assert.equal(L.previewPayload("relaxed", 0).payload.title, "Ominous preview meeting")
    assert.equal(L.previewPayload("relaxed professional", 0).payload.title, "Ominous preview meeting")
  })

  test("a title that starts with a mode word keeps the word after the mode", () => {
    assert.equal(L.previewPayload("relaxed playful playful hour", 0).payload.title, "playful hour")
  })

  test("every preview opens with a secure link and a future end", () => {
    for (const ph of ["relaxed", "tense", "angry"]) {
      const p = L.previewPayload(ph, 5_000_000).payload
      assert.ok(p.endMs > 5_000_000)
      assert.equal(L.safeUrl(p.url), p.url)
    }
  })
})

describe("calendar text on the card", () => {
  test("line breaks and direction overrides become spaces, white space collapses, length is capped", () => {
    assert.equal(L.cleanText("a\nb\r\nc\t d", 50), "a b c d")
    assert.equal(L.cleanText("x\u2028y\u2029z\u202ew\u2066v", 50), "x y z w v")
    assert.equal(L.cleanText("\n".repeat(500) + "end", 50), "end")
    assert.equal(L.cleanText("x".repeat(500), 80).length, 80)
    assert.equal(L.cleanText("Budget \u200f(Q3)\u200e", 50), "Budget (Q3)")
    assert.equal(L.cleanText("x\u200by\u2060z\ufeffw\u061cv", 50), "x y z w v")
    assert.equal(L.cleanText(null, 10), "")
    assert.equal(L.cleanText("\ud83d\ude00".repeat(5), 5), "\ud83d\ude00".repeat(2))
    assert.equal(L.cleanText("family \ud83d\udc68\u200d\ud83d\udc69", 50), "family \ud83d\udc68\u200d\ud83d\udc69")
  })

  test("title, place and calendar name are one bounded line in every payload", () => {
    const ev = { title: "A\nB", startMs: 5, endMs: 9, location: "Room\n".repeat(300), calendar: "c".repeat(1000), conference: "https://meet.google.com/x" }
    for (const p of [L.eventPayload(ev), L.normalizePayload(ev)]) {
      assert.equal(p.title, "A B")
      assert.ok(p.location.length <= 200 && !/\n/.test(p.location))
      assert.equal(p.calendar.length, 80)
    }
    assert.equal(L.normalizePayload({ title: "\n\n" }).title, "Meeting")
    assert.equal(L.eventPayload({ title: "   " }).title, "Meeting")
  })
})

describe("the note about a calendar change", () => {
  const notice = (n) => L.normalizePayload({ notice: n }).notice

  test("only known kinds and fields pass, in a fixed order", () => {
    assert.equal(notice(undefined), null)
    assert.equal(notice("changed"), null)
    assert.equal(notice({ kind: "exploded" }), null)
    assert.deepEqual([...notice({ kind: "changed", fields: ["link", "title", "link", "<b>x</b>", 3] }).fields], ["title", "link"])
    assert.equal(notice({ kind: "changed", fields: [] }), null)
    assert.equal(notice({ kind: "changed", fields: ["nope"] }), null)
    assert.equal(notice({ kind: "removed" }).kind, "removed")
    assert.deepEqual(JSON.parse(JSON.stringify(notice({ kind: "quiet", closeInSeconds: 15, fields: ["title"], movedToMs: 1, title: "x" }))),
                     { kind: "quiet", fields: [], closeInSeconds: 15, movedToMs: 0 })
  })

  test("the countdown is a whole number of seconds from 1 to 60, else none", () => {
    for (const bad of [0, 61, 1.5, "15", -1, NaN, null]) assert.equal(notice({ kind: "removed", closeInSeconds: bad }).closeInSeconds, 0, String(bad))
    assert.equal(notice({ kind: "removed", closeInSeconds: 15 }).closeInSeconds, 15)
    assert.equal(notice({ kind: "removed", closeInSeconds: 60 }).closeInSeconds, 60)
  })

  test("a move needs a date", () => {
    for (const bad of [undefined, NaN, 9e15, -5, "1700000000000"]) assert.equal(notice({ kind: "moved", movedToMs: bad }), null, String(bad))
    assert.equal(notice({ kind: "moved", movedToMs: 1_700_000_000_000 }).movedToMs, 1_700_000_000_000)
  })

  test("the texts of the spec", () => {
    const at = (h, m, day = 0) => new Date(2026, 10, 23 + day, h, m).getTime()
    const nowMs = at(9, 59), closes = nowMs + 15_000
    const text = (n, c = 0) => L.noticeText(notice(n), nowMs, c)
    assert.equal(text({ kind: "changed", fields: ["link"] }), "Changed in your calendar: link")
    assert.equal(text({ kind: "changed", fields: ["place", "title"] }), "Changed in your calendar: title, place")
    assert.equal(text({ kind: "removed", closeInSeconds: 15 }, closes), "Removed from your calendar - closing in 15 s")
    assert.equal(text({ kind: "declined", closeInSeconds: 15 }, closes), "Declined in your calendar - closing in 15 s")
    assert.equal(text({ kind: "quiet", closeInSeconds: 15 }, closes), "Quiet in OmaCal - closing in 15 s")
    assert.equal(text({ kind: "moved", movedToMs: at(15, 0), closeInSeconds: 15 }, closes), "Moved to 15:00 - closing in 15 s")
    assert.equal(text({ kind: "moved", movedToMs: at(9, 0, 1), closeInSeconds: 15 }, closes),
                 "Moved to " + ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(at(9, 0, 1)).getDay()] + " 09:00 - closing in 15 s")
    assert.equal(L.noticeText(null, nowMs, 0), "")
  })

  test("the countdown goes 15, 14 ... 1", () => {
    const n = notice({ kind: "removed", closeInSeconds: 15 }), closes = 100_000
    const seen = []
    for (let t = closes - 15_000; t < closes; t += 250) seen.push(L.noticeText(n, t, closes).match(/(\d+) s$/)[1])
    assert.deepEqual([...new Set(seen)].map(Number), [15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1])
  })

  test("the card closes at its end or at the countdown, whichever comes first", () => {
    assert.equal(L.shouldClose(0, 0, 5000), false)
    assert.equal(L.shouldClose(5000, 0, 5000), true)
    assert.equal(L.shouldClose(0, 5000, 4999), false)
    assert.equal(L.shouldClose(0, 5000, 5000), true)
    assert.equal(L.shouldClose(3000, 5000, 3000), true)      // the meeting ends first
  })
})

describe("an open card keeps its timing across updates", () => {
  const cfg = (o) => L.normalizeConfig({ leadSeconds: 60, tenseSeconds: 15, ...o })
  const themes = { professional: L.normalizeTheme({}), playful: L.normalizeTheme({}) }

  test("timing and veil from the card on screen, mode and hosts from now", () => {
    const opened = L.look(cfg({ dim: 0.4 }), "playful", themes)
    const now = L.look(L.withOverrides(cfg({}), { leadSeconds: 90, dim: null, returnWhenStarted: true }), "professional", themes)
    const out = L.followLook(now, L.cardTiming(opened))
    assert.equal(out.leadSeconds, 60)
    assert.equal(out.tenseSeconds, 15)
    assert.equal(out.dim, 0.4)
    assert.equal(out.returnWhenStarted, false)
    assert.equal(out.mode, "professional", "a mode switched on the card stays")
    assert.equal(now.leadSeconds, 90, "lookNow is unchanged")
  })

  test("no timing kept: the look built now", () => {
    const now = L.look(cfg({}), "playful", themes)
    assert.deepEqual(L.followLook(now, null), now)
  })
})

describe("a card held still for a screenshot", () => {
  const still = (s) => L.normalizePayload({ still: s }).still

  test("a valid still field passes as is", () => {
    assert.deepEqual({ ...still({ nowMs: 1766050230000, frame: 13 }) }, { nowMs: 1766050230000, frame: 13 })
    assert.deepEqual({ ...still({ nowMs: 8.64e15, frame: 0 }) }, { nowMs: 8.64e15, frame: 0 })
  })

  test("anything else means a normal card", () => {
    for (const bad of [undefined, null, true, 13, "x", [], { nowMs: "1766050230000", frame: 2 },
                       { nowMs: 1766050230000, frame: -1 }, { nowMs: 1766050230000, frame: 1.5 }, { frame: 2 },
                       { nowMs: 1766050230000 }, { nowMs: 0, frame: 0 }, { nowMs: 8.64e15 + 1, frame: 0 },
                       { nowMs: 1.5, frame: 0 }, { nowMs: NaN, frame: 0 }, { nowMs: 1, frame: Infinity }])
      assert.equal(still(bad), null, JSON.stringify(bad))
  })

  test("the pinned frame, or the first when the phase has fewer", () => {
    assert.equal(L.stillFrame(13, 34), 13)
    assert.equal(L.stillFrame(33, 34), 33)
    assert.equal(L.stillFrame(34, 34), 0)
    assert.equal(L.stillFrame(13, 1), 0)
    assert.equal(L.stillFrame(0, 0), 0)
  })

  test("the service never sends it", () => {
    const c = L.normalizeConfig({})
    const themes = { professional: L.normalizeTheme({}), playful: L.normalizeTheme({}) }
    const ev = { eventId: 1, title: "Sync", startMs: 5000, endMs: 9000, still: { nowMs: 1, frame: 1 } }
    const alert = { ...L.eventPayload(ev), ...L.followLook(L.look(c, "playful", themes), null) }
    assert.equal("still" in alert, false, "alert")
    const shown = L.shownFor(ev, c)
    const update = L.calendarFollow(shown, [{ ...ev, title: "Moved sync" }], 0)
    assert.equal(update.action, "update")
    assert.equal("still" in update.payload, false, "update")
    for (const phase of ["relaxed", "tense", "angry"]) assert.equal("still" in L.previewPayload(phase, 0).payload, false, phase)
    const service = readFileSync(new URL("../Service.qml", import.meta.url), "utf8")
    assert.doesNotMatch(service, /\bstill\s*:|\.still\b|\["still"\]/, "Service.qml builds the test card and every payload without it")
  })
})
