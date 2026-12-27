// The panel's settings (overrides.json) over the config file, the commands that set and reset
// them, and `save`, which writes the settings in use back to ominous.json.

import { CONFIG_FIELDS, DEFAULTS, LATEST_EPOCH, MAX_CONFIG_CHARS, MODES, checkConfig, inlineJson, resolveMode, resolveThemes, stripJsonc } from "./config.mjs"
import { isPlainObject, quoted, resolveJoinHosts } from "./values.mjs"
/** @import { Config, Mode, ThemeChoice } from "./config.mjs" */

// ---------------------------------------------------------------- Panel settings
// overrides.json: the keys the bar panel (and `set`) can change, each over ominous.json's.

/**
 * The keys the bar panel and the `set` command save in overrides.json. Their order is the one of
 * overrides.json, `set`'s usage and the comment `config` prints, not the panel's rows.
 * Terms follow docs/glossary.md: `leadSeconds` is "Card appears", `tenseSeconds` "Turns tense",
 * `dim` "Veil".
 */
export var OVERRIDE_KEYS = ["onlyWithLink", "leadSeconds", "tenseSeconds", "fullTenseIntro", "dim", "returnWhenStarted",
                     "calendars", "joinServicesRemove", "joinHostsAdd", "joinHostsRemove"]

/**
 * The longest overrides.json read, in characters: the scalar values, 64 calendar names and 64 hosts
 * in each host list, at their longest, fit (a test measures it).
 */
export var MAX_OVERRIDES_CHARS = 65536

/** What `set` and `reset` answer when their argument cannot be read. */
export var SET_USAGE = 'usage: set "<key> <value>" (a list as a JSON array), reset "<key>" or reset "all", key one of: ' + OVERRIDE_KEYS.join(", ")

/**
 * The cheat sheet of `help`, shown by the panel's Terminal commands button. Data only: every
 * command it names is an IPC function (tests/docs.test.mjs checks it).
 */
export var HELP_TEXT = [
  "Ominous: terminal commands (omarchy-shell ominous <command> [argument])",
  "",
  "  status                   the settings in use, where each comes from, the next start",
  "  config                   ominous.json as Ominous reads it",
  "  save                     move the panel's settings into ominous.json (backup: ominous.json.bak)",
  "  mode <mode>              professional or playful, for the next cards",
  "  theme \"<name> [mode]\"    the character of a mode; themes lists them",
  "  set \"<key> <value>\"      one setting, as the panel does (leadSeconds, dim...)",
  "  reset \"<key>\"            one panel setting back to ominous.json; reset \"all\" for every one",
  "  test                     a test card now",
  "",
  "Settings live in ~/.config/omarchy/ominous.json; docs/usage.md has every command."
].join("\n")

/** The most entries a list saved from the panel may hold. */
export var MAX_OVERRIDE_LIST = 64

/**
 * Checks one override the way checkConfig checks the same key of ominous.json. For `dim`,
 * null is a value of its own: the theme's veil.
 *
 * @param {string} key One of OVERRIDE_KEYS.
 * @param {*} value The value; untrusted.
 * @returns {{ok: boolean, value: *}} The value as normalized, when ok.
 */
export function checkOverride(key, value) {
  if (key === "dim" && value === null) return { ok: true, value: null }
  if (Array.isArray(value) && value.length > MAX_OVERRIDE_LIST) return { ok: false, value: undefined }
  /** @type {Object<string, *>} */
  var one = {}
  one[key] = value
  var r = checkConfig(one, LATEST_EPOCH)
  if (r.ignored.length > 0 || r.setKeys.indexOf(key) < 0) return { ok: false, value: undefined }
  return { ok: true, value: /** @type {Object<string, *>} */ (/** @type {*} */ (r.config))[key] }
}

/**
 * Reads overrides.json, the settings saved from the bar panel: untrusted, so each key passes
 * the same checks as in ominous.json and anything else is listed, never obeyed.
 *
 * @param {string} text The file's content, "" when it is missing.
 * @returns {{values: Object<string, *>, ignored: string[]}} values holds only valid keys of
 *     OVERRIDE_KEYS (`dim` may be null); ignored reads like checkConfig's, `<key>: <value>`.
 */
