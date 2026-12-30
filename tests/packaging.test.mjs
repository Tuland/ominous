// How Ominous is identified and presented: one plugin ID everywhere, the marketplace's needs.
import { execFileSync } from "node:child_process"
import { readFileSync, readdirSync } from "node:fs"
import assert from "node:assert/strict"
import { describe, test } from "node:test"
import { read } from "./helpers.mjs"

const manifest = JSON.parse(read("manifest.json"))
const listMd = (dir) => readdirSync(new URL("../" + dir + "/", import.meta.url)).filter((f) => f.endsWith(".md")).map((f) => dir + "/" + f)
const listDir = (dir, ext) => readdirSync(new URL("../" + dir + "/", import.meta.url)).filter((f) => f.endsWith(ext)).map((f) => dir + "/" + f)

describe("plugin ID", () => {
  test("is the namespaced, permanent one", () => {
    assert.equal(manifest.id, "io.github.tuland.ominous")
  })

  test("every plugin ID written in code, scripts and docs is the manifest's", () => {
    const files = ["Alert.qml", "Service.qml", "BarWidget.qml", "README.md", "CLAUDE.md", "openspec/config.yaml",
                   ...listDir("components", ".qml"), ...listDir("tests", ".sh"), ...listMd("docs"), ...listMd("docs/contributing")]
    let seen = 0
    for (const f of files) {
      for (const m of read(f).matchAll(/\b(?:[a-z0-9-]+\.)+ominous\b/g)) {
        seen++
        assert.equal(m[0], manifest.id, f + " names the plugin " + m[0])
      }
    }
    assert.ok(seen >= 5, "found the places that name the plugin")
  })
})

describe("manifest kinds", () => {
  test("service, overlay and bar-widget, each with its entry file", () => {
    assert.deepEqual(manifest.kinds, ["service", "overlay", "bar-widget"])
    for (const [kind, file] of Object.entries(manifest.entryPoints)) {
      assert.ok(read(file).length > 0, kind + " entry " + file + " exists")
    }
    assert.deepEqual(Object.keys(manifest.entryPoints).sort(), ["barWidget", "overlay", "service"])
  })

  test("the bar widget: one instance, named for the marketplace, suggested on the right", () => {
    const w = manifest.barWidget
    assert.equal(w.displayName, "Ominous Meeting")
    assert.equal(w.allowMultiple, false)
    assert.equal(w.defaultSection, "right")
    assert.equal(w.schema, undefined, "settings live in Ominous's own files, not shell.json")
  })
})

describe("what the marketplace search reads", () => {
  // The site searches the manifest's name and description (plus ID, author, category, tags),
  // never the README: these are the words people look for.
  test("the name says meeting", () => {
    assert.match(manifest.name, /\bMeeting\b/)
  })

  test("the description names OmaCal, the calendar services it reads and the calendar file", () => {
    const words = ["Meeting", "alert", "OmaCal", "Google Calendar", "iCloud", "CalDAV", "calendar file"]
    assert.deepEqual(words.filter((word) => !manifest.description.includes(word)), [], "words missing from the description")
    assert.doesNotMatch(manifest.description, /meetingbar/i, "no other product's name as a search hook")
  })

  test("the bar widget's description is the manifest's", () => {
    assert.equal(manifest.barWidget.description, manifest.description)
  })
})

