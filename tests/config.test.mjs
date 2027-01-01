// ominous.json, the saved mode and the saved theme choice.
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { L, V, plain } from "./helpers.mjs"

describe("config", () => {
  test("lead time and dim", () => {
    assert.equal(L.normalizeConfig(null).calendars.length, 0)
    assert.equal(L.normalizeConfig({ leadSeconds: -5 }).leadSeconds, 60)
    assert.equal(L.normalizeConfig({ leadSeconds: 300 }).leadSeconds, 300)
    assert.equal(L.normalizeConfig({}).dim, null)
    assert.equal(L.normalizeConfig({ dim: 0.8 }).dim, 0.8)
    assert.equal(L.normalizeConfig({ dim: 0 }).dim, 0)
    assert.equal(L.normalizeConfig({ dim: 2 }).dim, null)
  })

  test("tenseSeconds: default, valid, invalid", () => {
    assert.equal(L.normalizeConfig(null).tenseSeconds, 15)
    assert.equal(L.normalizeConfig({ tenseSeconds: 30 }).tenseSeconds, 30)
    assert.equal(L.normalizeConfig({ tenseSeconds: 0 }).tenseSeconds, 0)
    // null, "" and booleans must not read as 0: that would silently drop the tense phase
    for (const bad of [-3, "soon", 4000, null, "", true, [], {}, NaN])
      assert.equal(L.normalizeConfig({ tenseSeconds: bad }).tenseSeconds, 15, JSON.stringify(bad))
  })

  test("fullTenseIntro: default false, only a boolean", () => {
    assert.equal(L.normalizeConfig(null).fullTenseIntro, false)
    assert.equal(L.normalizeConfig({ fullTenseIntro: true }).fullTenseIntro, true)
    assert.equal(L.normalizeConfig({ fullTenseIntro: false }).fullTenseIntro, false)
    for (const bad of ["yes", 1, "true", null, []])
      assert.equal(L.normalizeConfig({ fullTenseIntro: bad }).fullTenseIntro, false, JSON.stringify(bad))
  })

  test("returnWhenStarted: default false, only a boolean", () => {
    assert.equal(L.normalizeConfig(null).returnWhenStarted, false)
    assert.equal(L.normalizeConfig({ returnWhenStarted: true }).returnWhenStarted, true)
    assert.equal(L.normalizeConfig({ returnWhenStarted: false }).returnWhenStarted, false)
    for (const bad of ["yes", 1, "true", null, []])
      assert.equal(L.normalizeConfig({ returnWhenStarted: bad }).returnWhenStarted, false, JSON.stringify(bad))
  })

  test("mode", () => {
    assert.equal(L.normalizeConfig(null).mode, "playful")
    assert.equal(L.normalizeConfig(null, 1).mode, "professional")
    assert.equal(L.normalizeConfig({ mode: "playful" }, 1).mode, "playful")
    assert.equal(L.normalizeConfig({ mode: "professional" }).mode, "professional")
    assert.equal(L.normalizeConfig({ mode: "PLAYFUL" }, 1).mode, "professional")
    assert.equal(L.normalizeConfig({ mode: 3 }, 1).mode, "professional")
    assert.equal(L.normalizeConfig({ mode: 3 }).mode, "playful")
  })

  test("themes: defaults, choice, and names that are not plain slugs", () => {
    assert.equal(JSON.stringify(L.normalizeConfig(null).themes), '{"professional":"classic","playful":"shuffle"}')
    assert.equal(JSON.stringify(L.normalizeConfig(null, 1).themes), '{"professional":"classic","playful":"marine"}')
    assert.equal(L.normalizeConfig({ themes: { playful: "shiba" } }).themes.playful, "shiba")
    assert.equal(L.normalizeConfig({ themes: { playful: "shiba" } }).themes.professional, "classic")
    for (const bad of ["../x", "a/b", "", "Shiba", "x".repeat(41), 7, null, "a.json", ".."])
      assert.equal(L.normalizeConfig({ themes: { playful: bad, professional: bad } }, 1).themes.playful, "marine", JSON.stringify(bad))
    assert.equal(L.normalizeConfig({ themes: "shiba" }, 1).themes.playful, "marine")
    assert.equal(L.normalizeConfig({ themes: null }).themes.playful, "shuffle")
  })

  test("themes: a strategy for playful only", () => {
    assert.equal(L.normalizeConfig({ themes: { playful: "daily" } }, 1).themes.playful, "daily")
    const r = L.checkConfig({ themes: { professional: "shuffle" } })
    assert.equal(r.config.themes.professional, "classic")
    assert.deepEqual([...r.ignored], ['themes.professional: "shuffle"'])
  })
})

describe("epochs of defaults", () => {

  test("epoch 1 keeps the defaults up to 0.3.5, the rest follows the latest", () => {
    const one = L.defaultsFor(1), latest = L.defaultsFor(L.LATEST_EPOCH)
    assert.equal(one.mode, "professional")
    assert.equal(one.themes.playful, "marine")
    assert.equal(one.themes.professional, "classic")
    assert.equal(latest.mode, "playful")
    assert.equal(latest.themes.playful, "shuffle")
    for (const k of Object.keys(latest)) if (k !== "mode" && k !== "themes") assert.deepEqual(plain(one[k]), plain(latest[k]), k)
  })

  test("an unknown or newer epoch means the latest", () => {
    for (const e of [undefined, 0, -1, 1.5, "1", null, L.LATEST_EPOCH + 1, 99])
      assert.deepEqual(plain(L.defaultsFor(e)), plain(L.DEFAULTS), String(e))
    assert.equal(L.knownEpoch(99), L.LATEST_EPOCH)
    assert.equal(L.knownEpoch(1), 1)
  })

  test("defaultsFor gives a fresh copy", () => {
    const d = L.defaultsFor(1)
    d.themes.playful = "x"
    d.joinHosts.push("x.example")
    assert.equal(L.defaultsFor(1).themes.playful, "marine")
    assert.equal(L.DEFAULTS.joinHosts.includes("x.example"), false)
  })

  test("a value the user set wins over every epoch", () => {
    for (const e of [1, 2]) {
      assert.equal(L.normalizeConfig({ mode: "playful" }, e).mode, "playful")
      assert.equal(L.normalizeConfig({ themes: { playful: "boss" } }, e).themes.playful, "boss")
    }
  })

  test("setKeys lists the keys the file sets and keeps", () => {
    const keys = (raw) => [...L.checkConfig(raw).setKeys].sort()
    assert.deepEqual(keys(null), [])
    assert.deepEqual(keys({ mode: "playful", leadSeconds: 30, dim: null }), ["dim", "leadSeconds", "mode"])
    assert.deepEqual(keys({ mode: "PLAYFUL", leadSeconds: 9999 }), [])
    assert.deepEqual(keys({ themes: { playful: "shiba", professional: "../x" } }), ["themes.playful"])
    assert.deepEqual(keys({ calendars: ["a", {}] }), ["calendars"])
    assert.deepEqual([...L.parseConfig('{"mode": "professional"}', 1).setKeys], ["mode"])
    // Refused whole, by the value itself: the same words as a list's refused entry are not enough.
    assert.deepEqual(keys({ joinHosts: "no host" }), [])
    assert.deepEqual(keys({ joinHosts: ["no host"] }), ["joinHosts"])
  })

  test("the printed config reads back at its own epoch", () => {
    for (const e of [1, 2]) for (const raw of [null, { themes: { playful: "shiba" } }]) {
      const cfg = L.normalizeConfig(raw, e)
      assert.deepEqual(plain(L.parseConfig(L.formatConfig(cfg, []), e).config), plain(cfg))
    }
    assert.match(L.formatConfig(L.normalizeConfig(null, 1), []), /"mode": "professional",/)
    assert.match(L.formatConfig(L.normalizeConfig(null, 1), []), /"themes": \{ "professional": "classic", "playful": "marine" \},$/m)
  })
})

describe("config file", () => {
  test("a missing file is fine, broken JSON gives defaults and an error", () => {
    assert.equal(L.parseConfig("").error, "")
    assert.equal(L.parseConfig(undefined).config.leadSeconds, 60)
    assert.equal(L.parseConfig("{ nope").error, "config parse failed, using defaults")
    assert.equal(L.parseConfig("{ nope").config.leadSeconds, 60)
    assert.equal(L.parseConfig('{"leadSeconds": 90, "mode": "playful"}').config.mode, "playful")
    assert.equal(L.parseConfig("null").config.leadSeconds, 60)
    assert.equal(L.parseConfig("[1,2]").config.calendars.length, 0)
  })
})

describe("config file: comments and trailing commas", () => {
  const strip = (t) => L.stripJsonc(t)
  const parsed = (t) => L.parseConfig(t).config

  test("a plain file reads exactly as before", () => {
    const plain = '{"calendars": ["Work@Example.com"], "leadSeconds": 90, "themes": {"playful": "shiba"}}'
    assert.equal(strip(plain), plain)
    assert.deepEqual(JSON.parse(JSON.stringify(parsed(plain))), JSON.parse(JSON.stringify(L.normalizeConfig(JSON.parse(plain)))))
  })

  test("a commented-out option keeps its default", () => {
    const c = parsed('{\n  "leadSeconds": 120,\n  // "dim": 0.5\n}')
    assert.equal(c.leadSeconds, 120)
    assert.equal(c.dim, null)
  })

  test("a comment after a value, and a comment on the last line without a newline", () => {
    assert.equal(parsed('{"leadSeconds": 30 // half a minute\n}').leadSeconds, 30)
    assert.equal(parsed('{"leadSeconds": 30}\n// the end').leadSeconds, 30)
  })

  test("// inside a string is part of the string", () => {
    assert.equal(strip('{"a": "https://example.com/a//b"}'), '{"a": "https://example.com/a//b"}')
    assert.equal(JSON.parse(strip('{"a": "x // y", // note\n"b": 1}')).a, "x // y")
  })

  test("an escaped quote does not end the string", () => {
    const t = '{"a": "say \\"hi\\" // not a comment", // real comment\n"b": 1}'
    assert.equal(JSON.parse(strip(t)).a, 'say "hi" // not a comment')
    assert.equal(JSON.parse(strip(t)).b, 1)
  })

  test("trailing commas, also nested and before a comment", () => {
    assert.deepEqual(JSON.parse(strip('{"a": [1, 2,], "b": {"c": 1,},}')), { a: [1, 2], b: { c: 1 } })
    assert.deepEqual(JSON.parse(strip('{"a": [1,\n // "x",\n],\n}')), { a: [1] })
    assert.equal(parsed('{"calendars": ["work",],}').calendars[0], "work")
  })

  test("a comma inside a string before a bracket is kept", () => {
    assert.equal(JSON.parse(strip('{"a": "x,]"}')).a, "x,]")
  })

  test("a leading byte order mark is ignored", () => {
    assert.equal(parsed("\uFEFF" + '{"leadSeconds": 45}').leadSeconds, 45)
    assert.equal(L.parseConfig("\uFEFF" + '{"leadSeconds": 45}').error, "")
  })

  test("a file still broken after stripping gives defaults and an error", () => {
    const r = L.parseConfig('{"leadSeconds": 45, // comment\n "dim": }')
    assert.equal(r.error, "config parse failed, using defaults")
    assert.equal(r.config.leadSeconds, 60)
  })
})

