// Every text a person reads on the card and in the bar panel, in English, by key, and text(),
// which gives one with its values in place. The replies of the terminal commands are English in
// every language: they are in terminal.mjs.

import { hasOwn } from "../logic/values.mjs"

/**
 * The texts by key: `ui.card.*` on the card, `ui.panel.*` in the bar panel. A text is a whole
 * sentence or label, with `%1`, `%2` where its values go, never a piece to join to another. One
 * that counts has two forms, `one` for a first value of 1 and `other`. Terms follow
 * docs/glossary.md.
 *
 * @type {Object<string, string | {one: string, other: string}>}
 */
export var TEXTS = {
  "ui.card.headline.before": "MEETING",
  "ui.card.headline.started": "MEETING STARTED",
  "ui.card.untitled": "Meeting",

  "ui.card.mode.playful": "Playful",

  "ui.card.countdown.before": "in %1",
  "ui.card.countdown.now": "now",
  "ui.card.countdown.started": "started %1 ago",

  "ui.card.field.title": "title",
  "ui.card.field.end": "end",
  "ui.card.field.place": "place",
  "ui.card.field.calendar": "calendar",
  "ui.card.field.link": "link",

  "ui.card.notice.changed": "Changed in your calendar: %1",
  "ui.card.notice.moved": "Moved to %1",
  "ui.card.notice.removed": "Removed from your calendar",
  "ui.card.notice.cancelled": "Cancelled in your calendar",
  "ui.card.notice.declined": "Declined in your calendar",
  "ui.card.notice.quiet": "Quiet in OmaCal",
  "ui.card.notice.closing": "%1 - closing in %2 s",

  "ui.card.button.join": "Join on %1",
  "ui.card.button.dismiss": "Dismiss",
  "ui.card.button.nextMonitor": "Next monitor",
  "ui.card.button.back": "Back",

  "ui.card.link.unknown": "Site not recognized: check the URL below.",
  "ui.card.link.lookalike": "Unusual letters in the URL below: it may be fake.",

  "ui.card.key.enter": "Enter",
  "ui.card.key.escape": "Esc",

  "ui.card.hint.choose": "choose",
  "ui.card.hint.confirm": "confirm",
  "ui.card.hint.dismiss": "dismiss",
  "ui.card.hint.mode": "mode",
  "ui.card.hint.nextMonitor": "next monitor",

  "ui.card.aside.keyboardFree": "Keyboard free",

  "ui.card.test.title": "Ominous test meeting",
  "ui.card.test.previewTitle": "Ominous preview meeting",
  "ui.card.test.place": "Nowhere in particular",
  "ui.card.test.calendar": "test",
  "ui.card.test.previewCalendar": "preview",

  "ui.panel.header.next": "Next meeting %1",
  "ui.panel.header.none": "No meeting ahead",
  "ui.panel.header.starting": "Ominous is starting",
  "ui.panel.header.noOmacal": "OmaCal not found",
  "ui.panel.header.noOmacalFix": "No alerts until you install it from omacal.app or save a calendar export as %1.",

  "ui.panel.file.unknownAge": "Calendar file",
  "ui.panel.file.today": "Calendar file, from today",
  "ui.panel.file.days": { one: "Calendar file, %1 day old", other: "Calendar file, %1 days old" },
  "ui.panel.file.tooLarge": "Calendar file too large: export fewer meetings",
  "ui.panel.file.unreadable": "Calendar file unreadable: export it again",
  "ui.panel.file.timedOut": "Calendar file timed out: trying again every minute",

  "ui.panel.unsaved": "Settings not yet in ominous.json: save in More settings",

  "ui.panel.result.saved": "Saved to ominous.json",
  "ui.panel.result.savedUncleared": "Saved, but could not clear %1",
  "ui.panel.result.nothing": "Nothing to save: ominous.json already has it all",
  "ui.panel.result.nothingUncleared": "Nothing to save, but could not clear %1",
  "ui.panel.result.unreadable": "Not saved: ominous.json cannot be read",
  "ui.panel.result.changed": "Not saved: ominous.json has just changed. Try again",
  "ui.panel.result.tooBig": "Not saved: ominous.json is over 1 MiB",
  "ui.panel.result.invalid": "Not saved: ominous.json is not valid JSON",
  "ui.panel.result.ignored": "Not saved: first fix %1 in ominous.json",
  "ui.panel.result.ignoredMore": "Not saved: first fix %1 and %2 more in ominous.json",
  "ui.panel.result.notWritten": "Not saved: %1 cannot be written",
  "ui.panel.result.restored": "Not saved: the check failed, the old file is back",
  "ui.panel.result.notRestored": "Not saved: the old file is in ominous.json.bak",
  "ui.panel.result.reset": "All settings are back to ominous.json or the default",
  "ui.panel.result.resetUncleared": "Not all reset: could not clear %1",
  "ui.panel.result.demo": "A demo is running: nothing changed",
  "ui.panel.result.notReady": "Not ready yet. Try again",

  "ui.panel.section.meetings": "Meetings",
  "ui.panel.section.character": "Character",
  "ui.panel.section.timing": "Timing",
  "ui.panel.section.card": "Card",

  "ui.panel.row.onlyWithLink": "Only meetings with a link",
  "ui.panel.row.calendars": "Calendars",
  "ui.panel.row.joinHosts": "Join hosts",
  "ui.panel.row.mode": "Mode",
  "ui.panel.row.playful": "Playful character",
  "ui.panel.row.next": "Next character",
  "ui.panel.row.pool": "Picked from",

  "ui.panel.seconds.appears": "Card appears",
  "ui.panel.seconds.tense": "Turns tense",
  "ui.panel.seconds.before": "s before",
  "ui.panel.seconds.never": "Never",

  "ui.panel.row.fullTenseIntro": "Full tense intro",
  "ui.panel.row.dim": "Veil",
  "ui.panel.row.returnWhenStarted": "Back from another monitor",

  "ui.panel.value.allCalendars": "All calendars",
  "ui.panel.value.builtIn": "Built-in list",
  "ui.panel.value.fileList": "Your list from ominous.json",
  "ui.panel.value.changes": { one: "%1 change", other: "%1 changes" },

  "ui.panel.note.resetGives": "Set here; Reset gives %1",
  "ui.panel.note.omacalChoice": "Your OmaCal calendar choice is kept",
  "ui.panel.note.pool": "Untick a character to leave it out; two always stay in.",

  "ui.panel.choice.all": "All",
  "ui.panel.choice.choose": "Choose",
  "ui.panel.choice.professional": "Professional",
  "ui.panel.choice.characters": "Characters",
  "ui.panel.choice.strategies": "Strategies",
  "ui.panel.choice.theme": "Theme",
  "ui.panel.choice.custom": "Custom",
  "ui.panel.choice.optional": "optional",
  "ui.panel.choice.added": "added by you; untick to remove",

  "ui.panel.host.add": "Add host, such as meet.example.com",
  "ui.panel.host.bad": "Not a host name. Example: meet.example.com",

  "ui.panel.button.reset": "Reset",
  "ui.panel.button.more": "More settings",
  "ui.panel.button.moreChanged": "More settings · some changed here",
  "ui.panel.button.saveConfig": "Save to config file",
  "ui.panel.button.resetSettings": "Reset settings",
  "ui.panel.button.terminal": "Terminal commands",
  "ui.panel.button.test": "Test card",
  "ui.panel.button.openConfig": "Open config",
  "ui.panel.button.cancel": "Cancel",
  "ui.panel.button.save": "Save",

  "ui.panel.tip.onlyWithLink": "Cards only for meetings that have a join link.",
  "ui.panel.tip.calendars": "The calendars whose meetings get a card.",
  "ui.panel.tip.joinHosts": "Meeting sites where Join is the first choice on the card.",
  "ui.panel.tip.mode": "Professional or playful card; M on the card switches it too.",
  "ui.panel.tip.playful": "The playful character, or a strategy that picks one for you.",
  "ui.panel.tip.next": "The character of the next playful card.",
  "ui.panel.tip.pool": "The characters the strategy picks from: the pool.",
  "ui.panel.tip.appears": "How long before the start the card appears.",
  "ui.panel.tip.tense": "The card has three phases: relaxed when it appears, tense near the start, angry once the meeting has begun. This is when the tense phase starts.",
  "ui.panel.tip.fullTenseIntro": "Lets the tense phase (the second of three: relaxed, tense, angry) start a little earlier, so the character's tense animation plays from its beginning.",
  "ui.panel.tip.dim": "How dark the screen around the card gets.",
  "ui.panel.tip.returnWhenStarted": "A card you moved to another monitor comes back to yours when the meeting starts.",
  "ui.panel.tip.file": "From your calendar file",
  "ui.panel.tip.fileToday": "From your calendar file, exported today",
  "ui.panel.tip.fileDays": { one: "From your calendar file, exported %1 day ago", other: "From your calendar file, exported %1 days ago" },
  "ui.panel.tip.unsaved": "Settings made here win over ominous.json until you save them: More settings, Save to config file.",
  "ui.panel.tip.reset": "Set here: Reset brings back the value of ominous.json or the default.",
  "ui.panel.tip.more": "The other settings, and the buttons to save, reset and list the terminal commands.",
  "ui.panel.tip.saveConfig": "Moves the settings made here into ominous.json, keeping the old file as ominous.json.bak. Asks first.",
  "ui.panel.tip.resetSettings": "Brings every setting back to ominous.json or the default, the mode too; the pool stays. Asks first.",
  "ui.panel.tip.terminal": "Opens a terminal with every Ominous command, and a prompt to try them.",
  "ui.panel.tip.test": "A made-up meeting one minute away: all three phases in a minute. Card appears is for real meetings.",
  "ui.panel.tip.openConfig": "Opens ominous.json in your editor. Settings made here still win over it until you save them.",

  "ui.panel.ask.save": "Save the settings made here into ominous.json?\n\nThe old file is kept as ominous.json.bak, the only copy of its comments, until the next save. Close ominous.json in your editor first, without saving. The card's mode moves into the file; the character pool stays in the panel.",
  "ui.panel.ask.reset": "Reset every setting made here? Each goes back to ominous.json or the default, and the mode chosen on the card goes back to the file's. The character pool stays."
}

/**
 * A text with its values in place. Looked up when it is called, never kept by a table: a table
 * holds the key.
 *
 * @param {string} key A key of TEXTS; any other gives the key itself, so a mistake shows.
 * @param {*[]=} values What `%1`, `%2` stand for, in order; the first also picks `one` or `other`.
 * @returns {string} Plain text. A value is put in as it is: a `%1` inside it stays.
 */
export function text(key, values) {
  var entry = hasOwn(TEXTS, key) ? TEXTS[key] : key
  var given = values || []
  var template = typeof entry === "string" ? entry : Number(given[0]) === 1 ? entry.one : entry.other
  return template.replace(/%([1-9])/g, function(mark, n) { return Number(n) <= given.length ? String(given[Number(n) - 1]) : mark })
}
