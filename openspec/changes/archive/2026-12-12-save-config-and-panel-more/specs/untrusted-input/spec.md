# Spec Delta

## MODIFIED Requirements

### Requirement: The panel starts programs without a shell
Every program the panel starts SHALL get its arguments as a list that no shell reads: the
editor launcher for "Open config", with the path of `ominous.json` as its one argument; the
floating-terminal launcher for "Terminal commands", with the fixed words `omarchy-shell`,
`ominous`, `help;`, `exec` and `bash` as its only arguments; and on the fallback path `omarchy-shell` with the `ominous` command and
its argument.

#### Scenario: Launching the editor
- **WHEN** the user presses "Open config"
- **THEN** the launcher starts with the config path as its only argument, through no shell

#### Scenario: Launching the terminal
- **WHEN** the user presses "Terminal commands"
- **THEN** the floating-terminal launcher starts with the arguments `omarchy-shell`, `ominous`, `help;`, `exec` and `bash`, and no other text

#### Scenario: A command on the fallback path
- **WHEN** the panel has no service object and the user pins the character `boss`
- **THEN** `omarchy-shell` starts with the arguments `ominous`, `pin` and `boss`, through no shell