describe("allowAiTranslations", () => {
  test("default false, only a true or false; anything else is named", () => {
    assert.equal(L.normalizeConfig(null).allowAiTranslations, false)
    assert.equal(L.normalizeConfig({ allowAiTranslations: true }).allowAiTranslations, true)
    const r = L.checkConfig({ allowAiTranslations: "yes" })
    assert.deepEqual([r.config.allowAiTranslations, r.ignored, r.setKeys], [false, ['allowAiTranslations: "yes"'], []])
  })

  test("only the file sets it: set and reset refuse it as they refuse captions", () => {
    assert.equal(L.OVERRIDE_KEYS.includes("allowAiTranslations"), false)
    const said = (kind, r) => V.replyText(kind, r).replaceAll("allowAiTranslations", "KEY").replaceAll("captions", "KEY")
    assert.equal(L.setCommand("allowAiTranslations true", {}).kind, L.setCommand("captions {}", {}).kind)
    assert.equal(said("set", L.setCommand("allowAiTranslations true", {})), said("set", L.setCommand("captions {}", {})))
    assert.equal(said("reset", L.resetCommand("allowAiTranslations", {})), said("reset", L.resetCommand("captions", {})))
  })
})

describe("captions", () => {
  const read = (captions) => { const r = L.parseConfig(JSON.stringify({ captions })); return { captions: plain(r.config.captions), ignored: r.ignored, setKeys: r.setKeys } }
  const late = { marine: { angry: "You are late!" } }

  test("one phase", () => {
    assert.deepEqual(read(late), { captions: late, ignored: [], setKeys: ["captions"] })
  })

  test("an empty line is kept: it means no line", () => {
    assert.deepEqual(read({ shiba: { relaxed: "" } }).captions, { shiba: { relaxed: "" } })
  })

  test("a phase that does not exist is named, the others stay", () => {
    assert.deepEqual(read({ marine: { furious: "x", angry: "You are late!" } }), { captions: late, ignored: ['captions.marine.furious: "x"'], setKeys: ["captions"] })
  })

  test("a line that is not text, and a strategy's name", () => {
    assert.deepEqual(read({ marine: { angry: 5 }, shuffle: { angry: "x" } }).ignored, ["captions.marine.angry: 5", 'captions.shuffle: {"angry":"x"}'])
    assert.deepEqual(read({ marine: { angry: null, tense: ["x"] } }).ignored, ["captions.marine.angry: null", 'captions.marine.tense: ["x"]'])
  })

  test("not a list of lines", () => {
    for (const v of [[], "x", 5, null]) assert.deepEqual(read(v), { captions: {}, ignored: ["captions: " + JSON.stringify(v)], setKeys: [] })
    assert.deepEqual(read({ marine: "You are late!" }), { captions: {}, ignored: ['captions.marine: "You are late!"'], setKeys: ["captions"] })
  })

  test("a name every object has, or one that is no theme name, is refused and escaped", () => {
    const r = L.parseConfig('{"captions": {"__proto__": {"angry": "x"}, "constructor": {"angry": "x"}, "a\\nb": {"angry": "x"}, "marine": {"__proto__": "x"}}}')
    assert.deepEqual(plain(r.config.captions), {})
    assert.equal(r.config.captions.angry, undefined)
    assert.deepEqual(r.ignoredKeys, ["captions.__proto__", "captions.constructor", 'captions."a\\nb"', "captions.marine.__proto__"])
  })

  test("a line is cleaned and cut as a theme's caption is", () => {
    for (const line of ["x".repeat(200), "a\u202eb\nc", "  hi  "]) {
      const inTheme = L.normalizeTheme({ phases: { angry: { caption: line } } }).phases.angry.caption
      assert.equal(read({ marine: { angry: line } }).captions.marine.angry, inTheme)
    }
    assert.equal(read({ marine: { angry: "x".repeat(200) } }).captions.marine.angry.length, 80)
    assert.equal(read({ marine: { angry: "a\u202eb\nc" } }).captions.marine.angry, "a b c")
  })

  test("64 names at most, in the order of the file", () => {
    const names = Array.from({ length: L.MAX_STATE_NAMES + 1 }, (_, i) => "t" + i)
    const r = read(Object.fromEntries(names.map((n) => [n, { angry: "x" }])))
    assert.deepEqual(Object.keys(r.captions), names.slice(0, 64))
    assert.deepEqual(r.ignored, ['captions.t64: {"angry":"x"}'])
  })

  test("only the file sets it: set and reset refuse it, and the defaults never change it", () => {
    assert.equal(L.OVERRIDE_KEYS.includes("captions"), false)
    assert.equal(L.setCommand("captions {}", {}, L.normalizeConfig({})).kind, L.setCommand("joinHosts []", {}, L.normalizeConfig({})).kind)
    assert.equal(L.resetCommand("captions", {}).kind, L.resetCommand("joinHosts", {}).kind)
    for (const e of [1, 2]) assert.deepEqual(plain(L.defaultsFor(e).captions), {})
  })
})

describe("config file: unknown keys", () => {
  test("a misspelt key is listed, sorted, and ignored", () => {
    const r = L.parseConfig('{"leadsecond": 30, "calendar": [], "leadSeconds": 90}')
    assert.deepEqual([...r.unknownKeys], ["calendar", "leadsecond"])
    assert.equal(r.config.leadSeconds, 90)
  })

  test("$schema is not reported", () => {
    assert.deepEqual([...L.parseConfig('{"$schema": "https://example.com/s.json", "mode": "playful"}').unknownKeys], [])
  })

  test("a clean, empty, broken or non-object file has none", () => {
    assert.deepEqual([...L.parseConfig('{"mode": "playful"}').unknownKeys], [])
    assert.deepEqual([...L.parseConfig("").unknownKeys], [])
    assert.deepEqual([...L.parseConfig("{ nope").unknownKeys], [])
    assert.deepEqual([...L.parseConfig("[1,2]").unknownKeys], [])
  })

  test("keys inside themes are not reported", () => {
    assert.deepEqual([...L.parseConfig('{"themes": {"playful": "shiba", "other": "x"}}').unknownKeys], [])
  })
})

describe("the config declaration", () => {

  test("DEFAULTS come from CONFIG_FIELDS, one entry per key, none missing", () => {
    const keys = [...L.CONFIG_FIELDS].map((f) => f.key)
    assert.equal(new Set(keys).size, keys.length)
    assert.deepEqual([...keys].sort(), Object.keys(L.DEFAULTS).sort())
    for (const f of L.CONFIG_FIELDS) assert.deepEqual(plain(L.DEFAULTS[f.key]), plain(f.default))
  })

  test("every field has a one-line description and a schema with a type or an enum", () => {
    for (const f of L.CONFIG_FIELDS) {
      assert.match(f.description, /^[^\n]{10,160}$/, f.key + " description")
      assert.ok(f.schema.type || f.schema.enum, f.key + " schema")
    }
  })

  test("normalizeConfig accepts every default unchanged", () => {
    const raw = {}
    for (const f of L.CONFIG_FIELDS) raw[f.key] = plain(f.default)
    assert.deepEqual(plain(L.normalizeConfig(raw)), plain(L.normalizeConfig(null)))
    assert.deepEqual(plain(L.normalizeConfig(null)), plain(L.DEFAULTS))
  })
})

