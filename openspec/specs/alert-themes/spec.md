# alert-themes Specification

## Purpose
Lets the alert card be dressed by interchangeable themes: a professional look and a playful
look with pixel-art characters and ironic captions. A small switch on the card swaps between
them and the choice is remembered.

## Requirements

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

### Requirement: A saved theme is in use
After a theme file is changed, its last content SHALL be in use within two seconds of the last change, without a
shell restart, however the file is written: also by a program that empties it first and writes it afterwards.
While a file keeps changing, the theme read before MAY stay in use until the changes stop.

#### Scenario: Saved by an editor that empties the file first
- **WHEN** the theme in use is the user's file, and an editor saves it by emptying it and writing it again
- **THEN** within two seconds the card and the panel use the theme as saved, and `status` reports no theme error

### Requirement: Broken themes never break the alert
A theme that cannot be found, cannot be read or is not valid JSON SHALL be replaced by the
built-in default for its mode: `classic` for professional, `marine` for playful, whatever the
epoch. The failure SHALL be reported by the `status` IPC in a theme error field, separate from
the agenda error. An invalid sprite SHALL be dropped and the rest of the theme SHALL still
apply. The alert SHALL always open.

#### Scenario: Unknown theme name
- **WHEN** `themes.playful` names a theme that does not exist and the mode is playful
- **THEN** the card opens with the built-in `marine` theme and `status` reports the missing theme

#### Scenario: Unknown theme name at the latest epoch
- **WHEN** a user at epoch 2 has `themes.playful` naming a theme that does not exist
- **THEN** the card opens with the built-in `marine` theme, not an empty one

#### Scenario: Malformed sprite
- **WHEN** a theme's sprite has frames of different sizes
- **THEN** the card shows no sprite for that theme, and its colors and captions still apply

### Requirement: Professional and playful modes
The card SHALL have two modes, professional and playful. Each mode SHALL use the theme named
by `themes.professional` (default `classic`) or `themes.playful` in `ominous.json`. `mode` in
`ominous.json` SHALL set the mode used before the user has ever toggled the switch. The defaults
of `mode` and `themes.playful` SHALL be those of the user's epoch (configuration, "Versioned
defaults").

#### Scenario: Defaults
- **WHEN** a user at epoch 2 sets none of `mode`, `themes.professional` and `themes.playful` in `ominous.json`
- **THEN** the card opens in playful mode with a character picked by `shuffle`, and the professional mode uses `classic`

#### Scenario: Defaults of an existing install
- **WHEN** a user at epoch 1 sets none of `mode`, `themes.professional` and `themes.playful`
- **THEN** the card opens in professional mode with the `classic` theme

#### Scenario: Choosing the playful theme
- **WHEN** `themes.playful` is `shiba` and the mode is playful
- **THEN** the card uses the `shiba` theme

### Requirement: Mode switch on the card
The card SHALL show a small switch for the mode. The switch SHALL be visually subdued at rest
and SHALL NOT draw attention away from the meeting details. A click on the switch or the `M` key
SHALL toggle the mode. The switch SHALL NOT be part of the Join/Dismiss keyboard cycle, and
toggling it SHALL NOT change which button is selected. The first-second input guard SHALL apply
to the switch as it applies to the buttons. Toggling SHALL restyle the open card at once,
without closing it.

#### Scenario: Toggle with the keyboard
- **WHEN** the card has been open for more than a second and the user presses `M`
- **THEN** the mode flips, the card restyles in place, and the selected button is unchanged

#### Scenario: Guarded toggle
- **WHEN** the user presses `M` within the first second after the card opens
- **THEN** nothing happens

#### Scenario: Tab skips the switch
- **WHEN** the user presses Tab on a card with a meeting link
- **THEN** the selection moves between Join and Dismiss only

### Requirement: Mode persists
Toggling the switch SHALL save the mode to `~/.local/state/ominous/state.json` and SHALL NOT
modify `ominous.json`. A saved mode SHALL take precedence over `mode` in `ominous.json` and
SHALL survive shell restarts. If saving fails, the open card SHALL still switch mode and the
failure SHALL be written to the shell log.

