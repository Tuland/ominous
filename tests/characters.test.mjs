// The playful character: service.json, the first epoch, the pool, the strategies and the
// commands on them (next, exclude, include, defaults).
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { L, V, cfg, ev, now } from "./helpers.mjs"

// The daily tests cross Rome's DST changes; node --test runs each file in its own process.
process.env.TZ = "Europe/Rome"

// A small seeded generator (mulberry32), so every random test is repeatable.
const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const empty = () => L.parseServiceState("")
const names = (n) => Array.from({ length: n }, (_, i) => "c" + String(i).padStart(2, "0"))
const catalog = ["boss", "classic", "marine", "shiba"]

// Plays `cards` real cards and returns the characters shown, saving the state like the service.
const play = (pool, cards, rand, st = empty(), strategy = "shuffle") => {
  const shown = []
  for (let i = 0; i < cards; i++) {
    const p = L.nextCharacter(st, pool, strategy, now, rand)
    shown.push(p.name)
    st = L.consumeCharacter(p.state, pool, strategy, p.name, now, rand)
  }
  return { shown, st }
}

describe("service.json", () => {
  test("a text over 64 KiB is not parsed: it reads as a broken file", () => {
    const big = JSON.stringify({ defaults: 2, exclude: ["boss"], pad: "x".repeat(70000) })
    assert.equal(L.parseServiceState(big).epoch, null)
    assert.deepEqual([...L.parseServiceState(big).exclude], [])
  })

  test("a missing or broken file has no epoch and empty lists", () => {
    for (const bad of ["", "garbage{", "null", "[1]", "7", undefined]) {
      const st = L.parseServiceState(bad)
      assert.equal(st.epoch, null, String(bad))
      assert.deepEqual([...st.exclude], [])
      assert.equal(st.pinned, "")
    }
  })

  test("an epoch is a whole number from 1; a newer one is kept", () => {
    for (const [e, want] of [[1, 1], [2, 2], [7, 7], [0, null], [-1, null], [1.5, null], ["2", null], [null, null]])
      assert.equal(L.parseServiceState({ defaults: e }).epoch, want, String(e))
  })

  test("names are slugs, never a strategy or __proto__; lists deduplicated and capped", () => {
    const st = L.parseServiceState(JSON.stringify({
      pinned: "shuffle", last: "../x", exclude: ["boss", "boss", "daily", "__proto__", 7, ...names(100)],
      pickers: { shuffle: { bag: ["shiba", "shiba", "Marine"], round: ["shiba"] } } }))
    assert.equal(st.pinned, "")
    assert.equal(st.last, "")
    assert.equal(st.exclude[0], "boss")
    assert.equal(st.exclude.filter((n) => n === "boss").length, 1)
    assert.ok(!st.exclude.includes("daily"))
    assert.ok(!st.exclude.includes("__proto__"))
    assert.equal(L.isCharacterName("constructor"), false)
    assert.equal(st.exclude.length, 64)
    assert.deepEqual([...st.bag], ["shiba"])
  })

  test("the text reads back to the same state", () => {
    const st = L.withState(empty(), { epoch: 2, pinned: "boss", exclude: ["shiba"], last: "marine", bag: ["boss"], round: ["boss", "marine"] })
    assert.deepEqual(JSON.parse(JSON.stringify(L.parseServiceState(L.serviceStateText(st)))), JSON.parse(JSON.stringify(st)))
    assert.match(L.serviceStateText(st), /\n$/)
  })
})

