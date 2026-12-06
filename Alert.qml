import Quickshell
import Quickshell.Hyprland
import Quickshell.Io
import Quickshell.Wayland
import QtQuick
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "components"
import "Logic.js" as Logic

/**
 * The alert overlay: a large card in the middle of the focused monitor, over a dimmed
 * screen. It stays until dismissed or until the meeting ends (or, for a card that says its
 * meeting was removed, declined or moved, until its countdown runs out): a corner toast is
 * exactly what gets missed. The decisions are in Logic.js; this file wires them to the window, the keys
 * and the state file.
 *
 * In: `shell` and `manifest` from the plugin host; a payload through open().
 * Out: hides itself through `shell.hide`; writes the mode to ~/.local/state/ominous/state.json.
 */
Item {
  id: root

  property string omarchyPath: Quickshell.env("OMARCHY_PATH")
  readonly property string stateDir: Quickshell.env("HOME") + "/.local/state/ominous"
  property var shell: null
  property var manifest: null

  // ---- What the current alert is about (from the payload; see Logic.normalizePayload)
  property bool opened: false
  property string title: ""
  property real startMs: 0
  property real endMs: 0
  property string location: ""
  property string calendar: ""
  property string url: ""
  // The recognized join hosts (from the config, cleaned by Logic.hostList), and what the link's
  // host makes of them.
  property var joinHosts: []
  // The card's monitor (a Quickshell screen), or null while it has none; and the compositor's
  // entry for it, null until Hyprland lists that monitor. The window shows only with both.
  property var targetScreen: null
  readonly property var targetMonitor: {
    // A destroyed screen may still be truthy: read its name only while Quickshell lists it.
    if (Quickshell.screens.indexOf(root.targetScreen) < 0) return null
    const monitors = Hyprland.monitors.values
    for (let i = 0; i < monitors.length; i++)
      if (monitors[i].name === root.targetScreen.name) return monitors[i]
    return null
  }
  // null = the theme's menu scrim; a number = that opacity over the theme background.
  property var dim: null
  property int leadSeconds: 60
  property int tenseSeconds: 15
  property bool fullTenseIntro: false
  // The effective tense threshold in ms (Logic.tenseThresholdMs), fixed when the card arrives;
  // only a mode switch while relaxed moves it, and only earlier (Logic.latchedTenseThresholdMs).
  property real tenseThresholdMs: 15000
  // "professional" | "playful", and the normalized theme of each (Service.qml).
  property string mode: "professional"
  property var themes: ({})
  // What changed in the calendar since the card first opened (Logic.normalizeNotice), or null,
  // and when its countdown closes the card (0 for never).
  property var notice: null
  property real closesAtMs: 0

  // ---- Time and input
  property real nowMs: Date.now()
  property real openedAtMs: 0
  // The last key swallowed by the guard: typing keeps the card guarded (Logic.isGuarded).
  property real guardKeyMs: 0
  readonly property int inputGuardMs: 1000
  readonly property bool guarded: Logic.isGuarded(root.openedAtMs, root.guardKeyMs, root.nowMs, root.inputGuardMs)
  // 0 = Join, 1 = Dismiss. Arrows and Tab move it, Enter/Space activate it.
  property int selected: 0

  // ---- Look
  readonly property var theme: root.themes[root.mode] || Logic.normalizeTheme({})
  readonly property string phase: Logic.phase(root.startMs, root.nowMs, root.tenseThresholdMs / 1000)
  readonly property var phaseSpec: root.theme.phases[root.phase]
  readonly property bool started: root.phase === "angry"
  readonly property var target: Logic.joinTarget(root.url, root.joinHosts)
  readonly property real progressFraction: Logic.progress(root.startMs, root.endMs, root.nowMs, root.leadSeconds)

  readonly property color cardColor: Commons.Color.notifications.background
  readonly property color textColor: Commons.Color.notifications.text
  readonly property color mutedColor: Util.alpha(root.textColor, 0.6)
  readonly property int hero: Style.font.displayLarge
  readonly property int cell: Math.max(3, Math.round(Style.space(5)))
  // Width the sprite takes from the card: it grows by this much, the text column keeps its size.
  // The countdown's descent that its letters never reach in this phase (Logic.unusedDescent):
  // taken off the countdown and given to the gap before the buttons, so the line under the
  // countdown sits close to the digits and the card keeps its height.
  readonly property real countdownSlack: {
    var ink = countdownMetrics.tightBoundingRect(Logic.countdownSample(root.started))
    return Logic.unusedDescent(countdownMetrics.descent, ink.y + ink.height)
  }
  property real spriteReserve: sprite.hasArt ? root.theme.cols * root.cell + Style.space(24) : 0
  Behavior on spriteReserve { enabled: root.opened; NumberAnimation { duration: 180; easing.type: Easing.OutCubic } }

  /**
   * The theme's color for a phase (a palette role or hex), else the default: accent, accent
   * tinted toward urgent, urgent. The Omarchy palette has no warning role, and a blend stays
   * coherent with every theme.
   *
   * @param name "relaxed", "tense" or "angry".
   */
  function phaseColor(name: string): color {
    var fallback = name === "relaxed" ? Commons.Color.accent
                 : name === "tense" ? Qt.tint(Commons.Color.accent, Util.alpha(Commons.Color.urgent, 0.5))
                 : Commons.Color.urgent
    var token = root.theme.phases[name].color
    return token !== "" ? Commons.Color.flatColor(token, fallback) : fallback
  }

  // Follows the phase; the Behavior is off while closed so a new alert opens in
  // its color instead of fading from the last alert's.
  property color signalColor: root.phaseColor(root.phase)
  Behavior on signalColor { enabled: root.opened; ColorAnimation { duration: 300 } }

  // ---- Entry points (the shell calls open/close; the card calls the rest)

  /**
   * Shows the card for a payload. Called by the shell's summon.
   *
   * @param payloadJson The payload as JSON; anything unreadable gets defaults.
   */
  function open(payloadJson: string): void {
    var raw = null
    try { raw = JSON.parse(payloadJson || "{}") } catch (e) { raw = null }
    var p = Logic.normalizePayload(raw)
    root.title = p.title
    root.startMs = p.startMs
    root.endMs = p.endMs
    root.location = p.location
    root.calendar = p.calendar
    root.url = p.url
    root.joinHosts = p.joinHosts
    root.selected = Logic.initialSelection(root.url, root.target.recognized)
    root.dim = p.dim
    root.leadSeconds = p.leadSeconds
    root.tenseSeconds = p.tenseSeconds
    root.fullTenseIntro = p.fullTenseIntro
    root.mode = p.mode
    root.themes = p.themes
    root.notice = p.notice

    root.targetScreen = root.focusedScreen()
    root.nowMs = Date.now()
    root.openedAtMs = root.nowMs
    root.closesAtMs = p.notice && p.notice.closeInSeconds > 0 ? root.openedAtMs + p.notice.closeInSeconds * 1000 : 0
    root.guardKeyMs = 0
    // A notice on an open card only updates its details: no new threshold, intro or jolt.
    var arriving = Logic.isNewCard(root.opened, p.notice)
    // The threshold is latched on arrival, from the theme on screen; updates keep it.
    if (arriving) {
      root.tenseThresholdMs = Logic.tenseThresholdMs(root.tenseSeconds, root.fullTenseIntro,
                                                     Logic.tenseIntroMs(root.theme.phases.tense), root.startMs - root.openedAtMs)
      sprite.reset(root.openedAtMs)
    }
    root.opened = true
    // An alert that opens late is already angry: it jolts on arrival too.
    if (arriving) sprite.maybeShake()
    Qt.callLater(function() { keyCatcher.forceActiveFocus() })
  }

  /** A Quickshell screen as Logic reads it: its name and logical size. */
  function screenInfo(s: var): var {
    return { name: String(s.name || ""), width: Number(s.width), height: Number(s.height) }
  }

  /**
   * The monitor a card goes to now: the focused one, else the first real one listed
   * (Logic.pickScreen), or null when no real monitor is connected.
   */
  function focusedScreen(): var {
    var screens = Quickshell.screens
    var mon = Hyprland.focusedMonitor
    var i = Logic.pickScreen(screens.map(root.screenInfo), mon ? String(mon.name) : null)
    return i < 0 ? null : screens[i]
  }

  /**
   * Follows the monitors while the card is open: when its monitor is no longer listed or is a
   * placeholder (Logic.isRealScreen), or it has none, it drops it, lets Quickshell close the old
   * window, then takes the focused one. Showing the window takes the keyboard and restarts the
   * guard (panel.onVisibleChanged).
   */
  function followScreens(): void {
    if (!root.opened) return
    if (Quickshell.screens.indexOf(root.targetScreen) >= 0 && Logic.isRealScreen(root.screenInfo(root.targetScreen))) return
    root.targetScreen = null
    Qt.callLater(function() {
      if (!root.opened || root.targetScreen !== null) return
      root.targetScreen = root.focusedScreen()
    })
  }

  /** Hides the card. Called by the shell. */
  function close(): void {
    root.opened = false
  }

  /** Hides the card and tells the shell the overlay is done. */
  function dismiss(): void {
    root.opened = false
    if (root.shell && typeof root.shell.hide === "function")
      root.shell.hide((root.manifest && root.manifest.id) || "io.github.tuland.ominous")
  }

  /**
   * Whether input is ignored right now. Keys and clicks decide with the clock of the moment, not
   * with `guarded`, which follows the 250 ms tick and could swallow a key just after a pause.
   */
  function guardedNow(): bool {
    return Logic.isGuarded(root.openedAtMs, root.guardKeyMs, Date.now(), root.inputGuardMs)
  }

  /** Opens the join link in the browser, then dismisses. Does nothing without a link. */
  function join(): void {
    if (root.url === "") return
    Quickshell.execDetached(["omarchy-launch-browser", root.url])
    root.dismiss()
  }

  /** What Enter does: join or dismiss, by the selection (see Logic.activation). */
  function activate(): void {
    if (Logic.activation(root.selected, root.url) === "join") root.join()
    else root.dismiss()
  }

  /** Restyles the open card at once, replays the character's intro, and remembers the choice for later alerts. */
  function toggleMode(): void {
    // One instant for the phase, the time left and the sprite's restart.
    var now = Date.now()
    var next = root.mode === "playful" ? "professional" : "playful"
    var introMs = Logic.tenseIntroMs((root.themes[next] || Logic.normalizeTheme({})).phases.tense)
    var leftMs = root.startMs - now
    root.tenseThresholdMs = Logic.latchedTenseThresholdMs(
      Logic.phase(root.startMs, now, root.tenseThresholdMs / 1000), root.tenseThresholdMs,
      Logic.tenseThresholdMs(root.tenseSeconds, root.fullTenseIntro, introMs, leftMs), introMs, leftMs)
    root.mode = next
    sprite.reset(now)
    saveDir.running = true
  }

  /** A time as HH:mm. */
  function formatTime(ms: real): string { return Qt.formatTime(new Date(ms), "HH:mm") }

  // ---- The mode's state file: the service watches it, this overlay is its
  // only writer. `ominous.json` is never touched.
  Process {
    id: saveDir
    command: ["mkdir", "-p", root.stateDir]
    // A destroyed instance (a plugin reload) can still get its callbacks: they do nothing then.
    onExited: {
      if (!root) return
      stateFile.setText(JSON.stringify({ mode: root.mode }) + "\n")
    }
  }

  FileView {
    id: stateFile
    path: root.stateDir + "/state.json"
    atomicWrites: true
    printErrors: false
    onSaveFailed: {
      if (!root) return
      console.log("ominous: could not save the mode")
    }
  }

  Timer {
    interval: 250
    running: root.opened
    repeat: true
    onTriggered: {
      root.nowMs = Date.now()
      if (Logic.shouldClose(root.endMs, root.closesAtMs, root.nowMs)) root.dismiss()
    }
  }

  Connections {
    target: Quickshell
    /** A monitor was added or removed: the open card may have to move (followScreens). */
    function onScreensChanged(): void { root.followScreens() }
  }

  // ---- The window
  PanelWindow {
    id: panel
    visible: root.opened && root.targetScreen !== null && root.targetMonitor !== null
    screen: root.targetScreen
    anchors { top: true; bottom: true; left: true; right: true }
    color: "transparent"
    WlrLayershell.namespace: "ominous-alert"
    WlrLayershell.layer: WlrLayer.Overlay
    WlrLayershell.keyboardFocus: WlrKeyboardFocus.Exclusive
    exclusionMode: ExclusionMode.Ignore
    // Each time the card can be seen (opened, or moved to another monitor): take the keyboard and
    // ignore input for a moment, since it appears under someone who may be typing (keyCatcher
    // starts the guard again whenever the keyboard comes back). openedAtMs and
    // closesAtMs stay, so a move does not lengthen a closing countdown.
    // The guard starts at once, so no key already queued gets through before the focus is taken.
    onVisibleChanged: if (visible) {
      root.guardKeyMs = Date.now()
      Qt.callLater(function() { if (panel.visible) keyCatcher.forceActiveFocus() })
    }

    Rectangle {
      anchors.fill: parent
      color: root.dim === null ? Commons.Color.menu.scrim : Util.alpha(Commons.Color.background, root.dim)
    }

    MouseArea {
      anchors.fill: parent
      onClicked: if (!root.guardedNow()) root.dismiss()
    }

    BorderSurface {
      id: card
      // The text column is always `textWidth` wide; a sprite adds its reserve on top.
      readonly property real textWidth: Math.min(Style.space(560), panel.width - Style.gapsOut * 8)
      width: Math.min(card.textWidth + root.spriteReserve, panel.width - Style.gapsOut * 8)
      // Tall enough for the text column and for the sprite beside it, whichever reaches lower.
      height: Math.max(content.implicitHeight, sprite.hasArt ? sprite.y + sprite.height - content.y : 0)
              + card.contentTopInset + card.contentBottomInset
      // Whole pixels, so the sprite's cells never straddle two screen pixels.
      x: Math.round((panel.width - card.width) / 2)
      y: Math.round((panel.height - card.height) / 2)
      radius: Style.cornerRadius
      color: root.cardColor
      borderSpec: Border.surfaceSpec("notifications", "border", Commons.Color.notifications.border, Math.max(2, Style.space(3)))
      padding: Style.space(28)

      MouseArea { anchors.fill: parent; onClicked: {} }

      Item {
        id: keyCatcher
        anchors.fill: parent
        focus: true
        // The keyboard coming back (an unlock, after a card opened under the lock) starts the guard
        // again: the key that ended the password may follow at once.
        onActiveFocusChanged: if (activeFocus) root.guardKeyMs = Date.now()
        Keys.priority: Keys.BeforeItem
        Keys.onPressed: function(event) {
          event.accepted = true
          if (root.guardedNow()) {
            root.guardKeyMs = Date.now()
            return
          }
          if (event.key === Qt.Key_Return || event.key === Qt.Key_Enter || event.key === Qt.Key_Space) root.activate()
          else if (event.key === Qt.Key_Escape) root.dismiss()
          else if (event.key === Qt.Key_M) root.toggleMode()
          else if (event.key === Qt.Key_Left || event.key === Qt.Key_Right
                   || event.key === Qt.Key_Tab || event.key === Qt.Key_Backtab)
            root.selected = Logic.nextSelection(root.selected, root.url)
        }
      }

      // In the bottom padding, so it takes no layout space; inset to the
      // content, which also keeps it clear of the rounded corners.
      ProgressLine {
        visible: root.theme.progress
        x: card.contentLeftInset
        width: card.width - card.contentLeftInset - card.contentRightInset
        y: card.height - card.borderBottom - Style.space(10) - height
        fraction: root.progressFraction
        fillColor: root.signalColor
        trackColor: Util.alpha(root.textColor, 0.12)
        animated: root.opened && !root.guarded
      }

      PhaseSprite {
        id: sprite
        x: Math.round(card.contentLeftInset)
        // Centred on the text from the title to the last line before the buttons (Logic.spriteTop).
        y: content.y + Logic.spriteTop(titleText.y + titleText.topPadding, buttonsGap.y, sprite.height, 0)
        theme: root.theme
        phase: root.phase
        startMs: root.startMs
        tenseThresholdMs: root.tenseThresholdMs
        running: root.opened
        cell: root.cell
      }

      // The countdown's font, measured for countdownSlack.
      FontMetrics {
        id: countdownMetrics
        font: countdownText.font
      }

      Column {
        id: content
        x: card.contentLeftInset + root.spriteReserve
        y: card.contentTopInset
        width: card.width - card.contentLeftInset - card.contentRightInset - root.spriteReserve
        // Grouped rhythm: each line carries the gap above it, so a hidden line takes its gap along.
        spacing: 0

        Item {
          width: parent.width
          height: Math.max(headline.implicitHeight, modeControl.height)

          Text {
            id: headline
            anchors.left: parent.left
            anchors.right: modeControl.left
            anchors.rightMargin: Style.space(12)
            anchors.verticalCenter: parent.verticalCenter
            text: (root.started ? "MEETING STARTED" : "MEETING") + (root.calendar ? "  ·  " + root.calendar : "")
            textFormat: Text.PlainText
            color: root.mutedColor
            font.family: Style.font.family
            font.pixelSize: Style.font.body
            font.letterSpacing: 1.5
            maximumLineCount: 1
            elide: Text.ElideRight
            // Calendar text: combining marks stacked on a letter must not draw outside the line.
            clip: true
          }

          ModeSwitch {
            id: modeControl
            anchors.right: parent.right
            anchors.verticalCenter: parent.verticalCenter
            checked: root.mode === "playful"
            textColor: root.textColor
            mutedColor: root.mutedColor
            accent: root.signalColor
            onToggled: if (!root.guardedNow()) root.toggleMode()
          }
        }

        Text {
          id: titleText
          width: parent.width
          topPadding: Style.space(10)
          text: root.title
          textFormat: Text.PlainText
          color: root.textColor
          font.family: Style.font.family
          font.pixelSize: Math.round(root.hero * 1.3)
          font.bold: true
          wrapMode: Text.Wrap
          maximumLineCount: 3
          elide: Text.ElideRight
          clip: true
        }

        Text {
          width: parent.width
          topPadding: Style.space(6)
          text: root.formatTime(root.startMs) + (root.endMs > 0 ? " – " + root.formatTime(root.endMs) : "")
                + (root.location ? "   " + root.location : "")
          textFormat: Text.PlainText
          color: root.mutedColor
          font.family: Style.font.family
          font.pixelSize: Style.font.heading
          maximumLineCount: 1
          elide: Text.ElideRight
          clip: true
        }

        Text {
          id: countdownText
          width: parent.width
          height: countdownText.implicitHeight - root.countdownSlack
          topPadding: Style.space(16)
          text: Logic.countdown(root.startMs, root.nowMs)
          textFormat: Text.PlainText
          color: root.signalColor
          font.family: Style.font.family
          font.pixelSize: Math.round(root.hero * 2)
          font.bold: true
          // "started 12:34 ago" is wider than the card at this size.
          fontSizeMode: Text.HorizontalFit
          minimumPixelSize: Style.font.title
        }

        // What changed in the calendar, with the countdown when the card closes by itself; it
        // adds nothing to the layout when there is no notice. Built by Logic.noticeText from a
        // fixed vocabulary, never from calendar text.
        Text {
          visible: root.notice !== null
          width: parent.width
          topPadding: Style.space(4)
          text: Logic.noticeText(root.notice, root.nowMs, root.closesAtMs)
          textFormat: Text.PlainText
          color: root.signalColor
          font.family: Style.font.family
          font.pixelSize: Style.font.title
          font.bold: true
          maximumLineCount: 1
          elide: Text.ElideRight
          clip: true
        }

        // The theme's one-liner for this phase; it adds nothing to the layout when there is none.
        Text {
          visible: root.phaseSpec.caption !== ""
          width: parent.width
          topPadding: Style.space(4)
          text: root.phaseSpec.caption
          textFormat: Text.PlainText
          // The text color: the phase color stays on the countdown, the notice and the buttons.
          color: root.textColor
          font.family: Style.font.family
          font.pixelSize: Style.font.title
          maximumLineCount: 1
          elide: Text.ElideRight
          clip: true
        }

        // The gap before the buttons; its top is also where the sprite's text band ends.
        Item {
          id: buttonsGap
          width: 1
          height: Style.space(18) + root.countdownSlack
        }

        Row {
          spacing: Style.space(12)

          ActionButton {
            visible: root.url !== ""
            label: "Join on " + root.target.label
            current: root.selected === 0
            accent: root.signalColor
            cardColor: root.cardColor
            textColor: root.textColor
            mutedColor: root.mutedColor
            onActivated: if (!root.guardedNow()) root.join()
          }

          LinkNotice {
            visible: root.url !== "" && !root.target.recognized
            anchors.verticalCenter: parent.verticalCenter
            text: Logic.unknownLinkTip(root.target.host)
            showWhile: root.selected === 0
            active: root.opened
            bounds: card
            textColor: root.textColor
            mutedColor: root.mutedColor
          }

          ActionButton {
            label: "Dismiss"
            current: root.selected === 1
            accent: root.signalColor
            cardColor: root.cardColor
            textColor: root.textColor
            mutedColor: root.mutedColor
            onActivated: if (!root.guardedNow()) root.dismiss()
          }
        }

        Text {
          width: parent.width
          topPadding: Style.space(6)
          elide: Text.ElideRight
          text: (root.url !== "" ? "← →  choose    " : "") + "Enter  confirm    Esc  dismiss    M  mode"
          textFormat: Text.PlainText
          color: root.mutedColor
          font.family: Style.font.family
          font.pixelSize: Style.font.caption
        }
      }
    }
  }
}
