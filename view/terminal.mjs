// What each command answers in the terminal, worded from its outcome. English in every language:
// these are for whoever types commands, and for scripts.

import { HOLD_MAX_SECONDS } from "../logic/card.mjs"
import { rotationPool } from "../logic/characters.mjs"
import { CONFIG_FIELDS, FALLBACK_THEMES, MODES, PHASES, STRATEGY_NAMES, isStrategy, settingMode } from "../logic/config.mjs"
import { MAX_OVERRIDES_CHARS, OVERRIDE_KEYS, overrideLabel } from "../logic/overrides.mjs"
import { DEMO_MAX_SECONDS, DEMO_SCENES } from "../logic/panel.mjs"
import { hasOwn, inlineJson, quoted } from "../logic/values.mjs"
/** @import { KeptKey, defaultsCommand, excludeCommand, nextCommand } from "../logic/characters.mjs" */
/** @import { ConfigSource } from "../logic/overrides.mjs" */
/** @import { COMMAND_REFUSALS, CommandOutcomes, OUTCOMES } from "../logic/panel.mjs" */

// ---------------------------------------------------------------- Usages

/** What `set` and `reset` answer when their argument cannot be read. */
export var SET_USAGE = 'usage: set "<key> <value>" (a list as a JSON array), reset "<key>" or reset "all", key one of: ' + OVERRIDE_KEYS.join(", ")

export var THEME_USAGE = 'usage: theme "<name> [' + MODES.join("|") + ']" or theme "reset [' + MODES.join("|") + ']"'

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

/** How the replies of `set`, `reset` and `mode` end: the service reads the change at the next alert. */
export var NEXT_ALERT = "applies from the next alert"

// ---------------------------------------------------------------- Lists and reports

/**
 * The text `themes` prints: one line per theme, where it comes from, which mode uses it. A
 * theme a mode asks for but that is not on disk is listed too, as missing. With a strategy for
 * playful, each theme also says whether it is in the pool, excluded or next, and a last line
 * names the strategy.
 *
 * @param {{name: string, source: string}[]} catalog From themeCatalog.
 * @param {{professional: string, playful: string}} effective The theme or strategy each mode uses.
 * @param {{exclude: string[], next: string}=} rotation The excluded themes and the next character,
 *     when playful uses a strategy.
 * @returns {string}
 */
export function formatThemeList(catalog, effective, rotation) {
  var strategy = isStrategy(effective.playful) ? effective.playful : ""
  return themeTable(themeRows(catalog, effective, strategy ? rotation || { exclude: [], next: "" } : null), effective)
    .concat(strategy ? ["playful: strategy " + strategy + " (picks from the pool; see next)"] : []).join("\n")
}

/**
 * The rows of `themes`: each theme of the catalog with its source and, with a strategy, its
 * marks; then each theme a mode asks for that is missing.
 *
 * @param {{name: string, source: string}[]} catalog From themeCatalog.
 * @param {{professional: string, playful: string}} effective The theme or strategy each mode uses.
 * @param {?{exclude: string[], next: string}} rotation The rotation when playful uses a
 *     strategy, else null.
 * @returns {{name: string, source: string}[]}
 */
export function themeRows(catalog, effective, rotation) {
  var pool = rotation ? rotationPool(catalog.map(function(t) { return t.name }), effective.professional, rotation.exclude) : []
  var rows = catalog.map(function(t) {
    var marks = rotation ? themeMarks(t.name, pool, rotation) : []
    return { name: t.name, source: t.source + (marks.length ? ", " + marks.join(", ") : "") }
  })
  MODES.filter(function(m) { return !(m === "playful" && rotation) }).forEach(function(m) {
    if (!rows.some(function(r) { return r.name === effective[m] }))
      rows.push({ name: effective[m], source: "missing: falls back to " + FALLBACK_THEMES[m] })
  })
  return rows
}

/**
 * What `themes` marks on a theme under a strategy: in the pool, excluded, next.
 *
 * @param {string} name The theme.
 * @param {string[]} pool The rotation's pool.
 * @param {{exclude: string[], next: string}} rotation The rotation.
 * @returns {string[]}
 */
