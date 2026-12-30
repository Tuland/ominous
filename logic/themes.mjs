// Themes: reading a theme file, its sprite frames and jolts, the theme a mode shows, and the
// theme commands.

import { FALLBACK_THEMES, MODES, PHASES, isStrategy } from "./config.mjs"
import { cleanCaption, commandText, hasOwn, isPlainObject, isThemeName, numberOrNaN, parseCappedJson, sameJson, valuesByName } from "./values.mjs"
/** @import { Lines, Mode, Phase, ThemeChoice } from "./config.mjs" */
/** @import { OUTCOMES } from "./panel.mjs" */

// ---------------------------------------------------------------- Themes

/** What a watched theme file can hold: ThemeFileState.status. */
export var THEME_STATUSES = /** @type {const} */ (["loading", "ok", "missing", "invalid"])
export var THEME_STATUS = valuesByName(THEME_STATUSES)

/**
 * A theme file that could not be read: "missing" when it does not exist (a normal answer for
 * the user's folder), else "invalid".
 *
 * @param {boolean} notFound Whether the read failed because the file does not exist.
 * @returns {ThemeStatus}
 */
export function themeReadFailure(notFound) {
  return notFound ? "missing" : "invalid"
}

export var MAX_SPRITE = 40
// Frames per phase: the shipped themes use up to 34; a theme travels in every alert's payload.
export var MAX_FRAMES = 64
export var DEFAULT_FRAME_MS = 500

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
 * @typedef {typeof THEME_STATUSES[number]} ThemeStatus
 *
 * @typedef {Object} ThemeFileState  What a watched theme file holds right now.
 * @property {ThemeStatus} status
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
  var palette = spritePalette(rawPalette)
  if (palette === null) return null
  /** @type {Object<string, string[][]>} */
  var frames = {}
  for (var i = 0; i < PHASES.length; i++) {
    var list = phaseFrames(rawPhases[PHASES[i]])
    if (list === null) return null
    frames[PHASES[i]] = list
  }
  var all = PHASES.reduce(function(list, p) { return list.concat(frames[p]) }, /** @type {string[][]} */ ([]))
  var size = sharedSize(all)
  return size === null ? null : { palette: palette, cols: size.cols, rows: size.rows, frames: frames }
}

/**
 * A sprite's palette: one character to a color token. A longer key refuses the palette; a value
 * that is not a short string is left out.
 *
 * @param {*} raw The theme's `palette`.
 * @returns {?Object<string, string>} null when it is not an object or a key is not one character.
 */
export function spritePalette(raw) {
  if (!isPlainObject(raw)) return null
  /** @type {Object<string, string>} */
  var palette = {}
  for (var key in raw) {
    if (key.length !== 1) return null
    if (typeof raw[key] === "string" && raw[key].length <= 40) palette[key] = raw[key]
  }
  return palette
}

/**
 * One phase's frames, each a copy of a well-formed frame (frameSize).
 *
 * @param {*} raw The phase's entry in the theme's `phases`.
 * @returns {?string[][]} [] for no frames or an empty list (what normalizeTheme writes for such
 *     a phase); null for a list that is not one, too long, or holds a malformed frame.
 */
export function phaseFrames(raw) {
  var rawFrames = raw && raw.frames
  if (rawFrames === undefined || (Array.isArray(rawFrames) && rawFrames.length === 0)) return []
  if (!Array.isArray(rawFrames) || rawFrames.length > MAX_FRAMES) return null
  /** @type {string[][]} */
  var out = []
  for (var f = 0; f < rawFrames.length; f++) {
    if (frameSize(rawFrames[f]) === null) return null
    out.push(rawFrames[f].slice())
  }
  return out
}

/**
 * The size of one frame: rows of text, as many and as long as MAX_SPRITE allows, all of the
 * first row's length.
 *
 * @param {*} frame A frame.
 * @returns {?{cols: number, rows: number}} null when it is malformed.
 */
export function frameSize(frame) {
  if (!Array.isArray(frame) || frame.length < 1 || frame.length > MAX_SPRITE) return null
  var cols = typeof frame[0] === "string" ? frame[0].length : 0
  var ok = frame.every(function(row) { return typeof row === "string" && row.length >= 1 && row.length <= MAX_SPRITE && row.length === cols })
  return ok ? { cols: cols, rows: frame.length } : null
}

/**
 * The size every frame shares, so the card does not change shape as the phase moves.
 *
 * @param {string[][]} frames Every phase's frames, each well formed (frameSize).
 * @returns {?{cols: number, rows: number}} null when there is no frame or two sizes differ.
 */
