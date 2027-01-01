// The bar panel's content (View.panelModel): built from the status object, never a meeting title.
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { L, T, V, plain, rows, row } from "./helpers.mjs"
import { readFileSync } from "node:fs"

const now = new Date(2026, 11, 9, 10, 0).getTime()   // a Wednesday, local time
const status = (o = {}) => ({
  ready: true,
  config: L.normalizeConfig({ calendars: ["Work@Example.com"] }),
  sources: { leadSeconds: "panel", tenseSeconds: "ominous.json" },
  mode: "playful",
  themes: { professional: "classic", playful: "shuffle" },
  next: "shiba",
  excluded: [],
  characters: [{ name: "boss", emoji: "👔" }, { name: "marine", emoji: "🪖" }, { name: "shiba", emoji: "🐕" }, { name: "robot", emoji: "" }],
  nextStart: new Date(2026, 11, 9, 14, 30).toISOString(),
  ...o,
})

describe("bar panel model", () => {
  test("sections in order, then the two buttons", () => {
    const m = V.panelModel(T, status(), now)
    assert.deepEqual(plain(m.sections.map((s) => s.title)), ["Meetings", "Character", "Timing", "Card"])
    assert.deepEqual(plain(m.buttons.map((b) => b.label)), ["Test card", "Open config"])
    assert.match(m.buttons[0].tooltip, /one minute away.*“Card appears” is for real meetings/)
    for (const b of [...m.buttons, ...m.moreButtons]) assert.ok(b.tooltip.length > 0, b.label + " has a tooltip")
    assert.deepEqual(plain(m.sections[2].rows.map((r) => r.label)), ["Card appears", "Turns tense", "Full tense animation"])
  })

  test("always-visible rows, with and without a strategy; the rest behind More settings", () => {
    const always = (m) => rows(m).filter((r) => r.always).map((r) => r.key)
    assert.deepEqual(plain(always(V.panelModel(T, status(), now))),
      ["onlyWithLink", "calendars", "mode", "themes.playful", "next", "leadSeconds"])
    const fixed = V.panelModel(T, status({ themes: { professional: "classic", playful: "boss" } }), now)
    assert.deepEqual(plain(always(fixed)), ["onlyWithLink", "calendars", "mode", "themes.playful", "leadSeconds"])
    // The Card section has no always-visible row: closed, it shows nothing, not even its title.
    assert.ok(!fixed.sections.find((s) => s.title === "Card").rows.some((r) => r.always))
    assert.deepEqual(plain(fixed.moreButtons.map((b) => b.label)), ["Save to config file", "Reset settings", "Terminal commands"])
  })

  test("the hint on More settings: a hidden value set here, Join hosts, an exclusion; else none", () => {
    assert.equal(V.panelModel(T, status(), now).moreChanged, false, "leadSeconds set here is always visible")
    const tense = V.panelModel(T, status({ sources: { tenseSeconds: "panel" } }), now)
    assert.equal(tense.moreChanged, true)
    const webex = V.panelModel(T, status({ config: L.withOverrides(L.normalizeConfig({}), { joinServicesRemove: ["Webex"] }),
                                        sources: { joinServicesRemove: "panel" } }), now)
    assert.equal(webex.moreChanged, true)
    assert.equal(V.panelModel(T, status({ excluded: ["boss"] }), now).moreChanged, true)
    assert.equal(V.panelModel(T, status({ sources: { tenseSeconds: "ominous.json", dim: "default" } }), now).moreChanged, false)
  })

  test("the line about the config file: only while something to save is set outside it", () => {
    const line = (sources) => V.panelModel(T, status({ sources }), now).fileLine
    assert.equal(line({ tenseSeconds: "ominous.json", dim: "default" }), "", "nothing to save: no line")
    assert.equal(line({}), "")
    assert.equal(line({ leadSeconds: "panel" }), V.panelText(T, "ui.panel.unsaved"))
    assert.equal(line({ mode: "saved" }), V.panelText(T, "ui.panel.unsaved"), "a mode saved by the card moves into the file on save")
    assert.equal(line({ "themes.playful": "saved" }), V.panelText(T, "ui.panel.unsaved"))
    assert.equal(V.panelModel(T, status({ sources: {}, excluded: ["boss"] }), now).fileLine, "", "the pool stays in the panel")
    assert.equal(V.panelModel(T, null, now).fileLine, "")
    assert.equal(V.panelText(T, "ui.panel.unsaved"), "Settings not yet in ominous.json: open “More settings” to save them")
  })

  test("the pool reads Picked from, with how many are in play and what a click does", () => {
    const pool = row(V.panelModel(T, status({ excluded: ["boss"] }), now), "pool")
    assert.equal(pool.label, "Picked from")
    assert.equal(pool.display, "3 / 4")
    assert.ok(pool.caption.length > 0)
  })

  test("a row has a tooltip only when its label leaves something to say", () => {
    const all = rows(V.panelModel(T, status(), now))   // with a strategy, so the pool and the next character too
    assert.deepEqual(all.filter((r) => r.tooltip === "").map((r) => r.key).sort(), ["calendars", "leadSeconds", "next", "onlyWithLink", "pool"])
    for (const r of all) assert.equal(typeof r.tooltip, "string", r.key)
    assert.equal(row(V.panelModel(T, status(), now), "returnWhenStarted").label, "Back from another monitor")
  })

  test("each setting shows its value, its source and a reset only when set here", () => {
    const m = V.panelModel(T, status({ config: L.withOverrides(L.normalizeConfig({}), { leadSeconds: 90 }) }), now)
    const lead = row(m, "leadSeconds")
    assert.equal(lead.value, 90)
    assert.equal(lead.display, "90 s before")
    assert.equal(lead.source, "panel")
    assert.equal(lead.resettable, true)
    assert.equal(row(m, "tenseSeconds").resettable, false)
    assert.equal(row(m, "dim").resettable, false)
    assert.ok(row(m, "fullTenseIntro").tooltip.length > 0)
    assert.ok(row(m, "returnWhenStarted").tooltip.length > 0)
  })

  test("tense 0 reads never; the veil reads Default or a percentage", () => {
    assert.equal(row(V.panelModel(T, status({ config: L.normalizeConfig({ tenseSeconds: 0 }) }), now), "tenseSeconds").display, "Never")
    assert.equal(row(V.panelModel(T, status(), now), "dim").display, "Default")
    const v = row(V.panelModel(T, status({ config: L.normalizeConfig({ dim: 0.7 }) }), now), "dim")
    assert.equal(v.percent, 70)
    assert.equal(v.display, "70%")
    assert.deepEqual(plain(v.options.map((o) => o.label)), ["Default", "Custom"])
    assert.equal(v.tooltip, "How dark the screen around the card gets. The default comes from Omarchy's theme.")
  })

  test("playful choices: characters with their emoji or 👤, then strategies with their group's 🎲, no professional theme", () => {
    const m = V.panelModel(T, status({ characters: [...status().characters, { name: "classic", emoji: "💼" }] }), now)
    const p = row(m, "themes.playful")
    assert.equal(p.emoji, "🎲")
    assert.deepEqual(plain(p.groups.map((g) => [g.title, g.options.map((o) => o.value + o.emoji)])),
      [["Characters", ["boss👔", "marine🪖", "shiba🐕", "robot👤"]], ["Strategies", ["shuffle🎲", "daily🎲"]]])
    assert.deepEqual(plain(p.options.map((o) => o.value)), ["boss", "marine", "shiba", "robot", "shuffle", "daily"])
    assert.equal(p.kind, "strategy")
    assert.equal(row(V.panelModel(T, status({ themes: { professional: "classic", playful: "shiba" } }), now), "themes.playful").kind, "character")
  })

  test("join hosts: one line, a menu of services, and only differences saved", () => {
    const cfg = L.normalizeConfig({})
    const hosts = row(V.panelModel(T, status({ config: cfg }), now), "joinHosts")
    assert.equal(hosts.display, "Built-in list")
    assert.equal(hosts.menu.filter((o) => o.value.startsWith("service:")).length, L.JOIN_SERVICE_NAMES.length)
    assert.ok(hosts.menu.some((o) => o.value === "host:" + L.OPTIONAL_JOIN_HOSTS[0] && o.description === "optional"))
    assert.equal(hosts.value.length, L.JOIN_SERVICE_NAMES.length, "every service ticked, no optional host")
    // Untick Webex, tick one optional host: two differences, nothing else.
    const ticked = hosts.value.filter((v) => v !== "service:Webex").concat(["host:" + L.OPTIONAL_JOIN_HOSTS[0]])
    const d = plain(L.joinDifferences(ticked, cfg))
    assert.deepEqual(d, { joinServicesRemove: ["Webex"], joinHostsAdd: [L.OPTIONAL_JOIN_HOSTS[0]], joinHostsRemove: [] })
    const eff = L.withOverrides(cfg, d)
    assert.equal(row(V.panelModel(T, status({ config: eff }), now), "joinHosts").display, "2 changes")
    // The same ticks again give the same keys: the menu reads its own output back.
    assert.deepEqual(plain(L.joinDifferences(L.joinChoices(eff).ticked, eff)), d)
  })

  test("one change, then two", () => {
    const summary = (o) => row(V.panelModel(T, status({ config: L.normalizeConfig(o) }), now), "joinHosts").display
    assert.equal(summary({ joinServicesRemove: ["Webex"] }), "1 change")
    assert.equal(summary({ joinServicesRemove: ["Webex", "Zoom"] }), "2 changes")
  })

  test("an added host unticked is gone, so a typo can be undone", () => {
    const cfg = L.normalizeConfig({ joinHostsAdd: ["zom.us"] })
    const j = L.joinChoices(cfg)
    assert.ok(j.options.some((o) => o.value === "host:zom.us" && V.text(T, V.JOIN_NOTE_TEXTS[o.note]).includes("untick to remove")))
    assert.deepEqual(plain(L.joinDifferences(j.ticked.filter((v) => v !== "host:zom.us"), cfg).joinHostsAdd), [])
  })

  test("a list set here says what Reset gives back; Choose starts from the file", () => {
    const calendarList = [{ name: "Team", value: "team" }, { name: "Work", value: "work" }]
    const file = L.normalizeConfig({ calendars: ["work"] })
    const eff = L.withOverrides(file, { calendars: [] })
    const r = row(V.panelModel(T, status({ calendarList, config: eff, fileValues: L.fileValues(file), sources: { calendars: "panel" } }), now), "calendars")
    assert.equal(r.all, true)
    assert.equal(r.note, "Set here; “Reset” gives 1 / 2")
    assert.deepEqual(plain(r.chooseStart), ["work"])
    const none = row(V.panelModel(T, status({ calendarList, config: L.normalizeConfig({}) }), now), "calendars")
    assert.equal(none.note, undefined)
    assert.deepEqual(plain(none.chooseStart), ["team", "work"], "no file list: all ticked")
    const hosts = row(V.panelModel(T, status({ config: L.withOverrides(L.normalizeConfig({}), { joinServicesRemove: ["Webex"] }),
                                            fileValues: L.fileValues(L.normalizeConfig({})), sources: { joinServicesRemove: "panel" } }), now), "joinHosts")
    assert.equal(hosts.note, "Set here; “Reset” gives Built-in list")
  })

  test("join hosts: a single host removed by hand survives the menu", () => {
    const cfg = L.normalizeConfig({ joinHostsRemove: ["zoomgov.com"] })
    assert.deepEqual(plain(L.joinDifferences(L.joinChoices(cfg).ticked, cfg).joinHostsRemove), ["zoomgov.com"])
    const file = L.normalizeConfig({ joinHosts: ["meet.google.com", "own.example"] })
    const r = row(V.panelModel(T, status({ config: file }), now), "joinHosts")
    assert.equal(r.display, "Your list from ominous.json")
    assert.deepEqual(plain(L.joinDifferences(["service:Meet"], file).joinHostsRemove), ["own.example"])
  })

  test("with a strategy: the next character and the pool, which never drops below two", () => {
    const m = V.panelModel(T, status({ excluded: ["robot"] }), now)
    assert.equal(row(m, "next").value, "shiba")
    assert.equal(row(m, "next").emoji, "🐕")
    assert.deepEqual(plain(row(m, "next").options.map((o) => o.value)), ["boss", "marine", "shiba"])
    const two = V.panelModel(T, status({ excluded: ["robot", "boss"] }), now)
    const items = row(two, "pool").items
    assert.deepEqual(plain(L.poolCommands(["shiba"], items)), [], "marine cannot go: two stay")
    assert.deepEqual(plain(L.poolCommands(["boss", "marine", "shiba"], items)), [["include", "boss"]], "an excluded one can come back")
  })

  test("the pool is a menu of ticks; ticking and unticking gives include, then exclude, never below two", () => {
    const pool = row(V.panelModel(T, status({ excluded: ["robot"] }), now), "pool")
    assert.deepEqual(plain(pool.menu.map((o) => o.label)), ["👔 boss", "🪖 marine", "🐕 shiba", "👤 robot"])
    assert.deepEqual(plain(pool.value), ["boss", "marine", "shiba"])
    assert.deepEqual(plain(L.poolCommands(["marine", "shiba", "robot"], pool.items)), [["include", "robot"], ["exclude", "boss"]])
    assert.deepEqual(plain(L.poolCommands(["marine"], pool.items)), [], "one left: nothing")
    assert.deepEqual(plain(L.poolCommands(["marine", "ghost"], pool.items)), [], "an unknown name does not count")
    assert.deepEqual(plain(L.poolCommands(["boss", "marine", "shiba"], pool.items)), [])
  })

  test("a fixed character: no next and no pool", () => {
    const m = V.panelModel(T, status({ themes: { professional: "classic", playful: "shiba" } }), now)
    assert.equal(row(m, "next"), undefined)
    assert.equal(row(m, "pool"), undefined)
    assert.equal(row(m, "themes.playful").emoji, "🐕")
  })

  test("header and tooltip: the next start, today or another day, or none", () => {
    const m = V.panelModel(T, status(), now)
    assert.equal(m.header.title, "Ominous")
    assert.equal(m.header.line, "Next meeting 14:30")
    assert.match(m.tooltip, /^Ominous .*14:30$/)
    const tomorrow = V.panelModel(T, status({ nextStart: new Date(2026, 11, 10, 9, 0).toISOString() }), now)
    assert.equal(tomorrow.header.line, "Next meeting Thu 09:00")
    assert.equal(V.panelModel(T, status({ nextStart: null }), now).header.line, "No meeting ahead")
  })

  describe("OmaCal not found: no source in use, and the last agenda read could not run omacal", () => {
    // The kind comes from readAgenda, so a renamed one fails here instead of hiding the notice.
    const read = (code) => L.readAgenda([], "", code).error
    const sources = (error) => ({ agendaSource: "", agendaSources: { omacal: { inUse: false, error } } })
    const missing = sources(read(127))

    test("no next start: the notice, what to do under it, and the icon's tooltip", () => {
      const m = V.panelModel(T, status({ nextStart: null, ...missing }), now)
      assert.equal(m.header.line, "OmaCal not found")
      assert.equal(m.header.caption,
                   "No alerts until you install it from omacal.app or save a calendar export as ~/.config/omarchy/ominous.ics.")
      assert.doesNotMatch(m.header.caption, /https?:|www\.|\b(?:pacman|yay|paru|omarchy-pkg-add)\b/, "plain text, no link or install command")
      assert.equal(m.header.tip, "", "nothing to do is left to a tooltip")
      assert.ok(m.tooltip.endsWith("OmaCal not found"))
    })

    test("a next start read before keeps its time, with no tip", () => {
      const m = V.panelModel(T, status(missing), now)
      assert.equal(m.header.line, "Next meeting 14:30")
      assert.deepEqual([m.header.caption, m.header.tip], ["", ""])
    })

    test("a source in use keeps No meeting ahead, with no tip", () => {
      // The calendar file as the source has its own tooltip: "the calendar file's caption".
      const m = V.panelModel(T, status({ nextStart: null, ...missing, agendaSource: "omacal" }), now)
      assert.equal(m.header.line, "No meeting ahead")
      assert.equal(m.header.tip, "")
    })

    test("another error, or none, keeps No meeting ahead, with no tip", () => {
      for (const error of [read(124), read(137), ""]) {
        const m = V.panelModel(T, status({ nextStart: null, ...sources(error) }), now)
        assert.equal(m.header.line, "No meeting ahead", error)
        assert.equal(m.header.tip, "", error)
      }
    })

    test("not ready yet: the starting line, with no tip", () => {
      const m = V.panelModel(T, { ready: false, nextStart: null, ...missing }, now)
      assert.equal(m.header.line, "Ominous is starting")
      assert.equal(m.header.tip, "")
    })
  })

  test("the More settings button's text: the mark, the label and, closed, the hint", () => {
    const plainModel = V.panelModel(T, status({ sources: {} }), now)
    assert.deepEqual(plain(plainModel.moreLabels), { open: "\u25be More settings", closed: "\u25b8 More settings" })
    const changed = V.panelModel(T, status({ sources: {}, excluded: ["boss"] }), now)
    assert.equal(changed.moreLabels.closed, "\u25b8 More settings \u00b7 some changed here")
    assert.equal(changed.moreLabels.open, "\u25be More settings")
  })

  test("a playful menu names each choice with its emoji", () => {
    const m = V.panelModel(T, status(), now)
    const label = (options) => options.find((o) => o.value === "shiba").label
    assert.equal(label(row(m, "themes.playful").groups[0].options), "\u{1F415} shiba")
    assert.equal(label(row(m, "next").options), "\u{1F415} shiba")
  })

  test("not ready: the starting line, no rows, no buttons", () => {
    for (const s of [null, undefined, {}, { ready: false, config: {} }, "x"]) {
      const m = V.panelModel(T, s, now)
      assert.equal(m.ready, false)
      assert.equal(m.header.line, "Ominous is starting")
      assert.equal(m.sections.length, 0)
      assert.equal(m.buttons.length, 0)
    }
  })

  test("calendars: a name written in another letter case is the calendar ticked, the Turkish letters included", () => {
    const calendarList = L.parseCalendars(JSON.stringify({ data: [{ id: 1, summary: "Işık" }, { id: 2, summary: "Team" }] })).list
    for (const written of ["ışık", "IŞIK", "Işık"]) {
      const cals = row(V.panelModel(T, status({ calendarList, config: L.parseConfig(JSON.stringify({ calendars: [written] })).config }), now), "calendars")
      assert.equal(cals.menu.length, 2, written + " is not one more calendar")
      assert.equal(cals.display, "1 / 2")
      assert.deepEqual(plain(cals.value), [cals.menu.find((c) => c.label === "Işık").value])
    }
  })

  test("calendars: OmaCal's names and the config's, cleaned to one line; empty means all", () => {
    const calendarList = [{ name: "Team\u202e", value: "team" }, { name: "Family", value: "family" }, { bad: 1 }]
    const m = V.panelModel(T, status({ calendarList, config: { ...L.normalizeConfig({}), calendars: ["a\u202eb", "x\ny", '<img src="https://example.invalid/x">'] } }), now)
    const cals = row(m, "calendars")
    assert.ok(cals.menu.every((c) => !/[\u202e\n]/.test(c.label + c.value)), "no override or line break")
    assert.ok(cals.menu.some((c) => c.label === '<img src="https://example.invalid/x">'), "markup stays as characters")
    assert.equal(cals.menu.length, 5, "two from OmaCal, three only in the config")
    assert.equal(cals.all, false)
    assert.equal(cals.display, "3 / 5")
    const all = row(V.panelModel(T, status({ calendarList, config: L.normalizeConfig({}) }), now), "calendars")
    assert.equal(all.all, true)
    assert.equal(all.display, "All calendars")
  })

  const fileStatus = (o = {}, file = {}) => status({
    agendaSource: "calendarFile", calendarList: [{ name: "work@example.com", value: "work@example.com" }],
    agendaSources: { omacal: { inUse: false, error: "notFound" },
                     calendarFile: { inUse: true, error: "", changedAt: new Date(2026, 11, 6, 23, 0).toISOString(), ...file } }, ...o })

  test("the calendar file's caption and tooltip: its age in calendar days, or the error", () => {
    const header = (changedAt, error = "") => {
      const h = V.panelModel(T, fileStatus({}, { changedAt, error }), now).header
      return [h.caption, h.tip]
    }
    const changed = (day, hour) => new Date(2026, 11, day, hour, 0).toISOString()
    assert.deepEqual(header(changed(9, 0)), ["Calendar file, from today", "From your calendar file, exported today"])
    assert.deepEqual(header(changed(8, 23)), ["Calendar file, 1 day old", "From your calendar file, exported 1 day ago"])
    assert.deepEqual(header(changed(6, 23)), ["Calendar file, 3 days old", "From your calendar file, exported 3 days ago"])
    assert.deepEqual(header(changed(10, 9)), ["Calendar file, from today", "From your calendar file, exported today"])
    for (const [error, caption] of [["tooLarge", "Calendar file too large: export fewer meetings"],
                                    ["unreadable", "Calendar file unreadable: export it again"],
                                    ["timedOut", "Calendar file timed out: trying again every minute"]])
      assert.equal(header(changed(6, 23), error)[0], caption)
    // Every way the file's read can fail, but "missing": then the file is not the source.
    const failures = Object.keys(L.AGENDA_ERROR_TEXTS).filter((k) => L.AGENDA_ERROR_TEXTS[k].calendarFile !== undefined && k !== "missing")
    assert.deepEqual(Object.keys(V.CALENDAR_FILE_CAPTIONS).sort(), failures.sort())
    assert.deepEqual(header(null, "unreadable"), ["Calendar file unreadable: export it again", "From your calendar file"])
    const none = V.panelModel(T, fileStatus({ nextStart: null }), now).header
    assert.deepEqual([none.line, none.caption, none.tip],
                     ["No meeting ahead", "Calendar file, 3 days old", "From your calendar file, exported 3 days ago"])
    // OmaCal as the source: neither, whatever the file says.
    const omacal = V.panelModel(T, fileStatus({ agendaSource: "omacal" }), now).header
    assert.deepEqual([omacal.caption, omacal.tip], ["", ""])
  })

  test("the Calendars row with the calendar file: nothing to choose, the name as plain text", () => {
    const cals = row(V.panelModel(T, fileStatus({ config: L.normalizeConfig({}) }), now), "calendars")
    assert.deepEqual([cals.display, cals.labelValue.endsWith("All calendars"), cals.resettable], ["All calendars", true, false])
    assert.deepEqual(plain([cals.options, cals.menu, cals.chooseStart]), [[], [], []])
    assert.deepEqual([cals.caption, cals.note], ["work@example.com", ""])
    // A choice of OmaCal's calendars, set here: kept, not shown, and no Reset.
    const kept = row(V.panelModel(T, fileStatus({ config: L.normalizeConfig({ calendars: ["Personal"] }), sources: { calendars: "panel" } }), now), "calendars")
    assert.deepEqual([kept.display, kept.note, kept.resettable], ["All calendars", "Your OmaCal calendar choice is kept", false])
    assert.equal(row(V.panelModel(T, status(), now), "calendars").options.length, 2)
  })

  test("odd status values are dropped, not shown", () => {
    const m = V.panelModel(T, status({ characters: [{ name: "Bad Name" }, { name: "ok", emoji: "<b>" }, null], next: "<x>", excluded: [5] }), now)
    assert.deepEqual(plain(row(m, "themes.playful").options.map((o) => o.value)), ["ok", "shuffle", "daily"])
    assert.equal(row(m, "themes.playful").options[0].emoji, "👤")
    assert.equal(row(m, "next").value, "")
  })

  test("no meeting title can reach the model", () => {
    const m = V.panelModel(T, status({ title: "SECRET_TITLE", events: [{ title: "SECRET_TITLE" }] }), now)
    assert.ok(!JSON.stringify(m).includes("SECRET_TITLE"))
    // lastError is never read by the model, not even a title planted in it.
    for (const lastError of ["SECRET_TITLE", "omacal exited with 127 SECRET_TITLE"]) {
      const e = V.panelModel(T, status({ nextStart: null, lastError, title: "SECRET_TITLE" }), now)
      assert.ok(!JSON.stringify(e).includes("SECRET_TITLE"), lastError)
    }
  })
})

