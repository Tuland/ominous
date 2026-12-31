// The bar panel's model: its rows in order, their labels, values and tooltips, its header and its
// buttons, built from a status. What the panel may do is in logic/panel.mjs.

import { clockLabel } from "./card.mjs"
import { keysToFix } from "./terminal.mjs"
import { isolate, line, list, text } from "./texts.mjs"
import { rotationPool } from "../logic/characters.mjs"
import { MODES, STRATEGY_NAMES, isCharacterName, isStrategy, isVeil } from "../logic/config.mjs"
import { localDay } from "../logic/dates.mjs"
import { DEFAULT_JOIN_HOSTS, JOIN_DIFF_KEYS } from "../logic/links.mjs"
import { VEIL_THEME_WORD } from "../logic/overrides.mjs"
import { OUTCOMES, joinChoices } from "../logic/panel.mjs"
import { CALENDAR_FILE_PATH, CALENDAR_FILE_SOURCE } from "../logic/sources/calendar-file.mjs"
import { FALLBACK_EMOJI, STRATEGY_GROUPS, themeEmoji } from "../logic/themes.mjs"
import { CALENDAR_TEXT_MAX, cleanText, hasOwn, sameJson, valuesByName } from "../logic/values.mjs"
/** @import { Config, Mode } from "../logic/config.mjs" */
/** @import { ConfigSource } from "../logic/overrides.mjs" */
/** @import { CommandOutcomes, JoinNote } from "../logic/panel.mjs" */
/** @import { Texts } from "./texts.mjs" */

// ---------------------------------------------------------------- Rows and texts
// What the bar panel shows, built from the `status` object (Service.statusObject, or the JSON of
// the `status` command on a bar without the service). The tables hold keys of i18n/panel/:
// a text is looked up when the model is built.

/**
 * How a row of the panel is drawn; ROW_BUILDERS has one builder for each.
 *
 * @typedef {typeof PANEL_CONTROLS[number]} PanelControl
 */

/** Every PanelControl (a test ties this list, PANEL_ROWS and ROW_BUILDERS). */
export var PANEL_CONTROLS = /** @type {const} */ (["toggle", "seconds", "veil", "calendars", "joinHosts", "mode", "playful", "next", "pool"])
export var PANEL_CONTROL = valuesByName(PANEL_CONTROLS)

/**
 * @typedef {Object} PanelRowSpec  One row of PANEL_ROWS.
 * @property {string} key
 * @property {string} label  A key of i18n/.
 * @property {PanelControl} control  How the row is drawn.
 * @property {string} [tooltip]  A key of i18n/; none when the label says it all.
 */

/**
 * @typedef {Object} BuiltRow  What a builder of ROW_BUILDERS gives.
 * @property {Object<string, *>} row  The row's own fields.
 * @property {boolean} beside  Whether its `display` shows beside the label, as its control does
 *   not show the value.
 */

/**
 * The panel's sections in order, and their rows; `title`, `label` and `tooltip` are keys of i18n/.
 *
 * @type {{title: string, rows: PanelRowSpec[]}[]}
 */
export var PANEL_ROWS = [
  { title: "ui.panel.section.meetings", rows: [
    { key: "onlyWithLink", label: "ui.panel.row.onlyWithLink", control: "toggle" },
    { key: "calendars", label: "ui.panel.row.calendars", control: "calendars" },
    { key: "joinHosts", label: "ui.panel.row.joinHosts", control: "joinHosts", tooltip: "ui.panel.tip.joinHosts" }] },
  { title: "ui.panel.section.character", rows: [
    { key: "mode", label: "ui.panel.row.mode", control: "mode", tooltip: "ui.panel.tip.mode" },
    { key: "themes.playful", label: "ui.panel.row.playful", control: "playful", tooltip: "ui.panel.tip.playful" },
    { key: "next", label: "ui.panel.row.next", control: "next" },
    { key: "pool", label: "ui.panel.row.pool", control: "pool" }] },
  { title: "ui.panel.section.timing", rows: [
    { key: "leadSeconds", label: "ui.panel.seconds.appears", control: "seconds" },
    { key: "tenseSeconds", label: "ui.panel.seconds.tense", control: "seconds", tooltip: "ui.panel.tip.tense" },
    { key: "fullTenseIntro", label: "ui.panel.row.fullTenseIntro", control: "toggle", tooltip: "ui.panel.tip.fullTenseIntro" }] },
  { title: "ui.panel.section.card", rows: [
    { key: "dim", label: "ui.panel.row.dim", control: "veil", tooltip: "ui.panel.tip.dim" },
    { key: "returnWhenStarted", label: "ui.panel.row.returnWhenStarted", control: "toggle", tooltip: "ui.panel.tip.returnWhenStarted" }] }
]

