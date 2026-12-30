// The calendar file as a source, logic/sources/calendar-file.mjs: the command on real files, and
// what each read gives.
import { execFileSync, spawnSync } from "node:child_process"
import { chmodSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import assert from "node:assert/strict"
import { after, describe, test } from "node:test"
import { L, now, plain } from "./helpers.mjs"

const dir = mkdtempSync(join(tmpdir(), "ominous-calendar-file-"))
after(() => rmSync(dir, { recursive: true, force: true }))

const at = (name) => join(dir, name)
const file = (name, text) => { writeFileSync(at(name), text); return at(name) }
const run = (path, stamp = "", cmd = L.calendarFileCommand(path, stamp)) => {
  const r = spawnSync(cmd[0], cmd.slice(1), { maxBuffer: 16 << 20 })
  return { text: r.stdout.toString(), code: r.status }
}
const read = (path, previous = L.NO_CALENDAR_FILE) => {
  const r = run(path, previous.stamp)
  return L.readCalendarFile(previous, r.text, r.code, now)
}
const START = new Date(now + 60_000).toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z"
const calendar = (summary = "Sync") => "BEGIN:VCALENDAR\r\nX-WR-CALNAME:Work@Example.com\r\nBEGIN:VEVENT\r\nUID:a\r\nSUMMARY:" +
  summary + "\r\nDTSTART:" + START + "\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n"
/** A calendar of exactly `bytes` bytes, padded by one long description of `fill`. */
const padded = (bytes, fill = "x") => {
  const [head, tail] = ["BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nUID:a\r\nDTSTART:" + START + "\r\nDESCRIPTION:",
                        "\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n"]
  const room = bytes - Buffer.byteLength(head + tail)
  return head + fill.repeat(Math.floor(room / Buffer.byteLength(fill))) + "x".repeat(room % Buffer.byteLength(fill)) + tail
}

describe("the calendar file's command", () => {
  test("is the agenda's bounds around a fixed script, with the path and the stamp as arguments", () => {
    const cmd = L.calendarFileCommand("/home/u/.config/omarchy/ominous.ics", "1.5 2 3")
    assert.deepEqual(plain(cmd), ["timeout", "-k", "5", "30", "bash", "-c",
      "set -e -o pipefail; ulimit -d 524288; trap 'wait; exit 143' TERM; [ -e \"$1\" ] || exit 3\n" +
      "s=$(LC_ALL=C stat -L -c '%.9Y %s %i' -- \"$1\")\nprintf '%s\\n' \"$s\"\n[ \"$s\" = \"$2\" ] && exit 0\nhead -c 8388609 -- \"$1\"",
      "ominous-calendar-file", "/home/u/.config/omarchy/ominous.ics", "1.5 2 3"])
    const service = readFileSync(new URL("../Service.qml", import.meta.url), "utf8")
    assert.match(service, /^\s*command: Logic\.calendarFileCommand\(root\.calendarFilePath, root\.calendarFile\.stamp\)$/m)
    assert.equal(L.CALENDAR_FILE_PATH, ".config/omarchy/ominous.ics")
  })

  test("a file of exactly 8 MiB is read, one byte more is too large", () => {
    const exact = read(file("exact.ics", padded(L.CALENDAR_FILE_MAX_BYTES)))
    assert.deepEqual([exact.error, exact.calendar.items.length], ["", 1])
    const over = read(file("over.ics", padded(L.CALENDAR_FILE_MAX_BYTES + 1)))
    assert.deepEqual([over.error, over.calendar], ["tooLarge", null])
  })

  test("the limit counts bytes, not characters", () => {
    const text = padded(L.CALENDAR_FILE_MAX_BYTES + 2, "é")
    assert.ok(text.length < L.CALENDAR_FILE_MAX_BYTES)
    assert.equal(read(file("accents.ics", text)).error, "tooLarge")
  })

  test("a missing file, a file through a link, and one that cannot be read", () => {
    assert.deepEqual(plain(read(at("none.ics"))), { error: "missing", present: false, stamp: "", changedMs: 0, calendar: null })
    symlinkSync(file("target.ics", calendar()), at("link.ics"))
    assert.equal(read(at("link.ics")).error, "")
    const locked = file("locked.ics", calendar())
    chmodSync(locked, 0)
    // Root reads any file.
    if (process.getuid() !== 0) assert.deepEqual([read(locked).error, read(locked).present, read(locked).stamp], ["unreadable", true, ""])
  })

  test("an unchanged file is not read again; a new one of the same size and time is", () => {
    const path = file("same.ics", calendar("One1"))
    const first = read(path)
    const again = run(path, first.stamp)
    assert.deepEqual([again.text, again.code], [first.stamp + "\n", 0])
    assert.equal(L.readCalendarFile(first, again.text, again.code, now), first)
    const { atime, mtime } = statSync(path)
    const copy = file("copy.ics", calendar("Two2"))
    utimesSync(copy, atime, mtime)
    renameSync(copy, path)
    const next = read(path, first)
    assert.equal(next.calendar.items[0].fields.title, "Two2")
    assert.ok(first.changedMs > 0)
  })

  test("where the system writes decimals with a comma, the file is read and an unchanged one is not read again", (t) => {
    const withLocale = (l) => ({ ...process.env, LC_ALL: l })
    const comma = execFileSync("locale", ["-a"], { encoding: "utf8" }).split("\n").filter(Boolean)
      .find((l) => execFileSync("locale", ["decimal_point"], { env: withLocale(l), encoding: "utf8" }).trim() === ",")
    if (!comma) return t.skip("no installed locale writes decimals with a comma")
    const path = file("comma.ics", calendar())
    const readThere = (previous) => {
      const [program, ...args] = L.calendarFileCommand(path, previous.stamp)
      const r = spawnSync(program, args, { env: withLocale(comma), encoding: "utf8" })
      return L.readCalendarFile(previous, r.stdout, r.status, now)
    }
    const first = readThere(L.NO_CALENDAR_FILE)
    assert.deepEqual([first.error, first.stamp], ["", read(path).stamp], comma)
    assert.equal(readThere(first), first)
  })

  test("a named pipe nothing writes is stopped by the timeout", () => {
    execFileSync("mkfifo", [at("pipe.ics")])
    const cmd = [...L.calendarFileCommand(at("pipe.ics"), "")]
    cmd[3] = "1"
    const r = run(at("pipe.ics"), "", cmd)
    assert.equal(r.code, 124)
    assert.equal(L.readCalendarFile(L.NO_CALENDAR_FILE, r.text, r.code, now).error, "timedOut")
  })
})

describe("what a read gives", () => {
  const good = L.readCalendarFile(L.NO_CALENDAR_FILE, "1.000000000 10 7\n" + calendar(), 0, now)

  test("a change time no Date holds reads as none", () => {
    const read = L.readCalendarFile(L.NO_CALENDAR_FILE, "99999999999999.000000000 10 7\n" + calendar(), 0, now)
    assert.deepEqual([read.error, read.changedMs], ["", 0])
  })

  test("a calendar, when the file last changed, and its one calendar for the panel", () => {
    assert.deepEqual([good.error, good.present, good.stamp, good.changedMs], ["", true, "1.000000000 10 7", 1000])
    assert.deepEqual(plain(L.calendarFileCalendars(good)), [{ name: "Work@Example.com", value: "work@example.com" }])
    assert.deepEqual(plain(L.calendarFileCalendars(L.NO_CALENDAR_FILE)), [])
  })

  test("a refused newer file and a failed run keep the calendar read before", () => {
    for (const [text, code, error] of [["2.0 11 7\njunk", 0, "unreadable"], ["2.0 11 7\n" + calendar().slice(0, 40), 0, "unreadable"],
                                       ["not a stamp\n", 0, "unreadable"], ["", 1, "unreadable"], ["", 124, "timedOut"], ["", 9, "timedOut"]]) {
      const next = L.readCalendarFile(good, text, code, now)
      assert.deepEqual([next.error, next.present, next.calendar === good.calendar], [error, true, true], text + code)
    }
    // A failed run forgets the stamp, so the next read takes the text again.
    assert.equal(L.readCalendarFile(good, "", 1, now).stamp, "")
  })

  test("its meetings in a window say they come from the file", () => {
    const w = L.calendarFileWindow(good, now, now + 3_600_000)
    assert.deepEqual([w.events.map((e) => [e.source, e.title, e.calendar]), w.complete], [[["calendarFile", "Sync", "Work@Example.com"]], true])
    assert.deepEqual(plain(L.calendarFileWindow(L.NO_CALENDAR_FILE, now, now + 1)), { events: [], unread: 0, complete: true })
  })
})
