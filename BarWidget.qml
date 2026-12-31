import QtQuick
import QtQuick.Controls
import Quickshell
import Quickshell.Hyprland
import Quickshell.Io
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "components"
import "logic/index.mjs" as Logic
import "view/index.mjs" as View

/**
 * The bar icon and its settings panel. Terms follow docs/glossary.md.
 *
 * The panel's content comes from the service's status (View.panelModel): through the shell's
 * `serviceFor` on Omarchy's own bar, and on a bar that gives no service object (a replacement
 * bar) through the `ominous` IPC commands a terminal uses, run as argument lists, never through
 * a shell. The commands are the service's own (`command()`), so both paths behave the same.
 *
 * During a demo (the service's `demoScene`), the widget on the focused monitor opens its panel,
 * or takes over the open one, with the scene's look, tells the service where the panel card is
 * (`notePanelRect`), and closes it when the demo ends; closing it first ends the demo. Only with
 * the service object: on the IPC path the panel never opens by itself.
 *
 * In: `bar`, `moduleName` (the plugin ID) from the bar host.
 * Out: commands to the service; "Open config" starts the desktop's editor on ominous.json, and
 * "Terminal commands" Omarchy's floating terminal on `omarchy-shell ominous help`, both from
 * fixed argument lists. The reply of a save or a reset of every setting goes to the panel.
 */
