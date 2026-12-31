# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
