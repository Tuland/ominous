pragma ComponentBehavior: Bound
import QtQuick
import Quickshell.Io
import qs.Commons as Commons
import "../logic/index.mjs" as Logic

/**
 * The texts of the card and the bar panel in Omarchy's language, from i18n/: what View's functions
 * take as `texts` (view/texts.mjs). A text a language lacks comes from its base language, then from
 * English; one of a language that may not show (Logic.showsLanguage) is in English. A binding that
 * passes this object follows a change of language, of `allowAi`, of `asked` and of the files.
 *
 * With `asked`, a language for one preview or one demo, every text is that language's own, released
 * or not, else in English: its base language and `allowAi` have no part in it.
 *
 * In: `allowAi`, `asked`, Omarchy's language and its list of languages (Commons.I18n), and the files
 * of i18n/, all watched.
 * Out: `find(key, count)`, `weekday(day)`, `rightToLeft`, `digits(text)` and `separator`;
 * tools/i18n.mjs gives the same five under node.
 */
QtObject {
  id: root

  /** The user's `allowAiTranslations`: a language that is not released shows too. */
  property bool allowAi: false

  /** The code of a language to show in place of Omarchy's, "" for none; what is no code gives English. */
  property string asked: ""

  /** The texts of one folder of i18n/: Omarchy's reader, and the file of the language asked for. */
  component Area: Commons.Translations {
    id: area
    // Omarchy's reader follows Omarchy's language only. Read at once, as its own files are. The code
    // becomes a path, so its form is checked here, whoever sets `asked`.
    readonly property FileView askedFile: FileView {
      path: Logic.isLanguageCode(root.asked) ? area.catalogPath(root.asked) : ""
      preload: false
      blockAllReads: true
      printErrors: false
      watchChanges: true
      onFileChanged: reload()
    }
    readonly property var askedStrings: root.asked !== "" ? area.parseCatalog(area.askedFile.text()) : ({})
  }

  readonly property Area card: Area { directory: Qt.resolvedUrl("../i18n/card") }
  readonly property Area panel: Area { directory: Qt.resolvedUrl("../i18n/panel") }
  readonly property Area themes: Area { directory: Qt.resolvedUrl("../i18n/themes") }

  readonly property bool languageShows: Logic.showsLanguage(root.panel.language, root.allowAi)
  readonly property bool baseShows: Logic.showsLanguage(root.panel.baseLanguage, root.allowAi)

  // Omarchy's list of languages, by code. Its text is a method in Omarchy 4.5 (a FileView, so it is
  // called on the file) and a property from 4.6.
  readonly property var registry: {
    const file = Commons.I18n.registryFile
    return root.panel.parseCatalog(typeof file.text === "function" ? file.text() : file.text)
  }
  // The language shown, judged by the panel's texts: the one of what is not a text of i18n/.
  readonly property string shownLanguage: {
    const has = strings => Object.keys(strings).length > 0
    if (root.asked !== "") return has(root.panel.askedStrings) ? root.asked : "en"
    return root.shows(has(root.panel.languageStrings), has(root.panel.baseStrings)) ? root.panel.language : "en"
  }
  // How that language is written; as English when the panel's texts are in English.
  readonly property var shown: root.registry[root.shownLanguage] ?? ({})
  readonly property string dayLocale: root.shown.formatLocale || "en-US"

  /** Whether the language shown is written from right to left, whatever Omarchy's own direction. */
  readonly property bool rightToLeft: root.shown.direction === "rtl"

  /** What goes between the items of a list in the language shown. */
  readonly property string separator: Logic.listSeparator(root.shownLanguage)

  /**
   * Whether what is asked shows in the language that gives it: Omarchy's, else its base.
   *
   * @param inLanguage Omarchy's language has it.
   * @param inBase Its base language has it.
   * @returns false when neither has it, or the one that has it may not show: then it is in English.
   */
  function shows(inLanguage: bool, inBase: bool): bool {
    return inLanguage ? root.languageShows : inBase && root.baseShows
  }

  /**
   * The text for a key, from the folder its start names.
   *
   * @param key A key of i18n/.
   * @param count The count that picks the plural form, for a text that has them.
   * @returns The text, "" when no language has the key.
   */
  function find(key: string, count: var): string {
    const area = key.startsWith("theme.") ? root.themes : key.startsWith("ui.panel.") ? root.panel : root.card
    if (root.asked !== "") return Logic.englishForm(area.askedStrings[key], count) || Logic.englishForm(area.englishStrings[key], count)
    // tn() looks in the language first, so it cannot be asked for the English.
    return root.shows(!!area.languageStrings[key], !!area.baseStrings[key]) ? area.tn(key, count, "") : Logic.englishForm(area.englishStrings[key], count)
  }

  /**
   * A text with the digits of the language shown in place of 0 to 9.
   *
   * @param text A number, a time or a count that Ominous writes; never what the user wrote.
   */
  function digits(text: string): string { return Logic.withDigits(text, root.shown.zeroDigit ?? "") }

  /**
   * The short name of a day of the week.
   *
   * @param day 0 for Sunday, as Date.getDay().
   */
  function weekday(day: int): string {
    return Qt.locale(root.dayLocale).dayName(day, Locale.ShortFormat)
  }
}