describe("the printed config", () => {
  const keysIn = (text) => [...text.matchAll(/^  "([^"]+)":/gm)].map((m) => m[1])

  test("lists every key in order, each under its description, after $schema", () => {
    const out = L.formatConfig(L.normalizeConfig(null), [])
    assert.deepEqual(keysIn(out), ["$schema", ...[...L.CONFIG_FIELDS].map((f) => f.key)])
    for (const f of L.CONFIG_FIELDS) assert.ok(out.includes("  // " + f.description + "\n  \"" + f.key + "\":"), f.key)
  })

  test("holds the user's values and the defaults elsewhere", () => {
    const out = L.formatConfig(L.normalizeConfig({ leadSeconds: 90, calendars: ["Work@Example.com"] }), [])
    assert.match(out, /"leadSeconds": 90,/)
    assert.match(out, /"calendars": \["work@example.com"\],/)
    assert.match(out, /"tenseSeconds": 15,/)
    assert.match(out, /"dim": null,/)
  })

  test("reads back to the same config, comments and all", () => {
    for (const raw of [null, { leadSeconds: 90, dim: 0.5, mode: "playful", onlyWithLink: true, returnWhenStarted: true,
                              calendars: ["a", "b"], themes: { playful: "shiba" } },
                              { joinHosts: [] }, { joinHosts: ["meet.acme.example", "zoom.us"] }]) {
      const cfg = L.normalizeConfig(raw)
      const r = L.parseConfig(L.formatConfig(cfg, []))
      assert.equal(r.error, "")
      assert.deepEqual([...r.unknownKeys], [])
      assert.deepEqual(plain(r.config), plain(cfg))
    }
  })

  test("optional values are commented out in their list, and not repeated when active", () => {
    const out = L.formatConfig(L.normalizeConfig(null), [])
    const list = out.slice(out.indexOf('"joinHosts": ['), out.indexOf("]", out.indexOf('"joinHosts": [')))
    for (const h of L.DEFAULTS.joinHosts) assert.ok(list.includes(`\n    "${h}",`), h)
    const optional = [...L.CONFIG_FIELDS].find((f) => f.key === "joinHosts").optional
    assert.ok(optional.length > 0)
    for (const h of optional) assert.ok(list.includes(`\n    // "${h}",`), h)
    const on = L.formatConfig(L.normalizeConfig({ joinHosts: ["zoom.us", optional[0]] }), [])
    assert.ok(on.includes(`\n    "${optional[0]}",`))
    assert.ok(!on.includes(`// "${optional[0]}"`))
    assert.ok(on.includes(`// "${optional[1]}"`))
  })

  test("removing // in front of an optional host recognizes it as well", () => {
    const out = L.formatConfig(L.normalizeConfig(null), [])
    const host = [...L.CONFIG_FIELDS].find((f) => f.key === "joinHosts").optional[0]
    assert.ok(!L.parseConfig(out).config.joinHosts.includes(host))
    const edited = L.parseConfig(out.replace(`// "${host}"`, `"${host}"`)).config
    assert.deepEqual([...edited.joinHosts], [...L.DEFAULTS.joinHosts, host])
  })

  test("names unknown keys in the header, only when there are some", () => {
    assert.doesNotMatch(L.formatConfig(L.normalizeConfig(null), []), /nknown/)
    const out = L.formatConfig(L.normalizeConfig(null), ["joinhost", "leadsecond"])
    assert.match(out.split("\n{")[0], /^\/\/ .*nknown keys.*: "joinhost", "leadsecond"$/m)
  })

  test("says that the card's saved mode and theme are kept apart", () => {
    assert.match(L.formatConfig(L.normalizeConfig(null), []).split("\n{")[0], /state/)
  })

  test("is valid with no trailing comma after the last key", () => {
    const out = L.formatConfig(L.normalizeConfig(null), [])
    assert.doesNotMatch(out, /,\s*\n}\s*$/)
  })
})

describe("the config schema", () => {
  const schema = plain(L.configSchema())

  // The few constraints the schema uses, checked by hand: no validator without a dependency.
  const satisfies = (v, sc) => {
    if (sc.enum) return sc.enum.some((e) => JSON.stringify(e) === JSON.stringify(v))
    const types = [].concat(sc.type)
    const t = v === null ? "null" : Array.isArray(v) ? "array" : Number.isInteger(v) ? "integer" : typeof v
    if (!types.some((x) => x === t || (x === "number" && t === "integer"))) return false
    if (typeof v === "number") return (sc.minimum === undefined || v >= sc.minimum) && (sc.maximum === undefined || v <= sc.maximum)
    if (t === "array") return v.every((e) => !sc.items || satisfies(e, sc.items))
    if (t === "object")
      return Object.keys(v).every((k) => {
        const inner = sc.properties && sc.properties[k] || sc.additionalProperties
        return inner && (!sc.propertyNames || satisfies(k, { type: "string", ...sc.propertyNames })) && satisfies(v[k], inner)
      })
    if (typeof v === "string" && sc.pattern) return new RegExp(sc.pattern).test(v)
    return true
  }

  test("is a JSON Schema object that allows unknown keys and $schema", () => {
    assert.equal(schema.$schema, "https://json-schema.org/draft/2020-12/schema")
    assert.equal(schema.type, "object")
    assert.equal(schema.additionalProperties, true)
    assert.equal(schema.properties.$schema.type, "string")
  })

  test("has one property per field, with its default and description", () => {
    assert.deepEqual(Object.keys(schema.properties).filter((k) => k !== "$schema"), [...L.CONFIG_FIELDS].map((f) => f.key))
    for (const f of L.CONFIG_FIELDS) {
      assert.deepEqual(schema.properties[f.key].default, plain(f.default), f.key)
      assert.equal(schema.properties[f.key].description, f.description, f.key)
    }
  })

  test("a list field with optional values offers them as examples", () => {
    assert.deepEqual(schema.properties.joinHosts.examples, plain([...L.CONFIG_FIELDS].find((f) => f.key === "joinHosts").optional))
    assert.equal(schema.properties.leadSeconds.examples, undefined)
  })

  test("every default satisfies its own constraints", () => {
    for (const f of L.CONFIG_FIELDS) assert.ok(satisfies(plain(f.default), schema.properties[f.key]), f.key)
  })

  test("a value that normalizeConfig would reject does not satisfy the schema", () => {
    const p = schema.properties
    assert.ok(!satisfies("x", p.leadSeconds))
    assert.ok(!satisfies(4000, p.leadSeconds))
    assert.ok(!satisfies(-1, p.tenseSeconds))
    assert.ok(!satisfies(2, p.dim))
    assert.ok(satisfies(null, p.dim))
    assert.ok(!satisfies("loud", p.mode))
    assert.ok(!satisfies({ playful: "Bad Name" }, p.themes))
    assert.ok(!satisfies({ other: "x" }, p.themes))
    assert.ok(!satisfies("yes", p.onlyWithLink))
    assert.ok(satisfies({ marine: { angry: "You are late!" } }, p.captions))
    for (const v of [{ marine: { furious: "x" } }, { marine: { angry: 5 } }, { marine: "x" }, { "Bad Name": { angry: "x" } }]) assert.ok(!satisfies(v, p.captions))
  })
})

describe("saved mode", () => {
  const playful = L.normalizeConfig({ mode: "playful" })
  const dflt = L.normalizeConfig(null, 1)

  test("a valid saved mode wins", () => {
    assert.equal(L.resolveMode('{"mode":"professional"}', playful), "professional")
    assert.equal(L.resolveMode({ mode: "playful" }, dflt), "playful")
  })

  test("missing, garbage or unknown falls back to the config", () => {
    assert.equal(L.resolveMode("", playful), "playful")
    assert.equal(L.resolveMode("not json{", playful), "playful")
    assert.equal(L.resolveMode('{"mode":"loud"}', playful), "playful")
    assert.equal(L.resolveMode("null", dflt), "professional")
    assert.equal(L.resolveMode(undefined, dflt), "professional")
  })
})

describe("a config file of only comments", () => {
  test("reads like an empty file: defaults, no error", () => {
    for (const text of ["// nothing yet\n", "\n\n", "   \t\n", "// a\n// b\n\n", "\uFEFF// only a mark and a comment\n"]) {
      const r = L.parseConfig(text)
      assert.equal(r.error, "", JSON.stringify(text))
      assert.equal(r.config.leadSeconds, 60)
      assert.deepEqual([...r.unknownKeys], [])
      assert.deepEqual([...r.ignored], [])
    }
    assert.equal(L.parseConfig("// still {broken").error, "")
    assert.equal(L.parseConfig("{ nope").error, "config parse failed, using defaults")
  })
})

describe("quoted values in comments and logs", () => {
  test("one printable-ASCII line, escaped, cut at 40", () => {
    assert.equal(L.quoted("a"), '"a"')
    assert.equal(L.quoted(9999), "9999")
    assert.equal(L.quoted(null), "null")
    assert.equal(L.quoted(undefined), "undefined")
    for (const v of ["a\nb", "a\rb", "a\u2028b", "a\u202eb", "a\u0000b", "\u00e9"])
      assert.match(L.quoted(v), /^[\x20-\x7e]*$/, JSON.stringify(v))
    assert.equal(L.quoted("a\nb"), '"a\\nb"')
    assert.equal(L.quoted("a\u2028b"), '"a\\u2028b"')
    const cut = L.quoted("a\u00e9".repeat(30))
    assert.ok(cut.endsWith("\u2026") && !/\\u?[0-9a-f]{0,3}\u2026$/.test(cut) && cut.length <= 40, cut)
    assert.equal(L.quoted("x".repeat(100)).length, 40)
    const slash = L.quoted("a".repeat(36) + "\\\\x")
    assert.ok(!/(^|[^\\])(\\\\)*\\\u2026$/.test(slash), slash)
    assert.ok(L.quoted("x".repeat(100)).endsWith("\u2026"))
  })

  test("an unknown key with a line break stays on its comment line, and the output reads back", () => {
    const r = L.parseConfig('{ "a\\nb": 1, "x\\u202ey": 2, "leadSeconds": 90 }')
    assert.deepEqual([...r.unknownKeys], ["a\nb", "x\u202ey"])
    const out = L.formatConfig(r.config, r.unknownKeys, r.ignored)
    const header = out.split("\n{")[0]
    assert.ok(header.split("\n").every((l) => l.startsWith("//")), "every header line is a comment")
    assert.match(header, /"a\\nb", "x\\u202ey"/)
    const back = L.parseConfig(out)
    assert.equal(back.error, "")
    assert.equal(back.config.leadSeconds, 90)
  })
})

