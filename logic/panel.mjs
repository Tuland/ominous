// The bar panel: its model (rows, labels, the Join hosts menu), the commands it may run, and
// the panel demo.

import { HOLD_MAX_SECONDS, clockLabel } from "./card.mjs"
import { isCharacterName, rotationPool } from "./characters.mjs"
import { LATEST_EPOCH, STRATEGY_NAMES, defaultsFor, isStrategy } from "./config.mjs"
import { configSources, fileValues, withOverrides } from "./overrides.mjs"
import { FALLBACK_EMOJI, STRATEGY_GROUPS, themeEmoji } from "./themes.mjs"
import { DEFAULT_JOIN_HOSTS, JOIN_SERVICES, JOIN_SERVICE_NAMES, OPTIONAL_JOIN_HOSTS, cleanText } from "./values.mjs"
/** @import { Config, ThemeChoice } from "./config.mjs" */

// ---------------------------------------------------------------- Bar panel
// What the bar panel shows, built from the `status` object (Service.statusObject, or the JSON of
// the `status` command on a bar without the service). Every string the panel shows comes from
// here; terms follow docs/glossary.md.

/**
 * The panel's sections in order, and their rows. `control` says how a row is drawn: toggle,
 * seconds, veil, list (read only), mode, playful, next or pool.
 *
 * @type {{title: string, rows: {key: string, label: string, control: string, tooltip?: string}[]}[]}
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
    + "Install OmaCal from omacal.app; Ominous does not install it.",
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
  return (Object.prototype.hasOwnProperty.call(emoji, name) && emoji[name]) || FALLBACK_EMOJI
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
  return picked.length === 0 ? "" : "calendars " + JSON.stringify(picked)
}

/**
 * The panel's content for a status: header, sections with their rows, and buttons. Never a
 * meeting's title, place, calendar or link: the status has none, and of the agenda only
 * `nextStart` and `lastError` are read. With no next start and a `lastError` of "omacal exited
 * with 127" (bash's "command not found", as readAgenda words it), the header line says "OmaCal
 * not found" and `header.tip` says where to get it, as plain text; `header.tip` is "" otherwise.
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
 *     moreButtons: {id: string, label: string, tooltip: string}[], moreHint: string, fileLine: string}}
 */
