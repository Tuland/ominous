// The iCalendar reader, logic/sources/ics.mjs, on made-up calendar texts.
// Node's Intl is the oracle for zone times here: the plugin's logic never uses it.
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { L, cfg } from "./helpers.mjs"

const DAY = 86_400_000
const utc = (y, month, d, h = 0, m = 0) => Date.UTC(y, month - 1, d, h, m)
const local = (y, month, d, h = 0, m = 0) => new Date(y, month - 1, d, h, m).getTime()

/** An instant as its wall clock in a zone, "2026-03-23 10:00". */
const inZone = (timeZone, ms) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone, hourCycle: "h23", year: "numeric",
    month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(ms).map((x) => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`
}

const lines = (list) => list.join("\r\n") + "\r\n"
const calendar = (parts, name = "work@example.com") =>
  lines(["BEGIN:VCALENDAR", "VERSION:2.0", "X-WR-CALNAME:" + name]) + parts.join("") + lines(["END:VCALENDAR"])
let nextUid = 0
const event = (...props) => lines(["BEGIN:VEVENT", ...(props.some((p) => p.startsWith("UID:")) ? [] : ["UID:u" + ++nextUid]),
                                   ...props, "END:VEVENT"])
const observance = (kind, start, from, to, rrule) =>
  lines(["BEGIN:" + kind, "TZOFFSETFROM:" + from, "TZOFFSETTO:" + to, "DTSTART:" + start, "RRULE:" + rrule, "END:" + kind])
const zone = (id, parts) => lines(["BEGIN:VTIMEZONE", "TZID:" + id]) + parts.join("") + lines(["END:VTIMEZONE"])
/** As Google writes a zone. */
const ROME = zone("Europe/Rome", [observance("DAYLIGHT", "19700329T020000", "+0100", "+0200", "FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU"),
                                  observance("STANDARD", "19701025T030000", "+0200", "+0100", "FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU")])
/** As Outlook names and writes one. */
const OUTLOOK = zone("W. Europe Standard Time",
  [observance("STANDARD", "16010101T030000", "+0200", "+0100", "FREQ=YEARLY;INTERVAL=1;BYDAY=-1SU;BYMONTH=10"),
   observance("DAYLIGHT", "16010101T020000", "+0100", "+0200", "FREQ=YEARLY;INTERVAL=1;BYDAY=-1SU;BYMONTH=3")])

const read = (text, nowMs) => {
  const r = L.readIcs(text, nowMs)
  assert.equal(r.error, "")
  return r.calendar
}
const windowOf = (text, fromMs, toMs) => L.icsWindow(read(text, fromMs), fromMs, toMs)
/** The starts in a window, as ISO text in UTC without seconds. */
const starts = (text, fromMs, toMs) =>
  windowOf(text, fromMs, toMs).events.map((e) => new Date(e.startMs).toISOString().slice(0, 16)).sort()

describe("the scan", () => {
  const from = utc(2026, 6, 1), to = utc(2026, 6, 3)
  const simple = event("UID:a", "SUMMARY:Sync", "DTSTART:20260601T100000Z", "DTEND:20260601T103000Z")

  test("folded lines are joined, with CRLF or LF ends", () => {
    const text = calendar([event("SUMMARY:A long", "  title", "\t here", "DTSTART:20260601T100000Z")])
    for (const t of [text, text.replace(/\r\n/g, "\n")])
      assert.equal(windowOf(t, from, to).events[0].title, "A long title here")
  })

  test("a component inside an event is skipped", () => {
    const text = calendar([event("UID:a", "DTSTART:20260601T100000Z", "BEGIN:VALARM", "UID:alarm", "SUMMARY:Alarm",
                                 "DTSTART:20200101T000000Z", "END:VALARM", "SUMMARY:Sync")])
    const [e] = windowOf(text, from, to).events
    assert.deepEqual([e.title, e.eventId, e.startMs], ["Sync", "file:a", utc(2026, 6, 1, 10)])
  })

  test("escaped text is read as written", () => {
    const [e] = windowOf(calendar([event("SUMMARY:a\\, b\\; c\\\\d\\nnext", "LOCATION:Room 1\\, floor 2",
                                         "DTSTART:20260601T100000Z")]), from, to).events
    assert.deepEqual([e.title, e.location], ["a, b; c\\d\nnext", "Room 1, floor 2"])
  })

  test("DESCRIPTION and URL are never kept", () => {
    const scanned = L.icsScan(calendar([event("DESCRIPTION:https://meet.google.com/x", "URL:https://example.com",
                                              "DTSTART:20260601T100000Z")]))
    assert.deepEqual(Object.keys(scanned.events[0].first).sort(), ["DTSTART", "UID"])
  })

  test("a text that is not one complete calendar is unreadable", () => {
    const whole = calendar([simple])
    const bad = ["", "hello", "<html></html>", whole.slice(0, -20), lines(["BEGIN:VEVENT", "END:VEVENT"]),
                 "junk\n" + whole, whole + "junk\n", whole + whole, whole.replace("END:VEVENT", "END:VTODO")]
    for (const text of bad) assert.deepEqual(L.readIcs(text, from), { error: "unreadable" }, text.slice(0, 40))
    assert.equal(L.readIcs("\ufeff" + whole, from).error, "")
  })
})

describe("times", () => {
  test("a weekly 10:00 in a zone stays 10:00 across the changes of offset", () => {
    const text = calendar([ROME, event("DTSTART;TZID=Europe/Rome:20260316T100000", "RRULE:FREQ=WEEKLY")])
    for (const [y, month, d] of [[2026, 3, 16], [2026, 3, 30], [2026, 10, 19], [2026, 10, 26]]) {
      const found = windowOf(text, utc(y, month, d), utc(y, month, d + 1)).events
      assert.deepEqual(found.map((e) => inZone("Europe/Rome", e.startMs)),
                       [`${y}-${String(month).padStart(2, "0")}-${d} 10:00`])
    }
  })

  test("a skipped time moves forward by the gap, a repeated one is the first", () => {
    const at = (start) => starts(calendar([ROME, event("DTSTART;TZID=Europe/Rome:" + start)]), utc(2026, 1, 1), utc(2027, 1, 1))
    assert.deepEqual(at("20260329T023000"), ["2026-03-29T01:30"])   // 03:30 in summer time
    assert.deepEqual(at("20261025T023000"), ["2026-10-25T00:30"])   // the first 02:30
  })

  test("an Outlook zone name defined in the file is read", () => {
    const found = windowOf(calendar([OUTLOOK, event("DTSTART;TZID=\"W. Europe Standard Time\":20260601T150000")]),
                           utc(2026, 6, 1), utc(2026, 6, 2)).events
    assert.equal(inZone("Europe/Berlin", found[0].startMs), "2026-06-01 15:00")
  })

  test("a zone the file does not define is not read, and counted", () => {
    const w = windowOf(calendar([ROME, event("DTSTART;TZID=Mars/Olympus:20260601T100000"),
                                 event("DTSTART:20260601T100000Z")]), utc(2026, 6, 1), utc(2026, 6, 2))
    assert.deepEqual([w.events.length, w.unread, w.complete], [1, 1, true])
  })

  test("a time with no zone is local, a date alone is all-day", () => {
    const w = windowOf(calendar([event("SUMMARY:t", "DTSTART:20260601T090000"),
                                 event("SUMMARY:d", "DTSTART;VALUE=DATE:20260601")]), local(2026, 6, 1), local(2026, 6, 2))
    const by = Object.fromEntries(w.events.map((e) => [e.title, e]))
    assert.deepEqual([by.t.startMs, by.t.allDay], [local(2026, 6, 1, 9), false])
    assert.deepEqual([by.d.startMs, by.d.endMs, by.d.allDay], [local(2026, 6, 1), local(2026, 6, 2), true])
  })

  test("the end is DTEND, else DURATION; with neither, a date lasts a day and a time has no length", () => {
    const end = (...props) => {
      const [e] = windowOf(calendar([event(...props)]), local(2026, 6, 1), local(2026, 6, 3)).events
      return e.endMs - e.startMs
    }
    assert.equal(end("DTSTART:20260601T100000Z", "DURATION:PT1H30M"), 90 * 60_000)
    assert.equal(end("DTSTART:20260601T100000Z", "DURATION:P1DT1S"), DAY + 1000)
    assert.equal(end("DTSTART:20260601T100000Z", "DURATION:-PT1H"), 0)
    assert.equal(end("DTSTART:20260601T100000Z"), 0)
    assert.equal(end("DTSTART;VALUE=DATE:20260602"), DAY)
    assert.equal(end("DTSTART;VALUE=DATE:20260601", "DTEND;VALUE=DATE:20260603"), 2 * DAY)
  })

  test("a meeting that has not ended is in the window, one that has is not", () => {
    const text = calendar([event("SUMMARY:long", "DTSTART:20260601T080000Z", "DTEND:20260601T120000Z"),
                           event("SUMMARY:over", "DTSTART:20260601T080000Z", "DTEND:20260601T090000Z"),
                           event("SUMMARY:far", "DTSTART:20260604T080000Z")])
    assert.deepEqual(windowOf(text, utc(2026, 6, 1, 10), utc(2026, 6, 3, 10)).events.map((e) => e.title), ["long"])
  })
})

describe("recurrences", () => {
  const series = (start, rule, ...more) => calendar([ROME, event("DTSTART:" + start, "RRULE:" + rule, ...more)])
  const year = (y) => [utc(y, 1, 1), utc(y + 1, 1, 1)]
  const dates = (text, fromMs, toMs) => starts(text, fromMs, toMs).map((s) => s.slice(0, 10))

  test("COUNT ends the series at its last occurrence", () => {
    assert.deepEqual(dates(series("20260601T100000Z", "FREQ=WEEKLY;COUNT=3"), ...year(2026)),
                     ["2026-06-01", "2026-06-08", "2026-06-15"])
  })

  test("UNTIL, in UTC, as a date, and in the start's zone", () => {
    assert.deepEqual(dates(series("20260601T100000Z", "FREQ=DAILY;UNTIL=20260602T100000Z"), ...year(2026)),
                     ["2026-06-01", "2026-06-02"])
    assert.deepEqual(dates(series("20260601T100000Z", "FREQ=DAILY;UNTIL=20260603"), ...year(2026)),
                     ["2026-06-01", "2026-06-02", "2026-06-03"])
    const zoned = calendar([ROME, event("DTSTART;TZID=Europe/Rome:20260601T100000", "RRULE:FREQ=DAILY;UNTIL=20260602T095959")])
    assert.deepEqual(dates(zoned, ...year(2026)), ["2026-06-01"])
  })

  test("INTERVAL, BYDAY with a place, BYMONTHDAY, BYMONTH", () => {
    assert.deepEqual(dates(series("20260601T100000Z", "FREQ=WEEKLY;INTERVAL=2"), utc(2026, 6, 1), utc(2026, 7, 1)),
                     ["2026-06-01", "2026-06-15", "2026-06-29"])
    assert.deepEqual(dates(series("20260130T100000Z", "FREQ=MONTHLY;BYDAY=-1FR"), utc(2026, 6, 1), utc(2026, 8, 1)),
                     ["2026-06-26", "2026-07-31"])
    assert.deepEqual(dates(series("20260101T100000Z", "FREQ=MONTHLY;BYMONTHDAY=-1,15"), utc(2026, 2, 1), utc(2026, 3, 1)),
                     ["2026-02-15", "2026-02-28"])
    assert.deepEqual(dates(series("20260110T100000Z", "FREQ=YEARLY;BYMONTH=1,7"), ...year(2027)),
                     ["2027-01-10", "2027-07-10"])
    assert.deepEqual(dates(series("20260105T100000Z", "FREQ=DAILY;BYDAY=MO,FR"), utc(2026, 6, 1), utc(2026, 6, 8)),
                     ["2026-06-01", "2026-06-05"])
  })

  test("BYSETPOS picks from the period's days; a position out of range gives nothing", () => {
    assert.deepEqual(dates(series("20260130T100000Z", "FREQ=MONTHLY;BYDAY=MO,TU,WE,TH,FR;BYSETPOS=-1"),
                           utc(2026, 5, 1), utc(2026, 7, 1)), ["2026-05-29", "2026-06-30"])
    assert.deepEqual(dates(series("20260105T100000Z", "FREQ=MONTHLY;BYDAY=MO;BYSETPOS=1,6"), utc(2026, 6, 1), utc(2026, 7, 1)),
                     ["2026-06-01"])
  })

  // RFC 5545's own example of WKST changing the result.
  test("WKST moves the weeks of an every-other-week rule", () => {
    const rule = (wkst) => series("19970805T090000Z", "FREQ=WEEKLY;INTERVAL=2;COUNT=4;BYDAY=TU,SU;WKST=" + wkst)
    assert.deepEqual(dates(rule("MO"), utc(1997, 8, 1), utc(1997, 10, 1)),
                     ["1997-08-05", "1997-08-10", "1997-08-19", "1997-08-24"])
    assert.deepEqual(dates(rule("SU"), utc(1997, 8, 1), utc(1997, 10, 1)),
                     ["1997-08-05", "1997-08-17", "1997-08-19", "1997-08-31"])
  })

  test("EXDATE, with a zone, without one, and as a date", () => {
    const zoned = calendar([ROME, event("DTSTART;TZID=Europe/Rome:20260601T100000", "RRULE:FREQ=DAILY;COUNT=5",
                                        "EXDATE;TZID=Europe/Rome:20260602T100000", "EXDATE:20260603T100000,20260604T080000Z",
                                        "EXDATE;VALUE=DATE:20260605")])
    assert.deepEqual(dates(zoned, ...year(2026)), ["2026-06-01"])
  })

  test("a changed occurrence replaces the one it names, moved into or out of the window", () => {
    const text = calendar([
      event("UID:s", "SUMMARY:every", "DTSTART:20260601T100000Z", "RRULE:FREQ=WEEKLY"),
      event("UID:s", "SUMMARY:moved in", "RECURRENCE-ID:20260615T100000Z", "DTSTART:20260609T110000Z"),
      event("UID:s", "SUMMARY:moved out", "RECURRENCE-ID:20260608T100000Z", "DTSTART:20260620T110000Z")])
    const found = windowOf(text, utc(2026, 6, 8), utc(2026, 6, 10)).events
    assert.deepEqual(found.map((e) => [e.title, e.eventId, e.startMs, e.recurring]),
                     [["moved in", "file:s/" + utc(2026, 6, 15, 10), utc(2026, 6, 9, 11), true]])
  })

  test("the walk starts beside the window: day 31 every other month, and 29 February", () => {
    const monthly = series("20140131T100000Z", "FREQ=MONTHLY;INTERVAL=2")
    assert.deepEqual(dates(monthly, utc(2026, 7, 1), utc(2027, 2, 1)), ["2026-07-31", "2027-01-31"])
    const leap = series("20160229T100000Z", "FREQ=YEARLY")
    assert.deepEqual(dates(leap, utc(2027, 1, 1), utc(2029, 1, 1)), ["2028-02-29"])
    // A daily series from long ago reaches today within the steps bound.
    assert.deepEqual(dates(series("19900101T100000Z", "FREQ=DAILY"), utc(2026, 6, 1), utc(2026, 6, 2)), ["2026-06-01"])
    assert.deepEqual(dates(series("19900101T100000Z", "FREQ=WEEKLY;BYDAY=SU,MO"), utc(2026, 6, 7), utc(2026, 6, 9)),
                     ["2026-06-07", "2026-06-08"])
  })

  test("a series the reader does not walk is counted, its changed occurrences with it", () => {
    const changed = event("UID:s", "RECURRENCE-ID:20260608T100000Z", "DTSTART:20260601T120000Z")
    for (const [rule, more] of [["FREQ=HOURLY", []], ["FREQ=WEEKLY;BYHOUR=9", []], ["FREQ=YEARLY;BYDAY=20MO", []],
                                ["FREQ=WEEKLY;BYDAY=1MO", []], ["FREQ=DAILY;COUNT=0", []],
                                ["FREQ=WEEKLY", ["RDATE:20260603T100000Z"]]]) {
      const master = event("UID:s", "DTSTART:20260601T100000Z", "RRULE:" + rule, ...more)
      for (const parts of [[master, changed], [changed, master]]) {
        const w = windowOf(calendar(parts), utc(2026, 6, 1), utc(2026, 6, 3))
        assert.deepEqual([w.events.length, w.unread], [0, 1], rule + String(more))
      }
    }
    const following = event("UID:s", "RECURRENCE-ID;RANGE=THISANDFUTURE:20260608T100000Z", "DTSTART:20260608T120000Z")
    const master = event("UID:s", "DTSTART:20260601T100000Z", "RRULE:FREQ=WEEKLY")
    const w = windowOf(calendar([master, following]), utc(2026, 6, 1), utc(2026, 6, 10))
    assert.deepEqual([w.events.length, w.unread], [0, 1])
  })

  test("an event with no UID or start is counted", () => {
    const text = calendar([lines(["BEGIN:VEVENT", "DTSTART:20260601T100000Z", "END:VEVENT"]), event("SUMMARY:x"),
                           event("DTSTART:yesterday")])
    assert.equal(windowOf(text, utc(2026, 6, 1), utc(2026, 6, 2)).unread, 3)
  })

  const other = event("SUMMARY:other", "DTSTART:20260601T100000Z")

  test("a COUNT past the steps bound is not read, the other events are", () => {
    const text = calendar([event("DTSTART:19860101T100000Z", "RRULE:FREQ=DAILY;COUNT=20000"), other])
    const w = windowOf(text, utc(2026, 6, 1), utc(2026, 6, 2))
    assert.deepEqual([w.events.map((e) => e.title), w.unread, w.complete], [["other"], 1, true])
  })

  test("a read stops walking past the total steps bound", () => {
    const each = 9900, fits = Math.floor(L.ICS_MAX_TOTAL_STEPS / each)
    const long = Array.from({ length: fits + 2 }, () => event("DTSTART:20000101T100000Z", "RRULE:FREQ=DAILY;COUNT=" + each))
    const w = windowOf(calendar([...long, other]), utc(2026, 6, 1), utc(2026, 6, 2))
    assert.deepEqual([w.unread, w.events.filter((e) => e.title === "other").length], [2, 1])
    assert.equal(w.events.length, fits + 1)
  })

  // A rule that never gives a day walks to its bound at every poll.
  test("a poll stops at the steps bounds, and says the window is incomplete", () => {
    const never = () => event("DTSTART:20250101T100000Z", "RRULE:FREQ=YEARLY;BYMONTH=2;BYMONTHDAY=30")
    const good = event("SUMMARY:first", "DTSTART:20260601T100000Z", "RRULE:FREQ=DAILY")
    const one = windowOf(calendar([good, never()]), utc(2026, 6, 1), utc(2026, 6, 2))
    assert.deepEqual([one.events.map((e) => e.title), one.unread, one.complete], [["first"], 1, false])
    const many = Array.from({ length: L.ICS_MAX_TOTAL_STEPS / L.ICS_MAX_STEPS }, never)
    const all = windowOf(calendar([good, ...many, good.replace("first", "late").replace(/UID:u\d+/, "UID:late")]),
                         utc(2026, 6, 1), utc(2026, 6, 2))
    assert.deepEqual([all.events.map((e) => e.title), all.complete], [["first"], false])
    assert.equal(all.unread, many.length + 1)
  })
})

describe("event fields", () => {
  const from = utc(2026, 6, 1), to = utc(2026, 6, 2)
  const one = (props, name) => windowOf(calendar([event("DTSTART:20260601T100000Z", ...props)], name), from, to).events[0]
  const attendee = (answer, who = "work@example.com") => `ATTENDEE;CN=Work;PARTSTAT=${answer}:mailto:${who}`

  test("the link is the first link property the event holds, with no fallback", () => {
    assert.deepEqual(L.LINK_PROPERTIES, ["X-GOOGLE-CONFERENCE", "X-MICROSOFT-SKYPETEAMSMEETINGURL", "CONFERENCE"])
    const all = ["CONFERENCE;VALUE=URI:https://c.example.com/1",
                 "X-MICROSOFT-SKYPETEAMSMEETINGURL:https://teams.microsoft.com/l/x",
                 "X-GOOGLE-CONFERENCE:https://meet.google.com/abc-defg-hij"]
    assert.equal(one(all).conference, "https://meet.google.com/abc-defg-hij")
    assert.equal(one(all.slice(0, 2)).conference, "https://teams.microsoft.com/l/x")
    assert.equal(one(all.slice(0, 1)).conference, "https://c.example.com/1")
    assert.equal(one(["LOCATION:https://meet.google.com/x", "DESCRIPTION:https://meet.google.com/x"]).conference, "")
    const bad = one(["X-GOOGLE-CONFERENCE:http://example.com/call", "CONFERENCE:https://c.example.com/1"])
    assert.equal(L.eventPayload({ ...bad, source: "calendarFile" }).url, "")
  })

  test("the owner is the attendee named like the calendar, whatever the case", () => {
    const answers = [["ACCEPTED", "accepted"], ["DECLINED", "declined"], ["TENTATIVE", "tentative"],
                     ["NEEDS-ACTION", "needsAction"], ["DELEGATED", "needsAction"], ["constructor", "needsAction"]]
    for (const [partstat, response] of answers)
      assert.equal(one([attendee("ACCEPTED", "other@example.com"), attendee(partstat)], "Work@Example.com").response,
                   response, partstat)
    assert.equal(one([]).response, "needsAction")
    assert.equal(one([attendee("DECLINED")]).calendar, "work@example.com")
    assert.equal(L.alertRefusal({ ...one([attendee("DECLINED")]), source: "calendarFile" }, cfg), "declined")
  })

  test("organized by the owner when ORGANIZER is the owner", () => {
    assert.equal(one(["ORGANIZER;CN=Work:MAILTO:Work@Example.com"]).organizer, true)
    assert.equal(one(["ORGANIZER:mailto:boss@example.com"]).organizer, false)
  })

  test("a calendar name that is not an address has no owner", () => {
    for (const name of ["My calendar", "a@b@c", "work @example.com", ""]) {
      const e = one([attendee("DECLINED", name), "ORGANIZER:mailto:" + name], name)
      assert.deepEqual([e.response, e.organizer, e.calendar], ["needsAction", false, name.trim()], name)
    }
  })

  test("STATUS:CANCELLED cancels, a single occurrence or the whole series", () => {
    assert.equal(one([]).cancelled, false)
    assert.equal(one(["STATUS:CONFIRMED"]).cancelled, false)
    assert.equal(one(["STATUS:CANCELLED"]).cancelled, true)
    assert.equal(one(["RRULE:FREQ=DAILY", "STATUS:CANCELLED"]).cancelled, true)
  })

  test("a RECURRENCE-ID that lists dates excludes none: it is one date", () => {
    const series = event("UID:l", "DTSTART:20260601T100000Z", "RRULE:FREQ=DAILY")
    const listed = event("UID:l", "RECURRENCE-ID:20260602T100000Z,20260603T100000Z", "DTSTART:20260602T110000Z")
    const w = windowOf(calendar([series, listed]), utc(2026, 6, 2), utc(2026, 6, 4))
    assert.deepEqual([w.events.length, w.unread], [2, 1])
  })

  test("a cancelled series takes an occurrence moved before with it, whichever comes first", () => {
    const series = event("UID:s", "DTSTART:20260601T100000Z", "RRULE:FREQ=DAILY", "STATUS:CANCELLED")
    const moved = event("UID:s", "RECURRENCE-ID:20260602T100000Z", "DTSTART:20260602T110000Z")
    for (const parts of [[series, moved], [moved, series]]) {
      const w = windowOf(calendar(parts), utc(2026, 6, 2), utc(2026, 6, 3))
      assert.deepEqual(w.events.map((e) => e.cancelled), [true])
    }
  })

  test("a duration past ICS_MAX_LENGTH_MS reads as none", () => {
    for (const weeks of ["9".repeat(20), "9".repeat(400)]) {
      const e = one(["DURATION:P" + weeks + "W"])
      assert.equal(e.endMs, e.startMs)
    }
  })

  test("ids: a single event's is its UID, an occurrence's adds its original start", () => {
    const at = utc(2026, 6, 1, 10)
    assert.equal(one(["UID:one"]).eventId, "file:one")
    // A moved single event keeps its id, so its card follows it as moved.
    assert.equal(windowOf(calendar([event("UID:one", "DTSTART:20260601T150000Z")]), from, to).events[0].eventId, "file:one")
    assert.equal(one(["UID:s/1", "RRULE:FREQ=DAILY"]).eventId, "file:s/1/" + at)
    assert.equal(one(["UID:s", "RECURRENCE-ID:20260531T100000Z"]).eventId, "file:s/" + utc(2026, 5, 31, 10))
  })

  test("what ended long before the read is dropped", () => {
    const text = calendar([event("DTSTART:20200101T100000Z"), event("DTSTART:20200101T100000Z", "RRULE:FREQ=DAILY;COUNT=3"),
                           event("DTSTART:20200101T100000Z", "RRULE:FREQ=DAILY;UNTIL=20200201"),
                           event("DTSTART:20200101T100000Z", "RRULE:FREQ=DAILY")])
    assert.equal(read(text, from).items.length, 1)
  })
})

describe("the bounds against a hostile file", () => {
  const from = utc(2026, 6, 1), to = utc(2026, 6, 2)

  test("a step is a day a period looks at, so a wide rule walks fewer periods", () => {
    const cost = (rule) => L.icsPeriodCost(L.icsRule(rule))
    assert.deepEqual(["FREQ=DAILY", "FREQ=WEEKLY;BYDAY=MO,TU", "FREQ=MONTHLY", "FREQ=MONTHLY;BYDAY=2TU",
                      "FREQ=MONTHLY;BYMONTHDAY=1,15", "FREQ=YEARLY", "FREQ=YEARLY;BYMONTHDAY=1,2"].map(cost),
                     [1, 2, 1, 31, 2, 1, 24])
    const wide = event("DTSTART:19000101T100000Z", "RRULE:FREQ=YEARLY;BYMONTHDAY=1,2;COUNT=900000")
    assert.equal(windowOf(calendar([wide]), from, to).unread, 1)
  })

  test("a window gives at most ICS_MAX_EVENTS occurrences, and says it is incomplete", () => {
    const endless = () => event("DTSTART:20200101T100000Z", "DURATION:P5000D", "RRULE:FREQ=DAILY")
    const w = windowOf(calendar(Array.from({ length: 12 }, endless)), from, to)
    assert.ok(w.events.length <= L.ICS_MAX_EVENTS, String(w.events.length))
    assert.deepEqual([w.complete, w.unread > 0], [false, true])
  })

  test("a rule part with more than ICS_MAX_LIST values skips the series", () => {
    const days = (n) => Array.from({ length: n }, (_, i) => 1 + i % 28).join(",")
    const unread = (n) => read(calendar([event("DTSTART:20260601T100000Z", "RRULE:FREQ=MONTHLY;BYMONTHDAY=" + days(n))]), from).unread
    assert.deepEqual([unread(L.ICS_MAX_LIST), unread(L.ICS_MAX_LIST + 1)], [0, 1])
  })

  test("zones past ICS_MAX_ZONE_CHANGES are not read", () => {
    const dates = Array.from({ length: L.ICS_MAX_ZONE_CHANGES }, () => "19700101T000000").join(",")
    const big = zone("Big", [lines(["BEGIN:STANDARD", "TZOFFSETFROM:+0100", "TZOFFSETTO:+0100",
                                    "DTSTART:19700101T000000", "RDATE:" + dates, "END:STANDARD"])])
    const at = (id) => event("DTSTART;TZID=" + id + ":20260601T100000")
    const w = windowOf(calendar([ROME, big, at("Europe/Rome"), at("Big")]), from, to)
    assert.deepEqual([w.events.length, w.unread], [1, 1])
  })

  test("a time far from today is read with the nearest year's offsets", () => {
    const series = calendar([ROME, event("DTSTART;TZID=Europe/Rome:19000601T100000", "RRULE:FREQ=YEARLY")])
    assert.equal(inZone("Europe/Rome", windowOf(series, from, to).events[0].startMs), "2026-06-01 10:00")
  })
})

describe("the bound on events", () => {
  test("ICS_MAX_EXCLUSIONS excluded dates are read, one more refuses the file", () => {
    const dates = (n) => calendar([event("DTSTART:20260601T100000Z", "RRULE:FREQ=DAILY",
      "EXDATE:" + Array.from({ length: n - 1 }, () => "20260101T100000Z").join(","), "EXDATE:20260101T100000Z")])
    assert.equal(L.readIcs(dates(L.ICS_MAX_EXCLUSIONS), 0).error, "")
    assert.deepEqual(L.readIcs(dates(L.ICS_MAX_EXCLUSIONS + 1), 0), { error: "tooLarge" })
  })


  test("ICS_MAX_EVENTS events are read, one more refuses the file", () => {
    const many = (n) => calendar(Array.from({ length: n }, () => event("DTSTART:20260601T100000Z")))
    assert.equal(L.readIcs(many(L.ICS_MAX_EVENTS), 0).error, "")
    assert.deepEqual(L.readIcs(many(L.ICS_MAX_EVENTS + 1), 0), { error: "tooLarge" })
  })
})
