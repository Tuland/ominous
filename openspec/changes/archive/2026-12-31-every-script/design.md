# Design

## Context

See `proposal.md` for the reasons. What the code gives today:

- `components/Texts.qml` gives every text to the card, the panel and the service, each with an object of its own. It
  reads `i18n/<area>/` through Omarchy's `Commons.Translations`, whose `language` is read-only and follows Omarchy's.
- Omarchy's list of languages (`default/i18n/locales.json`, which `Commons.I18n` has already read) says for each code
  its direction, its zero digit and the locale of its weekdays. `Commons.I18n` itself gives them for Omarchy's language
  only.
- The panel sits in Omarchy's `KeyboardPanel`, which mirrors what it holds when Omarchy's language is written from
  right to left. The card is a window of ours and mirrors nothing.
- A `Text` of Qt with no `horizontalAlignment` goes where its own letters go: Latin on the left, Hebrew on the right,
  in the same column. Its order comes from the first letter that has a direction.
- `LayoutMirroring` moves anchors, rows and explicit alignments. It does not move what is placed by `x`.

Measured on 2026-12-31, off screen, with Qt 6.12.1 and made-up texts, on a copy of the card's column:

| Question | Result |
|---|---|
| Thai, Japanese, Chinese titles of two lines | wrap between words (Thai) or characters, nothing cut |
| Hindi, Bengali, Sinhala, Tamil, Korean, Vietnamese | inside their line |
| "10:00 – 10:30" beside a Hebrew place, in English | reads "10:30 – 10:00" and goes to the right; in order with the place isolated |
| `~/.config/...` inside an Arabic sentence | reads `.config/.../~`; in order when isolated |
| The headline's letter spacing on Arabic | the joined letters come apart |
| Height of a 48 px line with one isolate, with one right-to-left mark | 64 px becomes 66, and 82 |
| A block with mirroring off inside a mirrored one | laid out from left to right |
| A `Binding` on `Commons.Translations`' file path, to ask for another language | works on Omarchy 4.6.3; on the 4.5.0 files the old text stays |
| A reader of ours for the asked language | gives the text at once, with the files of 4.5.0 and of 4.6.3 |
| The real `Texts.qml` and `ThemeSlot.qml` with that reader: `asked` set, the character's line read, `asked` cleared, in one turn | the line, a label and the direction are the asked ones, then Omarchy's again; the same with the files of 4.5.0 |
| A line too long, cut with `Text.ElideRight` in a mirrored column | Persian is cut at its end, on the left; an English title at its end, on the right, and starts inside the line |
| Languages with other digits in Omarchy's list | Persian and Bengali |
| The same line drawn with the locale in Italian and in its own language | the same pixels in Japanese, Persian, Urdu, Arabic, Hebrew, Hindi, Bengali and Thai; other forms of some characters in Chinese (both) and Korean |

Not seen yet: the real card and the real panel in a right-to-left language, and a whole Omarchy 4.5.

## Goals / Non-Goals

**Goals:**

- One place knows how the language shown is written, and the card, the panel and `lang=` read it from there.
- A line is put in order where it is built, in `view/`, so that a new text gets it without thinking of it.
- Nothing changes for texts in Latin letters, down to the pixel.

**Non-Goals:**

- A language setting in Ominous: `lang=` is for one card or one demo.
- Omarchy's own controls: their words ("2 selected"), their menus and their number field follow Omarchy.
- The order inside what the user wrote: a title that mixes two directions reads as Qt orders it.

## Decisions

### 1. The asked language: a second reader in `Texts.qml`

`Texts` gets one property, `asked` (a code, "" for none). Each of its three catalogs becomes an inline component `Area`,
a `Commons.Translations` with one `FileView` more for the asked file (`blockAllReads`, no `preload`, watched). `find()`
then has one branch more, first: with `asked` set, the text of that file through `Logic.englishForm`, else English.

- The whole asked language comes from its own file, then from English, never from a base language, and
  `allowAiTranslations` has no part in it: a look is for one file, and the only pair in Omarchy's list is `pt-BR` and
  `pt`. With `asked` empty nothing changes: base language and `showsLanguage` as today.
