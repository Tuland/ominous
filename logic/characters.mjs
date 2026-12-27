// The playful characters: the service's state file, the rotation pool, the strategies
// (shuffle, daily), and the next, exclude and defaults commands.

import { isAlertable, nextDue } from "./agenda.mjs"
import { FALLBACK_THEMES, LATEST_EPOCH, MODES, defaultsFor, inlineJson, isStrategy, knownEpoch } from "./config.mjs"
import { configSources } from "./overrides.mjs"
import { isPlainObject, isThemeName, quoted } from "./values.mjs"
/** @import { AgendaEvent } from "./agenda.mjs" */
/** @import { Config, ThemeChoice } from "./config.mjs" */

// ---------------------------------------------------------------- Characters
// The playful character a strategy picks, the pool it picks from, the state the service keeps
// for it in service.json (written only by the service) and the commands on it. Every command
// returns data first (for a settings UI) and is turned into text by a separate function.

/** The most names any list of service.json keeps. */
export var MAX_STATE_NAMES = 64
/** The longest service.json read, in characters: far above 64 names per list, and a larger
 * file counts as broken, so a huge one never blocks the shell's thread in JSON.parse. */
export var MAX_SERVICE_CHARS = 65536

/**
 * @typedef {Object} ServiceState  service.json after parseServiceState.
 * @property {?number} epoch  The saved epoch (may be newer than LATEST_EPOCH), or null for none.
 * @property {string} pinned  The character pinned for the next real card, or "".
 * @property {string[]} exclude  Themes kept out of the pool.
 * @property {string} last  The character the last real card showed, or "".
 * @property {string[]} bag  shuffle: the characters still to show in this round, next first.
 * @property {string[]} round  shuffle: every character dealt in this round.
 * @property {string} dailyDay  daily: the last local day (YYYY-MM-DD) a real card showed, or "".
 * @property {string} dailyName  daily: that day's character.
 * @property {string} dailyPrev  daily: the character of the day before that one with a card, or "".
 *
 * @typedef {Object} CharacterPick  What a strategy (or a pin) gives for the next card.
 * @property {string} name  The character, never "".
 * @property {ServiceState} state  The state to save: changed when the strategy dealt or reconciled.
 * @property {string} error  "" or why the pick fell back (an empty pool).
 *
 * @typedef {Object} Strategy  One way to pick the playful character.
 * @property {(pool: string[], st: ServiceState, atMs: number, rand: () => number) => {name: string, state: ServiceState}} peek
 * @property {(pool: string[], st: ServiceState, shown: string, atMs: number, rand: () => number) => ServiceState} consume
 */

/**
 * Whether a name may stand for a character: a theme name that is not a strategy.
 *
 * @param {*} name Any value.
 * @returns {boolean}
 */
export function isCharacterName(name) {
  // Not a name every object already has (`__proto__`, `constructor`...): names key objects.
  return isThemeName(name) && !isStrategy(name) && !Object.prototype.hasOwnProperty.call(Object.prototype, name)
}

/**
 * A list of character names from untrusted input: valid names only, each once, at most
 * MAX_STATE_NAMES.
 *
 * @param {*} list Any value.
 * @returns {string[]}
 */
export function cleanNames(list) {
  /** @type {string[]} */
  var out = []
  if (Array.isArray(list)) list.forEach(function(/** @type {*} */ n) {
    if (isCharacterName(n) && out.indexOf(n) < 0 && out.length < MAX_STATE_NAMES) out.push(n)
  })
  return out
}

/**
 * Reads service.json. Anything invalid is dropped; an epoch is a whole number from 1 to 1000000,
 * kept even when newer than this version knows (a downgrade must not rewrite it). A text longer
 * than MAX_SERVICE_CHARS is not parsed: it reads as a broken file.
 *
 * @param {*} saved The file's text, or an already parsed object; untrusted.
 * @returns {ServiceState}
 */
