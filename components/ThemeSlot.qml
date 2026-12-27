import QtQuick
import "../logic/index.mjs" as Logic

/**
 * The theme one mode uses: the user's `<name>.json`, else the plugin's, else the mode's
 * default (see Logic.pickTheme). All three files stay watched, so adding or fixing a theme
 * takes effect without a restart.
 *
 * In: `mode`, `name`, `userDir`, `shippedDir`.
 * Out: `theme` (never null) and `picked` (with the error, if any).
 */
Item {
  id: slot

  property string mode: ""
  property string name: ""
  property string userDir: ""
  property string shippedDir: ""

  readonly property string fallbackName: Logic.FALLBACK_THEMES[slot.mode] || ""
  readonly property var picked: Logic.pickTheme(slot.name,
    { status: userFile.status, theme: userFile.theme },
    { status: shippedFile.status, theme: shippedFile.theme },
    { status: defaultFile.status, theme: defaultFile.theme })
  // While nothing has loaded yet, plain defaults rather than nothing.
  readonly property var theme: slot.picked.theme || Logic.normalizeTheme({})

  // Empty until the service has tried to create the user's folder, so the file is watched from the start;
  // empty too while the slot has no name yet (the service not ready), never "<dir>/.json".
  ThemeFile { id: userFile; path: slot.userDir && slot.name ? slot.userDir + "/" + slot.name + ".json" : "" }
  ThemeFile { id: shippedFile; path: slot.name ? slot.shippedDir + "/" + slot.name + ".json" : "" }
  ThemeFile { id: defaultFile; path: slot.shippedDir + "/" + slot.fallbackName + ".json" }
}
