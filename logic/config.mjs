// The config: the declaration of every ominous.json key and its defaults, the checks that turn
// the file into a Config, the printed config and its JSON Schema, and the mode and theme
// choices kept in the state files.

import { OVERRIDE_KEYS, overrideLabel } from "./overrides.mjs"
import { DEFAULT_JOIN_HOSTS, JOIN_SERVICE_NAMES, MAX_CALENDARS, OPTIONAL_JOIN_HOSTS, calendarKey, checkHostList, isPlainObject, isThemeName, numberOrNaN, quoted } from "./values.mjs"

// ---------------------------------------------------------------- Config and saved state

/**
 * A host in ominous.json's JSON Schema, for editors: wider than the runtime on purpose (upper
 * case and a trailing dot pass), since the runtime cleans a host before HOST_PATTERN checks it.
 */
export var SCHEMA_HOST_PATTERN = "^[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)+\\.?$"

/** The longest timing, in seconds, of "Card appears" and "Turns tense" (and of a payload's). */
export var TIMING_MAX_SECONDS = 3600

/**
 * The one declaration of every key ominous.json reads, in the order the printed config shows
 * them. The defaults, the comments of `config`, the example file and the JSON Schema all come
 * from here; normalizeConfig stays hand-written and a test checks it accepts each default.
 *
 * @type {ConfigField[]}
 */
export var CONFIG_FIELDS = [
  { key: "calendars", default: [],
    description: "Calendars that alert, by name or id (see `omacal calendars`). Empty = all of them.",
    schema: { type: "array", items: { type: ["string", "number"] } } },
  { key: "onlyWithLink", default: false,
    description: "true = alert only for meetings with an https join link.",
    schema: { type: "boolean" } },
  { key: "joinHosts", default: DEFAULT_JOIN_HOSTS, optional: OPTIONAL_JOIN_HOSTS,
    description: "Meeting hosts where Join is selected first (subdomains too); your list replaces this one. Recognized means the service, not the meeting.",
    schema: { type: "array", items: { type: "string", pattern: SCHEMA_HOST_PATTERN } } },
  // The three below change joinHosts without restating it (resolveJoinHosts).
  { key: "joinServicesRemove", default: [],
    description: "Meeting services to take out of joinHosts, by name (Meet, Zoom, Teams...): all their hosts go.",
    schema: { type: "array", items: { type: "string", enum: JOIN_SERVICE_NAMES } } },
  { key: "joinHostsAdd", default: [],
    description: "Hosts to add to joinHosts, such as one of the commented ones above.",
    schema: { type: "array", items: { type: "string", pattern: SCHEMA_HOST_PATTERN } } },
  { key: "joinHostsRemove", default: [],
    description: "Single hosts to take out of joinHosts.",
    schema: { type: "array", items: { type: "string", pattern: SCHEMA_HOST_PATTERN } } },
  // "Card appears" in the panel and the docs.
  { key: "leadSeconds", default: 60,
    description: "Seconds before the start when the card appears (0-" + TIMING_MAX_SECONDS + ").",
    schema: { type: "number", minimum: 0, maximum: TIMING_MAX_SECONDS } },
  // "Turns tense" in the panel and the docs.
  { key: "tenseSeconds", default: 15,
    description: "Seconds before the start when the card turns tense (0-" + TIMING_MAX_SECONDS + "); 0 = never.",
    schema: { type: "number", minimum: 0, maximum: TIMING_MAX_SECONDS } },
  { key: "fullTenseIntro", default: false,
    description: "true = turn tense earlier, while the card is open, so the tense intro plays whole.",
    schema: { type: "boolean" } },
  // The "Veil" in the panel and the docs.
  { key: "dim", default: null,
    description: "Opacity of the veil behind the card, 0-1; null = the theme's own.",
    schema: { type: ["number", "null"], minimum: 0, maximum: 1 } },
  { key: "returnWhenStarted", default: false,
    description: "true = a card set aside on another monitor comes back when the meeting starts.",
    schema: { type: "boolean" } },
  { key: "mode", default: "playful",
    description: "Mode until you switch on the card (M): professional or playful.",
    schema: { enum: ["professional", "playful"] } },
  { key: "themes", default: { professional: "classic", playful: "shuffle" },
    description: "Theme of each mode (see `omarchy-shell ominous themes`); playful may name a strategy: shuffle or daily.",
    schema: { type: "object",
              properties: { professional: { type: "string", pattern: "^[a-z0-9_-]{1,40}$" },
                            playful: { type: "string", pattern: "^[a-z0-9_-]{1,40}$" } },
              additionalProperties: false } }
]

