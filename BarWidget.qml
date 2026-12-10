import QtQuick
import Quickshell
import Quickshell.Io
import qs.Commons
import qs.Ui
import "components"
import "Logic.js" as Logic

/**
 * The bar icon and its settings panel. Terms follow docs/glossary.md.
 *
 * The panel's content comes from the service's status (Logic.panelModel): through the shell's
 * `serviceFor` on Omarchy's own bar, and on a bar that gives no service object (a replacement
 * bar) through the `ominous` IPC commands a terminal uses, run as argument lists, never through
 * a shell. The commands are the service's own (`command()`), so both paths behave the same.
 *
 * In: `bar`, `moduleName` (the plugin ID) from the bar host.
 * Out: commands to the service; "Open config" starts the desktop's editor on ominous.json.
 */
BarWidget {
  id: root

  readonly property string pluginId: root.moduleName || "io.github.tuland.ominous"
  readonly property string configPath: Quickshell.env("HOME") + "/.config/omarchy/ominous.json"
  // The md-bomb glyph (U+F0691), the same in every state.
  readonly property string icon: "\uDB81\uDE91"

  property bool panelOpen: false
  // Looked up again whenever the panel opens: the service may register after the widget.
  property var service: null
  // The parsed `status` reply on the IPC path; null until one arrived.
  property var ipcStatus: null
  // Commands waiting for the IPC process, as [verb, spec] pairs, run one at a time in order.
  property var queue: []
  property real nowMs: Date.now()

  readonly property var status: root.service && typeof root.service.statusObject === "function"
                                ? root.service.statusObject() : root.ipcStatus
  readonly property var model: Logic.panelModel(root.status, root.nowMs)

  implicitWidth: button.implicitWidth
  implicitHeight: button.implicitHeight

  /** Closes the panel; the panel calls it on a click elsewhere. */
  function close(): void { root.panelOpen = false }

  /** Opens or closes the panel, looking the service up again and reading the status first. */
  function togglePanel(): void {
    if (root.panelOpen) {
      root.close()
      return
    }
    root.findService()
    root.nowMs = Date.now()
    if (!root.service) root.readStatus()
    settingsPanel.forget()
    // OmaCal's calendars, fresh for the Calendars menu.
    root.send("calendars", "")
    root.panelOpen = true
  }

  /** Looks up the service through the bar's scoped shell; null on a bar that gives none. */
  function findService(): void {
    const shell = root.bar ? root.bar.shell : null
    root.service = shell && typeof shell.serviceFor === "function" ? shell.serviceFor(root.pluginId) : null
  }

  /** Asks for the status on the IPC path, unless a read is on its way. */
  function readStatus(): void {
    if (!statusProc.running) statusProc.running = true
  }

  /**
   * Sends one command from the panel: to the service, else through IPC.
   *
   * @param verb One of set, reset, mode, theme, pin, exclude, include, test.
   * @param spec Its argument.
   */
  function send(verb: string, spec: string): void {
    if (root.service && typeof root.service.command === "function") {
      root.service.command(verb, spec)
      return
    }
    root.queue = root.queue.concat([[verb, spec]])
    root.runQueue()
  }

  /** Starts the next queued IPC command, if none is running. */
  function runQueue(): void {
    if (commandProc.running || root.queue.length === 0) return
    const next = root.queue[0]
    root.queue = root.queue.slice(1)
    // A command without an argument takes none: the shell's IPC refuses a call with an extra one.
    commandProc.command = next[1] === "" ? ["omarchy-shell", "ominous", next[0]] : ["omarchy-shell", "ominous", next[0], next[1]]
    commandProc.running = true
  }

  // The status on the IPC path: at most 256 KiB is read; anything unreadable keeps the last one.
  Process {
    id: statusProc
    command: ["omarchy-shell", "ominous", "status"]
    stdout: StdioCollector { id: statusOut; waitForEnd: true }
    onExited: function(exitCode) {
      if (!root) return
      if (exitCode !== 0) return
      const text = statusOut.text
      if (text.length > 262144) return
      try { root.ipcStatus = JSON.parse(text) } catch (e) { return }
    }
  }

  Process {
    id: commandProc
    onExited: {
      if (!root) return
      root.readStatus()
      root.runQueue()
    }
  }

  // While the panel is open: the header's time stays current, and on the IPC path the status too.
  Timer {
    interval: 5000
    running: root.panelOpen
    repeat: true
    onTriggered: {
      root.nowMs = Date.now()
      if (!root.service) root.readStatus()
    }
  }

  WidgetButton {
    id: button
    anchors.fill: parent
    bar: root.bar
    text: root.icon
    tooltipText: root.model.tooltip
    onPressed: function(mouseButton) { root.togglePanel() }
  }

  KeyboardPanel {
    id: panel
    anchorItem: button
    bar: root.bar
    owner: root
    open: root.panelOpen
    centerOnBar: false
    contentWidth: panel.fittedContentWidth(Style.space(380))
    contentHeight: panel.fittedContentHeight(settingsPanel.implicitHeight)

    SettingsPanel {
      id: settingsPanel
      width: parent ? parent.width : 0
      model: root.model
      bar: root.bar
      onCommand: function(verb, spec) { root.send(verb, spec) }
      // The path is one argument of a list: no shell reads it.
      onOpenConfig: Quickshell.execDetached(["omarchy-launch-editor", root.configPath])
    }
  }
}