#### Scenario: Mode remembered across alerts
- **WHEN** the user switches to playful and a later alert opens after a shell restart
- **THEN** the later alert opens in playful mode

#### Scenario: Config untouched
- **WHEN** the user toggles the mode
- **THEN** `ominous.json` is byte-for-byte unchanged

#### Scenario: Reset to config
- **WHEN** the state file is deleted
- **THEN** the next alert uses `mode` from `ominous.json`

### Requirement: Pixel-art sprites
A sprite SHALL be defined as text in the theme. It SHALL have a palette that maps single
characters to colors (palette roles, hex colors, or transparent), and per phase one or more
frames of equal-length rows, at most 40x40 cells and at most 64 frames per phase; a theme
outside these limits SHALL have no sprite. A phase whose frame list is missing or empty SHALL
have no sprite of its own, and the other phases SHALL keep theirs, also after the theme travels
to the card. Each cell SHALL be drawn as a sharp,
whole-pixel square with no smoothing, so the art stays crisp at any shell scale. Characters not
in the palette SHALL be drawn transparent.

#### Scenario: Crisp rendering
- **WHEN** a 16x16 sprite is shown at any shell spacing scale
- **THEN** every cell is the same whole number of pixels on each side, with no blurred edges

#### Scenario: Palette follows the Omarchy theme
- **WHEN** a sprite's palette uses the `urgent` role and the Omarchy theme changes
- **THEN** those cells take the new theme's urgent color

#### Scenario: Too many frames
- **WHEN** a user theme has 20000 frames in one phase
- **THEN** the card shows no sprite for that theme, and its colors and captions still apply

#### Scenario: A phase without frames
- **WHEN** a user theme gives relaxed and angry frames, and tense an empty frame list
- **THEN** the card shows the sprite in relaxed and angry, and none in tense

#### Scenario: Largest sprite
- **WHEN** a user theme's frames are 40x40 cells
- **THEN** the card shows the sprite

#### Scenario: Sprite too large
- **WHEN** a user theme's frames are 41 cells wide
- **THEN** the card shows no sprite for that theme, and its colors and captions still apply

### Requirement: Animation grows with urgency
A phase with more than one frame SHALL cycle its frames at the phase's frame interval. A phase
SHALL be able to set `loopFrom`, the index of the first looped frame: its frames then play once
from the first, and after the last frame the cycle goes back to frame `loopFrom`, never to the
frames before it. A `loopFrom` that is missing, not a whole number, negative, or not below the
number of frames SHALL mean 0, so every frame loops. The frames SHALL start again from the first
whenever the card opens, the phase changes, or the theme in use changes (switching mode
included), except in the tense phase when its intro does not fit the time tense has: they then
start at `loopFrom` (alert-phases, "Tense intro plays whole or not at all"). They SHALL NOT
start again when an open card is updated with new meeting details. A
theme SHALL be able to request a short shake in the angry phase: it SHALL come once when the
angry phase begins or the card opens already angry, or, when the phase's `loopFrom` is above 0,
instead once each time the frames reach `loopFrom` from the frame before it. Built-in playful themes SHALL keep a
single still frame in relaxed, animate slowly in tense and animate faster in angry. Animations
SHALL never flash the whole card.

#### Scenario: Still while relaxed
- **WHEN** a built-in playful theme is in the relaxed phase
- **THEN** the sprite does not move

#### Scenario: Escalation
- **WHEN** a built-in playful theme moves from tense to angry
- **THEN** the sprite's frames cycle faster than in tense, and the sprite shakes briefly once: at once when its angry phase has no `loopFrom`, or when the loop starts when it has one

#### Scenario: Intro then loop
- **WHEN** a phase has 7 frames and `loopFrom` 4, and its intro is played (any phase but tense, or tense with time for its intro)
- **THEN** frames 0 to 6 play once, then frames 4, 5 and 6 repeat, and frames 0 to 3 do not show again while the phase lasts

#### Scenario: Invalid loopFrom
- **WHEN** a phase has 3 frames and `loopFrom` is 3, -1, 1.5 or `"2"`
- **THEN** all three frames loop, as with no `loopFrom`