export function themeMarks(name, pool, rotation) {
  return [pool.indexOf(name) >= 0 ? "in pool" : "", rotation.exclude.indexOf(name) >= 0 ? "excluded" : "",
          rotation.next === name ? "next" : ""].filter(function(m) { return m !== "" })
}

/**
 * The rows of `themes` as aligned lines, each ending with the modes that use the theme.
 *
 * @param {{name: string, source: string}[]} rows From themeRows.
 * @param {{professional: string, playful: string}} effective The theme or strategy each mode uses.
 * @returns {string[]}
 */
export function themeTable(rows, effective) {
  var nameW = Math.max.apply(null, rows.map(function(r) { return r.name.length }))
  var srcW = Math.max.apply(null, rows.map(function(r) { return r.source.length }))
  /** @param {string} t @param {number} w @returns {string} The text padded with spaces to the width. */
  var pad = function(t, w) { return t + " ".repeat(Math.max(0, w - t.length)) }
  return rows.map(function(r) {
    var users = MODES.filter(function(m) { return effective[m] === r.name })
    return (pad(r.name, nameW) + "  " + pad(r.source, srcW) + (users.length ? "  <- " + users.join(", ") : "")).replace(/\s+$/, "")
  })
}

/**
 * @typedef {"unknown"|"professional"|"excluded"} NextRefusal
 */

/**
 * What `pin` prints for each refusal of a name (poolRefusal), from the name. A test ties the
 * keys to the reasons nextCommand gives.
 *
 * @type {Record<NextRefusal, (name: string) => string>}
 */
export var NEXT_REFUSALS = {
  unknown: function(name) { return "no theme " + quoted(name) },
  professional: function(name) { return name + " is the professional theme" },
  excluded: function(name) { return name + " is excluded (include it first)" }
}

/**
 * The text `next` and `pin` print.
 *
 * @param {ReturnType<typeof nextCommand>} d From nextCommand.
 * @param {string} playful The playful theme or strategy.
 * @returns {string}
 */
export function formatNext(d, playful) {
  if (d.reason === "usage") return 'usage: pin "<theme>"'
  if (!d.strategy) return d.action === "refuse"
    ? "no strategy in use: the playful mode always shows " + playful + "; choose one with theme shuffle or theme daily"
    : "no strategy in use: the playful mode shows " + playful
  if (d.action === "pin") return "next: " + d.name + " (pinned for the next real card)"
  if (d.action === "refuse") return hasOwn(NEXT_REFUSALS, d.reason || "") ? NEXT_REFUSALS[/** @type {NextRefusal} */ (d.reason)](d.name || "") + "; the pool: " + d.pool.join(", ") : ""
  return "next: " + d.next + (d.pinned ? " (pinned)" : " (" + d.strategy + ")")
}

/**
 * @typedef {"usage"|"not-excluded"|"unknown"|"professional"|"excluded"|"too-few"|"too-many"} ExcludeRefusal
 */

/**
 * What `exclude` and `include` print for each refusal, from the name (the verb for usage). A
 * test ties the keys to the reasons excludeCommand gives.
 *
 * @type {Record<ExcludeRefusal, (name: string) => string>}
 */
export var EXCLUDE_REFUSALS = {
  usage: function(verb) { return "usage: " + verb + ' "<theme>"' },
  "not-excluded": function(name) { return quoted(name) + " is not excluded" },
  unknown: function(name) { return "no theme " + quoted(name) },
  professional: function(name) { return name + " is the professional theme, never in the pool" },
  excluded: function(name) { return name + " is already excluded" },
  "too-few": function(name) { return "excluding " + name + " would leave fewer than two characters" },
  "too-many": function() { return "too many excluded themes" }
}

/**
 * The text `excluded`, `exclude` and `include` print.
 *
 * @param {ReturnType<typeof excludeCommand>} d From excludeCommand.
 * @returns {string}
 */
export function formatExclude(d) {
  var tail = "excluded: " + (d.exclude.length ? d.exclude.join(", ") : "none") + "; pool: " + (d.pool.length ? d.pool.join(", ") : "empty")
  if (d.action === "refuse") return hasOwn(EXCLUDE_REFUSALS, d.reason || "") ? EXCLUDE_REFUSALS[/** @type {ExcludeRefusal} */ (d.reason)](d.name || "") + "; " + tail : ""
  if (d.action === "exclude") return d.name + " excluded; " + tail
  if (d.action === "include") return d.name + " back in the pool; " + tail
  return tail
}

