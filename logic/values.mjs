// Values and links: the checks that every other module runs on untrusted values (plain objects,
// numbers, cleaned text, theme names), the meeting links and hosts Join recognizes, the
// calendar key, and a text's size in bytes.

/** @import { Config } from "./config.mjs" */

// ---------------------------------------------------------------- Values and links

/**
 * The meeting services recognized by default, as (host, name): the narrowest host that covers
 * the service's meeting links. The host list below comes from the first column and the Join
 * button shows the name of a recognized host under one of them.
 */
export var JOIN_SERVICES = [
  ["meet.google.com", "Meet"], ["zoom.us", "Zoom"], ["zoom.com", "Zoom"], ["zoomgov.com", "Zoom"],
  ["teams.microsoft.com", "Teams"], ["teams.live.com", "Teams"], ["teams.microsoft.us", "Teams"],
  ["teams.cloud.microsoft", "Teams"], ["webex.com", "Webex"], ["meet.jit.si", "Jitsi"],
  ["whereby.com", "Whereby"], ["gotomeeting.com", "GoTo"], ["meet.goto.com", "GoTo"],
  ["v.ringcentral.com", "RingCentral"], ["8x8.vc", "8x8"], ["meet.proton.me", "Proton Meet"],
  ["facetime.apple.com", "FaceTime"]
]

/** The hosts recognized when ominous.json has no joinHosts. */
export var DEFAULT_JOIN_HOSTS = JOIN_SERVICES.map(function(e) { return e[0] })

/** The meeting services by name, once each, in JOIN_SERVICES order (`joinServicesRemove`). */
export var JOIN_SERVICE_NAMES = JOIN_SERVICES.map(function(e) { return e[1] })
  .filter(function(n, i, all) { return all.indexOf(n) === i })

/**
 * The three keys that change the Join hosts from the base list `joinHosts`: services removed,
 * hosts added, hosts removed (resolveJoinHosts). The panel saves and resets them together.
 */
export var JOIN_DIFF_KEYS = ["joinServicesRemove", "joinHostsAdd", "joinHostsRemove"]

/** Other meeting hosts, shown commented out in the printed config for the user to enable. */
export var OPTIONAL_JOIN_HOSTS = [
  "meetings.ringcentral.com", "vc.larksuite.com", "vc.feishu.cn", "voovmeeting.com", "cliq.zoho.eu",
  "meeting.zoho.com",
  "call.lifesizecloud.com", "app.livestorm.com", "event.demio.com", "streamyard.com", "riverside.fm",
  "tuple.app", "meet.pumble.com", "join.gong.io", "go.chorus.ai", "doxy.me"
]

/**
 * A cleaned host (trimmed, lower case, no trailing dot): letters, digits and hyphens in at least
 * two dot-separated labels. The config's host lists and the Join button use it.
 */
export var HOST_PATTERN = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/

/**
 * Whether a value is a plain object: an object that is neither null nor an array.
 *
 * @param {*} v Any value.
 * @returns {boolean}
 */
export function isPlainObject(v) {
  return !!v && typeof v === "object" && !Array.isArray(v)
}

/**
 * A number from a config or payload value. null, "" and booleans must not read as 0: a 0
 * tenseSeconds would silently drop the tense phase.
 *
 * @param {*} v Any value.
 * @returns {number} The number, or NaN for anything that is not a number or a numeric string.
 */
export function numberOrNaN(v) {
  return typeof v === "number" || (typeof v === "string" && v.trim() !== "") ? Number(v) : NaN
}

/**
 * One UTF-16 unit as a `\uXXXX` escape, lowercase hex (quoted, displayHost).
 *
 * @param {string} c One character.
 * @returns {string}
 */
export function unicodeEscape(c) { return "\\u" + ("0000" + c.charCodeAt(0).toString(16)).slice(-4) }

/**
 * A value as one short line of text for a log line or a comment: JSON text with every character
 * outside printable ASCII escaped (JSON.stringify leaves line separators and bidi controls
 * raw), cut at 40 characters with "…". It cannot end a `//` comment or forge a log line.
 *
 * @param {*} value A key name or any parsed JSON value.
 * @returns {string}
 */