export function parseServiceState(saved) {
  var raw = saved
  if (typeof raw === "string") {
    try { raw = raw.length <= MAX_SERVICE_CHARS ? JSON.parse(raw) : null } catch (e) { raw = null }
  }
  if (!isPlainObject(raw)) raw = {}
  var e = raw.defaults
  /** @param {string} k @returns {Object<string, *>} */
  var picker = function(k) {
    return raw.pickers && typeof raw.pickers === "object" && raw.pickers[k] && typeof raw.pickers[k] === "object" ? raw.pickers[k] : {}
  }
  var shuffle = picker("shuffle"), daily = picker("daily")
  var day = typeof daily.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(daily.day) ? daily.day : ""
  return {
    epoch: typeof e === "number" && e % 1 === 0 && e >= 1 && e <= 1e6 ? e : null,
    pinned: isCharacterName(raw.pinned) ? raw.pinned : "",
    exclude: cleanNames(raw.exclude),
    last: isCharacterName(raw.last) ? raw.last : "",
    bag: cleanNames(shuffle.bag),
    round: cleanNames(shuffle.round),
    dailyDay: day,
    dailyName: day && isCharacterName(daily.name) ? daily.name : "",
    dailyPrev: day && isCharacterName(daily.prev) ? daily.prev : ""
  }
}

/**
 * service.json's text for a state.
 *
 * @param {ServiceState} st The state.
 * @returns {string} One line of JSON and a newline.
 */
export function serviceStateText(st) {
  /** @type {Object<string, *>} */
  var out = { defaults: st.epoch }
  if (st.pinned) out.pinned = st.pinned
  out.exclude = st.exclude
  if (st.last) out.last = st.last
  out.pickers = { shuffle: { bag: st.bag, round: st.round } }
  if (st.dailyDay) out.pickers.daily = { day: st.dailyDay, name: st.dailyName, prev: st.dailyPrev }
  return JSON.stringify(out) + "\n"
}

/**
 * A copy of a state with some fields replaced.
 *
 * @param {ServiceState} st The state.
 * @param {Object<string, *>} changes The fields to replace.
 * @returns {ServiceState}
 */
export function withState(st, changes) {
  var out = /** @type {Object<string, *>} */ ({ epoch: st.epoch, pinned: st.pinned, exclude: st.exclude.slice(), last: st.last,
                                                bag: st.bag.slice(), round: st.round.slice(),
                                                dailyDay: st.dailyDay, dailyName: st.dailyName, dailyPrev: st.dailyPrev })
  Object.keys(changes).forEach(function(k) { out[k] = changes[k] })
  return /** @type {ServiceState} */ (/** @type {*} */ (out))
}

/**
 * The epoch an install starts with, when service.json holds none. An existing state folder
 * means an older Ominous ran (every version since 0.2.0 creates it at start): epoch 1, the old
 * defaults. Only a folder known to be absent, then created, gives the latest; any doubt gives 1.
 *
 * @param {?boolean} folderExisted true: `test -d` exited 0; false: it exited 1; null: anything else.
 * @param {boolean} mkdirOk Whether the folder exists now.
 * @param {*} saved service.json's text or object, as read (untrusted).
 * @returns {{epoch: number, save: boolean}} save: whether to write the epoch now (the latest
 *     counts only once the write succeeded; until then and on failure the service uses 1).
 */
export function initialEpoch(folderExisted, mkdirOk, saved) {
  var st = parseServiceState(saved)
  if (st.epoch !== null) return { epoch: st.epoch, save: false }
  if (folderExisted === false && mkdirOk) return { epoch: LATEST_EPOCH, save: true }
  return { epoch: 1, save: mkdirOk }
}

/**
 * The characters a strategy may pick: the themes on disk but strategy names, the professional
 * theme and the excluded ones.
 *
 * @param {string[]} catalog Theme names on disk (themeCatalog).
 * @param {string} professional The professional mode's theme.
 * @param {string[]} exclude The excluded themes.
 * @returns {string[]} Sorted.
 */
export function rotationPool(catalog, professional, exclude) {
  return (catalog || []).filter(function(n) {
    return isCharacterName(n) && n !== professional && (exclude || []).indexOf(n) < 0
  }).sort()
}

/**
 * The playful characters on disk, for the panel and `status`: every theme of the catalog that is
 * a character name (isCharacterName: no strategy) but the professional theme, with its emoji and
 * where it comes from.
 *
 * @param {{name: string, source: string}[]} catalog The themes on disk (themeCatalog).
 * @param {string} professional The professional theme, left out.
 * @param {Object<string, string>} emoji The emoji by name; "" or missing for none.
 * @returns {{name: string, emoji: string, source: string}[]}
 */
