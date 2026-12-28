// The bar panel: its model (rows, labels, the Join hosts menu), the commands it may run, and
// the panel demo.

import { agendaErrorText } from "./agenda.mjs"
import { HOLD_MAX_SECONDS, clockLabel } from "./card.mjs"
import { isCharacterName, localDay, rotationPool } from "./characters.mjs"
import { LATEST_EPOCH, MODES, STRATEGY_NAMES, defaultsFor, isStrategy, isVeil } from "./config.mjs"
import { VEIL_THEME_WORD, configSources, fileValues, setSpec, withOverrides } from "./overrides.mjs"
import { FALLBACK_EMOJI, STRATEGY_GROUPS, themeEmoji } from "./themes.mjs"
import { CALENDAR_FILE_PATH, CALENDAR_FILE_SOURCE } from "./sources/calendar-file.mjs"
import { OMACAL_SOURCE } from "./sources/omacal.mjs"
import { CALENDAR_TEXT_MAX, DEFAULT_JOIN_HOSTS, JOIN_DIFF_KEYS, JOIN_SERVICE_NAMES, OPTIONAL_JOIN_HOSTS, cleanText, clone, hasOwn, hostsOfServices, isServiceHost, sameJson, serviceHostsIn, valuesByName } from "./values.mjs"
/** @import { AgendaError, AgendaSourceName, ReadResult } from "./agenda.mjs" */
/** @import { Config, ThemeChoice } from "./config.mjs" */
/** @import { ConfigSource } from "./overrides.mjs" */

// ---------------------------------------------------------------- Bar panel
// What the bar panel shows, built from the `status` object (Service.statusObject, or the JSON of
// the `status` command on a bar without the service). Every string the panel shows comes from
// here; terms follow docs/glossary.md.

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
 * @property {string} label
 * @property {PanelControl} control  How the row is drawn.
 * @property {string} [tooltip]
 */

/**
 * @typedef {Object} BuiltRow  What a builder of ROW_BUILDERS gives.
 * @property {Object<string, *>} row  The row's own fields.
 * @property {boolean} beside  Whether its `display` shows beside the label, as its control does
 *   not show the value.
 */

/**
 * The panel's sections in order, and their rows.
 *
 * @type {{title: string, rows: PanelRowSpec[]}[]}
 */
export var PANEL_ROWS = [
  { title: "Meetings", rows: [
    { key: "onlyWithLink", label: "Only meetings with a link", control: "toggle",
      tooltip: "Cards only for meetings that have a join link." },
    { key: "calendars", label: "Calendars", control: "calendars",
      tooltip: "The calendars whose meetings get a card." },
    { key: "joinHosts", label: "Join hosts", control: "joinHosts",
      tooltip: "Meeting sites where Join is the first choice on the card." }] },
  { title: "Character", rows: [
    { key: "mode", label: "Mode", control: "mode",
      tooltip: "Professional or playful card; M on the card switches it too." },
    { key: "themes.playful", label: "Playful character", control: "playful",
      tooltip: "The playful character, or a strategy that picks one for each card." },
    { key: "next", label: "Next character", control: "next",
      tooltip: "The character of the next playful card." },
    { key: "pool", label: "Picked from", control: "pool",
      tooltip: "The characters the strategy picks from: the pool." }] },
  { title: "Timing", rows: [
    { key: "leadSeconds", label: "Card appears", control: "seconds",
      tooltip: "How long before the start the card appears." },
    { key: "tenseSeconds", label: "Turns tense", control: "seconds",
      tooltip: "The card has three phases: relaxed when it appears, tense near the start, angry once the meeting has begun. This is when tense starts." },
    { key: "fullTenseIntro", label: "Full tense intro", control: "toggle",
      tooltip: "Lets the tense phase (the second of three: relaxed, tense, angry) start a little earlier, so the character's tense animation plays from its beginning." }] },
  { title: "Card", rows: [
    { key: "dim", label: "Veil", control: "veil",
      tooltip: "How dark the screen around the card gets." },
    { key: "returnWhenStarted", label: "Back from another monitor at start", control: "toggle",
      tooltip: "A card you moved to another monitor comes back to yours when the meeting starts." }] }
]

/**
 * The rows the panel always shows; every other one waits behind "More settings". `next` shows
 * only with a strategy.
 */
export var PANEL_ALWAYS = ["onlyWithLink", "calendars", "mode", "themes.playful", "next", "leadSeconds"]