describe("the first epoch of an install", () => {
  test("a saved epoch wins, and is not saved again", () => {
    assert.deepEqual({ ...L.initialEpoch(true, true, '{"defaults": 2}') }, { epoch: 2, save: false })
    assert.deepEqual({ ...L.initialEpoch(false, true, '{"defaults": 9}') }, { epoch: 9, save: false })
  })

  test("a new install: the folder was absent and is now created", () => {
    assert.deepEqual({ ...L.initialEpoch(false, true, "") }, { epoch: L.LATEST_EPOCH, save: true })
  })

  test("an upgrade: the folder existed; a broken file counts the same", () => {
    assert.deepEqual({ ...L.initialEpoch(true, true, "") }, { epoch: 1, save: true })
    assert.deepEqual({ ...L.initialEpoch(true, true, "{broken") }, { epoch: 1, save: true })
  })

  test("any doubt gives the old defaults: a failed mkdir, or a check that did not run", () => {
    assert.deepEqual({ ...L.initialEpoch(false, false, "") }, { epoch: 1, save: false })
    assert.deepEqual({ ...L.initialEpoch(null, true, "") }, { epoch: 1, save: true })
    assert.deepEqual({ ...L.initialEpoch(null, false, "") }, { epoch: 1, save: false })
  })
})

describe("the pool", () => {
  test("every theme but strategies, the professional theme and the excluded ones", () => {
    assert.deepEqual([...L.rotationPool(catalog, "classic", [])], ["boss", "marine", "shiba"])
    assert.deepEqual([...L.rotationPool([...catalog, "shuffle", "robot"], "classic", ["boss"])], ["marine", "robot", "shiba"])
    assert.deepEqual([...L.rotationPool(catalog, "marine", ["boss", "classic", "shiba"])], [])
  })

  test("empty: marine, even when excluded, with an error", () => {
    const p = L.nextCharacter(L.withState(empty(), { exclude: ["marine"] }), [], "shuffle", now, seeded(1))
    assert.equal(p.name, "marine")
    assert.match(p.error, /no character to pick from/)
  })

  test("one character: always that one", () => {
    assert.deepEqual(play(["shiba"], 5, seeded(2)).shown, Array(5).fill("shiba"))
    assert.deepEqual(play(["shiba"], 3, seeded(2), empty(), "daily").shown, Array(3).fill("shiba"))
  })
})

describe("shuffle", () => {
  for (const n of [2, 3, 30]) test(`${n} characters: each once a round, no repeat across rounds, 1000 rounds`, () => {
    const pool = names(n)
    const { shown } = play(pool, n * 1000, seeded(n))
    for (let r = 0; r < 1000; r++) assert.deepEqual(shown.slice(r * n, r * n + n).sort(), pool, "round " + r)
    for (let i = 1; i < shown.length; i++) assert.notEqual(shown[i], shown[i - 1], "card " + i)
  })

  test("the same saved state gives the same next character", () => {
    const pool = names(5)
    const first = L.nextCharacter(empty(), pool, "shuffle", now, seeded(3))
    const again = L.nextCharacter(first.state, pool, "shuffle", now, seeded(99))
    assert.equal(again.name, first.name)
    assert.equal(again.state, first.state)
  })

  test("a character that joins mid-round shows in this round; one that leaves never shows", () => {
    const rand = seeded(4)
    let { st } = play(["boss", "marine", "shiba"], 1, rand)
    const pool = ["marine", "robot", "shiba"]   // boss left, robot joined
    const rest = []
    while (true) {
      const p = L.nextCharacter(st, pool, "shuffle", now, rand)
      rest.push(p.name)
      st = L.consumeCharacter(p.state, pool, "shuffle", p.name, now, rand)
      if (st.bag.length === 0) break
    }
    assert.ok(rest.includes("robot"))
    assert.ok(!rest.includes("boss"))
  })

  test("an empty bag deals a new round even when the round list is short; its first is never the last shown", () => {
    const pool = ["boss", "marine", "shiba"]
    for (let seed = 1; seed <= 200; seed++) {
      // From daily to shuffle: last set, bag and round empty.
      const fresh = L.reconcileBag(L.withState(empty(), { last: "shiba" }), pool, seeded(seed))
      assert.notEqual(fresh.bag[0], "shiba", "seed " + seed)
      assert.deepEqual([...fresh.bag].sort(), pool)
      // A round over (bag empty) and a newcomer: a whole new round, robot included.
      const joined = L.reconcileBag(L.withState(empty(), { last: "shiba", round: pool }), [...pool, "robot"], seeded(seed))
      assert.deepEqual([...joined.bag].sort(), ["boss", "marine", "robot", "shiba"])
      assert.notEqual(joined.bag[0], "shiba", "seed " + seed)
      // Mid-round, the last shown coming back in never goes first.
      const back = L.reconcileBag(L.withState(empty(), { last: "shiba", bag: ["boss"], round: ["boss", "marine"] }), pool, seeded(seed))
      assert.equal(back.bag[0], "boss", "seed " + seed)
    }
  })

  test("a pin goes first and counts as shown; a repeat is allowed", () => {
    const rand = seeded(5)
    const pool = ["boss", "marine", "shiba"]
    let { shown, st } = play(pool, 1, rand)
    st = L.withState(st, { pinned: shown[0] })
    const p = L.nextCharacter(st, pool, "shuffle", now, rand)
    assert.equal(p.name, shown[0])
    st = L.consumeCharacter(p.state, pool, "shuffle", p.name, now, rand)
    assert.equal(st.pinned, "")
    const pinMid = L.withState(st, { pinned: st.bag[st.bag.length - 1] })
    const q = L.nextCharacter(pinMid, pool, "shuffle", now, rand)
    const after = L.consumeCharacter(q.state, pool, "shuffle", q.name, now, rand)
    assert.ok(!after.bag.includes(q.name))
  })

  test("a pin out of the pool is dropped", () => {
    const p = L.nextCharacter(L.withState(empty(), { pinned: "boss" }), ["marine", "shiba"], "shuffle", now, seeded(6))
    assert.equal(p.state.pinned, "")
    assert.notEqual(p.name, "boss")
  })
})