- `textsOf` of `tools/i18n.mjs` gets the same choice by a parameter of its own, not by its `allowAi`.
- `Logic.englishForm` picks "one" for 1 and "other" for the rest. For languages with more forms, the three texts of the
  panel that have a count can be in the wrong form. That
  needs no look with `omarchy language`: Omarchy picks the form, and who writes the language reads every form in
  `tools/i18n.mjs texts`. Turned down: a copy of Omarchy's plural rules, and an import of its `Plural.js`, which no
  module offers: by its path, a file that moves would stop the real cards, for a look.

Turned down:

- *A `Binding` on Omarchy's file path.* Less code, but it does not work with the files of 4.5.0 (table above).
- *The texts inside the payload.* Anybody who can call the shell could then write the warning about a link.
- *`allowAiTranslations` while the preview is open.* It says which languages may show, not which one to show.

### 2. How `lang=` is read

`logic/languages.mjs` gets one function for the two commands:

```js
/** The language a word of a command asks for (`lang=<code>`): null for any other word. */
export function askedLanguage(word, languages) { ... } // { code, known }
```

- `preview`: the word right after the phase and the mode, so the same word later stays in the title. `demo`: the word
  after the seconds.
- `previewPayload` needs the made-up meeting in the asked language, which is known only once the argument is read: it is
  split into `previewCommand(spec, languages)` (what was asked, or the refusal) and `previewPayload(asked, nowMs,
  meeting)`. `tools/still-payload.mjs`, which calls it only for the timing of a phase, reads `PREVIEW_PHASES` instead.
  `demoCommand(spec, languages)` returns the language beside the scene.
- A code with no texts is a new kind of `OUTCOMES`, `language`, for both commands, worded in `REPLIES`: `no texts in "xx";
  lang= takes one of: en, it, pt-BR`. The word typed is quoted with `Logic.quoted`.
- The codes there are come from the names in `i18n/card/`, listed by a third `FolderListModel` of `Service.qml`, as the
  theme folders are, and from `en`. Only a name with the form of a code counts (`Logic.isLanguageCode`, decision 3), so
  `reference.json` is never a language. Not from a list in the code: adding a language would then need an edit in
  `logic/`.

### 3. The way of the language to the card and to the panel

- **Card.** The payload gets `language`; `normalizePayload` keeps it only when `isLanguageCode` of `logic/languages.mjs`
  says so, else "". The form is the one Omarchy checks, `/^[a-z]{2,3}(-[A-Za-z]{2})?$/`: a code of that form with no file,
  such as `pt-br`, gives English. `Alert.qml` binds it to its `Texts`. `look()` never sets it, so the next real card, or
  an update, goes back by itself.