/** Where the schema of ominous.json is published, for the `$schema` key of the printed config. */
export var SCHEMA_URL = "https://raw.githubusercontent.com/Tuland/ominous/main/docs/ominous.schema.json"

/** Where the keys are explained at length. */
export var CONFIG_DOCS_URL = "https://github.com/Tuland/ominous/blob/main/docs/configuration.md"

/** @type {Config} */
export var DEFAULTS = (function() {
  var d = /** @type {*} */ ({})
  CONFIG_FIELDS.forEach(function(f) { d[f.key] = f.default })
  return d
})()

/** The newest set of defaults: the one CONFIG_FIELDS declares, and the one a new install gets. */
export var LATEST_EPOCH = 2

/**
 * Per older epoch, only the defaults that differ from the latest. An install keeps the epoch it
 * started with (service.json), so a default changed later never changes its card; a nested object
 * (`themes`) is merged key by key. Epoch 1: the defaults up to 0.3.5.
 *
 * @type {Object<number, Object<string, *>>}
 */
export var EPOCH_DEFAULTS = { 1: { mode: "professional", themes: { playful: "marine" } } }

/** The theme a mode falls back to when its own cannot be used, whatever the epoch. */
export var FALLBACK_THEMES = { professional: "classic", playful: "marine" }

/** Names that pick the playful character instead of naming a theme (see STRATEGIES). */
export var STRATEGY_NAMES = ["shuffle", "daily"]

/** @type {Mode[]} */
export var MODES = ["professional", "playful"]

/**
 * @typedef {"professional"|"playful"} Mode
 */

/**
 * @typedef {Object<string, string>} ThemeChoice  Theme name per mode, only for the modes chosen.
 */

/**
 * @typedef {Object} ConfigField  One key of ominous.json.
 * @property {string} key
 * @property {*} default  The value when the key is missing or invalid.
 * @property {string} description  One line, shown above the key in the printed config.
 * @property {Object<string, *>} schema  The JSON Schema fragment for the value.
 * @property {string[]} [optional]  Values of a list that are shown commented out, to enable.
 */

/**
 * @typedef {Object} Config  ominous.json after normalizeConfig; every field has its default.
 * @property {string[]} calendars  Lowercased calendar names or ids; empty = every calendar.
 * @property {number} leadSeconds  How long before the start the card appears.
 * @property {?number} dim  Veil opacity 0..1, or null for the theme's.
 * @property {number} tenseSeconds  How long before the start the card turns tense.
 * @property {boolean} fullTenseIntro  Turn tense earlier, inside the open card, so the tense
 *     intro plays whole.
 * @property {boolean} returnWhenStarted  Bring a card set aside back when the meeting starts.
 * @property {string} mode  "professional" or "playful".
 * @property {{professional: string, playful: string}} themes  Theme name per mode.
 * @property {boolean} onlyWithLink  Alert only for meetings with an https join link.
 * @property {string[]} joinHosts  The base list of hosts whose links are recognized, subdomains
 *     included; the hosts in use are resolveJoinHosts(config).
 * @property {string[]} joinServicesRemove  Services taken out of joinHosts, by name.
 * @property {string[]} joinHostsAdd  Hosts added to joinHosts.
 * @property {string[]} joinHostsRemove  Hosts taken out of joinHosts.
 */

/**
 * An epoch this version can apply: a whole number from 1 to LATEST_EPOCH, else the latest (an
 * epoch saved by a newer version gets the newest defaults this one knows).
 *
 * @param {*} epoch Any value.
 * @returns {number}
 */
export function knownEpoch(epoch) {
  return typeof epoch === "number" && epoch % 1 === 0 && epoch >= 1 && epoch <= LATEST_EPOCH ? epoch : LATEST_EPOCH
}

