---
name: ominous-refactor
description: Run a guided code-quality round on Ominous and turn it into an OpenSpec change. Use when asked for a refactor, a code-quality audit or a quality round, or before proposing a change that touches many files (propose the round; the user decides).
---

# A code-quality round in Ominous

A round finds what makes the code hard to change, checks every finding on the files, and ends in
an OpenSpec change scoped as rules. The rules it applies are in the "Design" section of
`docs/contributing/development.md`; this skill states none of its own. How to apply them while
writing code: the `ominous-design` skill.

## When

- The user asks for a refactor or a code-quality audit, or you propose one before a change that
  touches many files and the user decides. Never on a schedule or a timer.
- One round covers one area: the shipped code (`logic/`, the QML files, `components/`), or the
  tools and tests (`tools/`, `tests/`).

## Steps

1. **Measure.** Run `tools/code-metrics.mjs` on the area (function sizes against their file's
   median, string literals compared, repeated numbers) and take `git grep -c` counts for the
   patterns you suspect. Only measurements go in the brief as settled facts, each with the
   command that gave it.
2. **Brief two readers in separate contexts**, with the same neutral brief and nothing of your
   own findings or hypotheses. The brief holds:
   - the scope (the folders of the area);
   - read-only rules: no writes anywhere, no network, no command that changes files, the session
     or the shell IPC;
   - the project's constraints: the "Design" section, the APIs not allowed in
     `docs/contributing/security.md`, and no names made at run time (the IPC functions are typed
     one per verb, `tsc` checks the modules, and the release audit looks names up literally);
   - four lenses, each described by its content:
     - the simplest design that still passes the tests;
     - code smells, by name (long function, duplicated code, primitive obsession, shotgun
       surgery, feature envy and the like);
     - conventions and declarative tables with literal keys, within the constraints above;
     - where a log line on a change would have shortened a past debugging, and what must never
       be logged;
   - the answer as a table: rule, place (file:line), reason, cost, risk.
3. **Merge** the two answers into one table by area. Each row says who found it and where the
   readers disagree; your own findings join here as a third source. Check every row on the
   files, and drop what does not hold with its reason.
4. **Check the rejected list** below. An item comes back only when its condition is met.
5. **Scope with the user.** The resulting change names only rules, principles and constraints,
   never a line-by-line plan, and it is placed before the change it makes easier.
6. **Open the OpenSpec change** or changes (`openspec/config.yaml` has the project's rules for
   them). The last task of the last change adds its lessons to
   `.claude/skills/ominous-design/patterns.md`.

## Rejected, and what would reopen each

From the round of 2026-12-27 on the shipped code. Keep this list when a later round adds to it.

- **The settings panel's controls as one Repeater per control kind**
  (`components/SettingsPanel.qml`): never in that shape, since it would break the section order
  of `PANEL_ROWS`. Reopen only when a new control kind is added, and then keep the row Repeater
  with a 0/1 Repeater per kind inside each row. If it is ever done together with the next item,
  the menus come first.
- **The three multi-select menus (calendars, hosts, character pool) as one component**: its own
  change, after a live characterization of the three menus. Only the close protocol is shared
  (what is picked, the save on close, closing without applying when the rows are forgotten); the
  three save policies stay in their rows.
- **The state-file blocks of `state.json`, `overrides.json` and `themes.json` as one
  component**: never. The save functions differ (two return on unchanged text, two do not), and
  `tests/style.test.mjs` reads the blocks in place. Decision 1 of
  `2026-12-20-service-files-and-commands` still holds.
- **`CONFIG_FIELDS` carrying the name of its check** (`logic/config.mjs`): rejected as a
  schema-driven checker ("Design", "Free, signals, avoid").
- **The ok/loading/invalid loop of `pickTheme` as a table** (`logic/themes.mjs`): rejected; it
  reads as the documented precedence.
- **A table of row builders for `panelModel`** (`logic/panel.mjs`): rejected, as decision 9 of
  `2026-12-20-service-files-and-commands` concluded. Extracting helpers out of its long cases is
  allowed; the switch stays.
- **Kept as they are**, by both readers or by project rules: one IPC function per verb and the
  `command()` switch; `checkConfig` written by hand; `ReadGate` and `isOwnEcho`; `safeUrl` and
  `joinTarget`; the character-level parsers (`stripJsonc`, `utf8Over`, `themeEmoji`);
  `calendarFollow` and `followShown`; `STRATEGY_GROUPS`; `guard()` as the first line of every
  `cmd*`.
