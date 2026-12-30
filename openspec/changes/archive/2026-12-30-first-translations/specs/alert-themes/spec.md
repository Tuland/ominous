# Spec Delta

## ADDED Requirements

### Requirement: Where a caption comes from
The caption of a phase SHALL be the first of these that exists for the name of the theme on the
card: the one in `captions` of `ominous.json`, the built-in one in Omarchy's language, the one in
the theme file. An empty one in `captions` SHALL give no caption. When a theme is replaced by its
mode's default, the default's name SHALL count.

#### Scenario: The user's own line
- **WHEN** `captions` holds an angry line for `marine` and Omarchy's language is Italian
- **THEN** the angry marine says the user's line, and its other two phases speak Italian

#### Scenario: No line for one phase
- **WHEN** `captions` holds `""` for the relaxed phase of `shiba`
- **THEN** the relaxed shiba shows no caption, and the card leaves no gap for it

#### Scenario: A theme of the user's own
- **WHEN** the user's theme `robot` has a caption in its file and `captions` does not name it
- **THEN** the card shows the caption of the file, whatever Omarchy's language is

#### Scenario: A copy of a built-in theme with other colors
- **WHEN** the user's `marine.json` changes the colors of the built-in one and holds a caption of its own
- **THEN** the card shows the user's colors and the built-in marine's lines, in Omarchy's language

#### Scenario: A theme that does not exist
- **WHEN** `themes.playful` names a theme that cannot be found
- **THEN** the card shows the built-in `marine` with the marine's lines

### Requirement: Lines of the built-in characters
Every built-in character SHALL have a line for each phase in every shipped language, in its own
voice: the shiba barks, the boss speaks office jargon. The built-in theme files SHALL hold no
caption.

#### Scenario: A line is missing
- **WHEN** a built-in character has no line for one phase in one shipped language
- **THEN** the unit tests fail and name the character, the phase and the language

#### Scenario: The shiba in Italian
- **WHEN** Omarchy's language is Italian and the shiba goes from relaxed to tense to angry
- **THEN** it barks with the Italian word for a bark, quiet, then questioning, then loud

### Requirement: Names of built-in characters
The name of a built-in character SHALL never change once released, since users' files hold it. It
SHALL be one word of at most 12 lower-case Latin letters, and SHALL NOT be a third-party name or
trademark.

#### Scenario: A name too long
- **WHEN** a new character's name has 13 letters
- **THEN** the unit tests fail and name it

## MODIFIED Requirements

### Requirement: Theme files
A theme SHALL be a JSON file named `<name>.json`. For each phase (relaxed, tense, angry) it
SHALL be able to define:
- a signal color, given as an Omarchy palette role (`accent`, `urgent`, `foreground`, `muted`,
  `background`) or as a hex color;
- an optional caption ("Where a caption comes from" says when it is used);
- an optional sprite.

A theme SHALL also be able to enable the progress bar. Themes SHALL be looked up first in
`~/.config/omarchy/ominous/themes/` and then among the themes shipped with the plugin, so a
user theme with the same name overrides the colors, the art and the progress bar of a built-in one. A missing phase color SHALL fall back
to the default for that phase: accent for relaxed, a blend of accent and urgent for tense,
urgent for angry. When the user themes folder does not exist, the service SHALL create it at
start and SHALL watch it from then on, without a restart.

#### Scenario: User theme overrides a built-in one
- **WHEN** `~/.config/omarchy/ominous/themes/marine.json` exists
- **THEN** the playful mode with theme `marine` uses the colors and the art of the user's file, not the built-in ones

#### Scenario: Missing phase color
- **WHEN** a theme defines no color for the tense phase
- **THEN** the tense phase uses the default tense color

#### Scenario: First start without the themes folder
- **WHEN** the shell starts with no `~/.config/omarchy/ominous/themes/` folder, and the user
  later saves `marine.json` there
- **THEN** the folder exists after start, no error is logged, and the playful mode with theme
  `marine` uses the colors and the art of the user's file without a restart

### Requirement: Built-in themes
The plugin SHALL ship four themes:
- `classic`: professional; no sprite and no captions; colors from the Omarchy palette roles;
  progress bar enabled.
- `marine`: playful; an original helmeted soldier, drawn as a realistic pixel bust.
- `shiba`: playful; an original pixel shiba with lines of barks.
- `boss`: playful; an original pixel office manager in a suit, with office-jargon lines.

Each playful theme SHALL have three distinct expressions, one per phase, and a line per
phase ("Lines of the built-in characters"). All built-in art SHALL be original, and no built-in theme SHALL use a third-party name
or trademark.

#### Scenario: Built-in themes available
- **WHEN** `themes.playful` is `shiba`, `marine` or `boss` and no user theme of that name exists
- **THEN** the shipped theme is used

#### Scenario: The boss keeps its colors under any Omarchy theme
- **WHEN** the shipped `boss` theme is shown under two Omarchy themes with different accent and urgent colors
- **THEN** its palette names no theme role, its opaque cells have the same colors under both, and its semi-transparent cells blend over each card as semi-transparent cells do

#### Scenario: The marine keeps its colors under any Omarchy theme
- **WHEN** the shipped `marine` theme is shown under two Omarchy themes with different accent and urgent colors
- **THEN** its palette names no theme role and its opaque cells have the same colors under both

#### Scenario: The shiba barks
- **WHEN** the shipped `shiba` theme goes from relaxed to tense to angry
- **THEN** each phase shows its own caption: a quiet bark, a questioning one, then loud ones