/**
 * The defaults of an epoch: the latest ones with the epoch's differences laid over them.
 *
 * @param {*} epoch The epoch; anything unknown means the latest.
 * @returns {Config} A fresh copy.
 */
export function defaultsFor(epoch) {
  var d = /** @type {Object<string, *>} */ (JSON.parse(JSON.stringify(DEFAULTS)))
  var over = EPOCH_DEFAULTS[knownEpoch(epoch)] || {}
  Object.keys(over).forEach(function(k) {
    if (over[k] && typeof over[k] === "object" && !Array.isArray(over[k]))
      Object.keys(over[k]).forEach(function(n) { d[k][n] = over[k][n] })
    else d[k] = over[k]
  })
  return /** @type {Config} */ (/** @type {*} */ (d))
}

/**
 * Whether a name is a strategy for the playful character rather than a theme.
 *
 * @param {*} name Any value.
 * @returns {boolean}
 */
export function isStrategy(name) {
  return STRATEGY_NAMES.indexOf(/** @type {string} */ (name)) >= 0
}

/**
 * Whether a name may be a mode's theme choice: a theme name, and for professional never a
 * strategy (a strategy picks a playful character).
 *
 * @param {string} mode "professional" or "playful".
 * @param {*} name Any value.
 * @returns {boolean}
 */
export function isModeTheme(mode, name) {
  return isThemeName(name) && !(mode === "professional" && isStrategy(name))
}

// One check per kind of value in ominous.json. Each gets a value the file has and returns the
// value to keep (undefined: the default stays) and the refused values, which checkConfig reports.

/**
 * Seconds from 0 to TIMING_MAX_SECONDS, a number or a numeric string, rounded.
 *
 * @param {*} v The file's value.
 * @returns {{value: (number|undefined), refused: *[]}}
 */
export function checkSeconds(v) {
  var n = numberOrNaN(v)
  return isFinite(n) && n >= 0 && n <= TIMING_MAX_SECONDS ? { value: Math.round(n), refused: [] } : { value: undefined, refused: [v] }
}

/**
 * The veil: from 0 to 1, a number or a numeric string; null keeps the default without a report.
 *
 * @param {*} v The file's value.
 * @returns {{value: (number|undefined), refused: *[]}}
 */
export function checkVeil(v) {
  var n = numberOrNaN(v)
  if (isFinite(n) && n >= 0 && n <= 1) return { value: n, refused: [] }
  return { value: undefined, refused: v === null ? [] : [v] }
}

/**
 * A boolean, nothing else.
 *
 * @param {*} v The file's value.
 * @returns {{value: (boolean|undefined), refused: *[]}}
 */
export function checkBoolean(v) {
  return typeof v === "boolean" ? { value: v, refused: [] } : { value: undefined, refused: [v] }
}

/**
 * A mode, exactly as written.
 *
 * @param {*} v The file's value.
 * @returns {{value: (string|undefined), refused: *[]}}
 */
export function checkMode(v) {
  return MODES.indexOf(v) >= 0 ? { value: v, refused: [] } : { value: undefined, refused: [v] }
}

/**
 * Calendars by name or id: each a string or a number, as calendarKey writes it, at most
 * MAX_CALENDARS, no duplicates.
 *
 * @param {*} v The file's value.
 * @returns {{value: (string[]|undefined), refused: *[]}} The refused entries, or the value when
 *     it is no list.
 */
export function checkCalendars(v) {
  if (!Array.isArray(v)) return { value: undefined, refused: [v] }
  /** @type {string[]} */
  var out = []
  /** @type {*[]} */
  var refused = []
  v.forEach(function(/** @type {*} */ c) {
    var name = typeof c === "string" || typeof c === "number" ? calendarKey(String(c)) : ""
    if (name === "" || out.length >= MAX_CALENDARS) refused.push(c)
    else if (out.indexOf(name) < 0) out.push(name)
  })
  return { value: out, refused: refused }
}

/**
 * A list of hosts, cleaned by checkHostList.
 *
 * @param {*} v The file's value.
 * @returns {{value: (string[]|undefined), refused: *[]}} The refused entries, or the value when
 *     it is no list.
 */
export function checkHosts(v) {
  if (!Array.isArray(v)) return { value: undefined, refused: [v] }
  var checked = checkHostList(v)
  return { value: checked.hosts, refused: checked.rejected }
}

