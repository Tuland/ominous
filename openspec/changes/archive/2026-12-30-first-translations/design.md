# Design

## Context

See proposal.md, "Why". The code below was read on `00cd96e`: 138 texts in `TEXTS`
(`view/texts.mjs`), given by `text(key, values)`; about 60 calls of it in `view/`, 14 in QML; the
nine captions written in `tools/draw-themes.py` and, from there, in `themes/*.json`.

Omarchy gives plugins an object for this, `Commons.Translations` (since 4.5.0): one folder of flat
`<code>.json` files, read at the first lookup and watched. `tn(key, count, fallback)` looks in the
language, then its base language, then `en.json`, picks the plural form with the rules of the
language that answers, and gives the fallback when none has the key. It opens only `<code>.json`, so
another file in the folder is ignored. Measured offscreen with that object:
- a source of texts kept in a variable of a `view/` module stays in English for ever, because the
  bindings run before it is set and nothing tells them that it changed;
- the same object passed as a parameter follows a live change of language.

`omarchy language <code>` restarts the shell, so a live change is rare, but the first reading is not.

## Goals / Non-Goals

**Goals:**
- English changes nothing in the first step, and a comparison proves it; the corrected English texts
  come after it, in their own step.
- `view/` still runs under node, with no QML type in it.
- One place where each English text is written, with its rules beside it.

**Non-Goals:**
- Everything the proposal leaves to the next change. The list of the languages, their status and the
  share of unread texts belong to it: here both languages are read whole.
- Joining lists, digits and direction for other scripts: the three languages here share theirs.
- Moving the texts of the terminal (`view/terminal.mjs`).

## Decisions

### 1. `i18n/`: three areas, one English source

| Path | What it is | Who writes it |
|---|---|---|
| `i18n/reference.json` | Rules for every text, for `ui.*`, and `names`: what is never translated | A person |
| `i18n/<area>/reference.json` | Per key: `en`, `where`, `when`, `args`, `must`, `note`, `max`, `ideal`, `group` | A person: the only place where English is edited |
| `i18n/<area>/en.json` | The English texts, as `Commons.Translations` reads them | `tools/i18n.mjs`, from the reference |
| `i18n/<area>/<code>.json` | One language | A translator |
| `i18n/reviews/<code>.json` | Which texts a person has read (decision 6) | `tools/i18n.mjs` |

The areas are `card`, `panel` and `themes`. A translator, or an agent playing a character, reads the
rules of one area and not of the others. The contents come from drafts already read by people who
speak the languages. `themes` has the keys `theme.<name>.<phase>`.

`en.json` is generated and committed, as `docs/ominous.example.jsonc` is: `Commons.Translations`
needs the file, and a second English copy written by hand would drift. A unit test fails when it is
stale.

Alternatives:
- **English in a module of `view/`, passed as the fallback.** Rejected: two sources of English, and
  the plural fallback of `tn()` reads only `en.json`.
- **One folder with every text.** Rejected: 148 texts and their notes in one file, where the
  character lines follow opposite rules (they are rewritten, not translated).

### 2. The texts reach `view/` as a parameter

A new `components/Texts.qml` holds one `Commons.Translations` for each area and has two functions:
- `find(key, count)`: the text for the key, "" when no language has it. The area comes from the
  key's start; the lookup is `tn(key, count, "")`, which gives a plain text as it is.
- `weekday(day)`: `Qt.locale(Commons.I18n.formatLocale).dayName(day, Locale.ShortFormat)`, with the
  day as `Date.getDay()` gives it: in QML 0 is Sunday, unlike `QLocale` in C++. `WEEKDAYS` goes away.
  When Ominous has no text in the language or its base, the locale is `en-US`: an English sentence
  never holds a Danish day.
  Measured offscreen for the seven days: `en-US` gives the seven words of `WEEKDAYS`; `it-IT` "dom lun
  mar mer gio ven sab"; `pt-BR` "dom. seg. ter. qua. qui. sex. sáb.".

Every function of `view/card.mjs` and `view/panel.mjs` that gives a text takes that object first:
`text(texts, key, values)`, `headline(texts, …)`, `panelModel(texts, status, nowMs)`. `text()` keeps
filling the marks and showing the key when nothing is found, so a mistake is visible. The choice of
the plural form is now `tn()`'s; the count it gets is the first value, as today.

