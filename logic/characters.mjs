// The playful characters: the service's state file, the rotation pool, the strategies
// (shuffle, daily), and the next, exclude and defaults commands.

import { nextDue, upcomingStarts } from "./agenda.mjs"
import { FALLBACK_THEMES, LATEST_EPOCH, SETTING_KEYS, defaultsFor, inlineJson, isStrategy, knownEpoch, settingMode, settingValue } from "./config.mjs"
import { configSources } from "./overrides.mjs"
import { hasOwn, isPlainObject, isThemeName, pad2, parseCappedJson, quoted, sameJson } from "./values.mjs"
/** @import { AgendaEvent } from "./agenda.mjs" */
/** @import { Config, ThemeChoice } from "./config.mjs" */
/** @import { ConfigSource } from "./overrides.mjs" */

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
  return isThemeName(name) && !isStrategy(name) && !hasOwn(Object.prototype, name)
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
  var raw = parseCappedJson(saved, MAX_SERVICE_CHARS)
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
  if (sameJson(bag, st.bag) && sameJson(round, st.round)) return st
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
  return day.getFullYear() + "-" + pad2(day.getMonth() + 1) + "-" + pad2(day.getDate())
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
 * the same character); `consume` runs after a real card showed `shown`. The keys are
 * STRATEGY_NAMES (a test ties them); callers pass only a name that isStrategy accepts.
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
  var s = STRATEGIES[strategy]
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
  var s = STRATEGIES[strategy]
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
  var starts = upcomingStarts(events, cfg, nowMs)
  return starts.length ? Math.min.apply(null, starts) : nowMs
}

/** Why a characters command refused: CommandResult.reason. */
export var REFUSE_REASONS = /** @type {const} */ (["usage", "fixed-theme", "unknown", "professional", "excluded", "not-excluded", "too-few", "too-many", "newer", "unknown-epoch"])
/** What a characters command did or showed: CommandResult.action. */
export var COMMAND_ACTIONS = /** @type {const} */ (["pin", "show", "list", "refuse", "exclude", "include", "set"])

/**
 * @typedef {Object} RotationContext  What the character commands need to know.
 * @property {ServiceState} state
 * @property {string[]} catalog  Theme names on disk.
 * @property {string} professional  The professional mode's theme.
 * @property {string} playful  The playful mode's theme or strategy.
 * @property {string} next  The next character, or "" with a fixed playful theme.
 *
 * @typedef {typeof REFUSE_REASONS[number]} RefuseReason
 *
 * @typedef {"unknown"|"professional"|"excluded"|""} PoolRefusal
 *
 * @typedef {typeof COMMAND_ACTIONS[number]} CommandAction
 *
 * @typedef {Object} CommandResult  A command's answer as data; `state` set when it is to be saved.
 * @property {boolean} ok
 * @property {CommandAction} action  What was done or shown.
 * @property {RefuseReason} [reason]  For "refuse": why.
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
 * @returns {PoolRefusal}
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
  var strategy = isStrategy(ctx.playful) ? ctx.playful : ""
  var o = verb === "pin" ? pinName(String(spec || "").trim(), strategy, ctx) : { ok: true, action: "show" }
  var base = { strategy: strategy, next: ctx.next, pinned: ctx.state.pinned !== "" && ctx.state.pinned === ctx.next,
               pool: rotationPool(ctx.catalog, ctx.professional, ctx.state.exclude) }
  // The command's own fields first, then the base's others.
  return /** @type {*} */ (Object.assign({}, o, base, o))
}

/**
 * `pin "<name>"`: the name pinned for the next real card, or why not.
 *
 * @param {string} name The name asked for, trimmed.
 * @param {string} strategy The playful strategy, or "" for a fixed theme.
 * @param {RotationContext} ctx The context.
 * @returns {Object<string, *>} The command's own fields (nextCommand adds the rest).
 */
