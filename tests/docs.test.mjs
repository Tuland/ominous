// The README and docs/ stay true to the code, and every link in them leads somewhere.
import { readdirSync, existsSync } from "node:fs"
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { L, T, TEXTS, V, read } from "./helpers.mjs"
import { languages } from "../tools/i18n.mjs"
import { generated } from "../tools/make-config-docs.mjs"

const exists = (path) => existsSync(new URL("../" + path, import.meta.url))
const listMd = (dir) => readdirSync(new URL("../" + dir, import.meta.url)).filter((f) => f.endsWith(".md")).map((f) => dir + f)
// User pages at the top of docs/; pages for people working on Ominous in docs/contributing/.
const docs = listMd("docs/")
const contributing = listMd("docs/contributing/")
const folder = (page) => page.slice(0, page.lastIndexOf("/") + 1)
// Markdown links to local files: [text](path), without anchors or web addresses.
const localLinks = (md) => [...md.matchAll(/\]\(([^)#\s]+)(#[^)]*)?\)/g)].map((m) => m[1]).filter((p) => !/^[a-z]+:/.test(p))

describe("README", () => {
  const readme = read("README.md")

  test("indexes every page in docs/ and docs/contributing/", () => {
    for (const f of [...docs, ...contributing]) assert.ok(readme.includes("](" + f + ")"), "README links " + f)
  })

  // A language with texts that neither page lists is no failure here, or the pull request of whoever
  // wrote it would be red: the release looks for it.
  test("lists the languages by code, and usage.md with their names: the ones ready to use, and the ones to unlock when there are any", () => {
    const names = new Intl.DisplayNames("en", { type: "language" })
    // Where the name it gives is not ours. zh-CN: it names a country, and Omarchy the script, which tells the two Chinese languages
    // apart. bn: the name Omarchy shows. pt: beside Brazilian Portuguese, "Portuguese" alone says too little.
    /** @type {Object<string, string>} */
    const ours = { "zh-CN": "Chinese (Simplified)", bn: "Bengali", pt: "European Portuguese" }
    const nameOf = (code) => ours[code] ?? names.of(code)
    const usage = read("docs/usage.md")
    /** What the README lists after a heading in bold; undefined without the heading. */
    const inReadme = (heading) => readme.match(new RegExp("^\\*\\*" + heading + "\\b.*$", "m"))?.[0].match(/`(.*)`$/)?.[1].split(", ") ?? (readme.includes("**" + heading) ? [] : undefined)
    /** The rows of the table of usage.md with that heading; undefined without the table. */
    const inUsage = (heading) => usage.split("| " + heading + " | Code |\n|---|---|\n")[1]?.split("\n\n")[0].split("\n").map((row) => row.match(/^\| (.+) \| `(.+)` \|$/)?.slice(1))
    assert.deepEqual(inReadme("Ready to use"), ["en", ...L.RELEASED_LANGUAGES])
    assert.deepEqual(inUsage("Ready to use"), ["en", ...L.RELEASED_LANGUAGES].map((code) => [nameOf(code), code]))
    const waiting = inReadme("To unlock")
    assert.deepEqual(inUsage("To unlock"), waiting?.map((code) => [nameOf(code), code]))
    if (waiting === undefined) return
    assert.ok(waiting.length > 0, "\"To unlock\" is empty")
    for (const code of waiting) assert.ok(languages().includes(code) && !L.RELEASED_LANGUAGES.includes(code), code + " is released, or has no texts")
  })

  test("every local link leads to a file", () => {
    for (const p of localLinks(readme)) assert.ok(exists(p), "README links a missing " + p)
  })
})

describe("docs", () => {
  test("every local link leads to a file", () => {
    for (const f of [...docs, ...contributing])
      for (const p of localLinks(read(f))) assert.ok(exists(folder(f) + p), f + " links a missing " + p)
  })

  test("usage.md names the calendar file's link properties, in the order they are read", () => {
    const at = L.LINK_PROPERTIES.map((p) => read("docs/usage.md").indexOf("`" + p + "`"))
    assert.ok(at.every((i) => i >= 0), "each is named")
    assert.deepEqual(at, [...at].sort((a, b) => a - b))
  })

  test("configuration.md documents every config key", () => {
    const md = read("docs/configuration.md")
    for (const key of Object.keys(L.normalizeConfig(null)))
      assert.ok(md.includes("| `" + key + "` |"), "configuration.md documents " + key)
  })

  // By the README's list and not by i18n/, for the reason of "lists the languages by code" below.
  test("configuration.md says that no language waits for allowAiTranslations, as long as the README lists none to unlock", () => {
    assert.equal(read("docs/configuration.md").includes("No language waits for this key yet."), !read("README.md").includes("**To unlock**"))
  })

  test("configuration.md writes the timing keys' range from the constant", () => {
    const md = read("docs/configuration.md")
    for (const key of ["leadSeconds", "tenseSeconds"]) {
      const row = md.split("\n").find((l) => l.startsWith("| `" + key + "` |"))
      assert.match(row, new RegExp("\\(0–" + L.TIMING_MAX_SECONDS + "\\)"), key)
    }
  })

  test("every example of ominous.json in the docs is read whole", () => {
    const blocks = ["README.md", ...docs].flatMap((f) => [...read(f).matchAll(/^[ ]*```jsonc?\n([^]*?)```/gm)].map((m) => [f, m[1]]))
      .filter(([, text]) => text.startsWith("{") && !text.includes('"phases"'))
    assert.ok(blocks.some(([f]) => f === "docs/configuration.md") && blocks.some(([f, text]) => f === "docs/themes.md" && text.includes('"captions"')))
    for (const [f, text] of blocks) {
      const r = L.parseConfig(text)
      assert.deepEqual([r.error, r.unknownKeys, r.ignored], ["", [], []], f + ": " + text)
    }
  })

  test("custom-themes.md has a theme example that is valid and keeps its sprite", () => {
    const md = read("docs/custom-themes.md")
    const example = md.split("```json").slice(1).map((b) => b.split("```")[0]).find((b) => b.includes('"phases"'))
    assert.ok(example, "custom-themes.md has a theme example")
    const t = L.normalizeTheme(JSON.parse(example))
    assert.ok(t && t.cols === 4 && t.rows === 2)
  })

  test("usage.md shows every IPC command the service answers", () => {
    const service = read("Service.qml")
    const ipc = service.slice(service.indexOf("IpcHandler"))
    const commands = [...ipc.matchAll(/function (\w+)\([^)]*\): string/g)].map((m) => m[1])
    assert.ok(commands.length >= 5, "found the IPC functions")
    const md = read("docs/usage.md")
    // a whole word: "theme" must not pass because "themes" is there
    for (const c of commands) assert.match(md, new RegExp("omarchy-shell ominous " + c + "(?![\\w-])"), "usage.md shows " + c)
  })

  test("every command the help text names is an IPC command", () => {
    const service = read("Service.qml")
    const ipc = service.slice(service.indexOf("IpcHandler"))
    const commands = [...ipc.matchAll(/function (\w+)\([^)]*\): string/g)].map((m) => m[1])
    const named = [...V.HELP_TEXT.matchAll(/^ {2}(\w+)/gm)].map((m) => m[1])
    assert.ok(named.length >= 8, "found the help lines")
    for (const c of named) assert.ok(commands.includes(c), "help names " + c + ", which is no IPC command")
  })

  test("themes.md lists every shipped theme", () => {
    const md = read("docs/themes.md")
    for (const f of readdirSync(new URL("../themes/", import.meta.url)).filter((f) => f.endsWith(".json")))
      assert.ok(md.includes("| `" + f.replace(".json", "") + "` |"), "themes.md lists " + f)
  })

  test("themes.md quotes what each shipped character says today", () => {
    for (const name of new Set(Object.keys(TEXTS).filter((key) => key.startsWith("theme.")).map((key) => key.split(".")[1]))) {
      const row = read("docs/themes.md").split("\n").find((line) => line.startsWith("| `" + name + "` |"))
      const said = Object.values(V.characterLines(T, name)).map((line) => JSON.stringify(line)).join(" / ")
      assert.ok(row?.includes(said), name + ": " + said)
    }
  })
})

describe("pictures", () => {
  // Markdown pictures ![alt](path): every one exists, and every file in docs/images/ is shown.
  const pictures = (md) => [...md.matchAll(/!\[[^\]]*\]\(([^)\s]+)\)/g)].map((m) => m[1])
  const pages = ["README.md", ...docs, ...contributing]
  const shown = pages.flatMap((page) => pictures(read(page)).map((p) => [page, new URL(folder(page) + p, "file:///").pathname.slice(1)]))
  const files = readdirSync(new URL("../docs/images/", import.meta.url)).map((f) => "docs/images/" + f)
  const characters = readdirSync(new URL("../tools/art/", import.meta.url), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name)

  test("every picture a page shows exists", () => {
    for (const [page, p] of shown) assert.ok(exists(p), page + " shows a missing " + p)
  })

  test("every picture in docs/images/ is shown by a page", () => {
    const used = new Set(shown.map(([, p]) => p))
    for (const f of files) assert.ok(used.has(f), f + " is shown by no page")
  })

  test("themes.md shows every shipped character's filmstrip and animation", () => {
    const md = read("docs/themes.md")
    assert.ok(characters.length >= 3, "found the characters")
    for (const c of characters) {
      assert.ok(md.includes("(images/" + c + "-film.png)"), "themes.md shows " + c + "-film.png")
      assert.ok(md.includes("(images/" + c + "-angry.gif)"), "themes.md shows " + c + "-angry.gif")
    }
  })

  test("the README lists at most five characters, and links themes.md for the rest", () => {
    const readme = read("README.md")
    const listed = [...readme.matchAll(/\(docs\/images\/([\w-]+)-faces\.png\)/g)].map((m) => m[1])
    assert.ok(listed.length >= 1 && listed.length <= 5, "the README lists " + listed.length + " characters")
    for (const c of listed) assert.ok(characters.includes(c), "the README lists " + c + ", which is not shipped")
    if (characters.length > 5) assert.ok(readme.includes("](docs/themes.md)"), "the README links docs/themes.md for the rest")
    else for (const c of characters) assert.ok(listed.includes(c), "the README lists " + c)
  })
})