/**
 * A list of meeting service names from JOIN_SERVICE_NAMES, no duplicates.
 *
 * @param {*} v The file's value.
 * @returns {{value: (string[]|undefined), refused: *[]}} The refused entries, or the value when
 *     it is no list.
 */
export function checkServiceNames(v) {
  if (!Array.isArray(v)) return { value: undefined, refused: [v] }
  /** @type {string[]} */
  var out = []
  /** @type {*[]} */
  var refused = []
  v.forEach(function(/** @type {*} */ n) {
    if (JOIN_SERVICE_NAMES.indexOf(n) < 0) refused.push(n)
    else if (out.indexOf(n) < 0) out.push(n)
  })
  return { value: out, refused: refused }
}

/**
 * The theme of each mode (isModeTheme). Refusals name their key, as a mode's theme is reported
 * as `themes.<mode>`.
 *
 * @param {*} v The file's value.
 * @returns {{value: ThemeChoice, refused: {key: string, value: *}[]}} Only the modes kept.
 */
export function checkThemes(v) {
  /** @type {ThemeChoice} */
  var out = {}
  if (!isPlainObject(v)) return { value: out, refused: [{ key: "themes", value: v }] }
  /** @type {{key: string, value: *}[]} */
  var refused = []
  Object.keys(v).forEach(function(/** @type {string} */ m) {
    // The name comes from the file: anything but a plain word is shown quoted and escaped.
    if (MODES.indexOf(/** @type {Mode} */ (m)) < 0) refused.push({ key: "themes." + (/^[\w-]+$/.test(m) ? m : quoted(m)), value: v[m] })
    else if (isModeTheme(m, v[m])) out[/** @type {Mode} */ (m)] = v[m]
    else refused.push({ key: "themes." + m, value: v[m] })
  })
  return { value: out, refused: refused }
}

/**
 * The keys a parsed file sets to a value that was kept: the file has the key and it was not
 * refused as a whole; `themes.<mode>` for a theme.
 *
 * @param {Object<string, *>} raw The parsed file, an object.
 * @param {string[]} ignored The refusals checkConfig reported.
 * @returns {string[]} In DEFAULTS order.
 */
export function keysSet(raw, ignored) {
  /** @type {string[]} */
  var out = []
  Object.keys(DEFAULTS).forEach(function(k) {
    if (k === "themes") {
      MODES.forEach(function(m) {
        if (raw.themes && typeof raw.themes === "object" && raw.themes[m] !== undefined
            && ignored.indexOf("themes." + m + ": " + quoted(raw.themes[m])) < 0) out.push("themes." + m)
      })
    } else if (raw[k] !== undefined && ignored.indexOf(k + ": " + quoted(raw[k])) < 0) out.push(k)
  })
  return out
}

/**
 * Cleans a parsed ominous.json: every known key with a valid value is kept, everything else
 * gets the default of the epoch, and each value that was refused is listed so the user can be
 * told. Normalizing a valid value (rounding, lower case, trimming) is not refusing it.
 *
 * @param {*} raw The parsed file, or anything else.
 * @param {number=} epoch The install's epoch (see defaultsFor); the latest when left out.
 * @returns {{config: Config, ignored: string[], setKeys: string[]}} Each ignored entry reads
 *     `<key>: <value>`, the value quoted; a nested key is written `themes.playful`. setKeys lists
 *     the keys the file sets to a value that was kept, `themes.<mode>` for a theme.
 */
