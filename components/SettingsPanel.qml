pragma ComponentBehavior: Bound
import QtQuick
import qs.Commons
import qs.Commons as Commons
import qs.Ui
import "../logic/index.mjs" as Logic
import "../view/index.mjs" as View

/**
 * The bar panel's content: header, the last save or reset reply and the line about ominous.json,
 * the always-visible rows of View.PANEL_ROWS by section, "More settings" with the other rows and
 * three buttons, then the two buttons. Every string comes from the model (View.panelModel) or
 * View.text. Every Text is plain, one line and elided, since calendar names are free strings; what
 * tells the user something to do is a Note, which wraps, and so is a row's caption. Every Text says
 * its alignment: without one it goes where its first letter goes.
 *
 * Laid out as the shell's own panels: one edge for everything, a PanelSectionHeader per section, and
 * each setting on one line (its name where a line starts in the language shown, its control at the
 * other end, Reset between them when the value was set here), with a menu or a list under it only when
 * needed; what a name leaves unsaid is its tooltip. Rows behind a closed "More settings" are not
 * created, so the keyboard never reaches them. Save and Reset settings ask first, in a ConfirmDialog
 * laid over the panel that takes every key while it is open.
 *
 * In: `texts` (Texts), `model` (View.panelModel), `bar`, `reply` (the last save or reset reply), `viewTop` and
 * `viewHeight` (the part on screen, inside a scroll view).
 * Out: `command(verb, spec)` for the service, `openConfig()`, `terminalCommands()`,
 * `closeRequested()` for Esc.
 */