/**
 * The rows the panel always shows; every other one waits behind "More settings". `next` shows
 * only with a strategy.
 */
export var PANEL_ALWAYS = ["onlyWithLink", "calendars", "mode", "themes.playful", "next", "leadSeconds"]

/** The panel's title: the plugin's name, the same in every language. */
export var PANEL_TITLE = "Ominous"
/** Between two things on one line of the panel, each isolated. */
export var SEPARATOR = " \u00b7 "

/** The mode row's label for each mode (a test ties them to MODES). */
export var MODE_TEXTS = { professional: "ui.panel.choice.professional", playful: "ui.card.mode.playful" }

/**
 * The controls a text of the panel names in quotation marks, as the keys of their labels: they fill
 * its marks after the values the caller gives (panelText).
 *
 * @type {Object<string, string[]>}
 */
export var NAMED_CONTROLS = {
  "ui.panel.unsaved": ["ui.panel.button.more"],
  "ui.panel.tip.reset": ["ui.panel.button.reset"],
  "ui.panel.note.resetGives": ["ui.panel.button.reset"],
  "ui.panel.tip.test": ["ui.panel.seconds.appears"]
}

/**
 * A text of the panel (text()), with the names of the controls it speaks of taken from their own
 * labels, so the two never differ.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {string} key A key of i18n/panel/.
 * @param {*[]=} values What its other marks stand for.
 * @returns {string}
 */
export function panelText(texts, key, values) {
  var names = (hasOwn(NAMED_CONTROLS, key) ? NAMED_CONTROLS[key] : []).map(function(label) { return text(texts, label) })
  return text(texts, key, (values || []).concat(names))
}

/**
 * The words beside a host of the Join hosts menu, by what joinEntries notes of it.
 *
 * @type {Record<JoinNote, string>}
 */
export var JOIN_NOTE_TEXTS = { added: "ui.panel.choice.added", optional: "ui.panel.choice.optional" }

/**
 * The emoji a playful choice shows: its group's for a strategy (STRATEGY_GROUPS), the theme's
 * own, else 👤.
 *
 * @param {string} name A theme or strategy name.
 * @param {Object<string, string>} emoji Emoji by theme name.
 * @returns {string}
 */
export function choiceEmoji(name, emoji) {
  if (isStrategy(name)) {
    var group = STRATEGY_GROUPS.filter(function(g) { return g.names.indexOf(name) >= 0 })[0]
    return group ? group.emoji : FALLBACK_EMOJI
  }
  // Own keys only: a name such as `constructor` must not read Object.prototype's.
  return (hasOwn(emoji, name) && emoji[name]) || FALLBACK_EMOJI
}

/**
 * How a menu names a playful choice: its emoji, then its name.
 *
 * @param {string} emoji From choiceEmoji.
 * @param {string} name A theme or strategy name.
 * @returns {string}
 */
export function emojiLabel(emoji, name) {
  return emoji + " " + name
}

/**
 * A playful choice as a menu lists it.
 *
 * @param {string} name A theme or strategy name.
 * @param {Object<string, string>} emoji Emoji by theme name.
 * @returns {{value: string, emoji: string, label: string}}
 */
export function emojiOption(name, emoji) {
  var e = choiceEmoji(name, emoji)
  return { value: name, emoji: e, label: emojiLabel(e, name) }
}

/**
 * The "More settings" button's text, open and closed: a mark and the label; closed, it also says
 * when something was set behind it.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {boolean} changed Whether something was set behind it (the model's moreChanged).
 * @returns {{open: string, closed: string}}
 */
export function moreLabels(texts, changed) {
  return { open: line(texts, "\u25be " + text(texts, "ui.panel.button.more")),
           closed: line(texts, (texts.rightToLeft ? "\u25c2 " : "\u25b8 ") + text(texts, changed ? "ui.panel.button.moreChanged" : "ui.panel.button.more")) }
}

/**
 * How many of how many, as "2 / 3", in the direction of the language.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {number} some
 * @param {number} all
 * @returns {string}
 */
export function countOf(texts, some, all) {
  return line(texts, texts.digits(some + " / " + all))
}

