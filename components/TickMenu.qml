import QtQuick
import qs.Ui

/**
 * A menu of ticks that applies them once, as it closes: each save rebuilds the panel's rows, which
 * would close the menu after every tick. When nothing was sent, the ticks in use come back.
 *
 * In: `options`, the menu's entries; `inUse`, the ticks in use; `apply`, called with the ticks as
 * the menu closes after a change, gives whether it sent anything.
 */
MultiSelect {
  id: menu

  property var inUse: []
  property var apply: function(ticks) { return false }
  // The ticks since the menu opened, or null when none changed.
  property var picked: null

  showLabel: false
  values: menu.inUse
  onChanged: function(v) { menu.picked = v }
  onPopupOpenChanged: {
    if (menu.popupOpen || menu.picked === null) return
    const ticks = menu.picked
    menu.picked = null
    // A tick replaces the binding of `values`, so it is made again.
    if (!menu.apply(ticks)) menu.values = Qt.binding(function() { return menu.inUse })
  }

  /** Closes the menu without applying its ticks. */
  function forget(): void {
    menu.picked = null
    menu.close()
  }
}