export function parseOverrides(text) {
  /** @type {Object<string, *>} */
  var values = {}
  /** @type {string[]} */
  var ignored = []
  var s = String(text || "")
  if (s.trim() === "") return { values: values, ignored: ignored }
  if (s.length > MAX_OVERRIDES_CHARS) return { values: values, ignored: ["file: over " + MAX_OVERRIDES_CHARS + " characters, ignored"] }
  /** @type {*} */
  var raw
  try { raw = JSON.parse(s) } catch (e) { return { values: values, ignored: ["file: not valid JSON, ignored"] } }
  if (!isPlainObject(raw)) return { values: values, ignored: ["file: " + quoted(raw)] }
  Object.keys(raw).forEach(function(k) {
    var name = /^[\w-]+$/.test(k) ? k : quoted(k)
    if (OVERRIDE_KEYS.indexOf(k) < 0) { ignored.push(name + ": " + quoted(raw[k])); return }
    var c = checkOverride(k, raw[k])
    if (c.ok) values[k] = c.value
    else ignored.push(k + ": " + quoted(raw[k]))
  })
  return { values: values, ignored: ignored }
}

/**
 * The values the panel's keys have without the panel (ominous.json, else the default): what
 * Reset would give back, for the panel's note.
 *
 * @param {Config} cfg The config from ominous.json and the epoch's defaults.
 * @returns {Object<string, *>} Only the keys of OVERRIDE_KEYS.
 */
export function fileValues(cfg) {
  /** @type {Object<string, *>} */
  var out = {}
  var all = /** @type {Object<string, *>} */ (/** @type {*} */ (cfg))
  OVERRIDE_KEYS.forEach(function(k) { out[k] = all[k] })
  return out
}

/**
 * The effective config: each key saved from the panel over the file's (or the default's).
 *
 * @param {Config} cfg The config from ominous.json and the epoch's defaults.
 * @param {Object<string, *>} values From parseOverrides.
 * @returns {Config} A new object; cfg is unchanged.
 */
export function withOverrides(cfg, values) {
  var out = /** @type {Object<string, *>} */ (JSON.parse(JSON.stringify(cfg)))
  OVERRIDE_KEYS.forEach(function(k) {
    if (values && Object.prototype.hasOwnProperty.call(values, k)) out[k] = values[k]
  })
  return /** @type {Config} */ (/** @type {*} */ (out))
}

/**
 * overrides.json's text for a set of values, keys in OVERRIDE_KEYS order.
 *
 * @param {Object<string, *>} values Valid values (parseOverrides).
 * @returns {string}
 */
export function overridesText(values) {
  /** @type {Object<string, *>} */
  var out = {}
  OVERRIDE_KEYS.forEach(function(k) { if (Object.prototype.hasOwnProperty.call(values, k)) out[k] = values[k] })
  return JSON.stringify(out) + "\n"
}

/**
 * A saved value as the commands and the printed config show it: `theme` for the theme's veil.
 *
 * @param {string} key The key.
 * @param {*} value The value.
 * @returns {string}
 */
export function overrideLabel(key, value) {
  return key === "dim" && value === null ? "theme" : inlineJson(value)
}

/**
 * `set "<key> <value>"`: one key saved from a terminal, as the panel does. Values follow the
 * key's type in ominous.json: true/false, seconds, or for `dim` 0-1 or `theme`.
 *
 * A value equal to the one `ominous.json` or the default gives is not kept: the key's panel
 * value is dropped instead, so the panel offers Reset only where it differs from the file.
 *
 * @param {string} spec "<key> <value>".
 * @param {Object<string, *>} values The values saved now (parseOverrides).
 * @param {Object<string, *>=} fileConfig The values without the panel's (normalizeConfig).
 * @returns {{ok: boolean, message: string, values?: Object<string, *>}} values, when ok, is
 *     the new set to save.
 */
export function setCommand(spec, values, fileConfig) {
  // The key, then the rest as the value: a list is a JSON array, whose names may have spaces.
  var text = String(spec || "")
  if (text.length > MAX_OVERRIDES_CHARS) return { ok: false, message: "over " + MAX_OVERRIDES_CHARS + " characters; " + SET_USAGE }
  var m = /^\s*(\S+)\s+(\S[\s\S]*?)\s*$/.exec(text)
  if (!m) return { ok: false, message: SET_USAGE }
  var key = m[1]
  if (OVERRIDE_KEYS.indexOf(key) < 0) return { ok: false, message: "unknown key " + quoted(key) + "; " + SET_USAGE }
  var word = m[2]
  /** @type {*} */
  var v = word
  if (word === "true" || word === "false") v = word === "true"
  else if (key === "dim" && word === "theme") v = null
  else if (/^-?\d+(\.\d+)?$/.test(word)) v = Number(word)
  else if (word.charAt(0) === "[") { try { v = JSON.parse(word) } catch (e) { v = word } }
  var c = checkOverride(key, v)
  if (!c.ok) return { ok: false, message: key + ": " + quoted(word) + " refused; " + CONFIG_FIELDS.filter(function(f) { return f.key === key })[0].description }
  /** @type {Object<string, *>} */
  var next = {}
  for (var k in values) if (Object.prototype.hasOwnProperty.call(values, k)) next[k] = values[k]
  if (fileConfig && JSON.stringify(fileConfig[key]) === JSON.stringify(c.value)) {
    delete next[key]
    return { ok: true, values: next, message: key + " " + overrideLabel(key, c.value) + " (as in ominous.json or the default; nothing kept from the panel); applies from the next alert" }
  }
  next[key] = c.value
  // A file the reader would ignore whole is never written.
  if (overridesText(next).length > MAX_OVERRIDES_CHARS) return { ok: false, message: key + ": the saved settings would pass " + MAX_OVERRIDES_CHARS + " characters; refused" }
  return { ok: true, values: next, message: key + " " + overrideLabel(key, c.value) + " (from the panel); applies from the next alert" }
}