/**
 * @typedef {Object} PanelContext  What the row builders read of a status, checked once.
 * @property {Texts} texts The texts in the language in use.
 * @property {*} status The status.
 * @property {Config} cfg The effective config.
 * @property {Object<string, *>} file The values without the panel's: what Reset gives back.
 * @property {Object<string, ConfigSource>} sources Where each key's value comes from.
 * @property {Object<string, string>} emoji Emoji by character name.
 * @property {string[]} characters The character names, checked.
 * @property {string[]} excluded The excluded names, checked.
 * @property {string} playful The playful mode's character or strategy, or "".
 * @property {string} professional The professional mode's character, or "".
 * @property {boolean} strategy Whether the playful mode uses a strategy.
 * @property {string[]} inPool The rotation's pool (rotationPool).
 */

/**
 * The characters a status lists, by checked name, and the emoji of each.
 *
 * @param {*} status A ready status; its `characters` is untrusted.
 * @returns {{characters: string[], emoji: Object<string, string>}}
 */
export function panelCharacters(status) {
  /** @type {Object<string, string>} */
  var emoji = {}
  var list = (Array.isArray(status.characters) ? status.characters : []).filter(function(/** @type {*} */ c) {
    return c && isCharacterName(c.name)
  })
  list.forEach(function(/** @type {*} */ c) { emoji[c.name] = themeEmoji({ emoji: c.emoji }) })
  return { characters: list.map(function(/** @type {*} */ c) { return c.name }), emoji: emoji }
}

/**
 * The context of panelModel's rows, from a ready status. A parsed `status` reply is untrusted:
 * names pass the rotation's check (isCharacterName).
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {*} status A ready status.
 * @returns {PanelContext}
 */
export function panelContext(texts, status) {
  var cfg = status.config
  var known = panelCharacters(status)
  var characters = known.characters
  var excluded = (Array.isArray(status.excluded) ? status.excluded : []).filter(isCharacterName)
  /** @param {*} n @returns {boolean} A name the panel may show for a mode: a character or a strategy. */
  var modeName = function(n) { return isCharacterName(n) || isStrategy(n) }
  var playful = status.themes && modeName(status.themes.playful) ? status.themes.playful : ""
  var professional = status.themes && isCharacterName(status.themes.professional) ? status.themes.professional : ""
  return { texts: texts, status: status, cfg: cfg,
           // Without the panel's values: what Reset gives back. An older status has none: the effective.
           file: status.fileValues && typeof status.fileValues === "object" ? status.fileValues : cfg,
           sources: status.sources && typeof status.sources === "object" ? status.sources : {},
           emoji: known.emoji, characters: characters, excluded: excluded, playful: playful, professional: professional,
           strategy: isStrategy(playful),
           // The rotation's own rule (rotationPool), as the service's pool.
           inPool: rotationPool(characters, professional, excluded) }
}

/**
 * A setting's row: its key, value, where the value comes from, and whether Reset applies.
 *
 * @param {PanelContext} ctx The context.
 * @param {string} key The key.
 * @param {*} value The value shown.
 * @returns {Object<string, *>}
 */
export function settingRow(ctx, key, value) {
  return { key: key, value: value, source: ctx.sources[key] || "default", resettable: ctx.sources[key] === "panel" }
}

/**
 * Calendar names or ids from a config list, cleaned, without the empty ones.
 *
 * @param {*} list A config's `calendars`; untrusted.
 * @returns {string[]}
 */
export function cleanCalendars(list) {
  return (Array.isArray(list) ? list : []).map(function(/** @type {*} */ v) { return cleanText(v, CALENDAR_TEXT_MAX) })
                                         .filter(function(/** @type {string} */ v) { return v !== "" })
}

/**
 * The Calendars row: all, or the ticked ones in a menu of OmaCal's calendars, then any the
 * config or the file names that OmaCal no longer lists; its count shows beside the label.
 *
 * @param {PanelContext} ctx The context.
 * @returns {BuiltRow}
 */
