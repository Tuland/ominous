import QtQuick
import QtQuick.Controls
import Quickshell
import Quickshell.Io
import qs.Commons
import qs.Commons as Commons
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
 * Out: commands to the service; "Open config" starts the desktop's editor on ominous.json, and
 * "Terminal commands" Omarchy's floating terminal on `omarchy-shell ominous help`, both from
 * fixed argument lists. The reply of a save or a reset of every setting goes to the panel.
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
  // The one the IPC process runs now.
  property var running: []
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
   * Whether the panel shows a command's reply: a save, or a reset of every setting.
   *
   * @param verb The command.
   * @param spec Its argument.
   * @returns Whether to show it.
   */
  function shown(verb: string, spec: string): bool { return verb === "save" || (verb === "reset" && spec === "all") }

  /**
   * Sends one command from the panel: to the service, else through IPC. The reply of a save or
   * a reset of every setting is shown in the panel, the same on both paths.
   *
   * @param verb One of set, reset, save, mode, theme, pin, exclude, include, test.
   * @param spec Its argument.
   */
  function send(verb: string, spec: string): void {
    if (root.service && typeof root.service.command === "function") {
      const reply = root.service.command(verb, spec)
      if (root.shown(verb, spec)) settingsPanel.reply = Logic.cleanText(reply, 300)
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
    root.running = next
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

  // A command's reply: at most 4 KiB is read, and the panel shows one cleaned line of it.
  Process {
    id: commandProc
    stdout: StdioCollector { id: commandOut; waitForEnd: true }
    onExited: {
      if (!root) return
      if (root.shown(root.running[0], root.running[1])) settingsPanel.reply = Logic.cleanText(commandOut.text.slice(0, 4096), 300)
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
    // At most this tall, well inside any screen: with More settings open the rest scrolls.
    contentHeight: panel.fittedContentHeight(settingsPanel.implicitHeight, Style.space(720))
    // The panel takes the keyboard, so a confirmation gets Esc before the panel does.
    focusTarget: settingsPanel

    Flickable {
      id: scroller
      width: parent ? parent.width : 0
      height: panel.contentHeight - panel.verticalContentInset
      contentWidth: scroller.width
      contentHeight: settingsPanel.implicitHeight
      clip: true
      boundsBehavior: Flickable.StopAtBounds
      interactive: scroller.contentHeight > scroller.height
      // Always shown while the content is taller, so the rest is clearly below.
      ScrollBar.vertical: ScrollBar { id: scrollBar; policy: scroller.interactive ? ScrollBar.AlwaysOn : ScrollBar.AlwaysOff }

      WheelScroll { flickable: scroller }

      // Opening "More settings" scrolls it to the top, so what it opened is in view.
      NumberAnimation {
        id: revealMore
        target: scroller
        property: "contentY"
        duration: 220
        easing.type: Easing.OutCubic
      }
      Connections {
        target: settingsPanel
        /** Scrolls "More settings" to the top once it opens. */
        function onMoreOpenChanged(): void {
          if (!settingsPanel.moreOpen) return
          Qt.callLater(function() {
            revealMore.to = Math.max(0, Math.min(settingsPanel.moreY, scroller.contentHeight - scroller.height))
            revealMore.restart()
          })
        }
      }

    SettingsPanel {
      id: settingsPanel
      // Beside the scroll bar, never under it.
      width: scroller.width - (scroller.interactive ? scrollBar.width + Style.spacing.sm : 0)
      model: root.model
      bar: root.bar
      viewTop: scroller.contentY
      viewHeight: scroller.height
      onCommand: function(verb, spec) { root.send(verb, spec) }
      // The path is one argument of a list: no shell reads it.
      onOpenConfig: Quickshell.execDetached(["omarchy-launch-editor", root.configPath])
      // Fixed words only: the launcher joins them into one command line, nothing to expand. After
      // the list, an interactive shell stays open there to try the commands.
      onTerminalCommands: Quickshell.execDetached(["omarchy-launch-floating-terminal-with-presentation", "omarchy-shell", "ominous", "help;", "exec", "bash"])
    }
    }

    // A soft fade at the bottom while more of the panel is below.
    EdgeMist {
      anchors.bottom: scroller.bottom
      width: scroller.width
      height: Style.space(28)
      edge: "bottom"
      tint: Commons.Color.popups.background
      visible: scroller.interactive && !scroller.atYEnd
    }
  }
}
