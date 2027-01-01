// The config: the declaration of every ominous.json key and its defaults, the checks that turn
// the file into a Config, the printed config and its JSON Schema, and the mode and theme
// choices kept in the state files.

import { OVERRIDE_KEYS, overrideLabel } from "./overrides.mjs"
import { DEFAULT_JOIN_HOSTS, JOIN_SERVICE_NAMES, OPTIONAL_JOIN_HOSTS, checkHostList } from "./links.mjs"
import { MAX_CALENDARS, THEME_NAME_PATTERN, calendarKey, cleanCaption, clone, hasOwn, inlineJson, isPlainObject, isThemeName, numberOrNaN, parseCappedJson, quoted, valuesByName } from "./values.mjs"

// ---------------------------------------------------------------- Config and saved state

/**
 * A host in ominous.json's JSON Schema, for editors: wider than the runtime on purpose (upper
 * case and a trailing dot pass), since the runtime cleans a host before HOST_PATTERN checks it.
 */
export var SCHEMA_HOST_PATTERN = "^[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)+\\.?$"

/** The longest timing, in seconds, of "Card appears" and "Turns tense" (and of a payload's). */
export var TIMING_MAX_SECONDS = 3600

/** The veil's opacity range (`dim`): 0 is no veil, 1 is opaque. */
export var VEIL_MIN = 0
export var VEIL_MAX = 1

/**
 * Whether a value is a veil opacity: a number in VEIL_MIN..VEIL_MAX.
 *
 * @param {*} v Any value.
 * @returns {boolean}
 */
export function isVeil(v) { return typeof v === "number" && v >= VEIL_MIN && v <= VEIL_MAX }

export var MODES = /** @type {const} */ (["professional", "playful"])
export var MODE = valuesByName(MODES)

/**
 * The mode the card's switch goes to from this one.
 *
 * @param {Mode} mode The mode now.
 * @returns {Mode}
 */
export function otherMode(mode) {
  return mode === "playful" ? "professional" : "playful"
}

/**
 * @typedef {typeof MODES[number]} Mode
 */

/** The three phases of a card, in order: a theme's looks and `captions` have one entry for each. */
export var PHASES = /** @type {const} */ (["relaxed", "tense", "angry"])
export var PHASE = valuesByName(PHASES)

/**
 * @typedef {typeof PHASES[number]} Phase
 */

/** The most names a list of characters keeps: each list of service.json, and `captions`. */
export var MAX_STATE_NAMES = 64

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
    description: "Opacity of the veil behind the card, 0-1; null = the one of Omarchy's theme.",
    schema: { type: ["number", "null"], minimum: VEIL_MIN, maximum: VEIL_MAX } },
  { key: "returnWhenStarted", default: false,
    description: "true = a card set aside on another monitor comes back when the meeting starts.",
    schema: { type: "boolean" } },
  { key: "mode", default: "playful",
    description: "Mode until you switch on the card (M): professional or playful.",
    schema: { enum: MODES.slice() } },
  { key: "themes", default: { professional: "classic", playful: "shuffle" },
    description: "Theme of each mode (see `omarchy-shell ominous themes`); playful may name a strategy: shuffle or daily.",
    schema: { type: "object",
              properties: { professional: { type: "string", pattern: THEME_NAME_PATTERN },
                            playful: { type: "string", pattern: THEME_NAME_PATTERN } },
              additionalProperties: false } },
  { key: "captions", default: {},
    description: "Your own lines for a character, by theme name and phase (" + PHASES.join(", ") + "); \"\" = no line. Example: { \"marine\": { \"angry\": \"You are late!\" } }",
    schema: { type: "object", maxProperties: MAX_STATE_NAMES, propertyNames: { pattern: THEME_NAME_PATTERN },
              additionalProperties: { type: "object",
                                      properties: PHASES.reduce(function(/** @type {Object<string, *>} */ o, p) { o[p] = { type: "string" }; return o }, {}),
                                      additionalProperties: false } } },
  { key: "allowAiTranslations", default: false,
    description: "true = also show a language that is not ready to use, such as one written by an AI that no person has checked, when it is Omarchy's.",
    schema: { type: "boolean" } }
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

/**
 * Every setting by its own key, in DEFAULTS order: `themes` is one key per mode,
 * `themes.professional` and `themes.playful` (status sources, `save`, `defaults`).
 */
export var SETTING_KEYS = Object.keys(DEFAULTS).reduce(function(/** @type {string[]} */ out, k) {
  return out.concat(k === "themes" ? MODES.map(function(m) { return "themes." + m }) : [k])
}, [])