describe("join hosts menu: added hosts the base would not keep", () => {
  const roundTrip = (raw) => {
    const cfg = L.normalizeConfig(raw)
    const j = L.joinChoices(cfg)
    return { j, d: plain(L.joinDifferences(j.ticked, cfg)) }
  }

  test("a host of a removed service, added back, stays ticked and added", () => {
    const { j, d } = roundTrip({ joinServicesRemove: ["Zoom"], joinHostsAdd: ["zoom.us"] })
    assert.ok(j.ticked.includes("host:zoom.us"))
    assert.deepEqual(d, { joinServicesRemove: ["Zoom"], joinHostsAdd: ["zoom.us"], joinHostsRemove: [] })
    assert.ok(L.resolveJoinHosts(L.withOverrides(L.normalizeConfig({}), d)).includes("zoom.us"))
  })

  test("a host both removed and added ends added, not removed", () => {
    const { d } = roundTrip({ joinHostsRemove: ["zoomgov.com"], joinHostsAdd: ["zoomgov.com"] })
    assert.deepEqual(d.joinHostsRemove, [])
    const { d: own } = roundTrip({ joinHosts: ["meet.google.com", "own.example"], joinHostsRemove: ["own.example"], joinHostsAdd: ["own.example"] })
    assert.deepEqual(own.joinHostsRemove, [])
    assert.ok(L.resolveJoinHosts(L.withOverrides(L.normalizeConfig({ joinHosts: ["meet.google.com", "own.example"] }), own)).includes("own.example"))
  })
})