export function calendarsRow(ctx) {
  var chosen = cleanCalendars(ctx.cfg.calendars)
  var fileCals = cleanCalendars(ctx.file.calendars)
  /** @type {{value: string, label: string}[]} */
  var known = (Array.isArray(ctx.status.calendarList) ? ctx.status.calendarList : []).filter(function(/** @type {*} */ c) {
    return c && typeof c.value === "string" && typeof c.name === "string"
  }).map(function(/** @type {*} */ c) { return { value: cleanText(c.value, CALENDAR_TEXT_MAX), label: cleanText(c.name, CALENDAR_TEXT_MAX) } })
  chosen.concat(fileCals).forEach(function(v) {
    if (!known.some(function(k) { return k.value === v })) known.push({ value: v, label: v })
  })
  /** @param {string[]} list */
  var calText = function(list) { return list.length === 0 ? text(ctx.texts, "ui.panel.value.allCalendars") : countOf(ctx.texts, list.length, known.length) }
  var r = settingRow(ctx, "calendars", chosen)
  if (ctx.status.agendaSource === CALENDAR_FILE_SOURCE.name) {
    // `calendars` names OmaCal's calendars: nothing to choose or write until OmaCal is back.
    r.all = true
    r.display = text(ctx.texts, "ui.panel.value.allCalendars")
    r.resettable = false
    r.options = []
    r.menu = []
    r.chooseStart = []
    r.caption = line(ctx.texts, (Array.isArray(ctx.status.calendarList) ? ctx.status.calendarList : []).map(function(/** @type {*} */ c) {
      return isolate(ctx.texts, c ? cleanText(c.name, CALENDAR_TEXT_MAX) : "")
    }).join(SEPARATOR))
    r.note = chosen.length > 0 ? text(ctx.texts, "ui.panel.note.omacalChoice") : ""
    return { row: r, beside: true }
  }
  r.all = chosen.length === 0
  r.display = calText(chosen)
  // Choose starts from the file's calendars, else all of them ticked: unticking is a choice.
  r.chooseStart = fileCals.length > 0 ? fileCals : known.map(function(k) { return k.value })
  if (r.resettable) r.note = panelText(ctx.texts, "ui.panel.note.resetGives", [calText(fileCals)])
  r.options = [{ value: "all", label: text(ctx.texts, "ui.panel.choice.all") }, { value: "choose", label: text(ctx.texts, "ui.panel.choice.choose") }]
  r.menu = known
  return { row: r, beside: true }
}

/**
 * The Join hosts row: the menu (joinChoices), what joinDifferences reads, and a summary of the
 * changes from the base list, beside the label.
 *
 * @param {PanelContext} ctx The context.
 * @returns {BuiltRow}
 */
export function joinHostsRow(ctx) {
  var cfg = ctx.cfg, file = ctx.file
  var menu = joinChoices(cfg)
  /** @type {Object<string, *>} */
  var joinBase = { joinHosts: cfg.joinHosts }
  JOIN_DIFF_KEYS.forEach(function(k) { joinBase[k] = /** @type {*} */ (cfg)[k] || [] })
  var fromFile = !sameJson(cfg.joinHosts, DEFAULT_JOIN_HOSTS)
  /** @param {number} changes */
  var summary = function(changes) {
    return changes > 0 ? text(ctx.texts, "ui.panel.value.changes", [changes]) : text(ctx.texts, fromFile ? "ui.panel.value.fileList" : "ui.panel.value.builtIn")
  }
  /** @type {Object<string, *>} */
  var r = { key: "joinHosts", value: menu.ticked,
            menu: menu.options.map(function(o) {
              return { value: o.value, label: o.label, description: o.note !== "" ? text(ctx.texts, JOIN_NOTE_TEXTS[o.note]) : list(ctx.texts, o.hosts) }
            }),
            // What joinDifferences reads, and the keys Reset clears.
            base: joinBase,
            resetKeys: JOIN_DIFF_KEYS.slice(),
            resettable: JOIN_DIFF_KEYS.some(function(k) { return ctx.sources[k] === "panel" }),
            display: summary(JOIN_DIFF_KEYS.reduce(function(n, k) { return n + joinBase[k].length }, 0)) }
  if (r.resettable)
    r.note = panelText(ctx.texts, "ui.panel.note.resetGives", [summary(JOIN_DIFF_KEYS.reduce(function(n, k) { return n + (Array.isArray(file[k]) ? file[k].length : 0) }, 0))])
  return { row: r, beside: true }
}

/**
 * The characters a playful pick may name: every character but the professional one.
 *
 * @param {PanelContext} ctx The context.
 * @returns {string[]}
 */
export function playfulCharacters(ctx) {
  return ctx.characters.filter(function(n) { return n !== ctx.professional })
}

/**
 * The Playful character row: two groups, characters then strategies; the panel shows one at a
 * time, in a menu.
 *
 * @param {PanelContext} ctx The context.
 * @returns {BuiltRow}
 */