/**
 * `reset "<key>"`: drops a key saved from the panel, so ominous.json's value (or the default)
 * applies again. `reset "all"` drops every panel value, the saved mode and the saved themes: the
 * service clears the three files (`all` is true), and its reply names a clear that failed.
 *
 * @param {string} spec The key, or "all".
 * @param {Object<string, *>} values The values saved now.
 * @returns {{ok: boolean, message: string, values?: Object<string, *>, all?: boolean}} values,
 *     when ok and changed, is the new set to save.
 */
export function resetCommand(spec, values) {
  var key = String(spec || "").trim()
  if (key === "all")
    return { ok: true, all: true, values: {}, message: "every panel setting, the saved mode and the saved characters back to ominous.json or the default; applies from the next alert" }
  if (OVERRIDE_KEYS.indexOf(key) < 0) return { ok: false, message: "unknown key " + quoted(key) + "; " + SET_USAGE }
  if (!Object.prototype.hasOwnProperty.call(values || {}, key)) return { ok: true, message: key + " was not set from the panel" }
  /** @type {Object<string, *>} */
  var next = {}
  for (var k in values) if (k !== key && Object.prototype.hasOwnProperty.call(values, k)) next[k] = values[k]
  return { ok: true, values: next, message: key + " back to ominous.json or the default; applies from the next alert" }
}

/**
 * `mode "<mode>"`: the mode saved for the next alerts, as the card's switch saves it.
 *
 * @param {string} spec "professional" or "playful".
 * @returns {{mode: string, error: string}} mode is "" when refused.
 */
export function modeCommand(spec) {
  var m = String(spec || "").trim()
  if (MODES.indexOf(/** @type {Mode} */ (m)) < 0) return { mode: "", error: 'usage: mode "professional" or mode "playful"' }
  return { mode: m, error: "" }
}

/**
 * Where each key's effective value comes from, for `status`: "panel" (overrides.json), "saved"
 * (the mode or a theme saved by the card, the panel or the `theme` command), "ominous.json" or
 * "default". Themes are keyed `themes.professional` and `themes.playful`.
 *
 * @param {string[]} setKeys The keys ominous.json sets (checkConfig).
 * @param {Object<string, *>} values From parseOverrides.
 * @param {boolean} savedMode Whether state.json holds a mode.
 * @param {ThemeChoice} savedThemes The `theme` command's choice.
 * @returns {Object<string, string>}
 */
export function configSources(setKeys, values, savedMode, savedThemes) {
  /** @type {Object<string, string>} */
  var out = {}
  /** @param {string} k @param {boolean} saved */
  var one = function(k, saved) {
    out[k] = Object.prototype.hasOwnProperty.call(values || {}, k) ? "panel" : saved ? "saved"
           : setKeys.indexOf(k) >= 0 ? "ominous.json" : "default"
  }
  Object.keys(DEFAULTS).forEach(function(k) {
    if (k === "themes") MODES.forEach(function(m) { one("themes." + m, !!(savedThemes && savedThemes[m])) })
    else one(k, k === "mode" && savedMode)
  })
  return out
}

// ---------------------------------------------------------------- Saving to the file
// The `save` command: the panel's values, the saved mode and the saved themes moved into
// ominous.json, checked by reading the result back before anything is cleared.

/**
 * The settings in use: the panel's values over the file's, with the mode and the themes the
 * card uses.
 *
 * @param {Config} cfg The config from ominous.json and the epoch's defaults.
 * @param {Object<string, *>} values From parseOverrides.
 * @param {*} stateRaw state.json's text or object; untrusted.
 * @param {*} themesRaw themes.json's text or object; untrusted.
 * @returns {Config} A new object.
 */
