import QtQuick
import qs.Commons
import qs.Commons as Commons

/**
 * One of the card's buttons.
 *
 * In: `label`; `maxWidth`, past which the label wraps; `current`, the keyboard selection; the
 * colors.
 * Out: `activated()` on a click; the card decides whether its input guard lets it through.
 */
Rectangle {
  id: btn

  property string label: ""
  property real maxWidth: Infinity
  property bool current: false
  property color accent: Commons.Color.accent
  property color cardColor: Commons.Color.notifications.background
  property color textColor: Commons.Color.notifications.text
  property color mutedColor: Util.alpha(btn.textColor, 0.6)
  // Both sides together.
  readonly property real sidePadding: Style.space(28)
  // One letter of the font's own, for withLatin alone: never shown.
  readonly property string latinLetter: "x"
  signal activated()

  width: Math.min(btnLabel.implicitWidth + btn.sidePadding, btn.maxWidth)
  // As tall as with a Latin letter in the label: a line of two fonts is taller, and the button beside may have one.
  height: Math.max(btnLabel.implicitHeight, withLatin.implicitHeight) + Style.space(14)
  radius: Style.cornerRadius
  color: btn.current ? btn.accent : (btnArea.containsMouse ? Util.alpha(btn.accent, 0.15) : "transparent")
  border.width: Math.max(1, Style.space(2))
  border.color: btn.current ? btn.accent : btn.mutedColor

  Text {
    id: btnLabel
    anchors.centerIn: parent
    width: Math.min(btnLabel.implicitWidth, btn.maxWidth - btn.sidePadding)
    text: btn.label
    wrapMode: Text.Wrap
    textFormat: Text.PlainText
    color: btn.current ? btn.cardColor : btn.textColor
    font.family: Style.font.family
    font.pixelSize: Style.font.title
    font.bold: btn.current
  }

  // Never shown: its height alone counts.
  Text {
    id: withLatin
    visible: false
    text: btn.label + btn.latinLetter
    textFormat: Text.PlainText
    font: btnLabel.font
  }

  MouseArea {
    id: btnArea
    anchors.fill: parent
    hoverEnabled: true
    onClicked: btn.activated()
  }
}