export function characterChoices(catalog, professional, emoji) {
  return catalog.filter(function(t) { return t.name !== professional && isCharacterName(t.name) })
                .map(function(t) { return { name: t.name, emoji: emoji[t.name] || "", source: t.source } })
}

/**
 * A random whole number from 0 to n - 1.
 *
 * @param {() => number} rand Gives a number in [0, 1), like Math.random.
 * @param {number} n The count.
 * @returns {number}
 */
export function randomIndex(rand, n) {
  return Math.min(n - 1, Math.floor(rand() * n))
}

/**
 * A new shuffle round: the pool in random order (Fisher-Yates), never starting with the
 * character the last card showed unless it is the only one.
 *
 * @param {string[]} pool The pool.
 * @param {string} last The last character shown, or "".
 * @param {() => number} rand Gives a number in [0, 1).
 * @returns {string[]}
 */
export function dealRound(pool, last, rand) {
  var deck = pool.slice()
  for (var i = deck.length - 1; i > 0; i--) {
    var j = randomIndex(rand, i + 1)
    var t = deck[i]; deck[i] = deck[j]; deck[j] = t
  }
  if (deck.length > 1 && deck[0] === last) {
    var k = 1 + randomIndex(rand, deck.length - 1)
    deck[0] = deck[k]; deck[k] = last
  }
  return deck
}

/**
 * The shuffle bag brought in line with the pool: characters that left are dropped, those new
 * to the round go in at random places (never first when they were the last shown), and an
 * empty bag deals a new round of the whole pool, newcomers included, so dealRound's no-repeat
 * rule always applies to a round's first character.
 *
 * @param {ServiceState} st The state.
 * @param {string[]} pool The pool.
 * @param {() => number} rand Gives a number in [0, 1).
 * @returns {ServiceState} The same state when nothing changed.
 */
export function reconcileBag(st, pool, rand) {
  var bag = st.bag.filter(function(n, i) { return pool.indexOf(n) >= 0 && st.bag.indexOf(n) === i })
  var round = st.round.filter(function(n) { return pool.indexOf(n) >= 0 })
  if (bag.length === 0) {
    round = []
    if (pool.length > 0) {
      bag = dealRound(pool, st.last, rand)
      round = bag.slice()
    }
  } else {
    bag.forEach(function(n) { if (round.indexOf(n) < 0) round.push(n) })
    pool.forEach(function(n) {
      if (round.indexOf(n) >= 0) return
      var from = n === st.last ? 1 : 0
      bag.splice(from + randomIndex(rand, bag.length + 1 - from), 0, n)
      round.push(n)
    })
  }
  if (JSON.stringify(bag) === JSON.stringify(st.bag) && JSON.stringify(round) === JSON.stringify(st.round)) return st
  return withState(st, { bag: bag, round: round })
}

/**
 * FNV-1a, 32 bits, over a string's UTF-16 code units: a small stable hash for `daily`.
 *
 * @param {string} s The text.
 * @returns {number} An unsigned 32-bit number.
 */
export function fnv1a(s) {
  var h = 0x811c9dc5
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619) >>> 0
  }
  return h >>> 0
}

/**
 * A local calendar day as YYYY-MM-DD, `offset` days from the day of `ms`; built from the
 * calendar, never by adding 24 hours, which skips or repeats a day around a DST change.
 *
 * @param {number} ms Epoch milliseconds.
 * @param {number} offset Days to add (negative for earlier).
 * @returns {string}
 */
export function localDay(ms, offset) {
  var d = new Date(ms)
  var day = new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset, 12)
  var pad = function(/** @type {number} */ n) { return (n < 10 ? "0" : "") + n }
  return day.getFullYear() + "-" + pad(day.getMonth() + 1) + "-" + pad(day.getDate())
}

/**
 * The pool ordered by the day's score, highest first (highest random weight): a character
 * joining or leaving changes the day's order only around itself.
 *
 * @param {string[]} pool The pool.
 * @param {string} day YYYY-MM-DD.
 * @returns {string[]}
 */
export function dailyOrder(pool, day) {
  return pool.slice().sort(function(a, b) {
    var d = fnv1a(day + "|" + b) - fnv1a(day + "|" + a)
    return d !== 0 ? d : (a < b ? -1 : 1)
  })
}