`Service.qml`, `Alert.qml` and `BarWidget.qml` each make one, since the three are loaded apart;
`SettingsPanel` and `ThemeSlot` get it as a property. Under node, `tools/i18n.mjs` gives an object
with the same two functions that reads the same files, for any language; `tests/helpers.mjs` exports
the English one as `T`. It uses `Intl.PluralRules` and `Intl.DateTimeFormat`, allowed in tools and
tests only, with the language's own code (`it`); the weekdays of the second equal Qt's in the three
languages, all 21 (measured with `it` and with `it-IT`).

Alternatives:
- **A setter in `view/texts.mjs`.** Rejected by the measurement above.
- **`Commons.I18n` alone.** It reads only Omarchy's own texts.
- **English as the fallback on an Omarchy older than 4.5**, as development.md asks for a newer API.
  Rejected. A missing QML type stops the whole file from loading (measured), so `Commons.Translations`
  cannot be checked for; the ways around it (`Loader`, `Qt.createComponent`) are among the APIs not
  allowed. A reader of our own, with `FileView`, would work everywhere, but it would copy what Omarchy
  already does, the plural rules of every language included, for releases of a rolling distribution
  that the project does not test on. So Omarchy 4.5 is required, and that rule gets this one exception,
  with its reason.

### 3. Where a caption comes from, and the key `captions`

The order is in the spec: the user's `captions`, our line for that name, the file's own. It is a
decision, so it goes in `logic/`: `withCaptions(theme, own, builtIn)` in `logic/themes.mjs` gives a copy
of the theme with its three captions replaced, from two plain objects of lines by phase. `view/card.mjs`
gives the second one, `characterLines(texts, name)`, with no entry for a phase that has no text.
`ThemeSlot` gets two more properties, `texts` and `captions` (from the effective config), and joins the
two, so everything after it (the payload, the theme kept for the card on screen, the overlay) works as
now and never knows where a line came from. The overlay still cleans what it receives.

The name that counts is the one of the theme picked. `shownCharacter` answers that for the playful
mode only; it becomes `shownTheme(mode, source, name)`, for both.

`captions` is checked by `checkCaptions` in `logic/config.mjs`:
- a name passes `isCharacterName` (a slug, not a strategy, not a name every object has), at most
  `MAX_STATE_NAMES` of them; a phase is one of `PHASES`; a line is a string, cleaned as a theme's caption
  is, by one shared function;
- each refusal names its key, `captions.<name>.<phase>`, escaped as a key under `themes` is.

`PHASES` moves to `logic/config.mjs`, beside `MODES`, and so do `isCharacterName` and its limit:
`themes.mjs` and `characters.mjs` import `config.mjs`, and the schema needs the phases while
the modules load, when a cycle would still give `undefined`. The type `Phase` moves with its list, and
every module that imports one of the three names it from the new place.

The key is not in `OVERRIDE_KEYS`, so the panel, `set` and `save` never write it, and `save` keeps the
file's own. The default is the same at every epoch: `LATEST_EPOCH` stays.

Its comment in the printed config holds an example, so nothing new prints it. A commented-out entry
per character, as `joinHosts` has, was the first idea: it needs a second way to print a field, and it
would copy our lines into a file where they grow old.

A user's file with one of our names shows our lines. That is the accepted cost of a rule by name: a
copy made to change a color keeps speaking the user's language. The changelog says what to do.

### 4. English corrections, after the move

| Key | Now | Then |
|---|---|---|
| `ui.card.link.lookalike` | Unusual letters in the URL below: it may be fake. | Possible fake URL: unusual letters. |
| `ui.panel.value.percent` (new) | `r.percent + " %"` in code | `%1%` |
| `ui.panel.unsaved` | …: save in More settings | …: save in “%1” |
| `ui.panel.tip.reset` | Set here: Reset brings back … | Set here: “%1” brings back … |
| `ui.panel.note.resetGives` | Set here; Reset gives %1 | Set here; “%2” gives %1 |
| `ui.panel.tip.test` | … Card appears is for real meetings. | … “%1” is for real meetings. |

A name inside a sentence is filled from the control's own text, so the two cannot differ. A table in
`view/panel.mjs` says which keys fill each text; a test ties it to the marks declared in the
reference. The quotation marks are the ones Omarchy uses in each language.

### 5. What the tests check for each language

`tests/i18n.test.mjs`, over every `<code>.json` found, with the key and the language in each failure:
- the three areas exist, with the same keys as the English; the review record exists, with no key the
  English lacks (a text no one has read yet has none);
