import QtQuick
import Quickshell
import Quickshell.Io
import "components"
import "logic/index.mjs" as Logic

// The cases of the block `writes` of tests/live.sh, which runs this file as `shell.qml` in a copy of the
// plugin, with a made-up home folder (the specs "Every save reaches its file" and "A saved theme is in use").
// It drives the real Service.qml through its commands, changes its files and some theme files from another
// process, and prints what each case found, as `case <name>: <found>`; the block knows what each must be.
ShellRoot {
  id: test

  readonly property string home: Quickshell.env("HOME")
  readonly property string config: home + "/.config/omarchy/ominous.json"
  /** What a file held when a case began. */
  property string before: ""
  property int next: 0

  /**
   * The steps, one every tick of the timer, so that each starts once the files and their watchers have
   * settled. A step ends with one save or one change from outside; the next one looks.
   */
  readonly property var steps: [
    () => {
      const first = JSON.parse(disk(state("service.json")))
      found("first start", (first.defaults === Logic.LATEST_EPOCH ? "latest" : first.defaults) + " " + Object.keys(first.pickers || {}))
      put(state("service.json"), JSON.stringify({ defaults: Logic.LATEST_EPOCH, exclude: ["boss"] }))
    },
    () => { found("first start, then a hand edit", service.serviceState.exclude.join()); service.cmdExclude("include", "boss") },

    () => service.cmdMode("professional"),
    () => put(state("state.json"), '{"mode":"playful"}'),
    () => service.cmdMode("professional"),
    () => { found("state.json", disk(state("state.json"))); service.cmdReset("all") },
    () => put(state("state.json"), '{"mode":"playful"}'),
    () => service.cmdReset("all"),
    () => found("second reset", disk(state("state.json"))),
    () => { service.cmdMode("professional"); service.cmdMode("playful"); service.cmdMode("professional") },
    () => { found("three in a row", service.mode + " " + disk(state("state.json"))); service.cmdReset("all") },

    // Changes faster than the reads: some land while the service reads the file. Twice, since one burst alone
    // may miss. What counts is what the service has in memory: the file is right anyway.
    () => burst(state("state.json"), '{"mode":"playful"}', '{"mode":"professional"}'),
    () => burst(state("state.json"), '{"mode":"playful"}', '{"mode":"professional"}'),
    () => { found("many changes in a row", service.savedMode); put(state("state.json"), '{"mode":"playful"}') },
    () => { found("one more change after them", service.savedMode); service.cmdReset("all") },

    () => service.cmdSet("leadSeconds 90"),
    () => remove(state("overrides.json")),
    () => service.cmdSet("leadSeconds 90"),
    () => { found("overrides.json", disk(state("overrides.json"))); remove(state("overrides.json")) },
    () => found("overrides.json, deleted again", String(service.effectiveConfig.leadSeconds)),

    () => service.cmdTheme("boss"),
    () => remove(state("themes.json")),
    () => service.cmdTheme("boss"),
    () => found("themes.json", disk(state("themes.json"))),

    () => service.cmdExclude("exclude", "boss"),
    // Only the exclusion changes, so the service saves the very text it wrote before.
    () => put(state("service.json"), JSON.stringify(Object.assign(JSON.parse(disk(state("service.json"))), { exclude: [] }))),
    () => service.cmdExclude("exclude", "boss"),
    () => { found("service.json", String(JSON.parse(disk(state("service.json"))).exclude)); service.cmdReset("all") },

    () => service.cmdSet("leadSeconds 75"),
    () => { service.cmdSave(); found("backup", disk(config + ".bak")) },
    () => { before = disk(config); service.cmdSet("leadSeconds 80") },
    () => { service.cmdSave(); const kept = disk(config + ".bak"); found("second backup", kept === before ? "as the first save wrote it" : kept) },

    () => put(config, ""),
    () => put(config + ".bak", "// older"),
    () => service.cmdSet("leadSeconds 85"),
    () => { const r = service.cmdSave(); found("empty file", r.kind + " " + r.backup + " " + lead(disk(config)) + " " + disk(config + ".bak")) },

    () => remove(config + ".bak"),
    () => outside(["mkdir", config + ".bak"]),
    () => put(config, "// kept\n{}"),
    () => service.cmdSet("leadSeconds 86"),
    () => { const r = service.cmdSave(); found("backup refused", r.kind + " " + r.file + " " + disk(config) + " " + disk(state("overrides.json"))) },

    () => outside(["rmdir", config + ".bak"]),
    () => outside(["mv", config, home + "/linked.json"]),
    () => outside(["ln", "-s", home + "/linked.json", config]),
    () => service.cmdSet("leadSeconds 87"),
    () => { found("linked file", service.cmdSave().kind + " " + lead(disk(home + "/linked.json"))); found("linked file's backup", disk(config + ".bak")) },
    () => outside(["test", "-L", config]),
    () => found("still a link", String(other.status === 0)),

    // A theme saved by an editor: its text comes while ThemeFile reads the file the editor has just emptied.
    () => saveThemes("🐶"),
    () => saveThemes("🐱"),
    // One more tick: the next look comes after ThemeFile's own wait.
    () => {},
    () => found("themes emptied, then written", [...Array(themes.count).keys()].filter((i) => themes.itemAt(i).emoji === "🐱").length + " of " + themes.count),

    () => {
      found("pending", [service.statePending, service.overridesPending, service.themesPending, service.servicePending].map((saves) => saves.length).join(" "))
      Qt.quit()
    }
  ]

  /** One of the service's own files. */
  function state(name: string): string { return home + "/.local/state/ominous/" + name }

  /** Runs a command in another process: what changes a file here is never the service's own view. */
  function outside(command: var): void { other.exec(command) }
  function put(path: string, text: string): void { outside(["sh", "-c", 'printf %s "$1" > "$2"', "sh", text, path]) }
  /** Writes `text` sixty times with nothing in between, then `last`. */
  function burst(path: string, text: string, last: string): void {
    outside(["sh", "-c", 'i=0; while [ $i -lt 60 ]; do printf %s "$1" > "$3"; i=$((i+1)); done; printf %s "$2" > "$3"', "sh", text, last, path])
  }
  /**
   * Saves every theme of `themes` as some editors do: the file emptied, then written, with `emoji` in it. The
   * text has many lines, which the shell puts in hundreds of small writes: that lasts longer than a read.
   */
  function saveThemes(emoji: string): void {
    const text = JSON.stringify(Object.assign(JSON.parse(disk(Quickshell.shellPath("themes/marine.json"))), { emoji: emoji }), null, 2)
    outside(["sh", "-c", 'i=0; while [ $i -lt $2 ]; do printf %s "$1" > "$HOME/theme$i.json"; i=$((i+1)); sleep 0.05; done', "sh", text, themes.count])
  }
  function remove(path: string): void { outside(["rm", "-f", path]) }

  /** What a file holds now, without the blanks at its ends; `(none)` for a missing one. */
  function disk(path: string): string {
    reader.path = ""
    reader.path = path
    reader.reload()
    reader.waitForJob()
    return reader.text().trim() || "(none)"
  }

  /** The leadSeconds a text of ominous.json gives. */
  function lead(text: string): int { return Logic.parseConfig(text).config.leadSeconds }

  function found(name: string, text: string): void { console.log("case " + name + ": " + text.replace(/\n/g, "\\n")) }

  Service { id: service }

  // One save alone may be read right by luck, so there are several files.
  Item {
    Repeater {
      id: themes
      model: 8
      ThemeFile {
        required property int index
        path: test.home + "/theme" + index + ".json"
      }
    }
  }

  FileView { id: reader; blockAllReads: true; printErrors: false }

  Process {
    id: other
    property int status: -1
    onExited: (exitCode) => { status = exitCode }
  }

  Timer {
    interval: 200
    repeat: true
    running: true
    onTriggered: if (service.ready && !other.running) test.steps[test.next++]()
  }
}