describe("README for the marketplace", () => {
  const readme = read("README.md")
  const section = (title) => (readme.split(/^## /m).find((s) => s.startsWith(title)) || "")

  test("installs with omarchy plugin add from the repository", () => {
    assert.match(section("Install"), /omarchy plugin add https:\/\/github\.com\/[\w-]+\/[\w-]+\.git --enable/)
  })

  test("removes with omarchy plugin remove and the plugin ID", () => {
    assert.ok(section("Uninstall").includes("omarchy plugin remove " + manifest.id))
  })

  test("names every file Ominous leaves behind", () => {
    const s = section("Uninstall")
    for (const p of ["~/.config/omarchy/ominous.json", "~/.config/omarchy/ominous", "~/.local/state/ominous"])
      assert.ok(s.includes(p), "Uninstall names " + p)
  })

  test("says it reads from OmaCal before anything else, with links", () => {
    const top = readme.slice(0, readme.indexOf("\n## "))
    const firstBlock = top.split(/\n\s*\n/).find((b) => !b.startsWith("#"))
    assert.match(firstBlock, /Reads your meetings from \[OmaCal\]\(https:\/\/omacal\.app\)/)
    assert.match(firstBlock, /https:\/\/github\.com\/x3me\/omacal/)
  })

  test("the box links the way without OmaCal, and its section names the file", () => {
    const top = readme.slice(0, readme.indexOf("\n## "))
    assert.match(top, /calendar file[\s>]+you export/)
    assert.ok(top.includes("](#without-omacal)"), "the box links the section")
    assert.ok(section("Without OmaCal").includes("~/.config/omarchy/ominous.ics"))
    assert.ok(section("Uninstall").includes("~/.config/omarchy/ominous.ics"))
  })

  test("states its requirements, OmaCal among them", () => {
    const s = section("Requirements")
    assert.match(s, /\[OmaCal\]\(https:\/\/omacal\.app\)/)
    assert.match(s, /`omacal`/)
    assert.match(s, /omarchy plugin/)
    assert.match(s, /Omarchy 4\.5 or later/)
  })

  test("says installing Ominous does not install OmaCal, with no package-manager command", () => {
    // Whitespace and blockquote markers folded, so rewrapping a line keeps the test green.
    const flat = (text) => text.replace(/\n>?\s*/g, " ")
    const top = readme.slice(0, readme.indexOf("\n## "))
    const firstBlock = top.split(/\n\s*\n/).find((b) => !b.startsWith("#")) || ""
    assert.ok(flat(firstBlock).includes("Ominous does not install OmaCal."), "top box")
    const item = flat(section("Requirements")).split(" - ").find((i) => i.includes("[OmaCal](https://omacal.app)")) || ""
    assert.ok(item.includes("Installing Ominous does not install OmaCal: install it first, from its own site."),
              "the OmaCal requirement says so")
    assert.doesNotMatch(readme, /\b(?:pacman|yay|paru|omarchy-pkg-add)\b/i)
  })
})

describe("preview image", () => {
  test("preview.png is a PNG of at least 1600x900", () => {
    const png = readFileSync(new URL("../preview.png", import.meta.url))
    assert.equal(png.subarray(1, 4).toString("latin1"), "PNG")
    // IHDR comes first: width and height are big-endian at bytes 16 and 20.
    const width = png.readUInt32BE(16), height = png.readUInt32BE(20)
    assert.ok(width >= 1600 && height >= 900, `preview.png is ${width}x${height}`)
  })

  test("the background picture is kept beside a note naming its origin", () => {
    const jpg = readFileSync(new URL("../tools/preview/background.jpg", import.meta.url))
    assert.equal(jpg.subarray(0, 3).toString("hex"), "ffd8ff", "a JPEG")
    assert.ok(jpg.length <= 400 * 1024, `background.jpg is ${jpg.length} bytes, at most 400 KB`)
    const note = read("tools/preview/background.md")
    assert.match(note, /^## Origin$/m)
    assert.match(note, /generated by the author on \d{4}-\d{2}-\d{2}/)
    assert.match(note, /No third-party image/)
  })
})

describe("changelog", () => {
  const changelog = read("CHANGELOG.md")
  // Section headings: "## [Unreleased]", then "## [0.2.0] - 2026-10-05", newest first.
  const released = [...changelog.matchAll(/^## \[(\d+\.\d+\.\d+)\] - \d{4}-\d{2}-\d{2}$/gm)].map((m) => m[1])

  test("has an Unreleased section on top", () => {
    assert.match(changelog, /^## \[Unreleased\]$/m)
    assert.ok(changelog.indexOf("## [Unreleased]") < changelog.indexOf("## [" + released[0] + "]"), "Unreleased comes first")
  })

  test("its newest released version is the manifest's", () => {
    assert.equal(released[0], manifest.version, "CHANGELOG.md has no section for " + manifest.version + " on top")
  })
})

describe(".gitignore", () => {
  test("ignores no tracked file", () => {
    // Files git tracks although a rule in .gitignore matches them: a rule too broad.
    const hidden = execFileSync("git", ["ls-files", "-ci", "--exclude-standard"],
                                { cwd: new URL("..", import.meta.url), encoding: "utf8" }).trim()
    assert.equal(hidden, "", ".gitignore matches tracked files:\n" + hidden)
  })

  test("keeps the drafts and the fetched development tools out of the plugin", () => {
    // One call per path (`git check-ignore a b` exits 0 when either one is ignored), and the
    // rule must come from this repository's .gitignore, not from a global excludes file.
    // Each path must be ignored by the folder rule itself, so a narrower rule (one file) fails.
    const rules = { "drafts/x": "/drafts/", ".claude/skills/codixel/SKILL.md": "/.claude/skills/codixel/",
                    ".claude/skills/.codixel-new/SKILL.md": "/.claude/skills/.codixel-new/",
                    ".claude/skills/.codixel-old/SKILL.md": "/.claude/skills/.codixel-old/" }
    for (const [path, rule] of Object.entries(rules)) {
      const out = execFileSync("git", ["-c", "core.excludesFile=/dev/null", "check-ignore", "-v", path],
                               { cwd: new URL("..", import.meta.url), encoding: "utf8" }).trim()
      assert.match(out, new RegExp("^\\.gitignore:\\d+:" + rule.replaceAll(".", "\\.") + "\t" + path.replaceAll(".", "\\.") + "$"),
                   path + " is not ignored by the rule " + rule + " of .gitignore")
    }
  })
})

describe("symlinks", () => {
  test("git tracks none: the marketplace refuses a plugin folder that holds one", () => {
    // `git ls-files -s -z` prints "<mode> <object> <stage>\t<path>\0", paths unquoted; a link
    // has mode 120000.
    const links = execFileSync("git", ["ls-files", "-s", "-z"], { cwd: new URL("..", import.meta.url), encoding: "utf8" })
      .split("\0").filter((l) => l.startsWith("120000 ")).map((l) => l.split("\t")[1])
    assert.deepEqual(links, [], "symlinks tracked by git:\n" + links.join("\n"))
  })
})
