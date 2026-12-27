// Themes: reading a theme file, its sprite frames and jolts, the theme a mode shows, and the
// theme commands.

import { rotationPool } from "./characters.mjs"
import { FALLBACK_THEMES, MODES, STRATEGY_NAMES, isStrategy } from "./config.mjs"
import { cleanText, isPlainObject, isThemeName, numberOrNaN, quoted } from "./values.mjs"
/** @import { ThemeChoice } from "./config.mjs" */

// ---------------------------------------------------------------- Themes

/** @type {Phase[]} */
export var PHASES = ["relaxed", "tense", "angry"]

export var MAX_SPRITE = 40
// Frames per phase: the shipped themes use up to 34; a theme travels in every alert's payload.
export var MAX_FRAMES = 64
export var DEFAULT_FRAME_MS = 500

export var THEME_USAGE = 'usage: theme "<name> [professional|playful]" or theme "reset [professional|playful]"'

/**
 * @typedef {"relaxed"|"tense"|"angry"} Phase
 */

/**
 * @typedef {Object} PhaseLook  One phase of a theme.
 * @property {string} color  A color token, or "" for the card's default.
 * @property {string} caption
 * @property {string[][]} frames  Sprite frames, each a list of text rows.
 * @property {number} frameMs
 * @property {boolean} shake
 * @property {number} loopFrom  The first looped frame: frames before it play once, as an intro.
 */

/**
 * @typedef {Object} Theme  A theme file after normalizeTheme.
 * @property {boolean} progress  Whether the card shows the progress line.
 * @property {Object<string, string>} palette  One character to a color token.
 * @property {number} cols
 * @property {number} rows
 * @property {Object<string, PhaseLook>} phases  One entry per Phase.
 */

/**
 * @typedef {Object} ThemeFileState  What a watched theme file holds right now.
 * @property {string} status  "loading", "ok", "missing" or "invalid".
 * @property {?Theme} theme
 */

/**
 * Checks a theme's pixel art. A sprite is a palette (one character to a color token) plus,
 * per phase, frames of equal-length text rows. Every frame of every phase shares one size,
 * so the card does not change shape as the phase moves.
 *
 * @param {*} rawPalette The theme's `palette`.
 * @param {Object<string, *>} rawPhases The theme's `phases`.
 * @returns {?{palette: Object<string, string>, cols: number, rows: number,
 *     frames: Object<string, string[][]>}} null when there is no sprite or it is malformed.
 */
export function normalizeSprite(rawPalette, rawPhases) {
  if (!isPlainObject(rawPalette)) return null
  /** @type {Object<string, string>} */
  var palette = {}
  for (var key in rawPalette) {
    if (key.length !== 1) return null
    if (typeof rawPalette[key] === "string" && rawPalette[key].length <= 40) palette[key] = rawPalette[key]
  }
  /** @type {Object<string, string[][]>} */
  var frames = {}
  var cols = 0, rows = 0, any = false
  for (var i = 0; i < PHASES.length; i++) {
    var rawFrames = rawPhases[PHASES[i]] && rawPhases[PHASES[i]].frames
    frames[PHASES[i]] = []
    // No frames, or an empty list (what normalizeTheme writes for such a phase): no sprite here.
    if (rawFrames === undefined || (Array.isArray(rawFrames) && rawFrames.length === 0)) continue
    if (!Array.isArray(rawFrames) || rawFrames.length > MAX_FRAMES) return null
    for (var f = 0; f < rawFrames.length; f++) {
      var frame = rawFrames[f]
      if (!Array.isArray(frame) || frame.length < 1 || frame.length > MAX_SPRITE) return null
      for (var r = 0; r < frame.length; r++) {
        var row = frame[r]
        if (typeof row !== "string" || row.length < 1 || row.length > MAX_SPRITE) return null
        if (cols === 0) { cols = row.length; rows = frame.length }
        if (row.length !== cols || frame.length !== rows) return null
      }
      frames[PHASES[i]].push(frame.slice())
      any = true
    }
  }
  return any ? { palette: palette, cols: cols, rows: rows, frames: frames } : null
}