export function pinName(name, strategy, ctx) {
  if (name === "") return { ok: false, action: "refuse", reason: "usage", name: name }
  if (!strategy) return { ok: false, action: "refuse", reason: "fixed-theme", name: name }
  var refusal = poolRefusal(name, ctx)
  if (refusal !== "") return { ok: false, action: "refuse", reason: refusal, name: name }
  return { ok: true, action: "pin", name: name, next: name, pinned: true, state: withState(ctx.state, { pinned: name }) }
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
 * `excluded` lists the excluded themes; `exclude "<theme>"` and `include "<theme>"` change them.
 *
 * @param {string} verb "excluded", "exclude" or "include".
 * @param {string} spec For "exclude" and "include": a theme name.
 * @param {RotationContext} ctx The context.
 * @returns {CommandResult & {exclude: string[], pool: string[]}}
 */
export function excludeCommand(verb, spec, ctx) {
  var name = String(spec || "").trim()
  /** @type {Object<string, *>} */
  var o
  if (verb === "excluded") o = { ok: true, action: "list" }
  else if (name === "") o = { ok: false, action: "refuse", reason: "usage", name: verb }
  else o = verb === "include" ? includeName(name, ctx) : excludeName(name, ctx)
  var base = { exclude: ctx.state.exclude.slice(), pool: rotationPool(ctx.catalog, ctx.professional, ctx.state.exclude) }
  return /** @type {*} */ (Object.assign(o, { exclude: o.exclude || base.exclude, pool: o.pool || base.pool }))
}

/**
 * `include "<name>"`: the name back in the pool, or why not.
 *
 * @param {string} name The name asked for, trimmed.
 * @param {RotationContext} ctx The context.
 * @returns {Object<string, *>} The command's own fields (excludeCommand adds the rest).
 */
export function includeName(name, ctx) {
  var st = ctx.state
  if (st.exclude.indexOf(name) < 0) return { ok: false, action: "refuse", reason: "not-excluded", name: name }
  var back = st.exclude.filter(function(n) { return n !== name })
  return { ok: true, action: "include", name: name, exclude: back, pool: rotationPool(ctx.catalog, ctx.professional, back),
           state: withState(st, { exclude: back }) }
}

/**
 * Why `exclude` refuses a name: poolRefusal's reasons, then fewer than two left in the pool, then
 * too many excluded; "" when none.
 *
 * @param {string} name The name asked for.
 * @param {RotationContext} ctx The context.
 * @returns {string}
 */
export function excludeRefusal(name, ctx) {
  var refusal = poolRefusal(name, ctx)
  if (refusal !== "") return refusal
  if (rotationPool(ctx.catalog, ctx.professional, ctx.state.exclude).length - 1 < 2) return "too-few"
  return ctx.state.exclude.length >= MAX_STATE_NAMES ? "too-many" : ""
}

/**
 * `exclude "<name>"`: the name out of the pool (and unpinned), or why not.
 *
 * @param {string} name The name asked for, trimmed.
 * @param {RotationContext} ctx The context.
 * @returns {Object<string, *>} The command's own fields (excludeCommand adds the rest).
 */
export function excludeName(name, ctx) {
  var st = ctx.state
  var refusal = excludeRefusal(name, ctx)
  if (refusal !== "") return { ok: false, action: "refuse", reason: refusal, name: name }
  var out = st.exclude.concat([name])
  return { ok: true, action: "exclude", name: name, exclude: out, pool: rotationPool(ctx.catalog, ctx.professional, out),
           state: withState(st, { exclude: out, pinned: st.pinned === name ? "" : st.pinned }) }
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
  var differ = SETTING_KEYS.filter(function(k) { return !sameJson(settingValue(a, k), settingValue(b, k)) })
  // A key on its default changes; any other is the user's own choice, kept.
  var changes = differ.filter(function(k) { return sources[k] === "default" }).map(function(k) {
    return { key: k, from: settingValue(a, k), to: settingValue(b, k) }
  })
  var kept = differ.filter(function(k) { return sources[k] !== "default" }).map(function(k) {
    var by = KEPT_BY[/** @type {Exclude<ConfigSource, "default">} */ (sources[k])](k)
    return { key: k, where: by.where, undo: by.undo }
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
  var adopt = verb === "adopt"
  var word = adopt ? String(spec || "").trim() : ""
  var saved = ctx.state.epoch === null ? 1 : ctx.state.epoch
  var known = []
  for (var i = 1; i <= LATEST_EPOCH; i++) known.push(i)
  var target = adopt ? adoptTarget(word) : LATEST_EPOCH
  if (saved > LATEST_EPOCH) return defaultsNewer(adopt, word, saved, known, target)
  if (known.indexOf(target) < 0) return defaultsUnknown(word, knownEpoch(saved), known, target)
  return defaultsMove(adopt, saved, target, known, ctx)
}

/**
 * `defaults` or `adopt` when the saved epoch is newer than this version's: shown, never lowered.
 *
 * @param {boolean} adopt Whether the verb is `adopt` (refused) or `defaults` (shown).
 * @param {string} word The argument of `adopt`, trimmed.
 * @param {number} saved The saved epoch.
 * @param {number[]} known The epochs this version knows.
 * @param {number} target The epoch asked for.
 * @returns {*} The result, in defaultsCommand's shape.
 */
export function defaultsNewer(adopt, word, saved, known, target) {
  return { ok: !adopt, action: adopt ? "refuse" : "show", reason: "newer", name: word,
           epoch: saved, latest: LATEST_EPOCH, known: known, target: target, changes: [], kept: [] }
}

/**
 * `adopt` of an epoch this version does not know: refused.
 *
 * @param {string} word The argument, trimmed.
 * @param {number} epoch The epoch in use.
 * @param {number[]} known The epochs this version knows.
 * @param {number} target The epoch asked for (NaN for a word that is no epoch).
 * @returns {*} The result, in defaultsCommand's shape.
 */
export function defaultsUnknown(word, epoch, known, target) {
  return { ok: false, action: "refuse", reason: "unknown-epoch", name: word, epoch: epoch, latest: LATEST_EPOCH,
           known: known, target: target, changes: [], kept: [] }
}

/**
 * `defaults` shows what moving to the target epoch would change; `adopt` moves there.
 *
 * @param {boolean} adopt Whether the verb is `adopt`.
 * @param {number} saved The saved epoch.
 * @param {number} target The epoch to move to.
 * @param {number[]} known The epochs this version knows.
 * @param {{state: ServiceState, setKeys: string[], savedMode: boolean, savedThemes: ThemeChoice, panelKeys?: string[]}} ctx The context.
 * @returns {*} The result, in defaultsCommand's shape; with `state` for adopt.
 */
export function defaultsMove(adopt, saved, target, known, ctx) {
  var diff = defaultsDiff(knownEpoch(saved), target, ctx.setKeys || [], ctx.savedMode, ctx.savedThemes || {}, ctx.panelKeys || [])
  /** @type {*} */
  var out = { ok: true, action: adopt ? "set" : "show", changes: diff.changes, kept: diff.kept,
              epoch: saved, latest: LATEST_EPOCH, known: known, target: target }
  if (adopt) out.state = withState(ctx.state, { epoch: target })
  return out
}

/**
 * The epoch `adopt` asks for: "latest", or a number written in digits.
 *
 * @param {string} word The argument, trimmed.
 * @returns {number} The epoch, or NaN for any other word.
 */
export function adoptTarget(word) {
  if (word === "latest") return LATEST_EPOCH
  return /^\d+$/.test(word) ? Number(word) : NaN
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
 * @param {{key: string, where: string, undo: string}} c A kept key.
 * @returns {string}
 */
export function defaultsKeptLine(c) {
  return "  " + c.key + "  " + c.where + "  (to change it: " + c.undo + ")"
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