/**
 * The `daily` character of the local day of `ms`: the day's highest scored, or its second when
 * the highest is the character of the last earlier day a card showed. Excluding a character
 * that is neither leaves the day's character as it is.
 *
 * @param {string[]} pool The pool, not empty.
 * @param {number} ms Epoch milliseconds.
 * @param {ServiceState} st The state (its daily fields).
 * @returns {string}
 */
export function dailyPick(pool, ms, st) {
  var day = localDay(ms, 0)
  var avoid = st.dailyDay === "" ? "" : st.dailyDay < day ? st.dailyName : st.dailyDay === day ? st.dailyPrev : ""
  var order = dailyOrder(pool, day)
  return order.length > 1 && order[0] === avoid ? order[1] : order[0]
}

/**
 * The daily fields after a real card of the local day of `ms`: the first card of a day records
 * the day's pick, and the day before's moves to `dailyPrev`. A clock set back changes nothing.
 *
 * @param {string[]} pool The pool.
 * @param {ServiceState} st The state.
 * @param {number} ms When the card's meeting starts.
 * @returns {ServiceState}
 */
export function dailyAfterCard(pool, st, ms) {
  var day = localDay(ms, 0)
  if (pool.length === 0 || (st.dailyDay !== "" && st.dailyDay >= day)) return st
  return withState(st, { dailyDay: day, dailyName: dailyPick(pool, ms, st), dailyPrev: st.dailyName })
}

/**
 * The strategies for the playful character, by name. `peek` gives the next character and the
 * state to save when it changed (the service saves it at once, so the same state always gives
 * the same character); `consume` runs after a real card showed `shown`.
 *
 * @type {Object<string, Strategy>}
 */
export var STRATEGIES = {
  shuffle: {
    peek: function(pool, st, atMs, rand) {
      var next = reconcileBag(st, pool, rand)
      return { name: next.bag[0] || "", state: next }
    },
    consume: function(pool, st, shown, atMs, rand) {
      return withState(st, { bag: st.bag.filter(function(n) { return n !== shown }) })
    }
  },
  daily: {
    peek: function(pool, st, atMs, rand) { return { name: pool.length ? dailyPick(pool, atMs, st) : "", state: st } },
    consume: function(pool, st, shown, atMs, rand) { return dailyAfterCard(pool, st, atMs) }
  }
}

/**
 * The character the next real card shows: the pin when it is in the pool, else the strategy's
 * pick; with an empty pool, the playful fallback (even if excluded) and an error.
 *
 * @param {ServiceState} st The state.
 * @param {string[]} pool The pool (rotationPool).
 * @param {string} strategy A name in STRATEGY_NAMES.
 * @param {number} atMs The time the pick is for (pickTime).
 * @param {() => number} rand Gives a number in [0, 1).
 * @returns {CharacterPick}
 */
export function nextCharacter(st, pool, strategy, atMs, rand) {
  if (pool.length === 0)
    return { name: FALLBACK_THEMES.playful, state: st,
             error: "no character to pick from (every theme excluded or missing); " + FALLBACK_THEMES.playful + " is used" }
  var s = STRATEGIES[strategy] || STRATEGIES.shuffle
  var peek = s.peek(pool, st, atMs, rand)
  var state = peek.state
  if (state.pinned && pool.indexOf(state.pinned) < 0) state = withState(state, { pinned: "" })
  return { name: state.pinned || peek.name, state: state, error: "" }
}

/**
 * The state after a real card showed a character: the pin is used up, the character is the
 * last one shown, and the strategy takes note.
 *
 * @param {ServiceState} st The state.
 * @param {string[]} pool The pool.
 * @param {string} strategy A name in STRATEGY_NAMES.
 * @param {string} shown The character the card carried.
 * @param {number} atMs The time the card's pick was for (its meeting's start).
 * @param {() => number} rand Gives a number in [0, 1).
 * @returns {ServiceState}
 */
export function consumeCharacter(st, pool, strategy, shown, atMs, rand) {
  var s = STRATEGIES[strategy] || STRATEGIES.shuffle
  return s.consume(pool, withState(st, { pinned: "", last: shown }), shown, atMs, rand)
}

/**
 * The time a pick is for: the start of the event that alerts now (inside its window, not fired),
 * else the next alertable start ahead, else now. The card about to open and the preloaded
 * character so always agree.
 *
 * @param {AgendaEvent[]} events The agenda.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {Config} cfg The config.
 * @param {Object<string, number>} fired Keys of the alerts already shown.
 * @returns {number} Epoch milliseconds.
 */