#### Scenario: Shake when the loop starts
- **WHEN** the angry phase asks for a shake, has `loopFrom` 4, and begins on an open card
- **THEN** the sprite does not shake when the phase begins, and shakes once when frame 4 first shows

#### Scenario: Meeting update keeps the loop
- **WHEN** an angry card is in its laugh loop and the meeting's title or link changes in the calendar
- **THEN** the card shows the new details and the laugh loop goes on, with no intro and no shake

#### Scenario: Intro again after a mode switch
- **WHEN** an angry card is in its laugh loop and the user switches to professional and back to playful
- **THEN** the angry frames start again from the first, and the shake comes again when the loop starts

#### Scenario: Tense starts in the loop when its intro does not fit
- **WHEN** a playful card opens 4 seconds before the start, in tense, with a theme whose tense intro is 7.2 seconds
- **THEN** the tense frames start at `loopFrom` instead of the first frame

### Requirement: Playful layout
When the active theme has a sprite for the current phase, the sprite SHALL sit beside the card's
text, on the side where its lines start: the left, or the right in a language written from right to
left, with its art never flipped. The card SHALL grow wider to make room, with an animated width, and
the text column SHALL keep the same width as in the layout without a sprite. Its height on the card
follows "Height of the character on the card".

#### Scenario: Switching to playful widens the card
- **WHEN** the user switches from `classic` to `marine` on an open card
- **THEN** the card widens smoothly, the sprite appears on the left, and the title wraps exactly as before

#### Scenario: Long title
- **WHEN** a playful card shows a title that wraps to three lines
- **THEN** the sprite moves down to stay centred between the top of the title and the caption, beside the countdown

#### Scenario: Sprite taller than the text
- **WHEN** the sprite is taller than the card's text column
- **THEN** the sprite starts at the top of the text column, and the card grows taller so the sprite stays inside it

#### Scenario: A language written from right to left
- **WHEN** a playful card is shown in Persian
- **THEN** the sprite is on the right of the text, drawn as in any other language, and the text column has the same width

### Requirement: Captions
A phase's caption, when defined, SHALL be shown on the card as plain text, never interpreted as
markup, on a single line that is elided when it does not fit and drawn within that line. The
caption SHALL be drawn in the card's text color, not in the phase color. Line
breaks, control characters, text-direction marks and zero-width spaces in a caption SHALL become
spaces, as in calendar text. Captions SHALL NOT replace the
meeting title, time, countdown or buttons.

#### Scenario: Ironic caption
- **WHEN** the `shiba` theme is in the angry phase
- **THEN** the card shows that phase's caption alongside the unchanged meeting details

#### Scenario: A caption with stacked marks
- **WHEN** a user theme's caption is a letter carrying sixty combining marks and a direction override
- **THEN** the caption is drawn within its line, in reading order, and does not cover the buttons

#### Scenario: Caption color when angry
- **WHEN** the angry phase shows a caption
- **THEN** the caption has the same color as the meeting title, while the countdown keeps the angry color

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

### Requirement: Status reports mode and themes
`omarchy-shell ominous status` SHALL include the active mode and the configured theme or strategy
for each mode, and, when playful uses a strategy, the next character and the excluded themes. It
SHALL still never print meeting titles.

#### Scenario: Status output
- **WHEN** the user runs `omarchy-shell ominous status` with the mode set to playful
- **THEN** the JSON includes the mode `playful` and both theme names, and no meeting title

#### Scenario: Status with a strategy
- **WHEN** `themes.playful` is `shuffle`, `boss` is excluded and the next character is `shiba`
- **THEN** the JSON includes `shuffle`, the next character `shiba` and the excluded `boss`

### Requirement: Theme commands
`omarchy-shell ominous themes` SHALL list every theme available: the files in
`~/.config/omarchy/ominous/themes/` and those shipped with the plugin. For each theme it SHALL
say where the theme comes from (a user file overriding a shipped one says so) and which mode
uses it. `omarchy-shell ominous theme "<name> [professional|playful]"` SHALL make that theme the
one the mode uses, playful when no mode is given. The choice SHALL be saved to
`~/.local/state/ominous/themes.json`, SHALL take precedence over `themes` in `ominous.json` and
SHALL apply from the next alert. `ominous.json` SHALL NOT be modified. An unknown or invalid
name SHALL be refused with the list of available themes, and nothing SHALL be saved.
`theme "reset [professional|playful]"` SHALL drop the saved choice for that mode, or for both
when no mode is given, so `ominous.json` applies again.

