// OmaCal as a meeting source: the commands that run it within fixed bounds, and reading what
// `omacal agenda --json` prints.

import { utf8Over } from "../values.mjs"
/** @import { AgendaError, AgendaEvent, RuleAnswer } from "../agenda.mjs" */

/**
 * OmaCal as a meeting source, and its answer to each rule of ALERT_RULES: "notImplemented" for a
 * fact its agenda does not give (it leaves cancelled meetings out).
 *
 * @type {{name: "omacal", rules: Record<string, RuleAnswer>}}
 */
export var OMACAL_SOURCE = {
  name: "omacal",
  rules: { cancelled: "notImplemented", declined: "applies", quiet: "applies", allDay: "applies", badStart: "applies",
           noLink: "applies", calendar: "applies" }
}

// The most of OmaCal's output one agenda refresh accepts. The command reads one byte more, so a
// cut output is always over the limit and the shell never holds more than that.
export var AGENDA_MAX_BYTES = 1048576
// OmaCal builds the agenda from subscribed calendars whose publishers are untrusted, so a
// hostile feed could make it grow without end or never finish. Its private writable memory
// (heap and private anonymous mappings, not shared ones; `ulimit -d`, in KiB) and its wall clock
// are bounded.
export var AGENDA_DATA_LIMIT_KIB = 524288
// Seconds before the read gets SIGTERM, and seconds after that before SIGKILL: 35 s at most,
// under the 60 s poll, so a hung OmaCal does not block the next read while the signals can take
// effect.
export var AGENDA_TIMEOUT_SECONDS = 30
export var AGENDA_KILL_AFTER_SECONDS = 5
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
export var AGENDA_COMMAND = boundedCommand(omacalScript("agenda --days 2 --json", AGENDA_MAX_BYTES), [],
                                           AGENDA_TIMEOUT_SECONDS)

/**
 * The argument list that runs one bash script within the agenda's bounds (AGENDA_COMMAND's
 * comment): `timeout` outermost with the 5 s kill, the memory limit and the TERM trap, around a
 * script of fixed words. Outside data reaches the script only as its arguments, never as text of
 * it.
 *
 * @param {string} script The script: fixed words, never outside data.
 * @param {string[]} args Its `$0` and the arguments after it; [] when the script reads none.
 * @param {number} timeoutSeconds The deadline.
 * @returns {string[]}
 */
export function boundedCommand(script, args, timeoutSeconds) {
  return ["timeout", "-k", String(AGENDA_KILL_AFTER_SECONDS), String(timeoutSeconds),
          "bash", "-c", "set -e -o pipefail; ulimit -d " + AGENDA_DATA_LIMIT_KIB +
          "; trap 'wait; exit 143' TERM; " + script].concat(args)
}

/**
 * The script of one OmaCal command: its output cut at `maxBytes` and one byte more, which marks
 * it as cut.
 *
 * @param {string} args OmaCal's arguments: fixed words, never outside data.
 * @param {number} maxBytes The most bytes read.
 * @returns {string}
 */
export function omacalScript(args, maxBytes) {
  return "omacal " + args + " | head -c " + (maxBytes + 1)
}

/**
 * What an agenda refresh yields, from the command's output and exit code. The size is checked
 * first: a cut output usually makes the command exit with 141 (SIGPIPE), but not everywhere. A
 * UTF-8 sequence cut by the limit is read as U+FFFD, three bytes, so a cut output always counts
 * as over the limit. Exit 124 is `timeout` stopping the read at the deadline and 127 is bash
 * finding no `omacal`; the kill 5 s later (9: Quickshell reports a process killed by a signal
 * with its number) and an OOM kill are any other exit. On any error the previous events stay in
 * use. Each event read says it comes from OmaCal (`source`).
 *
 * @param {AgendaEvent[]} previous The events in use before this refresh.
 * @param {string} text What the command printed.
 * @param {number} exitCode Its exit code.
 * @returns {{events: AgendaEvent[], error: (AgendaError | ""), exitCode?: number}} error is "" on
 *     success; exitCode is set for "exited".
 */
export function readAgenda(previous, text, exitCode) {
  text = String(text || "")
  if (utf8Over(text, AGENDA_MAX_BYTES)) return { events: previous, error: "tooLarge" }
  if (exitCode === 124) return { events: previous, error: "timedOut" }
  if (exitCode === 127) return { events: previous, error: "notFound" }
  if (exitCode !== 0) return { events: previous, error: "exited", exitCode: exitCode }
  try {
    var parsed = JSON.parse(text)
    var events = parsed && Array.isArray(parsed.data) ? parsed.data : []
    // Parsed here, so the objects are this function's own.
    events.forEach(function(/** @type {*} */ ev) { if (ev && typeof ev === "object") ev.source = OMACAL_SOURCE.name })
    return { events: events, error: "" }
  } catch (e) {
    return { events: previous, error: "unreadable" }
  }
}