export function sharedSize(frames) {
  if (frames.length === 0) return null
  var first = { cols: frames[0][0].length, rows: frames[0].length }
  var same = frames.every(function(f) { return f.length === first.rows && f[0].length === first.cols })
  return same ? first : null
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
 * @returns {{theme: ?Theme, emoji: string, status: ThemeStatus}} The normalized theme or null, its
 *     emoji (themeEmoji) or "", and "ok" or "invalid".
 */
export function parseThemeText(text) {
  var raw = parseCappedJson(text, MAX_THEME_CHARS)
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
  PHASES.forEach(function(name) { theme.phases[name] = phaseLook(rawPhases[name], sprite ? sprite.frames[name] : []) })
  return theme
}

/**
 * One phase's look: its color, caption, frames and timing, each checked or given its default.
 *
 * @param {*} raw The phase's entry in the theme's `phases`.
 * @param {string[][]} frames Its frames, checked (normalizeSprite), or [] without a sprite.
 * @returns {PhaseLook}
 */
export function phaseLook(raw, frames) {
  var p = raw && typeof raw === "object" ? raw : {}
  var ms = numberOrNaN(p.frameMs)
  var loopFrom = typeof p.loopFrom === "number" && Math.floor(p.loopFrom) === p.loopFrom &&
                 p.loopFrom >= 0 && p.loopFrom < frames.length ? p.loopFrom : 0
  var color = typeof p.color === "string" ? p.color.trim() : ""
  return {
    color: color.length <= 40 ? color : "",
    caption: typeof p.caption === "string" || typeof p.caption === "number" ? cleanCaption(String(p.caption)) : "",
    frames: frames,
    frameMs: isFinite(ms) ? Math.min(5000, Math.max(80, Math.round(ms))) : DEFAULT_FRAME_MS,
    shake: p.shake === true,
    loopFrom: loopFrom
  }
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
  var pending = { theme: null, error: "", pending: true, source: "asked" }
  // The file that answers for the name: the user's, or the shipped one when the user has none.
  var asked = user.status === "missing" ? shipped : user
  if (asked.status === "ok") return { theme: asked.theme, error: "", pending: false, source: "asked" }
  if (asked.status === "loading") return pending
  var error = user.status === "invalid" ? 'theme "' + name + '" is not valid JSON or cannot be read' : 'theme "' + name + '" not found'
  if (fallback.status === "ok") return { theme: fallback.theme, error: error, pending: false, source: "fallback" }
  if (fallback.status === "loading") return pending
  return { theme: normalizeTheme({}), error: error + "; default theme unavailable", pending: false, source: "none" }
}

/**
 * The name of the theme a card shows, from what its slot picked (pickTheme's `source`): the name
 * asked for, the mode's fallback, or "" with plain defaults.
 *
 * @param {Mode} mode The slot's mode.
 * @param {string} source What the slot picked: "asked", "fallback" or "none".
 * @param {string} name The theme asked for.
 * @returns {string}
 */
export function shownTheme(mode, source, name) {
  return source === "asked" ? name : source === "fallback" ? FALLBACK_THEMES[mode] : ""
}

/**
 * A theme with the line of each phase in place: the user's own (`captions`), else the built-in one
 * in Omarchy's language, else the theme file's.
 *
 * @param {Theme} theme The theme picked; left as it is.
 * @param {Lines=} own The user's lines for the theme's name; "" is no line.
 * @param {Lines=} builtIn The built-in lines for that name (View.characterLines).
 * @returns {Theme} A copy.
 */
export function withCaptions(theme, own, builtIn) {
  /** @type {Object<string, PhaseLook>} */
  var phases = {}
  PHASES.forEach(function(p) {
    var from = [own, builtIn].find(function(lines) { return !!lines && hasOwn(lines, p) })
    phases[p] = Object.assign({}, theme.phases[p], from ? { caption: from[p] } : {})
  })
  return Object.assign({}, theme, { phases: phases })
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
 * @param {Phase} phase The phase name.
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
 * @param {Phase} phase The phase name.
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
  if (!sameJson(before.palette, after.palette)) return false
  return PHASES.every(function(name) {
    var a = before.phases[name], b = after.phases[name]
    return a.loopFrom === b.loopFrom && sameJson(a.frames, b.frames)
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
// choice is saved in its own state file, which only the service writes. The replies are
// view/terminal.mjs's.

/**
 * The themes on disk by name, sorted. A user file wins over a shipped one of the same name.
 * Files whose name is not a valid theme name are left out.
 *
 * @param {string[]} userFiles File names in the user's themes folder.
 * @param {string[]} shippedFiles File names in the plugin's themes folder.
 * @returns {{name: string, source: string, folder: ("user"|"shipped")}[]} `source` says where it
 *     comes from in words, for `themes` and `status`; `folder` is the folder of the file in use.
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
      if (!m || !isThemeName(m[1]) || hasOwn(Object.prototype, m[1])) return
      byName[m[1]] = byName[m[1]] || {}
      byName[m[1]][where] = true
    })
  }
  add(userFiles, "user")
  add(shippedFiles, "shipped")
  return Object.keys(byName).sort().map(function(name) {
    var e = byName[name]
    return { name: name, source: isStrategy(name) ? "user (shadowed by the strategy " + name + ")"
                               : e.user && e.shipped ? "user (overrides shipped)" : e.user ? "user" : "shipped",
             folder: e.user ? "user" : "shipped" }
  })
}

/**
 * @typedef {Object} ThemeOutcome  What `theme` did, or why not.
 * @property {typeof OUTCOMES.theme[number]} kind
 * @property {ThemeChoice} [overrides]  For "set" and "reset": the new saved choice.
 * @property {string} [name]  The name asked for.
 * @property {string} [mode]  The mode it is for; for "reset", "" for both.
 * @property {string} [activeMode]  For "set": the mode the card is in.
 * @property {string[]} [available]  For "unknown": the theme names on disk.
 */

/**
 * What `theme "<spec>"` means. Without a mode a theme goes to playful. `reset` is the command
 * word, so a theme called "reset" can only be chosen in ominous.json.
 *
 * @param {string} spec "<name> [mode]" or "reset [mode]".
 * @param {ThemeChoice} overrides The saved choice so far.
 * @param {string[]} available The theme names on disk.
 * @param {string} activeMode The mode the card is in.
 * @returns {ThemeOutcome}
 */
export function themeCommand(spec, overrides, available, activeMode) {
  var words = commandText(spec).split(/\s+/).filter(function(w) { return w !== "" })
  var mode = words.length === 2 ? words[1] : ""
  if (words.length < 1 || words.length > 2 || (mode !== "" && /** @type {readonly string[]} */ (MODES).indexOf(mode) < 0)) return { kind: "usage" }
  /** @type {ThemeChoice} */
  var saved = {}
  MODES.forEach(function(m) { if (overrides && isThemeName(overrides[m])) saved[m] = overrides[m] })
  if (words[0] === "reset") return themeReset(saved, mode)
  return themeChoose(words[0], mode, saved, available || [], activeMode)
}

/**
 * `theme reset [mode]`: the saved choice without that mode, or without both.
 *
 * @param {ThemeChoice} saved The saved choice so far, checked.
 * @param {string} mode A mode, or "" for both.
 * @returns {ThemeOutcome}
 */
export function themeReset(saved, mode) {
  (mode !== "" ? [mode] : MODES).forEach(function(m) { delete saved[/** @type {Mode} */ (m)] })
  return { kind: "reset", overrides: saved, mode: mode }
}

/**
 * `theme "<name> [mode]"`: the saved choice with the name for the mode (playful when none), or
 * why not (themeRefusal).
 *
 * @param {string} name The name asked for.
 * @param {string} mode The mode asked for, or "".
 * @param {ThemeChoice} saved The saved choice so far, checked.
 * @param {string[]} available The theme names on disk.
 * @param {string} activeMode The mode the card is in.
 * @returns {ThemeOutcome}
 */
export function themeChoose(name, mode, saved, available, activeMode) {
  var refusal = themeRefusal(name, mode, available)
  if (refusal !== "") return { kind: refusal, name: name, available: available }
  var m = /** @type {Mode} */ (mode || "playful")
  saved[m] = name
  return { kind: "set", overrides: saved, name: name, mode: m, activeMode: activeMode }
}

/**
 * Why `theme` refuses a name for a mode: a strategy for professional, or a theme not on disk.
 *
 * @param {string} name The name asked for.
 * @param {string} mode The mode asked for, or "" for playful.
 * @param {string[]} available The theme names on disk.
 * @returns {Extract<typeof OUTCOMES.theme[number], "strategy-professional"|"unknown"> | ""}
 */
export function themeRefusal(name, mode, available) {
  if (isStrategy(name)) return mode === "professional" ? "strategy-professional" : ""
  return isThemeName(name) && available.indexOf(name) >= 0 ? "" : "unknown"
}