describe("values the config ignores", () => {
  const ignoredOf = (raw) => [...L.parseConfig(JSON.stringify(raw)).ignored]

  test("one entry per refused value, naming the key and the value", () => {
    assert.deepEqual(ignoredOf({ leadSeconds: 9999 }), ["leadSeconds: 9999"])
    assert.deepEqual(ignoredOf({ tenseSeconds: "soon" }), ['tenseSeconds: "soon"'])
    assert.deepEqual(ignoredOf({ dim: 2 }), ["dim: 2"])
    assert.deepEqual(ignoredOf({ mode: "loud" }), ['mode: "loud"'])
    assert.deepEqual(ignoredOf({ onlyWithLink: "true" }), ['onlyWithLink: "true"'])
    assert.deepEqual(ignoredOf({ fullTenseIntro: "yes" }), ['fullTenseIntro: "yes"'])
    assert.deepEqual(ignoredOf({ fullTenseIntro: 1 }), ["fullTenseIntro: 1"])
    assert.deepEqual(ignoredOf({ returnWhenStarted: "yes" }), ['returnWhenStarted: "yes"'])
    assert.deepEqual(ignoredOf({ calendars: "work" }), ['calendars: "work"'])
    assert.deepEqual(ignoredOf({ themes: "shiba" }), ['themes: "shiba"'])
    assert.deepEqual(ignoredOf({ themes: { playful: "../x", professional: "classic" } }), ['themes.playful: "../x"'])
    assert.deepEqual(ignoredOf({ joinHosts: "zoom.us" }), ['joinHosts: "zoom.us"'])
    assert.deepEqual(ignoredOf({ themes: { Playful: "boss", profesional: "classic" } }), ['themes.Playful: "boss"', 'themes.profesional: "classic"'])
    // A key name from the file is escaped: the config output must read back.
    const p = L.parseConfig('{"themes": {"a\\nb": "x"}, "leadSeconds": 30}')
    assert.deepEqual([...p.ignored], ['themes."a\\nb": "x"'])
    const back = L.parseConfig(L.formatConfig(p.config, p.unknownKeys, p.ignored))
    assert.equal(back.error, "")
    assert.equal(back.config.leadSeconds, 30)
  })

  test("a bad list entry is named, the good ones stay", () => {
    const r = L.parseConfig('{ "joinHosts": ["https://zoom.us/", "Zoom.US", "meet.acme.example:8443", 5] }')
    assert.deepEqual([...r.config.joinHosts], ["zoom.us"])
    assert.deepEqual([...r.ignored], ['joinHosts: "https://zoom.us/"', 'joinHosts: "meet.acme.example:8443"', "joinHosts: 5"])
    assert.deepEqual(ignoredOf({ calendars: ["Work", "", 3] }), ['calendars: ""'])
  })

  test("a calendar entry that is not a string or a number is ignored and cannot throw", () => {
    const r = L.parseConfig('{ "calendars": [{ "toString": null }, ["x"], null, true, 7, "Work"] }')
    assert.deepEqual([...r.config.calendars], ["7", "work"])
    assert.equal(r.ignored.length, 4)
  })

  test("null, a boolean and an empty string no longer read as 0", () => {
    for (const bad of [null, "", true]) {
      assert.equal(L.normalizeConfig({ leadSeconds: bad }).leadSeconds, 60, JSON.stringify(bad))
      assert.equal(ignoredOf({ leadSeconds: bad }).length, 1, JSON.stringify(bad))
    }
    assert.equal(L.normalizeConfig({ dim: true }).dim, null)
    assert.deepEqual(ignoredOf({ dim: null }), [])
  })

  test("values that are normalized, not refused, are not reported", () => {
    assert.deepEqual(ignoredOf({ leadSeconds: 90.4, calendars: ["Work@Example.com"], dim: "0.5", joinHosts: ["Zoom.US", "zoom.us"],
                                tenseSeconds: "20", onlyWithLink: false, mode: "playful", themes: { playful: "shiba" } }), [])
    assert.equal(L.normalizeConfig({ leadSeconds: 90.4 }).leadSeconds, 90)
  })

  test("a file that is no object is reported, and so is a list for themes", () => {
    for (const [text, entry] of [["[]", "file: []"], ["5", "file: 5"], ['"x"', 'file: "x"'], ['{"a":1}'.replace('{"a":1}', "{ \"themes\": [] }"), "themes: []"]]) {
      const r = L.parseConfig(text)
      assert.deepEqual([...r.ignored], [entry], text)
      assert.equal(r.config.leadSeconds, 60)
      assert.equal(r.error, "")
    }
    assert.deepEqual([...L.parseConfig("null").ignored], ["file: null"])
    assert.deepEqual([...L.parseConfig("{ nope").ignored], [])
  })

  test("a clean file, an empty file and broken JSON report none", () => {
    assert.deepEqual(ignoredOf({}), [])
    assert.deepEqual([...L.parseConfig("").ignored], [])
    assert.deepEqual([...L.parseConfig("{ nope").ignored], [])
    assert.deepEqual([...L.parseConfig(L.formatConfig(L.normalizeConfig(null), [], [])).ignored], [])
  })

  test("the printed config names them at the top and still reads back", () => {
    const r = L.parseConfig('{ "leadSeconds": 9999, "joinHosts": ["https://zoom.us/", "meet.acme.example"] }')
    const out = L.formatConfig(r.config, r.unknownKeys, r.ignored)
    const header = out.split("\n{")[0]
    assert.match(header, /^\/\/ .*ignored.*leadSeconds: 9999; joinHosts: "https:\/\/zoom\.us\/"$/m)
    assert.match(out, /"leadSeconds": 60,/)
    const back = L.parseConfig(out)
    assert.deepEqual([...back.ignored], [])
    assert.deepEqual(JSON.parse(JSON.stringify(back.config)), JSON.parse(JSON.stringify(r.config)))
  })
})