// The keys the panel saves (OVERRIDE_KEYS), the ones it changes elsewhere (mode, themes), the
// file-only keys, the Panel column of docs/configuration.md and the panel's rows must agree.
describe("join hosts menu values", () => {
  test("menuValue and parseMenuValue round-trip every kind, and refuse other values", () => {
    for (const kind of L.MENU_PREFIXES)
      for (const name of ["Zoom", "meet.example.com", "a:b", ""])
        assert.deepEqual(L.parseMenuValue(L.menuValue(kind, name)), { kind, name })
    for (const v of ["junk", ":x", "other:x", "Service:x", ""]) assert.deepEqual(L.parseMenuValue(v), { kind: "", name: "" })
  })

  test("every entry of the menu reads back to its kind", () => {
    const { options } = L.joinChoices(L.defaultsFor(L.LATEST_EPOCH))
    assert.ok(options.length > 0)
    for (const o of options) assert.ok(L.MENU_PREFIXES.includes(L.parseMenuValue(o.value).kind), o.value)
  })
})

describe("join hosts menu: what it sends", () => {
  test("joinHostsSpecs: one set per difference key that changed, none when nothing did", () => {
    const cfg = L.defaultsFor(L.LATEST_EPOCH)
    const { ticked } = L.joinChoices(cfg)
    const base = { joinHosts: cfg.joinHosts, joinServicesRemove: [], joinHostsAdd: [], joinHostsRemove: [] }
    assert.deepEqual(L.joinHostsSpecs(ticked, base), [])
    const specs = L.joinHostsSpecs([...ticked, L.menuValue("host", "new.example.com")], base)
    assert.deepEqual(specs, [L.setSpec("joinHostsAdd", ["new.example.com"])])
  })
})