export function playfulRow(ctx) {
  /** @param {string} n */
  var choice = function(n) { return Object.assign(emojiOption(n, ctx.emoji), { strategy: isStrategy(n) }) }
  var groups = [{ kind: "character", title: text(ctx.texts, "ui.panel.choice.characters"), options: playfulCharacters(ctx).map(choice) },
                { kind: "strategy", title: text(ctx.texts, "ui.panel.choice.strategies"), options: STRATEGY_NAMES.map(choice) }]
  return { row: { key: "themes.playful", value: ctx.playful, kind: ctx.strategy ? "strategy" : "character",
                  emoji: ctx.playful ? choiceEmoji(ctx.playful, ctx.emoji) : FALLBACK_EMOJI,
                  groups: groups, options: groups[0].options.concat(groups[1].options) },
           beside: false }
}

/**
 * The pool row: a menu of ticks, as for Calendars and Join hosts, that stays one line however
 * many there are, and how many are in play of how many, beside the label. Shown only with a
 * strategy.
 *
 * @param {PanelContext} ctx The context.
 * @returns {?BuiltRow}
 */
export function poolRow(ctx) {
  if (!ctx.strategy) return null
  var items = playfulCharacters(ctx).map(function(n) {
    // At least two stay in the pool: poolCommands, and excludeCommand refuses the rest.
    return { name: n, emoji: choiceEmoji(n, ctx.emoji), excluded: ctx.excluded.indexOf(n) >= 0 }
  })
  return { row: { key: "pool", items: items, caption: text(ctx.texts, "ui.panel.note.pool"),
                  menu: items.map(function(i) { return { value: i.name, label: emojiLabel(i.emoji, i.name) } }),
                  value: items.filter(function(i) { return !i.excluded }).map(function(i) { return i.name }),
                  display: countOf(ctx.texts, ctx.inPool.length, items.length) },
           beside: true }
}

/**
 * A toggle row: the setting's value, true or false.
 *
 * @param {PanelContext} ctx The context.
 * @param {PanelRowSpec} row The row.
 * @returns {BuiltRow}
 */
export function toggleRow(ctx, row) {
  return { row: settingRow(ctx, row.key, /** @type {*} */ (ctx.cfg)[row.key] === true), beside: false }
}

/**
 * A seconds row: the number, and its unit beside the number field; 0 for `tenseSeconds` reads
 * "never".
 *
 * @param {PanelContext} ctx The context.
 * @param {PanelRowSpec} row The row.
 * @returns {BuiltRow}
 */
export function secondsRow(ctx, row) {
  var seconds = Number(/** @type {*} */ (ctx.cfg)[row.key]) || 0
  var never = row.key === "tenseSeconds" && seconds === 0
  var r = settingRow(ctx, row.key, seconds)
  // Beside the number field, which shows the number itself.
  r.unit = text(ctx.texts, never ? "ui.panel.seconds.never" : "ui.panel.seconds.before")
  r.display = never ? r.unit : line(ctx.texts, ctx.texts.digits(String(seconds)) + " " + r.unit)
  return { row: r, beside: false }
}

/**
 * The veil row: the veil of Omarchy's theme, or a custom percent shown beside the label.
 *
 * @param {PanelContext} ctx The context.
 * @returns {BuiltRow}
 */
export function veilRow(ctx) {
  var dim = isVeil(ctx.cfg.dim) ? ctx.cfg.dim : null
  var r = settingRow(ctx, "dim", dim)
  r.percent = dim === null ? null : Math.round(/** @type {number} */ (dim) * 100)
  r.display = dim === null ? text(ctx.texts, "ui.panel.choice.theme") : text(ctx.texts, "ui.panel.value.percent", [r.percent])
  r.options = [{ value: VEIL_THEME_WORD, label: text(ctx.texts, "ui.panel.choice.theme") }, { value: "custom", label: text(ctx.texts, "ui.panel.choice.custom") }]
  return { row: r, beside: dim !== null }
}

/**
 * The mode row: one option per mode of MODES; a mode the status does not name reads playful.
 *
 * @param {PanelContext} ctx The context.
 * @returns {BuiltRow}
 */
export function modeRow(ctx) {
  var mode = MODES.indexOf(ctx.status.mode) >= 0 ? ctx.status.mode : "playful"
  return { row: { key: "mode", value: mode,
                  options: MODES.map(function(m) { return { value: m, label: text(ctx.texts, MODE_TEXTS[m]) } }) },
           beside: false }
}

/**
 * The next character row: the character of the next playful card, picked from the pool. Shown
 * only with a strategy.
 *
 * @param {PanelContext} ctx The context.
 * @returns {?BuiltRow}
 */