describe("overrides.json: settings saved from the panel", () => {
  const file = L.normalizeConfig({ leadSeconds: 120, tenseSeconds: 20, dim: 0.4 })

  test("a panel value wins over the file; other keys keep the file's", () => {
    const o = L.parseOverrides('{"leadSeconds": 30}')
    assert.deepEqual(plain(o), { values: { leadSeconds: 30 }, ignored: [], ignoredKeys: [] })
    const eff = L.withOverrides(file, o.values)
    assert.equal(eff.leadSeconds, 30)
    assert.equal(eff.tenseSeconds, 20)
    assert.equal(file.leadSeconds, 120, "the file layer is unchanged")
  })

  test("dim null is a value of its own: the theme's veil over the file's", () => {
    const o = L.parseOverrides('{"dim": null}')
    assert.ok(Object.prototype.hasOwnProperty.call(o.values, "dim"))
    assert.equal(L.withOverrides(file, o.values).dim, null)
    assert.equal(L.withOverrides(file, {}).dim, 0.4)
  })

  test("a refused value is listed and the key falls through", () => {
    const o = L.parseOverrides('{"leadSeconds": 9999, "tenseSeconds": 25}')
    assert.deepEqual(plain(o.values), { tenseSeconds: 25 })
    assert.deepEqual([...o.ignored], ["leadSeconds: 9999"])
    assert.equal(L.withOverrides(file, o.values).leadSeconds, 120)
  })

  test("keys the panel does not set, and odd names, are listed, never obeyed", () => {
    const o = L.parseOverrides('{"joinHosts": ["x.example"], "mode": "playful", "__proto__": 1, "a\\nb": 2}')
    assert.deepEqual(plain(o.values), {})
    assert.equal(o.ignored.length, 4)
    assert.ok(o.ignored.includes('joinHosts: ["x.example"]'), "the whole list is never set from the panel")
    assert.ok(o.ignored.every((l) => !l.includes("\n")), "one line each")
    assert.deepEqual(plain(L.withOverrides(file, o.values).joinHosts), plain(file.joinHosts))
    assert.equal({}.polluted, undefined)
  })

  test("broken JSON, a non-object and a huge file are ignored whole", () => {
    for (const text of ["{", "[]", "5", "null", '"x"', "{" + " ".repeat(70000) + "}"]) {
      const o = L.parseOverrides(text)
      assert.deepEqual(plain(o.values), {}, text.slice(0, 10))
      assert.equal(o.ignored.length, 1, text.slice(0, 10))
      assert.match(o.ignored[0], /^file: /)
    }
    assert.deepEqual(plain(L.parseOverrides("")), { values: {}, ignored: [], ignoredKeys: [] })
  })

  test("overridesText keeps the panel's key order and reads back", () => {
    const t = L.overridesText({ dim: null, leadSeconds: 30 })
    assert.equal(t, '{"leadSeconds":30,"dim":null}\n')
    assert.deepEqual(plain(L.parseOverrides(t).values), { leadSeconds: 30, dim: null })
  })

  test("set: each value type, and the theme's veil", () => {
    assert.deepEqual(plain(L.setCommand("tenseSeconds 20", {}).values), { tenseSeconds: 20 })
    assert.deepEqual(plain(L.setCommand("onlyWithLink true", {}).values), { onlyWithLink: true })
    assert.deepEqual(plain(L.setCommand("fullTenseIntro false", {}).values), { fullTenseIntro: false })
    assert.deepEqual(plain(L.setCommand("dim 0.7", {}).values), { dim: 0.7 })
    assert.deepEqual(plain(L.setCommand("dim theme", {}).values), { dim: null })
    const r = L.setCommand("leadSeconds 90", { dim: null })
    assert.equal(r.ok, true)
    assert.deepEqual(plain(r.values), { dim: null, leadSeconds: 90 })
    assert.match(V.replyText("set", r), /leadSeconds 90/)
    assert.match(V.replyText("set", r), /next alert/)
  })

  test("set: a value equal to the file's or the default drops the panel value", () => {
    const file = L.normalizeConfig({ dim: 0.6 })
    const back = L.setCommand("dim 0.6", { dim: 0.3, leadSeconds: 90 }, file)
    assert.equal(back.ok, true)
    assert.deepEqual(plain(back.values), { leadSeconds: 90 })
    assert.match(V.replyText("set", back), /nothing kept from the panel/)
    // The theme's veil differs from the file's 0.6, so it is kept.
    assert.deepEqual(plain(L.setCommand("dim theme", {}, file).values), { dim: null })
    // With no dim in the file, the theme's veil is the default: nothing to keep.
    assert.deepEqual(plain(L.setCommand("dim theme", { dim: 0.4 }, L.normalizeConfig({})).values), {})
    assert.deepEqual(plain(L.setCommand("leadSeconds 60", {}, L.normalizeConfig({})).values), {})
  })

  test("set: refused values and keys save nothing and say why", () => {
    for (const spec of ["leadSeconds soon", "leadSeconds 9999", "dim 2", "onlyWithLink yes", "joinHosts []", "mode playful", "leadSeconds", "", "leadSeconds 1 2",
                        'joinHostsAdd ["not a host"]', 'joinServicesRemove ["Skype"]', "joinHostsAdd [", "calendars work"]) {
      const r = L.setCommand(spec, { tenseSeconds: 20 })
      assert.equal(r.ok, false, spec)
      assert.equal(r.values, undefined, spec)
      assert.ok(V.replyText("set", r).length > 0, spec)
    }
    assert.match(V.replyText("set", L.setCommand("joinHosts []", {})), /unknown key "joinHosts"/)
    assert.match(V.replyText("set", L.setCommand("leadSeconds soon", {})), /leadSeconds: "soon" refused/)
  })

  test("reset drops one key; an unset key changes nothing", () => {
    const r = L.resetCommand("leadSeconds", { leadSeconds: 30, dim: null })
    assert.equal(r.ok, true)
    assert.deepEqual(plain(r.values), { dim: null })
    const none = L.resetCommand("tenseSeconds", { leadSeconds: 30 })
    assert.equal(none.ok, true)
    assert.equal(none.values, undefined)
    assert.match(V.replyText("reset", none), /was not set from the panel/)
    assert.equal(L.resetCommand("joinHosts", {}).ok, false)
  })

  test("set: lists as JSON arrays, names with spaces, and each entry checked", () => {
    const r = L.setCommand('joinServicesRemove ["Proton Meet", "Zoom"]', {})
    assert.equal(r.ok, true)
    assert.deepEqual(plain(r.values), { joinServicesRemove: ["Proton Meet", "Zoom"] })
    assert.deepEqual(plain(L.setCommand('joinHostsAdd ["Acme.Example."]', {}).values), { joinHostsAdd: ["acme.example"] })
    assert.deepEqual(plain(L.setCommand('calendars ["Work", "Team"]', {}).values), { calendars: ["work", "team"] })
    // The empty list is the default: nothing kept.
    assert.deepEqual(plain(L.setCommand("calendars []", { calendars: ["work"] }, L.normalizeConfig({})).values), {})
    const many = JSON.stringify(Array.from({ length: 65 }, (_, i) => "h" + i + ".example"))
    assert.equal(L.setCommand("joinHostsAdd " + many, {}).ok, false, "more than 64 entries")
  })

  test("the size cap holds the longest lists the panel can save", () => {
    const hosts = Array.from({ length: 64 }, (_, i) => "a".repeat(60) + i + ".example")
    const cals = Array.from({ length: 64 }, (_, i) => "c".repeat(80) + i)
    const values = { onlyWithLink: true, leadSeconds: 3600, tenseSeconds: 3600, fullTenseIntro: true, dim: 0.55,
                     returnWhenStarted: true, calendars: cals, joinServicesRemove: L.JOIN_SERVICE_NAMES,
                     joinHostsAdd: hosts, joinHostsRemove: hosts }
    const text = L.overridesText(values)
    assert.ok(text.length < L.MAX_OVERRIDES_CHARS, text.length + " characters")
    assert.equal(L.parseOverrides(text).ignored.length, 0)
  })

  test("mode: accepted and refused", () => {
    assert.deepEqual(plain(L.modeCommand("playful")), { kind: "set", mode: "playful" })
    assert.deepEqual(plain(L.modeCommand(" professional ")), { kind: "set", mode: "professional" })
    const bad = L.modeCommand("loud")
    assert.equal(bad.mode, "")
    assert.match(V.replyText("mode", bad), /professional.*playful/)
  })

  test("sources name the panel, a saved choice, the file or the default", () => {
    const s = L.configSources(["tenseSeconds", "themes.professional"], { leadSeconds: 30 }, true, { playful: "shiba" })
    assert.equal(s.leadSeconds, "panel")
    assert.equal(s.tenseSeconds, "ominous.json")
    assert.equal(s.dim, "default")
    assert.equal(s.mode, "saved")
    assert.equal(s["themes.playful"], "saved")
    assert.equal(s["themes.professional"], "ominous.json")
    assert.equal(s.themes, undefined)
  })

  // The order panel, saved, ominous.json, default is written once in configSources; resolveMode,
  // resolveThemes and withOverrides apply it to values. For every key and every mix of layers,
  // the layer configSources names must hold the value inUseConfig uses.
  test("the source named is the layer whose value is used", () => {
    // Per key, values other than the default first; the layers present take them in order, so
    // they always differ from each other, and a single layer differs from the default.
    const pool = {
      calendars: [["work"], ["home"]], onlyWithLink: [true, false], joinHosts: [["zoom.us"], ["meet.google.com"]],
      joinServicesRemove: [["Zoom"], ["Teams"]], joinHostsAdd: [["doxy.me"], ["tuple.app"]],
      joinHostsRemove: [["zoom.com"], ["webex.com"]], leadSeconds: [90, 120], tenseSeconds: [5, 25],
      fullTenseIntro: [true, false], dim: [0.4, 0.7], returnWhenStarted: [true, false],
      mode: ["professional", "playful"], "themes.professional": ["boss", "shiba"], "themes.playful": ["boss", "marine"],
      captions: [{ marine: { angry: "x" } }, { boss: { angry: "x" } }], allowAiTranslations: [true, false],
    }
    const keys = Object.keys(L.DEFAULTS).flatMap((k) => k === "themes" ? ["themes.professional", "themes.playful"] : [k])
    assert.deepEqual(Object.keys(pool).sort(), [...keys].sort())
    const valueOf = (c, key) => key.startsWith("themes.") ? c.themes[key.slice(7)] : c[key]
    for (const key of keys) {
      const mode = key.startsWith("themes.") ? key.slice(7) : ""
      const layers = [...(L.OVERRIDE_KEYS.includes(key) ? ["panel"] : []), ...(key === "mode" || mode ? ["saved"] : []), "ominous.json"]
      for (let mask = 0; mask < 1 << layers.length; mask++) {
        const present = layers.filter((_, i) => mask & (1 << i))
        const v = Object.fromEntries(present.map((l, i) => [l, pool[key][i]]))
        const file = mode ? { themes: { [mode]: v["ominous.json"] } } : { [key]: v["ominous.json"] }
        const checked = L.checkConfig("ominous.json" in v ? file : {})
        const values = "panel" in v ? { [key]: v.panel } : {}
        const state = key === "mode" && "saved" in v ? { mode: v.saved } : {}
        const themes = mode && "saved" in v ? { [mode]: v.saved } : {}
        const source = L.configSources(checked.setKeys, values, !!state.mode, L.parseThemeOverrides(themes))[key]
        const expected = source === "default" ? valueOf(L.DEFAULTS, key) : v[source]
        const inUse = valueOf(L.inUseConfig(checked.config, values, state, themes), key)
        assert.deepEqual(plain(inUse), plain(expected), `${key} with ${present.join(", ") || "nothing"}: ${source}`)
      }
    }
  })
})

describe("config printed with values from the panel", () => {
  const r = L.parseConfig('{ "leadSeconds": 120 }')

  test("the file's value stays; a comment names the panel's and how to reset it", () => {
    const text = L.formatConfig(r.config, [], [], { leadSeconds: 30, dim: null })
    assert.match(text, /\/\/ Set from the bar panel/)
    assert.match(text, /\/\/   leadSeconds: 30  \(back to this file: omarchy-shell ominous reset "leadSeconds"\)/)
    assert.match(text, /\/\/   dim: theme /)
    assert.match(text, /"leadSeconds": 120,/)
    const back = L.parseConfig(text)
    assert.equal(back.error, "")
    assert.deepEqual(JSON.parse(JSON.stringify(back.config)), JSON.parse(JSON.stringify(r.config)))
  })

  test("nothing from the panel: the same output as before", () => {
    assert.equal(L.formatConfig(r.config, [], [], {}), L.formatConfig(r.config, [], []))
  })
})

describe("join hosts by difference", () => {
  const hosts = (raw) => plain(L.resolveJoinHosts(L.normalizeConfig(raw)))

  test("no keys: the default list", () => {
    assert.deepEqual(hosts({}), plain(L.DEFAULT_JOIN_HOSTS))
  })

  test("a removed service takes all its hosts, the others stay", () => {
    const h = hosts({ joinServicesRemove: ["Zoom"] })
    for (const z of ["zoom.us", "zoom.com", "zoomgov.com"]) assert.ok(!h.includes(z), z)
    assert.equal(h.length, L.DEFAULT_JOIN_HOSTS.length - 3)
  })

  test("a single host removed, and one added", () => {
    const h = hosts({ joinHostsRemove: ["zoomgov.com"], joinHostsAdd: ["acme.example"] })
    assert.ok(!h.includes("zoomgov.com"))
    assert.ok(h.includes("zoom.us"))
    assert.ok(h.includes("acme.example"))
  })

  test("joinHosts in the file is the base the differences apply to", () => {
    assert.deepEqual(hosts({ joinHosts: ["meet.google.com", "own.example"], joinHostsRemove: ["own.example"] }), ["meet.google.com"])
  })

  test("unknown service names and bad hosts are refused and named", () => {
    const r = L.parseConfig('{"joinServicesRemove": ["Skype", "Zoom"], "joinHostsAdd": ["no host"]}')
    assert.deepEqual(plain(r.config.joinServicesRemove), ["Zoom"])
    assert.ok(r.ignored.includes('joinServicesRemove: "Skype"'))
    assert.ok(r.ignored.includes('joinHostsAdd: "no host"'))
  })

  test("the card gets the hosts in use", () => {
    const cfg = L.normalizeConfig({ joinServicesRemove: ["Webex"] })
    const look = L.look(cfg, "playful", { professional: {}, playful: {} })
    assert.ok(!look.joinHosts.includes("webex.com"))
  })

  test("a difference set from the panel applies over the file", () => {
    const eff = L.withOverrides(L.normalizeConfig({}), { joinServicesRemove: ["Teams"] })
    assert.ok(!L.resolveJoinHosts(eff).includes("teams.microsoft.com"))
  })
})