/**
 * The strategies by group, each group with the emoji the bar panel shows for its strategies.
 * Every name of STRATEGY_NAMES is in one group; a new kind of strategy is a new group.
 *
 * @type {{id: string, emoji: string, names: string[]}[]}
 */
export var STRATEGY_GROUPS = [
  // Random picks: 🎲.
  { id: "random", emoji: "\uD83C\uDFB2", names: ["shuffle", "daily"] }
]

/** The longest theme file parsed, in characters: a shipped theme is about 90 KiB. */
export var MAX_THEME_CHARS = 1048576

/** The emoji the bar panel shows for a theme without a valid one of its own. */
export var FALLBACK_EMOJI = "\uD83D\uDC64"
/** The longest `emoji` a theme may give, in UTF-16 units. */
export var MAX_EMOJI_UNITS = 8

/**
 * Whether a code point can start an emoji: the pictographic blocks, and the older symbol blocks
 * that hold emoji. Skin tones, joiners and selectors only follow one.
 *
 * @param {number} c A code point.
 * @returns {boolean}
 */
export function isEmojiBase(c) {
  return (c >= 0x1F000 && c <= 0x1FAFF && !(c >= 0x1F3FB && c <= 0x1F3FF) && !(c >= 0x1F1E6 && c <= 0x1F1FF))
    || (c >= 0x2600 && c <= 0x27BF) || (c >= 0x2300 && c <= 0x23FF) || (c >= 0x2B00 && c <= 0x2BFF)
}

/**
 * The emoji a theme file names for the bar panel, if it is exactly one: a base emoji with an
 * optional variation selector and skin tone, further ones joined only by a zero-width joiner, or
 * a flag (two regional indicators). Two emoji side by side, text or markup are refused. The
 * card never uses it, and normalizeTheme drops it.
 *
 * @param {*} raw The parsed theme file; untrusted.
 * @returns {string} The emoji, or "" (the panel then shows FALLBACK_EMOJI).
 */
export function themeEmoji(raw) {
  var e = isPlainObject(raw) ? raw.emoji : undefined
  if (typeof e !== "string" || e.length === 0 || e.length > MAX_EMOJI_UNITS) return ""
  /** @type {number[]} */
  var cps = []
  for (var i = 0; i < e.length; i++) {
    var c = e.charCodeAt(i)
    if (c >= 0xD800 && c <= 0xDBFF && i + 1 < e.length) {
      var d = e.charCodeAt(i + 1)
      if (d >= 0xDC00 && d <= 0xDFFF) { c = (c - 0xD800) * 0x400 + (d - 0xDC00) + 0x10000; i++ }
    }
    cps.push(c)
  }
  var ri = function(/** @type {number} */ x) { return x >= 0x1F1E6 && x <= 0x1F1FF }
  if (cps.length === 2 && ri(cps[0]) && ri(cps[1])) return e
  var k = 0
  while (true) {
    if (k >= cps.length || !isEmojiBase(cps[k])) return ""
    k++
    if (k < cps.length && cps[k] === 0xFE0F) k++
    if (k < cps.length && cps[k] >= 0x1F3FB && cps[k] <= 0x1F3FF) k++
    if (k === cps.length) return e
    if (cps[k] !== 0x200D) return ""
    k++
  }
}

/**
 * Reads a theme file's text: a text over MAX_THEME_CHARS is not parsed on the shell's thread.
 *
 * @param {string} text The file's content; untrusted.
 * @returns {{theme: ?Theme, emoji: string, status: string}} The normalized theme or null, its
 *     emoji (themeEmoji) or "", and "ok" or "invalid".
 */
export function parseThemeText(text) {
  /** @type {*} */
  var raw = null
  if (text.length <= MAX_THEME_CHARS) {
    try { raw = JSON.parse(text) } catch (e) { raw = null }
  }
  var theme = raw === null ? null : normalizeTheme(raw)
  return { theme: theme, emoji: themeEmoji(raw), status: theme ? "ok" : "invalid" }
}

/**
 * Cleans a parsed theme file. A bad sprite is dropped on its own; colors, captions and the
 * rest still apply. Missing colors stay "" for the overlay to fill in with its per-phase
 * defaults.
 *
 * @param {*} raw The parsed file.
 * @returns {?Theme} null if it is not an object.
 */