- the same marks, and the plural forms the language's counts from 0 to 1000 ask for;
- each name of `names` that the English has, `%1` marks aside, is in the translation; the key names
  are not in the list, since Omarchy translates some;
- `max`, alone or for the lines of a `group`, with each mark at its example; for panel texts about
  something to do, two lines of 55 characters at most, with the file's path filled in;
- no control or direction character (the ones `cleanText` removes) and no line break the English
  lacks; no file over 64 KiB (the largest draft is 8 KiB);
- each shipped character has its three lines, and a name of at most 12 letters.

Widths count characters: every script here has one column for each. Wide scripts come with their
languages. The checks prove that a text fits by count; the longest language is also looked at on the
real card and panel.

### 6. Review records

`i18n/reviews/<code>.json` maps a key to `mark`, the first 12 hexadecimal digits of the SHA-256 of
the English and the translation together, and `lastReview`, a date. `tools/i18n.mjs` writes them,
never a person:

| Command | What it does |
|---|---|
| `tools/i18n.mjs` | Writes each `en.json`; `--check` only compares |
| `… status` | Per language, the texts with no valid mark: new, changed, or to read again |
| `… reviewed <code> <key or prefix>…` | A person has read them: mark and date |
| `… valid <code> <key or prefix>…` | Still right after a small edit: mark only |
| `… reread <key or prefix>…` | A rule changed: the mark is emptied in every language |

`status` never fails: a release does not wait for a reader. What an unread text means for the user
comes in the next change, with the translations written by an AI. English has no record.

The Italian and the Brazilian Portuguese texts were read by people who speak the language,
on the drafts these files come from. The first records say so.

### 7. Pictures in English

The card and panel pictures would now come out in the language of whoever makes them. `capture.sh`
gets one function that reads Omarchy's language as the shell does; `make-doc-images.sh` (cards and
panels) and `make-preview.sh` stop unless it is English, as they stop under another Omarchy theme.
`shoot-card.sh` and `shoot-panel.sh` work in any language, to look at a translation: the still payload
takes the language and gives the lines of that language.

### 8. Checking `Texts.qml` without touching the session

`OMARCHY_LANGUAGE_FILE` tells the shell's own objects which language file to read. A block `language`
of `tests/live.sh` runs `Texts.qml` offscreen, in its own process, with a temporary language file:
English, Italian, Brazilian Portuguese, Danish (all English), and a broken Italian file. The process
does not end by itself (`Qt.quit()` has no receiver there): the block stops it once its last line is
out, or after 15 seconds as a failure. The user's language, shell and files are not touched.

### 9. Rules that change

- `CLAUDE.md` and `openspec/config.yaml`: everything in English, but the translations in `i18n/`.
- `design.md`: a text is written in `i18n/<area>/reference.json`, worded by `view/`, and reaches it
  through the parameter; a caption's order is decided in `withCaptions`.
- `security.md`: the shipped paths `i18n/` and `components/Texts.qml`; `captions` in the row of
  `ominous.json`; a new source, "Translations": whoever sends one can write any text a user reads.
  It is plain text on the card, no decision reads it (`logic/` never imports `view/`), the checks of
  decision 5 hold, the cap on its size included (`Commons.Translations` has none, and these are the
  plugin's own files: who can write there can write its code), and a person who speaks the language
  reads it: a translation that swaps Join and Dismiss passes every test.
- `ominous-release`: `i18n/` among the shipped files an audit reads.

## Risks / Trade-offs

- [`en.json` missing or broken in an install] → the card opens on time and shows keys in place of
  words. The unit tests check the files before every release; no second copy in code.
- [A text read while an update rewrites the files] → `Commons.Translations` reads a broken file as
  empty and reads it again when it changes: keys may show for a moment.
- [About 130 test calls gain an argument] → a mechanical edit in its own step, checked by the
  comparison: with English, every function gives what it gave before.
- [An Omarchy older than 4.5] → the plugin does not load. README and changelog say it first.
- [`tn()` or the folder rules change in a later Omarchy] → the `language` block of the live checks
  runs on every Omarchy update.
- [The longest text on a small monitor or with a large font] → counts cannot show it: shots of the
  card and the panel in Brazilian Portuguese, the longest of the three.

## Migration Plan

Nothing is written in the user's files. A user who had changed the lines in a copy of a shipped theme
moves them to `captions` or renames the file (changelog, "Changed"). Going back to the version before
works: it reports `captions` as an unknown key and ignores it.