export function checkConfig(raw, epoch) {
  var cfg = /** @type {Object<string, *>} */ (/** @type {*} */ (defaultsFor(epoch)))
  /** @type {string[]} */
  var ignored = []
  if (!isPlainObject(raw)) {
    // undefined is what a file that could not be parsed leaves; anything else parsed but is no
    // object.
    if (raw !== undefined) ignored.push("file: " + quoted(raw))
    return { config: /** @type {Config} */ (/** @type {*} */ (cfg)), ignored: ignored, setKeys: [] }
  }
  // The order of the reports.
  /** @type {Array<[string, (v: *) => *]>} */
  var checks = [["calendars", checkCalendars], ["leadSeconds", checkSeconds], ["dim", checkVeil], ["tenseSeconds", checkSeconds],
                ["fullTenseIntro", checkBoolean], ["returnWhenStarted", checkBoolean], ["mode", checkMode], ["themes", checkThemes],
                ["onlyWithLink", checkBoolean], ["joinHosts", checkHosts], ["joinHostsAdd", checkHosts],
                ["joinHostsRemove", checkHosts], ["joinServicesRemove", checkServiceNames]]
  checks.forEach(function(c) {
    var key = c[0]
    if (raw[key] === undefined) return
    var r = c[1](raw[key])
    if (key === "themes") {
      for (var m in r.value) cfg.themes[m] = r.value[m]
      r.refused.forEach(function(/** @type {{key: string, value: *}} */ x) { ignored.push(x.key + ": " + quoted(x.value)) })
      return
    }
    if (r.value !== undefined) cfg[key] = r.value
    r.refused.forEach(function(/** @type {*} */ v) { ignored.push(key + ": " + quoted(v)) })
  })
  return { config: /** @type {Config} */ (/** @type {*} */ (cfg)), ignored: ignored, setKeys: keysSet(raw, ignored) }
}

/**
 * Cleans a parsed ominous.json (see checkConfig), without the list of refused values.
 *
 * @param {*} raw The parsed file, or anything else.
 * @param {number=} epoch The install's epoch; the latest when left out.
 * @returns {Config}
 */
export function normalizeConfig(raw, epoch) {
  return checkConfig(raw, epoch).config
}

/**
 * Turns a config file with comments into plain JSON text: drops a leading UTF-8 byte order
 * mark, `//` comments up to the end of the line, and a comma that is followed only by white
 * space before a `]` or `}`. Text inside a string, `//` included, is left as it is.
 *
 * @param {string} text The file's content.
 * @returns {string} The same text without the above; a file that had none comes back unchanged.
 */
export function stripJsonc(text) {
  var s = String(text)
  if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1)
  var out = ""
  var i = 0, j = 0
  // Pass 1: comments. A string runs to its closing quote; a backslash skips the next character.
  while (i < s.length) {
    if (s[i] === '"') {
      j = i + 1
      while (j < s.length && s[j] !== '"') j += s[j] === "\\" ? 2 : 1
      out += s.slice(i, j + 1)
      i = j + 1
    } else if (s[i] === "/" && s[i + 1] === "/") {
      while (i < s.length && s[i] !== "\n") i++
    } else {
      out += s[i]
      i++
    }
  }
  // Pass 2: trailing commas, on the text without comments.
  var res = ""
  i = 0
  while (i < out.length) {
    if (out[i] === '"') {
      j = i + 1
      while (j < out.length && out[j] !== '"') j += out[j] === "\\" ? 2 : 1
      res += out.slice(i, j + 1)
      i = j + 1
    } else if (out[i] === ",") {
      j = i + 1
      while (j < out.length && /\s/.test(out[j])) j++
      if (out[j] !== "]" && out[j] !== "}") res += ","
      i++
    } else {
      res += out[i]
      i++
    }
  }
  return res
}

/**
 * The longest ominous.json read or saved, in characters: it is parsed on the shell's thread.
 * Over it the file reads as one that cannot be read, and the save refuses it.
 */
export var MAX_CONFIG_CHARS = 1048576

/**
 * The longest state.json or themes.json read, in characters: two tiny files only Ominous
 * writes (one key, or two theme names). Over it the file reads as one that cannot be read.
 */
export var MAX_STATE_CHARS = 65536

/**
 * Reads ominous.json's text, which may hold comments and trailing commas. A missing file
 * (empty text) is fine; broken JSON, or a text over MAX_CONFIG_CHARS (not parsed), gives
 * defaults and an error. Top-level keys that Ominous
 * does not use are listed so the user can see a misspelling; `$schema` is for editors and is
 * not reported.
 *
 * @param {string} text The file's content.
 * @param {number=} epoch The install's epoch; the latest when left out.
 * @returns {{config: Config, error: string, unknownKeys: string[], ignored: string[], setKeys: string[]}}
 *     The error is "" when the file parsed; unknownKeys is sorted; ignored lists the values that
 *     were refused and setKeys the keys the file sets (see checkConfig).
 */
