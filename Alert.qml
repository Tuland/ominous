import Quickshell
import Quickshell.Hyprland
import Quickshell.Io
import Quickshell.Wayland
import QtQuick
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "components"
import "logic/index.mjs" as Logic
import "view/index.mjs" as View

/**
 * The alert overlay: a large card in the middle of the focused monitor, over a dimmed
 * screen; or, set aside, the same card on another monitor with no veil and without the
 * keyboard. It stays until dismissed or until the meeting ends (or, for a card that says its
 * meeting was removed, declined, made quiet or moved, until its countdown runs out): a corner toast is
 * exactly what gets missed. The decisions are in logic/; this file wires them to the window, the keys
 * and the state file.
 *
 * In: `shell` and `manifest` from the plugin host; a payload through open().
 * Out: hides itself through `shell.hide`; writes the mode to ~/.local/state/ominous/state.json.
 *
 * Terms follow docs/glossary.md.
 */
Item {
  id: root

  property string omarchyPath: Quickshell.env("OMARCHY_PATH")
  readonly property string stateDir: Quickshell.env("HOME") + "/" + Logic.STATE_DIR
  property var shell: null
  property var manifest: null

  readonly property Texts texts: Texts { allowAi: root.allowAiTranslations; asked: root.language }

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
  property bool allowAiTranslations: false
  // The language of this card alone, "" for Omarchy's (`preview`, a screenshot).
  property string language: ""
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
  // The card's monitor's name while Quickshell lists it, else "".
  readonly property string targetName: Quickshell.screens.indexOf(root.targetScreen) >= 0 ? String(root.targetScreen.name) : ""
  // Set aside on another monitor: no veil, no keyboard, only the card takes clicks (place()).
  // "Set aside" in the docs: the card on another monitor, no veil, no keyboard.
  property bool aside: false
  // The screen place() puts the card on at the next event loop; null = the focused one then.
  property var pendingScreen: null
  // The monitor a card set aside came from: Back returns there (the focused one if it is gone).
  // Not simply the focused monitor: the focus follows the mouse, so clicking Back would focus the
  // card's own monitor.
  property var originScreen: null
  // Whether Next monitor has another real monitor to go to (Logic.nextScreen).
  readonly property bool canMove: Logic.nextScreen(Quickshell.screens.map(root.screenInfo), root.targetName) >= 0
  // Bring a card set aside back when its meeting starts (from the config, through the payload).
  property bool returnWhenStarted: false
  // The veil (glossary). null = the veil of Omarchy's theme, its `menu.scrim` color; a number = that opacity over the theme background.
  property var dim: null
  property int leadSeconds: 60
  property int tenseSeconds: 15
  property bool fullTenseIntro: false
  // The effective tense threshold in ms (Logic.tenseThresholdMs), fixed when the card arrives;
  // only a mode switch while relaxed moves it, and only earlier (Logic.latchedTenseThresholdMs).
  property real tenseThresholdMs: 15000
  // "professional" | "playful", and the normalized theme of each (Service.qml).
  property string mode: Logic.MODE.professional
  property var themes: ({})
  // What changed in the calendar since the card first opened (Logic.normalizeNotice), or null,
  // and when its countdown closes the card (0 for never).
  property var notice: null
  property real closesAtMs: 0
  // A card held still for a screenshot (Logic.normalizeStill), or null: its drawing time stays
  // at still.nowMs and its sprite shows still.frame. Input keeps the real clock.
  property var still: null

  // ---- Time and input
  // The time the card draws with: the real clock, or still.nowMs on a still card.
  property real nowMs: Date.now()
  property real openedAtMs: 0
  // The last key swallowed by the guard: typing keeps the card guarded (Logic.isGuarded).
  property real guardKeyMs: 0
  // Whether the guard's line was logged since it last started: one line per start, not per key.
  property bool guardLogged: false
  readonly property int inputGuardMs: 1000
  readonly property bool guarded: Logic.isGuarded(root.openedAtMs, root.guardKeyMs, root.nowMs, root.inputGuardMs)
  // 0 = Join, 1 = Dismiss. Arrows and Tab move it, Enter/Space activate it.
  property int selected: 0

  // ---- Look
  readonly property var theme: root.themes[root.mode] || Logic.normalizeTheme({})
  readonly property string phase: Logic.phase(root.startMs, root.nowMs, root.tenseThresholdMs / 1000)
  readonly property var phaseSpec: root.theme.phases[root.phase]
  readonly property bool started: root.phase === Logic.PHASE.angry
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
    var ink = countdownMetrics.tightBoundingRect(View.countdownSample(root.texts, root.started))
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
    var fallback = name === Logic.PHASE.relaxed ? Commons.Color.accent
                 : name === Logic.PHASE.tense ? Qt.tint(Commons.Color.accent, Util.alpha(Commons.Color.urgent, 0.5))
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
    // Before startMs and nowMs, which can turn the phase angry: onStartedChanged must already see
    // this payload's key and closing countdown (an update that crosses the start with a closing
    // notice must not bring a card set aside back).
    // Two instants: the real one times the input guard; the drawing one (fixed on a still card)
    // everything the card shows. A payload without still makes the card normal again.
    var now = Date.now()
    var drawMs = p.still ? p.still.nowMs : now
    root.still = p.still
    root.returnWhenStarted = p.returnWhenStarted
    root.openedAtMs = now
    root.guardKeyMs = 0
    root.guardLogged = false
    root.closesAtMs = Logic.closingUntil(p, drawMs)
    root.title = p.title
    root.startMs = p.startMs
    root.endMs = p.endMs
    root.location = p.location
    root.calendar = p.calendar
    root.url = p.url
    root.joinHosts = p.joinHosts
    root.allowAiTranslations = p.allowAiTranslations
    root.language = p.language
    root.selected = Logic.initialSelection(root.url, root.target.recognized)
    root.dim = p.dim
    root.leadSeconds = p.leadSeconds
    root.tenseSeconds = p.tenseSeconds
    root.fullTenseIntro = p.fullTenseIntro
    root.mode = p.mode
    root.themes = p.themes
    root.notice = p.notice

    // A new card goes on the focused monitor as a normal card; an update keeps where it is.
    var arriving = Logic.isNewCard(root.opened, p.notice)
    if (arriving) root.place(root.focusedScreen(), false)
    root.nowMs = drawMs
    // A notice on an open card only updates its details: no new threshold, intro or jolt.
    // The threshold is latched on arrival, from the theme on screen; updates keep it.
    if (arriving) {
      root.tenseThresholdMs = Logic.tenseThresholdMs(root.tenseSeconds, root.fullTenseIntro,
                                                     Logic.tenseIntroMs(root.theme.phases.tense), root.startMs - drawMs)
      sprite.reset(drawMs)
    }
    root.opened = true
    // An alert that opens late is already angry: it jolts on arrival too.
    if (arriving) sprite.maybeShake()
    Qt.callLater(function() { if (!root.aside) keyCatcher.forceActiveFocus() })
  }

  /** A Quickshell screen as Logic reads it: its name, position and logical size. */
  function screenInfo(s: var): var {
    return { name: String(s.name || ""), x: Number(s.x), y: Number(s.y), width: Number(s.width), height: Number(s.height) }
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
   * placeholder (Logic.isRealScreen), or it has none, it moves the card through place(): a card
   * set aside comes back as with Back (the monitor it came from, else the focused one), any other
   * card goes to the focused monitor. Showing the window takes the keyboard and restarts the guard
   * (panel.onVisibleChanged). Any other change of monitors leaves the card where it is.
   */
  function followScreens(): void {
    if (!root.opened) return
    if (Quickshell.screens.indexOf(root.targetScreen) >= 0 && Logic.isRealScreen(root.screenInfo(root.targetScreen))) return
    if (root.aside) root.back()
    else root.place(null, false)
  }

  /**
   * Puts the card on a monitor, set aside or not. Every change of monitor or of `aside` comes
   * here: it drops the screen, so Quickshell closes the window, and sets it again at the next
   * event loop (applyPlace), so the window comes back with the keyboard mode of its state and
   * starts the input guard (panel.onVisibleChanged).
   *
   * @param screen The Quickshell screen, or null for the focused one at that moment.
   * @param aside Whether the card is set aside there.
   */
  function place(screen: var, aside: bool): void {
    root.aside = aside
    root.pendingScreen = screen
    root.targetScreen = null
    // Qt.callLater runs a function once per event loop: the last place() wins.
    Qt.callLater(root.applyPlace)
  }

  /** Second half of place(): the pending screen while it is still a real one, else the focused one. */
  function applyPlace(): void {
    if (!root.opened || root.targetScreen !== null) return
    var s = root.pendingScreen
    root.pendingScreen = null
    root.targetScreen = s !== null && Quickshell.screens.indexOf(s) >= 0 && Logic.isRealScreen(root.screenInfo(s))
                        ? s : root.focusedScreen()
  }

  /** Sets the card aside on the next real monitor (Logic.nextScreen); nothing with only one. */
  function moveAside(): void {
    var screens = Quickshell.screens
    var i = Logic.nextScreen(screens.map(root.screenInfo), root.targetName)
    if (i < 0) return
    root.originScreen = root.targetScreen
    root.place(screens[i], true)
  }

  /**
   * Brings a card set aside back, as a normal card, to the monitor it was set aside from; place()
   * takes the focused one instead when that monitor is gone.
   */
  function back(): void {
    root.place(root.originScreen, false)
  }

  // A card set aside comes back when its meeting starts (Logic.returnsFromAside).
  onStartedChanged: if (Logic.returnsFromAside({ started: root.started, opened: root.opened, aside: root.aside,
                                                 returnWhenStarted: root.returnWhenStarted, closesAtMs: root.closesAtMs })) root.back()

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
    const g = Logic.isGuarded(root.openedAtMs, root.guardKeyMs, Date.now(), root.inputGuardMs)
    // Called only on input: an ignored input logs one line per start of the guard.
    if (g && !root.guardLogged) {
      root.guardLogged = true
      console.log("ominous: " + Logic.guardLine().line)
    }
    return g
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
    // One instant for the phase, the time left and the sprite's restart: the drawing one.
    var now = root.still ? root.still.nowMs : Date.now()
    var next = Logic.otherMode(root.mode)
    var introMs = Logic.tenseIntroMs((root.themes[next] || Logic.normalizeTheme({})).phases.tense)
    var leftMs = root.startMs - now
    root.tenseThresholdMs = Logic.latchedTenseThresholdMs(
      Logic.phase(root.startMs, now, root.tenseThresholdMs / 1000), root.tenseThresholdMs,
      Logic.tenseThresholdMs(root.tenseSeconds, root.fullTenseIntro, introMs, leftMs), introMs, leftMs)
    root.mode = next
    sprite.reset(now)
    saveDir.running = true
  }

  // ---- The mode's state file: the service watches it; this overlay and the service (from the
  // bar panel) both write it, each replacing it whole. `ominous.json` is written only by the
  // service's `save`.
  Process {
    id: saveDir
    command: ["mkdir", "-p", root.stateDir]
    // A destroyed instance (a plugin reload) can still get its callbacks: they do nothing then.
    onExited: {
      if (!root) return
      stateFile.setText(Logic.modeStateText(root.mode))
    }
  }

  FileView {
    id: stateFile
    path: root.stateDir + "/state.json"
    atomicWrites: true
    printErrors: false
    onSaveFailed: {
      if (!root) return
      console.warn("ominous: " + Logic.saveFailedLine("state.json", "").line)
    }
  }

  Timer {
    interval: 250
    running: root.opened
    repeat: true
    // A still card keeps its drawing time and never closes by itself.
    onTriggered: {
      if (root.still) return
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
    WlrLayershell.keyboardFocus: root.aside ? WlrKeyboardFocus.None : WlrKeyboardFocus.Exclusive
    // Set aside, only the card takes clicks; the rest of the monitor works as usual.
    mask: root.aside ? cardRegion : null
    exclusionMode: ExclusionMode.Ignore
    // Each time the card can be seen (opened, or moved to another monitor): take the keyboard and
    // ignore input for a moment, since it appears under someone who may be typing (keyCatcher
    // starts the guard again whenever the keyboard comes back). openedAtMs and
    // closesAtMs stay, so a move does not lengthen a closing countdown.
    // The guard starts at once, so no key already queued gets through before the focus is taken.
    onVisibleChanged: if (visible) {
      root.guardKeyMs = Date.now()
      root.guardLogged = false
      Qt.callLater(function() { if (panel.visible && !root.aside) keyCatcher.forceActiveFocus() })
    }

    Region {
      id: cardRegion
      item: card
    }

    Rectangle {
      anchors.fill: parent
      visible: !root.aside
      color: root.dim === null ? Commons.Color.menu.scrim : Util.alpha(Commons.Color.background, root.dim)
    }

    MouseArea {
      anchors.fill: parent
      enabled: !root.aside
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
      // Turns round anchors, rows and the alignment of the texts; what is placed by `x` follows by hand.
      LayoutMirroring.enabled: root.texts.rightToLeft
      LayoutMirroring.childrenInherit: true

      MouseArea { anchors.fill: parent; onClicked: {} }

      Item {
        id: keyCatcher
        anchors.fill: parent
        focus: true
        // The keyboard coming back (an unlock, after a card opened under the lock) starts the guard
        // again: the key that ended the password may follow at once.
        onActiveFocusChanged: if (activeFocus) { root.guardKeyMs = Date.now(); root.guardLogged = false }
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
          else if (event.key === Qt.Key_N) root.moveAside()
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
        // guarded follows nowMs, which a still card holds: not animated there (nothing moves).
        animated: root.opened && !root.still && !root.guarded
      }

      PhaseSprite {
        id: sprite
        x: Math.round(root.texts.rightToLeft ? card.width - card.contentRightInset - sprite.width : card.contentLeftInset)
        // Centred on the text from the title to the last line before the buttons (Logic.spriteTop).
        y: content.y + Logic.spriteTop(titleText.y + titleText.topPadding, buttonsGap.y, sprite.height, 0)
        theme: root.theme
        phase: root.phase
        startMs: root.startMs
        tenseThresholdMs: root.tenseThresholdMs
        running: root.opened
        pinnedFrame: root.still ? root.still.frame : -1
        cell: root.cell
      }

      // The countdown's font, measured for countdownSlack.
      FontMetrics {
        id: countdownMetrics
        font: countdownText.font
      }

      Column {
        id: content
        x: card.contentLeftInset + (root.texts.rightToLeft ? 0 : root.spriteReserve)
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
            text: View.headline(root.texts, root.started, root.calendar)
            textFormat: Text.PlainText
            horizontalAlignment: Text.AlignLeft
            color: root.mutedColor
            font.family: Style.font.family
            font.pixelSize: Style.font.body
            // Never between letters that a script joins, or hangs from one line.
            font.letterSpacing: Logic.hasJoinedLetters(headline.text) ? 0 : 1.5
            maximumLineCount: 1
            elide: Text.ElideRight
            // Calendar text: combining marks stacked on a letter must not draw outside the line.
            clip: true
          }

          ModeSwitch {
            id: modeControl
            anchors.right: parent.right
            anchors.verticalCenter: parent.verticalCenter
            label: View.text(root.texts, "ui.card.mode.playful")
            checked: root.mode === Logic.MODE.playful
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
          text: View.cardTitle(root.texts, root.title)
          textFormat: Text.PlainText
          horizontalAlignment: Text.AlignLeft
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
          text: View.timeLine(root.texts, root.startMs, root.endMs, root.location)
          textFormat: Text.PlainText
          horizontalAlignment: Text.AlignLeft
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
          text: View.countdown(root.texts, root.startMs, root.nowMs)
          textFormat: Text.PlainText
          horizontalAlignment: Text.AlignLeft
          color: root.signalColor
          font.family: Style.font.family
          font.pixelSize: Math.round(root.hero * 2)
          font.bold: true
          // "started 12:34 ago" is wider than the card at this size.
          fontSizeMode: Text.HorizontalFit
          minimumPixelSize: Style.font.title
        }

        // What changed in the calendar, with the countdown when the card closes by itself; it
        // adds nothing to the layout when there is no notice. Built by View.noticeText from a
        // fixed vocabulary, never from calendar text.
        Text {
          visible: root.notice !== null
          width: parent.width
          topPadding: Style.space(4)
          text: View.noticeText(root.texts, root.notice, root.nowMs, root.closesAtMs)
          textFormat: Text.PlainText
          horizontalAlignment: Text.AlignLeft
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
          horizontalAlignment: Text.AlignLeft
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

        // The warning about a link Ominous does not recognize: whole, so it wraps, and right over
        // the button that shows the address.
        Text {
          visible: text !== ""
          width: parent.width
          bottomPadding: Style.space(10)
          text: View.linkWarning(root.texts, root.target)
          textFormat: Text.PlainText
          horizontalAlignment: Text.AlignLeft
          color: root.signalColor
          font.family: Style.font.family
          font.pixelSize: Style.font.title
          font.bold: true
          wrapMode: Text.Wrap
        }

        // Wraps: beside a long host, the other buttons go together to a second line in the card.
        Flow {
          id: buttons
          width: parent.width
          spacing: Style.space(12)

          ActionButton {
            visible: root.url !== ""
            maxWidth: buttons.width
            label: View.text(root.texts, "ui.card.button.join", [root.target.label])
            current: root.selected === 0
            accent: root.signalColor
            cardColor: root.cardColor
            textColor: root.textColor
            mutedColor: root.mutedColor
            onActivated: if (!root.guardedNow()) root.join()
          }

          Row {
            spacing: buttons.spacing

            ActionButton {
              label: View.text(root.texts, "ui.card.button.dismiss")
              current: root.selected === 1
              accent: root.signalColor
              cardColor: root.cardColor
              textColor: root.textColor
              mutedColor: root.mutedColor
              onActivated: if (!root.guardedNow()) root.dismiss()
            }

            // Outside the Join/Dismiss cycle, like the mode switch: a click, or N for Next monitor.
            ActionButton {
              visible: root.aside || root.canMove
              label: View.text(root.texts, root.aside ? "ui.card.button.back" : "ui.card.button.nextMonitor")
              current: false
              accent: root.signalColor
              cardColor: root.cardColor
              textColor: root.textColor
              mutedColor: root.mutedColor
              onActivated: if (!root.guardedNow()) { if (root.aside) root.back(); else root.moveAside() }
            }
          }
        }

        Text {
          width: parent.width
          topPadding: Style.space(6)
          elide: Text.ElideRight
          // Set aside, the card has no keyboard: the text and the phase color say so.
          text: View.keyHints(root.texts, { aside: root.aside, hasLink: root.url !== "", canMove: root.canMove })
          textFormat: Text.PlainText
          horizontalAlignment: Text.AlignLeft
          color: root.aside ? root.signalColor : root.mutedColor
          font.family: Style.font.family
          // Larger while aside, so the eye does not skip it.
          font.pixelSize: root.aside ? Style.font.body : Style.font.caption
        }
      }
    }
  }
}