/** Every other string the panel shows. */
export var PANEL_TEXT = {
  title: "Ominous",
  nextMeeting: "Next meeting",
  noMeeting: "No meeting ahead",
  starting: "Ominous is starting",
  omacalMissing: "OmaCal not found",
  omacalMissingTip: "Ominous reads your meetings from OmaCal, and the omacal command was not found. "
    + "Install OmaCal from omacal.app; Ominous does not install it. Or save an export of your calendar as ~/"
    + CALENDAR_FILE_PATH + ".",
  fileCaption: "Calendar file",
  fileCaptionToday: "from today",
  fileCaptionDay: "1 day old",
  fileCaptionDays: "days old",
  fileTip: "From your calendar file",
  fileTipToday: "exported today",
  fileTipDay: "exported 1 day ago",
  fileTipExported: "exported",
  fileTipDays: "days ago",
  fileTooLarge: "Calendar file too large",
  fileUnreadable: "Calendar file unreadable",
  fileTimedOut: "Calendar file timed out",
  omacalChoiceKept: "Your OmaCal calendar choice is kept",
  allCalendars: "All calendars",
  all: "All",
  choose: "Choose",
  builtIn: "Built-in list",
  fileList: "Your list from ominous.json",
  changes: "changes",
  optional: "optional",
  added: "added by you; untick to remove",
  addHost: "Add host, such as meet.example.com",
  badHost: "Not a host name: write only the host, such as meet.example.com",
  resetGives: "Set here; Reset gives",
  theme: "Theme",
  custom: "Custom",
  professional: "Professional",
  playful: "Playful",
  strategies: "Strategies",
  characters: "Characters",
  reset: "Reset",
  secondsBefore: "s before",
  never: "Never",
  testCard: "Test card",
  openConfig: "Open config",
  testCardTip: "A made-up meeting one minute away: all three phases in a minute. Card appears is for real meetings.",
  openConfigTip: "Opens ominous.json in your editor. Choices made here still win over it until you save them.",
  moreTip: "The other settings, and the buttons to save, reset and list the terminal commands.",
  saveConfigTip: "Moves the choices made here into ominous.json, keeping the old file as ominous.json.bak. Asks first.",
  resetSettingsTip: "Brings every setting back to ominous.json or the default, the mode too; the pool stays. Asks first.",
  terminalCommandsTip: "Opens a terminal with every Ominous command, and a prompt to try them.",
  resetTip: "Set here: Reset brings back the value of ominous.json or the default.",
  fileLine: "Set here, not in the config file yet",
  fileLineTip: "Settings made here win over ominous.json until you save them: More settings, Save to config file.",
  more: "More settings",
  moreOpenMark: "\u25be",
  moreClosedMark: "\u25b8",
  moreHint: "some changed here",
  poolCaption: "Untick a character to leave it out; two always stay in.",
  saveConfig: "Save to config file",
  resetSettings: "Reset settings",
  terminalCommands: "Terminal commands",
  cancel: "Cancel",
  save: "Save",
  saveConfirm: "Save the choices made here into ominous.json?\n\nThe old file is kept as ominous.json.bak, "
    + "the only copy of its comments, until the next save. Close ominous.json in your editor first, without "
    + "saving. The card's mode moves into the file; the character pool stays in the panel.",
  resetConfirm: "Reset every setting made here? Each goes back to ominous.json or the default, and the mode "
    + "chosen on the card goes back to the file's. The character pool stays.",
  separator: " \u00b7 "
}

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
 * The "More settings" button's text, open and closed: the mark and the label, and closed, the
 * hint when something was set behind it.
 *
 * @param {string} hint The model's moreHint, "" for none.
 * @returns {{open: string, closed: string}}
 */
export function moreLabels(hint) {
  return { open: PANEL_TEXT.moreOpenMark + " " + PANEL_TEXT.more,
           closed: PANEL_TEXT.moreClosedMark + " " + PANEL_TEXT.more + (hint !== "" ? PANEL_TEXT.separator + hint : "") }
}

/**
 * The commands for the pool menu's ticks: `include` for each name ticked again, then `exclude`
 * for each unticked, so the pool never drops below two on the way. Fewer than two ticked gives
 * none: the menu goes back to the pool in use.
 *
 * @param {*} ticked The menu's ticked names; untrusted.
 * @param {{name: string, excluded: boolean}[]} items The pool row's items (panelModel).
 * @returns {string[][]} [verb, name] pairs, in order.
 */
export function poolCommands(ticked, items) {
  var on = (Array.isArray(ticked) ? ticked : []).map(String)
  var known = items.filter(function(i) { return on.indexOf(i.name) >= 0 })
  if (known.length < 2) return []
  var include = items.filter(function(i) { return i.excluded && on.indexOf(i.name) >= 0 }).map(function(i) { return ["include", i.name] })
  var exclude = items.filter(function(i) { return !i.excluded && on.indexOf(i.name) < 0 }).map(function(i) { return ["exclude", i.name] })
  return include.concat(exclude)
}

/**
 * The `set` argument the Calendars menu saves for the ticked calendars, or "" when none is ticked:
 * no tick would mean all calendars, so nothing is saved and the menu shows the ticks in use again.
 *
 * @param {string[]} picked The ticked calendars' values.
 * @returns {string}
 */
export function calendarsCommand(picked) {
  return picked.length === 0 ? "" : setSpec("calendars", picked)
}

/**
 * @typedef {Object} PanelContext  What the row builders read of a status, checked once.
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
 * @param {*} status A ready status.
 * @returns {PanelContext}
 */
