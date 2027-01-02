import QtQuick
import Quickshell.Io
import "../logic/index.mjs" as Logic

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
  property string readStatus: Logic.THEME_STATUS.loading
  property var readTheme: null
  property string readEmoji: ""
  // Whether what was last read is the current path's.
  readonly property bool current: tf.readPath === tf.path && tf.path !== ""
  readonly property string status: tf.current ? tf.readStatus : Logic.THEME_STATUS.loading
  readonly property var theme: tf.current ? tf.readTheme : null
  readonly property string emoji: tf.current ? tf.readEmoji : ""

  // Some editors empty the file, then write it: a read in between finds half a theme, and a change during a
  // read starts no other one. So a change is read once the file has been still for a moment. The first read, and
  // the one after a change of path, start at once from `path`.
  Timer { id: settled; interval: 100; onTriggered: fileView.reload() }

  FileView {
    id: fileView
    path: tf.path
    watchChanges: true
    printErrors: false
    onFileChanged: settled.restart()
    // A destroyed instance (a plugin reload) can still get its callbacks: they do nothing then.
    onLoaded: {
      if (!tf) return
      const r = Logic.parseThemeText(text())
      tf.readTheme = r.theme
      tf.readEmoji = r.emoji
      tf.readStatus = r.status
      tf.readPath = fileView.path
    }
    onLoadFailed: function(error) {
      if (!tf) return
      tf.readTheme = null
      tf.readEmoji = ""
      tf.readStatus = Logic.themeReadFailure(error === FileViewError.FileNotFound)
      tf.readPath = fileView.path
    }
  }
}
