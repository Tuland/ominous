// Every decision the plugin makes, as pure functions: no QML types, so the tests
// in tests/ run them under node, and Service.qml and Alert.qml stay glue.
//
// Terms follow docs/glossary.md. Where a code name differs from its term: `dim` is the Veil,
// `leadSeconds` is Card appears, `tenseSeconds` is Turns tense.
//
// The modules, each re-exported here; QML imports only this file:
//   values ........ the checks of untrusted values, cleaned text, values as text
//   links ......... meeting links and hosts: what Join recognizes and what may open
//   dates ......... the bound of a time, two digits, the local calendar day
//   languages ..... which languages show, the code of one asked for, its digits and lists
//   config ........ ominous.json: its keys, defaults, checks, printed form and schema
//   overrides ..... the panel's settings over the config file, and save
//   agenda ........ what alerts, OmaCal's calendar list
//   sources/ ...... one module per meeting source, and what only they import
//   card .......... the open card: following its meeting, hold, phase timing, notices, keys
//   payloads ...... what the overlay receives, built and checked again
//   themes ........ theme files, sprites, the theme a mode shows, theme commands
//   characters .... the playful characters: state, pool, strategies, their commands
//   panel ......... the commands the bar panel may run, their outcomes, the panel demo
//   log ........... the lines written to the shell's log, and their level

export * from "./values.mjs"
export * from "./links.mjs"
export * from "./dates.mjs"
export * from "./languages.mjs"
export * from "./config.mjs"
export * from "./overrides.mjs"
export * from "./agenda.mjs"
export * from "./sources/omacal.mjs"
export * from "./sources/calendar-file.mjs"
export * from "./sources/ics.mjs"
export * from "./card.mjs"
export * from "./payloads.mjs"
export * from "./themes.mjs"
export * from "./characters.mjs"
export * from "./panel.mjs"
export * from "./log.mjs"