/**
 * The mode a setting key names: `playful` for `themes.playful`; "" for any other key.
 *
 * @param {string} key A key of SETTING_KEYS.
 * @returns {Mode | ""}
 */
export function settingMode(key) {
  var m = key.indexOf("themes.") === 0 ? key.slice(7) : ""
  return MODES.indexOf(/** @type {Mode} */ (m)) >= 0 ? /** @type {Mode} */ (m) : ""
}

/**
 * A setting's value in a config-shaped object: `themes.<mode>` reads inside `themes` (when it
 * is an object), any other key at the top.
 *
 * @param {*} obj A config, or a file's parsed object.
 * @param {string} key A key of SETTING_KEYS.
 * @returns {*} undefined when absent.
 */
export function settingValue(obj, key) {
  var mode = settingMode(key)
  if (mode === "") return obj[key]
  return obj.themes && typeof obj.themes === "object" ? obj.themes[mode] : undefined
}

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

/**
 * @typedef {Object<string, string>} ThemeChoice  Theme name per mode, only for the modes chosen.
 */

/**
 * @typedef {Object<string, string>} Lines  A character's line per Phase, only for the phases that
 *     have one; "" is no line on purpose.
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
 * @property {string[]} calendars  Calendar names or ids, as calendarKey writes them; empty = every calendar.
 * @property {number} leadSeconds  How long before the start the card appears.
 * @property {?number} dim  Veil opacity 0..1, or null for the one of Omarchy's theme.
 * @property {number} tenseSeconds  How long before the start the card turns tense.
 * @property {boolean} fullTenseIntro  Turn tense earlier, inside the open card, so the tense
 *     intro plays whole.
 * @property {boolean} returnWhenStarted  Bring a card set aside back when the meeting starts.
 * @property {Mode} mode
 * @property {{professional: string, playful: string}} themes  Theme name per mode.
 * @property {Object<string, Lines>} captions  The user's own lines, by theme name.
 * @property {boolean} allowAiTranslations  Use a language that is not released too (showsLanguage).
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
  var d = /** @type {Object<string, *>} */ (clone(DEFAULTS))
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
 * Whether a name may stand for a character: a theme name that is not a strategy.
 *
 * @param {*} name Any value.
 * @returns {boolean}
 */
export function isCharacterName(name) {
  // Not a name every object already has (`__proto__`, `constructor`...): names key objects.
  return isThemeName(name) && !isStrategy(name) && !hasOwn(Object.prototype, name)
}

/**
 * Whether a name may be a mode's theme choice: a theme name, and for professional never a
 * strategy (a strategy picks a playful character).
 *
 * @param {Mode} mode The mode.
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
  if (isVeil(n)) return { value: n, refused: [] }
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
 * How a report names a key inside another. The name comes from the file: anything but a plain word
 * is shown quoted and escaped.
 *
 * @param {string} parent The outer key, already checked.
 * @param {string} name The key inside it; untrusted.
 * @returns {string}
 */
export function nestedKey(parent, name) { return parent + "." + (/^[\w-]+$/.test(name) ? name : quoted(name)) }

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
    if (MODES.indexOf(/** @type {Mode} */ (m)) < 0) refused.push({ key: nestedKey("themes", m), value: v[m] })
    else if (isModeTheme(/** @type {Mode} */ (m), v[m])) out[/** @type {Mode} */ (m)] = v[m]
    else refused.push({ key: "themes." + m, value: v[m] })
  })
  return { value: out, refused: refused }
}

/**
 * The user's own lines: by theme name (isCharacterName, at most MAX_STATE_NAMES of them), a text for
 * any Phase, cleaned as a theme's caption. Refusals name their key, `captions.<name>.<phase>`.
 *
 * @param {*} v The file's value.
 * @returns {{value: Object<string, Lines>, refused: {key: string, value: *}[]}} Only the lines kept.
 */
export function checkCaptions(v) {
  /** @type {Object<string, Lines>} */
  var out = {}
  if (!isPlainObject(v)) return { value: out, refused: [{ key: "captions", value: v }] }
  /** @type {{key: string, value: *}[]} */
  var refused = []
  var kept = 0
  Object.keys(v).forEach(function(/** @type {string} */ name) {
    if (!isCharacterName(name) || !isPlainObject(v[name]) || kept >= MAX_STATE_NAMES) {
      refused.push({ key: nestedKey("captions", name), value: v[name] })
      return
    }
    var lines = checkLines(name, v[name])
    refused.push(...lines.refused)
    if (Object.keys(lines.value).length === 0) return
    out[name] = lines.value
    kept++
  })
  return { value: out, refused: refused }
}