describe("panel keys and file-only keys", () => {
  const declared = [...L.CONFIG_FIELDS.map((f) => f.key)]
  const panelKeys = [...L.OVERRIDE_KEYS, "mode", "themes"]
  const fileOnly = declared.filter((k) => !panelKeys.includes(k))

  test("the panel saves only declared keys, each once", () => {
    for (const k of L.OVERRIDE_KEYS) assert.ok(declared.includes(k), k)
    assert.equal(new Set(panelKeys).size, panelKeys.length)
  })

  test("the file-only keys are the rows with no panel label in docs/configuration.md", () => {
    const md = readFileSync(new URL("../docs/configuration.md", import.meta.url), "utf8")
    const rows = md.split("\n").map((l) => l.match(/^\| `(\w+)` \| ([^|]+) \|/)).filter((m) => m && declared.includes(m[1]))
    assert.deepEqual(rows.map((m) => m[1]).sort(), [...declared].sort())
    assert.deepEqual(rows.filter((m) => m[2].trim() === "—").map((m) => m[1]).sort(), fileOnly.sort())
  })

  test("the panel's rows cover the panel keys", () => {
    // A row stands for the keys it changes; next and pool are no keys.
    const rowKeys = { joinHosts: ["joinServicesRemove", "joinHostsAdd", "joinHostsRemove"], "themes.playful": ["themes"],
                      next: [], pool: [] }
    const covered = V.PANEL_ROWS.flatMap((s) => s.rows).flatMap((r) => rowKeys[r.key] || [r.key])
    assert.deepEqual([...covered].sort(), [...panelKeys].sort())
  })
})

