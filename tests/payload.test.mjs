// What travels from Service.qml to Alert.qml, and the preview command.
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { readFileSync } from "node:fs"
import { L, T, V, cfg, plain } from "./helpers.mjs"

const LANGUAGES = ["en", "it", "pt-BR"]
/** What `preview` gives for its argument, as the service builds it: the refusal, or the payload and the overrides. */
const previewed = (spec, nowMs, meeting) => {
  const asked = L.previewCommand(spec, LANGUAGES)
  return asked.kind ? asked : L.previewPayload(asked, nowMs, meeting)
}

describe("payload between Service and Alert", () => {
  const themes = { professional: L.normalizeTheme({ progress: true }), playful: L.normalizeTheme({ phases: { angry: { caption: "grr" } } }) }
  const roundTrip = (p) => L.normalizePayload(JSON.parse(JSON.stringify(p)))

  test("an agenda event becomes a meeting payload", () => {
    const p = L.eventPayload({ title: "Sync", startMs: 5, endMs: 9, location: "R1", calendar: "work", conference: "https://meet.google.com/x" })
    assert.equal(p.title, "Sync")
    assert.equal(p.endMs, 9)
    assert.equal(p.url, "https://meet.google.com/x")
    const bare = L.eventPayload({ startMs: "7" })
    assert.equal(bare.title, "")
    assert.equal(bare.startMs, 7)
    assert.equal(bare.endMs, 0)
    assert.equal(L.eventPayload({ startMs: 1, conference: "javascript:alert(1)" }).url, "")
    assert.equal(L.eventPayload({ startMs: 1, conference: "http://insecure.example/x" }).url, "")
  })

  test("what the service sends is what the overlay reads", () => {
    const cfgP = L.normalizeConfig({ leadSeconds: 120, tenseSeconds: 20, dim: 0.5, fullTenseIntro: true, returnWhenStarted: true, allowAiTranslations: true })
    const sent = { ...L.eventPayload({ title: "Sync", startMs: 5000, endMs: 9000 }), ...L.look(cfgP, "playful", themes) }
    const got = roundTrip(sent)
    assert.equal(got.title, "Sync")
    assert.equal(got.startMs, 5000)
    assert.equal(got.leadSeconds, 120)
    assert.equal(got.tenseSeconds, 20)
    assert.equal(got.fullTenseIntro, true)
    assert.equal(got.returnWhenStarted, true)
    assert.equal(got.allowAiTranslations, true)
    assert.equal(got.dim, 0.5)
    assert.equal(got.mode, "playful")
    assert.equal(got.themes.professional.progress, true)
    assert.equal(got.themes.playful.phases.angry.caption, "grr")
  })

  test("a bad payload gets defaults, never an error", () => {
    for (const bad of [null, undefined, "x", 3, [], {}]) {
      const p = L.normalizePayload(bad)
      assert.equal(p.title, "")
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
    for (const v of [1, "true", "yes", {}]) assert.equal(L.normalizePayload({ allowAiTranslations: v }).allowAiTranslations, false, JSON.stringify(v))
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
    for (const tenseSeconds of [15, 600, 3600]) {
      const cfgT = L.normalizeConfig({ tenseSeconds, fullTenseIntro: true })
      for (const ph of ["relaxed", "tense", "angry"]) {
        const r = previewed(ph, at)
        const p = roundTrip({ ...r.payload, ...L.look(cfgT, "professional", themes), ...r.overrides })
        // The threshold the card uses, with an intro as long as the shipped characters'.
        const thresholdS = L.tenseThresholdMs(p.tenseSeconds, true, 7200, p.startMs - at) / 1000
        const label = ph + " with tenseSeconds " + tenseSeconds
        assert.equal(L.phase(p.startMs, at + 1000, thresholdS), ph, label + " right away")
        assert.equal(L.phase(p.startMs, at + 5 * 60_000, thresholdS), ph, label + " five minutes in")
        if (ph !== "angry") {
          assert.equal(L.phase(p.startMs, p.startMs - 1, thresholdS), ph, label + " just before the start")
          assert.equal(L.phase(p.startMs, p.startMs, thresholdS), "angry", label + " at the start")
        }
      }
    }
  })
})

describe("preview", () => {
  test("rejects anything but a phase first", () => {
    for (const bad of ["", "   ", "bogus", "playful angry", undefined, null])
      assert.match(V.replyText("preview", previewed(bad, 0)), /^usage: preview/, JSON.stringify(bad))
  })

  // Lists that must agree: each phase has its preview, and nothing else does.

  test("PREVIEW_PHASES has the names of PHASES, in order", () => {

    assert.deepEqual(Object.keys(L.PREVIEW_PHASES), [...L.PHASES])

  })


  test("phase, optional mode, optional title", () => {
    const r = previewed("tense playful Weekly   sync  with the team", 1000)
    assert.equal(r.payload.title, "Weekly sync with the team")
    assert.equal(r.overrides.mode, "playful")
    assert.equal(r.overrides.tenseSeconds, 3600)
    assert.equal(r.overrides.leadSeconds, 900)
    assert.equal(previewed("relaxed", 1000).overrides.tenseSeconds, 0)             // relaxed turns tense off
    const noMode = previewed("angry Late again", 1000)
    assert.equal(noMode.payload.title, "Late again")
    assert.equal(noMode.overrides.mode, undefined)                                          // the active mode is kept
    assert.equal(noMode.overrides.leadSeconds, undefined)
    assert.equal(previewed("relaxed", 0, V.previewMeeting(T)).payload.title, "Ominous preview meeting")
    assert.equal(previewed("relaxed professional", 0, V.previewMeeting(T)).payload.title, "Ominous preview meeting")
  })

  test("a title that starts with a mode word keeps the word after the mode", () => {
    assert.equal(previewed("relaxed playful playful hour", 0, V.previewMeeting(T)).payload.title, "playful hour")
  })

  test("a language, right after the phase and the mode", () => {
    const asked = (spec) => plain(L.previewCommand(spec, LANGUAGES))
    assert.deepEqual(asked("tense lang=it Weekly sync"), { phase: "tense", mode: "", language: "it", title: "Weekly sync" })
    assert.deepEqual(asked("angry playful lang=pt-BR"), { phase: "angry", mode: "playful", language: "pt-BR", title: "" })
    assert.deepEqual(asked("tense Notes on lang=it"), { phase: "tense", mode: "", language: "", title: "Notes on lang=it" })
    assert.deepEqual(asked("tense lang=it playful"), { phase: "tense", mode: "", language: "it", title: "playful" }, "each word in its place")
    assert.deepEqual(asked("tense lang=it lang=en"), { phase: "tense", mode: "", language: "it", title: "lang=en" })
    assert.equal(previewed("tense lang=it", 0, V.previewMeeting(T)).payload.language, "it")
    assert.equal(previewed("tense", 0, V.previewMeeting(T)).payload.language, "")
  })

  test("a language there are no texts for is refused, with the ones there are", () => {
    for (const code of ["xx", "", "reference", "IT", "pt", "../it"])
      assert.deepEqual(plain(L.previewCommand("angry lang=" + code + " Title", LANGUAGES)), { kind: "language", asked: code, languages: LANGUAGES })
    assert.equal(V.replyText("preview", L.previewCommand("angry lang=xx", LANGUAGES)), 'no texts in "xx"; lang= takes one of: en, it, pt-BR')
    assert.equal(L.previewCommand("bogus lang=xx", LANGUAGES).kind, "usage", "the phase first")
  })

  test("every preview opens with a secure link and a future end", () => {
    for (const ph of ["relaxed", "tense", "angry"]) {
      const p = previewed(ph, 5_000_000).payload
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
    assert.equal(L.normalizePayload({ title: "\n\n" }).title, "")
    assert.equal(L.eventPayload({ title: "   " }).title, "")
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
    const text = (n, c = 0) => V.noticeText(T, notice(n), nowMs, c)
    assert.equal(text({ kind: "changed", fields: ["link"] }), "Changed in your calendar: link")
    assert.equal(text({ kind: "changed", fields: ["place", "title"] }), "Changed in your calendar: title, place")
    assert.equal(text({ kind: "removed", closeInSeconds: 15 }, closes), "Removed from your calendar - closing in 15 s")
    assert.equal(text({ kind: "declined", closeInSeconds: 15 }, closes), "Declined in your calendar - closing in 15 s")
    assert.equal(text({ kind: "quiet", closeInSeconds: 15 }, closes), "Quiet in OmaCal - closing in 15 s")
    assert.equal(text({ kind: "moved", movedToMs: at(15, 0), closeInSeconds: 15 }, closes), "Moved to 15:00 - closing in 15 s")
    assert.equal(text({ kind: "moved", movedToMs: at(9, 0, 1), closeInSeconds: 15 }, closes),
                 "Moved to " + ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(at(9, 0, 1)).getDay()] + " 09:00 - closing in 15 s")
    assert.equal(V.noticeText(T, null, nowMs, 0), "")
    // Only the table's own kinds have a text: no fallback, nothing from the prototype.
    for (const kind of ["other", "__proto__", "constructor", "toString", "hasOwnProperty"])
      assert.equal(V.noticeText(T, { kind, fields: [], closeInSeconds: 0, movedToMs: 0 }, nowMs, closes), "", kind)
    // A kind that only turns into a known one as a property key is no kind.
    for (const kind of [["changed"], { toString: () => "quiet" }])
      assert.equal(V.noticeText(T, { kind, fields: ["title"], closeInSeconds: 0, movedToMs: 0 }, nowMs, closes), "", String(kind))
  })

  test("every notice kind has its own text, and only the table's kinds pass", () => {
    assert.deepEqual([...L.NOTICE_KINDS], Object.keys(V.NOTICES))
    const texts = L.NOTICE_KINDS.map((kind) => V.noticeText(T, { kind, fields: ["title"], closeInSeconds: 0, movedToMs: 1000 }, 0, 0))
    for (const [i, t] of texts.entries()) assert.ok(t.length > 0, L.NOTICE_KINDS[i])
    assert.equal(new Set(texts).size, texts.length)
    for (const kind of L.NOTICE_KINDS)
      assert.ok(L.normalizeNotice({ kind, fields: ["title"], movedToMs: 1000 }), kind)
  })

  test("the countdown goes 15, 14 ... 1", () => {
    const n = notice({ kind: "removed", closeInSeconds: 15 }), closes = 100_000
    const seen = []
    for (let t = closes - 15_000; t < closes; t += 250) seen.push(V.noticeText(T, n, t, closes).match(/(\d+) s$/)[1])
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

  test("timing and veil from the card on screen, mode, hosts and languages from now", () => {
    const opened = L.look(cfg({ dim: 0.4 }), "playful", themes)
    const now = L.look(L.withOverrides(cfg({ allowAiTranslations: true }), { leadSeconds: 90, dim: null, returnWhenStarted: true }), "professional", themes)
    const out = L.followLook(now, L.cardTiming(opened))
    assert.equal(out.leadSeconds, 60)
    assert.equal(out.tenseSeconds, 15)
    assert.equal(out.dim, 0.4)
    assert.equal(out.returnWhenStarted, false)
    assert.equal(out.mode, "professional", "a mode switched on the card stays")
    assert.deepEqual([opened.allowAiTranslations, out.allowAiTranslations], [false, true], "its texts and the character's line change together")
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
    for (const phase of ["relaxed", "tense", "angry"]) assert.equal("still" in previewed(phase, 0).payload, false, phase)
    const service = readFileSync(new URL("../Service.qml", import.meta.url), "utf8")
    assert.doesNotMatch(service, /\bstill\s*:|\.still\b|\["still"\]/, "Service.qml builds the test card and every payload without it")
  })
})

// Today's outputs of normalizePayload and normalizeNotice, written out before the shared rules
// (timing range, date bound, notice table) replaced their own copies.
describe("payload checks: pinned outputs", () => {
  const HOSTS = ["meet.google.com", "zoom.us", "zoom.com", "zoomgov.com", "teams.microsoft.com", "teams.live.com",
                 "teams.microsoft.us", "teams.cloud.microsoft", "webex.com", "meet.jit.si", "whereby.com",
                 "gotomeeting.com", "meet.goto.com", "v.ringcentral.com", "8x8.vc", "meet.proton.me",
                 "facetime.apple.com"]
  const base = (o) => ({ title: "", startMs: 0, endMs: 0, location: "", calendar: "", url: "", dim: null,
                         leadSeconds: 60, tenseSeconds: 15, fullTenseIntro: false, returnWhenStarted: false,
                         mode: "professional", joinHosts: HOSTS, allowAiTranslations: false, language: "", notice: null, still: null, ...o })
  const withoutThemes = (p) => { const o = plain(p); delete o.themes; return o }
  const payloads = [
    ["empty", {}, base({})],
    ["not an object", "x", base({})],
    ["a list", [1], base({})],
    // Where the payload differs from the config on purpose: fractions kept, a numeric string
    // for the veil refused, an unknown mode made professional without a report.
    ["the measured differences", { leadSeconds: 90.4, dim: "0.5", mode: "work", tenseSeconds: "20" },
      base({ leadSeconds: 90.4, tenseSeconds: 20 })],
    ["every field valid",
      { title: "Sync", startMs: 5000, endMs: 9000, location: "R1", calendar: "work", url: "https://meet.google.com/x",
        dim: 0.3, leadSeconds: 3600, tenseSeconds: 0, fullTenseIntro: true, returnWhenStarted: true, mode: "playful",
        joinHosts: ["Zoom.US", "bad host"], allowAiTranslations: true, language: "pt-BR", notice: { kind: "quiet", closeInSeconds: 15 }, still: { nowMs: 1000, frame: 2 } },
      base({ title: "Sync", startMs: 5000, endMs: 9000, location: "R1", calendar: "work", url: "https://meet.google.com/x",
             dim: 0.3, leadSeconds: 3600, tenseSeconds: 0, fullTenseIntro: true, returnWhenStarted: true, mode: "playful",
             joinHosts: ["zoom.us"], allowAiTranslations: true, language: "pt-BR", notice: { kind: "quiet", fields: [], closeInSeconds: 15, movedToMs: 0 },
             still: { nowMs: 1000, frame: 2 } })],
    ["every field refused",
      { title: 7, startMs: "soon", endMs: -1, url: "http://x", dim: 2, leadSeconds: 3601, tenseSeconds: -1,
        fullTenseIntro: "true", returnWhenStarted: 1, mode: "PLAYFUL", joinHosts: "zoom.us", allowAiTranslations: "true", language: "../../secrets",
        notice: { kind: "__proto__" }, still: { nowMs: 1.5, frame: 0 } },
      base({ title: "7", endMs: -1 })],
    ["a still given as a list with a valid nowMs and frame",
      { still: Object.assign([], { nowMs: 1000, frame: 1 }) }, base({ still: { nowMs: 1000, frame: 1 } })],
  ]
  for (const [name, p, expected] of payloads)
    test("payload: " + name, () => assert.deepEqual(withoutThemes(L.normalizePayload(p)), expected))

  const notice = (kind, o) => ({ kind, fields: [], closeInSeconds: 0, movedToMs: 0, ...o })
  const notices = [
    ["null", null, null], ["a list", [], null], ["an unknown kind", { kind: "other" }, null],
    ["__proto__", { kind: "__proto__" }, null], ["constructor", { kind: "constructor" }, null],
    ["toString", { kind: "toString" }, null],
    ["changed, fields in the table's order", { kind: "changed", fields: ["link", "title", "bogus"], closeInSeconds: 15 },
      notice("changed", { fields: ["title", "link"], closeInSeconds: 15 })],
    ["changed with no known field", { kind: "changed", fields: ["bogus"] }, null],
    ["changed with fields not in a list", { kind: "changed", fields: "title" }, null],
    ["moved", { kind: "moved", movedToMs: 2000, closeInSeconds: 60 }, notice("moved", { closeInSeconds: 60, movedToMs: 2000 })],
    ["moved to a numeric string", { kind: "moved", movedToMs: "2000" }, null],
    ["moved past a Date's range", { kind: "moved", movedToMs: 8.64e15 + 1 }, null],
    ["removed, countdown over the bound", { kind: "removed", closeInSeconds: 61 }, notice("removed")],
    ["declined, fractional countdown", { kind: "declined", closeInSeconds: 1.5 }, notice("declined")],
    ["quiet, countdown 0", { kind: "quiet", closeInSeconds: 0 }, notice("quiet")],
    ["a list carrying a kind", Object.assign([], { kind: "removed" }), notice("removed")],
  ]
  for (const [name, n, expected] of notices)
    test("notice: " + name, () => assert.deepEqual(plain(L.normalizeNotice(n)), expected))
})

// The service builds a payload from eventPayload and look; the card reads it back through
// normalizePayload and open(). The three lists of keys must agree.
describe("the language of a payload", () => {
  test("only the form of a language's code passes", () => {
    for (const code of ["it", "pt-BR", "zh-CN", "fil", "xx"]) assert.equal(L.normalizePayload({ language: code }).language, code)
    for (const bad of ["../../secrets", "IT", "it/../en", "reference", "", "it\n", "pt-BRA", "pt_BR", 7, ["it"], { toString: () => "it" }, null, true])
      assert.equal(L.normalizePayload({ language: bad }).language, "", JSON.stringify(bad))
  })

  test("a meeting's card names none", () => {
    const themes = { professional: L.normalizeTheme({}), playful: L.normalizeTheme({}) }
    assert.equal("language" in { ...L.eventPayload({ startMs: 1, language: "it" }), ...L.followLook(L.look(cfg, "playful", themes), null) }, false)
  })

  test("the languages there are: the files named as a code, and English", () => {
    assert.deepEqual(L.languageCodes(["reference.json", "pt-BR.json", "it.json", "en.json", "notes.txt", "it.json.bak"]), ["en", "it", "pt-BR"])
    assert.deepEqual(L.languageCodes([]), ["en"], "a folder not listed yet")
  })
})

describe("payload keys", () => {
  const themes = { professional: L.normalizeTheme({}), playful: L.normalizeTheme({}) }
  const sent = [...Object.keys(L.eventPayload({ startMs: 1 })), ...Object.keys(L.look(L.normalizeConfig({}), "playful", themes))]
  const read = Object.keys(L.normalizePayload({}))

  test("what the service sends for a meeting is what the card checks, less notice, still and language", () => {
    assert.deepEqual([...sent].sort(), read.filter((k) => !["notice", "still", "language"].includes(k)).sort())
  })

  test("the timing a card keeps is part of the look", () => {
    const lookKeys = Object.keys(L.look(L.normalizeConfig({}), "playful", themes))
    for (const k of L.CARD_TIMING_KEYS) assert.ok(lookKeys.includes(k), k)
  })

  test("open() assigns every key the card checks", () => {
    const alert = readFileSync(new URL("../Alert.qml", import.meta.url), "utf8")
    const start = alert.indexOf("function open(")
    const open = alert.slice(start, alert.indexOf("\n  }\n", start))
    for (const k of read) assert.match(open, new RegExp("root\\.\\w+ = p\\." + k + "\\b"), k)
  })
})

// The test card's meeting, as cmdTest in Service.qml builds it today, pinned before it moves to
// Logic.testPayload (change service-files-and-commands, 5.0).
const TEST_MEETING = (at) => ({ title: "Ominous test meeting", startMs: at + 60000, endMs: at + 30 * 60000,
                                location: "Nowhere in particular", calendar: "test", url: "https://meet.google.com/" })

describe("the test card", () => {
  test("its meeting reads as a valid payload", () => {
    const p = L.normalizePayload(TEST_MEETING(5_000_000))
    assert.equal(p.title, "Ominous test meeting")
    assert.equal(p.url, "https://meet.google.com/")
  })
  test("Logic.testPayload gives it", () => {
    assert.deepEqual({ ...L.testPayload(5_000_000, V.testMeeting(T)) }, TEST_MEETING(5_000_000))
  })
})