#### Scenario: Listing themes
- **WHEN** the user at epoch 1 runs `omarchy-shell ominous themes` with no user themes and the default config
- **THEN** the output lists `boss`, `classic` (used by professional), `marine` (used by playful) and `shiba`, all shipped

#### Scenario: Switching to the dog
- **WHEN** the user runs `omarchy-shell ominous theme shiba`
- **THEN** the next playful alert uses `shiba`, `status` reports `shiba` for playful, and `ominous.json` is unchanged

#### Scenario: Choosing a mode
- **WHEN** the user runs `omarchy-shell ominous theme "marine professional"`
- **THEN** the professional mode uses `marine` and the playful mode keeps its theme

#### Scenario: Unknown theme
- **WHEN** the user runs `omarchy-shell ominous theme poodle`
- **THEN** the command answers that there is no such theme, lists the available ones, and nothing changes

#### Scenario: Back to the config
- **WHEN** the user runs `omarchy-shell ominous theme reset`
- **THEN** both modes use the themes named in `ominous.json` again, or the defaults

### Requirement: Semi-transparent sprite cells
A palette color given as hex with an alpha channel (`#rrggbbaa`) SHALL be drawn over the
card's background at that opacity, so the card shows through the cell. A fully opaque hex color
SHALL cover the card as before.

#### Scenario: Half-transparent cell on a light card
- **WHEN** a user theme's palette maps a letter to `#00000080` and the card's background is light
- **THEN** those cells show a grey halfway between black and the card's background

#### Scenario: The same cell on a dark card
- **WHEN** the same theme is shown with a dark Omarchy theme
- **THEN** those cells take the darker blend of the dark background, not the light one's grey

### Requirement: Shipped themes flash at most twice a second
A shipped theme's sprite SHALL NOT flash more than twice in any window of as many frame steps as
fit in one second, over each phase as the card plays it (intro once, then the loop over and
over), on a light card and on a dark one, measured on the whole sprite and on each of its halves.
A flash is a pair of opposing changes of at least 0.1 in mean relative luminance, the darker
state below 0.8: a measure modelled on WCAG 2.3.1's general flash, with a stricter count, not a
full WCAG area analysis.

#### Scenario: A storm on a light card
- **WHEN** the shipped `shiba` theme plays its angry phase on a light card
- **THEN** no one-second window of its intro and loop holds more than two flashes

#### Scenario: Every shipped theme on both cards
- **WHEN** any shipped theme plays any phase on a light or a dark card
- **THEN** no one-second window holds more than two flashes

#### Scenario: A flash on half the sprite
- **WHEN** the top half of a sprite flashes and the bottom half stays dark, so the whole sprite's mean moves by less than 0.1
- **THEN** the flashes of the top half count against the limit

#### Scenario: Empty cells and window length
- **WHEN** a phase runs at 120 ms a frame and its sprite has empty cells
- **THEN** a window is 8 frame steps, and an empty cell counts as the card behind it

### Requirement: Theme commands with a strategy
`theme "<strategy>"` SHALL make the playful mode pick its character with that strategy, saved
like a theme choice; a strategy for professional SHALL be refused. When a theme name is refused,
the strategies SHALL be listed with the themes. With a strategy, `themes` SHALL name it and mark
the themes in the pool, the excluded ones and the next one.

#### Scenario: Choosing a strategy
- **WHEN** the user runs `omarchy-shell ominous theme daily`
- **THEN** the playful mode picks its character with `daily` from the next alert

#### Scenario: A strategy for professional
- **WHEN** the user runs `omarchy-shell ominous theme "shuffle professional"`
- **THEN** the command refuses it and nothing changes

#### Scenario: Listing themes with a strategy
- **WHEN** the user at epoch 2 runs `themes` with no user themes, `boss` excluded and `shiba` next
- **THEN** the output names `shuffle` for playful, marks `marine` and `shiba` as in the pool, `shiba` as next and `boss` as excluded

