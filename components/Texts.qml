import QtQuick
import qs.Commons as Commons

/**
 * The texts of the card and the bar panel in Omarchy's language, from i18n/: what View's functions
 * take as `texts` (view/texts.mjs). A text a language lacks comes from its base language, then from
 * English. A binding that passes this object follows a change of language and of the files.
 *
 * In: Omarchy's language (Commons.I18n) and the files of i18n/, all watched.
 * Out: `find(key, count)` and `weekday(day)`; tools/i18n.mjs gives the same two under node.
 */
QtObject {
  id: root

  readonly property Commons.Translations card: Commons.Translations { directory: Qt.resolvedUrl("../i18n/card") }
  readonly property Commons.Translations panel: Commons.Translations { directory: Qt.resolvedUrl("../i18n/panel") }
  readonly property Commons.Translations themes: Commons.Translations { directory: Qt.resolvedUrl("../i18n/themes") }

  // The locale of the weekdays: English when Ominous lacks the language, as the texts around them.
  readonly property string dayLocale: Object.keys(root.panel.languageStrings).length + Object.keys(root.panel.baseStrings).length > 0
                                      ? Commons.I18n.formatLocale : "en-US"

  /**
   * The text for a key, from the folder its start names.
   *
   * @param key A key of i18n/.
   * @param count The count that picks the plural form, for a text that has them.
   * @returns The text, "" when no language has the key.
   */
  function find(key: string, count: var): string {
    const area = key.startsWith("theme.") ? root.themes : key.startsWith("ui.panel.") ? root.panel : root.card
    return area.tn(key, count, "")
  }

  /**
   * The short name of a day of the week.
   *
   * @param day 0 for Sunday, as Date.getDay().
   */
  function weekday(day: int): string {
    return Qt.locale(root.dayLocale).dayName(day, Locale.ShortFormat)
  }
}
