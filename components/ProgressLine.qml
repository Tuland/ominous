import QtQuick
import qs.Commons
import qs.Commons as Commons

/**
 * A thin bar: a faint track and a fill of `fraction` in `fillColor`. With `animated` the fill
 * moves linearly over one 250 ms clock tick, so it looks continuous; turn it off while a card
 * opens so it does not sweep in.
 *
 * In: `fraction` (0..1), `fillColor`, `trackColor`, `animated`.
 * Out: nothing; it only draws.
 */
Rectangle {
  id: line

  property real fraction: 0
  property color fillColor: Commons.Color.accent
  property color trackColor: Util.alpha(Commons.Color.foreground, 0.12)
  property bool animated: true

  height: Math.max(2, Style.space(3))
  radius: height / 2
  color: line.trackColor

  Rectangle {
    anchors.left: parent.left
    width: line.width * line.fraction
    height: parent.height
    radius: parent.radius
    color: line.fillColor
    Behavior on width { enabled: line.animated; NumberAnimation { duration: 250 } }
  }
}