describe("review caps", () => {
  test("set refuses an argument or a result past the file cap, and a host past 253 characters", () => {
    assert.equal(L.setCommand("joinHostsAdd " + " ".repeat(L.MAX_OVERRIDES_CHARS) + "[]", {}).ok, false)
    assert.equal(L.setCommand('joinHostsAdd ["' + "a".repeat(250) + '.example"]', {}).ok, false)
  })

  test("calendars in ominous.json: cleaned, capped, and matched in the same form", () => {
    const many = Array.from({ length: 100 }, (_, i) => "cal" + i)
    assert.equal(L.normalizeConfig({ calendars: many }).calendars.length, L.MAX_CALENDARS)
    const cfg = L.normalizeConfig({ calendars: ["Te\u202eam\nX"] })
    const ev = { calendar: "Te\u202eam\nX", calendarId: 3, startMs: 1, endMs: 2, title: "t", source: "omacal" }
    assert.equal(cfg.calendars[0], L.calendarKey("Te\u202eam\nX"))
    assert.ok(!/[\u202e\n]/.test(cfg.calendars[0]))
    assert.equal(L.isAlertable(ev, cfg), true)
  })

  test("calendars in ominous.json: any letter case, the Turkish letters included, and no accent lost", () => {
    const alerts = (written, calendar) => {
      const r = L.parseConfig(JSON.stringify({ calendars: [written] }))
      assert.deepEqual([...r.ignored], [], written)
      return L.isAlertable({ calendar, calendarId: 3, startMs: 1, endMs: 2, title: "t", source: "omacal" }, r.config)
    }
    // The last of the first row is what a version before this rule saved for "İş".
    for (const written of ["iş", "İş", "İŞ", "i\u0307ş"]) assert.equal(alerts(written, "İş"), true, written)
    for (const written of ["ışık", "Işık", "IŞIK"]) assert.equal(alerts(written, "Işık"), true, written)
    assert.equal(alerts("WORK", "Work"), true)
    assert.equal(alerts("Cafe", "Café"), false)
    assert.equal(alerts("is", "İş"), false)
  })
})