export function nextRow(ctx) {
  if (!ctx.strategy) return null
  var next = isCharacterName(ctx.status.next) ? ctx.status.next : ""
  return { row: { key: "next", value: next, emoji: next ? choiceEmoji(next, ctx.emoji) : "",
                  options: ctx.inPool.map(function(n) { return emojiOption(n, ctx.emoji) }) },
           beside: false }
}

/**
 * The builder of each PanelControl's row, or null when the row is not shown.
 *
 * @type {Record<PanelControl, (ctx: PanelContext, row: PanelRowSpec) => ?BuiltRow>}
 */
export var ROW_BUILDERS = {
  toggle: toggleRow,
  seconds: secondsRow,
  veil: veilRow,
  calendars: calendarsRow,
  joinHosts: joinHostsRow,
  mode: modeRow,
  playful: playfulRow,
  next: nextRow,
  pool: poolRow,
}

/**
 * One row of PANEL_ROWS for a status: its builder's fields, then the fields every row has.
 * null when the row is not shown (the next character and the pool without a strategy) or its
 * control is unknown. `labelValue` is the display shown beside the label, after a separator, for the rows whose
 * control does not show their value.
 *
 * @param {PanelContext} ctx The context.
 * @param {PanelRowSpec} row The row.
 * @returns {?Object<string, *>}
 */
export function panelRow(ctx, row) {
  var built = hasOwn(ROW_BUILDERS, row.control) ? ROW_BUILDERS[row.control](ctx, row) : null
  if (built === null) return null
  var r = built.row
  r.label = text(ctx.texts, row.label)
  r.control = row.control
  // The Persian zero is a dot too: before a number, the separator would read as one more digit.
  r.labelValue = built.beside ? (ctx.texts.digits("0") === "0" ? SEPARATOR : ": ") + isolate(ctx.texts, r.display) : ""
  r.always = PANEL_ALWAYS.indexOf(row.key) >= 0
  r.tooltip = row.tooltip ? text(ctx.texts, row.tooltip) : ""
  return r
}

/** The panel's buttons, under the rows: `label` and `tooltip` are keys of i18n/. */
export var PANEL_BUTTONS = [{ id: "test", label: "ui.panel.button.test", tooltip: "ui.panel.tip.test" },
                            { id: "openConfig", label: "ui.panel.button.openConfig", tooltip: "ui.panel.tip.openConfig" }]

/** The buttons behind "More settings", as PANEL_BUTTONS. */
export var PANEL_MORE_BUTTONS = [{ id: "save", label: "ui.panel.button.saveConfig", tooltip: "ui.panel.tip.saveConfig" },
                                 { id: "reset", label: "ui.panel.button.resetSettings", tooltip: "ui.panel.tip.resetSettings" },
                                 { id: "terminal", label: "ui.panel.button.terminal", tooltip: "ui.panel.tip.terminal" }]

/**
 * The panel's content for a status: header, sections with their rows, and buttons. Never a
 * meeting's title, place, calendar or link: the status has none, and of the agenda only
 * `nextStart`, `agendaSource` and `agendaSources` are read. With no next start, no source in use
 * and OmaCal's command not found, the header line says "OmaCal not found" and `header.caption` says
 * what to do, as plain text. With the calendar file as the source, `header.tip` says its age, and
 * `header.caption` its age or its error. Both are "" otherwise.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {*} status Service.statusObject(), or the parsed `status` reply; null before any.
 * @param {number} nowMs Now, epoch milliseconds.
 * Each row is marked `always` (PANEL_ALWAYS), and has `labelValue`: what the panel shows after
 * its label (the separator and `display`), or "". `moreChanged` is whether a row behind "More settings"
 * was set here or the pool has an exclusion. `fileLine` is "" unless something "Save to config
 * file" would move into ominous.json is set outside it (a source "panel" or "saved"); the pool
 * does not count, as saving leaves it in the panel.
 *
 * @returns {{ready: boolean, header: {title: string, line: string, tip: string}, tooltip: string,
 *     sections: {title: string, rows: Object<string, *>[]}[], buttons: {id: string, label: string, tooltip?: string}[],
 *     moreButtons: {id: string, label: string, tooltip: string}[], moreChanged: boolean,
 *     moreLabels: {open: string, closed: string}, fileLine: string}}
 */