- **The words the service puts in the payload** (the made-up meeting, the character's lines). `cmdPreview` sets
  `root.texts.asked`, builds the payload and clears it, in one function with `try`/`finally`. Everything there is a
  binding read in the same turn, the character's lines of `ThemeSlot` included (table above), and the card and the panel
  have a `Texts` of their own, so neither ever sees it. Turned down: a second `Texts` with two more
  `ThemeSlot`, which would read six more files for as long as the shell runs.
- **Panel.** The service keeps `demoLanguage` beside `demoScene`, set before it and cleared by `endDemo`; `demoStatus`
  puts it in `status.demo.language`, and `BarWidget.qml` binds it to its `Texts`. Like `status.demo.look`, it is how the
  service speaks to the widget, not a promise to who reads `status`: the spec of `panel-demo` names neither.

### 4. What `Texts` says of the language shown

`Texts` and `textsOf` get three things more, all "as in English" when the texts are in English. The language shown is the
one `dayLocale` already works out from the panel's texts, or `asked`:

| Name | From |
|---|---|
| `rightToLeft` | `direction` in Omarchy's list |
| `digits(text)` | `zeroDigit` in Omarchy's list, through `Logic.withDigits(text, zero)` |
| `separator` | `Logic.listSeparator(code)` |

- `listSeparator` is a small table in `logic/languages.mjs`: `ar`, `fa`, `ur` "، ", `ja`, `zh-CN`, `zh-TW` "、", `th` " ",
  and ", " for the rest. It is not a text of `i18n/`: it is a fact about a script, nobody has to vouch for it, and as a
  text it would leave Italian and Brazilian Portuguese `open`. A test compares it with `Intl.ListFormat` for every code
  the table names. Arabic is the exception, written in the test: there CLDR puts "and" between all the items.
- `tools/i18n.mjs` cannot read Omarchy's list on GitHub, so `textsOf` has the four right-to-left codes and the two
  zeros of its own. The live block `language`, which compares the shell with `textsOf`, ties them (task 2.4).

### 5. Putting a line in order

Two functions in `view/texts.mjs`, next to `text()`, and nothing else in `view/` writes a direction character:

- `isolate(texts, value)` puts U+2068 and U+2069 around a value: always in a right-to-left language; in the others only
  when the value holds a right-to-left letter (`Logic.hasRightToLeft`).
- `line(texts, written)`, in a right-to-left language only, puts U+200F at the start of each line that does not begin with
  a right-to-left letter. Without it "ominous.json ..." would be ordered as an English line.

`text()` isolates each value and passes its result through `line()`. The lines built by hand use the same functions:
`headline`, `timeLine`, `keyHints`, `clockLabel` (`view/card.mjs`); the counts, the seconds, `moreLabels` and the tooltip
(`view/panel.mjs`). `clockTime` and `timeLine` get `texts` as their first parameter, as the others have.

Every number Ominous writes goes through `digits()`, where it becomes text: in `text()` for a value that is a number, and
by hand for those already joined into a string, which are the clock (`clockTime`), the countdown ("9:30"), "2 / 3" and
"15 s before". Never a whole line: "Room 4" would change too.

- The isolate is used only where it is needed because each one adds 2 px to a big line: with Latin letters the strings
  are the ones of today, and a test says so.
- A list of isolated items (`list` in `view/texts.mjs`) has no letter of its own to say its direction, so it is a line
  too: without that, the pictures showed the changed fields in reverse order inside a Persian line.
- Beside a row's name, a language with digits of its own has ": " in place of " · ": the Persian zero is a dot, and
  "· ۱ / ۲" reads as "10 / 2" (seen in the pictures).
- A text of more lines, such as the question before a save, gets the mark on each line.
- The mark, and not one more isolate around the whole line: Omarchy's controls align a label by its first letter with a
  direction, and an isolate hides it from them. The mark makes a line taller only where the font has no such glyph:
  in Persian and Arabic the letters already ask for that height.
- `cleanText` turns these characters into spaces, on purpose, since it cleans what comes from outside. The panel's line
  after a save passes through it (`showReply` in `BarWidget.qml`). `resultLine` then cleans each value it is given, and
  `showReply` keeps `cleanText` only for the reply that comes by IPC.
- Texts of `i18n/` still may not hold a direction character: they are added when the line is built.

### 6. The card's layout

- `LayoutMirroring.enabled: root.texts.rightToLeft` with `childrenInherit` on the card's surface; every `Text` of
  `Alert.qml` gets `horizontalAlignment: Text.AlignLeft`, which the mirroring turns round.
- What is placed by `x` follows by hand: the sprite, and the text column, which leaves the sprite's reserve on the other
  side. The fill of `ProgressLine` gets `anchors.left`. `PixelSprite` paints on a canvas, so the art is not flipped.
- The headline's letter spacing is 0 when its text holds a right-to-left letter (`Logic.hasRightToLeft`): Hebrew does
  not join its letters, and loses the spacing too, for one rule in place of a list of scripts.
- The keys do not change: with two buttons, either arrow goes to the other one.

### 7. The panel's layout

- The `Flickable` of `BarWidget.qml` sets `LayoutMirroring.enabled` from `texts.rightToLeft`, over the one of
  `KeyboardPanel`: a panel in English inside an Arabic Omarchy goes from left to right, and a demo in Persian inside
  an English one goes from right to left.
- Mirrored, the scroll bar goes to the left and would cover the rows, which start at `x` 0: `SettingsPanel` moves by the
  same width it already leaves free.
- Every `Text` of `SettingsPanel.qml` gets `horizontalAlignment: Text.AlignLeft`.
- The labels inside Omarchy's controls (menus, buttons, section titles) are placed by those controls, by the first letter
  with a direction. Ours reach them through `line()`, so they go to the side of the language; a calendar's name or a
  character's name goes where its own letters go, as in every menu of Omarchy.
- The mark of a closed "More settings" is "◂" in a right-to-left language; the font has it. The mark of an open one,
  "▾", stays.

### 8. The pictures

`OMINOUS_SHOOT_LANG` sets the language of `shoot-card.sh` and `shoot-panel.sh`, as `OMINOUS_SHOOT_FRAME` sets the frame;
without it, Omarchy's, as today. `make-preview.sh` and `make-doc-images.sh` still ask for Omarchy in English: the menus
of the panel hold words of Omarchy's own.

The check uses two made-up languages with real letters, written by the agent for this change alone and never committed:
Persian (right to left, joined letters, other digits) and Japanese (no spaces, wide characters). Their files are put in
`i18n/` for the pictures and taken out after; they stay in `drafts/`, where the batches of languages can start from them.

### 9. The words of the security map

In `docs/contributing/security.md`, for the user to read before the edit:

- Row "OmaCal agenda: title, place, calendar name, link", after "so line breaks and direction overrides cannot reshape or
  reorder the card": "; a place, a calendar name and a site are isolated in their line (`isolate` in `view/texts.mjs`), so
  right-to-left letters in one do not turn the times round".
- Row "IPC payload", after the sentence on `allowAiTranslations`: "`language` passes only with the form of a language code
  (letters, and one hyphen before a region), so it names a file of `i18n/` and never a path; a code with no texts gives
  English; the service sends it only for `preview`".
- Row "Panel commands", in place of "one cleaned plain-text line": the line is worded from the outcome with each name in
  it cleaned, and the reply that comes by IPC is cleaned whole (decision 5).
- Row "Translations", after where the texts come from: "How a language is written (its direction, its digits, the names
  of its days) comes from Omarchy's own list of languages". After when a language shows, which stays as it is, since it
  is about normal use: "To try a language, `preview` and `demo` can show one that is not released (`lang=`); its file is
  opened by its code, never by a path, and a text it lacks is in English". Under "Held by", the checks of the live block
  `language` for a language asked for and for a path in place of its code.

