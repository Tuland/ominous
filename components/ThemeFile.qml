import QtQuick
import Quickshell.Io
import "../Logic.js" as Logic

/**
 * One theme file, watched: its normalized content, or why there is none. "missing" is a
 * normal answer for the user's folder, which usually has no files.
 *
 * In: `path`.
 * Out: `status` ("loading", "ok", "missing" or "invalid") and `theme` (normalized, or null).
 */
Item {
  id: tf

  property string path: ""
  property string status: "loading"
  property var theme: null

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
      tf.theme = t
      tf.status = t ? "ok" : "invalid"
    }
    onLoadFailed: function(error) {
      if (!tf) return
      tf.theme = null
      tf.status = error === FileViewError.FileNotFound ? "missing" : "invalid"
    }
  }
}