export function panelModel(texts, status, nowMs) {
  var header = panelHeader(texts, status, nowMs)
  if (!statusReady(status))
    return { ready: false, header: header, tooltip: PANEL_TITLE, sections: [], buttons: [], moreButtons: [],
             moreChanged: false, moreLabels: moreLabels(texts, false), fileLine: "" }
  var ctx = panelContext(texts, status)
  var sections = PANEL_ROWS.map(function(sec) {
    var rows = sec.rows.map(function(row) { return panelRow(ctx, row) }).filter(function(r) { return r !== null })
    return { title: text(texts, sec.title), rows: /** @type {Object<string, *>[]} */ (rows) }
  })
  var changedBehind = ctx.excluded.length > 0 || sections.some(function(sec) {
    return sec.rows.some(function(r) { return !r.always && r.resettable === true })
  })
  var outsideFile = Object.keys(ctx.sources).some(function(k) { return ctx.sources[k] === "panel" || ctx.sources[k] === "saved" })
  return { ready: true, header: header, tooltip: line(texts, isolate(texts, PANEL_TITLE) + SEPARATOR + isolate(texts, header.line)),
           sections: sections, buttons: panelButtons(texts, PANEL_BUTTONS), moreButtons: panelButtons(texts, PANEL_MORE_BUTTONS),
           moreChanged: changedBehind, moreLabels: moreLabels(texts, changedBehind), fileLine: outsideFile ? panelText(texts, "ui.panel.unsaved") : "" }
}

/** The header's words for each error kind of a calendar file read. */
export var CALENDAR_FILE_CAPTIONS = { tooLarge: "ui.panel.file.tooLarge", unreadable: "ui.panel.file.unreadable",
                                      timedOut: "ui.panel.file.timedOut" }

/**
 * What the header says of the calendar file as the source: how old its last change is, taken as
 * its export, in calendar days of local time, or why its last read failed and what to do.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {{error: string, changedAt: ?string}} file `status.agendaSources.calendarFile`.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {{caption: string, tip: string}} The caption under the header line, and the line's
 *     tooltip.
 */
export function calendarFileNote(texts, file, nowMs) {
  var changed = typeof file.changedAt === "string" ? Date.parse(file.changedAt) : NaN
  var days = isFinite(changed) ? Math.max(0, Math.round((Date.parse(localDay(nowMs, 0)) - Date.parse(localDay(changed, 0))) / 86400000)) : -1
  // Which texts say the age: none known, today, or a number of days.
  var age = days < 0 ? { caption: "ui.panel.file.unknownAge", tip: "ui.panel.tip.file" }
    : days === 0 ? { caption: "ui.panel.file.today", tip: "ui.panel.tip.fileToday" }
    : { caption: "ui.panel.file.days", tip: "ui.panel.tip.fileDays" }
  var failed = hasOwn(CALENDAR_FILE_CAPTIONS, file.error)
    ? CALENDAR_FILE_CAPTIONS[/** @type {keyof typeof CALENDAR_FILE_CAPTIONS} */ (file.error)] : ""
  return { caption: text(texts, failed || age.caption, [days]), tip: text(texts, age.tip, [days]) }
}

/**
 * The panel's header: its title, and the next meeting, "starting" before the service is ready,
 * or OmaCal missing and, in the caption, what to do about it.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {*} status Service.statusObject(), or the parsed `status` reply; null before any.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {{title: string, line: string, tip: string, caption: string}} caption "" unless the
 *     calendar file is the source or OmaCal is missing.
 */
export function panelHeader(texts, status, nowMs) {
  if (!statusReady(status))
    return { title: PANEL_TITLE, line: text(texts, "ui.panel.header.starting"), tip: "", caption: "" }
  var sources = status.agendaSources || {}
  var file = status.agendaSource === CALENDAR_FILE_SOURCE.name && sources.calendarFile
  var note = file ? calendarFileNote(texts, file, nowMs) : { tip: "", caption: "" }
  var startMs = typeof status.nextStart === "string" ? Date.parse(status.nextStart) : NaN
  if (isFinite(startMs))
    return { title: PANEL_TITLE, line: text(texts, "ui.panel.header.next", [clockLabel(texts, startMs, nowMs)]),
             tip: note.tip, caption: note.caption }
  if (status.agendaSource === "" && sources.omacal && sources.omacal.error === "notFound")
    return { title: PANEL_TITLE, line: text(texts, "ui.panel.header.noOmacal"), tip: "",
             caption: text(texts, "ui.panel.header.noOmacalFix", ["~/" + CALENDAR_FILE_PATH]) }
  return { title: PANEL_TITLE, line: text(texts, "ui.panel.header.none"), tip: note.tip, caption: note.caption }
}

/**
 * Whether a status is a ready one the panel can read: ready, with a config object.
 *
 * @param {*} status Service.statusObject(), or the parsed `status` reply; null before any.
 * @returns {boolean}
 */