describe("daily", () => {
  const pool = ["boss", "marine", "shiba"]
  const at = (y, m, d, h = 10) => new Date(y, m - 1, d, h).getTime()
  // One real card a day at 10:00 for `days` days from 2026-01-01, returning each day's character.
  const days = (p, n, st = empty(), hour = 10) => {
    const out = []
    for (let d = 1; d <= n; d++) {
      const t = at(2026, 1, d, hour), c = L.nextCharacter(st, p, "daily", t, seeded(d))
      out.push(c.name)
      st = L.consumeCharacter(c.state, p, "daily", c.name, t, seeded(d))
    }
    return { out, st }
  }

  test("the same character all day, never the same two days with a card in a row", () => {
    const { out } = days(pool, 400)
    for (let i = 1; i < out.length; i++) assert.notEqual(out[i], out[i - 1], "day " + i)
    assert.deepEqual([...new Set(out)].sort(), pool)
  })

  test("a real card does not move it within the day, a pin included", () => {
    let st = days(pool, 3).st
    const t = at(2026, 1, 4), first = L.nextCharacter(st, pool, "daily", t, seeded(1))
    st = L.consumeCharacter(L.withState(first.state, { pinned: "" }), pool, "daily", first.name, t, seeded(1))
    assert.equal(L.nextCharacter(st, pool, "daily", at(2026, 1, 4, 18), seeded(2)).name, first.name)
    const other = pool.find((n) => n !== first.name)
    st = L.consumeCharacter(L.withState(st, { pinned: other }), pool, "daily", other, at(2026, 1, 4, 19), seeded(3))
    assert.equal(L.nextCharacter(st, pool, "daily", at(2026, 1, 4, 20), seeded(4)).name, first.name)
  })

  test("excluding a character that is neither today's nor the day before's leaves today unchanged", () => {
    const big = ["boss", "marine", "robot", "shiba", "toad"]
    let st = empty()
    for (let d = 1; d <= 200; d++) {
      const t = at(2026, 1, d), today = L.dailyPick(big, t, st)
      for (const other of big) if (other !== today && other !== st.dailyName)
        assert.equal(L.dailyPick(big.filter((n) => n !== other), t, st), today, `day ${d} without ${other}`)
      st = L.consumeCharacter(st, big, "daily", today, t, seeded(d))
    }
  })

  test("local calendar days across the DST changes", () => {
    assert.equal(L.localDay(at(2026, 3, 30, 0) + 30 * 60000, -1), "2026-03-29")
    assert.equal(L.localDay(at(2026, 10, 26, 0) + 30 * 60000, -1), "2026-10-25")
    assert.equal(L.localDay(at(2026, 3, 29, 23) + 30 * 60000, 0), "2026-03-29")
    assert.equal(L.localDay(at(2026, 3, 1), -1), "2026-02-28")
    assert.equal(L.localDay(at(2026, 1, 1), -1), "2025-12-31")
    // Cards just after midnight on the days around both changes: a new character each day.
    let st = empty(), prev = ""
    for (const [m, d] of [[3, 28], [3, 29], [3, 30], [3, 31], [10, 24], [10, 25], [10, 26], [10, 27]]) {
      const t = at(2026, m, d, 0) + 30 * 60000, c = L.nextCharacter(st, pool, "daily", t, seeded(d))
      assert.equal(st.dailyDay === "" || st.dailyDay < L.localDay(t, 0), true)
      if (prev && !(m === 10 && d === 24)) assert.notEqual(c.name, prev, `${m}-${d}`)
      prev = c.name
      st = L.consumeCharacter(c.state, pool, "daily", c.name, t, seeded(d))
    }
  })

  test("the daily fields read back from service.json; a clock set back changes nothing", () => {
    const { st } = days(pool, 5)
    const back = L.parseServiceState(L.serviceStateText(st))
    assert.equal(back.dailyDay, "2026-01-05")
    assert.equal(back.dailyName, st.dailyName)
    assert.equal(back.dailyPrev, st.dailyPrev)
    assert.equal(L.consumeCharacter(st, pool, "daily", "boss", at(2026, 1, 2), seeded(1)).dailyDay, "2026-01-05")
    assert.equal(L.parseServiceState({ pickers: { daily: { day: "../x", name: "boss" } } }).dailyName, "")
  })
})