export function normalizeTheme(raw) {
  if (!isPlainObject(raw)) return null
  var rawPhases = raw.phases && typeof raw.phases === "object" ? raw.phases : {}
  var sprite = normalizeSprite(raw.palette, rawPhases)
  /** @type {Theme} */
  var theme = { progress: raw.progress === true, palette: sprite ? sprite.palette : {},
                cols: sprite ? sprite.cols : 0, rows: sprite ? sprite.rows : 0, phases: {} }
  PHASES.forEach(function(name) {
    var p = rawPhases[name] && typeof rawPhases[name] === "object" ? rawPhases[name] : {}
    var ms = numberOrNaN(p.frameMs)
    var count = sprite ? sprite.frames[name].length : 0
    var loopFrom = typeof p.loopFrom === "number" && Math.floor(p.loopFrom) === p.loopFrom &&
                   p.loopFrom >= 0 && p.loopFrom < count ? p.loopFrom : 0
    var color = typeof p.color === "string" ? p.color.trim() : ""
    var caption = typeof p.caption === "string" || typeof p.caption === "number" ? cleanText(String(p.caption), 80) : ""
    theme.phases[name] = {
      color: color.length <= 40 ? color : "",
      caption: caption,
      frames: sprite ? sprite.frames[name] : [],
      frameMs: isFinite(ms) ? Math.min(5000, Math.max(80, Math.round(ms))) : DEFAULT_FRAME_MS,
      shake: p.shake === true,
      loopFrom: loopFrom
    }
  })
  return theme
}

/**
 * Picks the theme to use from the three files a mode watches: the user's `<name>.json`, the
 * plugin's `<name>.json` and the plugin's default for the mode. A theme that is absent or
 * broken falls back to the mode's default and says so in `error`, and the alert never waits
 * on a theme (the last resort is an empty theme: plain defaults).
 *
 * @param {string} name The theme name asked for.
 * @param {ThemeFileState} user The user's file.
 * @param {ThemeFileState} shipped The plugin's file of that name.
 * @param {ThemeFileState} fallback The plugin's default for the mode.
 * @returns {{theme: ?Theme, error: string, pending: boolean, source: string}} pending while a
 *     file that decides is still loading; source says which theme it is: "asked" (the name asked
 *     for, also while pending), "fallback" (the mode's default) or "none" (plain defaults).
 */
export function pickTheme(name, user, shipped, fallback) {
  var error = ""
  var pending = { theme: null, error: "", pending: true, source: "asked" }
  if (user.status === "ok") return { theme: user.theme, error: "", pending: false, source: "asked" }
  if (user.status === "loading") return pending
  if (user.status === "invalid") {
    error = 'theme "' + name + '" is not valid JSON or cannot be read'
  } else {
    if (shipped.status === "ok") return { theme: shipped.theme, error: "", pending: false, source: "asked" }
    if (shipped.status === "loading") return pending
    error = 'theme "' + name + '" not found'
  }
  if (fallback.status === "ok") return { theme: fallback.theme, error: error, pending: false, source: "fallback" }
  if (fallback.status === "loading") return pending
  return { theme: normalizeTheme({}), error: error + "; default theme unavailable", pending: false, source: "none" }
}

/**
 * The playful character a card shows, from the theme its slot picked (pickTheme's `source`):
 * the name asked for, the mode's fallback, or "" with plain defaults.
 *
 * @param {string} source "asked", "fallback" or "none".
 * @param {string} playful The playful character asked for.
 * @returns {string}
 */
export function shownCharacter(source, playful) {
  return source === "asked" ? playful : source === "fallback" ? FALLBACK_THEMES.playful : ""
}

/**
 * The sprite frame to draw; the index may run past the end, or below zero.
 *
 * @param {string[][]} frames The phase's frames.
 * @param {number} index The frame counter.
 * @returns {?string[]} The frame's rows, or null when there are no frames.
 */
export function frameAt(frames, index) {
  return frames && frames.length > 0 ? frames[((index % frames.length) + frames.length) % frames.length] : null
}

