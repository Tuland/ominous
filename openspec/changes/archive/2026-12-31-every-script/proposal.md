# Proposal

## Why

Many languages are about to be added, and four of Omarchy's fifty are written from right to left (Arabic, Persian,
Hebrew, Urdu). On the card those would be hard to read: some lines sit on the left and some on the right, the buttons
stay on the left, joined letters come apart and a path shows its parts in the wrong order. Fixing this first means that
no language is looked at twice.

One fault is already there for everybody: on an English or Italian card, a place written in Hebrew or Arabic turns the
time line round, so a meeting from 10:00 to 10:30 reads "10:30 – 10:00".

Looking at a language is also slow today: `omarchy language <code>` changes the whole desktop and restarts the shell,
once to go and once to come back.

## What Changes

For who works on the texts:

- **`lang=<code>` for `preview` and `demo`**: `preview "angry playful lang=fa"` and `demo "more 20 lang=fa"` show that
  card, or that panel, in a language of Ominous, released or not, with nothing else changed on the desktop and nothing
  written. A code Ominous has no texts for is refused, with the ones it has.
- `tools/shoot-card.sh` and `tools/shoot-panel.sh` take the same choice from `OMINOUS_SHOOT_LANG`.

For who reads a language written from right to left:

- **The card and the panel are mirrored** when the language they show is written that way: lines start on the right,
  the character sits on the right (its art is not flipped), buttons and the progress bar start from the right.
- **The direction is the one of the language shown**, not of Omarchy: when Omarchy is in Arabic and Ominous has no
  Arabic to show, everything is in English and from left to right.

For everybody:

- **A value keeps its own direction** inside a line: a place, a site, a file path. This is what puts the times back in
  order beside a Hebrew place.
- **Every line of the card starts on the same side**: a Hebrew title on an English card goes to the left, with the
  other lines, instead of alone on the right.
- **Digits and lists as the language writes them**: Persian and Bengali digits in times, countdowns and counts; the
  comma of Arabic, Persian, Urdu, Japanese and Chinese, and the space of Thai, between the items of a list.

With texts in Latin letters only, the card and the panel look exactly as they do now.

Not in this change: any new language; the replies of the terminal commands, English in every language; the words of
Omarchy's own controls inside the panel, which follow Omarchy's language; `lang=` for `test`. Thai, Hindi, Bengali,
Sinhala, Tamil, Japanese, Chinese and Korean were measured and need no work on wrapping or heights.

One project-rule file is touched, for the user to know: `docs/contributing/security.md` (the "IPC payload" and "OmaCal
agenda" rows). Its new words are in `design.md`, decision 9, and the user reads them before the edit.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `interface-language`: a language for one preview or one demo; the direction of the language shown; lines that start
  on one side; the language's digits and list separator.
- `alert-phases`: the argument of `preview` takes a language.
- `panel-demo`: the argument of `demo` takes a language.
- `alert-themes`: the character sits where the text starts, on the right in a right-to-left language; its height on the
  card becomes a requirement of its own, with the same rule as today.
- `untrusted-input`: calendar text never changes the order of the words around it; the language of a payload is checked.

## Impact

- Shipped code: `logic/languages.mjs`, `logic/values.mjs`, `logic/payloads.mjs`, `logic/panel.mjs`; `view/texts.mjs`,
  `view/card.mjs`, `view/panel.mjs`, `view/terminal.mjs`; `components/Texts.qml`, `components/ProgressLine.qml`,
  `components/SettingsPanel.qml`; `Alert.qml`, `BarWidget.qml`, `Service.qml`. No network and no new kind of file: the
  same `i18n/` files, and Omarchy's list of languages, which the shell reads already.
- Tools: `tools/i18n.mjs` (`textsOf`), `tools/still-payload.mjs`, `tools/shoot-card.sh`, `tools/shoot-panel.sh`.
- Tests: `tests/view.test.mjs`, `tests/payload.test.mjs`, `tests/demo.test.mjs`, `tests/i18n.test.mjs`,
  `tests/panel.test.mjs`, `tests/tools.test.mjs`, `tests/style.test.mjs`, and the blocks `language`, `preview` and
  `demo` of `tests/live.sh`.
- Docs: `docs/usage.md`, `docs/glossary.md`, `docs/contributing/development.md`,
  `docs/contributing/translations.md`, `docs/contributing/security.md`, `CHANGELOG.md`.
- Omarchy 4.5 stays the minimum. The README does not change: with nothing asked, Ominous follows Omarchy's language.