export function quoted(value) {
  var text = JSON.stringify(value)
  if (text === undefined) text = String(value)
  text = text.replace(/[^\x20-\x7e]/g, unicodeEscape)
  // Cut at 39 characters, but not in the middle of a \uXXXX escape.
  if (text.length <= 40) return text
  var cut = text.slice(0, 39).replace(/\\u[0-9a-f]{0,3}$/, "")
  // An odd run of backslashes at the end is half of a "\\" escape.
  var slashes = (/\\*$/.exec(cut) || [""])[0].length
  return (slashes % 2 ? cut.slice(0, -1) : cut) + "\u2026"
}

/**
 * A closed set's values by name, for QML, which reads no type: `Logic.MODE.playful` is
 * "playful". QML compares with these, never with a string written by hand; a style test checks
 * every name QML reads is in the list.
 *
 * @template {string} T
 * @param {readonly T[]} list A closed set.
 * @returns {Readonly<Record<T, T>>}
 */
export function valuesByName(list) {
  return Object.freeze(list.reduce(function(o, v) { o[v] = v; return o }, /** @type {Record<T, T>} */ ({})))
}

/**
 * Whether an object has a key of its own (not one of its prototype's, such as `constructor`).
 *
 * @param {*} obj The object.
 * @param {string} key The key.
 * @returns {boolean}
 */
export function hasOwn(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key) }

/**
 * Whether two values write the same JSON: lists and objects compared by content, key order
 * included.
 *
 * @param {*} a A value.
 * @param {*} b A value.
 * @returns {boolean}
 */
export function sameJson(a, b) { return JSON.stringify(a) === JSON.stringify(b) }

/**
 * A deep copy of a JSON value: lists and objects copied, so the copy can change alone.
 *
 * @param {*} value A JSON value.
 * @returns {*}
 */
export function clone(value) { return JSON.parse(JSON.stringify(value)) }

/**
 * A number below 100 as two digits: 7 is "07".
 *
 * @param {number} n A whole number from 0 to 99.
 * @returns {string}
 */
export function pad2(n) { return (n < 10 ? "0" : "") + n }

/** A theme name: a plain slug, as the schema of ominous.json writes it (isThemeName). */
export var THEME_NAME_PATTERN = "^[a-z0-9_-]{1,40}$"
export var THEME_NAME_RE = new RegExp(THEME_NAME_PATTERN)

/**
 * Whether a string is a valid theme name. Theme names end up in a file path, so only a plain
 * slug is accepted.
 *
 * @param {*} name The candidate name.
 * @returns {boolean}
 */
export function isThemeName(name) {
  return typeof name === "string" && THEME_NAME_RE.test(name)
}

/**
 * A state file's text parsed, or the value itself when it is already parsed: a text over `max`
 * characters is not parsed (a huge file never blocks the shell's thread), and a text that is
 * not JSON gives null.
 *
 * @param {*} raw The file's text, or an already parsed value; untrusted.
 * @param {number} max The longest text parsed.
 * @returns {*}
 */
export function parseCappedJson(raw, max) {
  if (typeof raw !== "string") return raw
  try { return raw.length <= max ? JSON.parse(raw) : null } catch (e) { return null }
}

/** The longest calendar name or id kept (cleanText): the card, the menu and the `calendars` key. */
export var CALENDAR_TEXT_MAX = 80