export function statusReady(status) {
  return Boolean(status) && status.ready === true && Boolean(status.config) && typeof status.config === "object"
}

/**
 * Buttons as the panel shows them, their texts in place of the keys.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {{id: string, label: string, tooltip: string}[]} buttons PANEL_BUTTONS or PANEL_MORE_BUTTONS.
 * @returns {{id: string, label: string, tooltip: string}[]}
 */
export function panelButtons(texts, buttons) {
  return buttons.map(function(b) { return { id: b.id, label: text(texts, b.label), tooltip: panelText(texts, b.tooltip) } })
}

// ---------------------------------------------------------------- After a save or a reset

/**
 * A name in a line about a save or a reset, cleaned: a key can come from ominous.json.
 *
 * @param {string} name The name.
 * @returns {string}
 */
function resultValue(name) { return cleanText(name, RESULT_LINE_MAX) }

/**
 * The line of a save or a reset that went through: another one when a state file kept its values.
 *
 * @param {string} done The key when every file was cleared.
 * @param {string} uncleared The key when some were not; it takes their names.
 * @returns {(texts: Texts, o: {failed: string[]}) => string}
 */
export function doneLine(done, uncleared) {
  return function(texts, o) { return o.failed.length > 0 ? text(texts, uncleared, [list(texts, o.failed.map(resultValue))]) : text(texts, done) }
}

/** The panel's line when a command is refused before it runs. */
export var REFUSED_LINES = { demo: "ui.panel.result.demo", "not-ready": "ui.panel.result.notReady" }

/** The most of a result the panel shows, in characters: every line of its own fits (resultLine). */
export var RESULT_LINE_MAX = 400

// The refused keys a result names; the rest are counted. ominous.json can hold any number.
var RESULT_KEYS_MAX = 5

/**
 * The panel's line for each outcome (OUTCOMES) of the two commands whose result it shows: a save,
 * and a reset of every setting. A test ties the kinds.
 *
 * @type {{save: Record<typeof OUTCOMES.save[number], (texts: Texts, o: CommandOutcomes["save"]) => string>,
 *     reset: {all: (texts: Texts, o: CommandOutcomes["reset"]) => string}}}
 */
export var RESULT_LINES = {
  save: {
    unreadable: function(texts) { return text(texts, "ui.panel.result.unreadable") },
    changed: function(texts) { return text(texts, "ui.panel.result.changed") },
    "too-big": function(texts) { return text(texts, "ui.panel.result.tooBig") },
    invalid: function(texts) { return text(texts, "ui.panel.result.invalid") },
    ignored: function(texts, o) {
      var more = o.keys.length - RESULT_KEYS_MAX
      return text(texts, more > 0 ? "ui.panel.result.ignoredMore" : "ui.panel.result.ignored", [list(texts, o.keys.slice(0, RESULT_KEYS_MAX).map(function(k) { return resultValue(keysToFix([k])) })), more])
    },
    "not-written": function(texts, o) { return text(texts, "ui.panel.result.notWritten", [resultValue(o.file)]) },
    restored: function(texts) { return text(texts, "ui.panel.result.restored") },
    "not-restored": function(texts) { return text(texts, "ui.panel.result.notRestored") },
    nothing: doneLine("ui.panel.result.nothing", "ui.panel.result.nothingUncleared"),
    saved: doneLine("ui.panel.result.saved", "ui.panel.result.savedUncleared")
  },
  reset: { all: doneLine("ui.panel.result.reset", "ui.panel.result.resetUncleared") }
}

/**
 * The line the panel shows after a command; the terminal words the same outcome in its own way
 * (replyText). A name in it can come from ominous.json: each is cleaned here (resultValue), as the
 * line may hold direction characters of ours.
 *
 * @param {Texts} texts The texts in the language in use.
 * @param {string} verb The command.
 * @param {*} outcome What the service's command() returned.
 * @returns {string} "" for an outcome the panel does not show.
 */
export function resultLine(texts, verb, outcome) {
  if (hasOwn(REFUSED_LINES, outcome.kind)) return text(texts, REFUSED_LINES[/** @type {keyof typeof REFUSED_LINES} */ (outcome.kind)])
  /** @type {Object<string, (texts: Texts, o: *) => string>} */
  var lines = hasOwn(RESULT_LINES, verb) ? RESULT_LINES[/** @type {keyof typeof RESULT_LINES} */ (verb)] : {}
  return hasOwn(lines, outcome.kind) ? lines[outcome.kind](texts, outcome) : ""
}
