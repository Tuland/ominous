import QtQuick
import Quickshell.Io
import "../Logic.js" as Logic

/**
 * One theme file, watched: its normalized content, or why there is none. "missing" is a
 * normal answer for the user's folder, which usually has no files.
 *
 * In: `path`.
 * Out: `status` ("loading", "ok", "missing" or "invalid"), `theme` (normalized, or null) and
 * `emoji` (Logic.themeEmoji: the bar panel's emoji, or ""). All three describe the current `path` only: right after the path changes they are "loading" and
 * null until the new file has been read, never the old file's.
 */
Item {
  id: tf

  property string path: ""
  // What was last read, and for which path.
  property string readPath: ""
  property string readStatus: "loading"
  property var readTheme: null
  property string readEmoji: ""
  readonly property string status: tf.readPath === tf.path && tf.path !== "" ? tf.readStatus : "loading"
  readonly property var theme: tf.readPath === tf.path && tf.path !== "" ? tf.readTheme : null
  readonly property string emoji: tf.readPath === tf.path && tf.path !== "" ? tf.readEmoji : ""

  FileView {
    id: fileView
    path: tf.path
    watchChanges: true
    printErrors: false
    onFileChanged: reload()
    // A destroyed instance (a plugin reload) can still get its callbacks: they do nothing then.
    onLoaded: {
      if (!tf) return
      var t = null
      var raw = null
      // A theme is about 90 KiB; a far larger file is not parsed on the shell's thread.
      const body = text()
      if (body.length <= Logic.MAX_THEME_CHARS) {
        try { raw = JSON.parse(body) } catch (e) { raw = null }
      }
      t = raw === null ? null : Logic.normalizeTheme(raw)
      tf.readTheme = t
      tf.readEmoji = Logic.themeEmoji(raw)
      tf.readStatus = t ? "ok" : "invalid"
      tf.readPath = fileView.path
    }
    onLoadFailed: function(error) {
      if (!tf) return
      tf.readTheme = null
      tf.readEmoji = ""
      tf.readStatus = error === FileViewError.FileNotFound ? "missing" : "invalid"
      tf.readPath = fileView.path
    }
  }
}