describe("generated config files", () => {
  // docs/ominous.example.jsonc and docs/ominous.schema.json come from the declaration in
  // logic/config.mjs (tools/make-config-docs.mjs); this keeps them from falling behind it.
  for (const [path, text] of Object.entries(generated()))
    test(path + " matches the code", () => {
      assert.equal(read(path), text, path + " is out of date: run tools/make-config-docs.mjs")
    })

  test("the example reads back to the defaults, with no unknown key and no error", () => {
    const r = L.parseConfig(read("docs/ominous.example.jsonc"))
    assert.equal(r.error, "")
    assert.deepEqual([...r.unknownKeys], [])
    assert.deepEqual(JSON.parse(JSON.stringify(r.config)), JSON.parse(JSON.stringify(L.normalizeConfig(null))))
  })

  test("the example points to the published schema, which is the schema file's id", () => {
    const schema = JSON.parse(read("docs/ominous.schema.json"))
    assert.ok(read("docs/ominous.example.jsonc").includes('"$schema": "' + schema.$id + '"'))
  })
})

describe("ominous skills", () => {
  const skills = readdirSync(new URL("../.claude/skills/", import.meta.url)).filter((d) => d.startsWith("ominous-"))

  test("exist", () => {
    for (const s of ["ominous-theme", "ominous-release", "ominous-design", "ominous-refactor", "ominous-i18n"]) assert.ok(skills.includes(s), "skill " + s)
  })

  for (const s of skills) {
    const pages = readdirSync(new URL("../.claude/skills/" + s + "/", import.meta.url)).filter((f) => f.endsWith(".md"))
    test(s + " names only files that exist", () => {
      for (const page of pages) {
        const text = read(".claude/skills/" + s + "/" + page)
        // Backticked repo paths, e.g. `tools/shoot-card.sh` or `tests/themes.test.mjs`.
        const paths = [...text.matchAll(/`((?:tools|tests|docs|themes|openspec|components|logic|view|i18n)\/[\w./-]+?)`/g)]
          .map((m) => m[1]).filter((p) => !p.includes("<"))
        // The floor proves the regex still finds paths; the other pages may name only a few.
        if (page === "SKILL.md") assert.ok(paths.length >= 5, "found the paths " + s + "/SKILL.md names")
        for (const p of paths) assert.ok(exists(p), s + "/" + page + " names a missing " + p)
      }
    })

    test(s + " names only archived changes that exist", () => {
      for (const page of pages) {
        // Archive folder names, e.g. 2026-12-19-rules-in-one-place (patterns.md cites them).
        const names = [...read(".claude/skills/" + s + "/" + page).matchAll(/\b\d{4}-\d{2}-\d{2}-[a-z0-9]+(?:-[a-z0-9]+)*/g)].map((m) => m[0])
        for (const n of names) assert.ok(exists("openspec/changes/archive/" + n), s + "/" + page + " names a missing archived change " + n)
      }
    })

    test(s + " cites as precedents only change folders that exist", () => {
      for (const page of pages) {
        // "- Precedent: a, b (a note), n = 2", maybe wrapped: each name is an archived change, or
        // one still open (renamed to its archive folder when it is archived).
        for (const m of read(".claude/skills/" + s + "/" + page).matchAll(/^- Precedent: ([\s\S]*?),\s*n = \d+/gm))
          for (const n of m[1].replace(/\([^)]*\)/g, "").split(",").map((x) => x.trim()))
            assert.ok(exists("openspec/changes/archive/" + n) || exists("openspec/changes/" + n),
              s + "/" + page + " cites a missing change " + JSON.stringify(n))
      }
    })
  }
})

