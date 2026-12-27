.pragma library

// Every decision the plugin makes, as pure functions: no QML types, so the tests
// in tests/ run them under node, and Service.qml and Alert.qml stay glue.
//
// Terms follow docs/glossary.md. Where a code name differs from its term: `dim` is the Veil,
// `leadSeconds` is Card appears, `tenseSeconds` is Turns tense.
//
//   Constants
//   Values and links ......... isPlainObject, numberOrNaN, quoted, cleanText, isThemeName, safeUrl, hostOf, linkHost, displayHost, shortHost, checkHostList, resolveJoinHosts, joinChoices, joinDifferences, hostList, hostIn, joinTarget, unknownLinkTip
//   Config and saved state ... knownEpoch, defaultsFor, isStrategy, isModeTheme, checkSeconds, checkVeil, checkBoolean, checkMode, checkCalendars, checkHosts, checkServiceNames, checkThemes, keysSet, checkConfig, normalizeConfig, stripJsonc, parseConfig (MAX_CONFIG_CHARS), inlineJson, formatConfig, configSchema, resolveMode, savedMode (MAX_STATE_CHARS), parseThemeOverrides, resolveThemes, isOwnEcho
//   Panel settings ........... checkOverride, parseOverrides, fileValues, withOverrides, overridesText, overrideLabel, setCommand, resetCommand, modeCommand, configSources
//   Saving to the file ....... inUseConfig, saveRefusal, saveDocument, savedConfigText, settingsDiff
//   Agenda ................... omacalCommand, calendarKey, parseCalendars (CALENDARS_COMMAND, CALENDARS_TIMEOUT_SECONDS), isDateMs, hasDateStart, inChosenCalendars, alertRefusal (ALERT_RULES), isAlertable, isConfirmed, eventKey, nextDue, inAlertWindow, isDueNow, claimDue, newRefusals, pruneFired, statusSnapshot, utf8Over, readAgenda
//   The open card ............ validEventId, shownFor, changedFields, closingKind, closingFollow, calendarFollow, followShown, closingUntil, closingLogLine, holdsAlerts, holdCommand, holdLeft
//   Timing on the card ....... phase, tenseIntroMs, tenseThresholdMs, tenseWindowMs, tenseStartFrame, latchedTenseThresholdMs, isNewCard, progress, countdown, countdownSample, unusedDescent, isOver, shouldClose, clockLabel, noticeText
//   Card input ............... isGuarded, initialSelection, nextSelection, activation, isRealScreen, pickScreen, nextScreen, returnsFromAside
//   Themes ................... isEmojiBase, themeEmoji, parseThemeText, normalizeSprite, normalizeTheme, pickTheme, shownCharacter, frameAt, nextFrame, joltOnEnter, joltOnStep, sameArt, spriteTop
//   Theme commands ........... themeCatalog, formatThemeList, themeCommand
//   Characters ............... isCharacterName, cleanNames, parseServiceState, serviceStateText, withState, initialEpoch, rotationPool, characterChoices, randomIndex, dealRound, reconcileBag, fnv1a, localDay, dailyOrder, dailyPick, dailyAfterCard, nextCharacter, consumeCharacter, pickTime, poolRefusal, nextCommand, formatNext, excludeCommand, formatExclude, defaultsDiff, defaultsCommand, formatDefaults
//   Bar panel ................ choiceEmoji, poolCommands, calendarsCommand, panelModel (PANEL_ROWS, PANEL_ALWAYS, PANEL_TEXT)
//   Commands ................. commandOf, commandRefusal (COMMANDS)
//   Panel demo ............... demoCommand, demoStatus, demoRefuses, demoPanelRect (DEMO_SCENES)
//   Payloads ................. eventPayload, look, cardTiming, followLook, normalizeNotice, normalizeStill, stillFrame, normalizePayload, testPayload, previewPayload

// ---------------------------------------------------------------- Constants

/**
 * The meeting services recognized by default, as (host, name): the narrowest host that covers
 * the service's meeting links. The host list below comes from the first column and the Join
 * button shows the name of a recognized host under one of them.
 */
var JOIN_SERVICES = [
  ["meet.google.com", "Meet"], ["zoom.us", "Zoom"], ["zoom.com", "Zoom"], ["zoomgov.com", "Zoom"],
  ["teams.microsoft.com", "Teams"], ["teams.live.com", "Teams"], ["teams.microsoft.us", "Teams"],
  ["teams.cloud.microsoft", "Teams"], ["webex.com", "Webex"], ["meet.jit.si", "Jitsi"],
  ["whereby.com", "Whereby"], ["gotomeeting.com", "GoTo"], ["meet.goto.com", "GoTo"],
  ["v.ringcentral.com", "RingCentral"], ["8x8.vc", "8x8"], ["meet.proton.me", "Proton Meet"],
  ["facetime.apple.com", "FaceTime"]
]

/** The hosts recognized when ominous.json has no joinHosts. */
var DEFAULT_JOIN_HOSTS = JOIN_SERVICES.map(function(e) { return e[0] })

/** The meeting services by name, once each, in JOIN_SERVICES order (`joinServicesRemove`). */
var JOIN_SERVICE_NAMES = JOIN_SERVICES.map(function(e) { return e[1] })
  .filter(function(n, i, all) { return all.indexOf(n) === i })

/** Other meeting hosts, shown commented out in the printed config for the user to enable. */
var OPTIONAL_JOIN_HOSTS = [
  "meetings.ringcentral.com", "vc.larksuite.com", "vc.feishu.cn", "voovmeeting.com", "cliq.zoho.eu",
  "meeting.zoho.com",
  "call.lifesizecloud.com", "app.livestorm.com", "event.demio.com", "streamyard.com", "riverside.fm",
  "tuple.app", "meet.pumble.com", "join.gong.io", "go.chorus.ai", "doxy.me"
]

/**
 * A host in ominous.json's JSON Schema, for editors: wider than the runtime on purpose (upper
 * case and a trailing dot pass), since the runtime cleans a host before HOST_PATTERN checks it.
 */
var SCHEMA_HOST_PATTERN = "^[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)+\\.?$"

/**
 * A cleaned host (trimmed, lower case, no trailing dot): letters, digits and hyphens in at least
 * two dot-separated labels. The config's host lists and the Join button use it.
 */
var HOST_PATTERN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/

/** The longest timing, in seconds, of "Card appears" and "Turns tense" (and of a payload's). */
var TIMING_MAX_SECONDS = 3600

/**
 * The one declaration of every key ominous.json reads, in the order the printed config shows
 * them. The defaults, the comments of `config`, the example file and the JSON Schema all come
 * from here; normalizeConfig stays hand-written and a test checks it accepts each default.
 *
 * @type {ConfigField[]}
 */
var CONFIG_FIELDS = [
  { key: "calendars", default: [],
    description: "Calendars that alert, by name or id (see `omacal calendars`). Empty = all of them.",
    schema: { type: "array", items: { type: ["string", "number"] } } },
  { key: "onlyWithLink", default: false,
    description: "true = alert only for meetings with an https join link.",
    schema: { type: "boolean" } },
  { key: "joinHosts", default: DEFAULT_JOIN_HOSTS, optional: OPTIONAL_JOIN_HOSTS,
    description: "Meeting hosts where Join is selected first (subdomains too); your list replaces this one. Recognized means the service, not the meeting.",
    schema: { type: "array", items: { type: "string", pattern: SCHEMA_HOST_PATTERN } } },
  // The three below change joinHosts without restating it (resolveJoinHosts).
  { key: "joinServicesRemove", default: [],
    description: "Meeting services to take out of joinHosts, by name (Meet, Zoom, Teams...): all their hosts go.",
    schema: { type: "array", items: { type: "string", enum: JOIN_SERVICE_NAMES } } },
  { key: "joinHostsAdd", default: [],
    description: "Hosts to add to joinHosts, such as one of the commented ones above.",
    schema: { type: "array", items: { type: "string", pattern: SCHEMA_HOST_PATTERN } } },
  { key: "joinHostsRemove", default: [],
    description: "Single hosts to take out of joinHosts.",
    schema: { type: "array", items: { type: "string", pattern: SCHEMA_HOST_PATTERN } } },
  // "Card appears" in the panel and the docs.
  { key: "leadSeconds", default: 60,
    description: "Seconds before the start when the card appears (0-" + TIMING_MAX_SECONDS + ").",
    schema: { type: "number", minimum: 0, maximum: TIMING_MAX_SECONDS } },
  // "Turns tense" in the panel and the docs.
  { key: "tenseSeconds", default: 15,
    description: "Seconds before the start when the card turns tense (0-" + TIMING_MAX_SECONDS + "); 0 = never.",
    schema: { type: "number", minimum: 0, maximum: TIMING_MAX_SECONDS } },
  { key: "fullTenseIntro", default: false,
    description: "true = turn tense earlier, while the card is open, so the tense intro plays whole.",
    schema: { type: "boolean" } },
  // The "Veil" in the panel and the docs.
  { key: "dim", default: null,
    description: "Opacity of the veil behind the card, 0-1; null = the theme's own.",
    schema: { type: ["number", "null"], minimum: 0, maximum: 1 } },
  { key: "returnWhenStarted", default: false,
    description: "true = a card set aside on another monitor comes back when the meeting starts.",
    schema: { type: "boolean" } },
  { key: "mode", default: "playful",
    description: "Mode until you switch on the card (M): professional or playful.",
    schema: { enum: ["professional", "playful"] } },
  { key: "themes", default: { professional: "classic", playful: "shuffle" },
    description: "Theme of each mode (see `omarchy-shell ominous themes`); playful may name a strategy: shuffle or daily.",
    schema: { type: "object",
              properties: { professional: { type: "string", pattern: "^[a-z0-9_-]{1,40}$" },
                            playful: { type: "string", pattern: "^[a-z0-9_-]{1,40}$" } },
              additionalProperties: false } }
]

/** Where the schema of ominous.json is published, for the `$schema` key of the printed config. */
var SCHEMA_URL = "https://raw.githubusercontent.com/Tuland/ominous/main/docs/ominous.schema.json"

/** Where the keys are explained at length. */
var CONFIG_DOCS_URL = "https://github.com/Tuland/ominous/blob/main/docs/configuration.md"

/** @type {Config} */
var DEFAULTS = (function() {
  var d = /** @type {*} */ ({})
  CONFIG_FIELDS.forEach(function(f) { d[f.key] = f.default })
  return d
})()

/** The newest set of defaults: the one CONFIG_FIELDS declares, and the one a new install gets. */
var LATEST_EPOCH = 2

/**
 * Per older epoch, only the defaults that differ from the latest. An install keeps the epoch it
 * started with (service.json), so a default changed later never changes its card; a nested object
 * (`themes`) is merged key by key. Epoch 1: the defaults up to 0.3.5.
 *
 * @type {Object<number, Object<string, *>>}
 */
var EPOCH_DEFAULTS = { 1: { mode: "professional", themes: { playful: "marine" } } }

/** The theme a mode falls back to when its own cannot be used, whatever the epoch. */
var FALLBACK_THEMES = { professional: "classic", playful: "marine" }

/** Names that pick the playful character instead of naming a theme (see STRATEGIES). */
var STRATEGY_NAMES = ["shuffle", "daily"]

/** @type {Mode[]} */
var MODES = ["professional", "playful"]
/** @type {Phase[]} */
var PHASES = ["relaxed", "tense", "angry"]

// A meeting that started at most this long ago still alerts: covers a
// suspend, a shell restart or an OmaCal sync that lands a little late.
var GRACE_SECONDS = 120
// Invitations the user has not confirmed that start within this of an alert share its card,
// so a flood of them gives at most one card per minute of start times (not of wall clock).
var GROUP_SECONDS = 60
// fullTenseIntro never moves tense for an intro longer than this.
var MAX_STRETCH_INTRO_MS = 15000
// With fullTenseIntro, a relaxed phase shorter than this is skipped: the card opens in tense.
var MIN_RELAXED_MS = 1000

// The most of OmaCal's output one agenda refresh accepts. The command reads one byte more, so a
// cut output is always over the limit and the shell never holds more than that.
var AGENDA_MAX_BYTES = 1048576
// OmaCal builds the agenda from subscribed calendars whose publishers are untrusted, so a
// hostile feed could make it grow without end or never finish. Its private writable memory
// (heap and private anonymous mappings, not shared ones; `ulimit -d`, in KiB) and its wall clock
// are bounded.
var AGENDA_DATA_LIMIT_KIB = 524288
// Seconds before the read gets SIGTERM, and seconds after that before SIGKILL: 35 s at most,
// under the 60 s poll, so a hung OmaCal does not block the next read while the signals can take
// effect.
var AGENDA_TIMEOUT_SECONDS = 30
var AGENDA_KILL_AFTER_SECONDS = 5
// What the service runs for the agenda: fixed strings with no outside data in them. `timeout` is
// outermost, so the deadline covers the whole read: GNU `timeout` (Omarchy's; uutils `timeout -k`
// kills only its direct child) signals the process group of the `bash` below, OmaCal and `head`
// and any descendant that keeps the pipe open, which would otherwise hold the read past OmaCal's
// own exit. Inside, `set -e` stops the read when `ulimit` fails, so OmaCal never runs unbounded;
// the memory limit covers OmaCal and `head`. The TERM trap keeps `bash`, the process `timeout`
// waits on, alive until the pipeline is gone, so a part that ignores SIGTERM still gets GNU
// `timeout`'s SIGKILL 5 s later (which ends `timeout` too); children get the default TERM action,
// as a trap with a command is not inherited. `head` bounds the bytes that reach the shell, and
// OmaCal gets SIGPIPE. See docs/contributing/security.md.
var AGENDA_COMMAND = omacalCommand("agenda --days 2 --json", AGENDA_TIMEOUT_SECONDS, AGENDA_MAX_BYTES)