export function parseConfig(text, epoch) {
  // undefined when the text does not parse; a file that holds `null` is reported by checkConfig.
  /** @type {*} */
  var raw = undefined
  var error = ""
  if ((text || "").length > MAX_CONFIG_CHARS) error = "config is over 1 MiB, using defaults"
  else {
    // A file of nothing but comments and white space is an empty file.
    var stripped = stripJsonc(text || "{}")
    try { raw = JSON.parse(stripped.trim() === "" ? "{}" : stripped) } catch (e) { error = "config parse failed, using defaults" }
  }
  /** @type {string[]} */
  var unknownKeys = []
  if (isPlainObject(raw))
    unknownKeys = Object.keys(raw).filter(function(/** @type {string} */ k) {
      return k !== "$schema" && !Object.prototype.hasOwnProperty.call(DEFAULTS, k)
    }).sort()
  var checked = checkConfig(raw, epoch)
  return { config: checked.config, error: error, unknownKeys: unknownKeys, ignored: checked.ignored, setKeys: checked.setKeys }
}

/**
 * A value as JSON on one line, with a space after each comma and colon.
 *
 * @param {*} v A string, number, boolean, null, list or plain object.
 * @returns {string}
 */
export function inlineJson(v) {
  if (Array.isArray(v)) return "[" + v.map(inlineJson).join(", ") + "]"
  if (v && typeof v === "object")
    return "{" + Object.keys(v).map(function(/** @type {string} */ k) { return " " + JSON.stringify(k) + ": " + inlineJson(v[k]) }).join(",") + (Object.keys(v).length ? " " : "") + "}"
  return JSON.stringify(v)
}

/**
 * The complete config as text for ominous.json: every key in the declaration's order, each
 * under a one-line comment, with the config's value. Reading it back gives the same config.
 *
 * @param {Config} config The effective config.
 * @param {string[]} unknownKeys Keys the user's file has that Ominous does not use.
 * @param {string[]} ignored Values of the user's file that were refused (see checkConfig); may be left out.
 * @param {Object<string, *>=} overrides The values saved from the bar panel (parseOverrides), named
 *     in a comment at the top and never printed as values; may be left out.
 * @returns {string}
 */
export function formatConfig(config, unknownKeys, ignored, overrides) {
  var cfg = /** @type {Object<string, *>} */ (/** @type {*} */ (config))
  var lines = [
    "// Ominous settings. Every key is optional: a missing key keeps its default.",
    "// Each key shows its current value: yours where you set one, the default otherwise. The mode and the",
    "// themes you choose on the card or with `theme` are kept in ~/.local/state/ominous instead,",
    "// and win over \"mode\" and \"themes\" below.",
    "// Every key is explained at " + CONFIG_DOCS_URL
  ]
  if (unknownKeys.length > 0)
    lines.push("// Unknown keys in your file, ignored: " + unknownKeys.map(function(k) { return quoted(k) }).join(", "))
  if (ignored && ignored.length > 0)
    lines.push("// Values in your file that were ignored, so the default is used: " + ignored.join("; "))
  var panel = OVERRIDE_KEYS.filter(function(k) { return !!overrides && Object.prototype.hasOwnProperty.call(overrides, k) })
  if (panel.length > 0) {
    lines.push("// Set from the bar panel, and used instead of the values below:")
    panel.forEach(function(k) {
      lines.push("//   " + k + ": " + overrideLabel(k, /** @type {Object<string, *>} */ (overrides)[k])
                 + "  (back to this file: omarchy-shell ominous reset \"" + k + "\")")
    })
  }
  lines.push("{", "  " + JSON.stringify("$schema") + ": " + JSON.stringify(SCHEMA_URL) + ",")
  CONFIG_FIELDS.forEach(function(f, i) {
    var comma = i < CONFIG_FIELDS.length - 1 ? "," : ""
    lines.push("")
    lines.push("  // " + f.description)
    if (f.optional) {
      var active = /** @type {string[]} */ (cfg[f.key])
      lines.push("  " + JSON.stringify(f.key) + ": [")
      active.forEach(function(v) { lines.push("    " + JSON.stringify(v) + ",") })
      f.optional.forEach(function(v) { if (active.indexOf(v) < 0) lines.push("    // " + JSON.stringify(v) + ",") })
      lines.push("  ]" + comma)
    } else {
      lines.push("  " + JSON.stringify(f.key) + ": " + inlineJson(cfg[f.key]) + comma)
    }
  })
  lines.push("}", "")
  return lines.join("\n")
}

