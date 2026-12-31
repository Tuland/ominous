import QtQuick
import qs.Ui
import "../view/index.mjs" as View

/**
 * A menu of ticks that applies them once, as it closes: each save rebuilds the panel's rows, which
 * would close the menu after every tick. When nothing was sent, the ticks in use come back.
 *
 * In: `options`, the menu's entries; `inUse`, the ticks in use; `apply`, called with the ticks as
 * the menu closes after a change, gives whether it sent anything; `texts`, for the menu's own words,
 * Omarchy's in the language shown.
 */
MultiSelect {
  id: menu

  required property Texts texts
  property var inUse: []
  property var apply: function(ticks) { return false }
  // The ticks since the menu opened, or null when none changed.
  property var picked: null

  showLabel: false
  placeholderText: menu.texts.ofOmarchy("common.search")
  emptyText: menu.texts.ofOmarchy("common.noOptions")
  noSelectionText: menu.texts.ofOmarchy("common.noneSelected")
  values: menu.inUse
  onChanged: function(v) { menu.picked = v }
  onPopupOpenChanged: {
    if (menu.popupOpen || menu.picked === null) return
    const ticks = menu.picked
    menu.picked = null
    // A tick replaces the binding of `values`, so it is made again.
    if (!menu.apply(ticks)) menu.values = Qt.binding(function() { return menu.inUse })
  }

  /** What the closed menu says, in place of Omarchy's own function of this name. */
  function selectionLabel(): string {
    const names = Array.from(menu.values).map(value => menu.resolvedOptions.find(option => option.value === String(value))?.label ?? String(value))
    return View.ticksLabel(menu.texts, names, menu.texts.ofOmarchy("multiSelect.selectedCount", names.length))
  }

  /** Closes the menu without applying its ticks. */
  function forget(): void {
    menu.picked = null
    menu.close()
  }
}
