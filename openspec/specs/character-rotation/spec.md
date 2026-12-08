# character-rotation Specification

## Purpose

Lets the playful mode show a different character from card to card: a strategy picks it from a
pool of themes, the next one is known in advance, and the user can pin it or exclude characters.

## Requirements

### Requirement: Strategies for the playful character
`themes.playful` SHALL accept, besides a theme name, the name of a strategy: `shuffle` or
`daily`. A strategy SHALL pick the playful character of each card from the pool. Strategy names
SHALL be reserved: they SHALL never be read as theme names, and a user theme file with that name
SHALL be listed by `themes` as shadowed. A strategy SHALL NOT apply to the professional mode.

#### Scenario: Shuffle chosen in the config
- **WHEN** `ominous.json` holds `{ "themes": { "playful": "shuffle" } }` and the mode is playful
- **THEN** each card shows a character from the pool, picked by `shuffle`

#### Scenario: A user theme named like a strategy
- **WHEN** `~/.config/omarchy/ominous/themes/daily.json` exists
- **THEN** `themes` lists it as shadowed by the strategy, and `themes.playful` `daily` means the strategy

#### Scenario: A strategy for professional
- **WHEN** `ominous.json` holds `{ "themes": { "professional": "shuffle" } }`
- **THEN** the professional theme keeps its default and `ignoredValues` names `themes.professional`

### Requirement: The pool
A strategy SHALL pick from every theme on disk, user and shipped, except the theme the
professional mode uses and the excluded themes. With one theme in the pool it SHALL always pick
that one. With none it SHALL use the shipped `marine`, even when it is excluded or is the
professional theme, and `status` SHALL report the empty pool in its theme error field.

#### Scenario: Shipped themes only
- **WHEN** there are no user themes, no exclusions and the professional theme is `classic`
- **THEN** the pool is `boss`, `marine` and `shiba`

#### Scenario: A user theme joins
- **WHEN** the user saves `~/.config/omarchy/ominous/themes/robot.json`
- **THEN** `robot` is in the pool from the next pick, without a restart

#### Scenario: Empty pool
- **WHEN** the pool held only user themes, excluded the shipped ones, and the user deletes those user theme files
- **THEN** the card shows `marine` and `status` reports the empty pool

#### Scenario: Empty pool with marine excluded
- **WHEN** `marine` is excluded and the pool becomes empty
- **THEN** the card still shows `marine`, the one exception to the exclusion, and `status` reports the empty pool

#### Scenario: One left
- **WHEN** the pool shrinks to `shiba` alone because a user theme file was deleted
- **THEN** every card shows `shiba`

### Requirement: Shuffle shows each character once per round
`shuffle` SHALL keep a bag of the characters still to show in the current round, in random
order. Each real card SHALL take the first one. When the bag is empty a new round SHALL start
with the pool in a new random order, whose first character SHALL NOT be the one the last card
showed, unless the pool holds only that one. A character that joins the pool SHALL enter the
current round at a random place; one that leaves SHALL leave the bag.

#### Scenario: A full round
- **WHEN** the pool is `boss`, `marine` and `shiba` and three real cards open in a row
- **THEN** each of the three shows a different character

#### Scenario: No repeat across rounds
- **WHEN** a round ends with `shiba` and a new round starts
- **THEN** the next card does not show `shiba`

#### Scenario: Two characters
- **WHEN** the pool is `marine` and `shiba`
- **THEN** real cards alternate between them

#### Scenario: A character excluded mid-round
- **WHEN** `boss` is still in the bag and the user excludes it
- **THEN** no card of this round or later shows `boss`

### Requirement: Daily shows one character per day
`daily` SHALL pick one character per local calendar day, the same for every card of that day.
It SHALL NOT pick the character of the last earlier day a real card showed, when the pool holds
another. Excluding a character that is neither the day's nor that earlier day's SHALL leave the
day's character as it is; a character that joins SHALL change it only when it would be picked.

#### Scenario: Same character all day
- **WHEN** the strategy is `daily` and three meetings alert on the same day
- **THEN** the three cards show the same character

#### Scenario: A new day
- **WHEN** a meeting alerts the day after a day with a card
- **THEN** its card shows a different character from that day's

#### Scenario: Excluding another character
- **WHEN** today's character is `shiba` and the user excludes `boss`
- **THEN** today's character is still `shiba`