/**
 * The argument list that runs one OmaCal command within the agenda's bounds (AGENDA_COMMAND's
 * comment): `timeout` outermost with the 5 s kill, the memory limit, the TERM trap, and at most
 * `maxBytes` and one byte of output.
 *
 * @param {string} args OmaCal's arguments: fixed words, never outside data.
 * @param {number} timeoutSeconds The deadline.
 * @param {number} maxBytes The most bytes read; one more marks the output as cut.
 * @returns {string[]}
 */
function omacalCommand(args, timeoutSeconds, maxBytes) {
  return ["timeout", "-k", String(AGENDA_KILL_AFTER_SECONDS), String(timeoutSeconds),
          "bash", "-c", "set -e -o pipefail; ulimit -d " + AGENDA_DATA_LIMIT_KIB +
          "; trap 'wait; exit 143' TERM; omacal " + args + " | head -c " + (maxBytes + 1)]
}
// How long a card that follows a removed, declined, quiet or moved meeting stays before closing.
var CLOSING_SECONDS = 15
// The longest any wait for new alerts lasts: a hold (the `hold` command) or a closing card's
// countdown (normalizeNotice). A wait further away than this counts as over, so a
// wall clock stepped back cannot stretch it.
var HOLD_MAX_SECONDS = 60
// The card fields a "changed" note can name, in the order it names them, with the payload key
// each one stands for.
var NOTICE_FIELDS = [["title", "title"], ["end", "endMs"], ["place", "location"], ["calendar", "calendar"], ["link", "url"]]
/**
 * Each kind of notice, and the card line it shows (before the closing countdown): only a fixed
 * vocabulary, field names and a time, never text from the calendar or from the payload's sender.
 * Read only by own keys (NOTICE_KINDS, noticeText), so `__proto__` or `toString` is no kind.
 *
 * @type {Object<string, (n: Notice, nowMs: number) => string>}
 */
var NOTICES = {
  changed: function(n) { return "Changed in your calendar: " + n.fields.join(", ") },
  moved: function(n, nowMs) { return "Moved to " + clockLabel(n.movedToMs, nowMs) },
  removed: function() { return "Removed from your calendar" },
  declined: function() { return "Declined in your calendar" },
  quiet: function() { return "Quiet in OmaCal" }
}
var NOTICE_KINDS = Object.keys(NOTICES)
var WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

var MAX_SPRITE = 40
// Frames per phase: the shipped themes use up to 34; a theme travels in every alert's payload.
var MAX_FRAMES = 64
var DEFAULT_FRAME_MS = 500

var THEME_USAGE = 'usage: theme "<name> [professional|playful]" or theme "reset [professional|playful]"'

/**
 * @typedef {"professional"|"playful"} Mode
 * @typedef {"relaxed"|"tense"|"angry"} Phase
 * @typedef {Object<string, string>} ThemeChoice  Theme name per mode, only for the modes chosen.
 *
 * @typedef {Object} ConfigField  One key of ominous.json.
 * @property {string} key
 * @property {*} default  The value when the key is missing or invalid.
 * @property {string} description  One line, shown above the key in the printed config.
 * @property {Object<string, *>} schema  The JSON Schema fragment for the value.
 * @property {string[]} [optional]  Values of a list that are shown commented out, to enable.
 *
 * @typedef {Object} Config  ominous.json after normalizeConfig; every field has its default.
 * @property {string[]} calendars  Lowercased calendar names or ids; empty = every calendar.
 * @property {number} leadSeconds  How long before the start the card appears.
 * @property {?number} dim  Veil opacity 0..1, or null for the theme's.
 * @property {number} tenseSeconds  How long before the start the card turns tense.
 * @property {boolean} fullTenseIntro  Turn tense earlier, inside the open card, so the tense
 *     intro plays whole.
 * @property {boolean} returnWhenStarted  Bring a card set aside back when the meeting starts.
 * @property {string} mode  "professional" or "playful".
 * @property {{professional: string, playful: string}} themes  Theme name per mode.
 * @property {boolean} onlyWithLink  Alert only for meetings with an https join link.
 * @property {string[]} joinHosts  The base list of hosts whose links are recognized, subdomains
 *     included; the hosts in use are resolveJoinHosts(config).
 * @property {string[]} joinServicesRemove  Services taken out of joinHosts, by name.
 * @property {string[]} joinHostsAdd  Hosts added to joinHosts.
 * @property {string[]} joinHostsRemove  Hosts taken out of joinHosts.
 *
 * @typedef {Object} ScreenInfo  A screen the shell lists: its name, position and logical size.
 * @property {string} name The connector name, e.g. "eDP-1", or "FALLBACK" for the placeholder.
 * @property {number} [x] Left edge in the compositor's layout; may be negative.
 * @property {number} [y] Top edge in the compositor's layout; may be negative.
 * @property {number} width Logical width.
 * @property {number} height Logical height.
 *
 * @typedef {Object} AgendaEvent  One event of `omacal agenda --json` (untrusted input).
 * @property {string} eventId
 * @property {number} startMs
 * @property {number} endMs
 * @property {string} title
 * @property {string} location
 * @property {string} calendar
 * @property {string} calendarId
 * @property {string} conference  The join link, if any.
 * @property {boolean} allDay
 * @property {string} response  The user's answer, e.g. "declined".
 * @property {boolean} [quiet]  Whether the title is on the user's OmaCal quiet list.
 * @property {boolean} organizer  Whether the user organizes it.
 * @property {boolean} recurring  Whether it is an occurrence of a recurring series.
 *
 * @typedef {Object} AlertRule  One reason an event does not alert (ALERT_RULES).
 * @property {string} refuses  The rule's name, as alertRefusal gives it.
 * @property {(ev: AgendaEvent, cfg: Config) => boolean} test  True when the rule refuses the event.
 *
 * @typedef {Object} PhaseLook  One phase of a theme.
 * @property {string} color  A color token, or "" for the card's default.
 * @property {string} caption
 * @property {string[][]} frames  Sprite frames, each a list of text rows.
 * @property {number} frameMs
 * @property {boolean} shake
 * @property {number} loopFrom  The first looped frame: frames before it play once, as an intro.
 *
 * @typedef {Object} Theme  A theme file after normalizeTheme.
 * @property {boolean} progress  Whether the card shows the progress line.
 * @property {Object<string, string>} palette  One character to a color token.
 * @property {number} cols
 * @property {number} rows
 * @property {Object<string, PhaseLook>} phases  One entry per Phase.
 *
 * @typedef {Object} ThemeFileState  What a watched theme file holds right now.
 * @property {string} status  "loading", "ok", "missing" or "invalid".
 * @property {?Theme} theme
 *
 * @typedef {Object} Payload  What the overlay shows, after normalizePayload.
 * @property {string} title
 * @property {number} startMs
 * @property {number} endMs
 * @property {string} location
 * @property {string} calendar
 * @property {string} url  An https link, or "".
 * @property {?number} dim
 * @property {number} leadSeconds
 * @property {number} tenseSeconds
 * @property {boolean} fullTenseIntro
 * @property {boolean} returnWhenStarted  Bring the card back when set aside and the meeting starts.
 * @property {string} mode
 * @property {{professional: Theme, playful: Theme}} themes
 * @property {string[]} joinHosts  The recognized join hosts.
 * @property {?Notice} notice  What changed in the calendar since the card first opened, or null.
 * @property {?Still} still  A fixed clock and frame for a screenshot (normalizeStill), or null.
 *
 * @typedef {Object} Still  A card held still for a screenshot: only screenshot tools send it.
 * @property {number} nowMs  The time the card draws with, epoch milliseconds; it never advances.
 * @property {number} frame  The sprite frame shown in every phase (stillFrame).
 *
 * @typedef {Object} Notice  A note on the card about a change in the calendar (normalizeNotice).
 * @property {string} kind  "changed", "moved", "removed", "declined" or "quiet".
 * @property {string[]} fields  For "changed": the names of the changed card fields, in order.
 * @property {number} closeInSeconds  Seconds until the card closes by itself, or 0 for never.
 * @property {number} movedToMs  For "moved": the new start, epoch milliseconds; else 0.
 *
 * @typedef {Object} Shown  What the service remembers of the agenda card it opened.
 * @property {string} key  eventKey of its event.
 * @property {?string} eventId  The event's id as a string, or null when it has no valid one.
 * @property {boolean} single  Whether the event is known not to recur (`recurring === false`).
 * @property {Object<string, *>} fields  eventPayload of its event: what the card shows.
 * @property {Config} cfg  The config when the card first opened: alertability is judged with it.
 *
 * @typedef {Object} Follow  What to do with the open card after a refresh (followShown).
 * @property {string} action  "keep", "forget", "close" or "update".
 * @property {Object<string, *>} [payload]  For "update": the meeting part of the payload, with its notice.
 * @property {?Shown} [next]  For "update": what to remember once the summon succeeds.
 */

// ---------------------------------------------------------------- Values and links

/**
 * Whether a value is a plain object: an object that is neither null nor an array.
 *
 * @param {*} v Any value.
 * @returns {boolean}
 */
function isPlainObject(v) {
  return !!v && typeof v === "object" && !Array.isArray(v)
}

/**
 * A number from a config or payload value. null, "" and booleans must not read as 0: a 0
 * tenseSeconds would silently drop the tense phase.
 *
 * @param {*} v Any value.
 * @returns {number} The number, or NaN for anything that is not a number or a numeric string.
 */
function numberOrNaN(v) {
  return typeof v === "number" || (typeof v === "string" && v.trim() !== "") ? Number(v) : NaN
}

/**
 * A value as one short line of text for a log line or a comment: JSON text with every character
 * outside printable ASCII escaped (JSON.stringify leaves line separators and bidi controls
 * raw), cut at 40 characters with "…". It cannot end a `//` comment or forge a log line.
 *
 * @param {*} value A key name or any parsed JSON value.
 * @returns {string}
 */
function quoted(value) {
  var text = JSON.stringify(value)
  if (text === undefined) text = String(value)
  text = text.replace(/[^\x20-\x7e]/g, function(c) { return "\\u" + ("0000" + c.charCodeAt(0).toString(16)).slice(-4) })
  // Cut at 39 characters, but not in the middle of a \uXXXX escape.
  if (text.length <= 40) return text
  var cut = text.slice(0, 39).replace(/\\u[0-9a-f]{0,3}$/, "")
  // An odd run of backslashes at the end is half of a "\\" escape.
  var slashes = (/\\*$/.exec(cut) || [""])[0].length
  return (slashes % 2 ? cut.slice(0, -1) : cut) + "\u2026"
}

/**
 * Whether a string is a valid theme name. Theme names end up in a file path, so only a plain
 * slug is accepted.
 *
 * @param {*} name The candidate name.
 * @returns {boolean}
 */
function isThemeName(name) {
  return typeof name === "string" && /^[a-z0-9_-]{1,40}$/.test(name)
}

/**
 * Calendar text for the card: line breaks, other control characters, line and paragraph
 * separators, text-direction marks and overrides and zero-width spaces become a space (the
 * zero-width joiners stay: emoji sequences need them), runs of white space collapse, and the
 * result is cut at `max` characters. A calendar's owner cannot stretch the card with line
 * breaks or reorder what is shown.
 *
 * @param {*} value The title, place or calendar name, or a theme caption.
 * @param {number} max The most characters to keep.
 * @returns {string} One line, possibly empty.
 */
function cleanText(value, max) {
  var text = String(value || "").replace(/[\u0000-\u001f\u007f-\u009f\u061c\u200b\u200e\u200f\u2028-\u202e\u2060\u2066-\u2069\ufeff]/g, " ")
                                .replace(/\s+/g, " ").trim().slice(0, max)
  // Do not leave half of a surrogate pair at the cut.
  return /[\ud800-\udbff]$/.test(text) ? text.slice(0, -1) : text
}

/**
 * The link the card may open. Calendar data is third-party input: only a plain https URL is
 * ever opened.
 *
 * @param {*} url The link from the calendar or a payload.
 * @returns {string} The URL, or "" when it is not a plain https URL of at most 2048 characters
 *     with a host, or when it holds white space, a backslash, a control character or `$`: the
 *     browser is started through systemd, which expands `${VAR}` in its arguments, so a `$`
 *     could change the host the browser opens. systemd's `%` specifiers (`%h`, `%u`...) are not
 *     expanded there: `systemd-run` sends the command over D-Bus as an argument list, which
 *     takes no specifiers (checked through the real launcher chain, see
 *     docs/contributing/security.md), so `%` stays allowed outside the host, where percent-encoding is
 *     common in meeting links. A host with a `%` escape is refused, since the browser would
 *     decode it into another host than the one shown, and so is `--private`
 *     anywhere: omarchy-launch-browser before Omarchy 4.6 rewrites it inside every argument
 *     (`"${@/--private/$private_flag}"`), so `meet--private.example` would open
 *     `meet--incognito.example`; from 4.6 it replaces only an argument that is exactly
 *     `--private`, and the refusal stays for the older launchers.
 */
function safeUrl(url) {
  var s = String(url || "")
  if (s.length > 2048 || !/^https:\/\/[^\s\\\x00-\x1f\x7f-\x9f$]+$/i.test(s)) return ""
  if (s.indexOf("--private") >= 0) return ""
  var host = hostOf(s)
  return host !== "" && host.indexOf("%") < 0 ? s : ""
}

/**
 * The host part of an https link, without checking the rest: after `https://`, before the first
 * `/`, `?` or `#`, without user information up to the last `@`, without a port or trailing dots,
 * in lower case.
 *
 * @param {string} s A string that starts with `https://`.
 * @returns {string} The host, or "" when the link has none (`https:///x`, `https://user@/x`).
 */
