// Shares the logic and the texts (logic/ and view/, through tools/logic.mjs) and the fixtures and
// helpers every test file uses.
// Run all tests: node --test tests/      (tests/run.sh also runs the live checks)
import { readFileSync, readdirSync } from "node:fs"
import { allAreas, readJson, textsOf } from "../tools/i18n.mjs"
import { L, V } from "../tools/logic.mjs"
export { L, V }

/** The English texts, as components/Texts.qml gives them to view/ in the shell. */
export const T = textsOf("en")

/** A file's text, by its path from the repository root. */
export const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8")
/** The English texts by key, as the shell reads them: a text, or its plural forms. */
export const TEXTS = allAreas((area) => readJson(area + "/en.json"))
/** A JSON round trip, a plain copy for deepEqual: it drops undefined fields and functions, and
 * turns objects from another realm (logicAt's) into this one's. */
export const plain = (v) => JSON.parse(JSON.stringify(v))
/** Every row of a panel model, section after section. */
export const rows = (m) => m.sections.flatMap((s) => s.rows)
/** The panel model's row with this key. */
export const row = (m, key) => rows(m).find((r) => r.key === key)
/** The shipped characters, sorted: the folders of tools/art/, which the themes are drawn from. */
export const shippedCharacters = () => readdirSync(new URL("../tools/art/", import.meta.url), { withFileTypes: true })
  .filter((d) => d.isDirectory()).map((d) => d.name).sort()

export const cfg = L.normalizeConfig({ calendars: ["Work@Example.com"], leadSeconds: 60 })
export const now = 1_000_000_000_000
export const ev = (o) => ({ eventId: 1, calendar: "work@example.com", calendarId: 7, startMs: now + 30_000,
                            allDay: false, response: "accepted", source: "omacal", ...o })
