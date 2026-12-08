import QtQuick
import Quickshell.Io
import "../Logic.js" as Logic

/**
 * One theme file, watched: its normalized content, or why there is none. "missing" is a
 * normal answer for the user's folder, which usually has no files.
 *
 * In: `path`.
 * Out: `status` ("loading", "ok", "missing" or "invalid") and `theme` (normalized, or null).
 * Both describe the current `path` only: right after the path changes they are "loading" and
 * null until the new file has been read, never the old file's.
 */
Item {
  id: tf

  property string path: ""
  // What was last read, and for which path.
  property string readPath: ""
  property string readStatus: "loading"
  property var readTheme: null
  readonly property string status: tf.readPath === tf.path && tf.path !== "" ? tf.readStatus : "loading"
  readonly property var theme: tf.readPath === tf.path && tf.path !== "" ? tf.readTheme : null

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
      try { t = Logic.normalizeTheme(JSON.parse(text())) } catch (e) { t = null }
      tf.readTheme = t
      tf.readStatus = t ? "ok" : "invalid"
      tf.readPath = fileView.path
    }
    onLoadFailed: function(error) {
      if (!tf) return
      tf.readTheme = null
      tf.readStatus = error === FileViewError.FileNotFound ? "missing" : "invalid"
      tf.readPath = fileView.path
    }
  }
}
