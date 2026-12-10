import QtQuick
import "../Logic.js" as Logic

/**
 * A theme's character for the current phase: plays the phase's frames (an intro once, then the
 * loop from `loopFrom`), jolts once when the meeting starts or, with an intro, when the loop
 * starts (if the theme asks), and fades out when the phase has no art, still showing its last
 * frame instead of vanishing mid-fade. A theme object that draws the same art (an open card's
 * update) keeps the animation where it is.
 *
 * Tense starts at its first frame only when its intro fits the time it has, else at `loopFrom`
 * (Logic.tenseStartFrame): every restart goes through firstFrame().
 *
 * In: `theme` (normalized), `phase`, `startMs` and `tenseThresholdMs` (the card's), `running`
 * (the card is open), `cell` (pixel size).
 * Out: `hasArt`, for the card to make room; reset() and maybeShake() for the card to call.
 */
Item {
  id: sprite

  property var theme: Logic.normalizeTheme({})
  property string phase: "relaxed"
  property real startMs: 0
  property real tenseThresholdMs: 0
  // When the frames last restarted for a reason other than the phase: arrival, mode switch, new art.
  property real restartMs: 0
  property bool running: false
  property int cell: 6

  readonly property var spec: sprite.theme.phases[sprite.phase]
  readonly property bool hasArt: sprite.theme.cols > 0 && sprite.spec.frames.length > 0

  property int frameIndex: 0
  property real shakeX: 0
  readonly property var rows: sprite.hasArt ? Logic.frameAt(sprite.spec.frames, sprite.frameIndex) : null
  property var shown: ({ cols: 0, rows: 0, palette: ({}), grid: [] })
  // The theme shown before the last change, to tell new art from a fresh copy of the same.
  property var previousTheme: null

  width: sprite.theme.cols * sprite.cell
  height: sprite.theme.rows * sprite.cell

  onRowsChanged: if (sprite.rows) sprite.shown = { cols: sprite.theme.cols, rows: sprite.theme.rows, palette: sprite.theme.palette, grid: sprite.rows }
  // A phase change keeps restartMs, so a scheduled boundary is judged on the schedule.
  onPhaseChanged: { sprite.frameIndex = sprite.firstFrame(); sprite.maybeShake() }
  onThemeChanged: {
    if (!Logic.sameArt(sprite.previousTheme, sprite.theme)) {
      sprite.restartMs = Date.now()
      sprite.frameIndex = sprite.firstFrame()
    }
    sprite.previousTheme = sprite.theme
  }

  /** The frame the phase starts on: in tense, the loop when the intro does not fit (Logic.tenseStartFrame). */
  function firstFrame(): int {
    if (sprite.phase !== "tense") return 0
    return Logic.tenseStartFrame(sprite.spec, Logic.tenseWindowMs(sprite.startMs, sprite.tenseThresholdMs, sprite.restartMs))
  }

  /**
   * For a card that just opened or switched mode: start from the phase's first frame (in tense,
   * loopFrom when the intro no longer fits: firstFrame), no leftover jolt.
   *
   * @param nowMs The instant of the restart, epoch milliseconds.
   */
  function reset(nowMs: real): void {
    shake.stop()
    sprite.shakeX = 0
    sprite.restartMs = nowMs
    sprite.frameIndex = sprite.firstFrame()
    // A new frame 0 gets its full frameMs, not what was left of the running tick.
    if (frameTimer.running) frameTimer.restart()
  }

  /** Jolts once on showing the phase, if the card is open and the phase asks for it (Logic.joltOnEnter). */
  function maybeShake(): void {
    if (sprite.running && sprite.hasArt && Logic.joltOnEnter(sprite.phase, sprite.spec)) shake.restart()
  }

  /** Moves to the next frame, jolting when an intro hands over to its loop (Logic.joltOnStep). */
  function step(): void {
    var from = sprite.frameIndex
    sprite.frameIndex = Logic.nextFrame(from, sprite.spec.frames.length, sprite.spec.loopFrom)
    if (Logic.joltOnStep(sprite.phase, sprite.spec, from, sprite.frameIndex)) shake.restart()
  }

  // One sideways jolt: four 40 ms steps of one cell.
  SequentialAnimation {
    id: shake
    NumberAnimation { target: sprite; property: "shakeX"; to: sprite.cell; duration: 40 }
    NumberAnimation { target: sprite; property: "shakeX"; to: -sprite.cell; duration: 40 }
    NumberAnimation { target: sprite; property: "shakeX"; to: sprite.cell; duration: 40 }
    NumberAnimation { target: sprite; property: "shakeX"; to: 0; duration: 40 }
  }

  Timer {
    id: frameTimer
    interval: sprite.spec.frameMs
    running: sprite.running && sprite.hasArt && sprite.spec.frames.length > 1
    repeat: true
    onTriggered: sprite.step()
  }

  PixelSprite {
    x: sprite.shakeX
    cols: sprite.shown.cols
    rows: sprite.shown.rows
    colors: sprite.shown.palette
    grid: sprite.shown.grid
    cell: sprite.cell
    opacity: sprite.hasArt ? 1 : 0
    Behavior on opacity { NumberAnimation { duration: 180; easing.type: Easing.OutCubic } }
  }
}