export function inUseConfig(cfg, values, stateRaw, themesRaw) {
  var out = withOverrides(cfg, values)
  out.mode = resolveMode(stateRaw, cfg)
  out.themes = resolveThemes(themesRaw, cfg)
  return out
}

/**
 * Why the save must not rewrite ominous.json, or "": a file over 1 MiB (read and written on the
 * shell's thread), one that does not parse, is no object, or holds a value Ominous ignores.
 * Saving would drop those values, so the user fixes them first. A long key is cut (quoted).
 *
 * @param {{error: string, ignored: string[]}} parsed From parseConfig.
 * @param {number=} length The file's length in characters.
 * @returns {string}
 */
export function saveRefusal(parsed, length) {
  if ((length || 0) > MAX_CONFIG_CHARS) return "nothing saved: ominous.json is over 1 MiB; make it smaller first"
  if (parsed.error !== "") return "nothing saved: ominous.json is not valid JSON; fix it first"
  if (parsed.ignored.length > 0) {
    /** @type {string[]} */
    var keys = []
    parsed.ignored.forEach(function(e) {
      var k = e.split(":")[0]
      if (k.length > 40) k = quoted(k)
      if (keys.indexOf(k) < 0) keys.push(k)
    })
    return "nothing saved: ominous.json holds values Ominous ignores; fix " + keys.join(", ") + " in ominous.json first"
  }
  return ""
}

/**
 * The object to save as ominous.json: the file's own object, with each setting whose value in
 * use differs from what the file (or the epoch's default) gives. Such a value is written even
 * when it equals the default. `joinHosts` is never added or rewritten: the join hosts travel as
 * their three difference keys.
 *
 * @param {string} text ominous.json's text; it must pass saveRefusal.
 * @param {Config} fileConfig parseConfig's config for that text, with the service's epoch.
 * @param {Config} inUse inUseConfig.
 * @returns {{object: Object<string, *>, changed: string[]}} changed lists the keys written,
 *     `themes.<mode>` for a theme.
 */
export function saveDocument(text, fileConfig, inUse) {
  var stripped = stripJsonc(text || "")
  var obj = /** @type {Object<string, *>} */ (stripped.trim() === "" ? {} : JSON.parse(stripped))
  var file = /** @type {Object<string, *>} */ (/** @type {*} */ (fileConfig))
  var use = /** @type {Object<string, *>} */ (/** @type {*} */ (inUse))
  /** @type {string[]} */
  var changed = []
  OVERRIDE_KEYS.concat(["mode"]).forEach(function(k) {
    if (JSON.stringify(use[k]) === JSON.stringify(file[k])) return
    obj[k] = JSON.parse(JSON.stringify(use[k]))
    changed.push(k)
  })
  MODES.forEach(function(m) {
    if (use.themes[m] === file.themes[m]) return
    if (!isPlainObject(obj.themes)) obj.themes = {}
    obj.themes[m] = use.themes[m]
    changed.push("themes." + m)
  })
  return { object: obj, changed: changed }
}

/**
 * ominous.json's text for a saved object: a header comment, then the object as indented JSON.
 * No date, so saving the same values twice gives the same text.
 *
 * @param {Object<string, *>} object From saveDocument.
 * @returns {string}
 */
export function savedConfigText(object) {
  return "// Saved by Ominous (Save to config file). The file as it was before: ominous.json.bak\n"
    + JSON.stringify(object, null, 2) + "\n"
}

/**
 * The settings that differ between two configs in use, compared by what the card does: the
 * join hosts as resolveJoinHosts gives them, every other key by value.
 *
 * @param {Config} a A config in use (inUseConfig).
 * @param {Config} b Another.
 * @returns {string[]} The keys that differ, `joinHosts` for the hosts; empty when the same.
 */
export function settingsDiff(a, b) {
  var x = /** @type {Object<string, *>} */ (/** @type {*} */ (a))
  var y = /** @type {Object<string, *>} */ (/** @type {*} */ (b))
  var joinKeys = ["joinHosts", "joinServicesRemove", "joinHostsAdd", "joinHostsRemove"]
  var out = Object.keys(DEFAULTS).filter(function(k) {
    return joinKeys.indexOf(k) < 0 && JSON.stringify(x[k]) !== JSON.stringify(y[k])
  })
  if (JSON.stringify(resolveJoinHosts(a).sort()) !== JSON.stringify(resolveJoinHosts(b).sort())) out.push("joinHosts")
  return out
}