export function pickTime(events, nowMs, cfg, fired) {
  var due = nextDue(events, nowMs, cfg, fired)
  if (due) return Number(due.startMs)
  var starts = (events || []).filter(function(ev) { return isAlertable(ev, cfg) && Number(ev.startMs) > nowMs })
                             .map(function(ev) { return Number(ev.startMs) })
  return starts.length ? Math.min.apply(null, starts) : nowMs
}

/**
 * @typedef {Object} RotationContext  What the character commands need to know.
 * @property {ServiceState} state
 * @property {string[]} catalog  Theme names on disk.
 * @property {string} professional  The professional mode's theme.
 * @property {string} playful  The playful mode's theme or strategy.
 * @property {string} next  The next character, or "" with a fixed playful theme.
 *
 * @typedef {Object} CommandResult  A command's answer as data; `state` set when it is to be saved.
 * @property {boolean} ok
 * @property {string} action  What was done or shown, e.g. "pin", "show", "list", "refuse".
 * @property {string} [reason]  For "refuse": a code such as "fixed-theme", "unknown", "professional",
 *     "excluded", "too-few", "not-excluded", "unknown-epoch".
 * @property {string} [name]
 * @property {ServiceState} [state]
 */

/**
 * Why a name cannot be pinned or excluded, the reason `pin` and `exclude` share: "unknown" (no
 * character on disk), "professional" (the professional theme) or "excluded"; "" when none.
 * Each command words it itself (formatNext, formatExclude).
 *
 * @param {string} name The name asked for.
 * @param {RotationContext} ctx The context.
 * @returns {string}
 */
export function poolRefusal(name, ctx) {
  if (!isCharacterName(name) || (ctx.catalog || []).indexOf(name) < 0) return "unknown"
  if (name === ctx.professional) return "professional"
  if (ctx.state.exclude.indexOf(name) >= 0) return "excluded"
  return ""
}

/**
 * `next` shows the next character; `pin "<theme>"` pins one for the next real card.
 *
 * @param {string} verb "next" or "pin".
 * @param {string} spec For "pin": a theme name.
 * @param {RotationContext} ctx The context.
 * @returns {CommandResult & {strategy: string, next: string, pinned: boolean, pool: string[]}}
 */
export function nextCommand(verb, spec, ctx) {
  var name = String(spec || "").trim()
  var strategy = isStrategy(ctx.playful) ? ctx.playful : ""
  var pool = rotationPool(ctx.catalog, ctx.professional, ctx.state.exclude)
  var base = { strategy: strategy, next: ctx.next, pinned: ctx.state.pinned !== "" && ctx.state.pinned === ctx.next, pool: pool }
  /** @param {Object<string, *>} o @returns {*} */
  var r = function(o) { for (var k in base) if (!(k in o)) o[k] = /** @type {*} */ (base)[k]; return o }
  if (verb !== "pin") return r({ ok: true, action: "show" })
  if (name === "") return r({ ok: false, action: "refuse", reason: "usage", name: name })
  if (!strategy) return r({ ok: false, action: "refuse", reason: "fixed-theme", name: name })
  var refusal = poolRefusal(name, ctx)
  if (refusal !== "") return r({ ok: false, action: "refuse", reason: refusal, name: name })
  return r({ ok: true, action: "pin", name: name, next: name, pinned: true, state: withState(ctx.state, { pinned: name }) })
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
  if (d.action === "refuse") {
    var why = { unknown: "no theme " + quoted(d.name), professional: d.name + " is the professional theme",
                excluded: d.name + " is excluded (include it first)" }
    return /** @type {Object<string, string>} */ (why)[d.reason || ""] + "; the pool: " + d.pool.join(", ")
  }
  return "next: " + d.next + (d.pinned ? " (pinned)" : " (" + d.strategy + ")")
}

/**
 * `excluded` lists the excluded themes; `exclude "<theme>"` and `include "<theme>"` change them.
 *
 * @param {string} verb "excluded", "exclude" or "include".
 * @param {string} spec For "exclude" and "include": a theme name.
 * @param {RotationContext} ctx The context.
 * @returns {CommandResult & {exclude: string[], pool: string[]}}
 */