/**
 * One character's lines in `captions` (checkCaptions).
 *
 * @param {string} name The theme's name, checked.
 * @param {Object<string, *>} v The file's value for it, an object.
 * @returns {{value: Lines, refused: {key: string, value: *}[]}}
 */
export function checkLines(name, v) {
  /** @type {Lines} */
  var out = {}
  /** @type {{key: string, value: *}[]} */
  var refused = []
  Object.keys(v).forEach(function(p) {
    if (PHASES.indexOf(/** @type {Phase} */ (p)) >= 0 && typeof v[p] === "string") out[p] = cleanCaption(v[p])
    else refused.push({ key: nestedKey("captions." + name, p), value: v[p] })
  })
  return { value: out, refused: refused }
}

/**
 * The keys a parsed file sets to a value that was kept: the file has the key and it was not
 * refused as a whole; `themes.<mode>` for a theme. A list with a refused entry is still set.
 *
 * @param {Object<string, *>} raw The parsed file, an object.
 * @param {{key: string, value: *}[]} refusals What checkConfig refused.
 * @returns {string[]} In DEFAULTS order.
 */
export function keysSet(raw, refusals) {
  /** @type {string[]} */
  var out = []
  SETTING_KEYS.forEach(function(k) {
    var v = settingValue(raw, k)
    if (v !== undefined && !refusals.some(function(r) { return r.key === k && r.value === v })) out.push(k)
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
 * @returns {{config: Config, ignored: string[], ignoredKeys: string[], setKeys: string[]}} Each
 *     ignored entry reads `<key>: <value>`, the value quoted; a nested key is written
 *     `themes.playful`. ignoredKeys holds the key of each entry, once, in the same order: the
 *     log and the save's reply name keys only. setKeys lists the keys the file sets to a value
 *     that was kept, `themes.<mode>` for a theme.
 */
export function checkConfig(raw, epoch) {
  var cfg = /** @type {Object<string, *>} */ (/** @type {*} */ (defaultsFor(epoch)))
  /** @type {{key: string, value: *}[]} */
  var refusals = []
  /**
   * The result, with the report made from the refusals.
   *
   * @param {string[]} setKeys The keys the file sets.
   * @returns {{config: Config, ignored: string[], ignoredKeys: string[], setKeys: string[]}}
   */
  function checked(setKeys) {
    var keys = refusals.map(function(r) { return r.key })
    return { config: /** @type {Config} */ (/** @type {*} */ (cfg)),
             ignored: refusals.map(function(r) { return r.key + ": " + quoted(r.value) }),
             ignoredKeys: keys.filter(function(k, i) { return keys.indexOf(k) === i }), setKeys: setKeys }
  }
  if (!isPlainObject(raw)) {
    // undefined is what a file that could not be parsed leaves; anything else parsed but is no
    // object.
    if (raw !== undefined) refusals.push({ key: "file", value: raw })
    return checked([])
  }
  // The order of the reports.
  /** @type {Array<[string, (v: *) => *]>} */
  var checks = [["calendars", checkCalendars], ["leadSeconds", checkSeconds], ["dim", checkVeil], ["tenseSeconds", checkSeconds],
                ["fullTenseIntro", checkBoolean], ["returnWhenStarted", checkBoolean], ["mode", checkMode], ["themes", checkThemes],
                ["captions", checkCaptions],
                ["onlyWithLink", checkBoolean], ["joinHosts", checkHosts], ["joinHostsAdd", checkHosts],
                ["joinHostsRemove", checkHosts], ["joinServicesRemove", checkServiceNames],
                ["allowAiTranslations", checkBoolean]]
  checks.forEach(function(c) {
    var key = c[0]
    if (raw[key] === undefined) return
    var r = c[1](raw[key])
    if (key === "themes" || key === "captions") {
      Object.assign(cfg[key], r.value)
      refusals.push(...r.refused)
      return
    }
    if (r.value !== undefined) cfg[key] = r.value
    r.refused.forEach(function(/** @type {*} */ v) { refusals.push({ key: key, value: v }) })
  })
  return checked(keysSet(raw, refusals))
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
 * Where a JSON string ends: the index of its closing quote, or past the text when it has none.
 * A backslash skips the next character.
 *
 * @param {string} s The text.
 * @param {number} start The index of the string's opening quote.
 * @returns {number}
 */
export function stringEnd(s, start) {
  var j = start + 1
  while (j < s.length && s[j] !== '"') j += s[j] === "\\" ? 2 : 1
  return j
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
  // Pass 1: comments.
  while (i < s.length) {
    if (s[i] === '"') {
      j = stringEnd(s, i)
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
      j = stringEnd(out, i)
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

/** Where ominous.json is, from the home folder. No setting and no command change it. */
export var CONFIG_PATH = ".config/omarchy/ominous.json"

/**
 * The folder of the files Ominous writes by itself, from the home folder. The card and the
 * service share its state.json.
 */
export var STATE_DIR = ".local/state/ominous"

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
 * @returns {{config: Config, error: string, unknownKeys: string[], ignored: string[], ignoredKeys: string[], setKeys: string[]}}
 *     The error is "" when the file parsed; unknownKeys is sorted; ignored lists the values that
 *     were refused, ignoredKeys their keys, and setKeys the keys the file sets (see checkConfig).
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
      return k !== "$schema" && !hasOwn(DEFAULTS, k)
    }).sort()
  var checked = checkConfig(raw, epoch)
  return { config: checked.config, error: error, unknownKeys: unknownKeys, ignored: checked.ignored, ignoredKeys: checked.ignoredKeys,
          setKeys: checked.setKeys }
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
  var fields = CONFIG_FIELDS.reduce(function(lines, f, i) {
    return lines.concat([""], configFieldLines(f, /** @type {*} */ (config)[f.key], i < CONFIG_FIELDS.length - 1 ? "," : ""))
  }, /** @type {string[]} */ ([]))
  return configHeader(unknownKeys, ignored, overrides)
    .concat(["{", "  " + JSON.stringify("$schema") + ": " + JSON.stringify(SCHEMA_URL) + ","], fields, ["}", ""])
    .join("\n")
}

/**
 * The comments at the top of ominous.json: what the file is, then the keys ignored, the values
 * refused, and the keys set from the bar panel, each only when there are some.
 *
 * @param {string[]} unknownKeys Keys the user's file has that Ominous does not use.
 * @param {string[]=} ignored Values of the user's file that were refused.
 * @param {Object<string, *>=} overrides The values saved from the bar panel.
 * @returns {string[]}
 */
export function configHeader(unknownKeys, ignored, overrides) {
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
  var panel = OVERRIDE_KEYS.filter(function(k) { return !!overrides && hasOwn(overrides, k) })
  if (panel.length === 0) return lines
  return lines.concat(["// Set from the bar panel, and used instead of the values below:"], panel.map(function(k) {
    return "//   " + k + ": " + overrideLabel(k, /** @type {Object<string, *>} */ (overrides)[k])
           + "  (back to this file: omarchy-shell ominous reset \"" + k + "\")"
  }))
}

/**
 * One key of ominous.json under its comment: a list with optional entries one per line, the
 * entries not in use commented out; any other value on one line.
 *
 * @param {ConfigField} f The key's declaration.
 * @param {*} value Its value.
 * @param {string} comma "," unless it is the last key.
 * @returns {string[]}
 */
export function configFieldLines(f, value, comma) {
  var head = "  // " + f.description
  if (!f.optional) return [head, "  " + JSON.stringify(f.key) + ": " + inlineJson(value) + comma]
  var active = /** @type {string[]} */ (value)
  var unused = f.optional.filter(function(v) { return active.indexOf(v) < 0 })
  return [head, "  " + JSON.stringify(f.key) + ": ["]
    .concat(active.map(function(v) { return "    " + JSON.stringify(v) + "," }),
            unused.map(function(v) { return "    // " + JSON.stringify(v) + "," }), ["  ]" + comma])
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
    var p = Object.assign({}, f.schema)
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
 * @returns {Mode}
 */
export function resolveMode(stateRaw, cfg) {
  return savedMode(stateRaw) || cfg.mode
}

/**
 * state.json's text for a mode the switch saves: what savedMode reads back. The service and the
 * card both write it.
 *
 * @param {Mode} mode The mode.
 * @returns {string}
 */
export function modeStateText(mode) { return JSON.stringify({ mode: mode }) + "\n" }

/**
 * The mode saved by the card's switch, if any. A text over MAX_STATE_CHARS is not parsed.
 *
 * @param {*} stateRaw The state file's text, or an already parsed object; untrusted.
 * @returns {Mode | ""} The mode saved, or "" when none is saved.
 */
export function savedMode(stateRaw) {
  var st = parseCappedJson(stateRaw, MAX_STATE_CHARS)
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
  var raw = parseCappedJson(saved, MAX_STATE_CHARS)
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