describe("the time a pick is for", () => {
  test("the due event's start, else the next alertable start, else now", () => {
    assert.equal(L.pickTime([], now, cfg, {}), now)
    const later = ev({ eventId: 2, startMs: now + 3600_000 })
    assert.equal(L.pickTime([later], now, cfg, {}), now + 3600_000)
    const due = ev({ eventId: 3, startMs: now + 30_000 })
    assert.equal(L.pickTime([later, due], now, cfg, {}), now + 30_000)
    const started = ev({ eventId: 4, startMs: now - 60_000 })
    assert.equal(L.pickTime([started, later], now, cfg, {}), now - 60_000)
  })

  test("a quiet meeting in its alert window does not set the time", () => {
    const later = ev({ eventId: 2, startMs: now + 3600_000 })
    const quiet = ev({ eventId: 3, startMs: now + 30_000, quiet: true })
    assert.equal(L.pickTime([later, quiet], now, cfg, {}), now + 3600_000)
  })
})

describe("next and pin", () => {
  const ctx = (o = {}) => ({ state: empty(), catalog, professional: "classic", playful: "shuffle", next: "marine", ...o })

  // Lists that must agree: every refusal nextCommand and excludeCommand give has its text.
  test("every refusal of pin, exclude and include has its text", () => {
    const seen = { next: new Set(), exclude: new Set() }
    const c = (exclude) => ctx({ state: L.withState(empty(), { exclude }) })
    for (const spec of ["", "boss", "classic", "nope", "marine", "shiba"])
      for (const exclude of [[], ["boss"], ["boss", "shiba"], ["boss", "marine"]]) {
        const n = L.nextCommand("pin", spec, c(exclude))
        if (n.action === "refuse" && n.reason !== "usage") seen.next.add(n.reason)
        for (const verb of ["exclude", "include"]) {
          const d = L.excludeCommand(verb, spec, c(exclude))
          if (d.action === "refuse") seen.exclude.add(d.reason)
        }
      }
    const full = L.withState(empty(), { exclude: Array.from({ length: L.MAX_STATE_NAMES }, (_, i) => "t" + i) })
    const many = L.excludeCommand("exclude", "boss", ctx({ state: full, catalog: [...catalog, ...full.exclude, "x1", "x2"] }))
    if (many.action === "refuse") seen.exclude.add(many.reason)
    assert.deepEqual([...seen.next].sort(), Object.keys(V.NEXT_REFUSALS).sort())
    assert.deepEqual([...seen.exclude].sort(), Object.keys(V.EXCLUDE_REFUSALS).sort())
  })

  test("a reason with no text gives no text", () => {
    const d = { ok: false, action: "refuse", reason: "toString", name: "x", strategy: "shuffle", pool: ["boss"], exclude: [] }
    assert.equal(V.formatNext(/** @type {*} */ (d), "boss"), "")
    assert.equal(V.formatExclude(/** @type {*} */ (d)), "")
  })

  test("shows the next character", () => {
    const d = L.nextCommand("next", "", ctx())
    assert.equal(d.ok, true)
    assert.equal(d.next, "marine")
    assert.equal(V.formatNext(d, "shuffle"), "next: marine (shuffle)")
  })

  test("pins one, a repeat included", () => {
    const d = L.nextCommand("pin", "boss", ctx({ state: L.withState(empty(), { last: "boss" }) }))
    assert.equal(d.action, "pin")
    assert.equal(d.state.pinned, "boss")
    assert.match(V.formatNext(d, "shuffle"), /^next: boss \(pinned/)
  })

  test("refuses the professional theme, an unknown or excluded name, and any pin with a fixed theme", () => {
    for (const [spec, o, reason, text] of [
      ["classic", {}, "professional", /classic is the professional theme/],
      ["poodle", {}, "unknown", /no theme "poodle"/],
      ["shuffle", {}, "unknown", /no theme "shuffle"/],
      ["boss", { state: L.withState(empty(), { exclude: ["boss"] }) }, "excluded", /boss is excluded/],
      ["boss", { playful: "marine", next: "" }, "fixed-theme", /no strategy in use/]]) {
      const c = ctx(o)
      const d = L.nextCommand("pin", spec, c)
      assert.equal(d.ok, false, spec)
      assert.equal(d.reason, reason, spec)
      assert.equal(d.state, undefined, spec)
      assert.match(V.formatNext(d, c.playful), text, spec)
    }
  })

  test("pin needs a theme", () => {
    const d = L.nextCommand("pin", " ", ctx())
    assert.equal(d.reason, "usage")
    assert.equal(V.formatNext(d, "shuffle"), 'usage: pin "<theme>"')
  })

  test("with a fixed playful theme, says so", () => {
    assert.match(V.formatNext(L.nextCommand("next", "", ctx({ playful: "marine", next: "" })), "marine"), /no strategy in use: the playful mode shows marine/)
  })
})

describe("excluded, exclude and include", () => {
  const ctx = (o = {}) => ({ state: empty(), catalog, professional: "classic", playful: "shuffle", next: "marine", ...o })

  test("exclude and include back", () => {
    const d = L.excludeCommand("exclude", "boss", ctx())
    assert.equal(d.ok, true)
    assert.deepEqual([...d.state.exclude], ["boss"])
    assert.match(V.formatExclude(d), /^boss excluded; excluded: boss; pool: marine, shiba$/)
    const back = L.excludeCommand("include", "boss", ctx({ state: d.state }))
    assert.deepEqual([...back.state.exclude], [])
    assert.match(V.formatExclude(back), /^boss back in the pool/)
  })

  test("the list", () => {
    const d = L.excludeCommand("excluded", "", ctx({ state: L.withState(empty(), { exclude: ["boss"] }) }))
    assert.equal(V.formatExclude(d), "excluded: boss; pool: marine, shiba")
  })

  test("refusals: too few left, not in the pool, already excluded, include of a name not excluded", () => {
    const two = L.withState(empty(), { exclude: ["boss"] })
    for (const [verb, spec, o, reason, text] of [
      ["exclude", "shiba", { state: two }, "too-few", /fewer than two/],
      ["exclude", "classic", {}, "professional", /professional theme/],
      ["exclude", "poodle", {}, "unknown", /no theme "poodle"/],
      ["exclude", "boss", { state: two }, "excluded", /already excluded/],
      ["include", "shiba", {}, "not-excluded", /not excluded/]]) {
      const d = L.excludeCommand(verb, spec, ctx(o))
      assert.equal(d.ok, false, spec)
      assert.equal(d.reason, reason, spec)
      assert.equal(d.state, undefined, spec)
      assert.match(V.formatExclude(d), text, spec)
    }
  })

  test("exclude and include need a theme", () => {
    for (const verb of ["exclude", "include"])
      assert.match(V.formatExclude(L.excludeCommand(verb, "", ctx())), new RegExp(`^usage: ${verb} "<theme>"`))
  })

  test("excluding the pinned character drops the pin", () => {
    const d = L.excludeCommand("exclude", "boss", ctx({ state: L.withState(empty(), { pinned: "boss" }) }))
    assert.equal(d.state.pinned, "")
  })

  test("the data names the refusal and the pool, as the text does", () => {
    const d = L.excludeCommand("exclude", "shiba", ctx({ state: L.withState(empty(), { exclude: ["boss"] }) }))
    assert.deepEqual([...d.pool], ["marine", "shiba"])
    assert.match(V.formatExclude(d), /pool: marine, shiba$/)
  })
})

describe("defaults and adopt", () => {
  const ctx = (o = {}) => ({ state: L.withState(empty(), { epoch: 1 }), setKeys: [], savedMode: false, savedThemes: {}, ...o })

  test("shows what would change, and changes nothing", () => {
    const d = L.defaultsCommand("defaults", "", ctx())
    assert.equal(d.state, undefined)
    assert.deepEqual(JSON.parse(JSON.stringify(d.changes.map((c) => [c.key, c.from, c.to]))), [["mode", "professional", "playful"], ["themes.playful", "marine", "shuffle"]])
    const text = V.formatDefaults(d)
    assert.match(text, /your defaults: epoch 1; latest: epoch 2/)
    assert.match(text, /mode  "professional" -> "playful"/)
    assert.match(text, /themes\.playful  "marine" -> "shuffle"/)
    assert.match(text, /apply: omarchy-shell ominous adopt "latest"/)
  })

  test("latest and back to 1", () => {
    const d = L.defaultsCommand("adopt", "latest", ctx())
    assert.equal(d.state.epoch, 2)
    assert.match(V.formatDefaults(d), /defaults now epoch 2 \(the latest\)/)
    const back = L.defaultsCommand("adopt", "1", ctx({ state: d.state }))
    assert.equal(back.state.epoch, 1)
  })

  // Where each kept choice is and how to undo it, as the terminal says it.
  const keptOf = (d) => d.kept.map((c) => [c.key, V.KEPT_BY[c.source](c.key).where, V.KEPT_BY[c.source](c.key).undo])

  test("choices are kept, with where and how to undo", () => {
    const d = L.defaultsCommand("defaults", "", ctx({ savedMode: true }))
    assert.deepEqual([...d.changes.map((c) => c.key)], ["themes.playful"])
    assert.deepEqual(keptOf(d).map((k) => k.slice(0, 2)), [["mode", "the mode switch"]])
    assert.match(V.formatDefaults(d), /mode  the mode switch  \(to change it: press M/)
    // Saved by the theme command and set in ominous.json: the saved choice is the one in use.
    const own = L.defaultsCommand("defaults", "", ctx({ setKeys: ["themes.playful"], savedThemes: { playful: "shiba" } }))
    assert.deepEqual(keptOf(own).map((k) => k.slice(0, 2)), [["themes.playful", "the theme command"]])
    const cmd = L.defaultsCommand("defaults", "", ctx({ savedThemes: { playful: "shiba" } }))
    assert.deepEqual(keptOf(cmd).map((k) => k.slice(0, 2)), [["themes.playful", "the theme command"]])
  })

  test("a mode both saved and in the file is kept by the mode switch", () => {
    const d = L.defaultsCommand("defaults", "", ctx({ savedMode: true, setKeys: ["mode"] }))
    assert.deepEqual(keptOf(d), [["mode", "the mode switch", "press M on the card, or click its switch"]])
    assert.equal(L.configSources(["mode"], {}, true, {}).mode, "saved")
  })

  test("a theme both saved and in the file is kept by the theme command", () => {
    const d = L.defaultsCommand("defaults", "", ctx({ savedThemes: { playful: "shiba" }, setKeys: ["themes.playful"] }))
    assert.deepEqual(keptOf(d), [["themes.playful", "the theme command", "omarchy-shell ominous theme reset playful"]])
  })

  test("only the file sets them: kept by ominous.json", () => {
    const d = L.defaultsCommand("defaults", "", ctx({ setKeys: ["mode", "themes.playful"] }))
    assert.deepEqual(keptOf(d), [["mode", "ominous.json", 'remove "mode" from ominous.json'],
                                 ["themes.playful", "ominous.json", 'remove "themes.playful" from ominous.json']])
    assert.deepEqual([...d.changes], [])
  })

  test("already the latest", () => {
    assert.match(V.formatDefaults(L.defaultsCommand("defaults", "", ctx({ state: L.withState(empty(), { epoch: 2 }) }))), /already the latest defaults/)
  })

  test("an unknown epoch is refused", () => {
    for (const bad of ["0", "99", "soon", "1.5", "-1", ""]) {
      const d = L.defaultsCommand("adopt", bad, ctx())
      assert.equal(d.ok, false, bad)
      assert.equal(d.state, undefined, bad)
      assert.match(V.formatDefaults(d), /unknown defaults .*; usage: adopt "latest" or adopt "<n>", n one of 1, 2/, bad)
    }
  })

  test("an epoch saved by a newer version is shown as saved and never lowered", () => {
    const st = L.withState(empty(), { epoch: 5 })
    const show = L.defaultsCommand("defaults", "", ctx({ state: st }))
    assert.equal(show.epoch, 5)
    assert.match(V.formatDefaults(show), /^your defaults: epoch 5, saved by a newer Ominous; this version applies epoch 2$/)
    for (const word of ["latest", "1"]) {
      const d = L.defaultsCommand("adopt", word, ctx({ state: st }))
      assert.equal(d.ok, false)
      assert.equal(d.state, undefined)
      assert.match(V.formatDefaults(d), /nothing changed \(adopt never lowers it\)/)
    }
  })
})

describe("theme commands with a strategy", () => {
  const avail = ["boss", "classic", "marine", "shiba"]

  test("a strategy for playful, refused for professional", () => {
    assert.equal(L.themeCommand("daily", {}, avail, "playful").overrides.playful, "daily")
    assert.match(V.replyText("theme", L.themeCommand("shuffle professional", {}, avail, "playful")), /cannot be the professional theme/)
    assert.deepEqual({ ...L.parseThemeOverrides('{"professional":"shuffle","playful":"daily"}') }, { playful: "daily" })
  })

  test("themes marks the pool, the excluded and the next, and names the strategy", () => {
    const out = V.formatThemeList(L.themeCatalog([], avail.map((n) => n + ".json")), { professional: "classic", playful: "shuffle" },
                                  { exclude: ["boss"], next: "shiba" })
    assert.match(out, /^boss\s+shipped, excluded$/m)
    assert.match(out, /^classic\s+shipped\s+<- professional$/m)
    assert.match(out, /^marine\s+shipped, in pool$/m)
    assert.match(out, /^shiba\s+shipped, in pool, next$/m)
    assert.match(out, /^playful: strategy shuffle/m)
    assert.doesNotMatch(out, /missing/)
  })

  test("a user theme named like a strategy is shadowed", () => {
    const c = L.themeCatalog(["daily.json"], ["marine.json"])
    assert.match(c.find((t) => t.name === "daily").source, /shadowed by the strategy daily/)
  })

  test("a theme file named like an object's own key is skipped, and pollutes nothing", () => {
    const c = L.themeCatalog(["__proto__.json", "constructor.json", "robot.json"], ["marine.json"])
    assert.deepEqual([...c.map((t) => t.name)], ["marine", "robot"])
    // A polluted prototype would give every later entry a `user` flag: marine would read as overriding.
    assert.equal(c[0].source, "shipped")
    assert.equal(L.themeCatalog([], ["boss.json"])[0].source, "shipped")
  })

  test("a refused name is quoted and escaped", () => {
    const r = L.themeCommand("x\u202ey", {}, ["marine"], "playful")
    assert.match(V.replyText("theme", r), /^no theme "x\\u202ey"; available/)
  })
})

describe("defaults with values from the panel", () => {
  const ctx = (o = {}) => ({ state: L.withState(L.parseServiceState(""), { epoch: 1 }), setKeys: [], savedMode: false, savedThemes: {}, ...o })

  test("a panel key whose default changes is kept, with reset as the undo", () => {
    L.EPOCH_DEFAULTS[1].leadSeconds = 30
    try {
      const d = L.defaultsCommand("defaults", "", ctx({ panelKeys: ["leadSeconds"] }))
      const kept = d.kept.find((k) => k.key === "leadSeconds")
      assert.ok(kept, "leadSeconds kept")
      assert.equal(kept.source, "panel")
      const by = V.KEPT_BY.panel(kept.key)
      assert.equal(by.where, "the panel")
      assert.equal(by.undo, 'omarchy-shell ominous reset "leadSeconds"')
      assert.ok(!d.changes.some((c) => c.key === "leadSeconds"))
      const without = L.defaultsCommand("defaults", "", ctx())
      assert.ok(without.changes.some((c) => c.key === "leadSeconds"))
    } finally {
      delete L.EPOCH_DEFAULTS[1].leadSeconds
    }
  })
})

// Service.qml's characterList today, written by hand from its source (change
// service-files-and-commands, 6.0): every theme on disk but the professional one and the
// strategies, with its emoji ("" without one) and where it comes from.
const CHOICES_CATALOG = () => L.themeCatalog(["shuffle.json", "robot.json", "marine.json"], ["boss.json", "classic.json", "marine.json", "shiba.json"])
const CHOICES = [
  { name: "boss", emoji: "", source: "shipped" },
  { name: "marine", emoji: "", source: "user (overrides shipped)" },
  { name: "robot", emoji: "", source: "user" },
  { name: "shiba", emoji: "🐕", source: "shipped" }
]

describe("the characters the service lists: pinned", () => {
  test("the catalog of the pin holds a strategy file and the professional theme", () => {
    assert.deepEqual([...CHOICES_CATALOG().map((t) => t.name)], ["boss", "classic", "marine", "robot", "shiba", "shuffle"])
  })
  test("characterChoices gives them", () => {
    assert.deepEqual(JSON.parse(JSON.stringify(L.characterChoices(CHOICES_CATALOG(), "classic", { shiba: "🐕", robot: "" }))), CHOICES)
  })
})
