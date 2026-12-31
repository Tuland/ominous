# Spec Delta

## MODIFIED Requirements

### Requirement: Starting a demo for a bounded time
The `demo` IPC command SHALL take a scene name and a whole number of seconds from 1 to 60, as
`demo "<scene> <seconds> [lang=<code>]"`, and run that scene for that long. `demo 0` SHALL end a demo at
once. Any other argument SHALL be refused with a message naming the scenes, and SHALL leave a
running demo as it is. A new `demo` SHALL replace the scene, the time left and the language.

#### Scenario: A demo
- **WHEN** the user runs `omarchy-shell ominous demo "more 30"`
- **THEN** the command prints `ok`, and `status` shows `demoScene` "more" and `demoSeconds` 30 or a little less

#### Scenario: Ended early
- **WHEN** a demo runs and the user runs `omarchy-shell ominous demo 0`
- **THEN** the demo ends, and `status` shows `demoSeconds` 0 and the user's own settings again

#### Scenario: Replaced
- **WHEN** `demo "basic 60"` runs and the user runs `demo "strategy 20"`
- **THEN** `status` shows `demoScene` "strategy" and `demoSeconds` 20 or a little less

#### Scenario: Refused arguments
- **WHEN** the user runs `demo` with `"party 30"`, `"more 61"`, `"more 0"`, `"more 1.5"`, `"more"`, `abc` or nothing
- **THEN** the command prints why it refused and the scenes it knows, and a demo already running keeps its scene and time

#### Scenario: The same scene in another language
- **WHEN** `demo "more 60 lang=it"` runs and the user runs `demo "more 60 lang=en"`
- **THEN** the open panel is in English

#### Scenario: A language refused
- **WHEN** `demo "more 60 lang=it"` runs and the user runs `demo "more 20 lang=xx"`
- **THEN** the command names the codes it takes, and the demo keeps its scene, its time and its Italian