// The label each row shows today, pinned before panelModel gives `labelValue` (change
// service-files-and-commands, 5.0): SettingsPanel.qml shows the label, then the separator and
// `display` for the veil with a percent, the calendars, the join hosts and the pool.
const SCENE_LABELS = {
  basic: ["Only meetings with a link", "Calendars · All calendars", "Join hosts · Built-in list", "Mode", "Playful character",
          "Card appears", "Turns tense", "Full tense animation", "Veil", "Back from another monitor"],
  more: ["Only meetings with a link", "Calendars · All calendars", "Join hosts · Built-in list", "Mode", "Playful character",
         "Card appears", "Turns tense", "Full tense animation", "Veil", "Back from another monitor"],
  strategy: ["Only meetings with a link", "Calendars · All calendars", "Join hosts · Built-in list", "Mode", "Playful character",
             "Next character", "Picked from · 2 / 3", "Card appears", "Turns tense", "Full tense animation", "Veil",
             "Back from another monitor"],
  changed: ["Only meetings with a link", "Calendars · 1 / 2", "Join hosts · Built-in list", "Mode", "Playful character",
            "Card appears", "Turns tense", "Full tense animation", "Veil · 80%", "Back from another monitor"],
  file: ["Only meetings with a link", "Calendars · All calendars", "Join hosts · Built-in list", "Mode", "Playful character",
         "Card appears", "Turns tense", "Full tense animation", "Veil", "Back from another monitor"]
}
const sceneRows = (scene) => {
  const run = { ready: true, holdSeconds: 0, demoStartMs: now, demoSeconds: 20, demoPanel: null }
  return rows(V.panelModel(T, L.demoStatus(scene, run), now))
}