BarWidget {
  id: root

  readonly property string pluginId: root.moduleName || "io.github.tuland.ominous"
  readonly property string configPath: Quickshell.env("HOME") + "/" + Logic.CONFIG_PATH
  // The md-bomb glyph (U+F0691), the same in every state.
  readonly property string icon: "\uDB81\uDE91"

  // English until a status says that the user asked for more; a demo may ask for its own language.
  readonly property Texts texts: Texts {
    allowAi: root.status?.config?.allowAiTranslations === true
    asked: root.status?.demo?.language ?? ""
  }

  property bool panelOpen: false
  // Looked up as the widget loads, every 5 s until found, and whenever the panel opens: the
  // service may register after the widget.
  property var service: null
  // The service's demo scene, "" for none; always "" on the IPC path.
  readonly property string demoScene: root.service && typeof root.service.demoScene === "string" ? root.service.demoScene : ""
  // This widget opened (or took over) its panel for the running demo.
  property bool holdingDemo: false
  // What the demo's view shows at its top (Logic.DEMO_SCENES, `look.top`).
  property string demoTop: ""
  // The parsed `status` reply on the IPC path; null until one arrived.
  property var ipcStatus: null
  // Commands waiting for the IPC process, as [verb, spec] pairs, run one at a time in order.
  property var queue: []
  // The one the IPC process runs now.
  property var running: []
  property real nowMs: Date.now()

  readonly property var status: root.service && typeof root.service.statusObject === "function"
                                ? root.serviceStatus(root.demoScene, root.service.demoStartMs) : root.ipcStatus
  readonly property var model: View.panelModel(root.texts, root.status, root.nowMs)

  implicitWidth: button.implicitWidth
  implicitHeight: button.implicitHeight

  /** Closes the panel; the panel calls it on a click elsewhere. Closing a demo's panel ends the demo. */
  function close(): void {
    root.panelOpen = false
    if (!root.holdingDemo) return
    root.holdingDemo = false
    if (root.service && typeof root.service.cmdDemo === "function") root.service.cmdDemo("0")
  }

  /**
   * The service's status, for a binding that passes the demo's scene.
   *
   * @param scene The demo's scene; only read so the binding follows a demo starting and ending.
   * @param startMs When the demo began; only read so a new demo of the same scene is followed too.
   * @returns The status.
   */
  function serviceStatus(scene: string, startMs: real): var { return root.service.statusObject() }

  /**
   * Whether this widget's bar is on the monitor Hyprland has focused.
   *
   * @returns Whether it is.
   */
  function onFocusedMonitor(): bool {
    const focused = Hyprland.focusedMonitor
    return !!focused && !!panel.screen && focused.name === panel.screen.name
  }

  /**
   * Follows the service's demo. On the focused monitor it opens the panel, or takes over the
   * open one, with nothing of before left in it (forget), the scene's look and its top in view;
   * never through togglePanel(), which asks OmaCal for its calendars. The widget holding the
   * demo applies a new scene, and closes its panel when the demo ends.
   */
  function followDemo(): void {
    if (root.demoScene === "") {
      if (!root.holdingDemo) return
      root.holdingDemo = false
      root.close()
      return
    }
    // Another monitor's panel is closed: it would show the scene beside what was typed or
    // replied in it before.
    if (!root.holdingDemo && !root.onFocusedMonitor()) {
      root.panelOpen = false
      return
    }
    const look = root.service.statusObject().demo.look
    // First, so opening "More settings" below does not scroll to it by itself.
    root.holdingDemo = true
    root.demoTop = typeof look.top === "string" ? look.top : ""
    root.nowMs = Date.now()
    settingsPanel.forget()
    settingsPanel.moreOpen = look.moreOpen === true
    root.panelOpen = true
    Qt.callLater(root.showDemoTop)
    Qt.callLater(root.reportRect)
  }

  /**
   * Scrolls the demo's top to the top of the view, as far as the content allows. Run again as
   * the content or the view changes height, so the rows laid out late are counted.
   */
  function showDemoTop(): void {
    if (!root.holdingDemo) return
    revealMore.stop()
    scroller.contentY = Math.max(0, Math.min(settingsPanel.sectionY(root.demoTop), scroller.contentHeight - scroller.height))
  }

  onDemoSceneChanged: root.followDemo()

  /**
   * Tells the service where the panel card is while this widget holds the demo: its rectangle
   * once its height has settled, else null.
   */
  function reportRect(): void {
    if (!root.holdingDemo || !root.service || typeof root.service.notePanelRect !== "function") return
    const screen = panel.screen
    const t = panel.cardTarget
    const settled = root.panelOpen && !!screen && Math.abs(panel.drawnHeight - panel.contentHeight) < 0.5
    root.service.notePanelRect(settled ? { x: t.x, y: t.y, width: t.width, height: t.height } : null,
                               Style.cornerRadius, screen ? screen.devicePixelRatio : 1, screen ? screen.name : "")
  }

  Component.onCompleted: root.findService()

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
   * Shows one line in the panel.
   *
   * @param line The line, its names already cleaned.
   */
  function showReply(line: string): void { settingsPanel.reply = line }

  /**
   * Sends one command from the panel: to the service, else through IPC. After a save or a reset
   * of every setting the panel shows a line of its own for the outcome, or on the IPC path, which
   * gives no outcome, the reply as printed.
   *
   * @param verb One of set, reset, save, mode, theme, pin, exclude, include, test.
   * @param spec Its argument.
   */
  function send(verb: string, spec: string): void {
    if (root.service && typeof root.service.command === "function") {
      const outcome = root.service.command(verb, spec)
      // Refused during a demo: the row shows the scene's value again, not what was clicked.
      if (root.holdingDemo) settingsPanel.snapBack()
      if (root.shown(verb, spec)) root.showReply(View.resultLine(root.texts, verb, outcome))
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

  // The status on the IPC path: collected whole and refused over 256 KiB; anything unreadable keeps
  // the last one.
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

  // A command's reply: collected whole and cut to its first 4 KiB; the panel shows one cleaned line
  // of it.
  Process {
    id: commandProc
    stdout: StdioCollector { id: commandOut; waitForEnd: true }
    onExited: {
      if (!root) return
      if (root.shown(root.running[0], root.running[1])) root.showReply(Logic.cleanText(commandOut.text.slice(0, 4096), View.RESULT_LINE_MAX))
      // Refused during a demo: the row shows the status's value again, not what was clicked. A demo
      // that began after the last status read needs nothing: the next read builds the rows again.
      if (root.status && root.status.demoScene) settingsPanel.snapBack()
      root.readStatus()
      root.runQueue()
    }
  }

  // The service may register after the widget: looked up until found.
  Timer {
    interval: 5000
    running: !root.service
    repeat: true
    onTriggered: root.findService()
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

  // KeyboardPanel handles cardTargetChanged itself: a Connections leaves its handler alone.
  Connections {
    target: panel
    /** The card moved or grew: tell the service during a demo. */
    function onCardTargetChanged(): void { root.reportRect() }
    /** The content changed height: the card is not settled until it follows. */
    function onContentHeightChanged(): void { root.reportRect() }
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
      // The direction of the language shown, over the one KeyboardPanel takes from Omarchy's.
      LayoutMirroring.enabled: root.texts.rightToLeft
      LayoutMirroring.childrenInherit: true
      width: parent ? parent.width : 0
      height: panel.contentHeight - panel.verticalContentInset
      contentWidth: scroller.width
      contentHeight: settingsPanel.implicitHeight
      clip: true
      boundsBehavior: Flickable.StopAtBounds
      // During a demo the scene's top stays in view while the rows are laid out.
      onContentHeightChanged: root.showDemoTop()
      onHeightChanged: root.showDemoTop()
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
        /** Scrolls "More settings" to the top once it opens; not for a demo, which shows the top. */
        function onMoreOpenChanged(): void {
          if (!settingsPanel.moreOpen || root.holdingDemo) return
          Qt.callLater(function() {
            revealMore.to = Math.max(0, Math.min(settingsPanel.moreY, scroller.contentHeight - scroller.height))
            revealMore.restart()
          })
        }
      }

    SettingsPanel {
      id: settingsPanel
      // Beside the scroll bar, never under it: the bar is on the left from right to left.
      readonly property real barRoom: scroller.interactive ? scrollBar.width + Style.spacing.sm : 0
      x: root.texts.rightToLeft ? settingsPanel.barRoom : 0
      width: scroller.width - settingsPanel.barRoom
      texts: root.texts
      model: root.model
      demo: root.holdingDemo
      bar: root.bar
      viewTop: scroller.contentY
      viewHeight: scroller.height
      onCommand: function(verb, spec) { root.send(verb, spec) }
      onCloseRequested: root.close()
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