### Requirement: The next character is fixed in advance
The character the next real card will show SHALL be known before the card opens and SHALL
survive shell restarts: the pin, the exclusions and the strategy's state SHALL be saved in `~/.local/state/ominous/service.json`, which only the service writes. With `shuffle`
only a real alert SHALL move it on; with `daily` only the local date SHALL. A `test` or
`preview` card SHALL show it without moving it. An update of the card on screen SHALL keep its
character.

#### Scenario: Test shows the next
- **WHEN** `next` prints `shiba` and the user runs `test` twice
- **THEN** both test cards show `shiba` and `next` still prints `shiba`

#### Scenario: A real alert moves it on
- **WHEN** the strategy is `shuffle`, `next` prints `shiba` and a real alert opens
- **THEN** the card shows `shiba` and `next` prints another character

#### Scenario: Daily keeps it all day
- **WHEN** the strategy is `daily`, `next` prints `shiba` and a real alert opens
- **THEN** the card shows `shiba` and `next` still prints `shiba` for a meeting later that day

#### Scenario: The status names the card's character
- **WHEN** a card opens, real, test or preview
- **THEN** `status` names the playful character that card carries

#### Scenario: Agenda refresh on an open card
- **WHEN** a real card shows `shiba` and the agenda refresh updates its meeting
- **THEN** the card still shows `shiba`

#### Scenario: After a restart
- **WHEN** `next` prints `boss` and the shell restarts
- **THEN** `next` still prints `boss`

### Requirement: The next and pin commands
`omarchy-shell ominous next` SHALL print the character the next real card will show, picked for
the start time of the next alertable meeting, or for now without one. With a fixed playful theme
it SHALL say so. `pin "<theme>"` SHALL pin that character for the next real card, a repeat
included, and SHALL refuse a theme not in the pool, or any pin with a fixed playful theme, saying
why, with nothing saved.

#### Scenario: Pinning
- **WHEN** the user runs `pin "boss"` and a real alert opens
- **THEN** the card shows `boss`

#### Scenario: Pinning a repeat
- **WHEN** the last card showed `boss` and the user runs `pin "boss"`
- **THEN** the next real card shows `boss` again

#### Scenario: The professional theme
- **WHEN** the professional theme is `classic` and the user runs `pin "classic"`
- **THEN** the command refuses it because it is the professional theme, and nothing changes

#### Scenario: A fixed playful theme
- **WHEN** `themes.playful` is `marine` and the user runs `next`, or `pin "boss"`
- **THEN** the output says no strategy is in use and the playful mode shows `marine`, and nothing is saved

### Requirement: Excluding characters
`exclude "<theme>"` SHALL take a theme out of the pool and `include "<theme>"` SHALL put it
back; `excluded` SHALL list the excluded themes. The exclusions SHALL be saved in
`~/.local/state/ominous/service.json` and SHALL survive restarts. An exclusion that would leave
fewer than two themes in the pool, or of a name not in the pool, and an inclusion of a name not
excluded, SHALL be refused, saying why, with nothing saved.

#### Scenario: Excluding the boss
- **WHEN** the user runs `exclude "boss"`
- **THEN** no later card shows `boss`, and `excluded` lists it

#### Scenario: Back in
- **WHEN** the user runs `include "boss"`
- **THEN** `boss` can show again

#### Scenario: Too few left
- **WHEN** the pool is `marine` and `shiba` and the user runs `exclude "shiba"`
- **THEN** the command refuses, and `shiba` stays in the pool

#### Scenario: A name not in the pool
- **WHEN** the user runs `exclude "classic"` while `classic` is the professional theme, or `exclude "poodle"`
- **THEN** the command refuses, saying why, and nothing is saved

#### Scenario: Excluding the pinned character
- **WHEN** `boss` is pinned as next and the user excludes it
- **THEN** the pin is dropped and the next character is picked again from the pool

### Requirement: Rotation commands return data and text
Each of `next`, `pin`, `excluded`, `exclude`, `include`, `defaults` and `adopt` SHALL be decided by one function that
returns structured data, and printed by a separate function that turns that data into text, so
a settings interface can show the same result without reading the text. The commands SHALL
never print meeting titles.

#### Scenario: Same answer, two forms
- **WHEN** `exclude "shiba"` is refused because the pool would hold one theme
- **THEN** the data names the refusal and the pool, and the text printed by the command says the same
