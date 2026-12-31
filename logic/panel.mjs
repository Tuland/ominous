// What the bar panel may do: what its menus send, each command's rules and outcomes, the parts of
// the `status` reply it reads, and the panel demo. Its rows and texts are in view/panel.mjs.

import { agendaErrorText } from "./agenda.mjs"
import { HOLD_MAX_SECONDS } from "./card.mjs"
import { LATEST_EPOCH, defaultsFor, isStrategy } from "./config.mjs"
import { configSources, fileValues, setSpec, withOverrides } from "./overrides.mjs"
import { askedLanguage } from "./languages.mjs"
import { CALENDAR_FILE_SOURCE } from "./sources/calendar-file.mjs"
import { OMACAL_SOURCE } from "./sources/omacal.mjs"
import { JOIN_DIFF_KEYS, JOIN_SERVICE_NAMES, OPTIONAL_JOIN_HOSTS, hostsOfServices, isServiceHost, serviceHostsIn } from "./links.mjs"
import { clone, commandText, hasOwn, sameJson, unique } from "./values.mjs"
/** @import { AgendaError, AgendaSourceName, ReadResult } from "./agenda.mjs" */
/** @import { Config, ThemeChoice } from "./config.mjs" */
/** @import { SaveRefusal, SetOutcome, modeCommand, resetCommand } from "./overrides.mjs" */
/** @import { ThemeOutcome } from "./themes.mjs" */

// ---------------------------------------------------------------- Menus
// What the panel's menus of ticks send, and the entries of the Join hosts menu.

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

/** What the Join hosts menu notes of a host: added by the user, or optional. */
export var JOIN_NOTES = /** @type {const} */ (["added", "optional"])

/**
 * @typedef {typeof JOIN_NOTES[number]} JoinNote
 */

/**
 * @typedef {Object} JoinOption  An entry of the Join hosts menu.
 * @property {string} value  `service:<name>` or `host:<host>` (menuValue).
 * @property {string} label  The service's name or the host.
 * @property {JoinNote|""} note
 * @property {string[]} hosts  For a service: its hosts in the base list; else empty.
 */

/**
 * The bar panel's Join hosts menu: one entry per service of the base list (`service:<name>`),
 * the base's other hosts, the optional hosts and the added ones (`host:<host>`), and which are
 * ticked now. Removing a single host of a ticked service stays as it is.
 *
 * @param {Config} cfg The effective config.
 * @returns {{options: JoinOption[], ticked: string[]}}
 */
export function joinChoices(cfg) {
  /** @type {JoinOption[]} */
  var options = []
  /** @type {string[]} */
  var ticked = []
  joinEntries(cfg).forEach(function(e) {
    // The first entry of a value names it; any later one only ticks it.
    if (!options.some(function(o) { return o.value === e.value })) options.push({ value: e.value, label: e.label, note: e.note, hosts: e.hosts })
    if (e.on && ticked.indexOf(e.value) < 0) ticked.push(e.value)
  })
  return { options: options, ticked: ticked }
}

/**
 * The Join hosts menu's entries in order, a value possibly more than once: the services of the
 * base list, the base's other hosts, the hosts added, then the optional ones.
 *
 * @param {Config} cfg The effective config.
 * @returns {(JoinOption & {on: boolean})[]}
 */
