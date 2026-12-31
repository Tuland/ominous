# Spec Delta

## ADDED Requirements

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