### Requirement: An emoji per character
A theme SHALL be able to name one emoji in an optional `emoji` field. The bar panel SHALL show it beside the
theme's name; the card SHALL NOT use it. The shipped themes SHALL carry 🪖 `marine`, 🐕 `shiba`,
👔 `boss` and 💼 `classic`. A strategy SHALL show the emoji of its group: 🎲 for the random strategies. A theme with no emoji, or with a value
that is not one emoji, SHALL show 👤. A sequence joined by zero-width joiners counts as one
emoji; two emoji side by side do not.

#### Scenario: Shipped characters
- **WHEN** the panel lists the playful choices
- **THEN** `marine` shows 🪖, `shiba` 🐕, `boss` 👔, and `shuffle` and `daily` 🎲

#### Scenario: A custom theme without an emoji
- **WHEN** the user adds `~/.config/omarchy/ominous/themes/robot.json` with no `emoji`
- **THEN** the panel shows `robot` with 👤, and the theme works on the card as before

#### Scenario: Two emoji side by side
- **WHEN** a user theme holds `"emoji": "🐕🐕"`
- **THEN** the panel shows 👤 for it

#### Scenario: A value that is not an emoji
- **WHEN** a user theme holds `"emoji": "<b>long text</b>"`
- **THEN** the panel shows 👤 for it

### Requirement: Mode chosen in the panel
Choosing the mode in the bar panel, or with `omarchy-shell ominous mode "<mode>"`, SHALL save it to `~/.local/state/ominous/state.json` with the
same content the card's switch saves, and SHALL NOT modify `ominous.json`. The service and the
card's overlay SHALL each replace the file whole, so the last choice wins. The mode chosen SHALL
apply from the next alert, and a card already on screen SHALL take it at the next agenda read.

#### Scenario: Mode from the panel
- **WHEN** the user picks professional in the panel
- **THEN** `state.json` holds `{ "mode": "professional" }`, the next card opens in professional mode, and a card already on screen takes it at the next agenda read, as after `M`

#### Scenario: Last choice wins
- **WHEN** the user picks playful in the panel, then presses `M` on a card to go professional
- **THEN** `state.json` holds professional, and the panel shows professional

#### Scenario: The mode command
- **WHEN** the user runs `mode "playful"`, then `mode "loud"`
- **THEN** the first saves playful; the second is refused, naming the two modes, and saves nothing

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
Every built-in character SHALL have an English line for each phase, in its own voice: the shiba barks, the
boss speaks office jargon. A language MAY lack a line, and the character then says the English one. The
built-in theme files SHALL hold no caption.

#### Scenario: A line is missing
- **WHEN** a built-in character has no English line for one phase
- **THEN** the unit tests fail and name the character and the phase

#### Scenario: A line a language lacks
- **WHEN** Omarchy's language is Italian and the angry line of a character has no Italian
- **THEN** the angry card says the English line, and its other texts are in Italian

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

### Requirement: Height of the character on the card
The sprite SHALL be centred vertically on the text from the top of the title to the bottom of the last line above the
buttons, but never placed above the top of the text column. The card SHALL be at least tall enough to hold the sprite
inside its padding.

#### Scenario: A title of one line
- **WHEN** a playful card shows a title of one line and a sprite shorter than the text above the buttons
- **THEN** the space over the sprite, up to the top of the title, is the same as the space under it, down to the last line above the buttons

#### Scenario: A sprite as tall as the text
- **WHEN** a playful card shows a sprite as tall as its text column
- **THEN** the whole sprite is inside the card's padding, and its top is not above the text column

### Requirement: What Ominous never evokes
The texts, and the names and art of the built-in characters, SHALL bring to mind, as weighed below, no political party,
movement, leader, regime, coup or terrorist group, of any side or time, no real war, massacre or tragedy, no motto,
flag or badge of a real army or unit, no religion and no hatred of a group of people, not even as a joke or to mock it.
This SHALL hold in every language, English included, released or not. What a reader of today thinks of SHALL count, not what the author meant.