export function panelModel(status, nowMs) {
  var startMs = status && typeof status.nextStart === "string" ? Date.parse(status.nextStart) : NaN
  var line = isFinite(startMs) ? PANEL_TEXT.nextMeeting + " " + clockLabel(startMs, nowMs) : PANEL_TEXT.noMeeting
  if (!status || status.ready !== true || !status.config || typeof status.config !== "object")
    return { ready: false, header: { title: PANEL_TEXT.title, line: PANEL_TEXT.starting, tip: "" }, tooltip: PANEL_TEXT.title,
             sections: [], buttons: [], moreButtons: [], moreHint: "", fileLine: "" }
  var tip = ""
  if (!isFinite(startMs) && status.lastError === "omacal exited with 127") {
    line = PANEL_TEXT.omacalMissing
    tip = PANEL_TEXT.omacalMissingTip
  }
  var cfg = status.config
  var sources = status.sources && typeof status.sources === "object" ? status.sources : {}
  // Without the panel's values: what Reset gives back. An older status has none: the effective.
  var file = status.fileValues && typeof status.fileValues === "object" ? status.fileValues : cfg
  /** @type {Object<string, string>} */
  var emoji = {}
  /** @type {string[]} */
  var characters = []
  ;(Array.isArray(status.characters) ? status.characters : []).forEach(function(/** @type {*} */ c) {
    // The rotation's name check (isCharacterName): a parsed `status` reply is untrusted.
    if (!c || !isCharacterName(c.name)) return
    characters.push(c.name)
    emoji[c.name] = themeEmoji({ emoji: c.emoji })
  })
  var excluded = (Array.isArray(status.excluded) ? status.excluded : []).filter(isCharacterName)
  /** @param {*} n @returns {boolean} A name the panel may show for a mode: a character or a strategy. */
  var modeName = function(n) { return isCharacterName(n) || isStrategy(n) }
  var playful = status.themes && modeName(status.themes.playful) ? status.themes.playful : ""
  var professional = status.themes && isCharacterName(status.themes.professional) ? status.themes.professional : ""
  var strategy = isStrategy(playful)
  // The rotation's own rule (rotationPool), as the service's pool.
  var inPool = rotationPool(characters, professional, excluded)
  /** @param {string} key @param {*} value */
  var base = function(key, value) {
    return { key: key, value: value, source: sources[key] || "default", resettable: sources[key] === "panel" }
  }
  var sections = PANEL_ROWS.map(function(sec) {
    /** @type {Object<string, *>[]} */
    var rows = []
    sec.rows.forEach(function(row) {
      /** @type {Object<string, *>} */
      var r
      switch (row.control) {
      case "toggle":
        r = base(row.key, cfg[row.key] === true)
        break
      case "seconds":
        var sec2 = Number(cfg[row.key]) || 0
        r = base(row.key, sec2)
        r.display = row.key === "tenseSeconds" && sec2 === 0 ? PANEL_TEXT.never : sec2 + " " + PANEL_TEXT.secondsBefore
        // Beside the number field, which shows the number itself.
        r.unit = row.key === "tenseSeconds" && sec2 === 0 ? PANEL_TEXT.never : PANEL_TEXT.secondsBefore
        break
      case "veil":
        var dim = typeof cfg.dim === "number" && cfg.dim >= 0 && cfg.dim <= 1 ? cfg.dim : null
        r = base("dim", dim)
        r.percent = dim === null ? null : Math.round(dim * 100)
        r.display = dim === null ? PANEL_TEXT.theme : r.percent + " %"
        r.options = [{ value: "theme", label: PANEL_TEXT.theme }, { value: "custom", label: PANEL_TEXT.custom }]
        break
      case "calendars":
        var chosen = (Array.isArray(cfg.calendars) ? cfg.calendars : []).map(function(/** @type {*} */ v) { return cleanText(v, 80) })
                                                                       .filter(function(/** @type {string} */ v) { return v !== "" })
        // OmaCal's calendars, then any the config names that OmaCal no longer lists.
        var known = (Array.isArray(status.calendarList) ? status.calendarList : []).filter(function(/** @type {*} */ c) {
          return c && typeof c.value === "string" && typeof c.name === "string"
        }).map(function(/** @type {*} */ c) { return { value: cleanText(c.value, 80), label: cleanText(c.name, 80) } })
        chosen.forEach(function(/** @type {string} */ v) { if (!known.some(function(/** @type {{value: string}} */ k) { return k.value === v })) known.push({ value: v, label: v }) })
        var fileCals = (Array.isArray(file.calendars) ? file.calendars : []).map(function(/** @type {*} */ v) { return cleanText(v, 80) })
                                                                          .filter(function(/** @type {string} */ v) { return v !== "" })
        fileCals.forEach(function(/** @type {string} */ v) { if (!known.some(function(/** @type {{value: string}} */ k) { return k.value === v })) known.push({ value: v, label: v }) })
        /** @param {string[]} list */
        var calText = function(list) { return list.length === 0 ? PANEL_TEXT.allCalendars : list.length + " / " + known.length }
        r = base("calendars", chosen)
        r.all = chosen.length === 0
        r.display = calText(chosen)
        // Choose starts from the file's calendars, else all of them ticked: unticking is a choice.
        r.chooseStart = fileCals.length > 0 ? fileCals : known.map(function(/** @type {{value: string}} */ k) { return k.value })
        if (r.resettable) r.note = PANEL_TEXT.resetGives + " " + calText(fileCals)
        r.options = [{ value: "all", label: PANEL_TEXT.all }, { value: "choose", label: PANEL_TEXT.choose }]
        r.menu = known
        break
      case "joinHosts":
        var j = joinChoices(cfg)
        var diff = (cfg.joinServicesRemove || []).length + (cfg.joinHostsAdd || []).length + (cfg.joinHostsRemove || []).length
        var fromFile = JSON.stringify(cfg.joinHosts) !== JSON.stringify(DEFAULT_JOIN_HOSTS)
        var fileDiff = ["joinServicesRemove", "joinHostsAdd", "joinHostsRemove"].reduce(function(n, k) {
          return n + (Array.isArray(file[k]) ? file[k].length : 0)
        }, 0)
        r = { key: "joinHosts", value: j.ticked, menu: j.options,
              // What joinDifferences reads, and the keys Reset clears.
              base: { joinHosts: cfg.joinHosts, joinServicesRemove: cfg.joinServicesRemove || [],
                      joinHostsAdd: cfg.joinHostsAdd || [], joinHostsRemove: cfg.joinHostsRemove || [] },
              resetKeys: ["joinServicesRemove", "joinHostsAdd", "joinHostsRemove"],
              resettable: ["joinServicesRemove", "joinHostsAdd", "joinHostsRemove"].some(function(k) { return sources[k] === "panel" }),
              display: diff > 0 ? diff + " " + PANEL_TEXT.changes : fromFile ? PANEL_TEXT.fileList : PANEL_TEXT.builtIn }
        if (r.resettable) {
          r.note = PANEL_TEXT.resetGives + " " + (fileDiff > 0 ? fileDiff + " " + PANEL_TEXT.changes : fromFile ? PANEL_TEXT.fileList : PANEL_TEXT.builtIn)
        }
        break
      case "mode":
        r = { key: "mode", value: status.mode === "professional" ? "professional" : "playful",
              options: [{ value: "professional", label: PANEL_TEXT.professional }, { value: "playful", label: PANEL_TEXT.playful }] }
        break
      case "playful":
        /** @param {string} n */
        var choice = function(n) { return { value: n, emoji: choiceEmoji(n, emoji), strategy: isStrategy(n) } }
        // Two groups, characters then strategies: the panel shows one at a time, in a menu.
        var groups = [{ kind: "character", title: PANEL_TEXT.characters,
                        options: characters.filter(function(n) { return n !== professional }).map(choice) },
                      { kind: "strategy", title: PANEL_TEXT.strategies, options: STRATEGY_NAMES.map(choice) }]
        r = { key: "themes.playful", value: playful, kind: strategy ? "strategy" : "character",
              emoji: playful ? choiceEmoji(playful, emoji) : FALLBACK_EMOJI,
              groups: groups, options: groups[0].options.concat(groups[1].options) }
        break
      case "next":
        if (!strategy) return
        var next = isCharacterName(status.next) ? status.next : ""
        r = { key: "next", value: next, emoji: next ? choiceEmoji(next, emoji) : "",
              options: inPool.map(function(n) { return { value: n, emoji: choiceEmoji(n, emoji) } }) }
        break
      case "pool":
        if (!strategy) return
        r = { key: "pool", items: characters.filter(function(n) { return n !== professional }).map(function(n) {
          // At least two stay in the pool: poolCommands, and excludeCommand refuses the rest.
          return { name: n, emoji: choiceEmoji(n, emoji), excluded: excluded.indexOf(n) >= 0 }
        }), caption: PANEL_TEXT.poolCaption }
        // A menu of ticks, as for Calendars and Join hosts: it stays one line however many there are.
        r.menu = r.items.map(function(/** @type {{name: string, emoji: string}} */ i) { return { value: i.name, label: i.emoji + " " + i.name } })
        r.value = r.items.filter(function(/** @type {{excluded: boolean}} */ i) { return !i.excluded })
                         .map(function(/** @type {{name: string}} */ i) { return i.name })
        // How many are in play, of how many, beside the name, as for Calendars.
        r.display = inPool.length + " / " + r.items.length
        break
      default:
        return
      }
      r.label = row.label
      r.control = row.control
      // The value beside the label, for the rows whose control does not show it: a veil with a
      // percent, the calendars, the join hosts and the pool.
      var beside = (row.control === "veil" && r.percent !== null) || ["calendars", "joinHosts", "pool"].indexOf(row.control) >= 0
      r.labelValue = beside ? PANEL_TEXT.separator + r.display : ""
      r.always = PANEL_ALWAYS.indexOf(row.key) >= 0
      if (row.tooltip) r.tooltip = row.tooltip
      rows.push(r)
    })
    return { title: sec.title, rows: rows }
  })
  var changedBehind = excluded.length > 0 || sections.some(function(sec) {
    return sec.rows.some(function(r) { return !r.always && r.resettable === true })
  })
  return { ready: true, header: { title: PANEL_TEXT.title, line: line, tip: tip }, tooltip: PANEL_TEXT.title + PANEL_TEXT.separator + line,
           sections: sections, buttons: [{ id: "test", label: PANEL_TEXT.testCard, tooltip: PANEL_TEXT.testCardTip },
                     { id: "openConfig", label: PANEL_TEXT.openConfig, tooltip: PANEL_TEXT.openConfigTip }],
           moreButtons: [{ id: "save", label: PANEL_TEXT.saveConfig, tooltip: PANEL_TEXT.saveConfigTip },
                         { id: "reset", label: PANEL_TEXT.resetSettings, tooltip: PANEL_TEXT.resetSettingsTip },
                         { id: "terminal", label: PANEL_TEXT.terminalCommands, tooltip: PANEL_TEXT.terminalCommandsTip }],
           moreHint: changedBehind ? PANEL_TEXT.moreHint : "",
           fileLine: Object.keys(sources).some(function(k) { return sources[k] === "panel" || sources[k] === "saved" })
             ? PANEL_TEXT.fileLine : "" }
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
  var baseHosts = cfg.joinHosts || []
  var removedServices = cfg.joinServicesRemove || []
  var added = cfg.joinHostsAdd || []
  var removed = cfg.joinHostsRemove || []
  /** @type {{value: string, label: string, description: string}[]} */
  var options = []
  /** @type {string[]} */
  var ticked = []
  /** @param {string} value @param {string} label @param {string} description @param {boolean} on */
  var add = function(value, label, description, on) {
    if (options.some(function(o) { return o.value === value })) {
      if (on && ticked.indexOf(value) < 0) ticked.push(value)
      return
    }
    options.push({ value: value, label: label, description: description })
    if (on) ticked.push(value)
  }
  JOIN_SERVICE_NAMES.forEach(function(name) {
    var hosts = JOIN_SERVICES.filter(function(e) { return e[1] === name }).map(function(e) { return e[0] })
    var inBase = hosts.filter(function(h) { return baseHosts.indexOf(h) >= 0 })
    if (inBase.length > 0) add("service:" + name, name, inBase.join(", "), removedServices.indexOf(name) < 0)
  })
  baseHosts.forEach(function(h) {
    if (!JOIN_SERVICES.some(function(e) { return e[0] === h })) add("host:" + h, h, "", removed.indexOf(h) < 0)
  })
  added.forEach(function(h) { add("host:" + h, h, PANEL_TEXT.added, true) })
  OPTIONAL_JOIN_HOSTS.forEach(function(h) { add("host:" + h, h, PANEL_TEXT.optional, false) })
  return { options: options, ticked: ticked }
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
  var baseHosts = cfg.joinHosts || []
  var serviceHosts = JOIN_SERVICES.map(function(e) { return e[0] })
  /** @type {string[]} */
  var servicesRemove = []
  joinChoices(cfg).options.forEach(function(o) {
    if (o.value.indexOf("service:") === 0 && on.indexOf(o.value) < 0) servicesRemove.push(o.value.slice(8))
  })
  // Services the base lacks stay removed if they were, so a later default does not bring them back.
  ;(cfg.joinServicesRemove || []).forEach(function(n) {
    if (servicesRemove.indexOf(n) < 0 && on.indexOf("service:" + n) < 0 &&
        !JOIN_SERVICES.some(function(e) { return e[1] === n && baseHosts.indexOf(e[0]) >= 0 })) servicesRemove.push(n)
  })
  /** @type {string[]} */
  var hostsRemove = (cfg.joinHostsRemove || []).filter(function(h) { return serviceHosts.indexOf(h) >= 0 })
  baseHosts.forEach(function(h) {
    if (serviceHosts.indexOf(h) < 0 && on.indexOf("host:" + h) < 0 && hostsRemove.indexOf(h) < 0) hostsRemove.push(h)
  })
  /** @type {string[]} */
  var hostsAdd = []
  var removedByService = JOIN_SERVICES.filter(function(e) { return servicesRemove.indexOf(e[1]) >= 0 }).map(function(e) { return e[0] })
  on.forEach(function(v) {
    var h = v.indexOf("host:") === 0 ? v.slice(5) : ""
    if (h === "") return
    // A ticked host is in use: out of the removed ones, and added unless the base alone keeps it.
    hostsRemove = hostsRemove.filter(function(x) { return x !== h })
    var kept = baseHosts.indexOf(h) >= 0 && removedByService.indexOf(h) < 0
    if (!kept && hostsAdd.indexOf(h) < 0) hostsAdd.push(h)
  })
  return { joinServicesRemove: servicesRemove, joinHostsAdd: hostsAdd, joinHostsRemove: hostsRemove }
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
  return typeof verb === "string" && Object.prototype.hasOwnProperty.call(COMMANDS, verb) ? COMMANDS[verb] : null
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
 * @type {Object<string, {playful: string, exclude: string[], next: string, overrides: Object<string, *>,
 *     look: {moreOpen: boolean, top: string}}>}
 */
export var DEMO_SCENES = {
  basic: { playful: "marine", exclude: [], next: "", overrides: {}, look: { moreOpen: false, top: "" } },
  more: { playful: "marine", exclude: [], next: "", overrides: {}, look: { moreOpen: true, top: "more" } },
  strategy: { playful: "shuffle", exclude: ["boss"], next: "shiba", overrides: {}, look: { moreOpen: true, top: "mode" } },
  changed: { playful: "marine", exclude: [], next: "",
             overrides: { leadSeconds: 120, calendars: ["work@example.com"], dim: 0.8 }, look: { moreOpen: false, top: "" } }
}

/** The shipped characters and their emoji (themes/<name>.json), the only ones a demo lists. */
export var DEMO_CHARACTERS = [{ name: "boss", emoji: "👔" }, { name: "marine", emoji: "🪖" },
                       { name: "shiba", emoji: "🐕" }]

/** OmaCal's calendars as a demo lists them (parseCalendars's shape). */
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
  if (!m || !Object.prototype.hasOwnProperty.call(DEMO_SCENES, m[1]) || !(s >= 1 && s <= DEMO_MAX_SECONDS))
    return { error: 'demo takes "<scene> <seconds>": a scene (' + Object.keys(DEMO_SCENES).join(", ")
                    + ") and whole seconds from 1 to " + DEMO_MAX_SECONDS + "; demo 0 ends it" }
  return { scene: m[1], seconds: s }
}