/**
 * The JSON Schema of ominous.json, for editors: one property per declared key with its type,
 * range, default and description, and `$schema` allowed. Unknown keys are allowed too: Ominous
 * only warns about them, and an editor should not call them errors.
 *
 * @returns {Object<string, *>}
 */
export function configSchema() {
  /** @type {Object<string, *>} */
  var properties = {
    "$schema": { type: "string", description: "Where this schema is published; editors use it, Ominous ignores it." }
  }
  CONFIG_FIELDS.forEach(function(f) {
    /** @type {Object<string, *>} */
    var p = {}
    for (var k in f.schema) p[k] = f.schema[k]
    p.default = f.default
    p.description = f.description
    if (f.optional) p.examples = f.optional.slice()
    properties[f.key] = p
  })
  return {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "$id": SCHEMA_URL,
    title: "Ominous settings (ominous.json)",
    type: "object",
    properties: properties,
    additionalProperties: true
  }
}

/**
 * The mode in use. The mode saved by the switch wins over the config's; anything unreadable
 * is ignored.
 *
 * @param {*} stateRaw The state file's text, or an already parsed object; untrusted.
 * @param {Config} cfg The config.
 * @returns {string} "professional" or "playful".
 */
export function resolveMode(stateRaw, cfg) {
  return savedMode(stateRaw) || cfg.mode
}

/**
 * The mode saved by the card's switch, if any. A text over MAX_STATE_CHARS is not parsed.
 *
 * @param {*} stateRaw The state file's text, or an already parsed object; untrusted.
 * @returns {string} "professional", "playful", or "" when none is saved.
 */
export function savedMode(stateRaw) {
  var st = stateRaw
  if (typeof st === "string") {
    try { st = st.length <= MAX_STATE_CHARS ? JSON.parse(st) : null } catch (e) { st = null }
  }
  return st && typeof st === "object" && MODES.indexOf(st.mode) >= 0 ? st.mode : ""
}

/**
 * The theme per mode saved by the `theme` command. Anything unreadable, or a text over
 * MAX_STATE_CHARS (not parsed), counts as no choice.
 *
 * @param {*} saved The themes.json text, or an already parsed object; untrusted.
 * @returns {ThemeChoice} Only the modes with a valid saved name.
 */
export function parseThemeOverrides(saved) {
  var raw = saved
  if (typeof raw === "string") {
    try { raw = raw.length <= MAX_STATE_CHARS ? JSON.parse(raw) : null } catch (e) { raw = null }
  }
  /** @type {ThemeChoice} */
  var out = {}
  if (isPlainObject(raw))
    MODES.forEach(function(m) { if (isModeTheme(m, raw[m])) out[m] = raw[m] })
  return out
}

/**
 * The theme each mode uses: the saved choice, else ominous.json's (or its default).
 *
 * @param {*} saved The themes.json text or object; untrusted.
 * @param {Config} cfg The config.
 * @returns {{professional: string, playful: string}}
 */
export function resolveThemes(saved, cfg) {
  var o = parseThemeOverrides(saved)
  return { professional: o.professional || cfg.themes.professional, playful: o.playful || cfg.themes.playful }
}

/**
 * Whether a read of a watched state file is a late echo of the service's own save, to skip:
 * its text differs from the one in memory and is one of the saves still on their way. Anything
 * else is applied, a change back to an earlier text included once no save of it is on its way
 * (a hand edit of that very text meanwhile is skipped: a known limit, design of
 * service-files-and-commands, Risks).
 *
 * @param {string} text The text read.
 * @param {string} current The text in memory.
 * @param {string[]} pending The texts of the saves not yet done or failed, oldest first.
 * @returns {boolean} Whether to skip the read.
 */
export function isOwnEcho(text, current, pending) {
  return text !== current && pending.indexOf(text) >= 0
}