describe("the label each row shows", () => {
  test("every demo scene is pinned", () => {
    assert.deepEqual(Object.keys(L.DEMO_SCENES).sort(), Object.keys(SCENE_LABELS).sort())
  })
  for (const scene of Object.keys(SCENE_LABELS))
    test("today's rule, " + scene, () => {
      const today = (r) => r.label + ((r.control === "veil" && r.percent !== null) || ["calendars", "joinHosts", "pool"].includes(r.control)
        ? V.SEPARATOR + r.display : "")
      assert.deepEqual([...sceneRows(scene).map(today)], SCENE_LABELS[scene])
    })
  for (const scene of Object.keys(SCENE_LABELS))
    test("label and labelValue, " + scene, () => {
      assert.deepEqual([...sceneRows(scene).map((r) => r.label + r.labelValue)], SCENE_LABELS[scene])
    })
})

describe("the Calendars menu", () => {
  test("no tick saves nothing; ticks give the set argument", () => {
    assert.equal(L.calendarsCommand([]), "")
    assert.equal(L.calendarsCommand(["work@example.com"]), 'calendars ["work@example.com"]')
    assert.equal(L.calendarsCommand(["personal", "work@example.com"]), 'calendars ["personal","work@example.com"]')
  })
})

describe("the pool the panel shows", () => {
  test("follows the rotation's rule: a name every object has is no pool entry", () => {
    const s = status({ themes: { professional: "classic", playful: "shuffle" },
                       characters: [{ name: "__proto__", emoji: "" }, { name: "boss", emoji: "👔" }, { name: "shiba", emoji: "🐕" }] })
    const pool = row(V.panelModel(T, s, now), "pool")
    assert.ok(pool, "the pool row")
    assert.ok(!JSON.stringify(pool).includes("__proto__"), JSON.stringify(pool))
    assert.equal(pool.display, "2 / 2")
  })
})