describe("one home per rule", () => {
  // docs/contributing/design.md, "Docs": a rule is written in one contributor file and
  // the others point to it. Each anchor is a distinctive phrase of one rule's conditions, with
  // the only file allowed to hold it; white space is collapsed, so a wrapped line still matches.
  const HOMES = [
    ["each replacing it whole", "docs/contributing/development.md"],                  // Layout
    ["hold 0 ends it", "docs/contributing/development.md"],                           // Checks
    ["`Globals:`", "docs/contributing/development.md"],                               // Code style
    ["approximates what they want", "docs/contributing/development.md"],              // Settings
    ["Only copies the diff adds count", "docs/contributing/design.md"],          // Design, grading
    ["never reaching into the file that uses them", "docs/contributing/design.md"], // Architecture
    ["never against a loose string literal", "docs/contributing/design.md"],    // Design, closed sets
    ["Icon names, layout values and ids are not user text", "docs/contributing/design.md"], // Design, QML text
    ["never on every poll or tick", "docs/contributing/design.md"],             // Design, log lines
    ["Unit tests, lint, art check", "docs/contributing/security.md"],                 // the three review levels
    ["one security review per diff", "openspec/config.yaml"],                         // the Review task
    ["Audit: full at", ".claude/skills/ominous-release/SKILL.md"],                    // the audit record
    ["Walk the map over the whole code", ".claude/skills/ominous-release/SKILL.md"],  // the full audit
    ["0.80", ".claude/skills/ominous-release/SKILL.md"],                              // the lighter path
    ["validate-plugin-update.mjs", ".claude/skills/ominous-release/SKILL.md"],        // release gates
    ["Before a breaking change starts", ".claude/skills/ominous-release/SKILL.md"],   // after an archive
    ["relaxed 1; tense 3", ".claude/skills/ominous-theme/SKILL.md"],                  // film counts
    ["never makes an exception", "docs/contributing/translations.md"],                // the rules about the rules
    ["a note that named a muted microphone", "docs/contributing/translations.md"],     // what a note says, and what a disambiguation
    ["a line dropped once is not dropped everywhere", "docs/contributing/never-evoke.md"], // what no text or drawing evokes
    ["none of their slogans", "docs/contributing/never-evoke.md"],                    // its list, which the briefs take from there
    ["What do you know that supports this", ".claude/skills/ominous-i18n/SKILL.md"],  // the check of the labels
    ["a 0/1 Repeater per kind inside each row", ".claude/skills/ominous-refactor/SKILL.md"], // the rejected list
  ]
  const skillFiles = (dir) => readdirSync(new URL("../" + dir, import.meta.url), { withFileTypes: true })
    .flatMap((e) => e.isDirectory() ? skillFiles(dir + e.name + "/") : [dir + e.name])
  const files = [...contributing, "CLAUDE.md", "openspec/config.yaml",
                 ...readdirSync(new URL("../.claude/skills/", import.meta.url)).filter((d) => d.startsWith("ominous-")).flatMap((d) => skillFiles(".claude/skills/" + d + "/"))]
  const text = Object.fromEntries(files.map((f) => [f, read(f).replace(/\s+/g, " ")]))

  for (const [anchor, home] of HOMES)
    test(JSON.stringify(anchor) + " lives only in " + home, () => {
      assert.ok(home in text, home + " is a contributor file")
      assert.ok(text[home].includes(anchor), home + " holds " + JSON.stringify(anchor))
      for (const f of files) if (f !== home) assert.ok(!text[f].includes(anchor), f + " copies " + JSON.stringify(anchor) + ": point to " + home)
    })
})

