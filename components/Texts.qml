import QtQuick
import qs.Commons as Commons
import "../logic/index.mjs" as Logic

/**
 * The texts of the card and the bar panel in Omarchy's language, from i18n/: what View's functions
 * take as `texts` (view/texts.mjs). A text a language lacks comes from its base language, then from
 * English; one of a language that may not show (Logic.showsLanguage) is in English. A binding that
 * passes this object follows a change of language, of `allowAi` and of the files.
 *
 * In: `allowAi`, Omarchy's language (Commons.I18n) and the files of i18n/, all watched.
 * Out: `find(key, count)` and `weekday(day)`; tools/i18n.mjs gives the same two under node.
 */
QtObject {
  id: root

  /** The user's `allowAiTranslations`: a language that is not released shows too. */
  property bool allowAi: false

  readonly property Commons.Translations card: Commons.Translations { directory: Qt.resolvedUrl("../i18n/card") }
  readonly property Commons.Translations panel: Commons.Translations { directory: Qt.resolvedUrl("../i18n/panel") }
  readonly property Commons.Translations themes: Commons.Translations { directory: Qt.resolvedUrl("../i18n/themes") }

  readonly property bool languageShows: Logic.showsLanguage(root.panel.language, root.allowAi)
  readonly property bool baseShows: Logic.showsLanguage(root.panel.baseLanguage, root.allowAi)

  // The locale of the weekdays: English when the panel's texts are, as the texts around them.
  readonly property string dayLocale: root.shows(Object.keys(root.panel.languageStrings).length > 0, Object.keys(root.panel.baseStrings).length > 0)
                                      ? Commons.I18n.formatLocale : "en-US"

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
    // tn() looks in the language first, so it cannot be asked for the English.
    return root.shows(!!area.languageStrings[key], !!area.baseStrings[key]) ? area.tn(key, count, "") : Logic.englishForm(area.englishStrings[key], count)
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