export function excludeCommand(verb, spec, ctx) {
  var name = String(spec || "").trim()
  var st = ctx.state
  var pool = rotationPool(ctx.catalog, ctx.professional, st.exclude)
  /** @param {Object<string, *>} o @returns {*} */
  var r = function(o) { if (!o.exclude) o.exclude = st.exclude.slice(); if (!o.pool) o.pool = pool; return o }
  if (verb === "excluded") return r({ ok: true, action: "list" })
  if (name === "") return r({ ok: false, action: "refuse", reason: "usage", name: verb })
  if (verb === "include") {
    if (st.exclude.indexOf(name) < 0) return r({ ok: false, action: "refuse", reason: "not-excluded", name: name })
    var back = st.exclude.filter(function(n) { return n !== name })
    return r({ ok: true, action: "include", name: name, exclude: back, pool: rotationPool(ctx.catalog, ctx.professional, back),
               state: withState(st, { exclude: back }) })
  }
  var refusal = poolRefusal(name, ctx)
  if (refusal !== "") return r({ ok: false, action: "refuse", reason: refusal, name: name })
  if (pool.length - 1 < 2) return r({ ok: false, action: "refuse", reason: "too-few", name: name })
  if (st.exclude.length >= MAX_STATE_NAMES) return r({ ok: false, action: "refuse", reason: "too-many", name: name })
  var out = st.exclude.concat([name])
  return r({ ok: true, action: "exclude", name: name, exclude: out, pool: rotationPool(ctx.catalog, ctx.professional, out),
             state: withState(st, { exclude: out, pinned: st.pinned === name ? "" : st.pinned }) })
}

/**
 * The text `excluded`, `exclude` and `include` print.
 *
 * @param {ReturnType<typeof excludeCommand>} d From excludeCommand.
 * @returns {string}
 */
export function formatExclude(d) {
  var tail = "excluded: " + (d.exclude.length ? d.exclude.join(", ") : "none") + "; pool: " + (d.pool.length ? d.pool.join(", ") : "empty")
  if (d.action === "refuse") {
    var why = { usage: "usage: " + d.name + ' "<theme>"', "not-excluded": quoted(d.name) + " is not excluded",
                unknown: "no theme " + quoted(d.name), professional: d.name + " is the professional theme, never in the pool",
                excluded: d.name + " is already excluded", "too-few": "excluding " + d.name + " would leave fewer than two characters",
                "too-many": "too many excluded themes" }
    return /** @type {Object<string, string>} */ (why)[d.reason || ""] + "; " + tail
  }
  if (d.action === "exclude") return d.name + " excluded; " + tail
  if (d.action === "include") return d.name + " back in the pool; " + tail
  return tail
}

/**
 * What moving between two epochs changes for this user: the keys whose effective value would
 * change, and the keys whose default changes but that the user chose, with where and how to undo.
 *
 * @param {number} from The current epoch.
 * @param {number} to The target epoch.
 * @param {string[]} setKeys Keys ominous.json sets (parseConfig).
 * @param {boolean} savedMode Whether state.json holds a mode.
 * @param {ThemeChoice} savedThemes The `theme` command's choice.
 * @param {string[]=} panelKeys The keys saved from the bar panel (overrides.json).
 * @returns {{changes: {key: string, from: *, to: *}[], kept: {key: string, where: string, undo: string}[]}}
 */
export function defaultsDiff(from, to, setKeys, savedMode, savedThemes, panelKeys) {
  var a = /** @type {Object<string, *>} */ (/** @type {*} */ (defaultsFor(from)))
  var b = /** @type {Object<string, *>} */ (/** @type {*} */ (defaultsFor(to)))
  // The source of each key comes from configSources, so the order panel, saved, ominous.json,
  // default is written once. A null prototype keeps any key name an own property.
  var panel = /** @type {Object<string, *>} */ (Object.create(null))
  ;(panelKeys || []).forEach(function(k) { panel[k] = true })
  var sources = configSources(setKeys, panel, savedMode, savedThemes)
  /** @type {{key: string, from: *, to: *}[]} */
  var changes = []
  /** @type {{key: string, where: string, undo: string}[]} */
  var kept = []
  /** @param {string} key @param {*} x @param {*} y */
  var add = function(key, x, y) {
    if (JSON.stringify(x) === JSON.stringify(y)) return
    var source = sources[key]
    var mode = key.indexOf("themes.") === 0 ? key.slice(7) : ""
    if (source === "panel") kept.push({ key: key, where: "the panel", undo: "omarchy-shell ominous reset \"" + key + "\"" })
    else if (source === "saved" && mode !== "") kept.push({ key: key, where: "the theme command", undo: "omarchy-shell ominous theme reset " + mode })
    else if (source === "saved") kept.push({ key: key, where: "the mode switch", undo: "press M on the card, or click its switch" })
    else if (source === "ominous.json") kept.push({ key: key, where: "ominous.json", undo: "remove \"" + key + "\" from ominous.json" })
    else changes.push({ key: key, from: x, to: y })
  }
  Object.keys(b).forEach(function(k) {
    if (k === "themes") MODES.forEach(function(m) { add("themes." + m, a.themes[m], b.themes[m]) })
    else add(k, a[k], b[k])
  })
  return { changes: changes, kept: kept }
}