describe("save to the config file", () => {
  // What the service does: parse the file with its epoch, lay the saved values over it, save.
  const save = (text, values = {}, state = "", themes = "", epoch = 2) => {
    const parsed = L.parseConfig(text, epoch)
    const inUse = L.inUseConfig(parsed.config, values, state, themes)
    const doc = L.saveDocument(text, parsed.config, inUse)
    return { ...doc, object: plain(doc.object), changed: plain(doc.changed), inUse, text: L.savedConfigText(doc.object) }
  }
  // The saved text read back with the epoch and nothing else saved.
  const readBack = (text, epoch = 2) => L.inUseConfig(L.parseConfig(text, epoch).config, {}, "", "")

  test("a panel value is written; a key at its default the file lacks stays absent", () => {
    const r = save("", { leadSeconds: 90 })
    assert.deepEqual(r.object, { leadSeconds: 90 })
    assert.deepEqual(r.changed, ["leadSeconds"])
    assert.deepEqual(save("").object, {})
  })

  test("a file value set back to the default is written as the default", () => {
    assert.deepEqual(save('{"leadSeconds": 120}', { leadSeconds: 60 }).object, { leadSeconds: 60 })
  })

  test("join hosts travel as differences: no joinHosts added, the file's own kept", () => {
    const r = save("", { joinServicesRemove: ["Webex"] })
    assert.deepEqual(r.object, { joinServicesRemove: ["Webex"] })
    const own = save('{"joinHosts": ["meet.google.com", "acme.example"]}', { joinHostsAdd: ["zoom.us"] })
    assert.deepEqual(own.object, { joinHosts: ["meet.google.com", "acme.example"], joinHostsAdd: ["zoom.us"] })
  })

  test("the saved mode and character are written, the file's other theme kept", () => {
    const r = save('{"themes": {"professional": "classic"}}', {}, '{"mode":"professional"}', '{"playful":"shiba"}')
    assert.deepEqual(r.object, { themes: { professional: "classic", playful: "shiba" }, mode: "professional" })
    assert.deepEqual(r.changed, ["mode", "themes.playful"])
  })

  test("an epoch 1 user with no choice writes no mode or themes", () => {
    const r = save("", {}, "", "", 1)
    assert.deepEqual(r.object, {})
    assert.equal(L.parseConfig(r.text, 1).config.mode, "professional")
  })

  test("allowAiTranslations stays as the file has it", () => {
    assert.deepEqual(save('{ "allowAiTranslations": true }', { tenseSeconds: 20 }).object, { allowAiTranslations: true, tenseSeconds: 20 })
  })

  test("captions stay as the file has them", () => {
    const captions = { marine: { angry: "  You are late!  " }, robot: { relaxed: "" } }
    assert.deepEqual(save(JSON.stringify({ captions }), { tenseSeconds: 20 }).object, { captions, tenseSeconds: 20 })
  })

  test("unknown keys and the file's values stay; comments go", () => {
    const r = save('// mine\n{"myNote": "x", "dim": 0.5, "$schema": "s",}', { tenseSeconds: 20 })
    assert.deepEqual(r.object, { myNote: "x", dim: 0.5, $schema: "s", tenseSeconds: 20 })
    assert.ok(!r.text.includes("mine"))
  })

  test("the saved text parses back to the same config, and the same values give the same text", () => {
    const r = save('{"leadSeconds": 120}', { leadSeconds: 90, calendars: ["work"] })
    const back = L.parseConfig(r.text, 2)
    assert.equal(back.error, "")
    assert.equal(back.config.leadSeconds, 90)
    assert.deepEqual(plain(back.config.calendars), ["work"])
    assert.equal(r.text, save('{"leadSeconds": 120}', { leadSeconds: 90, calendars: ["work"] }).text)
    assert.match(r.text, /^\/\/ .*ominous\.json\.bak\n\{/)
  })

  test("refusals: broken JSON, an ignored value, a file that is no object; a good file passes", () => {
    const said = (refusal) => V.replyText("save", refusal)
    assert.match(said(L.saveRefusal(L.parseConfig("{ nope"))), /not valid JSON/)
    assert.match(said(L.saveRefusal(L.parseConfig('{"leadSeconds": 9999}'))), /fix leadSeconds in ominous\.json first/)
    assert.match(said(L.saveRefusal(L.parseConfig("[1]"))), /fix file in ominous\.json first/)
    assert.equal(L.saveRefusal(L.parseConfig('// c\n{"leadSeconds": 90, "other": 1}')), null)
    assert.equal(L.saveRefusal(L.parseConfig("")), null)
    assert.match(said(L.saveRefusal(L.parseConfig("{}"), 1048577)), /over 1 MiB/)
    const long = "k".repeat(200)
    const r = said(L.saveRefusal(L.parseConfig(JSON.stringify({ themes: { [long]: "x" } }))))
    assert.ok(r.length < 200, "a long key is cut: " + r)
    assert.equal(said(L.saveRefusal(L.parseConfig(JSON.stringify({ themes: { "a:b": "x" } })))),
                 'nothing saved: ominous.json holds values Ominous ignores; fix themes."a:b" in ominous.json first')
  })

  test("ignoredKeys: the key of each ignored entry, once, in order; ignored unchanged", () => {
    const c = L.parseConfig(JSON.stringify({ leadSeconds: 9999, joinHosts: ["no host", "x y"], themes: { "a:b": "x" } }))
    assert.deepEqual([...c.ignoredKeys], ["leadSeconds", 'themes."a:b"', "joinHosts"])
    assert.deepEqual([...c.ignored], ["leadSeconds: 9999", 'themes."a:b": "x"', 'joinHosts: "no host"', 'joinHosts: "x y"'])
    assert.deepEqual([...L.parseConfig("[1]").ignoredKeys], ["file"])
    const o = L.parseOverrides(JSON.stringify({ leadSeconds: 9999, "bad key": 1, tenseSeconds: 20 }))
    assert.deepEqual([...o.ignoredKeys], ["leadSeconds", '"bad key"'])
    assert.deepEqual([...L.parseOverrides("{ nope").ignoredKeys], ["file"])
    assert.deepEqual([...L.parseOverrides("").ignoredKeys], [])
  })

  test("round trip at epochs 1 and 2: the saved text alone gives the settings in use", () => {
    const cases = [
      ["", { leadSeconds: 90, dim: null, joinServicesRemove: ["Webex"], joinHostsAdd: ["tuple.app"] }, "", ""],
      ['{"leadSeconds": 120, "dim": 0.4}', { leadSeconds: 60, dim: null }, '{"mode":"playful"}', ""],
      ['{"joinHosts": ["meet.google.com", "acme.example"]}', { joinHostsRemove: ["acme.example"] }, "", '{"playful":"daily","professional":"classic"}'],
      ["", {}, '{"mode":"professional"}', '{"playful":"boss"}']
    ]
    for (const epoch of [1, 2]) for (const [text, values, state, themes] of cases) {
      const r = save(text, values, state, themes, epoch)
      assert.deepEqual(plain(L.settingsDiff(readBack(r.text, epoch), r.inUse)), [], `${epoch} ${text} ${JSON.stringify(values)}`)
    }
  })

  test("settingsDiff names what differs, the join hosts by what they give", () => {
    const base = L.inUseConfig(L.normalizeConfig({}), {}, "", "")
    assert.deepEqual(plain(L.settingsDiff(base, base)), [])
    const other = L.inUseConfig(L.normalizeConfig({}), { leadSeconds: 90, joinServicesRemove: ["Zoom"] }, '{"mode":"professional"}', "")
    assert.deepEqual(plain(L.settingsDiff(base, other)), ["leadSeconds", "mode", "joinHosts"])
    // The same hosts written as a full list or as the defaults read the same.
    const full = L.inUseConfig(L.normalizeConfig({ joinHosts: L.DEFAULT_JOIN_HOSTS }), {}, "", "")
    assert.deepEqual(plain(L.settingsDiff(base, full)), [])
  })

  test("reset all clears every value; a key still resets alone", () => {
    const r = L.resetCommand("all", { leadSeconds: 30, dim: null })
    assert.equal(r.ok, true)
    assert.equal(r.all, true)
    assert.deepEqual(plain(r.values), {})
    assert.equal(L.resetCommand("leadSeconds", { leadSeconds: 30 }).all, undefined)
    assert.match(V.SET_USAGE, /reset "all"/)
  })

  test("the help text names the commands and no meeting field", () => {
    for (const c of ["status", "config", "save", "mode", "theme", "set", "reset", "test"])
      assert.match(V.HELP_TEXT, new RegExp("^  " + c + "\\b", "m"), c)
    assert.doesNotMatch(V.HELP_TEXT, /title|location|organizer/i)
  })
})

// Today's outputs of checkConfig, written out before it was split into one helper per kind of
// value: config, ignored (in order) and setKeys must not change.
describe("checkConfig: pinned outputs", () => {
  const HOSTS = ["meet.google.com", "zoom.us", "zoom.com", "zoomgov.com", "teams.microsoft.com", "teams.live.com",
                 "teams.microsoft.us", "teams.cloud.microsoft", "webex.com", "meet.jit.si", "whereby.com",
                 "gotomeeting.com", "meet.goto.com", "v.ringcentral.com", "8x8.vc", "meet.proton.me",
                 "facetime.apple.com"]
  const base = (o) => ({ calendars: [], onlyWithLink: false, joinHosts: HOSTS, joinServicesRemove: [], joinHostsAdd: [],
                         joinHostsRemove: [], leadSeconds: 60, tenseSeconds: 15, fullTenseIntro: false, dim: null,
                         returnWhenStarted: false, mode: "playful",
                         themes: { professional: "classic", playful: "shuffle" }, captions: {}, allowAiTranslations: false, ...o })
  const cases = [
    ["empty", {}, undefined, base({}), [], []],
    ["every key valid",
      { calendars: ["Work@Example.com", 42, "work@example.com"], onlyWithLink: true,
        joinHosts: [" Zoom.US. ", "meet.google.com"], joinServicesRemove: ["Teams", "Teams"], joinHostsAdd: ["doxy.me"],
        joinHostsRemove: ["zoom.com"], leadSeconds: 120, tenseSeconds: 30, fullTenseIntro: true, dim: 0.4,
        returnWhenStarted: true, mode: "professional", themes: { professional: "boss", playful: "daily" },
        captions: { boss: { tense: " Hi. " } }, allowAiTranslations: true }, undefined,
      base({ calendars: ["work@example.com", "42"], onlyWithLink: true, joinHosts: ["zoom.us", "meet.google.com"],
             joinServicesRemove: ["Teams"], joinHostsAdd: ["doxy.me"], joinHostsRemove: ["zoom.com"], leadSeconds: 120,
             tenseSeconds: 30, fullTenseIntro: true, dim: 0.4, returnWhenStarted: true, mode: "professional",
             themes: { professional: "boss", playful: "daily" }, captions: { boss: { tense: "Hi." } }, allowAiTranslations: true }),
      [],
      ["calendars", "onlyWithLink", "joinHosts", "joinServicesRemove", "joinHostsAdd", "joinHostsRemove", "leadSeconds",
       "tenseSeconds", "fullTenseIntro", "dim", "returnWhenStarted", "mode", "themes.professional", "themes.playful", "captions",
       "allowAiTranslations"]],
    ["every key refused, epoch 1",
      { calendars: "Work", onlyWithLink: "yes", joinHosts: "zoom.us", joinServicesRemove: ["Skype"],
        joinHostsAdd: ["bad host"], joinHostsRemove: 3, leadSeconds: 4000, tenseSeconds: -1, fullTenseIntro: 1,
        dim: 2, returnWhenStarted: "true", mode: "PLAYFUL", themes: { professional: "shuffle", playful: "../x", work: "x" },
        captions: ["x"], allowAiTranslations: "yes" }, 1,
      base({ mode: "professional", themes: { professional: "classic", playful: "marine" } }),
      ['calendars: "Work"', "leadSeconds: 4000", "dim: 2", "tenseSeconds: -1", "fullTenseIntro: 1",
       'returnWhenStarted: "true"', 'mode: "PLAYFUL"', 'themes.professional: "shuffle"', 'themes.playful: "../x"',
       'themes.work: "x"', 'captions: ["x"]', 'onlyWithLink: "yes"', 'joinHosts: "zoom.us"', 'joinHostsAdd: "bad host"', "joinHostsRemove: 3",
       'joinServicesRemove: "Skype"', 'allowAiTranslations: "yes"'],
      ["joinServicesRemove", "joinHostsAdd"]],
    ["mixed", { leadSeconds: "soon", tenseSeconds: 20, dim: "0.5", mode: "playful", themes: ["shiba"], joinHosts: ["zoom.us", "a b", 7] },
      undefined, base({ joinHosts: ["zoom.us"], tenseSeconds: 20, dim: 0.5 }),
      ['leadSeconds: "soon"', 'themes: ["shiba"]', 'joinHosts: "a b"', "joinHosts: 7"],
      ["joinHosts", "tenseSeconds", "dim", "mode"]],
    ["numeric strings", { leadSeconds: "90", tenseSeconds: " 10 ", dim: "0.25" }, undefined,
      base({ leadSeconds: 90, tenseSeconds: 10, dim: 0.25 }), [], ["leadSeconds", "tenseSeconds", "dim"]],
    ["fractional seconds", { leadSeconds: 90.4, tenseSeconds: 14.5, dim: 0.333 }, undefined,
      base({ leadSeconds: 90, tenseSeconds: 15, dim: 0.333 }), [], ["leadSeconds", "tenseSeconds", "dim"]],
    ["dim null", { dim: null }, undefined, base({}), [], ["dim"]],
    ["unknown keys", { leed: 5, $schema: "x", leadSeconds: 30 }, undefined, base({ leadSeconds: 30 }), [], ["leadSeconds"]],
    ["a list", [1, 2], undefined, base({}), ["file: [1,2]"], []],
    ["a string", "x", undefined, base({}), ['file: "x"'], []],
    ["null", null, undefined, base({}), ["file: null"], []],
    ["unparsed", undefined, undefined, base({}), [], []],
  ]
  for (const [name, raw, epoch, config, ignored, setKeys] of cases)
    test(name, () => {
      const { ignoredKeys, ...r } = plain(L.checkConfig(raw, epoch))
      assert.deepEqual(r, { config, ignored, setKeys })
      assert.deepEqual(ignoredKeys, [...new Set(ignored.map((e) => e.slice(0, e.indexOf(": "))))])
    })
})

// CONFIG_FIELDS declares the keys; checkConfig reads each one by hand. Every declared key, given a
// valid value other than its default, must be kept and counted as set.
describe("every declared key is read by the config check", () => {
  const sample = {
    calendars: ["work"], onlyWithLink: true, joinHosts: ["zoom.us"], joinServicesRemove: ["Zoom"], joinHostsAdd: ["doxy.me"],
    joinHostsRemove: ["zoom.com"], leadSeconds: 90, tenseSeconds: 25, fullTenseIntro: true, dim: 0.4,
    returnWhenStarted: true, mode: "professional", themes: { professional: "boss", playful: "marine" }, captions: { marine: { angry: "You are late!" } },
    allowAiTranslations: true,
  }

  test("the sample covers exactly the declared keys", () => {
    assert.deepEqual(Object.keys(sample).sort(), [...L.CONFIG_FIELDS.map((f) => f.key)].sort())
  })

  for (const f of L.CONFIG_FIELDS)
    test(f.key, () => {
      const v = sample[f.key]
      assert.notDeepEqual(plain(v), plain(f.default), "the sample differs from the default")
      const r = L.checkConfig({ [f.key]: v })
      assert.deepEqual(plain(r.config[f.key]), v)
      assert.deepEqual([...r.ignored], [])
      const expected = f.key === "themes" ? Object.keys(v).map((m) => "themes." + m) : [f.key]
      assert.deepEqual([...r.setKeys].sort(), expected.sort())
    })
})

// A watched state file skips only the service's own saves still on their way (design, Decision 2).
describe("isOwnEcho", () => {
  const a = '{"mode":"playful"}\n', b = '{"mode":"professional"}\n'
  test("an own pending text that differs from memory is skipped", () => {
    assert.equal(L.isOwnEcho(a, b, [a, b]), true)
  })
  test("the text in memory, an outside text and an earlier own text no longer pending are applied", () => {
    assert.equal(L.isOwnEcho(b, b, [a, b]), false)
    assert.equal(L.isOwnEcho("{}\n", b, [a, b]), false)
    assert.equal(L.isOwnEcho(a, b, [b]), false)
    assert.equal(L.isOwnEcho(a, b, []), false)
  })
})

// Today's reads of each file, pinned before the size caps (change service-files-and-commands, 2.1).
// Untouched by the caps: a text under its cap reads as it did.
const CONFIG_READS = {
  normal: ['{"leadSeconds": 90, "mode": "professional"}', { error: "", unknownKeys: [], ignored: [], setKeys: ["leadSeconds", "mode"], lead: 90, mode: "professional" }],
  broken: ['{"leadSeconds": ', { error: "config parse failed, using defaults", unknownKeys: [], ignored: [], setKeys: [], lead: 60, mode: "playful" }],
  empty: ["", { error: "", unknownKeys: [], ignored: [], setKeys: [], lead: 60, mode: "playful" }],
  nonObject: ["[1, 2]", { error: "", unknownKeys: [], ignored: ["file: [1,2]"], setKeys: [], lead: 60, mode: "playful" }]
}
const MODE_READS = { normal: ['{"mode":"professional"}\n', "professional"], broken: ['{"mode":', ""], empty: ["", ""], nonObject: ['"playful"', ""] }
const THEME_CHOICE_READS = { normal: ['{"playful":"shiba"}\n', { playful: "shiba" }], broken: ['{"playful":', {}], empty: ["", {}], nonObject: ['["shiba"]', {}] }
// What components/ThemeFile.qml gives for each text, as its source reads (theme: whether one is read).
const THEME_FILE_READS = {
  normal: ['{"emoji":"🐕","progress":true}', { theme: true, emoji: "🐕", status: "ok" }],
  broken: ["not json", { theme: false, emoji: "", status: "invalid" }],
  empty: ["", { theme: false, emoji: "", status: "invalid" }],
  nonObject: ["[1]", { theme: false, emoji: "", status: "invalid" }]
}

describe("file reads: pinned outputs", () => {
  for (const [name, [text, want]] of Object.entries(CONFIG_READS))
    test("parseConfig, " + name, () => {
      const r = L.parseConfig(text, 2)
      assert.deepEqual({ error: r.error, unknownKeys: [...r.unknownKeys], ignored: [...r.ignored], setKeys: [...r.setKeys],
                         lead: r.config.leadSeconds, mode: r.config.mode }, want)
    })
  for (const [name, [text, want]] of Object.entries(MODE_READS))
    test("savedMode, " + name, () => assert.equal(L.savedMode(text), want))
  for (const [name, [text, want]] of Object.entries(THEME_CHOICE_READS))
    test("parseThemeOverrides, " + name, () => assert.deepEqual({ ...L.parseThemeOverrides(text) }, want))
})

// The delta "Files read within a size cap" (untrusted-input); the calendar list's is in agenda.test.mjs.
describe("files read within a size cap", () => {
  const pad = (text, length) => text + " ".repeat(length - text.length)
  test("a config file over the cap: every key has its default, and why is reported", () => {
    const r = L.parseConfig(pad('{"leadSeconds": 90}', L.MAX_CONFIG_CHARS + 1), 2)
    assert.equal(r.error, "config is over 1 MiB, using defaults")
    assert.equal(r.config.leadSeconds, L.parseConfig("", 2).config.leadSeconds)
    assert.deepEqual([...r.setKeys], [])
  })
  test("a state file over the cap: no saved mode", () => {
    const text = pad('{"mode":"professional"}', L.MAX_STATE_CHARS + 1)
    assert.equal(L.savedMode(text), "")
    assert.equal(L.resolveMode(text, L.normalizeConfig({ mode: "playful" })), "playful")
  })
  test("a theme choice over the cap: no saved theme", () => {
    const text = pad('{"playful":"shiba"}', L.MAX_STATE_CHARS + 1)
    assert.deepEqual({ ...L.parseThemeOverrides(text) }, {})
    assert.equal(L.resolveThemes(text, L.normalizeConfig(null)).playful, L.normalizeConfig(null).themes.playful)
  })
  test("a config file within the cap: the file config prints, with every key, reads as before", () => {
    const cfg = L.normalizeConfig(null)
    const text = L.formatConfig(cfg, [], [], {})
    assert.ok(text.length < L.MAX_CONFIG_CHARS / 10)
    const r = L.parseConfig(text)
    assert.equal(r.error, "")
    assert.deepEqual(JSON.parse(JSON.stringify(r.config)), JSON.parse(JSON.stringify(cfg)))
  })
  test("saving a config over the cap: nothing is written, the reply says over 1 MiB", () => {
    assert.equal(V.replyText("save", L.saveRefusal({ error: "", ignoredKeys: [] }, L.MAX_CONFIG_CHARS + 1)),
                 "nothing saved: ominous.json is over 1 MiB; make it smaller first")
    assert.equal(L.saveRefusal({ error: "", ignoredKeys: [] }, L.MAX_CONFIG_CHARS), null)
  })
  test("an overrides file over the cap: no panel value, and ignoredOverrides says why", () => {
    const r = L.parseOverrides(pad('{"leadSeconds": 90}', L.MAX_OVERRIDES_CHARS + 1))
    assert.deepEqual({ ...r.values }, {})
    assert.deepEqual([...r.ignored], ["file: over " + L.MAX_OVERRIDES_CHARS + " characters, ignored"])
  })
  test("a service file over the cap: read as a broken file", () => {
    const text = pad('{"defaults": 2, "exclude": ["boss"]}', L.MAX_SERVICE_CHARS + 1)
    assert.equal(L.parseServiceState(text.trim()).epoch, 2)
    assert.deepEqual(JSON.parse(JSON.stringify(L.parseServiceState(text))), JSON.parse(JSON.stringify(L.parseServiceState("garbage"))))
  })
  for (const [name, [text, want]] of Object.entries(THEME_FILE_READS))
    test("parseThemeText gives what ThemeFile.qml gave, " + name, () => {
      const r = L.parseThemeText(text)
      assert.deepEqual({ theme: r.theme !== null, emoji: r.emoji, status: r.status }, want)
    })
})

// Every file parser reads a text of exactly its cap and refuses one character more (design, Decision 3).
describe("every file parser refuses a text over its cap", () => {
  const pad = (text, length) => text + " ".repeat(length - text.length)
  const PARSERS = [
    ["parseConfig", "MAX_CONFIG_CHARS", '{"leadSeconds": 90}', (t) => L.parseConfig(t, 2).config.leadSeconds === 90],
    ["savedMode", "MAX_STATE_CHARS", '{"mode":"professional"}', (t) => L.savedMode(t) === "professional"],
    ["parseThemeOverrides", "MAX_STATE_CHARS", '{"playful":"shiba"}', (t) => L.parseThemeOverrides(t).playful === "shiba"],
    ["parseOverrides", "MAX_OVERRIDES_CHARS", '{"leadSeconds": 90}', (t) => L.parseOverrides(t).values.leadSeconds === 90],
    ["parseServiceState", "MAX_SERVICE_CHARS", '{"defaults": 2}', (t) => L.parseServiceState(t).epoch === 2],
    ["parseThemeText", "MAX_THEME_CHARS", '{"progress":true}', (t) => L.parseThemeText(t).status === "ok"]
  ]
  for (const [parser, cap, text, reads] of PARSERS)
    test(parser + " reads " + cap + " characters, not one more", () => {
      assert.equal(typeof L[cap], "number")
      assert.equal(reads(pad(text, L[cap])), true, "at the cap")
      assert.equal(reads(pad(text, L[cap] + 1)), false, "one over")
    })
})

describe("shared helpers", () => {
  test("unique keeps each value once, in the order it first appears, in a new list", () => {
    const list = ["b", "a", "b", "c", "a"]
    assert.deepEqual(L.unique(list), ["b", "a", "c"])
    assert.deepEqual(list, ["b", "a", "b", "c", "a"])
    assert.deepEqual(L.unique([]), [])
  })

  test("commandText trims a command's argument, and gives an empty text for none", () => {
    assert.equal(L.commandText("  marine playful "), "marine playful")
    assert.equal(L.commandText("0"), "0")
    for (const none of ["", "   ", null, undefined]) assert.equal(L.commandText(none), "", String(none))
  })
})

describe("setting keys", () => {
  // Lists that must agree: SETTING_KEYS is DEFAULTS with `themes` as one key per mode.
  test("SETTING_KEYS: the keys of DEFAULTS, themes split by MODES, in order", () => {
    const want = Object.keys(L.DEFAULTS).flatMap((k) => (k === "themes" ? L.MODES.map((m) => "themes." + m) : [k]))
    assert.deepEqual(L.SETTING_KEYS, want)
  })

  test("settingValue reads themes.<mode> inside themes, other keys at the top", () => {
    const cfg = L.defaultsFor(L.LATEST_EPOCH)
    for (const k of L.SETTING_KEYS) {
      const m = L.settingMode(k)
      assert.deepEqual(L.settingValue(cfg, k), m === "" ? cfg[k] : cfg.themes[m], k)
    }
    assert.equal(L.settingValue({ themes: "x" }, "themes.playful"), undefined)
    assert.equal(L.settingMode("themes.other"), "")
  })
})

describe("the set argument", () => {
  // setSpec writes what the panel sends; parseSetValue, inside setCommand, reads it back.
  test("parseSetValue of setSpec's word gives the value back, for every kind", () => {
    const cases = [["onlyWithLink", true], ["fullTenseIntro", false], ["leadSeconds", 90], ["tenseSeconds", 0], ["dim", 0.35],
                   ["dim", null], ["calendars", []], ["calendars", ["work", "team calendar"]], ["joinHostsAdd", ["a.example.com"]]]
    for (const [key, value] of cases) {
      const spec = L.setSpec(key, value)
      assert.ok(spec.startsWith(key + " "), spec)
      assert.deepEqual(L.parseSetValue(key, spec.slice(key.length + 1)), value, spec)
      assert.deepEqual(L.setCommand(spec, {}).values[key], value, spec)
    }
  })

  test("setSpec rounds the veil to two decimals and names the theme's own veil", () => {
    assert.equal(L.setSpec("dim", 0.123456), "dim 0.12")
    assert.equal(L.setSpec("dim", null), "dim " + L.VEIL_THEME_WORD)
    assert.equal(L.overrideLabel("dim", null), L.VEIL_THEME_WORD)
  })

  test("parseSetValue leaves other words as text, for the check to refuse", () => {
    assert.equal(L.parseSetValue("leadSeconds", "abc"), "abc")
    assert.equal(L.parseSetValue("calendars", "[bad"), "[bad")
    assert.equal(L.parseSetValue("leadSeconds", L.VEIL_THEME_WORD), L.VEIL_THEME_WORD)
  })
})

describe("the saved mode's text", () => {
  test("modeStateText writes what savedMode reads back", () => {
    for (const m of L.MODES) assert.equal(L.savedMode(L.modeStateText(m)), m)
    assert.equal(L.modeStateText("playful"), '{"mode":"playful"}\n')
  })
})

describe("closed sets for QML", () => {
  test("a set's values by name, and nothing else", () => {
    assert.deepEqual(plain(L.MODE), { professional: "professional", playful: "playful" })
    assert.equal(Object.isFrozen(V.PANEL_CONTROL), true)
    for (const [map, list] of [[L.MODE, L.MODES], [L.PHASE, L.PHASES], [L.THEME_STATUS, L.THEME_STATUSES],
                               [L.FOLLOW_ACTION, L.FOLLOW_ACTIONS], [V.PANEL_CONTROL, V.PANEL_CONTROLS]])
      assert.deepEqual(Object.keys(map), [...list])
  })

  test("the card's switch goes to the other mode", () => {
    assert.equal(L.otherMode("playful"), "professional")
    assert.equal(L.otherMode("professional"), "playful")
  })
})