/**
 * For a key whose default changes but that the user chose: where the choice is, and how to undo
 * it, by its source (configSources).
 *
 * @type {Record<Exclude<ConfigSource, "default">, (key: string) => {where: string, undo: string}>}
 */
export var KEPT_BY = {
  panel: function(key) { return { where: "the panel", undo: "omarchy-shell ominous reset \"" + key + "\"" } },
  saved: function(key) {
    var mode = settingMode(key)
    return mode !== "" ? { where: "the theme command", undo: "omarchy-shell ominous theme reset " + mode }
                       : { where: "the mode switch", undo: "press M on the card, or click its switch" }
  },
  "ominous.json": function(key) { return { where: "ominous.json", undo: "remove \"" + key + "\" from ominous.json" } }
}

/**
 * @typedef {Object} DefaultsWording  How `adopt` (set) and `defaults` (show) word the same diff.
 * @property {(d: ReturnType<typeof defaultsCommand>) => string} head  The first line.
 * @property {string} changed  The title over the changes.
 * @property {string} nothing  The line when nothing changes.
 * @property {string} latest  The line when the saved epoch is already the latest, "" when the
 *   report goes on anyway.
 * @property {string[]} footer  The lines after the report.
 */

/** @type {Record<"set"|"show", DefaultsWording>} */
export var DEFAULTS_WORDING = {
  set: {
    head: function(d) { return "defaults now epoch " + d.target + (d.target === d.latest ? " (the latest)" : "") },
    changed: "changed:",
    nothing: "nothing changed for you",
    latest: "",
    footer: [],
  },
  show: {
    head: function(d) { return "your defaults: epoch " + d.epoch + "; latest: epoch " + d.latest },
    changed: "would change:",
    nothing: "nothing would change for you",
    latest: "already the latest defaults",
    footer: ['apply: omarchy-shell ominous adopt "latest"'],
  },
}

/**
 * One line of the changes `defaults` and `adopt` list.
 *
 * @param {{key: string, from: *, to: *}} c A change.
 * @returns {string}
 */
export function defaultsChangeLine(c) {
  return "  " + c.key + "  " + inlineJson(c.from) + " -> " + inlineJson(c.to)
}

/**
 * One line of the keys `defaults` and `adopt` leave to the user's own choice.
 *
 * @param {KeptKey} c A kept key.
 * @returns {string}
 */
export function defaultsKeptLine(c) {
  var by = KEPT_BY[c.source](c.key)
  return "  " + c.key + "  " + by.where + "  (to change it: " + by.undo + ")"
}

/**
 * The report of an `adopt` that set the defaults or a `defaults` that shows them, worded by
 * DEFAULTS_WORDING.
 *
 * @param {ReturnType<typeof defaultsCommand>} d From defaultsCommand, action "set" or "show".
 * @returns {string}
 */
export function defaultsReport(d) {
  var w = DEFAULTS_WORDING[/** @type {"set"|"show"} */ (d.action)]
  var head = [w.head(d)]
  if (w.latest && d.epoch === d.latest) return head.concat([w.latest]).join("\n")
  var changes = d.changes.length ? [w.changed].concat(d.changes.map(defaultsChangeLine)) : [w.nothing]
  var kept = d.kept.length ? ["kept, your own choice:"].concat(d.kept.map(defaultsKeptLine)) : []
  return head.concat(changes, kept, w.footer).join("\n")
}

/**
 * The text `defaults` and `adopt` print.
 *
 * @param {ReturnType<typeof defaultsCommand>} d From defaultsCommand.
 * @returns {string}
 */
export function formatDefaults(d) {
  if (d.reason === "newer")
    return "your defaults: epoch " + d.epoch + ", saved by a newer Ominous; this version applies epoch " + d.latest
      + (d.action === "refuse" ? "; nothing changed (adopt never lowers it)" : "")
  if (d.action === "refuse") return "unknown defaults " + quoted(d.name) + '; usage: adopt "latest" or adopt "<n>", n one of ' + d.known.join(", ")
  return defaultsReport(d)
}