describe("glossary", () => {
  // docs/glossary.md: one name for one thing, in the panel, the commands and the docs.
  const glossary = read("docs/glossary.md")
  const section = (title) => (glossary.split(/^## /m).find((s) => s.startsWith(title + "\n")) || "")
  const retired = ["sample", "notification", "scrim", "skip", "lead time", "Come back when it starts", "Back from another monitor at start",
    "Full tense intro"]
  // User docs: README and the pages at the top of docs/.
  const userDocs = ["README.md", ...docs]

  test("names every label and section of the bar panel", () => {
    for (const sec of V.PANEL_ROWS) {
      assert.ok(glossary.includes("**" + V.text(T, sec.title) + "**"), "the glossary does not name the section " + V.text(T, sec.title))
      for (const row of sec.rows) assert.ok(glossary.includes(V.text(T, row.label)), "the glossary does not name the label " + V.text(T, row.label))
    }
  })

  test("names the panel's buttons, More settings and OmaCal not found", () => {
    const labels = ["ui.panel.button.more", ...[...V.PANEL_BUTTONS, ...V.PANEL_MORE_BUTTONS].map((b) => b.label), "ui.panel.header.noOmacal"]
    for (const k of labels) assert.ok(glossary.includes("**" + V.text(T, k) + "**"), "the glossary does not name " + V.text(T, k))
  })

  test("names only keys that ominous.json has", () => {
    const keys = [...section("Settings").matchAll(/^\| [^|]+ \| `(\w+)` \|/gm)].map((m) => m[1])
    assert.ok(keys.length >= 8, "found the keys")
    const known = L.CONFIG_FIELDS.map((f) => f.key)
    for (const k of keys) assert.ok(known.includes(k), "the glossary names an unknown key " + k)
  })

  test("names only commands the service answers", () => {
    const service = read("Service.qml")
    const ipc = service.slice(service.indexOf("IpcHandler {"))
    const handlers = [...ipc.matchAll(/^\s*function (\w+)\(/gm)].map((m) => m[1])
    const used = [...glossary.matchAll(/omarchy-shell ominous (\w+)/g)].map((m) => m[1])
    assert.ok(used.length >= 5, "found the commands")
    for (const c of used) assert.ok(handlers.includes(c), "the glossary names an unknown command " + c)
  })

  test("the card's, the panel's and the help's texts use no retired term", () => {
    const strings = Object.values(TEXTS).flatMap((t) => typeof t === "string" ? [t] : Object.values(t)).concat([V.HELP_TEXT])
    for (const text of strings) for (const term of retired)
      assert.doesNotMatch(text, new RegExp("\\b" + term.replace(/ /g, "\\s+") + "\\b", "i"), text)
  })

  test("retired terms appear only under Retired terms", () => {
    for (const f of userDocs) {
      let text = read(f)
      if (f === "docs/glossary.md") text = text.replace(section("Retired terms"), "")
      for (const term of retired) {
        const m = new RegExp("\\b" + term.replace(/ /g, "\\s+") + "\\b", "i").exec(text)
        assert.equal(m, null, f + " uses the retired term \"" + term + "\"" + (m ? " at: " + text.slice(m.index - 30, m.index + 30).replace(/\n/g, " ") : ""))
      }
    }
  })
})