export function joinEntries(cfg) {
  var baseHosts = cfg.joinHosts || []
  var removedServices = cfg.joinServicesRemove || []
  var removed = cfg.joinHostsRemove || []
  /** @param {string} h @param {JoinNote|""} note @param {boolean} on @returns {JoinOption & {on: boolean}} */
  var host = function(h, note, on) { return { value: menuValue("host", h), label: h, note: note, hosts: [], on: on } }
  /** @type {(JoinOption & {on: boolean})[]} */
  var services = JOIN_SERVICE_NAMES.filter(function(name) { return serviceHostsIn(name, baseHosts).length > 0 }).map(function(name) {
    return { value: menuValue("service", name), label: name, note: "",
             hosts: serviceHostsIn(name, baseHosts), on: removedServices.indexOf(name) < 0 }
  })
  var others = baseHosts.filter(function(h) { return !isServiceHost(h) })
    .map(function(h) { return host(h, "", removed.indexOf(h) < 0) })
  var added = (cfg.joinHostsAdd || []).map(function(h) { return host(h, "added", true) })
  var optional = OPTIONAL_JOIN_HOSTS.map(function(h) { return host(h, "optional", false) })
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
  return unticked.concat(unique(kept.filter(function(n) { return unticked.indexOf(n) < 0 })))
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
  var all = before.concat(unique(unticked.filter(function(h) { return before.indexOf(h) < 0 })))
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
  return unique(hosts.filter(function(h) { return !(baseHosts.indexOf(h) >= 0 && removedByService.indexOf(h) < 0) }))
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

/** Why any command can be refused before it runs: a demo runs, the files are not read yet, or no such command. */
export var COMMAND_REFUSALS = /** @type {const} */ (["demo", "not-ready", "unknown-command"])

/**
 * @typedef {typeof COMMAND_REFUSALS[number]} CommandRefusal
 */

/**
 * The outcomes of each command, `kind` in what its function returns: what happened or why not,
 * never words (the terminal's are in view/terminal.mjs, the panel's in view/panel.mjs). Any
 * command can also give one of COMMAND_REFUSALS. `next`, `pin`, `excluded`, `exclude`, `include`,
 * `defaults` and `adopt` say it with `action` and `reason` (characters.mjs), and `status` gives
 * the status itself.
 */
export var OUTCOMES = /** @type {const} */ ({
  test: ["ok", "failed"],
  preview: ["usage", "language", "ok", "failed"],
  themes: ["list"],
  theme: ["usage", "strategy-professional", "unknown", "reset", "set"],
  set: ["too-long", "usage", "unknown-key", "refused", "full", "as-file", "set"],
  reset: ["unknown-key", "not-set", "reset", "all"],
  mode: ["usage", "set"],
  hold: ["usage", "ended", "held"],
  demo: ["usage", "language", "ended", "started"],
  config: ["text"],
  save: ["unreadable", "changed", "too-big", "invalid", "ignored", "not-written", "restored", "not-restored", "nothing", "saved"],
  help: ["text"],
  calendars: ["reading"]
})

/**
 * @typedef {Object} CommandOutcomes  What a reply may read of each command's outcome besides `kind`:
 *     what its function in logic/ returns, and what Service.qml writes, which `tsc` does not read
 *     (tests/view.test.mjs says every reply). `{}`: nothing.
 * @property {{}} test
 * @property {{asked: string, languages: string[]}} preview
 * @property {{catalog: {name: string, source: string}[], effective: {professional: string, playful: string},
 *     rotation: {exclude: string[], next: string}}} themes
 * @property {Required<ThemeOutcome>} theme
 * @property {Required<SetOutcome>} set
 * @property {ReturnType<typeof resetCommand> & {failed: string[]}} reset
 * @property {ReturnType<typeof modeCommand>} mode
 * @property {{}} hold
 * @property {{asked: string, languages: string[]}} demo
 * @property {{text: string}} config
 * @property {Pick<SaveRefusal, "keys"> & {file: string, backup: boolean, failed: string[]}} save
 * @property {{}} help
 * @property {{}} calendars
 */

/**
 * Why a command is refused now, in the order the service checks: a running demo that refuses
 * it, then a service (or card) not ready yet.
 *
 * @param {string} verb The command.
 * @param {{demo: boolean, ready: boolean, cardReady: boolean}} state Whether a demo runs, the
 *     service is ready, and a card can open.
 * @returns {CommandRefusal | ""}
 */
export function commandRefusal(verb, state) {
  var c = commandOf(verb)
  if (!c) return ""
  if (state.demo && c.demo === "refuse") return "demo"
  return (c.ready === "service" && !state.ready) || (c.ready === "card" && !state.cardReady) ? "not-ready" : ""
}

// ---------------------------------------------------------------- Panel demo
// The `demo` command: the bar panel with synthetic data and a chosen look, for a bounded time,
// so it can be captured for the docs. Nothing here reads the user's files or OmaCal.

/** The longest demo, in seconds: the same bound as a hold. */
export var DEMO_MAX_SECONDS = HOLD_MAX_SECONDS

/**
 * The scenes, in the order the usage names them. Each is in playful mode with the latest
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

/**
 * Reads the `demo` command: `0` ends a demo; `"<scene> <seconds>"` starts one, a scene of
 * DEMO_SCENES and whole seconds from 1 to DEMO_MAX_SECONDS, digits only.
 *
 * @param {*} spec The argument, as typed; untrusted.
 * @param {string[]} languages The languages there are (languageCodes).
 * @returns {{kind: typeof OUTCOMES.demo[number], scene?: string, seconds?: number, language?: string, asked?: string, languages?: string[]}} The
 *     scene ("" to end), its seconds and its language ("" for Omarchy's); none of them when it is
 *     refused, and for "language" the code asked for and the ones there are.
 */
export function demoCommand(spec, languages) {
  var t = commandText(spec)
  if (t === "0") return { kind: "ended", scene: "", seconds: 0, language: "" }
  var m = /^([a-z]+)\s+([0-9]{1,2})(?:\s+(lang=\S*))?$/.exec(t)
  var s = m ? Number(m[2]) : NaN
  if (!m || !hasOwn(DEMO_SCENES, m[1]) || !(s >= 1 && s <= DEMO_MAX_SECONDS))
    return { kind: "usage" }
  var asked = askedLanguage(m[3], languages)
  if (asked && !asked.known) return { kind: "language", asked: asked.code, languages: languages }
  return { kind: "started", scene: m[1], seconds: s, language: asked ? asked.code : "" }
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
 * @param {{ready: boolean, holdSeconds: number, demoStartMs: number, demoSeconds: number, demoPanel: *, demoLanguage: string}} run The
 *     run's own fields: whether the service is ready, the hold's and the demo's seconds left,
 *     when the demo began (epoch milliseconds), the panel's rectangle or null, and the language
 *     asked for, or "".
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
  status.demo = { scene: scene, language: run.demoLanguage, look: { moreOpen: sc.look.moreOpen, top: sc.look.top } }
  return status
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
