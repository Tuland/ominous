# Spec Delta

## MODIFIED Requirements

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
