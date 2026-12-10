pragma ComponentBehavior: Bound
import QtQuick
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "../Logic.js" as Logic

/**
 * The bar panel's content: header, the sections of Logic.PANEL_ROWS, and the two buttons.
 * Every string comes from the model (Logic.panelModel) or Logic.PANEL_TEXT; every Text is
 * plain, one line and elided, since calendar names are free strings.
 *
 * Laid out as the shell's own panels: one left edge for everything, a PanelSectionHeader per
 * section, and each setting on one line (name left, control right, Reset between them when
 * the value was set here), with a caption, a menu or a list under it only when needed.
 *
 * In: `model` (Logic.panelModel), `bar`.
 * Out: `command(verb, spec)` for the service, `openConfig()`.
 */
Column {
  id: panel

  property var model: Logic.panelModel(null, 0)
  property QtObject bar: null

  // The playful group the user switched to, before choosing in it; "" = the one in use.
  property string playfulKind: ""
  // The user chose "Custom" for the veil and has not moved the slider yet.
  property bool veilCustom: false
  // The sections, replaced only when their content changes: the model is rebuilt every few
  // seconds (the header's time), and rebuilding the rows would close an open menu.
  property var sections: []
  property string sectionsText: ""

  signal command(string verb, string spec)
  // The user chose "Choose" for the calendars and has not ticked one yet.
  property bool calendarsChoose: false

  signal openConfig()

  /** Drops the choices made but not applied (a group, Custom, Choose), as the panel opens again. */
  function forget(): void {
    panel.playfulKind = ""
    panel.veilCustom = false
    panel.calendarsChoose = false
  }

  /**
   * Saves the Join hosts menu's ticks as the three difference keys, each only when it changed.
   *
   * @param ticked The menu's ticked values.
   * @param base The row's `base` (Logic.panelModel).
   */
  function saveJoinHosts(ticked: var, base: var): void {
    const next = Logic.joinDifferences(ticked, base)
    for (const key in next) {
      if (JSON.stringify(next[key]) !== JSON.stringify(base[key])) panel.command("set", key + " " + JSON.stringify(next[key]))
    }
  }

  onModelChanged: {
    const text = JSON.stringify(panel.model.sections)
    if (text === panel.sectionsText) return
    panel.sectionsText = text
    panel.sections = panel.model.sections
  }
  Component.onCompleted: {
    panel.sectionsText = JSON.stringify(panel.model.sections)
    panel.sections = panel.model.sections
  }

  /**
   * Two or three choices side by side, sharing the width equally.
   *
   * In: `options` ({ value, label }), `value`. Out: `picked(value)`.
   */
  component Choices: Row {
    id: choices
    property var options: []
    property string value: ""
    signal picked(string value)
    spacing: Style.spacing.sm

    Repeater {
      model: choices.options
      delegate: Button {
        required property var modelData
        width: choices.options.length > 0
          ? (choices.width - choices.spacing * (choices.options.length - 1)) / choices.options.length : 0
        text: modelData.label
        bordered: true
        selected: modelData.value === choices.value
        onClicked: choices.picked(modelData.value)
      }
    }
  }

  spacing: Style.space(12)

  // The header, at the scale of the shell's PanelHero: the name, then the next start, quieter.
  Column {
    width: panel.width
    spacing: Style.space(2)

    Text {
      width: parent.width
      text: panel.model.header.title
      textFormat: Text.PlainText
      elide: Text.ElideRight
      maximumLineCount: 1
      color: Commons.Color.foreground
      font.family: Style.font.family
      font.pixelSize: Style.font.title
      font.bold: true
    }

    Text {
      width: parent.width
      text: panel.model.header.line
      textFormat: Text.PlainText
      elide: Text.ElideRight
      maximumLineCount: 1
      color: Commons.Color.foreground
      opacity: 0.7
      font.family: Style.font.family
      font.pixelSize: Style.font.caption
    }
  }

  Repeater {
    model: panel.sections

    delegate: Column {
      id: section
      required property var modelData
      width: panel.width
      spacing: Style.space(6)

      PanelSeparator { width: section.width }

      PanelSectionHeader {
        width: section.width
        text: section.modelData.title
        elide: Text.ElideRight
        maximumLineCount: 1
      }

      Repeater {
        model: section.modelData.rows

        delegate: Column {
          id: row
          required property var modelData
          readonly property string control: row.modelData.control
          width: section.width
          spacing: Style.spacing.xs

          // The setting's line: name on the left; on the right its control when it fits on the
          // line (switch, seconds), and Reset before it when the value was set here.
          Item {
            id: line
            width: row.width
            implicitHeight: Math.max(rowLabel.implicitHeight, lineControl.implicitHeight,
                                     resetButton.visible ? resetButton.implicitHeight : 0)

            Text {
              id: rowLabel
              anchors.left: parent.left
              anchors.right: resetButton.visible ? resetButton.left : lineControl.left
              anchors.rightMargin: Style.spacing.sm
              anchors.verticalCenter: parent.verticalCenter
              text: row.modelData.label
                + (row.control === "veil" && row.modelData.percent !== null || row.control === "calendars" || row.control === "joinHosts"
                   ? Logic.PANEL_TEXT.separator + row.modelData.display : "")
              textFormat: Text.PlainText
              elide: Text.ElideRight
              maximumLineCount: 1
              color: Commons.Color.foreground
              font.family: Style.font.family
              font.pixelSize: Style.font.body
            }

            Button {
              id: resetButton
              visible: row.modelData.resettable === true
              anchors.right: lineControl.left
              anchors.rightMargin: lineControl.implicitWidth > 0 ? Style.spacing.sm : 0
              anchors.verticalCenter: parent.verticalCenter
              text: Logic.PANEL_TEXT.reset
              tooltipText: Logic.PANEL_TEXT.fromPanel
              onClicked: {
                if (row.control === "veil") panel.veilCustom = false
                if (row.control === "calendars") panel.calendarsChoose = false
                const keys = row.modelData.resetKeys || [row.modelData.key]
                keys.forEach(function(k) { panel.command("reset", k) })
              }
            }

            Row {
              id: lineControl
              anchors.right: parent.right
              anchors.verticalCenter: parent.verticalCenter
              spacing: Style.spacing.sm

              ToggleSwitch {
                visible: row.control === "toggle"
                anchors.verticalCenter: parent.verticalCenter
                checked: row.modelData.value === true
                onToggled: panel.command("set", row.modelData.key + " " + (row.modelData.value === true ? "false" : "true"))
              }

              NumberField {
                visible: row.control === "seconds"
                anchors.verticalCenter: parent.verticalCenter
                value: row.control === "seconds" ? row.modelData.value : 0
                from: 0
                to: 3600
                stepSize: 15
                onModified: function(v) { panel.command("set", row.modelData.key + " " + v) }
              }

              Text {
                visible: row.control === "seconds"
                anchors.verticalCenter: parent.verticalCenter
                text: row.modelData.unit || ""
                textFormat: Text.PlainText
                elide: Text.ElideRight
                maximumLineCount: 1
                color: Commons.Color.foreground
                opacity: 0.7
                font.family: Style.font.family
                font.pixelSize: Style.font.caption
              }
            }
          }

          // What the setting does, in one line, when the name alone does not say it.
          Text {
            visible: (row.modelData.tooltip || "") !== ""
            width: row.width
            text: row.modelData.tooltip || ""
            textFormat: Text.PlainText
            elide: Text.ElideRight
            maximumLineCount: 1
            color: Commons.Color.foreground
            opacity: 0.7
            font.family: Style.font.family
            font.pixelSize: Style.font.caption
          }

          // Calendars: all of them, or the ones ticked in a menu of OmaCal's (and the config's).
          Choices {
            id: calendarsChoice
            readonly property string choice: row.control !== "calendars" ? ""
              : panel.calendarsChoose || !row.modelData.all ? "choose" : "all"
            visible: row.control === "calendars"
            width: row.width
            options: row.control === "calendars" ? row.modelData.options : []
            value: calendarsChoice.choice
            onPicked: function(v) {
              if (v === calendarsChoice.choice) return
              if (v === "all") {
                panel.calendarsChoose = false
                panel.command("set", "calendars []")
              } else if (row.modelData.chooseStart.length > 0) {
                // Saved at once, so what the menu shows is what alerts.
                panel.calendarsChoose = true
                panel.command("set", "calendars " + JSON.stringify(row.modelData.chooseStart))
              }
            }
          }

          // The ticks are saved as the menu closes: each save rebuilds the rows, which would
          // close it after every tick.
          MultiSelect {
            id: calendarsMenu
            property var picked: null
            visible: calendarsChoice.choice === "choose"
            width: row.width
            showLabel: false
            options: row.control === "calendars" ? row.modelData.menu : []
            values: row.control === "calendars" ? row.modelData.value : []
            noSelectionText: Logic.PANEL_TEXT.allCalendars
            onChanged: function(v) { calendarsMenu.picked = v }
            onPopupOpenChanged: {
              if (calendarsMenu.popupOpen || calendarsMenu.picked === null) return
              const picked = calendarsMenu.picked
              calendarsMenu.picked = null
              // No tick left would mean all calendars: nothing is saved, and the ticks in use come back.
              if (picked.length === 0) {
                calendarsMenu.values = Qt.binding(function() { return row.control === "calendars" ? row.modelData.value : [] })
                return
              }
              panel.command("set", "calendars " + JSON.stringify(picked))
            }
          }

          MultiSelect {
            id: hostsMenu
            property var picked: null
            visible: row.control === "joinHosts"
            width: row.width
            showLabel: false
            options: row.control === "joinHosts" ? row.modelData.menu : []
            values: row.control === "joinHosts" ? row.modelData.value : []
            onChanged: function(v) { hostsMenu.picked = v }
            onPopupOpenChanged: {
              if (hostsMenu.popupOpen || hostsMenu.picked === null) return
              panel.saveJoinHosts(hostsMenu.picked, row.modelData.base)
              hostsMenu.picked = null
            }
          }

          // A host of the user's: the service checks it as joinHostsAdd in ominous.json.
          // Checked here first, so a typo stays in the field with a word on what is wrong.
          TextField {
            id: hostField
            property bool refused: false
            visible: row.control === "joinHosts"
            width: row.width
            placeholderText: Logic.PANEL_TEXT.addHost
            onTextChanged: hostField.refused = false
            onAccepted: {
              const checked = Logic.checkHostList([hostField.text])
              if (hostField.text.trim() === "") return
              if (checked.hosts.length === 0) {
                hostField.refused = true
                return
              }
              panel.command("set", "joinHostsAdd " + JSON.stringify(row.modelData.base.joinHostsAdd.concat(checked.hosts)))
              hostField.text = ""
            }
          }

          Text {
            visible: hostField.visible && hostField.refused
            width: row.width
            text: Logic.PANEL_TEXT.badHost
            textFormat: Text.PlainText
            elide: Text.ElideRight
            maximumLineCount: 1
            color: Commons.Color.foreground
            opacity: 0.7
            font.family: Style.font.family
            font.pixelSize: Style.font.caption
          }

          Choices {
            visible: row.control === "mode"
            width: row.width
            options: row.control === "mode" ? row.modelData.options : []
            value: row.control === "mode" ? row.modelData.value : ""
            onPicked: function(v) { panel.command("mode", v) }
          }

          // The playful choice: which group (characters or strategies), then one of that group.
          // The menu scrolls, so the panel keeps its shape however many there are.
          Choices {
            visible: row.control === "playful"
            width: row.width
            options: row.control === "playful"
              ? row.modelData.groups.map(function(g) { return { value: g.kind, label: g.title } }) : []
            value: row.control === "playful" ? (panel.playfulKind || row.modelData.kind) : ""
            onPicked: function(v) { panel.playfulKind = v }
          }

          // A list set here hides ominous.json's: say so, and what Reset gives back.
          Text {
            visible: (row.modelData.note || "") !== ""
            width: row.width
            text: row.modelData.note || ""
            textFormat: Text.PlainText
            elide: Text.ElideRight
            maximumLineCount: 1
            color: Commons.Color.accent
            font.family: Style.font.family
            font.pixelSize: Style.font.caption
          }

          Dropdown {
            readonly property string kind: row.control === "playful" ? (panel.playfulKind || row.modelData.kind) : ""
            readonly property var group: row.control === "playful"
              ? row.modelData.groups.filter(function(g) { return g.kind === kind })[0] : null
            visible: row.control === "playful"
            width: row.width
            showLabel: false
            options: group ? group.options.map(function(o) { return { value: o.value, label: o.emoji + " " + o.value } }) : []
            // Empty until a choice is made when the group shown is not the one in use.
            value: group && kind === row.modelData.kind ? row.modelData.value : ""
            onChanged: function(v) {
              panel.playfulKind = ""
              panel.command("theme", v + " playful")
            }
          }

          Dropdown {
            visible: row.control === "next"
            width: row.width
            showLabel: false
            options: row.control === "next"
              ? row.modelData.options.map(function(o) { return { value: o.value, label: o.emoji + " " + o.value } }) : []
            value: row.control === "next" ? row.modelData.value : ""
            onChanged: function(v) { panel.command("pin", v) }
          }

          Flow {
            visible: row.control === "pool"
            width: row.width
            spacing: Style.spacing.xs
            Repeater {
              model: row.control === "pool" ? row.modelData.items : []
              delegate: Button {
                required property var modelData
                text: modelData.emoji + " " + modelData.name
                selected: !modelData.excluded
                enabled: modelData.canToggle
                tooltipText: modelData.excluded ? Logic.PANEL_TEXT.include : Logic.PANEL_TEXT.exclude
                onClicked: panel.command(modelData.excluded ? "include" : "exclude", modelData.name)
              }
            }
          }

          // The veil: the theme's own, or an opacity of the user's (the slider, only then).
          Choices {
            id: veilChoice
            readonly property string choice: row.control !== "veil" ? ""
              : panel.veilCustom || row.modelData.value !== null ? "custom" : "theme"
            visible: row.control === "veil"
            width: row.width
            options: row.control === "veil" ? row.modelData.options : []
            value: veilChoice.choice
            onPicked: function(v) {
              if (v === "theme") {
                panel.veilCustom = false
                panel.command("set", "dim theme")
              } else {
                panel.veilCustom = true
              }
            }
          }

          PanelSlider {
            visible: veilChoice.choice === "custom"
            width: row.width
            bar: panel.bar
            value: row.control === "veil" && row.modelData.value !== null ? row.modelData.value : 0.5
            minimum: 0
            maximum: 1
            step: 0.05
            onReleased: function(v) { panel.command("set", "dim " + Math.round(v * 100) / 100) }
          }
        }
      }
    }
  }

  Choices {
    width: panel.width
    options: panel.model.buttons.map(function(b) { return { value: b.id, label: b.label } })
    onPicked: function(v) {
      if (v === "openConfig") panel.openConfig()
      else panel.command("test", "")
    }
  }
}