// ---------------------------------------------------------------- Replies

/**
 * The end of a reply that emptied the state files: the ones that could not be cleared, or "".
 *
 * @param {string[]} failed The files' names.
 * @returns {string}
 */
export function unclearedTail(failed) {
  return failed.length > 0 ? "; could not clear " + failed.join(", ") : ""
}

/**
 * The keys `save` asks to fix, as one text; a long one is quoted, which cuts it.
 *
 * @param {string[]} keys From a SaveRefusal.
 * @returns {string}
 */
export function keysToFix(keys) {
  return keys.map(function(k) { return k.length > 40 ? quoted(k) : k }).join(", ")
}

/**
 * How `save` says that the file it wrote did not read back the same.
 *
 * @param {string[]} keys The settings that differ; empty when the whole file does not read.
 * @returns {string}
 */
export function readBackText(keys) {
  return "nothing saved: ominous.json read back different (" + (keys.length > 0 ? keys.join(", ") : "the file") + "); "
}

/**
 * How `preview` and `demo` refuse a language there are no texts for.
 *
 * @param {{asked: string, languages: string[]}} o The code asked for, and the ones there are.
 * @returns {string}
 */
export function noLanguageText(o) {
  return "no texts in " + quoted(o.asked) + "; lang= takes one of: " + o.languages.join(", ")
}

/** What any command answers when it is refused before it runs. @type {Record<typeof COMMAND_REFUSALS[number], (o: {verb: string}) => string>} */
export var REFUSAL_REPLIES = {
  demo: function() { return "demo running: nothing changed" },
  "not-ready": function() { return "not ready yet, try again" },
  "unknown-command": function(o) { return "unknown command " + quoted(o.verb) }
}

/**
 * What each command answers for each of its outcomes (OUTCOMES), from the outcome. A test ties
 * the two.
 *
 * @type {{[V in keyof typeof OUTCOMES]: Record<typeof OUTCOMES[V][number], (o: CommandOutcomes[V]) => string>}}
 */