#### Scenario: A phrase with a political echo
- **WHEN** a proposed line fits the character and the scene, and it is the slogan of a movement, or a slogan with a word
  changed
- **THEN** the line is dropped, whoever says it, and another one takes its place

#### Scenario: A soldier on duty
- **WHEN** a soldier with a plain helmet reports, warns of something coming or shouts an order, and nothing recalls one
  army or one war
- **THEN** the line and the drawing may stay

#### Scenario: The same words from somebody else
- **WHEN** a line was accepted for one character in one language, and it is proposed for another character or in another
  language
- **THEN** it is judged there on its own: it is neither accepted nor dropped because of what was decided before

#### Scenario: A common word
- **WHEN** a line uses an everyday word that such a group has used too, and the line as a whole recalls no group
- **THEN** the line may stay

#### Scenario: A label
- **WHEN** one of the two checkers of a language not released says that people who read a label of the panel think first
  of the motto of a regime, and whose
- **THEN** the label is contested, and it is written with other words

#### Scenario: A user's own line
- **WHEN** a user writes a line in `captions` or in a theme of their own
- **THEN** the card shows it as it is: the rule is for what Ominous ships

### Requirement: A doubt is explained
A reader's doubt SHALL say who or what comes to mind, why, whether it comes first, and whether many people would think of
it by themselves or few. Without one of these it SHALL be asked once more, and without an answer it SHALL NOT count.

#### Scenario: A doubt nobody can explain
- **WHEN** a reader says that a line sounds political, and does not say who or what it recalls, or how many people
  would think of it
- **THEN** the reader is asked once more, and without an answer the doubt does not count

### Requirement: How much a doubt weighs
Who asked SHALL apply the level, and one doubt that counts SHALL be enough to drop a proposal. A doubt that says whose
real slogan, motto or symbol it is SHALL always count. Any other SHALL count, for the soldier (lines, name and art), when
many people would think of it, also after something else, and everywhere else only when it comes first. On what Ominous
has already, the maintainer SHALL decide.

#### Scenario: A second thought on the boss
- **WHEN** a reader says that a line of the boss makes people think first of an office manager, and then, from afar, of
  a politician
- **THEN** the line may stay

#### Scenario: A second thought on the soldier
- **WHEN** a reader says that a line of the soldier makes people think first of a sentry, and then of the motto of a
  real army, and says which army
- **THEN** the line is dropped, whatever the other reader says

#### Scenario: A far echo on the soldier
- **WHEN** a reader says that an everyday word of the soldier makes a few people think, from afar, of a real war
- **THEN** the line may stay

#### Scenario: A doubt on something already there
- **WHEN** a doubt that counts is about an English text, a text of a released language, a name or a drawing that Ominous
  has already
- **THEN** the maintainer decides whether it stays

### Requirement: The soldier is in barracks
The lines of the built-in soldier SHALL come from life in barracks, never from a battle: what is coming SHALL be an
inspection, a superior or trouble, never an attack. What people understand SHALL count, not a single word. This SHALL
hold for the English and for every line written from now on; on a line that a language has already, the maintainer SHALL
decide.

#### Scenario: The tense line in English
- **WHEN** Omarchy's language is English and a card with the soldier turns tense
- **THEN** its line is "Look sharp."

#### Scenario: A warning of an attack
- **WHEN** a line proposed for a new language is what soldiers shout when shells are about to land
- **THEN** it is dropped, and another one takes its place

#### Scenario: A saying that names a weapon
- **WHEN** a line names a weapon in a saying that everybody uses for trouble on the way
- **THEN** the line may stay

### Requirement: The same characters in every language
The built-in characters, and the pool a strategy picks from, SHALL be the same whatever Omarchy's language. Only the
user SHALL take a character out.

#### Scenario: A strategy in another language
- **WHEN** two users have the same settings, one with Omarchy in English and the other in Ukrainian, and `shuffle` picks
  the character
- **THEN** both have `marine`, `shiba` and `boss` in the pool

#### Scenario: A user who does not want one
- **WHEN** a user runs `omarchy-shell ominous exclude "marine"`
- **THEN** no strategy picks the soldier for that user, in any language
