# Spec Delta

## MODIFIED Requirements

### Requirement: Timing section
The Timing section SHALL hold:
- "Card appears" (`leadSeconds`), as seconds before the start, from 0 to 3600;
- "Turns tense" (`tenseSeconds`), as seconds before the start, from 0 to 3600, where 0 means never;
- "Full tense animation" (`fullTenseIntro`), with a tooltip that explains it.

#### Scenario: Changing when the card appears
- **WHEN** the user sets "Card appears" to 90
- **THEN** the next card appears 90 seconds before its meeting