/**
 * `defaults` shows what the latest defaults would change; `adopt "latest"` or `adopt "<n>"`
 * moves to an epoch. An epoch saved by a newer version is shown as saved and never lowered:
 * `adopt` refuses it (`newer`), as going back is that version's choice to make.
 *
 * @param {string} verb "defaults" or "adopt".
 * @param {string} spec For "adopt": "latest" or an epoch number.
 * @param {{state: ServiceState, setKeys: string[], savedMode: boolean, savedThemes: ThemeChoice, panelKeys?: string[]}} ctx The context.
 * @returns {CommandResult & {epoch: number, latest: number, target: number, known: number[],
 *     changes: {key: string, from: *, to: *}[], kept: {key: string, where: string, undo: string}[]}}
 */
export function defaultsCommand(verb, spec, ctx) {
  var word = verb === "adopt" ? String(spec || "").trim() : ""
  var saved = ctx.state.epoch === null ? 1 : ctx.state.epoch
  var epoch = knownEpoch(saved)
  var known = []
  for (var i = 1; i <= LATEST_EPOCH; i++) known.push(i)
  var target = verb !== "adopt" || word === "latest" ? LATEST_EPOCH : /^\d+$/.test(word) ? Number(word) : NaN
  var base = { epoch: saved, latest: LATEST_EPOCH, known: known, target: target }
  if (saved > LATEST_EPOCH)
    return /** @type {*} */ ({ ok: verb !== "adopt", action: verb === "adopt" ? "refuse" : "show", reason: "newer", name: word,
                               epoch: saved, latest: LATEST_EPOCH, known: known, target: target, changes: [], kept: [] })
  if (known.indexOf(target) < 0)
    return /** @type {*} */ ({ ok: false, action: "refuse", reason: "unknown-epoch", name: word, epoch: epoch, latest: LATEST_EPOCH,
                               known: known, target: target, changes: [], kept: [] })
  var diff = defaultsDiff(epoch, target, ctx.setKeys || [], ctx.savedMode, ctx.savedThemes || {}, ctx.panelKeys || [])
  /** @type {*} */
  var out = { ok: true, action: verb === "adopt" ? "set" : "show", changes: diff.changes, kept: diff.kept }
  for (var k in base) out[k] = /** @type {*} */ (base)[k]
  if (verb === "adopt") out.state = withState(ctx.state, { epoch: target })
  return out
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
  /** @type {string[]} */
  var lines = []
  if (d.action === "set") lines.push("defaults now epoch " + d.target + (d.target === d.latest ? " (the latest)" : ""))
  else lines.push("your defaults: epoch " + d.epoch + "; latest: epoch " + d.latest)
  if (d.action === "show" && d.epoch === d.latest) return lines.concat(["already the latest defaults"]).join("\n")
  if (d.changes.length) {
    lines.push(d.action === "set" ? "changed:" : "would change:")
    d.changes.forEach(function(c) { lines.push("  " + c.key + "  " + inlineJson(c.from) + " -> " + inlineJson(c.to)) })
  } else lines.push(d.action === "set" ? "nothing changed for you" : "nothing would change for you")
  if (d.kept.length) {
    lines.push("kept, your own choice:")
    d.kept.forEach(function(c) { lines.push("  " + c.key + "  " + c.where + "  (to change it: " + c.undo + ")") })
  }
  if (d.action === "show") lines.push('apply: omarchy-shell ominous adopt "latest"')
  return lines.join("\n")
}