## Risks / Trade-offs

- [The real layout differs from the copy measured off screen] → the pictures of the real card and panel, in both
  languages, are tasks of their own, looked at before the review.
- [Omarchy 4.5 was tried only as two of its files on this machine] → no new API is used beyond `FileView` and
  `Commons.I18n.registryFile`, whose text is a function in 4.5 and a property in 4.6: `Texts` reads both forms, or on 4.5
  a right-to-left language would stay from left to right.
- [A line of `view/` built later without `isolate` or `line`] → a unit test runs every exported line of `view/card.mjs` and
  every text of the panel's model in a made-up right-to-left language, and fails for a value or a line without them.
- [A preview asked in the first moments of the shell, before the folder is listed] → the code is refused, and the next
  try works; no wait is added.
- [A look with `lang=` is not the whole of `omarchy language`] → it is all that anybody has to look at, or `lang=` would
  save nobody the change of Omarchy's language, which is what it is for. The live block `language` asks for the same
  things in both ways, in a process of its own, and fails when they part (task 2.4). What differs is not ours to correct,
  and the docs say so: the words inside Omarchy's controls and the side their menus open on; the form of the three texts
  with a count (decision 1); and the drawing of some Chinese and Korean characters, which follows the session's locale.
- [Hebrew lines that need the mark are some px taller than in English] → accepted: nothing is cut, and the card grows.
- [Qt sometimes cuts a title in Arabic letters without the "…", when no part of the next word fits] → accepted: it takes a
  title of more than three lines, it happens today too in an English card, with or without the mirroring and the clip
  (drawn off screen at nine sizes; Hebrew and Latin letters always get it), and the card would have to measure the
  text by itself.
