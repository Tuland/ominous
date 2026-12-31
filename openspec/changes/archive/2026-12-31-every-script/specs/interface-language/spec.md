# Spec Delta

## ADDED Requirements

### Requirement: A language for one preview or one demo
`preview` and `demo` SHALL take `lang=<code>`, a language Ominous has texts for, released or not, and SHALL show that
card or that panel in it, over "The card and the panel follow Omarchy's language". A text it lacks SHALL be in English.
No setting, file or other card SHALL change. Any other code SHALL be refused with a line naming the codes there are.

#### Scenario: A card in another language
- **WHEN** Omarchy's language is Italian and the user runs `preview "angry playful lang=pt-BR"`
- **THEN** the card, its made-up meeting and the character's line are in Brazilian Portuguese, and Omarchy, the bar panel and `ominous.json` are as before

#### Scenario: The next card
- **WHEN** a preview with `lang=pt-BR` was shown and a real alert opens
- **THEN** its card is in Omarchy's language

#### Scenario: A language not released
- **WHEN** Ominous has a Danish that is not released, `allowAiTranslations` is not set, and the user runs `demo "more 20 lang=da"`
- **THEN** the panel is in Danish until the demo ends, then in the language it had

#### Scenario: English asked for
- **WHEN** Omarchy's language is Italian and the user runs `preview "relaxed lang=en"`
- **THEN** the card is in English, weekdays included

#### Scenario: A language Ominous does not have
- **WHEN** the user runs `preview "angry lang=xx"`
- **THEN** no card opens, and the command prints that there is no text in "xx" and the codes it takes, `en` included

### Requirement: The direction of the language shown
The card and the bar panel SHALL be laid out from right to left when the language they are shown in is written so, and
from left to right in any other case, whatever Omarchy's own direction. Laid out from right to left, lines, buttons,
rows and the fill of the progress bar SHALL start from the right. The keys SHALL do the same in both.

#### Scenario: A card in Persian
- **WHEN** a card is shown in Persian
- **THEN** its lines start at the right edge of the text, Join is the rightmost button, and the progress bar fills from the right

#### Scenario: The panel in Persian
- **WHEN** the bar panel is shown in Persian with "More settings" open
- **THEN** each setting's name is on the right and its control on the left, and the scroll bar covers no row

#### Scenario: Arabic not shown
- **WHEN** Omarchy's language is Arabic and Ominous has no Arabic, or one it may not show
- **THEN** the card and the panel's rows are in English, from left to right

#### Scenario: The arrow keys
- **WHEN** a card in Persian has Join selected and the user presses the left or the right arrow
- **THEN** Dismiss is selected

### Requirement: Lines start on one side
Every line of the card and of the panel's own rows SHALL start on the side its language starts from, whatever the
letters it holds. A line that opens with a name, a key or a number SHALL still read in the direction of its language.

#### Scenario: An English title in Persian
- **WHEN** a card in Persian shows a meeting titled "Quarterly planning"
- **THEN** the title starts at the right edge, as the other lines, and reads "Quarterly planning"

#### Scenario: A Hebrew title in English
- **WHEN** a card in English shows a meeting whose title is in Hebrew
- **THEN** the title starts at the left edge, as the other lines, and its words read from right to left

#### Scenario: A line that opens with a file name
- **WHEN** the panel in Persian says that `ominous.json` is not valid
- **THEN** the file name is on the right and the Persian words follow it on its left

#### Scenario: Latin letters only
- **WHEN** the card and the panel are in English, Italian or Brazilian Portuguese and every value is in Latin letters
- **THEN** they are drawn as before this requirement, pixel for pixel

### Requirement: Joined letters stay joined
No line SHALL add space between the letters of a script that joins them.

#### Scenario: The headline in Persian
- **WHEN** a card in Persian opens
- **THEN** the letters of its headline are joined as in any Persian text

#### Scenario: An Arabic calendar name in English
- **WHEN** a card in English shows a calendar whose name is in Arabic
- **THEN** the letters of the name are joined

### Requirement: The language's digits
Times, countdowns, counts, seconds and percentages that Ominous writes SHALL use the digits Omarchy gives for the
language they are shown in. Digits inside a name, a site, a path or what the user wrote SHALL stay as they are, and so
SHALL the digits of a field where the user types.

#### Scenario: A countdown in Persian
- **WHEN** a card in Persian opens 9 minutes and 30 seconds before the start
- **THEN** the countdown has "۹:۳۰", and the time line has Persian digits

#### Scenario: A room number
- **WHEN** a card in Persian shows the place "Room 4"
- **THEN** the place reads "Room 4"

#### Scenario: Arabic
- **WHEN** a card is shown in Arabic, for which Omarchy gives the digits 0 to 9
- **THEN** its times have the digits 0 to 9

### Requirement: Lists as the language writes them
Between the items of a list, Ominous SHALL put the separator of the language the list is shown in: the Arabic comma in
Arabic, Persian and Urdu, "、" in Japanese and Chinese, a space in Thai, a comma and a space in every other.

#### Scenario: A changed meeting in Japanese
- **WHEN** a card in Japanese says that the title and the place changed
- **THEN** the two names have "、" between them

#### Scenario: A changed meeting in Italian
- **WHEN** a card in Italian says that the title and the place changed
- **THEN** the two names have a comma and a space between them
