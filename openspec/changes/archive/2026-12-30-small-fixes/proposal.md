# Proposal

## Why

Some small faults wait on `releases/0.6.0`, and each is cheaper to fix now than after the next languages.
Two texts mislead: one of them is wrong in English too, and every language written after today would copy
the fault and have to be read again. The others get in the way of whoever works on Ominous: a line of
the development page that a real session contradicted, a record that keeps texts long gone, and frequent
commands that have to be remembered.

## What Changes

- **The panel's line about settings not yet in the file says what to open.** "save in “More settings”" reads
  as if the settings went there; it becomes "open “More settings” to save them", in English, Italian and
  Brazilian Portuguese.
- **The Italian button that brings a moved card back says where it goes.** "Riporta qui" ("bring it here") sits
  on the monitor the card is about to leave. It becomes "Schermo di prima" ("previous screen"), beside
  "Altro schermo". The English "Back" and the Portuguese label stay.
- **`mise` tasks for the frequent commands**: all the checks, the unit ones, the ones that write nothing, the
  live ones, the lint and the translations' tool. `mise tasks` lists them with what each does. The plain
  commands stay the documented ones, and `mise` stays optional.
- **The development page says what `reloadPlugins` really renews.** It says that every plugin is rebuilt from
  fresh code; on Omarchy 4.6.3 the bar panel stayed old after an edit. It is measured first, part by part,
  then the line is written from the result.
- **`tools/i18n.mjs` takes removed texts out of the records** in the run that writes the English files, and
  names them. Today the entry stays and the tests fail until another command happens to rewrite the record
  for some other text.

Status of the languages: the new Italian button makes Italian fall from `reviewed` to `ai` until its reading is
recorded; the user was told on 2026-12-30, before the edit. The three new translations were read and approved
that same day, so the reading is recorded right after the edit and every language ends as `reviewed`, as now.
The panel's line changes no status in any language.

Not in this change: the plugin's use of a language's status, new languages, texts written from right to
left, the release.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `bar-panel`: what the line about the config file tells the user to do.
- `interface-language`: a text taken out of the English leaves the records of every language.

## Impact

- Texts: `i18n/panel/` (`reference.json`, `en.json`, `it.json`, `pt-BR.json`), `i18n/card/` (`reference.json`: a
  note; `it.json`), `i18n/rejected/it.json`, `i18n/reviews/` (`it.json`, `pt-BR.json`).
- Tools: `tools/i18n.mjs`, `mise.toml`. No new dependency.
- Tests: `tests/panel.test.mjs`, `tests/i18n-folder.test.mjs`, `tests/language-checks.mjs`.
- Docs: `docs/panel.md` and `CHANGELOG.md` (what the panel's line says), `docs/contributing/development.md`,
  `docs/contributing/translations.md`, `docs/images/panel-basic.png` and `panel-changed.png`.
- The user's session: the measure and the picture restart the shell, hold alerts, and need Omarchy in English
  for a few minutes. The language and the theme are put back.