/**
 * The frame after `index`: the next one, or `loopFrom` after the last, so the frames before
 * `loopFrom` play once as an intro and the rest loop.
 *
 * @param {number} index The frame shown now.
 * @param {number} count How many frames the phase has.
 * @param {number} loopFrom The first looped frame (normalized: 0 <= loopFrom < count).
 * @returns {number} The frame to show next; 0 when there are no frames.
 */
export function nextFrame(index, count, loopFrom) {
  if (count <= 0) return 0
  return index + 1 < count ? index + 1 : loopFrom
}

/**
 * Whether the sprite jolts as soon as it shows this phase: only angry, only when the theme asks
 * for it, and only without an intro (with one, the jolt waits for the loop: joltOnStep).
 *
 * @param {string} phase The phase name.
 * @param {PhaseLook} spec The phase's look.
 * @returns {boolean}
 */
export function joltOnEnter(phase, spec) {
  return phase === "angry" && spec.shake === true && spec.loopFrom === 0
}

/**
 * Whether the sprite jolts on this frame step: when an angry intro hands over to its loop,
 * that is, on the step from frame `loopFrom - 1` to `loopFrom`. That step happens once per
 * intro, since the loop comes back to `loopFrom` from its last frame.
 *
 * @param {string} phase The phase name.
 * @param {PhaseLook} spec The phase's look.
 * @param {number} from The frame shown before the step.
 * @param {number} to The frame shown after it.
 * @returns {boolean}
 */
export function joltOnStep(phase, spec, from, to) {
  return phase === "angry" && spec.shake === true && spec.loopFrom > 0 &&
         to === spec.loopFrom && from === spec.loopFrom - 1
}

/**
 * Whether two normalized themes draw the same animation: same size, palette, and frames and
 * `loopFrom` in every phase. An open card gets a fresh theme object with each update, and only a
 * real change of art restarts the frames.
 *
 * @param {?Theme} before The theme shown so far, or null.
 * @param {?Theme} after The theme now.
 * @returns {boolean} false when either is null.
 */
export function sameArt(before, after) {
  if (!before || !after) return false
  if (before.cols !== after.cols || before.rows !== after.rows) return false
  if (JSON.stringify(before.palette) !== JSON.stringify(after.palette)) return false
  return PHASES.every(function(name) {
    var a = before.phases[name], b = after.phases[name]
    return a.loopFrom === b.loopFrom && JSON.stringify(a.frames) === JSON.stringify(b.frames)
  })
}

/**
 * Where the sprite's top goes: centred on the text band beside it (from the title to the last
 * line before the buttons), in whole pixels, and never above the top of the text column.
 *
 * @param {number} bandTop The band's top.
 * @param {number} bandBottom The band's bottom.
 * @param {number} spriteHeight The sprite's height.
 * @param {number} columnTop The text column's top.
 * @returns {number} The sprite's y, in the same coordinates.
 */
export function spriteTop(bandTop, bandBottom, spriteHeight, columnTop) {
  return Math.max(columnTop, Math.round(bandTop + (bandBottom - bandTop - spriteHeight) / 2))
}

// ---------------------------------------------------------------- Theme commands
// `themes` lists, `theme "<name> [mode]"` chooses, `theme reset` forgets. The
// choice is saved in its own state file, which only the service writes.

/**
 * The themes on disk by name, sorted. A user file wins over a shipped one of the same name.
 * Files whose name is not a valid theme name are left out.
 *
 * @param {string[]} userFiles File names in the user's themes folder.
 * @param {string[]} shippedFiles File names in the plugin's themes folder.
 * @returns {{name: string, source: string}[]}
 */