/** The longest meeting title or place kept (cleanText). */
export var MEETING_TEXT_MAX = 200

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
export function cleanText(value, max) {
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
export function safeUrl(url) {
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
export function hostOf(s) {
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
export function linkHost(url) {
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
export function displayHost(host) {
  return host.replace(/[^\x21-\x7e]/g, unicodeEscape)
}

/**
 * A text short enough for the Join button or the tooltip: a long one loses its start, since the
 * end of a host is what says whose it is.
 *
 * @param {string} text A host, usually from displayHost.
 * @param {number} max The most characters to keep.
 * @returns {string} The text, or "…" and at most its last `max` characters, never half of an escape.
 */
export function shortHost(text, max) {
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
export function resolveJoinHosts(cfg) {
  var removed = (cfg.joinHostsRemove || []).concat(hostsOfServices(cfg.joinServicesRemove || []))
  /** @type {string[]} */
  var out = []
  ;(cfg.joinHosts || []).concat(cfg.joinHostsAdd || []).forEach(function(h) {
    if (out.indexOf(h) < 0 && (removed.indexOf(h) < 0 || (cfg.joinHostsAdd || []).indexOf(h) >= 0)) out.push(h)
  })
  return out
}

/**
 * The hosts of some services, in JOIN_SERVICES order.
 *
 * @param {string[]} names Service names.
 * @returns {string[]}
 */
export function hostsOfServices(names) {
  return JOIN_SERVICES.filter(function(e) { return names.indexOf(e[1]) >= 0 }).map(function(e) { return e[0] })
}

/**
 * Whether a host belongs to a service of JOIN_SERVICES.
 *
 * @param {string} host A host.
 * @returns {boolean}
 */
export function isServiceHost(host) {
  return JOIN_SERVICES.some(function(e) { return e[0] === host })
}

/**
 * A service's hosts that a list holds, in JOIN_SERVICES order.
 *
 * @param {string} name A service name.
 * @param {string[]} hosts The list, such as the base list of joinHosts.
 * @returns {string[]}
 */
export function serviceHostsIn(name, hosts) {
  return JOIN_SERVICES.filter(function(e) { return e[1] === name && hosts.indexOf(e[0]) >= 0 }).map(function(e) { return e[0] })
}

/**
 * Cleans a list of hosts to recognize: entries trimmed, lower-cased, without a trailing dot, kept
 * only when they are plain host names with at least one dot, no duplicates.
 *
 * @param {*} raw The list from ominous.json or a payload.
 * @returns {{hosts: string[], rejected: *[]}} The valid hosts in their order, and the entries
 *     that are not host names; both empty when raw is not a list.
 */
export function checkHostList(raw) {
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
export function hostList(raw) {
  return checkHostList(raw).hosts
}

/**
 * Whether a host is a listed host or a subdomain of one, at any depth.
 *
 * @param {string} host A host from linkHost.
 * @param {string[]} hosts The recognized hosts.
 * @returns {boolean}
 */
export function hostIn(host, hosts) {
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
export function joinTarget(url, hosts) {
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
export function unknownLinkTip(host) {
  var shown = displayHost(host)
  var lines = ["Link not recognized:", shortHost(shown, 64), "Add it to joinHosts in", "~/.config/omarchy/ominous.json",
               "to make Join the default for it."]
  if (shown !== host) lines.push("It has characters outside plain ASCII", "and may imitate another address.")
  return lines.join("\n")
}

/**
 * How `calendars` holds a calendar name or id, and how a meeting's is compared with it: one
 * cleaned line (cleanText), trimmed and lowercase. The menu, the file and the agenda agree on it.
 *
 * @param {string} name A name or id; untrusted.
 * @returns {string}
 */
export function calendarKey(name) {
  return cleanText(name, CALENDAR_TEXT_MAX).trim().toLowerCase()
}

/** The most calendars the panel offers. */
export var MAX_CALENDARS = 64

/**
 * Whether a text takes more than `max` bytes in UTF-8. A lone surrogate counts as the three
 * bytes of the U+FFFD it is written as.
 *
 * @param {string} text The text.
 * @param {number} max The limit, in bytes.
 * @returns {boolean}
 */
export function utf8Over(text, max) {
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
 * Whether a time is one a Date can hold, after the epoch: a number in (0, 8.64e15]. Only the
 * bound: each caller reads its value its own way first.
 *
 * @param {number} ms A time, epoch milliseconds.
 * @returns {boolean}
 */
export function isDateMs(ms) {
  return ms > 0 && ms <= 8.64e15
}