/**
 * The whole status of a demo, in the shape of Service.statusObject, from fixed values and the
 * scene: nothing from ominous.json, the state files, OmaCal or the user's themes. Only `run`
 * describes the run itself. The next start is 30 minutes after the demo began, at most 23:59
 * that day, so the header reads a plain time for the whole demo.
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
  /** @type {ThemeChoice} */
  var saved = sc.playful === file.themes.playful ? {} : { playful: sc.playful }
  var themes = { professional: file.themes.professional, playful: sc.playful }
  var start = new Date(run.demoStartMs)
  var lastMinute = new Date(start.getFullYear(), start.getMonth(), start.getDate(), 23, 59).getTime()
  return {
    ready: run.ready === true,
    config: withOverrides(file, sc.overrides),
    sources: configSources([], sc.overrides, false, saved),
    overrides: JSON.parse(JSON.stringify(sc.overrides)),
    fileValues: fileValues(file),
    ignoredOverrides: [], unknownKeys: [], ignoredValues: [], configError: "",
    mode: "playful",
    themes: themes,
    themeError: "",
    defaults: { epoch: LATEST_EPOCH, latest: LATEST_EPOCH, known: true },
    strategy: isStrategy(sc.playful) ? sc.playful : "",
    next: sc.next,
    excluded: sc.exclude.slice(),
    characters: DEMO_CHARACTERS.map(function(c) { return { name: c.name, emoji: c.emoji, source: "shipped" } }),
    calendarList: DEMO_CALENDARS.map(function(c) { return { name: c.name, value: c.value } }),
    cardCharacter: "",
    events: 1,
    upcomingAlertable: 1,
    nextStart: new Date(Math.min(run.demoStartMs + 30 * 60000, lastMinute)).toISOString(),
    lastFetch: new Date(run.demoStartMs).toISOString(),
    lastError: "",
    holdSeconds: run.holdSeconds,
    demoScene: scene,
    demoSeconds: run.demoSeconds,
    demoPanel: run.demoPanel || null,
    demo: { scene: scene, look: { moreOpen: sc.look.moreOpen, top: sc.look.top } }
  }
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