describe("names every object has, in a parsed status", () => {
  test("never reach the panel as next, excluded, a mode's theme or an emoji", () => {
    for (const bad of ["__proto__", "constructor", "toString"]) {
      // With a strategy, so the Next character and pool rows show.
      for (const s of [status({ next: bad, excluded: [bad], themes: { professional: "classic", playful: "shuffle" } }),
                       status({ themes: { professional: bad, playful: bad } })]) {
        for (const r of rows(V.panelModel(T, s, now))) assert.ok(!JSON.stringify(r).includes(bad), bad + " in row " + r.key)
      }
    }
    assert.equal(V.choiceEmoji("constructor", {}), L.FALLBACK_EMOJI)
  })
})

describe("the panel's controls", () => {
  // docs/contributing/design.md: a table keyed by a closed set has an invariant
  // test. PANEL_CONTROLS is the set; PANEL_ROWS draws each row with one of them, and
  // ROW_BUILDERS has one builder for each.
  test("PANEL_CONTROLS, the controls of PANEL_ROWS and the keys of ROW_BUILDERS are the same set", () => {
    const used = new Set(V.PANEL_ROWS.flatMap((s) => s.rows.map((r) => r.control)))
    assert.deepEqual([...used].sort(), [...V.PANEL_CONTROLS].sort())
    assert.deepEqual(Object.keys(V.ROW_BUILDERS).sort(), [...V.PANEL_CONTROLS].sort())
  })

  test("an unknown control gives no row", () => {
    const ctx = V.panelContext(T, L.demoStatus("basic", { ready: true, holdSeconds: 0, demoStartMs: 1, demoSeconds: 0, demoPanel: null, demoLanguage: "" }))
    assert.equal(V.panelRow(ctx, { key: "x", label: "X", control: "nope" }), null)
    assert.equal(V.panelRow(ctx, { key: "x", label: "X", control: "toString" }), null)
  })
})