export function themeCatalog(userFiles, shippedFiles) {
  /** @type {Object<string, {user?: boolean, shipped?: boolean}>} */
  var byName = Object.create(null)
  /**
   * Records the theme files of one folder.
   *
   * @param {string[]} files File names.
   * @param {"user"|"shipped"} where Which folder.
   */
  function add(files, where) {
    (files || []).forEach(function(/** @type {string} */ f) {
      var m = /^(.*)\.json$/.exec(String(f))
      // Not a name every object already has (`__proto__.json`): it would key Object.prototype.
      if (!m || !isThemeName(m[1]) || Object.prototype.hasOwnProperty.call(Object.prototype, m[1])) return
      byName[m[1]] = byName[m[1]] || {}
      byName[m[1]][where] = true
    })
  }
  add(userFiles, "user")
  add(shippedFiles, "shipped")
  return Object.keys(byName).sort().map(function(name) {
    var e = byName[name]
    return { name: name, source: isStrategy(name) ? "user (shadowed by the strategy " + name + ")"
                               : e.user && e.shipped ? "user (overrides shipped)" : e.user ? "user" : "shipped" }
  })
}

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
  var pool = strategy ? rotationPool(catalog.map(function(t) { return t.name }), effective.professional,
                                     rotation ? rotation.exclude : []) : []
  var rows = catalog.map(function(t) {
    var marks = []
    if (strategy && pool.indexOf(t.name) >= 0) marks.push("in pool")
    if (strategy && rotation && rotation.exclude.indexOf(t.name) >= 0) marks.push("excluded")
    if (strategy && rotation && rotation.next === t.name) marks.push("next")
    return { name: t.name, source: t.source + (marks.length ? ", " + marks.join(", ") : "") }
  })
  MODES.forEach(function(m) {
    if (m === "playful" && strategy) return
    if (!rows.some(function(r) { return r.name === effective[m] }))
      rows.push({ name: effective[m], source: "missing: falls back to " + FALLBACK_THEMES[m] })
  })
  var nameW = Math.max.apply(null, rows.map(function(r) { return r.name.length }))
  var srcW = Math.max.apply(null, rows.map(function(r) { return r.source.length }))
  /**
   * Pads a string with spaces to a width.
   *
   * @param {string} s The text.
   * @param {number} w The width.
   * @returns {string}
   */
  function pad(s, w) { while (s.length < w) s += " "; return s }
  return rows.map(function(r) {
    var users = MODES.filter(function(m) { return effective[m] === r.name })
    return (pad(r.name, nameW) + "  " + pad(r.source, srcW) + (users.length ? "  <- " + users.join(", ") : "")).replace(/\s+$/, "")
  }).concat(strategy ? ["playful: strategy " + strategy + " (picks from the pool; see next)"] : []).join("\n")
}

/**
 * What `theme "<spec>"` means. Without a mode a theme goes to playful. `reset` is the command
 * word, so a theme called "reset" can only be chosen in ominous.json.
 *
 * @param {string} spec "<name> [mode]" or "reset [mode]".
 * @param {ThemeChoice} overrides The saved choice so far.
 * @param {string[]} available The theme names on disk.
 * @param {string} activeMode The mode the card is in.
 * @returns {{error: string}|{overrides: ThemeChoice, message: string}} The overrides are
 *     the new saved choice.
 */
export function themeCommand(spec, overrides, available, activeMode) {
  var words = String(spec || "").trim().split(/\s+/).filter(function(w) { return w !== "" })
  if (words.length < 1 || words.length > 2) return { error: THEME_USAGE }
  var mode = words.length === 2 ? words[1] : ""
  if (mode !== "" && /** @type {string[]} */ (MODES).indexOf(mode) < 0) return { error: THEME_USAGE }
  /** @type {ThemeChoice} */
  var next = {}
  MODES.forEach(function(m) { if (overrides && isThemeName(overrides[m])) next[m] = overrides[m] })
  if (words[0] === "reset") {
    (mode !== "" ? [mode] : MODES).forEach(function(m) { delete next[m] })
    return { overrides: next, message: (mode !== "" ? mode + " theme" : "themes") + " back to ominous.json" }
  }
  var name = words[0]
  if (isStrategy(name)) {
    if (mode === "professional") return { error: "a strategy picks a playful character: " + name + " cannot be the professional theme" }
  } else if (!isThemeName(name) || (available || []).indexOf(name) < 0)
    return { error: 'no theme ' + quoted(name) + '; available: ' + (available || []).filter(function(n) { return !isStrategy(n) }).join(", ")
                    + "; strategies (playful): " + STRATEGY_NAMES.join(", ") }
  mode = mode || "playful"
  next[mode] = name
  return { overrides: next,
           message: mode + " theme: " + name + (activeMode !== mode
             ? " (the card is in " + activeMode + " mode: press M on it, or click its switch)" : "") }
}