export var REPLIES = {
  test: {
    ok: function() { return "ok" },
    failed: function() { return "failed" }
  },
  preview: {
    usage: function() { return "usage: preview <" + PHASES.join("|") + "> [" + MODES.join("|") + "] [lang=<code>] [title...]" },
    language: noLanguageText,
    ok: function() { return "ok" },
    failed: function() { return "failed" }
  },
  themes: {
    list: function(o) { return formatThemeList(o.catalog, o.effective, o.rotation) }
  },
  theme: {
    usage: function() { return THEME_USAGE },
    "strategy-professional": function(o) { return "a strategy picks a playful character: " + o.name + " cannot be the professional theme" },
    unknown: function(o) {
      return "no theme " + quoted(o.name) + "; available: " + o.available.filter(function(/** @type {string} */ n) { return !isStrategy(n) }).join(", ")
        + "; strategies (playful): " + STRATEGY_NAMES.join(", ")
    },
    reset: function(o) { return (o.mode !== "" ? o.mode + " theme" : "themes") + " back to ominous.json" },
    set: function(o) {
      return o.mode + " theme: " + o.name + (o.activeMode !== o.mode
        ? " (the card is in " + o.activeMode + " mode: press M on it, or click its switch)" : "")
    }
  },
  set: {
    "too-long": function() { return "over " + MAX_OVERRIDES_CHARS + " characters; " + SET_USAGE },
    usage: function() { return SET_USAGE },
    "unknown-key": function(o) { return "unknown key " + quoted(o.key) + "; " + SET_USAGE },
    refused: function(o) {
      return o.key + ": " + quoted(o.word) + " refused; " + CONFIG_FIELDS.filter(function(f) { return f.key === o.key })[0].description
    },
    full: function(o) { return o.key + ": the saved settings would pass " + MAX_OVERRIDES_CHARS + " characters; refused" },
    "as-file": function(o) {
      return o.key + " " + overrideLabel(o.key, o.value) + " (as in ominous.json or the default; nothing kept from the panel); " + NEXT_ALERT
    },
    set: function(o) { return o.key + " " + overrideLabel(o.key, o.value) + " (from the panel); " + NEXT_ALERT }
  },
  reset: {
    "unknown-key": function(o) { return "unknown key " + quoted(o.key) + "; " + SET_USAGE },
    "not-set": function(o) { return o.key + " was not set from the panel" },
    reset: function(o) { return o.key + " back to ominous.json or the default; " + NEXT_ALERT },
    all: function(o) {
      return (o.failed.length > 0 ? "could not clear " + o.failed.join(", ") + "; the rest is " : "")
        + "every panel setting, the saved mode and the saved characters back to ominous.json or the default; " + NEXT_ALERT
    }
  },
  mode: {
    usage: function() { return 'usage: mode "professional" or mode "playful"' },
    set: function(o) { return "mode: " + o.mode + "; " + NEXT_ALERT }
  },
  hold: {
    usage: function() { return "hold takes whole seconds from 0 to " + HOLD_MAX_SECONDS + " (0 ends the hold)" },
    ended: function() { return "hold ended" },
    held: function() { return "ok" }
  },
  demo: {
    usage: function() {
      return 'demo takes "<scene> <seconds> [lang=<code>]": a scene (' + Object.keys(DEMO_SCENES).join(", ") + ") and whole seconds from 1 to "
        + DEMO_MAX_SECONDS + "; demo 0 ends it"
    },
    language: noLanguageText,
    ended: function() { return "demo ended" },
    started: function() { return "ok" }
  },
  config: {
    text: function(o) { return o.text }
  },
  save: {
    unreadable: function() { return "nothing saved: ominous.json cannot be read" },
    changed: function() { return "nothing saved: ominous.json changed since Ominous read it; try again" },
    "too-big": function() { return "nothing saved: ominous.json is over 1 MiB; make it smaller first" },
    invalid: function() { return "nothing saved: ominous.json is not valid JSON; fix it first" },
    ignored: function(o) { return "nothing saved: ominous.json holds values Ominous ignores; fix " + keysToFix(o.keys) + " in ominous.json first" },
    "not-written": function(o) { return "nothing saved: could not write " + o.file },
    restored: function(o) { return readBackText(o.keys) + "the old file is back" },
    "not-restored": function(o) { return readBackText(o.keys) + "could not put the old file back: it is in ominous.json.bak" },
    nothing: function(o) { return "nothing to save: ominous.json already gives the settings in use" + unclearedTail(o.failed) },
    saved: function(o) {
      return "saved to ominous.json: " + o.keys.join(", ") + (o.backup ? "; the file as it was is in ominous.json.bak" : "") + unclearedTail(o.failed)
    }
  },
  help: {
    text: function() { return HELP_TEXT }
  },
  calendars: {
    reading: function() { return "reading the calendars" }
  }
}

/**
 * @typedef {ReturnType<typeof nextCommand> & {playful: string}} NextOutcome  `next` and `pin`: also
 *     the playful theme or strategy, which Service.qml writes.
 */

/** What the commands with an `action` answer, from their whole result (characters.mjs). */
export var REPORTS = {
  next: function(/** @type {NextOutcome} */ o) { return formatNext(o, o.playful) },
  pin: function(/** @type {NextOutcome} */ o) { return formatNext(o, o.playful) },
  excluded: formatExclude,
  exclude: formatExclude,
  include: formatExclude,
  defaults: formatDefaults,
  adopt: formatDefaults
}

/**
 * What a command prints for its outcome.
 *
 * @param {string} verb The command.
 * @param {*} outcome What its function returned: a `kind` of COMMAND_REFUSALS or OUTCOMES, or a
 *     result with an `action`.
 * @returns {string} "" for an outcome the command cannot have.
 */
export function replyText(verb, outcome) {
  if (hasOwn(REFUSAL_REPLIES, outcome.kind)) return REFUSAL_REPLIES[/** @type {keyof typeof REFUSAL_REPLIES} */ (outcome.kind)](outcome)
  if (hasOwn(REPORTS, verb)) return REPORTS[/** @type {keyof typeof REPORTS} */ (verb)](outcome)
  /** @type {Object<string, (o: *) => string>} */
  var replies = hasOwn(REPLIES, verb) ? REPLIES[/** @type {keyof typeof REPLIES} */ (verb)] : {}
  return hasOwn(replies, outcome.kind) ? replies[outcome.kind](outcome) : ""
}