export function panelContext(status) {
  var cfg = status.config
  var known = panelCharacters(status)
  var characters = known.characters
  var excluded = (Array.isArray(status.excluded) ? status.excluded : []).filter(isCharacterName)
  /** @param {*} n @returns {boolean} A name the panel may show for a mode: a character or a strategy. */
  var modeName = function(n) { return isCharacterName(n) || isStrategy(n) }
  var playful = status.themes && modeName(status.themes.playful) ? status.themes.playful : ""
  var professional = status.themes && isCharacterName(status.themes.professional) ? status.themes.professional : ""
  return { status: status, cfg: cfg,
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
  var calText = function(list) { return list.length === 0 ? PANEL_TEXT.allCalendars : list.length + " / " + known.length }
  var r = settingRow(ctx, "calendars", chosen)
  if (ctx.status.agendaSource === CALENDAR_FILE_SOURCE.name) {
    // `calendars` names OmaCal's calendars: nothing to choose or write until OmaCal is back.
    r.all = true
    r.display = PANEL_TEXT.allCalendars
    r.resettable = false
    r.options = []
    r.menu = []
    r.chooseStart = []
    r.caption = (Array.isArray(ctx.status.calendarList) ? ctx.status.calendarList : []).map(function(/** @type {*} */ c) {
      return c ? cleanText(c.name, CALENDAR_TEXT_MAX) : ""
    }).join(PANEL_TEXT.separator)
    r.note = chosen.length > 0 ? PANEL_TEXT.omacalChoiceKept : ""
    return { row: r, beside: true }
  }
  r.all = chosen.length === 0
  r.display = calText(chosen)
  // Choose starts from the file's calendars, else all of them ticked: unticking is a choice.
  r.chooseStart = fileCals.length > 0 ? fileCals : known.map(function(k) { return k.value })
  if (r.resettable) r.note = PANEL_TEXT.resetGives + " " + calText(fileCals)
  r.options = [{ value: "all", label: PANEL_TEXT.all }, { value: "choose", label: PANEL_TEXT.choose }]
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
  var summary = function(changes) { return changes > 0 ? changes + " " + PANEL_TEXT.changes : fromFile ? PANEL_TEXT.fileList : PANEL_TEXT.builtIn }
  /** @type {Object<string, *>} */
  var r = { key: "joinHosts", value: menu.ticked, menu: menu.options,
            // What joinDifferences reads, and the keys Reset clears.
            base: joinBase,
            resetKeys: JOIN_DIFF_KEYS.slice(),
            resettable: JOIN_DIFF_KEYS.some(function(k) { return ctx.sources[k] === "panel" }),
            display: summary(JOIN_DIFF_KEYS.reduce(function(n, k) { return n + joinBase[k].length }, 0)) }
  if (r.resettable)
    r.note = PANEL_TEXT.resetGives + " " + summary(JOIN_DIFF_KEYS.reduce(function(n, k) { return n + (Array.isArray(file[k]) ? file[k].length : 0) }, 0))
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
  var groups = [{ kind: "character", title: PANEL_TEXT.characters, options: playfulCharacters(ctx).map(choice) },
                { kind: "strategy", title: PANEL_TEXT.strategies, options: STRATEGY_NAMES.map(choice) }]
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
  return { row: { key: "pool", items: items, caption: PANEL_TEXT.poolCaption,
                  menu: items.map(function(i) { return { value: i.name, label: emojiLabel(i.emoji, i.name) } }),
                  value: items.filter(function(i) { return !i.excluded }).map(function(i) { return i.name }),
                  display: ctx.inPool.length + " / " + items.length },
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
  r.display = never ? PANEL_TEXT.never : seconds + " " + PANEL_TEXT.secondsBefore
  // Beside the number field, which shows the number itself.
  r.unit = never ? PANEL_TEXT.never : PANEL_TEXT.secondsBefore
  return { row: r, beside: false }
}

/**
 * The veil row: the theme's veil, or a custom percent shown beside the label.
 *
 * @param {PanelContext} ctx The context.
 * @returns {BuiltRow}
 */
export function veilRow(ctx) {
  var dim = isVeil(ctx.cfg.dim) ? ctx.cfg.dim : null
  var r = settingRow(ctx, "dim", dim)
  r.percent = dim === null ? null : Math.round(/** @type {number} */ (dim) * 100)
  r.display = dim === null ? PANEL_TEXT.theme : r.percent + " %"
  r.options = [{ value: VEIL_THEME_WORD, label: PANEL_TEXT.theme }, { value: "custom", label: PANEL_TEXT.custom }]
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
                  options: MODES.map(function(m) { return { value: m, label: PANEL_TEXT[m] } }) },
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
 * control is unknown. `labelValue` is the display shown beside the label, for the rows whose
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
  r.label = row.label
  r.control = row.control
  r.labelValue = built.beside ? PANEL_TEXT.separator + r.display : ""
  r.always = PANEL_ALWAYS.indexOf(row.key) >= 0
  if (row.tooltip) r.tooltip = row.tooltip
  return r
}

/**
 * The panel's content for a status: header, sections with their rows, and buttons. Never a
 * meeting's title, place, calendar or link: the status has none, and of the agenda only
 * `nextStart`, `agendaSource` and `agendaSources` are read. With no next start, no source in use
 * and OmaCal's command not found, the header line says "OmaCal not found" and `header.tip` says
 * where to get it, as plain text. With the calendar file as the source, `header.tip` and
 * `header.caption` say its age or its error. `header.tip` is "" otherwise.
 *
 * @param {*} status Service.statusObject(), or the parsed `status` reply; null before any.
 * @param {number} nowMs Now, epoch milliseconds.
 * Each row is marked `always` (PANEL_ALWAYS), and has `labelValue`: what the panel shows after
 * its label (the separator and `display`), or "". `moreHint` is "" unless a row behind "More settings"
 * was set here or the pool has an exclusion. `fileLine` is "" unless something "Save to config
 * file" would move into ominous.json is set outside it (a source "panel" or "saved"); the pool
 * does not count, as saving leaves it in the panel.
 *
 * @returns {{ready: boolean, header: {title: string, line: string, tip: string}, tooltip: string,
 *     sections: {title: string, rows: Object<string, *>[]}[], buttons: {id: string, label: string, tooltip?: string}[],
 *     moreButtons: {id: string, label: string, tooltip: string}[], moreHint: string,
 *     moreLabels: {open: string, closed: string}, fileLine: string}}
 */
export function panelModel(status, nowMs) {
  var header = panelHeader(status, nowMs)
  if (!statusReady(status))
    return { ready: false, header: header, tooltip: PANEL_TEXT.title, sections: [], buttons: [], moreButtons: [],
             moreHint: "", moreLabels: moreLabels(""), fileLine: "" }
  var ctx = panelContext(status)
  var sections = PANEL_ROWS.map(function(sec) {
    var rows = sec.rows.map(function(row) { return panelRow(ctx, row) }).filter(function(r) { return r !== null })
    return { title: sec.title, rows: /** @type {Object<string, *>[]} */ (rows) }
  })
  var changedBehind = ctx.excluded.length > 0 || sections.some(function(sec) {
    return sec.rows.some(function(r) { return !r.always && r.resettable === true })
  })
  var outsideFile = Object.keys(ctx.sources).some(function(k) { return ctx.sources[k] === "panel" || ctx.sources[k] === "saved" })
  var moreHint = changedBehind ? PANEL_TEXT.moreHint : ""
  return { ready: true, header: header, tooltip: PANEL_TEXT.title + PANEL_TEXT.separator + header.line,
           sections: sections, buttons: PANEL_BUTTONS, moreButtons: PANEL_MORE_BUTTONS,
           moreHint: moreHint, moreLabels: moreLabels(moreHint), fileLine: outsideFile ? PANEL_TEXT.fileLine : "" }
}

/** The header's words for each error kind of a calendar file read. */
export var CALENDAR_FILE_CAPTIONS = { tooLarge: PANEL_TEXT.fileTooLarge, unreadable: PANEL_TEXT.fileUnreadable,
                                      timedOut: PANEL_TEXT.fileTimedOut }

/**
 * What the header says of the calendar file as the source: how old its last change is, taken as
 * its export, in calendar days of local time, or why its last read failed.
 *
 * @param {{error: string, changedAt: ?string}} file `status.agendaSources.calendarFile`.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {{caption: string, tip: string}} The caption under the header line, and the line's
 *     tooltip.
 */
export function calendarFileNote(file, nowMs) {
  var changed = typeof file.changedAt === "string" ? Date.parse(file.changedAt) : NaN
  var days = isFinite(changed) ? Math.max(0, Math.round((Date.parse(localDay(nowMs, 0)) - Date.parse(localDay(changed, 0))) / 86400000)) : -1
  var age = days === 0 ? PANEL_TEXT.fileCaptionToday : days === 1 ? PANEL_TEXT.fileCaptionDay : days + " " + PANEL_TEXT.fileCaptionDays
  var since = days === 0 ? PANEL_TEXT.fileTipToday : days === 1 ? PANEL_TEXT.fileTipDay : PANEL_TEXT.fileTipExported + " " + days + " " + PANEL_TEXT.fileTipDays
  var failed = hasOwn(CALENDAR_FILE_CAPTIONS, file.error)
    ? CALENDAR_FILE_CAPTIONS[/** @type {keyof typeof CALENDAR_FILE_CAPTIONS} */ (file.error)] : ""
  return { caption: failed || (days < 0 ? PANEL_TEXT.fileCaption : PANEL_TEXT.fileCaption + ", " + age),
           tip: days < 0 ? PANEL_TEXT.fileTip : PANEL_TEXT.fileTip + ", " + since }
}

/**
 * The panel's header: its title, and the next meeting, "starting" before the service is ready,
 * or OmaCal missing with a tip.
 *
 * @param {*} status Service.statusObject(), or the parsed `status` reply; null before any.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {{title: string, line: string, tip: string, caption: string}} caption "" unless the
 *     calendar file is the source.
 */
export function panelHeader(status, nowMs) {
  if (!statusReady(status))
    return { title: PANEL_TEXT.title, line: PANEL_TEXT.starting, tip: "", caption: "" }
  var sources = status.agendaSources || {}
  var file = status.agendaSource === CALENDAR_FILE_SOURCE.name && sources.calendarFile
  var note = file ? calendarFileNote(file, nowMs) : { tip: "", caption: "" }
  var startMs = typeof status.nextStart === "string" ? Date.parse(status.nextStart) : NaN
  if (isFinite(startMs))
    return { title: PANEL_TEXT.title, line: PANEL_TEXT.nextMeeting + " " + clockLabel(startMs, nowMs),
             tip: note.tip, caption: note.caption }
  if (status.agendaSource === "" && sources.omacal && sources.omacal.error === "notFound")
    return { title: PANEL_TEXT.title, line: PANEL_TEXT.omacalMissing, tip: PANEL_TEXT.omacalMissingTip, caption: "" }
  return { title: PANEL_TEXT.title, line: PANEL_TEXT.noMeeting, tip: note.tip, caption: note.caption }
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

/** The panel's buttons, under the rows. */
export var PANEL_BUTTONS = [{ id: "test", label: PANEL_TEXT.testCard, tooltip: PANEL_TEXT.testCardTip },
                            { id: "openConfig", label: PANEL_TEXT.openConfig, tooltip: PANEL_TEXT.openConfigTip }]

/** The buttons behind "More settings". */
export var PANEL_MORE_BUTTONS = [{ id: "save", label: PANEL_TEXT.saveConfig, tooltip: PANEL_TEXT.saveConfigTip },
                                 { id: "reset", label: PANEL_TEXT.resetSettings, tooltip: PANEL_TEXT.resetSettingsTip },
                                 { id: "terminal", label: PANEL_TEXT.terminalCommands, tooltip: PANEL_TEXT.terminalCommandsTip }]

/**
 * The kinds of entry of the Join hosts menu: a value is `<kind>:<name>` (menuValue), read back
 * by parseMenuValue.
 */
export var MENU_PREFIXES = ["service", "host"]

/**
 * One entry's value in the Join hosts menu.
 *
 * @param {"service"|"host"} kind A kind of MENU_PREFIXES.
 * @param {string} name The service's name or the host.
 * @returns {string}
 */
export function menuValue(kind, name) { return kind + ":" + name }

/**
 * The kind and the name of a menu value; `kind` "" for a value no menu gives.
 *
 * @param {string} value A menu value.
 * @returns {{kind: string, name: string}}
 */
export function parseMenuValue(value) {
  var v = String(value)
  var colon = v.indexOf(":")
  var kind = colon > 0 ? v.slice(0, colon) : ""
  return MENU_PREFIXES.indexOf(kind) >= 0 ? { kind: kind, name: v.slice(colon + 1) } : { kind: "", name: "" }
}

/**
 * The bar panel's Join hosts menu: one entry per service of the base list (`service:<name>`),
 * the base's other hosts, the optional hosts and the added ones (`host:<host>`), and which are
 * ticked now. Removing a single host of a ticked service stays as it is.
 *
 * @param {Config} cfg The effective config.
 * @returns {{options: {value: string, label: string, description: string}[], ticked: string[]}}
 */
export function joinChoices(cfg) {
  /** @type {{value: string, label: string, description: string}[]} */
  var options = []
  /** @type {string[]} */
  var ticked = []
  joinEntries(cfg).forEach(function(e) {
    // The first entry of a value names it; any later one only ticks it.
    if (!options.some(function(o) { return o.value === e.value })) options.push({ value: e.value, label: e.label, description: e.description })
    if (e.on && ticked.indexOf(e.value) < 0) ticked.push(e.value)
  })
  return { options: options, ticked: ticked }
}

/**
 * The Join hosts menu's entries in order, a value possibly more than once: the services of the
 * base list, the base's other hosts, the hosts added, then the optional ones.
 *
 * @param {Config} cfg The effective config.
 * @returns {{value: string, label: string, description: string, on: boolean}[]}
 */
export function joinEntries(cfg) {
  var baseHosts = cfg.joinHosts || []
  var removedServices = cfg.joinServicesRemove || []
  var removed = cfg.joinHostsRemove || []
  /** @param {string} h @param {string} description @param {boolean} on */
  var host = function(h, description, on) { return { value: menuValue("host", h), label: h, description: description, on: on } }
  var services = JOIN_SERVICE_NAMES.filter(function(name) { return serviceHostsIn(name, baseHosts).length > 0 }).map(function(name) {
    return { value: menuValue("service", name), label: name, description: serviceHostsIn(name, baseHosts).join(", "),
             on: removedServices.indexOf(name) < 0 }
  })
  var others = baseHosts.filter(function(h) { return !isServiceHost(h) })
    .map(function(h) { return host(h, "", removed.indexOf(h) < 0) })
  var added = (cfg.joinHostsAdd || []).map(function(h) { return host(h, PANEL_TEXT.added, true) })
  var optional = OPTIONAL_JOIN_HOSTS.map(function(h) { return host(h, PANEL_TEXT.optional, false) })
  return services.concat(others, added, optional)
}

/**
 * The three difference keys for the Join hosts menu's ticked entries (joinChoices' values).
 *
 * @param {string[]} ticked The ticked values, `service:<name>` or `host:<host>`.
 * @param {Config} cfg The effective config the menu was built from.
 * @returns {{joinServicesRemove: string[], joinHostsAdd: string[], joinHostsRemove: string[]}}
 */
export function joinDifferences(ticked, cfg) {
  var on = (Array.isArray(ticked) ? ticked : []).map(String)
  var servicesRemove = joinServicesRemoved(on, cfg)
  return { joinServicesRemove: servicesRemove, joinHostsAdd: joinHostsAdded(on, cfg, servicesRemove),
           joinHostsRemove: joinHostsRemoved(on, cfg) }
}

/**
 * The services to remove: those of the menu left unticked, and those removed before that the
 * base list lacks, so a later default does not bring them back.
 *
 * @param {string[]} on The ticked menu values.
 * @param {Config} cfg The effective config.
 * @returns {string[]}
 */
export function joinServicesRemoved(on, cfg) {
  var baseHosts = cfg.joinHosts || []
  var unticked = joinChoices(cfg).options.map(function(o) { return parseMenuValue(o.value) }).filter(function(entry) {
    return entry.kind === "service" && on.indexOf(menuValue("service", entry.name)) < 0
  }).map(function(entry) { return entry.name })
  var kept = (cfg.joinServicesRemove || []).filter(function(n) {
    return on.indexOf(menuValue("service", n)) < 0 && serviceHostsIn(n, baseHosts).length === 0
  })
  return unticked.concat(kept.filter(function(n, i) { return unticked.indexOf(n) < 0 && kept.indexOf(n) === i }))
}

/**
 * The hosts to remove: service hosts removed before, and the base's other hosts left unticked;
 * a ticked host is never among them.
 *
 * @param {string[]} on The ticked menu values.
 * @param {Config} cfg The effective config.
 * @returns {string[]}
 */
export function joinHostsRemoved(on, cfg) {
  var before = (cfg.joinHostsRemove || []).filter(isServiceHost)
  var unticked = (cfg.joinHosts || []).filter(function(h) {
    return !isServiceHost(h) && on.indexOf(menuValue("host", h)) < 0
  })
  var all = before.concat(unticked.filter(function(h, i) { return before.indexOf(h) < 0 && unticked.indexOf(h) === i }))
  return all.filter(function(h) { return on.indexOf(menuValue("host", h)) < 0 })
}

/**
 * The hosts to add: each ticked host that the base list alone does not keep (a host of a
 * removed service is not kept).
 *
 * @param {string[]} on The ticked menu values.
 * @param {Config} cfg The effective config.
 * @param {string[]} servicesRemove The services removed (joinServicesRemoved).
 * @returns {string[]}
 */
export function joinHostsAdded(on, cfg, servicesRemove) {
  var baseHosts = cfg.joinHosts || []
  var removedByService = hostsOfServices(servicesRemove)
  var hosts = on.map(parseMenuValue).filter(function(entry) { return entry.kind === "host" && entry.name !== "" }).map(function(entry) { return entry.name })
  var added = hosts.filter(function(h) { return !(baseHosts.indexOf(h) >= 0 && removedByService.indexOf(h) < 0) })
  return added.filter(function(h, i) { return added.indexOf(h) === i })
}

/**
 * The `set` arguments the Join hosts menu sends for its ticks: one per difference key whose
 * list changed (joinDifferences), none for the others.
 *
 * @param {string[]} ticked The ticked values.
 * @param {*} base The row's `base` (panelModel): the effective `joinHosts` and the three keys.
 * @returns {string[]}
 */
export function joinHostsSpecs(ticked, base) {
  /** @type {Object<string, string[]>} */
  var next = joinDifferences(ticked, base)
  return JOIN_DIFF_KEYS.filter(function(k) { return !sameJson(next[k], base[k]) })
                       .map(function(k) { return setSpec(k, next[k]) })
}

// ---------------------------------------------------------------- Commands
// What each IPC command may do and when: the panel's commands, a demo's refusals and the wait
// for the service. Service.qml has one typed IPC function per verb (Quickshell needs them);
// a test ties the table to them and to command().

/**
 * @typedef {Object} Command  One IPC command's rules.
 * @property {boolean} panel Whether the bar panel may send it (Service.qml's command()).
 * @property {string=} demo "refuse" when a demo refuses it: it changes a setting or a file,
 *     opens a card or runs OmaCal.
 * @property {string} ready "service" (it waits until every file is read), "card" (also the
 *     playful theme's file) or "none". `hold` and `demo` act only on memory, write no file, and
 *     the live checks and capture tools call them right after a restart and in their cleanups,
 *     so they do not wait; `help`, `status` and `calendars` do not need the files.
 */

/** @type {Object<string, Command>} */
export var COMMANDS = {
  test: { panel: true, demo: "refuse", ready: "card" },
  preview: { panel: false, demo: "refuse", ready: "card" },
  themes: { panel: false, ready: "service" },
  next: { panel: false, ready: "service" },
  pin: { panel: true, demo: "refuse", ready: "service" },
  excluded: { panel: false, ready: "service" },
  exclude: { panel: true, demo: "refuse", ready: "service" },
  include: { panel: true, demo: "refuse", ready: "service" },
  defaults: { panel: false, ready: "service" },
  adopt: { panel: false, demo: "refuse", ready: "service" },
  theme: { panel: true, demo: "refuse", ready: "service" },
  set: { panel: true, demo: "refuse", ready: "service" },
  reset: { panel: true, demo: "refuse", ready: "service" },
  mode: { panel: true, demo: "refuse", ready: "service" },
  hold: { panel: false, ready: "none" },
  demo: { panel: false, ready: "none" },
  config: { panel: false, ready: "service" },
  save: { panel: true, demo: "refuse", ready: "service" },
  help: { panel: false, ready: "none" },
  calendars: { panel: true, demo: "refuse", ready: "none" },
  status: { panel: false, ready: "none" }
}

/**
 * One command's rules: only a string that is an own key of COMMANDS, so `__proto__`,
 * `constructor` or a non-string (the panel's verb can come from outside) is no command.
 *
 * @param {*} verb The verb; untrusted.
 * @returns {?Command} Its rules, or null.
 */
export function commandOf(verb) {
  return typeof verb === "string" && hasOwn(COMMANDS, verb) ? COMMANDS[verb] : null
}

/** What a refused command answers during a demo. */
export var DEMO_REFUSAL = "demo running: nothing changed"

/**
 * Why a command is refused now, in the order the service checks: a running demo that refuses
 * it, then a service (or card) not ready yet.
 *
 * @param {string} verb The command.
 * @param {{demo: boolean, ready: boolean, cardReady: boolean}} state Whether a demo runs, the
 *     service is ready, and a card can open.
 * @returns {string} The reply that refuses it, or "".
 */
export function commandRefusal(verb, state) {
  var c = commandOf(verb)
  if (!c) return ""
  if (state.demo && c.demo === "refuse") return DEMO_REFUSAL
  if ((c.ready === "service" && !state.ready) || (c.ready === "card" && !state.cardReady)) return "not ready yet, try again"
  return ""
}

// ---------------------------------------------------------------- Panel demo
// The `demo` command: the bar panel with synthetic data and a chosen look, for a bounded time,
// so it can be captured for the docs. Nothing here reads the user's files or OmaCal.

/** The longest demo, in seconds: the same bound as a hold. */
export var DEMO_MAX_SECONDS = HOLD_MAX_SECONDS

/**
 * The scenes, in the order the error names them. Each is in playful mode with the latest
 * defaults, except for what it names: the playful theme or strategy, the excluded characters,
 * the next character, the values set from the panel (`overrides`), and the panel's `look`.
 * "Picked from" is a row behind "More settings", so `strategy` opens it.
 *
 * `look.top` is what the panel's view shows at its top, since with "More settings" open the
 * panel scrolls: "" for its own top, "more" for "More settings", or a row's key for that row's
 * section ("mode": the Character section). A row, never a number of pixels, so it stays right
 * as the theme's font or the rows change.
 *
 * `source` is the meetings' source: in `file`, the calendar file, named work@example.com and
 * changed three days before the demo began.
 *
 * @type {Object<string, {playful: string, exclude: string[], next: string, overrides: Object<string, *>,
 *     source: AgendaSourceName, look: {moreOpen: boolean, top: string}}>}
 */
export var DEMO_SCENES = {
  basic: { playful: "marine", exclude: [], next: "", overrides: {}, source: "omacal", look: { moreOpen: false, top: "" } },
  more: { playful: "marine", exclude: [], next: "", overrides: {}, source: "omacal", look: { moreOpen: true, top: "more" } },
  strategy: { playful: "shuffle", exclude: ["boss"], next: "shiba", overrides: {}, source: "omacal",
              look: { moreOpen: true, top: "mode" } },
  changed: { playful: "marine", exclude: [], next: "", source: "omacal",
             overrides: { leadSeconds: 120, calendars: ["work@example.com"], dim: 0.8 }, look: { moreOpen: false, top: "" } },
  file: { playful: "marine", exclude: [], next: "", overrides: {}, source: "calendarFile", look: { moreOpen: false, top: "" } }
}

/** The shipped characters and their emoji (themes/<name>.json), the only ones a demo lists. */
export var DEMO_CHARACTERS = [{ name: "boss", emoji: "👔" }, { name: "marine", emoji: "🪖" },
                       { name: "shiba", emoji: "🐕" }]

/** OmaCal's calendars as a demo lists them (the shape of parseCalendars's list). */
export var DEMO_CALENDARS = [{ name: "Personal", value: "personal" }, { name: "work@example.com", value: "work@example.com" }]

/** The commands refused while a demo runs (COMMANDS, `demo: "refuse"`). */
export var DEMO_REFUSED = Object.keys(COMMANDS).filter(function(v) { return COMMANDS[v].demo === "refuse" })

/**
 * Reads the `demo` command: `0` ends a demo; `"<scene> <seconds>"` starts one, a scene of
 * DEMO_SCENES and whole seconds from 1 to DEMO_MAX_SECONDS, digits only.
 *
 * @param {*} spec The argument, as typed; untrusted.
 * @returns {{scene: string, seconds: number}|{error: string}} The scene ("" to end) and its
 *     seconds, or why the argument is refused.
 */
export function demoCommand(spec) {
  var t = String(spec === undefined || spec === null ? "" : spec).trim()
  if (t === "0") return { scene: "", seconds: 0 }
  var m = /^([a-z]+)\s+([0-9]{1,2})$/.exec(t)
  var s = m ? Number(m[2]) : NaN
  if (!m || !hasOwn(DEMO_SCENES, m[1]) || !(s >= 1 && s <= DEMO_MAX_SECONDS))
    return { error: 'demo takes "<scene> <seconds>": a scene (' + Object.keys(DEMO_SCENES).join(", ")
                    + ") and whole seconds from 1 to " + DEMO_MAX_SECONDS + "; demo 0 ends it" }
  return { scene: m[1], seconds: s }
}

/**
 * The keys of the `status` reply outside a demo, in order (Service.statusObject); a demo's
 * status adds `demo`. statusJoin builds the reply in this order for both.
 */
export var STATUS_KEYS = ["ready", "config", "sources", "overrides", "fileValues", "ignoredOverrides", "unknownKeys",
                          "ignoredValues", "configError", "mode", "themes", "themeError", "defaults", "strategy", "next",
                          "excluded", "characters", "calendarList", "cardCharacter", "events", "upcomingAlertable",
                          "nextStart", "lastFetch", "lastError", "agendaSource", "agendaSources", "lastEvent", "lastEventAt", "holdSeconds", "demoScene",
                          "demoSeconds", "demoPanel"]

/**
 * The run's part of the status: readiness, the last log event, the hold and the demo.
 *
 * @param {{ready: boolean, lastEvent: string, lastEventAt: string, holdSeconds: number, demoScene: string, demoSeconds: number, demoPanel: *}} r The run's fields; lastEventAt
 *     "" when nothing was logged, demoPanel null outside a demo's panel.
 * @returns {Object<string, *>}
 */
export function statusRun(r) {
  return { ready: r.ready === true, lastEvent: r.lastEvent, lastEventAt: r.lastEventAt !== "" ? r.lastEventAt : null,
           holdSeconds: r.holdSeconds, demoScene: r.demoScene, demoSeconds: r.demoSeconds, demoPanel: r.demoPanel || null }
}

/**
 * The config's part of the status: the effective values, where each comes from, the file's own
 * values and what was ignored.
 *
 * @param {{config: Config, file: Config, overrides: Object<string, *>, ignoredOverrides: string[], setKeys: string[], savedMode: boolean, savedThemes: ThemeChoice, unknownKeys: string[], ignoredValues: string[], configError: string}} c The config read: the effective config,
 *     ominous.json's, the panel's overrides, the keys ominous.json sets, and what state.json
 *     and themes.json hold.
 * @returns {Object<string, *>}
 */
export function statusConfig(c) {
  return { config: c.config, sources: configSources(c.setKeys, c.overrides, c.savedMode, c.savedThemes),
           overrides: c.overrides, fileValues: fileValues(c.file), ignoredOverrides: c.ignoredOverrides,
           unknownKeys: c.unknownKeys, ignoredValues: c.ignoredValues, configError: c.configError }
}

/**
 * The characters' part of the status: the mode, the themes, the defaults' epoch and the
 * rotation.
 *
 * @param {{mode: string, themes: ThemeChoice, themeError: string, epoch: number, known: boolean, strategy: string, next: string, excluded: string[], characters: *[], cardCharacter: string}} c
 *     The service's choices; `known` whether the epoch was read.
 * @returns {Object<string, *>}
 */
export function statusCharacters(c) {
  return { mode: c.mode, themes: c.themes, themeError: c.themeError,
           defaults: { epoch: c.epoch, latest: LATEST_EPOCH, known: c.known }, strategy: c.strategy,
           next: c.next, excluded: c.excluded.slice(), characters: c.characters, cardCharacter: c.cardCharacter }
}

/**
 * @typedef {{error: (AgendaError | ""), exitCode?: number, changedMs: number, unreadEvents: number,
 *             calendars: {name: string, value: string}[]}} CalendarFileState
 *     The calendar file's last read for `status`: when the file last changed (0 for none), how
 *     many of its events were not read, and its calendars.
 */

/**
 * The agenda's part of the status: the calendars, the counts, the last fetch, the source in use
 * and each source's state. `calendarList` and `lastError` are those of the source in use, or
 * OmaCal's when none is.
 *
 * @param {{calendarList: *[], snapshot: {events: number, upcomingAlertable: number, nextStart: (string|null)}, lastFetchMs: number, source: (AgendaSourceName | ""), omacal: ReadResult, calendarFile: CalendarFileState}} a The agenda read;
 *     lastFetchMs 0 before the first fetch, source "" before the first.
 * @returns {Object<string, *>}
 */
export function statusAgenda(a) {
  var file = a.calendarFile
  var inUse = a.source === CALENDAR_FILE_SOURCE.name ? CALENDAR_FILE_SOURCE.name : OMACAL_SOURCE.name
  return { calendarList: inUse === OMACAL_SOURCE.name ? a.calendarList : file.calendars, events: a.snapshot.events, upcomingAlertable: a.snapshot.upcomingAlertable,
           nextStart: a.snapshot.nextStart, lastFetch: a.lastFetchMs ? new Date(a.lastFetchMs).toISOString() : null,
           lastError: agendaErrorText(inUse, inUse === OMACAL_SOURCE.name ? a.omacal : file),
           agendaSource: a.source,
           agendaSources: {
             omacal: { inUse: a.source === OMACAL_SOURCE.name, error: a.omacal.error },
             calendarFile: { inUse: a.source === CALENDAR_FILE_SOURCE.name, error: file.error,
                             changedAt: file.changedMs ? new Date(file.changedMs).toISOString() : null,
                             unreadEvents: file.unreadEvents } } }
}

/**
 * The status reply: the parts' keys in STATUS_KEYS order, and only those.
 *
 * @param {Object<string, *>[]} parts From statusRun, statusConfig, statusCharacters and statusAgenda.
 * @returns {Object<string, *>}
 */
export function statusJoin(parts) {
  var all = Object.assign.apply(null, /** @type {*} */ ([{}].concat(parts)))
  /** @type {Object<string, *>} */
  var out = {}
  STATUS_KEYS.forEach(function(k) { out[k] = all[k] })
  return out
}

/**
 * The whole status of a demo, in the shape of Service.statusObject (statusJoin, then `demo`),
 * from fixed values and the scene: nothing from ominous.json, the state files, OmaCal or the
 * user's themes. Only `run` describes the run itself. The next start is 30 minutes after the
 * demo began, at most 23:59 that day, so the header reads a plain time for the whole demo.
 *
 * @param {string} scene A scene of DEMO_SCENES.
 * @param {{ready: boolean, holdSeconds: number, demoStartMs: number, demoSeconds: number, demoPanel: *}} run The
 *     run's own fields: whether the service is ready, the hold's and the demo's seconds left,
 *     when the demo began (epoch milliseconds), and the panel's rectangle or null.
 * @returns {Object<string, *>}
 */
export function demoStatus(scene, run) {
  var sc = DEMO_SCENES[scene]
  var file = defaultsFor(LATEST_EPOCH)
  var start = new Date(run.demoStartMs)
  var fromFile = sc.source === CALENDAR_FILE_SOURCE.name
  // Calendar days, so the caption says "3 days old" across a change of offset too.
  var changedMs = fromFile ? new Date(start.getFullYear(), start.getMonth(), start.getDate() - 3, 12).getTime() : 0
  var fileCalendar = DEMO_CALENDARS.filter(function(c) { return fromFile && c.value === "work@example.com" })
  var lastMinute = new Date(start.getFullYear(), start.getMonth(), start.getDate(), 23, 59).getTime()
  var status = statusJoin([
    statusRun({ ready: run.ready, lastEvent: "", lastEventAt: "", holdSeconds: run.holdSeconds, demoScene: scene,
                demoSeconds: run.demoSeconds, demoPanel: run.demoPanel }),
    statusConfig({ config: withOverrides(file, sc.overrides), file: file, overrides: clone(sc.overrides),
                   ignoredOverrides: [], setKeys: [], savedMode: false,
                   savedThemes: sc.playful === file.themes.playful ? {} : { playful: sc.playful },
                   unknownKeys: [], ignoredValues: [], configError: "" }),
    statusCharacters({ mode: "playful", themes: { professional: file.themes.professional, playful: sc.playful },
                       themeError: "", epoch: LATEST_EPOCH, known: true,
                       strategy: isStrategy(sc.playful) ? sc.playful : "", next: sc.next, excluded: sc.exclude,
                       characters: DEMO_CHARACTERS.map(function(c) { return { name: c.name, emoji: c.emoji, source: "shipped" } }),
                       cardCharacter: "" }),
    statusAgenda({ calendarList: DEMO_CALENDARS.map(function(c) { return { name: c.name, value: c.value } }),
                   snapshot: { events: 1, upcomingAlertable: 1,
                               nextStart: new Date(Math.min(run.demoStartMs + 30 * 60000, lastMinute)).toISOString() },
                   lastFetchMs: run.demoStartMs, source: sc.source,
                   omacal: { error: fromFile ? /** @type {const} */ ("notFound") : "" },
                   calendarFile: { error: "", changedMs: changedMs, unreadEvents: 0, calendars: fileCalendar } }),
  ])
  status.demo = { scene: scene, look: { moreOpen: sc.look.moreOpen, top: sc.look.top } }
  return status
}

/**
 * Whether a command is refused while a demo runs (COMMANDS). `status`, `config`, `themes`,
 * `defaults`, `help`, `hold`, `demo` and the other commands that only print are not.
 *
 * @param {*} verb The command; untrusted.
 * @returns {boolean}
 */
export function demoRefuses(verb) {
  var c = commandOf(verb)
  return !!c && c.demo === "refuse"
}

/**
 * The panel card's place in a capture of its monitor: the logical rectangle and corner radius
 * times the screen's scale, the rectangle rounded outward so the whole card is inside.
 *
 * @param {{x: number, y: number, width: number, height: number}} rect In logical pixels.
 * @param {number} radius The corner radius, logical pixels.
 * @param {number} ratio The screen's devicePixelRatio; 1 when not a positive number.
 * @param {string} monitor The monitor's name.
 * @returns {{monitor: string, x: number, y: number, width: number, height: number, radius: number}}
 */
export function demoPanelRect(rect, radius, ratio, monitor) {
  var r = ratio > 0 ? ratio : 1
  var x = Math.floor(rect.x * r), y = Math.floor(rect.y * r)
  return { monitor: monitor, x: x, y: y, width: Math.ceil((rect.x + rect.width) * r) - x,
           height: Math.ceil((rect.y + rect.height) * r) - y, radius: Math.ceil(radius * r) }
}