function hostOf(s) {
  var m = /^https:\/\/([^\/?#]*)/i.exec(s)
  if (!m) return ""
  var authority = m[1]
  var host = authority.slice(authority.lastIndexOf("@") + 1).replace(/:\d*$/, "")
  // A loop, not /\.+$/: that regex backtracks quadratically on a long run of dots.
  while (host.charAt(host.length - 1) === ".") host = host.slice(0, -1)
  return host.toLowerCase()
}

/**
 * The host a browser connects to for a link: after `https://`, before the first `/`, `?` or
 * `#`, without user information (everything up to the last `@`), without a port or a trailing
 * dot, in lower case. The same value is checked and shown, so what the user reads is what opens.
 *
 * @param {*} url The join link.
 * @returns {string} The host, or "" when there is no safe link.
 */
function linkHost(url) {
  return hostOf(safeUrl(url))
}

/**
 * A host as shown to the user: every character outside printable ASCII (right-to-left
 * overrides, invisible characters, letters of other alphabets) is written as its `\uXXXX`
 * escape, so that none can hide, reorder or imitate the others.
 *
 * @param {string} host A host from linkHost.
 * @returns {string} The host, with the escapes; the same text when it is plain ASCII.
 */
function displayHost(host) {
  return host.replace(/[^\x21-\x7e]/g, function(c) { return "\\u" + ("0000" + c.charCodeAt(0).toString(16)).slice(-4) })
}

/**
 * A text short enough for the Join button or the tooltip: a long one loses its start, since the
 * end of a host is what says whose it is.
 *
 * @param {string} text A host, usually from displayHost.
 * @param {number} max The most characters to keep.
 * @returns {string} The text, or "…" and at most its last `max` characters, never half of an escape.
 */
function shortHost(text, max) {
  if (text.length <= max) return text
  // Whole characters only: an escape cut in half would read as plain text.
  var parts = text.match(/\\u[0-9a-f]{4}|[\s\S]/g) || []
  var kept = ""
  for (var i = parts.length - 1; i >= 0 && kept.length + parts[i].length <= max; i--) kept = parts[i] + kept
  return "\u2026" + kept
}

/**
 * The join hosts in use: the base (`joinHosts`, else the defaults) without the hosts of the
 * removed services and the removed hosts, then the added hosts. A service added to the defaults
 * in a later version is in use unless its name was removed.
 *
 * @param {Config} cfg The config.
 * @returns {string[]} Lowercase hosts, each once.
 */
function resolveJoinHosts(cfg) {
  var removedServices = cfg.joinServicesRemove || []
  var removed = (cfg.joinHostsRemove || []).concat(JOIN_SERVICES.filter(function(e) {
    return removedServices.indexOf(e[1]) >= 0
  }).map(function(e) { return e[0] }))
  /** @type {string[]} */
  var out = []
  ;(cfg.joinHosts || []).concat(cfg.joinHostsAdd || []).forEach(function(h) {
    if (out.indexOf(h) < 0 && (removed.indexOf(h) < 0 || (cfg.joinHostsAdd || []).indexOf(h) >= 0)) out.push(h)
  })
  return out
}

/**
 * The bar panel's Join hosts menu: one entry per service of the base list (`service:<name>`),
 * the base's other hosts, the optional hosts and the added ones (`host:<host>`), and which are
 * ticked now. Removing a single host of a ticked service stays as it is.
 *
 * @param {Config} cfg The effective config.
 * @returns {{options: {value: string, label: string, description: string}[], ticked: string[]}}
 */
function joinChoices(cfg) {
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
function joinDifferences(ticked, cfg) {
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

/**
 * Cleans a list of hosts to recognize: entries trimmed, lower-cased, without a trailing dot, kept
 * only when they are plain host names with at least one dot, no duplicates.
 *
 * @param {*} raw The list from ominous.json or a payload.
 * @returns {{hosts: string[], rejected: *[]}} The valid hosts in their order, and the entries
 *     that are not host names; both empty when raw is not a list.
 */
function checkHostList(raw) {
  /** @type {string[]} */
  var hosts = []
  /** @type {*[]} */
  var rejected = []
  if (!Array.isArray(raw)) return { hosts: hosts, rejected: rejected }
  raw.forEach(function(/** @type {*} */ h) {
    var host = typeof h === "string" ? h.trim().toLowerCase().replace(/\.$/, "") : ""
    if (host.length > 253 || !HOST_PATTERN.test(host)) rejected.push(h)
    else if (hosts.indexOf(host) < 0) hosts.push(host)
  })
  return { hosts: hosts, rejected: rejected }
}

/**
 * The valid hosts of a list from ominous.json or a payload (see checkHostList).
 *
 * @param {*} raw The list.
 * @returns {string[]} The hosts in their order; an empty list when raw is not a list.
 */
function hostList(raw) {
  return checkHostList(raw).hosts
}

/**
 * Whether a host is a listed host or a subdomain of one, at any depth.
 *
 * @param {string} host A host from linkHost.
 * @param {string[]} hosts The recognized hosts.
 * @returns {boolean}
 */
function hostIn(host, hosts) {
  return hosts.some(function(h) { return host === h || host.slice(-(h.length + 1)) === "." + h })
}

/**
 * What the Join button needs to know about a link.
 *
 * @param {*} url The join link.
 * @param {string[]} hosts The recognized hosts.
 * @returns {{host: string, recognized: boolean, label: string}} The host that opens; whether it
 *     is recognized; the button's name for it: the service name for a recognized host of a known
 *     service, else the host as displayHost shows it, shortened to 32 characters. All empty when
 *     there is no safe link.
 */
function joinTarget(url, hosts) {
  var host = linkHost(url)
  if (host === "") return { host: "", recognized: false, label: "" }
  // A host with anything but letters, digits, hyphens and dots (a leftover port, a % escape,
  // an invisible character) is never recognized, whatever it ends with.
  var recognized = HOST_PATTERN.test(host) && hostIn(host, hosts)
  var label = shortHost(displayHost(host), 32)
  if (recognized)
    for (var i = 0; i < JOIN_SERVICES.length; i++)
      if (hostIn(host, [JOIN_SERVICES[i][0]])) { label = JOIN_SERVICES[i][1]; break }
  return { host: host, recognized: recognized, label: label }
}

/**
 * The tooltip of the "?" beside the Join button of an unrecognized link, in lines of at most 65
 * characters: the shell's tooltip does not wrap, so a longer line would stick out of the card.
 *
 * @param {string} host The link's host, as joinTarget gives it.
 * @returns {string} Plain text, five or seven lines; the host is escaped and cut at 64 characters.
 */
function unknownLinkTip(host) {
  var shown = displayHost(host)
  var lines = ["Link not recognized:", shortHost(shown, 64), "Add it to joinHosts in", "~/.config/omarchy/ominous.json",
               "to make Join the default for it."]
  if (shown !== host) lines.push("It has characters outside plain ASCII", "and may imitate another address.")
  return lines.join("\n")
}

// ---------------------------------------------------------------- Config and saved state

/**
 * An epoch this version can apply: a whole number from 1 to LATEST_EPOCH, else the latest (an
 * epoch saved by a newer version gets the newest defaults this one knows).
 *
 * @param {*} epoch Any value.
 * @returns {number}
 */
function knownEpoch(epoch) {
  return typeof epoch === "number" && epoch % 1 === 0 && epoch >= 1 && epoch <= LATEST_EPOCH ? epoch : LATEST_EPOCH
}

/**
 * The defaults of an epoch: the latest ones with the epoch's differences laid over them.
 *
 * @param {*} epoch The epoch; anything unknown means the latest.
 * @returns {Config} A fresh copy.
 */
function defaultsFor(epoch) {
  var d = /** @type {Object<string, *>} */ (JSON.parse(JSON.stringify(DEFAULTS)))
  var over = EPOCH_DEFAULTS[knownEpoch(epoch)] || {}
  Object.keys(over).forEach(function(k) {
    if (over[k] && typeof over[k] === "object" && !Array.isArray(over[k]))
      Object.keys(over[k]).forEach(function(n) { d[k][n] = over[k][n] })
    else d[k] = over[k]
  })
  return /** @type {Config} */ (/** @type {*} */ (d))
}

/**
 * Whether a name is a strategy for the playful character rather than a theme.
 *
 * @param {*} name Any value.
 * @returns {boolean}
 */
function isStrategy(name) {
  return STRATEGY_NAMES.indexOf(/** @type {string} */ (name)) >= 0
}

/**
 * Whether a name may be a mode's theme choice: a theme name, and for professional never a
 * strategy (a strategy picks a playful character).
 *
 * @param {string} mode "professional" or "playful".
 * @param {*} name Any value.
 * @returns {boolean}
 */
function isModeTheme(mode, name) {
  return isThemeName(name) && !(mode === "professional" && isStrategy(name))
}

// One check per kind of value in ominous.json. Each gets a value the file has and returns the
// value to keep (undefined: the default stays) and the refused values, which checkConfig reports.

/**
 * Seconds from 0 to TIMING_MAX_SECONDS, a number or a numeric string, rounded.
 *
 * @param {*} v The file's value.
 * @returns {{value: (number|undefined), refused: *[]}}
 */
function checkSeconds(v) {
  var n = numberOrNaN(v)
  return isFinite(n) && n >= 0 && n <= TIMING_MAX_SECONDS ? { value: Math.round(n), refused: [] } : { value: undefined, refused: [v] }
}

/**
 * The veil: from 0 to 1, a number or a numeric string; null keeps the default without a report.
 *
 * @param {*} v The file's value.
 * @returns {{value: (number|undefined), refused: *[]}}
 */
function checkVeil(v) {
  var n = numberOrNaN(v)
  if (isFinite(n) && n >= 0 && n <= 1) return { value: n, refused: [] }
  return { value: undefined, refused: v === null ? [] : [v] }
}

/**
 * A boolean, nothing else.
 *
 * @param {*} v The file's value.
 * @returns {{value: (boolean|undefined), refused: *[]}}
 */
function checkBoolean(v) {
  return typeof v === "boolean" ? { value: v, refused: [] } : { value: undefined, refused: [v] }
}

/**
 * A mode, exactly as written.
 *
 * @param {*} v The file's value.
 * @returns {{value: (string|undefined), refused: *[]}}
 */
function checkMode(v) {
  return MODES.indexOf(v) >= 0 ? { value: v, refused: [] } : { value: undefined, refused: [v] }
}

/**
 * Calendars by name or id: each a string or a number, as calendarKey writes it, at most
 * MAX_CALENDARS, no duplicates.
 *
 * @param {*} v The file's value.
 * @returns {{value: (string[]|undefined), refused: *[]}} The refused entries, or the value when
 *     it is no list.
 */
function checkCalendars(v) {
  if (!Array.isArray(v)) return { value: undefined, refused: [v] }
  /** @type {string[]} */
  var out = []
  /** @type {*[]} */
  var refused = []
  v.forEach(function(/** @type {*} */ c) {
    var name = typeof c === "string" || typeof c === "number" ? calendarKey(String(c)) : ""
    if (name === "" || out.length >= MAX_CALENDARS) refused.push(c)
    else if (out.indexOf(name) < 0) out.push(name)
  })
  return { value: out, refused: refused }
}

/**
 * A list of hosts, cleaned by checkHostList.
 *
 * @param {*} v The file's value.
 * @returns {{value: (string[]|undefined), refused: *[]}} The refused entries, or the value when
 *     it is no list.
 */
function checkHosts(v) {
  if (!Array.isArray(v)) return { value: undefined, refused: [v] }
  var checked = checkHostList(v)
  return { value: checked.hosts, refused: checked.rejected }
}

/**
 * A list of meeting service names from JOIN_SERVICE_NAMES, no duplicates.
 *
 * @param {*} v The file's value.
 * @returns {{value: (string[]|undefined), refused: *[]}} The refused entries, or the value when
 *     it is no list.
 */
function checkServiceNames(v) {
  if (!Array.isArray(v)) return { value: undefined, refused: [v] }
  /** @type {string[]} */
  var out = []
  /** @type {*[]} */
  var refused = []
  v.forEach(function(/** @type {*} */ n) {
    if (JOIN_SERVICE_NAMES.indexOf(n) < 0) refused.push(n)
    else if (out.indexOf(n) < 0) out.push(n)
  })
  return { value: out, refused: refused }
}

/**
 * The theme of each mode (isModeTheme). Refusals name their key, as a mode's theme is reported
 * as `themes.<mode>`.
 *
 * @param {*} v The file's value.
 * @returns {{value: ThemeChoice, refused: {key: string, value: *}[]}} Only the modes kept.
 */
function checkThemes(v) {
  /** @type {ThemeChoice} */
  var out = {}
  if (!isPlainObject(v)) return { value: out, refused: [{ key: "themes", value: v }] }
  /** @type {{key: string, value: *}[]} */
  var refused = []
  Object.keys(v).forEach(function(/** @type {string} */ m) {
    // The name comes from the file: anything but a plain word is shown quoted and escaped.
    if (MODES.indexOf(/** @type {Mode} */ (m)) < 0) refused.push({ key: "themes." + (/^[\w-]+$/.test(m) ? m : quoted(m)), value: v[m] })
    else if (isModeTheme(m, v[m])) out[/** @type {Mode} */ (m)] = v[m]
    else refused.push({ key: "themes." + m, value: v[m] })
  })
  return { value: out, refused: refused }
}

/**
 * The keys a parsed file sets to a value that was kept: the file has the key and it was not
 * refused as a whole; `themes.<mode>` for a theme.
 *
 * @param {Object<string, *>} raw The parsed file, an object.
 * @param {string[]} ignored The refusals checkConfig reported.
 * @returns {string[]} In DEFAULTS order.
 */
function keysSet(raw, ignored) {
  /** @type {string[]} */
  var out = []
  Object.keys(DEFAULTS).forEach(function(k) {
    if (k === "themes") {
      MODES.forEach(function(m) {
        if (raw.themes && typeof raw.themes === "object" && raw.themes[m] !== undefined
            && ignored.indexOf("themes." + m + ": " + quoted(raw.themes[m])) < 0) out.push("themes." + m)
      })
    } else if (raw[k] !== undefined && ignored.indexOf(k + ": " + quoted(raw[k])) < 0) out.push(k)
  })
  return out
}

/**
 * Cleans a parsed ominous.json: every known key with a valid value is kept, everything else
 * gets the default of the epoch, and each value that was refused is listed so the user can be
 * told. Normalizing a valid value (rounding, lower case, trimming) is not refusing it.
 *
 * @param {*} raw The parsed file, or anything else.
 * @param {number=} epoch The install's epoch (see defaultsFor); the latest when left out.
 * @returns {{config: Config, ignored: string[], setKeys: string[]}} Each ignored entry reads
 *     `<key>: <value>`, the value quoted; a nested key is written `themes.playful`. setKeys lists
 *     the keys the file sets to a value that was kept, `themes.<mode>` for a theme.
 */
function checkConfig(raw, epoch) {
  var cfg = /** @type {Object<string, *>} */ (/** @type {*} */ (defaultsFor(epoch)))
  /** @type {string[]} */
  var ignored = []
  if (!isPlainObject(raw)) {
    // undefined is what a file that could not be parsed leaves; anything else parsed but is no
    // object.
    if (raw !== undefined) ignored.push("file: " + quoted(raw))
    return { config: /** @type {Config} */ (/** @type {*} */ (cfg)), ignored: ignored, setKeys: [] }
  }
  // The order of the reports.
  /** @type {Array<[string, (v: *) => *]>} */
  var checks = [["calendars", checkCalendars], ["leadSeconds", checkSeconds], ["dim", checkVeil], ["tenseSeconds", checkSeconds],
                ["fullTenseIntro", checkBoolean], ["returnWhenStarted", checkBoolean], ["mode", checkMode], ["themes", checkThemes],
                ["onlyWithLink", checkBoolean], ["joinHosts", checkHosts], ["joinHostsAdd", checkHosts],
                ["joinHostsRemove", checkHosts], ["joinServicesRemove", checkServiceNames]]
  checks.forEach(function(c) {
    var key = c[0]
    if (raw[key] === undefined) return
    var r = c[1](raw[key])
    if (key === "themes") {
      for (var m in r.value) cfg.themes[m] = r.value[m]
      r.refused.forEach(function(/** @type {{key: string, value: *}} */ x) { ignored.push(x.key + ": " + quoted(x.value)) })
      return
    }
    if (r.value !== undefined) cfg[key] = r.value
    r.refused.forEach(function(/** @type {*} */ v) { ignored.push(key + ": " + quoted(v)) })
  })
  return { config: /** @type {Config} */ (/** @type {*} */ (cfg)), ignored: ignored, setKeys: keysSet(raw, ignored) }
}

/**
 * Cleans a parsed ominous.json (see checkConfig), without the list of refused values.
 *
 * @param {*} raw The parsed file, or anything else.
 * @param {number=} epoch The install's epoch; the latest when left out.
 * @returns {Config}
 */
function normalizeConfig(raw, epoch) {
  return checkConfig(raw, epoch).config
}

/**
 * Turns a config file with comments into plain JSON text: drops a leading UTF-8 byte order
 * mark, `//` comments up to the end of the line, and a comma that is followed only by white
 * space before a `]` or `}`. Text inside a string, `//` included, is left as it is.
 *
 * @param {string} text The file's content.
 * @returns {string} The same text without the above; a file that had none comes back unchanged.
 */
function stripJsonc(text) {
  var s = String(text)
  if (s.charCodeAt(0) === 0xFEFF) s = s.slice(1)
  var out = ""
  var i = 0, j = 0
  // Pass 1: comments. A string runs to its closing quote; a backslash skips the next character.
  while (i < s.length) {
    if (s[i] === '"') {
      j = i + 1
      while (j < s.length && s[j] !== '"') j += s[j] === "\\" ? 2 : 1
      out += s.slice(i, j + 1)
      i = j + 1
    } else if (s[i] === "/" && s[i + 1] === "/") {
      while (i < s.length && s[i] !== "\n") i++
    } else {
      out += s[i]
      i++
    }
  }
  // Pass 2: trailing commas, on the text without comments.
  var res = ""
  i = 0
  while (i < out.length) {
    if (out[i] === '"') {
      j = i + 1
      while (j < out.length && out[j] !== '"') j += out[j] === "\\" ? 2 : 1
      res += out.slice(i, j + 1)
      i = j + 1
    } else if (out[i] === ",") {
      j = i + 1
      while (j < out.length && /\s/.test(out[j])) j++
      if (out[j] !== "]" && out[j] !== "}") res += ","
      i++
    } else {
      res += out[i]
      i++
    }
  }
  return res
}

/**
 * The longest ominous.json read or saved, in characters: it is parsed on the shell's thread.
 * Over it the file reads as one that cannot be read, and the save refuses it.
 */
var MAX_CONFIG_CHARS = 1048576

/**
 * The longest state.json or themes.json read, in characters: two tiny files only Ominous
 * writes (one key, or two theme names). Over it the file reads as one that cannot be read.
 */
var MAX_STATE_CHARS = 65536

/**
 * Reads ominous.json's text, which may hold comments and trailing commas. A missing file
 * (empty text) is fine; broken JSON, or a text over MAX_CONFIG_CHARS (not parsed), gives
 * defaults and an error. Top-level keys that Ominous
 * does not use are listed so the user can see a misspelling; `$schema` is for editors and is
 * not reported.
 *
 * @param {string} text The file's content.
 * @param {number=} epoch The install's epoch; the latest when left out.
 * @returns {{config: Config, error: string, unknownKeys: string[], ignored: string[], setKeys: string[]}}
 *     The error is "" when the file parsed; unknownKeys is sorted; ignored lists the values that
 *     were refused and setKeys the keys the file sets (see checkConfig).
 */
function parseConfig(text, epoch) {
  // undefined when the text does not parse; a file that holds `null` is reported by checkConfig.
  /** @type {*} */
  var raw = undefined
  var error = ""
  if ((text || "").length > MAX_CONFIG_CHARS) error = "config is over 1 MiB, using defaults"
  else {
    // A file of nothing but comments and white space is an empty file.
    var stripped = stripJsonc(text || "{}")
    try { raw = JSON.parse(stripped.trim() === "" ? "{}" : stripped) } catch (e) { error = "config parse failed, using defaults" }
  }
  /** @type {string[]} */
  var unknownKeys = []
  if (isPlainObject(raw))
    unknownKeys = Object.keys(raw).filter(function(/** @type {string} */ k) {
      return k !== "$schema" && !Object.prototype.hasOwnProperty.call(DEFAULTS, k)
    }).sort()
  var checked = checkConfig(raw, epoch)
  return { config: checked.config, error: error, unknownKeys: unknownKeys, ignored: checked.ignored, setKeys: checked.setKeys }
}

/**
 * A value as JSON on one line, with a space after each comma and colon.
 *
 * @param {*} v A string, number, boolean, null, list or plain object.
 * @returns {string}
 */
function inlineJson(v) {
  if (Array.isArray(v)) return "[" + v.map(inlineJson).join(", ") + "]"
  if (v && typeof v === "object")
    return "{" + Object.keys(v).map(function(/** @type {string} */ k) { return " " + JSON.stringify(k) + ": " + inlineJson(v[k]) }).join(",") + (Object.keys(v).length ? " " : "") + "}"
  return JSON.stringify(v)
}

/**
 * The complete config as text for ominous.json: every key in the declaration's order, each
 * under a one-line comment, with the config's value. Reading it back gives the same config.
 *
 * @param {Config} config The effective config.
 * @param {string[]} unknownKeys Keys the user's file has that Ominous does not use.
 * @param {string[]} ignored Values of the user's file that were refused (see checkConfig); may be left out.
 * @param {Object<string, *>=} overrides The values saved from the bar panel (parseOverrides), named
 *     in a comment at the top and never printed as values; may be left out.
 * @returns {string}
 */
function formatConfig(config, unknownKeys, ignored, overrides) {
  var cfg = /** @type {Object<string, *>} */ (/** @type {*} */ (config))
  var lines = [
    "// Ominous settings. Every key is optional: a missing key keeps its default.",
    "// Each key shows its current value: yours where you set one, the default otherwise. The mode and the",
    "// themes you choose on the card or with `theme` are kept in ~/.local/state/ominous instead,",
    "// and win over \"mode\" and \"themes\" below.",
    "// Every key is explained at " + CONFIG_DOCS_URL
  ]
  if (unknownKeys.length > 0)
    lines.push("// Unknown keys in your file, ignored: " + unknownKeys.map(function(k) { return quoted(k) }).join(", "))
  if (ignored && ignored.length > 0)
    lines.push("// Values in your file that were ignored, so the default is used: " + ignored.join("; "))
  var panel = OVERRIDE_KEYS.filter(function(k) { return !!overrides && Object.prototype.hasOwnProperty.call(overrides, k) })
  if (panel.length > 0) {
    lines.push("// Set from the bar panel, and used instead of the values below:")
    panel.forEach(function(k) {
      lines.push("//   " + k + ": " + overrideLabel(k, /** @type {Object<string, *>} */ (overrides)[k])
                 + "  (back to this file: omarchy-shell ominous reset \"" + k + "\")")
    })
  }
  lines.push("{", "  " + JSON.stringify("$schema") + ": " + JSON.stringify(SCHEMA_URL) + ",")
  CONFIG_FIELDS.forEach(function(f, i) {
    var comma = i < CONFIG_FIELDS.length - 1 ? "," : ""
    lines.push("")
    lines.push("  // " + f.description)
    if (f.optional) {
      var active = /** @type {string[]} */ (cfg[f.key])
      lines.push("  " + JSON.stringify(f.key) + ": [")
      active.forEach(function(v) { lines.push("    " + JSON.stringify(v) + ",") })
      f.optional.forEach(function(v) { if (active.indexOf(v) < 0) lines.push("    // " + JSON.stringify(v) + ",") })
      lines.push("  ]" + comma)
    } else {
      lines.push("  " + JSON.stringify(f.key) + ": " + inlineJson(cfg[f.key]) + comma)
    }
  })
  lines.push("}", "")
  return lines.join("\n")
}

/**
 * The JSON Schema of ominous.json, for editors: one property per declared key with its type,
 * range, default and description, and `$schema` allowed. Unknown keys are allowed too: Ominous
 * only warns about them, and an editor should not call them errors.
 *
 * @returns {Object<string, *>}
 */
function configSchema() {
  /** @type {Object<string, *>} */
  var properties = {
    "$schema": { type: "string", description: "Where this schema is published; editors use it, Ominous ignores it." }
  }
  CONFIG_FIELDS.forEach(function(f) {
    /** @type {Object<string, *>} */
    var p = {}
    for (var k in f.schema) p[k] = f.schema[k]
    p.default = f.default
    p.description = f.description
    if (f.optional) p.examples = f.optional.slice()
    properties[f.key] = p
  })
  return {
    "$schema": "https://json-schema.org/draft/2020-12/schema",
    "$id": SCHEMA_URL,
    title: "Ominous settings (ominous.json)",
    type: "object",
    properties: properties,
    additionalProperties: true
  }
}

/**
 * The mode in use. The mode saved by the switch wins over the config's; anything unreadable
 * is ignored.
 *
 * @param {*} stateRaw The state file's text, or an already parsed object; untrusted.
 * @param {Config} cfg The config.
 * @returns {string} "professional" or "playful".
 */
function resolveMode(stateRaw, cfg) {
  return savedMode(stateRaw) || cfg.mode
}

/**
 * The mode saved by the card's switch, if any. A text over MAX_STATE_CHARS is not parsed.
 *
 * @param {*} stateRaw The state file's text, or an already parsed object; untrusted.
 * @returns {string} "professional", "playful", or "" when none is saved.
 */
function savedMode(stateRaw) {
  var st = stateRaw
  if (typeof st === "string") {
    try { st = st.length <= MAX_STATE_CHARS ? JSON.parse(st) : null } catch (e) { st = null }
  }
  return st && typeof st === "object" && MODES.indexOf(st.mode) >= 0 ? st.mode : ""
}

/**
 * The theme per mode saved by the `theme` command. Anything unreadable, or a text over
 * MAX_STATE_CHARS (not parsed), counts as no choice.
 *
 * @param {*} saved The themes.json text, or an already parsed object; untrusted.
 * @returns {ThemeChoice} Only the modes with a valid saved name.
 */
function parseThemeOverrides(saved) {
  var raw = saved
  if (typeof raw === "string") {
    try { raw = raw.length <= MAX_STATE_CHARS ? JSON.parse(raw) : null } catch (e) { raw = null }
  }
  /** @type {ThemeChoice} */
  var out = {}
  if (isPlainObject(raw))
    MODES.forEach(function(m) { if (isModeTheme(m, raw[m])) out[m] = raw[m] })
  return out
}

/**
 * The theme each mode uses: the saved choice, else ominous.json's (or its default).
 *
 * @param {*} saved The themes.json text or object; untrusted.
 * @param {Config} cfg The config.
 * @returns {{professional: string, playful: string}}
 */
function resolveThemes(saved, cfg) {
  var o = parseThemeOverrides(saved)
  return { professional: o.professional || cfg.themes.professional, playful: o.playful || cfg.themes.playful }
}

/**
 * Whether a read of a watched state file is a late echo of the service's own save, to skip:
 * its text differs from the one in memory and is one of the saves still on their way. Anything
 * else is applied, a change back to an earlier text included once no save of it is on its way
 * (a hand edit of that very text meanwhile is skipped: a known limit, design of
 * service-files-and-commands, Risks).
 *
 * @param {string} text The text read.
 * @param {string} current The text in memory.
 * @param {string[]} pending The texts of the saves not yet done or failed, oldest first.
 * @returns {boolean} Whether to skip the read.
 */
function isOwnEcho(text, current, pending) {
  return text !== current && pending.indexOf(text) >= 0
}

// ---------------------------------------------------------------- Panel settings
// overrides.json: the keys the bar panel (and `set`) can change, each over ominous.json's.

/**
 * The keys the bar panel and the `set` command save in overrides.json. Their order is the one of
 * overrides.json, `set`'s usage and the comment `config` prints, not the panel's rows.
 * Terms follow docs/glossary.md: `leadSeconds` is "Card appears", `tenseSeconds` "Turns tense",
 * `dim` "Veil".
 */
var OVERRIDE_KEYS = ["onlyWithLink", "leadSeconds", "tenseSeconds", "fullTenseIntro", "dim", "returnWhenStarted",
                     "calendars", "joinServicesRemove", "joinHostsAdd", "joinHostsRemove"]

/**
 * The longest overrides.json read, in characters: the scalar values, 64 calendar names and 64 hosts
 * in each host list, at their longest, fit (a test measures it).
 */
var MAX_OVERRIDES_CHARS = 65536

/** What `set` and `reset` answer when their argument cannot be read. */
var SET_USAGE = 'usage: set "<key> <value>" (a list as a JSON array), reset "<key>" or reset "all", key one of: ' + OVERRIDE_KEYS.join(", ")

/**
 * The cheat sheet of `help`, shown by the panel's Terminal commands button. Data only: every
 * command it names is an IPC function (tests/docs.test.mjs checks it).
 */
var HELP_TEXT = [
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
var MAX_OVERRIDE_LIST = 64

/**
 * Checks one override the way checkConfig checks the same key of ominous.json. For `dim`,
 * null is a value of its own: the theme's veil.
 *
 * @param {string} key One of OVERRIDE_KEYS.
 * @param {*} value The value; untrusted.
 * @returns {{ok: boolean, value: *}} The value as normalized, when ok.
 */
function checkOverride(key, value) {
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
function parseOverrides(text) {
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
function fileValues(cfg) {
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
function withOverrides(cfg, values) {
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
function overridesText(values) {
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
function overrideLabel(key, value) {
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
function setCommand(spec, values, fileConfig) {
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
function resetCommand(spec, values) {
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
function modeCommand(spec) {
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
function configSources(setKeys, values, savedMode, savedThemes) {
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
function inUseConfig(cfg, values, stateRaw, themesRaw) {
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
function saveRefusal(parsed, length) {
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
function saveDocument(text, fileConfig, inUse) {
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
function savedConfigText(object) {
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
function settingsDiff(a, b) {
  var x = /** @type {Object<string, *>} */ (/** @type {*} */ (a))
  var y = /** @type {Object<string, *>} */ (/** @type {*} */ (b))
  var joinKeys = ["joinHosts", "joinServicesRemove", "joinHostsAdd", "joinHostsRemove"]
  var out = Object.keys(DEFAULTS).filter(function(k) {
    return joinKeys.indexOf(k) < 0 && JSON.stringify(x[k]) !== JSON.stringify(y[k])
  })
  if (JSON.stringify(resolveJoinHosts(a).sort()) !== JSON.stringify(resolveJoinHosts(b).sort())) out.push("joinHosts")
  return out
}

// ---------------------------------------------------------------- Agenda

/**
 * Whether a time is one a Date can hold, after the epoch: a number in (0, 8.64e15]. Only the
 * bound: each caller reads its value its own way first.
 *
 * @param {number} ms A time, epoch milliseconds.
 * @returns {boolean}
 */
function isDateMs(ms) {
  return ms > 0 && ms <= 8.64e15
}

/**
 * Whether an event's start is one a Date can hold: status prints it with toISOString, which
 * throws beyond 8.64e15.
 *
 * @param {AgendaEvent} ev The event.
 * @returns {boolean}
 */
function hasDateStart(ev) {
  var start = Number(ev.startMs)
  return isDateMs(start)
}

/**
 * Whether an event is in a calendar `calendars` lists, by name or id; every calendar when the
 * list is empty.
 *
 * @param {AgendaEvent} ev The event.
 * @param {Config} cfg The config.
 * @returns {boolean}
 */
function inChosenCalendars(ev, cfg) {
  if (cfg.calendars.length === 0) return true
  var name = calendarKey(String(ev.calendar || ""))
  var id = calendarKey(String(ev.calendarId))
  return cfg.calendars.indexOf(name) >= 0 || cfg.calendars.indexOf(id) >= 0
}

/**
 * The reasons an event does not alert, in order: the first rule whose test is true refuses it.
 * The order is also the precedence of a closing card's line (closingKind): the reasons the card
 * names, declined then quiet, come first.
 *
 * @type {AlertRule[]}
 */
var ALERT_RULES = [
  { refuses: "declined", test: function(ev, cfg) { return ev.response === "declined" } },
  // OmaCal sets it for the titles on the user's Quiet events list; only the boolean true counts.
  { refuses: "quiet", test: function(ev, cfg) { return ev.quiet === true } },
  { refuses: "allDay", test: function(ev, cfg) { return !!ev.allDay } },
  { refuses: "badStart", test: function(ev, cfg) { return !hasDateStart(ev) } },
  // The same rule as the Join button: only an https conference link counts.
  { refuses: "noLink", test: function(ev, cfg) { return cfg.onlyWithLink && safeUrl(ev.conference) === "" } },
  { refuses: "calendar", test: function(ev, cfg) { return !inChosenCalendars(ev, cfg) } }
]

/**
 * Why an agenda event does not alert: the name of the first rule of ALERT_RULES that refuses
 * it, "notEvent" for an entry that is not an object, or "" when it alerts.
 *
 * @param {*} ev The event (untrusted).
 * @param {Config} cfg The config.
 * @returns {string}
 */
function alertRefusal(ev, cfg) {
  if (!ev || typeof ev !== "object") return "notEvent"
  for (var i = 0; i < ALERT_RULES.length; i++)
    if (ALERT_RULES[i].test(ev, cfg)) return ALERT_RULES[i].refuses
  return ""
}

/**
 * Whether an agenda event may raise an alert: no rule of ALERT_RULES refuses it.
 *
 * @param {?AgendaEvent} ev The event.
 * @param {Config} cfg The config.
 * @returns {boolean}
 */
function isAlertable(ev, cfg) {
  return alertRefusal(ev, cfg) === ""
}

/**
 * The key that remembers an alert: the event and its start, so a moved meeting alerts again.
 *
 * @param {AgendaEvent} ev The event.
 * @returns {string}
 */
function eventKey(ev) {
  return String(ev.eventId) + ":" + String(ev.startMs)
}

/**
 * Whether the user confirmed an event: accepted it or organizes it. Anyone can send an
 * invitation; only a confirmed event is sure to be the user's own.
 *
 * @param {AgendaEvent} ev The event.
 * @returns {boolean}
 */
function isConfirmed(ev) {
  return ev.response === "accepted" || ev.organizer === true
}

/**
 * The earliest alertable event inside its alert window that has not fired yet; at the same
 * start, a confirmed one first, so an invitation cannot take a real meeting's place.
 *
 * @param {AgendaEvent[]} events The agenda.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {Config} cfg The config.
 * @param {Object<string, number>} fired Keys of the alerts already shown.
 * @returns {?AgendaEvent} The event, or null.
 */
function nextDue(events, nowMs, cfg, fired) {
  var best = null
  for (var i = 0; i < (events || []).length; i++) {
    var ev = events[i]
    // Alertability first: it refuses an entry that is not an object, before eventKey reads it.
    if (!isDueNow(ev, nowMs, cfg) || fired[eventKey(ev)]) continue
    var start = Number(ev.startMs), bestStart = best ? Number(best.startMs) : 0
    if (!best || start < bestStart || (start === bestStart && isConfirmed(ev) && !isConfirmed(best))) best = ev
  }
  return best
}

/**
 * Whether an event is alertable and inside its alert window: from `leadSeconds` before its
 * start to the end of the grace after it.
 *
 * @param {AgendaEvent} ev The event.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {Config} cfg The config.
 * @returns {boolean}
 */
function isDueNow(ev, nowMs, cfg) {
  return isAlertable(ev, cfg) && inAlertWindow(ev, nowMs, cfg)
}

/**
 * Whether now is inside an event's alert window, alertable or not: from `leadSeconds` before
 * its start to the end of the grace after it.
 *
 * @param {AgendaEvent} ev The event.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {Config} cfg The config.
 * @returns {boolean}
 */
function inAlertWindow(ev, nowMs, cfg) {
  var start = Number(ev.startMs)
  return nowMs >= start - cfg.leadSeconds * 1000 && nowMs < start + GRACE_SECONDS * 1000
}

/**
 * The events in their alert window that do not alert and were not reported yet, with the rule
 * that refused each, for one journal line per event and start. Marks them in `logged`
 * (eventKey -> start, pruned like `fired` by pruneFired). An entry that is not an object or
 * whose start is not a date has no window and is never reported. Never carries a title.
 *
 * @param {AgendaEvent[]} events The agenda.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {Config} cfg The config.
 * @param {Object<string, number>} logged Keys already reported; updated in place.
 * @returns {{eventId: *, reason: string}[]}
 */
function newRefusals(events, nowMs, cfg, logged) {
  /** @type {{eventId: *, reason: string}[]} */
  var out = []
  for (var i = 0; i < (events || []).length; i++) {
    var ev = events[i]
    var reason = alertRefusal(ev, cfg)
    if (reason === "" || reason === "notEvent" || reason === "badStart") continue
    if (!inAlertWindow(ev, nowMs, cfg) || logged[eventKey(ev)]) continue
    logged[eventKey(ev)] = Number(ev.startMs)
    out.push({ eventId: ev.eventId, reason: reason })
  }
  return out
}

/**
 * The next event to alert for, marked in `fired` so it alerts once even though it stays in
 * its window. Every alertable event the user has not confirmed that starts within
 * GROUP_SECONDS after it is marked too: one card per group, so a flood of invitations gives at
 * most one card per minute of start times (not of wall clock). A confirmed event
 * always gets its own card.
 *
 * @param {AgendaEvent[]} events The agenda.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {Config} cfg The config.
 * @param {Object<string, number>} fired Keys of the alerts already shown; updated in place.
 * @returns {?AgendaEvent} The event, or null.
 */
function claimDue(events, nowMs, cfg, fired) {
  var ev = nextDue(events, nowMs, cfg, fired)
  if (!ev) return null
  var start = Number(ev.startMs)
  fired[eventKey(ev)] = start
  for (var i = 0; i < events.length; i++) {
    var other = events[i]
    if (!isAlertable(other, cfg) || isConfirmed(other)) continue
    var s = Number(other.startMs)
    if (s >= start && s < start + GROUP_SECONDS * 1000) fired[eventKey(other)] = s
  }
  return ev
}

/**
 * Forgets alerts older than a day, in place.
 *
 * @param {Object<string, number>} fired Alert keys to their start, epoch milliseconds.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {Object<string, number>} The same object.
 */
function pruneFired(fired, nowMs) {
  var cutoff = nowMs - 24 * 3600 * 1000
  for (var k in fired)
    if (fired[k] < cutoff) delete fired[k]
  return fired
}

/**
 * What the `status` IPC says about the agenda: counts and times, never titles.
 *
 * @param {AgendaEvent[]} events The agenda.
 * @param {Config} cfg The config.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {{events: number, upcomingAlertable: number, nextStart: ?string}} nextStart is an
 *     ISO time, or null.
 */
function statusSnapshot(events, cfg, nowMs) {
  var starts = (events || []).filter(function(ev) { return isAlertable(ev, cfg) && Number(ev.startMs) > nowMs })
                             .map(function(ev) { return Number(ev.startMs) })
  return { events: (events || []).length, upcomingAlertable: starts.length,
           nextStart: starts.length ? new Date(starts.reduce(function(a, b) { return Math.min(a, b) })).toISOString() : null }
}

/**
 * Whether a text takes more than `max` bytes in UTF-8. A lone surrogate counts as the three
 * bytes of the U+FFFD it is written as.
 *
 * @param {string} text The text.
 * @param {number} max The limit, in bytes.
 * @returns {boolean}
 */
function utf8Over(text, max) {
  var bytes = 0
  for (var i = 0; i < text.length && bytes <= max; i++) {
    var c = text.charCodeAt(i)
    if (c < 0x80) bytes += 1
    else if (c < 0x800) bytes += 2
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length && text.charCodeAt(i + 1) >= 0xdc00 && text.charCodeAt(i + 1) <= 0xdfff) { bytes += 4; i++ }
    else bytes += 3
  }
  return bytes > max
}

/**
 * How `calendars` holds a calendar name or id, and how a meeting's is compared with it: one
 * cleaned line (cleanText), trimmed and lowercase. The menu, the file and the agenda agree on it.
 *
 * @param {string} name A name or id; untrusted.
 * @returns {string}
 */
function calendarKey(name) {
  return cleanText(name, 80).trim().toLowerCase()
}

/** The most OmaCal calendar-list output read, in bytes: far more than any real list. */
var CALENDARS_MAX_BYTES = 65536

/** The most calendars the panel offers. */
var MAX_CALENDARS = 64

/** How long the calendar list's read may take, in seconds, before it is stopped. */
var CALENDARS_TIMEOUT_SECONDS = 10

/**
 * OmaCal's calendar list for the bar panel, within the agenda's bounds (omacalCommand): stopped
 * after CALENDARS_TIMEOUT_SECONDS, and at most CALENDARS_MAX_BYTES and one byte of output reach
 * the shell.
 */
var CALENDARS_COMMAND = omacalCommand("calendars --json", CALENDARS_TIMEOUT_SECONDS, CALENDARS_MAX_BYTES)

/**
 * The calendars the panel offers, from `omacal calendars --json`: untrusted, so each name is one
 * cleaned line (cleanText), names are compared case-insensitively as checkConfig keeps them, and
 * the list is capped. Anything unreadable, or over CALENDARS_MAX_BYTES in UTF-8, gives an empty list.
 *
 * @param {string} text What the command printed.
 * @returns {{name: string, value: string}[]} name as shown, value as `calendars` holds it
 *     (lowercase); sorted by name.
 */
function parseCalendars(text) {
  var s = String(text || "")
  // Bytes, as the command's `head` counts them and as readAgenda checks its own.
  if (utf8Over(s, CALENDARS_MAX_BYTES)) return []
  /** @type {*} */
  var raw
  try { raw = JSON.parse(s) } catch (e) { return [] }
  var list = raw && Array.isArray(raw.data) ? raw.data : []
  /** @type {{name: string, value: string}[]} */
  var out = []
  list.forEach(function(/** @type {*} */ c) {
    if (out.length >= MAX_CALENDARS || !c || typeof c !== "object") return
    // The agenda names a meeting's calendar by its summary, so that is what `calendars` matches.
    var name = cleanText(typeof c.summary === "string" ? c.summary : "", 80)
    var value = calendarKey(name)
    if (value === "" || out.some(function(o) { return o.value === value })) return
    out.push({ name: name, value: value })
  })
  return out.sort(function(a, b) { return a.name.localeCompare(b.name) })
}

/**
 * What an agenda refresh yields, from the command's output and exit code. The size is checked
 * first: a cut output usually makes the command exit with 141 (SIGPIPE), but not everywhere. A
 * UTF-8 sequence cut by the limit is read as U+FFFD, three bytes, so a cut output always counts
 * as over the limit. Exit 124 is `timeout` stopping the read at the deadline; the kill 5 s later
 * (9: Quickshell reports a process killed by a signal with its number) and an OOM kill keep the
 * generic message. On any error the previous events stay in use.
 *
 * @param {AgendaEvent[]} previous The events in use before this refresh.
 * @param {string} text What the command printed.
 * @param {number} exitCode Its exit code.
 * @returns {{events: AgendaEvent[], error: string}} error is "" on success.
 */
function readAgenda(previous, text, exitCode) {
  text = String(text || "")
  if (utf8Over(text, AGENDA_MAX_BYTES)) return { events: previous, error: "agenda too large" }
  if (exitCode === 124) return { events: previous, error: "omacal timed out" }
  if (exitCode !== 0) return { events: previous, error: "omacal exited with " + exitCode }
  try {
    var parsed = JSON.parse(text)
    return { events: parsed && Array.isArray(parsed.data) ? parsed.data : [], error: "" }
  } catch (e) {
    return { events: previous, error: "unreadable omacal output" }
  }
}

// ---------------------------------------------------------------- The open card
// After each refresh, the agenda card on screen follows its meeting: see followShown.

/**
 * An event's id as a string, or null when it has none a match can rely on.
 *
 * @param {*} id The event's `eventId`.
 * @returns {?string}
 */
function validEventId(id) {
  if (typeof id === "number" && isFinite(id)) return String(id)
  if (typeof id === "string" && id !== "") return id
  return null
}

/**
 * What the service remembers of an agenda card once its summon succeeds.
 *
 * @param {AgendaEvent} ev The card's event.
 * @param {Config} cfg The config to judge alertability with: the one in use when the card first opened.
 * @returns {Shown}
 */
function shownFor(ev, cfg) {
  return { key: eventKey(ev), eventId: validEventId(ev.eventId), single: ev.recurring === false, fields: eventPayload(ev), cfg: cfg }
}

/**
 * The names of the card fields that differ between two meeting payloads, in NOTICE_FIELDS order.
 *
 * @param {Object<string, *>} a One payload's meeting part.
 * @param {Object<string, *>} b The other's.
 * @returns {string[]}
 */
function changedFields(a, b) {
  return NOTICE_FIELDS.filter(function(f) { return a[f[1]] !== b[f[1]] }).map(function(f) { return f[0] })
}

/**
 * Why a meeting that no longer alerts closes its card, from alertRefusal: "declined" and
 * "quiet" name themselves (in ALERT_RULES order), any other refusal reads as removed; "" for a
 * meeting that still alerts.
 *
 * @param {AgendaEvent} ev The meeting as the new agenda holds it.
 * @param {Config} cfg The config the card opened with.
 * @returns {string} "declined", "quiet", "removed", or "".
 */
function closingKind(ev, cfg) {
  var refusal = alertRefusal(ev, cfg)
  return refusal === "" || refusal === "declined" || refusal === "quiet" ? refusal : "removed"
}

/**
 * The card that says the meeting is gone, declined, quiet or moved: the values the user has been
 * reading, no link, and a note that closes the card after CLOSING_SECONDS.
 *
 * @param {Shown} shown The card on screen.
 * @param {string} kind "removed", "declined", "quiet" or "moved".
 * @param {number} movedToMs For "moved", the new start; else 0.
 * @returns {Follow}
 */
function closingFollow(shown, kind, movedToMs) {
  /** @type {Object<string, *>} */
  var payload = {}
  for (var k in shown.fields) payload[k] = shown.fields[k]
  payload.url = ""
  /** @type {Object<string, *>} */
  var notice = { kind: kind, closeInSeconds: CLOSING_SECONDS }
  if (kind === "moved") notice.movedToMs = movedToMs
  payload.notice = notice
  return { action: "update", payload: payload, next: null }
}

/**
 * What the calendar did to the meeting of the card on screen, without asking whether the card
 * is still open. The rules apply in order; the first that matches wins.
 *
 * @param {Shown} shown The card on screen.
 * @param {AgendaEvent[]} events The new agenda.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {Follow}
 */
function calendarFollow(shown, events, nowMs) {
  var list = (events || []).filter(function(e) { return e && typeof e === "object" })
  var same = null
  for (var i = 0; i < list.length && !same; i++)
    if (eventKey(list[i]) === shown.key) same = list[i]
  if (same) {
    var kind = closingKind(same, shown.cfg)
    if (kind !== "") return closingFollow(shown, kind, 0)
    if (isOver(Number(same.endMs) || 0, nowMs)) return { action: "close" }
    /** @type {Object<string, *>} */
    var fields = eventPayload(same)
    var changed = changedFields(shown.fields, fields)
    if (changed.length === 0) return { action: "keep" }
    // Without an id, the key alone could belong to another event at the same start.
    if (shown.eventId === null) return closingFollow(shown, "removed", 0)
    fields.notice = { kind: "changed", fields: changed }
    return { action: "update", payload: fields, next: shownFor(same, shown.cfg) }
  }
  // Another start for the same meeting. Only `recurring === false`, for the card's event and the
  // candidate, counts: OmaCal does not say whether the occurrences of a series share an id, and a
  // cancelled one must not read as moved. A start a Date cannot hold is never a candidate.
  var old = Number(shown.fields.startMs)
  /** @type {?AgendaEvent} */
  var best = null
  for (var j = 0; j < list.length && shown.eventId !== null && shown.single; j++) {
    var e = list[j], start = Number(e.startMs)
    if (validEventId(e.eventId) !== shown.eventId || e.recurring !== false || start === old) continue
    if (!isDateMs(start)) continue
    if (!best || Math.abs(Number(e.startMs) - old) < Math.abs(Number(best.startMs) - old)) best = e
  }
  if (!best) return closingFollow(shown, "removed", 0)
  var bestKind = closingKind(best, shown.cfg)
  return bestKind === "" ? closingFollow(shown, "moved", Number(best.startMs)) : closingFollow(shown, bestKind, 0)
}

/**
 * What to do, after a refresh, with the agenda card on screen. "keep" leaves it; "forget" drops
 * what is remembered (the card was dismissed or closed); "close" hides it (its meeting is over,
 * or the shell cannot say whether it is open); "update" summons `payload` and remembers `next`.
 *
 * While alerts are held (the `hold` command), the card is left as it is: only "forget" or
 * "keep"; the service follows it once more when the hold ends.
 *
 * @param {?Shown} shown The card the service opened from the agenda, or null.
 * @param {?boolean} isOpen Whether the card is on screen; null when the shell cannot tell.
 * @param {AgendaEvent[]} events The new agenda.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {boolean=} held Whether alerts are held (default no).
 * @returns {Follow}
 */
function followShown(shown, isOpen, events, nowMs, held) {
  if (!shown) return { action: "keep" }
  if (isOpen === false) return { action: "forget" }
  if (held === true) return { action: "keep" }
  var r = calendarFollow(shown, events, nowMs)
  // Unknown: never leave old values on screen, never reopen a card the user dismissed.
  return isOpen !== true && r.action !== "keep" ? { action: "close" } : r
}

/**
 * When the countdown of a card the service just summoned ends: `nowMs` plus the payload's
 * `notice.closeInSeconds`, or 0 when the card has no countdown. Read after every summon that
 * succeeded, so any other card (an alert, a test, a preview, a changed meeting) clears it.
 *
 * @param {Object<string, *>} payload The payload the shell accepted.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {number} Epoch milliseconds, or 0.
 */
function closingUntil(payload, nowMs) {
  var n = payload && payload.notice
  var s = n && typeof n === "object" ? Number(n.closeInSeconds) : 0
  return s > 0 ? nowMs + s * 1000 : 0
}

/**
 * The journal line for a card that starts counting down to close: the quoted event id (`none`
 * without one) and the note's fixed kind (removed, declined, quiet or moved), never the title or
 * other calendar text. Empty when the payload has no countdown (closingUntil), as for "changed",
 * or when its kind is not one of those four.
 *
 * @param {*} eventId The event id of the card being replaced; anything validEventId rejects reads as none.
 * @param {Object<string, *>} payload The payload the shell accepted.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {string} The line, or "".
 */
function closingLogLine(eventId, payload, nowMs) {
  if (!(closingUntil(payload, nowMs) > 0)) return ""
  var kind = payload.notice.kind
  if (["removed", "declined", "quiet", "moved"].indexOf(kind) < 0) return ""
  var id = validEventId(eventId)
  return "card for event " + (id !== null ? quoted(id) : "none") + " closing: " + kind
}

/**
 * Whether new alerts wait: until a closing card's countdown ends or the card is gone (so its
 * note can be read), or until a hold (the `hold` command, with `isOpen` null) ends. Nothing is
 * claimed while they wait, so a due meeting alerts right after. With `isOpen` null only the
 * time counts. A wait more than HOLD_MAX_SECONDS away counts as over: the bound if the wall
 * clock steps back.
 *
 * @param {number} closingUntilMs From closingUntil; 0 when no countdown is on.
 * @param {?boolean} isOpen Whether the card is on screen; null when the shell cannot tell.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {boolean}
 */
function holdsAlerts(closingUntilMs, isOpen, nowMs) {
  return nowMs < closingUntilMs && closingUntilMs - nowMs <= HOLD_MAX_SECONDS * 1000 && isOpen !== false
}

/**
 * Reads the `hold` command: whole seconds from 0 to HOLD_MAX_SECONDS, digits only. 0 ends the
 * hold.
 *
 * @param {string} arg The argument, as typed.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {{untilMs: number, message: string}|{error: string}} When the hold ends (0 for none)
 *     and what to print, or why the argument is refused.
 */
function holdCommand(arg, nowMs) {
  var t = String(arg === undefined || arg === null ? "" : arg).trim()
  var s = /^[0-9]{1,3}$/.test(t) ? Number(t) : NaN
  if (!(s >= 0 && s <= HOLD_MAX_SECONDS)) return { error: "hold takes whole seconds from 0 to " + HOLD_MAX_SECONDS + " (0 ends the hold)" }
  return s === 0 ? { untilMs: 0, message: "hold ended" } : { untilMs: nowMs + s * 1000, message: "ok" }
}

/**
 * The whole seconds left in a hold, rounded up; 0 when it is over or, after a clock step back,
 * further away than HOLD_MAX_SECONDS (the same bound as holdsAlerts).
 *
 * @param {number} untilMs When the hold ends, epoch milliseconds; 0 for none.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {number}
 */
function holdLeft(untilMs, nowMs) {
  return holdsAlerts(untilMs, null, nowMs) ? Math.ceil((untilMs - nowMs) / 1000) : 0
}

// ---------------------------------------------------------------- Timing on the card

/**
 * Which phase the card is in: "relaxed" until `tenseSeconds` before the start, "tense" until
 * the start, "angry" from then on. A missing start never leaves "relaxed".
 *
 * @param {number} startMs Meeting start, epoch milliseconds.
 * @param {number} nowMs The moment to classify, epoch milliseconds.
 * @param {number} tenseSeconds How long before the start the card turns tense.
 * @returns {string} "relaxed", "tense" or "angry".
 */
function phase(startMs, nowMs, tenseSeconds) {
  var start = Number(startMs)
  if (!(start > 0)) return "relaxed"
  if (nowMs >= start) return "angry"
  return nowMs >= start - tenseSeconds * 1000 ? "tense" : "relaxed"
}

/**
 * How long a tense phase's intro lasts: the frames before `loopFrom`, times the frame interval.
 *
 * @param {?PhaseLook} spec The tense phase of a normalized theme, or null.
 * @returns {number} Milliseconds; 0 without frames or with `loopFrom` 0.
 */
function tenseIntroMs(spec) {
  if (!spec || !spec.frames || spec.frames.length === 0 || !(spec.loopFrom > 0)) return 0
  return spec.loopFrom * spec.frameMs
}

/**
 * The effective tense threshold. Without `fullTenseIntro` it is `tenseSeconds`. With it, tense
 * starts early enough for the whole intro, never before the card opened, and a relaxed phase
 * that would be left under MIN_RELAXED_MS is skipped (the card opens in tense). An intro over
 * MAX_STRETCH_INTRO_MS is never stretched for, nor is a card that opens at or after the start;
 * `tenseSeconds` 0 keeps tense off.
 *
 * @param {number} tenseSeconds The configured threshold.
 * @param {boolean} fullTenseIntro Whether tense may start earlier for its intro.
 * @param {number} introMs The tense intro (tenseIntroMs).
 * @param {number} windowMs From the card's opening to the start.
 * @returns {number} Milliseconds before the start.
 */
function tenseThresholdMs(tenseSeconds, fullTenseIntro, introMs, windowMs) {
  var configured = tenseSeconds * 1000
  if (tenseSeconds === 0) return 0
  if (fullTenseIntro !== true || !(introMs > 0) || introMs > MAX_STRETCH_INTRO_MS) return configured
  // A card that opens at or after the start has no time to stretch into.
  if (!(windowMs > 0)) return configured
  var threshold = Math.min(windowMs, Math.max(configured, introMs))
  return windowMs - threshold < MIN_RELAXED_MS ? windowMs : threshold
}

/**
 * The time tense has for its intro: from the threshold to the start, or from the sprite's last
 * restart if that came later. A restart older than the boundary (a clock entry) gives the
 * scheduled window, whatever tick noticed it; an arrival, a mode switch or new art inside tense
 * gives the real time left.
 *
 * @param {number} startMs Meeting start, epoch milliseconds.
 * @param {number} thresholdMs The effective tense threshold.
 * @param {number} restartMs When the sprite last restarted for a reason other than the phase.
 * @returns {number} Milliseconds; NaN when restartMs is not a number.
 */
function tenseWindowMs(startMs, thresholdMs, restartMs) {
  return startMs - Math.max(startMs - thresholdMs, restartMs)
}

/**
 * The frame tense starts on: the first when the intro fits the window, else `loopFrom`, so the
 * intro plays whole or not at all.
 *
 * @param {?PhaseLook} spec The tense phase of a normalized theme, or null.
 * @param {number} windowMs The time tense has (tenseWindowMs).
 * @returns {number}
 */
function tenseStartFrame(spec, windowMs) {
  var intro = tenseIntroMs(spec)
  return intro === 0 || windowMs >= intro ? 0 : /** @type {PhaseLook} */ (spec).loopFrom
}

/**
 * The threshold after a mode switch: the new theme's only while the card is relaxed, only
 * earlier than the current one, and only when the new intro fits the time left; never later.
 *
 * @param {string} phase The card's phase at the switch.
 * @param {number} currentMs The threshold in use.
 * @param {number} candidateMs tenseThresholdMs with the new theme and the time left.
 * @param {number} introMs The new theme's tense intro.
 * @param {number} timeLeftMs From the switch to the start.
 * @returns {number}
 */
function latchedTenseThresholdMs(phase, currentMs, candidateMs, introMs, timeLeftMs) {
  return phase === "relaxed" && candidateMs > currentMs && introMs <= timeLeftMs ? candidateMs : currentMs
}

/**
 * Whether a payload makes a new card, which latches its tense threshold, restarts its sprite and
 * may jolt: any payload on a closed card, and one without a notice (an alert, a test, a preview)
 * even over an open card. A notice only updates the card on screen (Service follows its meeting).
 *
 * @param {boolean} wasOpen Whether the card was already open.
 * @param {?Object} notice The payload's notice (normalizePayload), or null.
 * @returns {boolean}
 */
function isNewCard(wasOpen, notice) {
  return wasOpen !== true || !notice
}

/**
 * The progress line's fill: before the start the share of the lead time already elapsed,
 * after it the share of the meeting already gone. No end time or no lead = full.
 *
 * @param {number} startMs Meeting start, epoch milliseconds.
 * @param {number} endMs Meeting end, epoch milliseconds, or 0.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {number} leadSeconds How long before the start the card appears.
 * @returns {number} 0..1.
 */
function progress(startMs, endMs, nowMs, leadSeconds) {
  var start = Number(startMs), end = Number(endMs), lead = leadSeconds * 1000
  var f
  if (nowMs < start) f = lead > 0 ? 1 - (start - nowMs) / lead : 1
  else f = end > start ? (nowMs - start) / (end - start) : 1
  return isFinite(f) ? Math.min(1, Math.max(0, f)) : 0
}

/**
 * The countdown text: "in 0:42", "now", "started 1:05 ago". Minutes are not capped at 59
 * because the lead time can be up to an hour.
 *
 * @param {number} startMs Meeting start, epoch milliseconds.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {string}
 */
function countdown(startMs, nowMs) {
  var diff = Math.round((Number(startMs) - nowMs) / 1000)
  if (diff === 0) return "now"
  var abs = Math.abs(diff)
  var text = Math.floor(abs / 60) + ":" + ("0" + (abs % 60)).slice(-2)
  return diff > 0 ? "in " + text : "started " + text + " ago"
}

/**
 * A countdown text with the same letters the card shows in this part of the meeting, for
 * measuring how far its ink reaches below the line: "in 0:01" before the start, "started 0:01
 * ago" after it. Taken from the phase, not from the live text, so the layout changes in the same
 * instant as the phase, not a second later when "now" turns into "started 0:01 ago".
 *
 * @param {boolean} started Whether the meeting has started (the angry phase).
 * @returns {string}
 */
function countdownSample(started) {
  return countdown(0, started ? 1000 : -1000)
}

/**
 * The part of a line's descent that its ink does not use, in whole pixels: the room under a
 * text that the next line can take. The ink reaches `inkBelow` pixels below the baseline (0 or
 * less when nothing hangs below it).
 *
 * @param {number} descent The font's descent, in pixels.
 * @param {number} inkBelow How far the ink reaches below the baseline, in pixels.
 * @returns {number} At least 0.
 */
function unusedDescent(descent, inkBelow) {
  return Math.max(0, Math.floor(descent - Math.max(0, inkBelow)))
}

/**
 * Whether the meeting is over, so the card closes by itself.
 *
 * @param {number} endMs Meeting end, epoch milliseconds, or 0 when unknown.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {boolean}
 */
function isOver(endMs, nowMs) {
  return endMs > 0 && nowMs >= endMs
}

/**
 * Whether the card closes by itself now: at the meeting's end, or when its note's countdown
 * runs out, whichever comes first.
 *
 * @param {number} endMs Meeting end, epoch milliseconds, or 0 when unknown.
 * @param {number} closesAtMs When the note's countdown ends, or 0 for none.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {boolean}
 */
function shouldClose(endMs, closesAtMs, nowMs) {
  return isOver(endMs, nowMs) || (closesAtMs > 0 && nowMs >= closesAtMs)
}

/**
 * A time as the card shows it, "HH:mm" in local time, with the weekday first ("Tue 09:00")
 * when it is not today.
 *
 * @param {number} ms The time, epoch milliseconds.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {string}
 */
function clockLabel(ms, nowMs) {
  var d = new Date(ms), today = new Date(nowMs)
  var hhmm = ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2)
  return d.toDateString() === today.toDateString() ? hhmm : WEEKDAYS[d.getDay()] + " " + hhmm
}

/**
 * The note line on the card, built only from a fixed vocabulary, field names and a time: no
 * text from the calendar or from the payload's sender.
 *
 * @param {?Notice} notice The normalized notice, or null.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {number} closesAtMs When the card closes by itself, or 0.
 * @returns {string} "" without a notice, or for a kind NOTICES lacks.
 */
function noticeText(notice, nowMs, closesAtMs) {
  if (!notice || typeof notice.kind !== "string" || !Object.prototype.hasOwnProperty.call(NOTICES, notice.kind)) return ""
  var text = NOTICES[notice.kind](notice, nowMs)
  if (closesAtMs > 0) text += " - closing in " + Math.max(0, Math.ceil((closesAtMs - nowMs) / 1000)) + " s"
  return text
}

// ---------------------------------------------------------------- Card input

/**
 * Whether input is still swallowed. Keys and clicks right after the card appears are
 * ignored: it grabs focus mid-typing, and an Enter or a space already on its way must not join
 * or dismiss a meeting that has not been read yet. A key pressed while guarded starts the guard
 * again, so someone still typing stays guarded until they pause for `guardMs`.
 *
 * @param {number} openedAtMs When the card opened, epoch milliseconds.
 * @param {number} lastKeyMs When the last key swallowed by the guard was pressed, or 0.
 * @param {number} nowMs Now, epoch milliseconds.
 * @param {number} guardMs How long input is ignored, and how long a pause ends the guard.
 * @returns {boolean}
 */
function isGuarded(openedAtMs, lastKeyMs, nowMs, guardMs) {
  return nowMs - Math.max(openedAtMs, lastKeyMs) < guardMs
}

/**
 * The button selected when the card opens. Join is the default only for a link to a recognized
 * host; Enter on any other card dismisses it.
 *
 * @param {string} url The safe join link, or "".
 * @param {boolean} recognized Whether the link's host is recognized (joinTarget).
 * @returns {number} 0 = Join, 1 = Dismiss.
 */
function initialSelection(url, recognized) {
  return url !== "" && recognized ? 0 : 1
}

/**
 * The button selected after Left, Right or Tab: they flip between the buttons, if there are
 * two.
 *
 * @param {number} selected 0 = Join, 1 = Dismiss.
 * @param {string} url The safe join link, or "".
 * @returns {number}
 */
function nextSelection(selected, url) {
  return url !== "" ? 1 - selected : selected
}

/**
 * What Enter does. Without a link it can only dismiss, whatever is selected.
 *
 * @param {number} selected 0 = Join, 1 = Dismiss.
 * @param {string} url The safe join link, or "".
 * @returns {string} "join" or "dismiss".
 */
function activation(selected, url) {
  return selected === 0 && url !== "" ? "join" : "dismiss"
}

/**
 * Whether a screen the shell lists is a real monitor: Quickshell also lists a placeholder while
 * no output is left, named `FALLBACK`, or with no name or no size (as the 4.6 shell's own
 * OverlayWindow tells them apart).
 *
 * @param {ScreenInfo} screen The screen's name and logical size.
 * @returns {boolean}
 */
function isRealScreen(screen) {
  return !!screen && typeof screen.name === "string" && screen.name !== "" && screen.name !== "FALLBACK"
    && Number(screen.width) > 0 && Number(screen.height) > 0
}

/**
 * The monitor the card goes on, as an index into `screens` (the shell's screens, in its order),
 * or -1 when there is none: the focused one, else the first real one; a placeholder screen
 * (isRealScreen) is never picked, even when it has the focus. Used for a new card and for a
 * card whose monitor is gone; a card whose monitor is still listed is not moved, so this is not
 * asked.
 *
 * @param {ScreenInfo[]} screens The listed screens.
 * @param {?string} focusedName The focused monitor's name, or null when unknown.
 * @returns {number}
 */
function pickScreen(screens, focusedName) {
  var first = -1
  for (var i = 0; i < screens.length; i++) {
    if (!isRealScreen(screens[i])) continue
    if (focusedName !== null && screens[i].name === focusedName) return i
    if (first < 0) first = i
  }
  return first
}

/**
 * The monitor a card set aside goes to, as an index into `screens`, or -1 when fewer than two
 * real monitors are listed: the next real one after `currentName`, ordered by left edge, then
 * top edge, then name, wrapping after the last. When `currentName` is not a real listed monitor,
 * the first in that order. Placeholder screens (isRealScreen) are never picked.
 *
 * @param {ScreenInfo[]} screens The listed screens.
 * @param {?string} currentName The name of the card's monitor, or null.
 * @returns {number}
 */
function nextScreen(screens, currentName) {
  var real = []
  for (var i = 0; i < screens.length; i++) if (isRealScreen(screens[i])) real.push(i)
  if (real.length < 2) return -1
  // A missing or non-numeric position counts as 0 (`Number(undefined) || 0`).
  real.sort(function(a, b) {
    var sa = screens[a], sb = screens[b]
    return (Number(sa.x) || 0) - (Number(sb.x) || 0) || (Number(sa.y) || 0) - (Number(sb.y) || 0)
      || (sa.name < sb.name ? -1 : sa.name > sb.name ? 1 : 0)
  })
  for (var k = 0; k < real.length; k++)
    if (screens[real[k]].name === currentName) return real[(k + 1) % real.length]
  return real[0]
}

/**
 * Whether a card set aside comes back now: its meeting has started, the card is open and set
 * aside, the config asks for it (`returnWhenStarted`), and it is not counting down to close (a
 * closing notice keeps the old start).
 *
 * @param {{started: boolean, opened: boolean, aside: boolean, returnWhenStarted: boolean, closesAtMs: number}} card The card's state.
 * @returns {boolean}
 */
function returnsFromAside(card) {
  return card.started && card.opened && card.aside && card.returnWhenStarted && card.closesAtMs === 0
}

// ---------------------------------------------------------------- Themes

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
function normalizeSprite(rawPalette, rawPhases) {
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
var STRATEGY_GROUPS = [
  // Random picks: 🎲.
  { id: "random", emoji: "\uD83C\uDFB2", names: ["shuffle", "daily"] }
]

/** The longest theme file parsed, in characters: a shipped theme is about 90 KiB. */
var MAX_THEME_CHARS = 1048576

/** The emoji the bar panel shows for a theme without a valid one of its own. */
var FALLBACK_EMOJI = "\uD83D\uDC64"
/** The longest `emoji` a theme may give, in UTF-16 units. */
var MAX_EMOJI_UNITS = 8

/**
 * Whether a code point can start an emoji: the pictographic blocks, and the older symbol blocks
 * that hold emoji. Skin tones, joiners and selectors only follow one.
 *
 * @param {number} c A code point.
 * @returns {boolean}
 */
function isEmojiBase(c) {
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
function themeEmoji(raw) {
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
function parseThemeText(text) {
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
function normalizeTheme(raw) {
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
function pickTheme(name, user, shipped, fallback) {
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
function shownCharacter(source, playful) {
  return source === "asked" ? playful : source === "fallback" ? FALLBACK_THEMES.playful : ""
}

/**
 * The sprite frame to draw; the index may run past the end, or below zero.
 *
 * @param {string[][]} frames The phase's frames.
 * @param {number} index The frame counter.
 * @returns {?string[]} The frame's rows, or null when there are no frames.
 */
function frameAt(frames, index) {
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
function nextFrame(index, count, loopFrom) {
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
function joltOnEnter(phase, spec) {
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
function joltOnStep(phase, spec, from, to) {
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
function sameArt(before, after) {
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
function spriteTop(bandTop, bandBottom, spriteHeight, columnTop) {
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
function themeCatalog(userFiles, shippedFiles) {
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
function formatThemeList(catalog, effective, rotation) {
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
function themeCommand(spec, overrides, available, activeMode) {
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

// ---------------------------------------------------------------- Characters
// The playful character a strategy picks, the pool it picks from, the state the service keeps
// for it in service.json (written only by the service) and the commands on it. Every command
// returns data first (for a settings UI) and is turned into text by a separate function.

/** The most names any list of service.json keeps. */
var MAX_STATE_NAMES = 64
/** The longest service.json read, in characters: far above 64 names per list, and a larger
 * file counts as broken, so a huge one never blocks the shell's thread in JSON.parse. */
var MAX_SERVICE_CHARS = 65536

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
function isCharacterName(name) {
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
function cleanNames(list) {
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
function parseServiceState(saved) {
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
function serviceStateText(st) {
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
function withState(st, changes) {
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
function initialEpoch(folderExisted, mkdirOk, saved) {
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
function rotationPool(catalog, professional, exclude) {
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
function characterChoices(catalog, professional, emoji) {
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
function randomIndex(rand, n) {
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
function dealRound(pool, last, rand) {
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
function reconcileBag(st, pool, rand) {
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
function fnv1a(s) {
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
function localDay(ms, offset) {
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
function dailyOrder(pool, day) {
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
function dailyPick(pool, ms, st) {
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
function dailyAfterCard(pool, st, ms) {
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
var STRATEGIES = {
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
function nextCharacter(st, pool, strategy, atMs, rand) {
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
function consumeCharacter(st, pool, strategy, shown, atMs, rand) {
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
function pickTime(events, nowMs, cfg, fired) {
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
function poolRefusal(name, ctx) {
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
function nextCommand(verb, spec, ctx) {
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
function formatNext(d, playful) {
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
function excludeCommand(verb, spec, ctx) {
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
function formatExclude(d) {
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
function defaultsDiff(from, to, setKeys, savedMode, savedThemes, panelKeys) {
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
function defaultsCommand(verb, spec, ctx) {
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
function formatDefaults(d) {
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
var PANEL_ROWS = [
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
var PANEL_ALWAYS = ["onlyWithLink", "calendars", "mode", "themes.playful", "next", "leadSeconds"]

/** Every other string the panel shows. */
var PANEL_TEXT = {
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
function choiceEmoji(name, emoji) {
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
function poolCommands(ticked, items) {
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
function calendarsCommand(picked) {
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
function panelModel(status, nowMs) {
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
var COMMANDS = {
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
function commandOf(verb) {
  return typeof verb === "string" && Object.prototype.hasOwnProperty.call(COMMANDS, verb) ? COMMANDS[verb] : null
}

/**
 * Why a command is refused now, in the order the service checks: a running demo that refuses
 * it, then a service (or card) not ready yet.
 *
 * @param {string} verb The command.
 * @param {{demo: boolean, ready: boolean, cardReady: boolean}} state Whether a demo runs, the
 *     service is ready, and a card can open.
 * @returns {string} The reply that refuses it, or "".
 */
function commandRefusal(verb, state) {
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
var DEMO_MAX_SECONDS = HOLD_MAX_SECONDS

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
var DEMO_SCENES = {
  basic: { playful: "marine", exclude: [], next: "", overrides: {}, look: { moreOpen: false, top: "" } },
  more: { playful: "marine", exclude: [], next: "", overrides: {}, look: { moreOpen: true, top: "more" } },
  strategy: { playful: "shuffle", exclude: ["boss"], next: "shiba", overrides: {}, look: { moreOpen: true, top: "mode" } },
  changed: { playful: "marine", exclude: [], next: "",
             overrides: { leadSeconds: 120, calendars: ["work@example.com"], dim: 0.8 }, look: { moreOpen: false, top: "" } }
}

/** The shipped characters and their emoji (themes/<name>.json), the only ones a demo lists. */
var DEMO_CHARACTERS = [{ name: "boss", emoji: "👔" }, { name: "marine", emoji: "🪖" },
                       { name: "shiba", emoji: "🐕" }]

/** OmaCal's calendars as a demo lists them (parseCalendars's shape). */
var DEMO_CALENDARS = [{ name: "Personal", value: "personal" }, { name: "work@example.com", value: "work@example.com" }]

/** The commands refused while a demo runs (COMMANDS, `demo: "refuse"`). */
var DEMO_REFUSED = Object.keys(COMMANDS).filter(function(v) { return COMMANDS[v].demo === "refuse" })

/** What a refused command answers during a demo. */
var DEMO_REFUSAL = "demo running: nothing changed"

/**
 * Reads the `demo` command: `0` ends a demo; `"<scene> <seconds>"` starts one, a scene of
 * DEMO_SCENES and whole seconds from 1 to DEMO_MAX_SECONDS, digits only.
 *
 * @param {*} spec The argument, as typed; untrusted.
 * @returns {{scene: string, seconds: number}|{error: string}} The scene ("" to end) and its
 *     seconds, or why the argument is refused.
 */
function demoCommand(spec) {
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
function demoStatus(scene, run) {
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
function demoRefuses(verb) {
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
function demoPanelRect(rect, radius, ratio, monitor) {
  var r = ratio > 0 ? ratio : 1
  var x = Math.floor(rect.x * r), y = Math.floor(rect.y * r)
  return { monitor: monitor, x: x, y: y, width: Math.ceil((rect.x + rect.width) * r) - x,
           height: Math.ceil((rect.y + rect.height) * r) - y, radius: Math.ceil(radius * r) }
}

// ---------------------------------------------------------------- Payloads
// What travels from Service.qml to Alert.qml through the shell's summon.

/**
 * The meeting part of a payload, from an OmaCal agenda event.
 *
 * @param {AgendaEvent} ev The event.
 * @returns {Object} title, startMs, endMs, location, calendar (each as one cleaned line) and a safe url.
 */
function eventPayload(ev) {
  return { title: cleanText(ev.title, 200) || "Meeting", startMs: Number(ev.startMs), endMs: Number(ev.endMs) || 0,
           location: cleanText(ev.location, 200), calendar: cleanText(ev.calendar, 80), url: safeUrl(ev.conference) }
}

/**
 * The look part of a payload: timing, dimming, the mode, both themes (already normalized) and
 * the recognized join hosts.
 *
 * @param {Config} cfg The config.
 * @param {string} mode The mode in use.
 * @param {{professional: Theme, playful: Theme}} themes The theme of each mode.
 * @returns {Object}
 */
function look(cfg, mode, themes) {
  return { dim: cfg.dim, leadSeconds: cfg.leadSeconds, tenseSeconds: cfg.tenseSeconds,
           fullTenseIntro: cfg.fullTenseIntro, returnWhenStarted: cfg.returnWhenStarted, mode: mode,
           themes: themes, joinHosts: resolveJoinHosts(cfg) }
}

/** The parts of a look a card keeps while it is open: its timing and its veil. */
var CARD_TIMING_KEYS = ["leadSeconds", "tenseSeconds", "fullTenseIntro", "dim", "returnWhenStarted"]

/**
 * The timing and veil of a payload, kept by the service for the card on screen.
 *
 * @param {Object<string, *>} payload A payload or a look.
 * @returns {Object<string, *>}
 */
function cardTiming(payload) {
  /** @type {Object<string, *>} */
  var out = {}
  CARD_TIMING_KEYS.forEach(function(k) { if (payload && payload[k] !== undefined) out[k] = payload[k] })
  return out
}

/**
 * The look of an update to the card on screen: the timing and veil it opened with, over the
 * mode, themes and join hosts in use at this agenda read, so a timing or veil changed meanwhile
 * waits for the next card and a mode switched on the card stays.
 *
 * @param {Object<string, *>} lookNow The look built now (look()).
 * @param {?Object<string, *>} timing The open card's cardTiming, or null to keep lookNow's.
 * @returns {Object<string, *>} A new object.
 */
function followLook(lookNow, timing) {
  /** @type {Object<string, *>} */
  var out = {}
  for (var k in lookNow) out[k] = lookNow[k]
  if (timing) CARD_TIMING_KEYS.forEach(function(t) { if (timing[t] !== undefined) out[t] = timing[t] })
  return out
}

/**
 * What the overlay makes of a payload's notice. Anyone who can call the shell's IPC can send
 * one, so only known kinds and field names pass, the countdown is bounded and the moved-to time
 * must be a date; anything else means no notice.
 *
 * @param {*} n The payload's `notice`.
 * @returns {?Notice}
 */
function normalizeNotice(n) {
  if (!n || typeof n !== "object" || NOTICE_KINDS.indexOf(n.kind) < 0) return null
  var out = { kind: String(n.kind), fields: /** @type {string[]} */ ([]), closeInSeconds: 0, movedToMs: 0 }
  if (out.kind === "changed") {
    var given = Array.isArray(n.fields) ? n.fields : []
    out.fields = NOTICE_FIELDS.map(function(f) { return f[0] }).filter(function(name) { return given.indexOf(name) >= 0 })
    if (out.fields.length === 0) return null
  }
  var c = n.closeInSeconds
  if (typeof c === "number" && Math.floor(c) === c && c >= 1 && c <= HOLD_MAX_SECONDS) out.closeInSeconds = c
  if (out.kind === "moved") {
    var m = n.movedToMs
    if (!(typeof m === "number" && isDateMs(m))) return null
    out.movedToMs = m
  }
  return out
}

/**
 * What the overlay makes of a payload's `still`: a fixed drawing time and a pinned sprite
 * frame, for screenshots. Anything but an object with a whole `nowMs` in (0, 8.64e15] and a
 * whole `frame` from 0 means a normal card.
 *
 * @param {*} s The payload's `still`.
 * @returns {?Still}
 */
function normalizeStill(s) {
  if (!s || typeof s !== "object") return null
  var t = s.nowMs, f = s.frame
  if (!(typeof t === "number" && Math.floor(t) === t && isDateMs(t))) return null
  if (!(typeof f === "number" && Math.floor(f) === f && f >= 0 && f <= Number.MAX_SAFE_INTEGER)) return null
  return { nowMs: t, frame: f }
}

/**
 * The frame a still card shows in a phase: the pinned one, or the first when the phase has
 * fewer frames.
 *
 * @param {number} frame The pinned frame (normalizeStill).
 * @param {number} frameCount How many frames the phase has.
 * @returns {number}
 */
function stillFrame(frame, frameCount) {
  return frame >= 0 && frame < frameCount ? frame : 0
}

/**
 * What the overlay makes of a payload. Anyone who can call the shell's IPC can summon it, so
 * every field is checked again and a bad one gets its default.
 *
 * @param {*} p The parsed payload.
 * @returns {Payload}
 */
function normalizePayload(p) {
  p = p && typeof p === "object" ? p : {}
  var lead = numberOrNaN(p.leadSeconds), tense = numberOrNaN(p.tenseSeconds)
  var themes = p.themes && typeof p.themes === "object" ? p.themes : {}
  return {
    title: cleanText(p.title, 200) || "Meeting", startMs: Number(p.startMs) || 0, endMs: Number(p.endMs) || 0,
    location: cleanText(p.location, 200), calendar: cleanText(p.calendar, 80), url: safeUrl(p.url),
    // The config's ranges again: a payload can come from any caller of the shell's IPC.
    dim: typeof p.dim === "number" && p.dim >= 0 && p.dim <= 1 ? p.dim : null,
    leadSeconds: isFinite(lead) && lead >= 0 && lead <= TIMING_MAX_SECONDS ? lead : DEFAULTS.leadSeconds,
    tenseSeconds: isFinite(tense) && tense >= 0 && tense <= TIMING_MAX_SECONDS ? tense : DEFAULTS.tenseSeconds,
    fullTenseIntro: p.fullTenseIntro === true,
    returnWhenStarted: p.returnWhenStarted === true,
    mode: p.mode === "playful" ? "playful" : "professional",
    joinHosts: Array.isArray(p.joinHosts) ? hostList(p.joinHosts) : DEFAULTS.joinHosts.slice(),
    notice: normalizeNotice(p.notice),
    still: normalizeStill(p.still),
    // normalizeTheme({}) is never null: an empty object is a valid, empty theme.
    themes: { professional: normalizeTheme(themes.professional) || /** @type {Theme} */ (normalizeTheme({})),
              playful: normalizeTheme(themes.playful) || /** @type {Theme} */ (normalizeTheme({})) }
  }
}

/**
 * The synthetic meeting of `test`: one minute out, half an hour long, with a link; the service
 * adds the look. No calendar is needed.
 *
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {{title: string, startMs: number, endMs: number, location: string, calendar: string, url: string}}
 */
function testPayload(nowMs) {
  return { title: "Ominous test meeting", startMs: nowMs + 60000, endMs: nowMs + 30 * 60000,
           location: "Nowhere in particular", calendar: "test", url: "https://meet.google.com/" }
}

/**
 * The synthetic meeting of `preview "<phase> [mode] [title...]"`, which lands in one phase and
 * stays there. Relaxed and tense start ten minutes out: relaxed turns tense off (tenseSeconds 0,
 * which also skips the full tense intro), and tense stretches its threshold to cover them, so the
 * phase holds instead of lasting only tenseSeconds. Both turn angry at the synthetic start.
 *
 * @param {string} spec The command's argument.
 * @param {number} nowMs Now, epoch milliseconds.
 * @returns {{error: string}|{payload: Object, overrides: Object}} The overrides (mode,
 *     leadSeconds, tenseSeconds) replace the look's own.
 */
function previewPayload(spec, nowMs) {
  var words = String(spec || "").trim().split(/\s+/)
  var phase = words[0]
  if (/** @type {string[]} */ (PHASES).indexOf(phase) < 0) return { error: "usage: preview <relaxed|tense|angry> [professional|playful] [title...]" }
  var hasMode = /** @type {string[]} */ (MODES).indexOf(words[1]) >= 0
  var title = words.slice(hasMode ? 2 : 1).join(" ")
  var overrides = {}
  if (hasMode) overrides.mode = words[1]
  if (phase !== "angry") overrides.leadSeconds = 900
  if (phase === "tense") overrides.tenseSeconds = TIMING_MAX_SECONDS
  if (phase === "relaxed") overrides.tenseSeconds = 0
  return {
    payload: { title: title !== "" ? title : "Ominous preview meeting",
               startMs: phase === "angry" ? nowMs - 20000 : nowMs + 600000, endMs: nowMs + 30 * 60000,
               location: "Nowhere in particular", calendar: "preview", url: "https://meet.google.com/" },
    overrides: overrides
  }
}