Item {
  id: panel

  required property Texts texts
  property var model: View.panelModel(panel.texts, null, 0)
  property QtObject bar: null
  // The part of the panel on screen, when a scroll view holds it: the confirmation sits there.
  property real viewTop: 0
  property real viewHeight: height

  // A demo holds the panel: a change is refused and every row keeps the scene's value (snapBack);
  // the choices that send nothing (a playful group, Custom) do not switch.
  property bool demo: false
  // The playful group the user switched to, before choosing in it; "" = the one in use.
  property string playfulKind: ""
  // The user chose "Custom" for the veil and has not moved the slider yet.
  property bool veilCustom: false
  // The sections, replaced only when their content changes: the model is rebuilt every few
  // seconds (the header's time), and rebuilding the rows would close an open menu.
  property var sections: []
  property string sectionsText: ""
  // "More settings" is open; closed each time the panel opens (forget).
  property bool moreOpen: false
  // The last reply of a save or a reset of every setting, shown over the line about the file.
  property string reply: ""
  // The confirmation open: "save", "reset", or "" for none.
  property string confirming: ""
  // Where "More settings" sits, for the scroll that brings what it opens into view.
  readonly property real moreY: content.y + moreButton.y
  readonly property bool askingSave: panel.confirming === "save"

  // The control that had the keyboard is gone (a change builds the rows again): the panel takes it.
  readonly property bool keysLost: panel.Window.activeFocusItem === panel.Window.contentItem
  onKeysLostChanged: Qt.callLater(function() { if (panel.keysLost) panel.forceActiveFocus() })

  implicitHeight: content.implicitHeight
  // While a confirmation is open it takes every key: Esc cancels it and leaves the panel open. A
  // held key does not answer it: the Enter that asked would run it before it is read.
  // With none, Esc closes the panel; an open menu takes its own Esc before it gets here.
  Keys.priority: Keys.BeforeItem
  Keys.onPressed: function(event) {
    if (!confirm.opened) {
      if (event.key !== Qt.Key_Escape) return
      panel.closeRequested()
    } else if (!event.isAutoRepeat) {
      confirm.handleKey(event)
    }
    // Every key stops here while it is open: Space or a digit never reach a row below.
    event.accepted = true
  }

  signal command(string verb, string spec)
  signal terminalCommands()
  signal closeRequested()
  // The user chose "Choose" for the calendars and has not ticked one yet.
  property bool calendarsChoose: false

  signal openConfig()
  // Inside the panel only: every row closes its menus and clears its typed text (forget).
  signal forgetRows()

  /**
   * Drops the choices made but not applied (a group, Custom, Choose), closes every menu without
   * applying its ticks and clears the typed host, as the panel opens again or a demo takes it over.
   */
  function forget(): void {
    panel.playfulKind = ""
    panel.veilCustom = false
    panel.calendarsChoose = false
    panel.moreOpen = false
    panel.reply = ""
    panel.confirming = ""
    panel.forgetRows()
  }

  /**
   * Puts every row back to the model after a demo refused a change: a typed number, Choose,
   * Custom and ticks are dropped, and the rows are built again from the scene's values.
   */
  function snapBack(): void {
    panel.playfulKind = ""
    panel.veilCustom = false
    panel.calendarsChoose = false
    panel.forgetRows()
    panel.sections = JSON.parse(panel.sectionsText)
  }

  /**
   * Where a part of the panel sits, for a demo's view: "" is the top, "more" is "More settings",
   * and a row's key is the top of the section block that shows the row (the separator above its
   * title). A row not shown now gives the top.
   *
   * @param key "", "more" or a row's key (Logic.DEMO_SCENES, `look.top`).
   * @returns The y in the panel, in pixels.
   */
  function sectionY(key: string): real {
    if (key === "more") return panel.moreY
    for (let i = 0; key !== "" && i < content.children.length; i++) {
      const block = content.children[i]
      // A delegate's modelData holds its rows as a QML list: no Array methods, only length and [].
      const rows = block.modelData ? block.modelData.rows : null
      for (let j = 0; rows && j < rows.length; j++) {
        if (rows[j] && rows[j].key === key) return content.y + block.y
      }
    }
    return 0
  }

  /**
   * The sections with only their always-visible rows, or only the others; a section left with
   * none is dropped, title included.
   *
   * @param sections The model's sections.
   * @param always Which rows to keep.
   * @returns The sections to show.
   */
  function blocks(sections: var, always: bool): var {
    return sections.map(function(s) {
      return { title: s.title, rows: s.rows.filter(function(r) { return (r.always === true) === always }) }
    }).filter(function(s) { return s.rows.length > 0 })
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
   * The panel's one tooltip: wrapped past 320 px, hidden when its text is "".
   *
   * In: `text`, `shown` (the pointer rests on its item).
   */
  component Tip: PanelToolTip {
    property bool shown: false
    width: Math.min(implicitWidth, Style.space(320))
    // Kept inside the panel's window, and hidden while a confirmation covers the panel.
    margins: Style.spacing.sm
    visible: shown && text !== "" && panel.confirming === ""
  }

  /**
   * A Button whose tooltip is a Tip: the Button's own does not wrap. It follows the Button's
   * hover, so no second mouse area takes it away.
   *
   * In: `tip`, and the Button's own properties.
   */
  component TipButton: Button {
    id: tipButton
    property string tip: ""
    property bool pointed: false
    onHovered: function(isHovered) { tipButton.pointed = isHovered }

    Tip { shown: tipButton.pointed; text: tipButton.tip }
  }

  /**
   * A Tip on the item it fills, for an item that tracks no hover of its own. Takes no clicks.
   *
   * In: `tip`.
   */
  component HoverTip: MouseArea {
    id: hover
    property string tip: ""
    anchors.fill: parent
    hoverEnabled: true
    acceptedButtons: Qt.NoButton

    Tip { shown: hover.containsMouse; text: hover.tip }
  }

  /**
   * Two or three choices side by side, sharing the width equally.
   *
   * In: `options` ({ value, label, tooltip? }), `value`. Out: `picked(value)`.
   */
  component Choices: Row {
    id: choices
    property var options: []
    property string value: ""
    signal picked(string value)
    spacing: Style.spacing.sm

    Repeater {
      model: choices.options
      delegate: TipButton {
        required property var modelData
        tip: modelData.tooltip || ""
        width: choices.options.length > 0
          ? (choices.width - choices.spacing * (choices.options.length - 1)) / choices.options.length : 0
        text: modelData.label
        bordered: true
        selected: modelData.value === choices.value
        onClicked: choices.picked(modelData.value)
      }
    }
  }

  /**
   * Small text that wraps, so what to do about a problem is read without the mouse; none when "".
   */
  component Note: Text {
    visible: text !== ""
    width: parent ? parent.width : 0
    textFormat: Text.PlainText
    horizontalAlignment: Text.AlignLeft
    wrapMode: Text.Wrap
    // Room for View.RESULT_LINE_MAX characters, the longest text BarWidget gives.
    maximumLineCount: 10
    elide: Text.ElideRight
    color: Commons.Color.foreground
    opacity: 0.7
    font.family: Style.font.family
    font.pixelSize: Style.font.caption
  }

  Column {
  id: content
  width: panel.width
  spacing: Style.space(12)

  // The header, at the scale of the shell's PanelHero: the name, then the next start, quieter;
  // the line's tooltip is the model's header.tip, "" (none) unless the calendar file is the source.
  // The caption under it says the file's age, or what to do about a file or an OmaCal missing.
  Column {
    width: panel.width
    spacing: Style.space(2)

    Text {
      width: parent.width
      text: panel.model.header.title
      textFormat: Text.PlainText
      horizontalAlignment: Text.AlignLeft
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
      horizontalAlignment: Text.AlignLeft
      elide: Text.ElideRight
      maximumLineCount: 1
      color: Commons.Color.foreground
      opacity: 0.7
      font.family: Style.font.family
      font.pixelSize: Style.font.caption

      HoverTip { tip: panel.model.header.tip }
    }

    Note { text: panel.model.header.caption }
  }

  Column {
    width: panel.width
    spacing: Style.space(6)

    // The last save or reset, first: what it asks to fix comes before saving again. The only text
    // here that can be closed: the others say what is still to do, and go once it is done.
    Row {
      visible: panel.reply !== ""
      width: parent.width
      spacing: Style.spacing.sm

      Note {
        width: parent.width - closeReply.width - parent.spacing
        anchors.verticalCenter: parent.verticalCenter
        text: panel.reply
        color: Commons.Color.accent
        opacity: 1
      }

      PanelActionButton {
        id: closeReply
        anchors.verticalCenter: parent.verticalCenter
        iconText: "\u2715"
        fontSize: Style.font.bodySmall
        focusable: true
        onClicked: {
          panel.reply = ""
          // The button goes with the text: the keyboard goes back to the panel.
          panel.forceActiveFocus()
        }
      }
    }

    // Only while something is set outside ominous.json.
    Note { text: panel.model.fileLine }
  }

  Repeater {
    model: panel.blocks(panel.sections, true)
    delegate: sectionBlock
  }

  // One click or key opens and closes it; closed, a hint says when a row behind it was set here.
  TipButton {
    id: moreButton
    width: panel.width
    focusable: true
    leftAlign: true
    text: panel.moreOpen ? panel.model.moreLabels.open : panel.model.moreLabels.closed
    onClicked: panel.moreOpen = !panel.moreOpen
  }

  Repeater {
    model: panel.moreOpen ? panel.blocks(panel.sections, false) : []
    delegate: sectionBlock
  }

  Column {
    visible: panel.moreOpen
    width: panel.width
    spacing: Style.spacing.xs

    PanelSeparator { width: panel.width }

    Repeater {
      model: panel.moreOpen ? panel.model.moreButtons : []
      delegate: TipButton {
        required property var modelData
        tip: modelData.tooltip
        width: panel.width
        focusable: true
        leftAlign: true
        bordered: true
        text: modelData.label
        // The confirmation it opens gets the keys first, Enter and Space too.
        Keys.forwardTo: confirm.opened ? [panel] : []
        onClicked: {
          if (modelData.id === "terminal") panel.terminalCommands()
          else panel.confirming = modelData.id
        }
      }
    }
  }

  Choices {
    width: panel.width
    options: panel.model.buttons.map(function(b) { return { value: b.id, label: b.label, tooltip: b.tooltip || "" } })
    onPicked: function(v) {
      if (v === "openConfig") panel.openConfig()
      else panel.command("test", "")
    }
  }
  }

  ConfirmDialog {
    id: confirm
    y: panel.viewTop
    width: panel.width
    height: Math.min(panel.viewHeight, panel.height)
    opened: panel.confirming !== ""
    // Cancel is selected first, so a second Enter by mistake runs nothing.
    onOpenedChanged: confirm.selectedIndex = 0
    message: View.text(panel.texts, panel.askingSave ? "ui.panel.ask.save" : "ui.panel.ask.reset")
    cancelText: View.text(panel.texts, "ui.panel.button.cancel")
    confirmText: View.text(panel.texts, panel.askingSave ? "ui.panel.button.save" : "ui.panel.button.reset")
    onCanceled: panel.confirming = ""
    onConfirmed: {
      const what = panel.confirming
      panel.confirming = ""
      if (what === "save") panel.command("save", "")
      else panel.command("reset", "all")
    }
  }

  // One section's title and rows, for both lists: the always-visible rows and those behind
  // "More settings".
  Component {
    id: sectionBlock

    Column {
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

          // As the panel forgets: menus closed with nothing applied, no text left typed.
          Connections {
            target: panel
            /** Closes the row's menus and clears its host field. */
            function onForgetRows(): void {
              calendarsMenu.forget()
              hostsMenu.forget()
              poolMenu.forget()
              playfulMenu.close()
              nextMenu.close()
              hostField.text = ""
              hostField.refused = false
            }
          }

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
              text: row.modelData.label + row.modelData.labelValue
              textFormat: Text.PlainText
              horizontalAlignment: Text.AlignLeft
              elide: Text.ElideRight
              maximumLineCount: 1
              color: Commons.Color.foreground
              font.family: Style.font.family
              font.pixelSize: Style.font.body

              // What the setting does, on the name.
              HoverTip { tip: row.modelData.tooltip || "" }
            }

            TipButton {
              id: resetButton
              visible: row.modelData.resettable === true
              anchors.right: lineControl.left
              anchors.rightMargin: lineControl.implicitWidth > 0 ? Style.spacing.sm : 0
              anchors.verticalCenter: parent.verticalCenter
              text: View.text(panel.texts, "ui.panel.button.reset")
              tip: View.panelText(panel.texts, "ui.panel.tip.reset")
              onClicked: {
                if (row.control === View.PANEL_CONTROL.veil) panel.veilCustom = false
                if (row.control === View.PANEL_CONTROL.calendars) panel.calendarsChoose = false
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
                visible: row.control === View.PANEL_CONTROL.toggle
                anchors.verticalCenter: parent.verticalCenter
                checked: row.modelData.value === true
                onToggled: panel.command("set", Logic.setSpec(row.modelData.key, row.modelData.value !== true))
              }

              NumberField {
                visible: row.control === View.PANEL_CONTROL.seconds
                anchors.verticalCenter: parent.verticalCenter
                value: row.control === View.PANEL_CONTROL.seconds ? row.modelData.value : 0
                from: 0
                to: Logic.TIMING_MAX_SECONDS
                stepSize: 15
                onModified: function(v) { panel.command("set", Logic.setSpec(row.modelData.key, v)) }
              }

              Text {
                visible: row.control === View.PANEL_CONTROL.seconds
                anchors.verticalCenter: parent.verticalCenter
                text: row.modelData.unit || ""
                textFormat: Text.PlainText
                horizontalAlignment: Text.AlignLeft
                elide: Text.ElideRight
                maximumLineCount: 1
                color: Commons.Color.foreground
                opacity: 0.7
                font.family: Style.font.family
                font.pixelSize: Style.font.caption
              }
            }
          }

          // Calendars: all of them, or the ones ticked in a menu of OmaCal's (and the config's).
          Choices {
            id: calendarsChoice
            // "" without a choice to make: not the calendars row, or the calendar file is the source.
            readonly property string choice: row.control !== View.PANEL_CONTROL.calendars || row.modelData.options.length === 0 ? ""
              : panel.calendarsChoose || !row.modelData.all ? "choose" : "all"
            visible: calendarsChoice.choice !== ""
            width: row.width
            options: row.control === View.PANEL_CONTROL.calendars ? row.modelData.options : []
            value: calendarsChoice.choice
            onPicked: function(v) {
              if (v === calendarsChoice.choice) return
              if (v === "all") {
                panel.calendarsChoose = false
                panel.command("set", Logic.setSpec("calendars", []))
              } else if (row.modelData.chooseStart.length > 0) {
                // Saved at once, so what the menu shows is what alerts.
                panel.calendarsChoose = true
                panel.command("set", Logic.setSpec("calendars", row.modelData.chooseStart))
              }
            }
          }

          TickMenu {
            id: calendarsMenu
            texts: panel.texts
            visible: calendarsChoice.choice === "choose"
            width: row.width
            options: row.control === View.PANEL_CONTROL.calendars ? row.modelData.menu : []
            inUse: row.control === View.PANEL_CONTROL.calendars ? row.modelData.value : []
            noSelectionText: View.text(panel.texts, "ui.panel.value.allCalendars")
            // Nothing to save when none is ticked (Logic.calendarsCommand).
            apply: function(ticks) {
              const spec = Logic.calendarsCommand(ticks)
              if (spec !== "") panel.command("set", spec)
              return spec !== ""
            }
          }

          TickMenu {
            id: hostsMenu
            texts: panel.texts
            visible: row.control === View.PANEL_CONTROL.joinHosts
            width: row.width
            options: row.control === View.PANEL_CONTROL.joinHosts ? row.modelData.menu : []
            inUse: row.control === View.PANEL_CONTROL.joinHosts ? row.modelData.value : []
            apply: function(ticks) {
              const specs = Logic.joinHostsSpecs(ticks, row.modelData.base)
              for (const spec of specs) panel.command("set", spec)
              return specs.length > 0
            }
          }

          // A host of the user's: the service checks it as joinHostsAdd in ominous.json.
          // Checked here first, so a typo stays in the field with a word on what is wrong.
          TextField {
            id: hostField
            property bool refused: false
            visible: row.control === View.PANEL_CONTROL.joinHosts
            width: row.width
            placeholderText: View.text(panel.texts, "ui.panel.host.add")
            onTextChanged: hostField.refused = false
            onAccepted: {
              const checked = Logic.checkHostList([hostField.text])
              if (hostField.text.trim() === "") return
              if (checked.hosts.length === 0) {
                hostField.refused = true
                return
              }
              panel.command("set", Logic.setSpec("joinHostsAdd", row.modelData.base.joinHostsAdd.concat(checked.hosts)))
              hostField.text = ""
            }
          }

          Text {
            visible: hostField.visible && hostField.refused
            width: row.width
            text: View.text(panel.texts, "ui.panel.host.bad")
            textFormat: Text.PlainText
            horizontalAlignment: Text.AlignLeft
            elide: Text.ElideRight
            maximumLineCount: 1
            color: Commons.Color.foreground
            opacity: 0.7
            font.family: Style.font.family
            font.pixelSize: Style.font.caption
          }

          Choices {
            visible: row.control === View.PANEL_CONTROL.mode
            width: row.width
            options: row.control === View.PANEL_CONTROL.mode ? row.modelData.options : []
            value: row.control === View.PANEL_CONTROL.mode ? row.modelData.value : ""
            onPicked: function(v) { panel.command("mode", v) }
          }

          // The playful choice: which group (characters or strategies), then one of that group.
          // The menu scrolls, so the panel keeps its shape however many there are.
          Choices {
            visible: row.control === View.PANEL_CONTROL.playful
            width: row.width
            options: row.control === View.PANEL_CONTROL.playful
              ? row.modelData.groups.map(function(g) { return { value: g.kind, label: g.title } }) : []
            value: row.control === View.PANEL_CONTROL.playful ? (panel.playfulKind || row.modelData.kind) : ""
            onPicked: function(v) { if (!panel.demo) panel.playfulKind = v }
          }

          // A list set here hides ominous.json's: say so, and what Reset gives back.
          Text {
            visible: (row.modelData.note || "") !== ""
            width: row.width
            text: row.modelData.note || ""
            textFormat: Text.PlainText
            horizontalAlignment: Text.AlignLeft
            elide: Text.ElideRight
            maximumLineCount: 1
            color: Commons.Color.accent
            font.family: Style.font.family
            font.pixelSize: Style.font.caption
          }

          Dropdown {
            id: playfulMenu
            readonly property string kind: row.control === View.PANEL_CONTROL.playful ? (panel.playfulKind || row.modelData.kind) : ""
            readonly property var group: row.control === View.PANEL_CONTROL.playful
              ? row.modelData.groups.filter(function(g) { return g.kind === kind })[0] : null
            visible: row.control === View.PANEL_CONTROL.playful
            width: row.width
            showLabel: false
            options: group ? group.options : []
            // Empty until a choice is made when the group shown is not the one in use.
            value: group && kind === row.modelData.kind ? row.modelData.value : ""
            onChanged: function(v) {
              panel.playfulKind = ""
              panel.command("theme", v + " " + Logic.MODE.playful)
            }
          }

          Dropdown {
            id: nextMenu
            visible: row.control === View.PANEL_CONTROL.next
            width: row.width
            showLabel: false
            options: row.control === View.PANEL_CONTROL.next ? row.modelData.options : []
            value: row.control === View.PANEL_CONTROL.next ? row.modelData.value : ""
            onChanged: function(v) { panel.command("pin", v) }
          }

          // The pool: ticked = in play; fewer than two ticked applies nothing (Logic.poolCommands).
          TickMenu {
            id: poolMenu
            texts: panel.texts
            visible: row.control === View.PANEL_CONTROL.pool
            width: row.width
            options: row.control === View.PANEL_CONTROL.pool ? row.modelData.menu : []
            inUse: row.control === View.PANEL_CONTROL.pool ? row.modelData.value : []
            apply: function(ticks) {
              const commands = Logic.poolCommands(ticks, row.modelData.items)
              commands.forEach(function(c) { panel.command(c[0], c[1]) })
              return commands.length > 0
            }
          }

          // A word on how to use a row's menu, where it needs one (the pool), or what stands in
          // for it (the calendar file's calendar).
          Note { text: row.modelData.caption || "" }

          // The veil: the one of Omarchy's theme, or an opacity of the user's (the slider, only then).
          Choices {
            id: veilChoice
            readonly property string choice: row.control !== View.PANEL_CONTROL.veil ? ""
              : panel.veilCustom || row.modelData.value !== null ? "custom" : Logic.VEIL_THEME_WORD
            visible: row.control === View.PANEL_CONTROL.veil
            width: row.width
            options: row.control === View.PANEL_CONTROL.veil ? row.modelData.options : []
            value: veilChoice.choice
            onPicked: function(v) {
              if (v === Logic.VEIL_THEME_WORD) {
                panel.veilCustom = false
                panel.command("set", Logic.setSpec("dim", null))
              } else if (!panel.demo) {
                panel.veilCustom = true
              }
            }
          }

          PanelSlider {
            visible: veilChoice.choice === "custom"
            width: row.width
            bar: panel.bar
            value: row.control === View.PANEL_CONTROL.veil && row.modelData.value !== null ? row.modelData.value : 0.5
            minimum: 0
            maximum: 1
            step: 0.05
            onReleased: function(v) { panel.command("set", Logic.setSpec("dim", v)) }
          }
        }
      }
    }
  }

}
