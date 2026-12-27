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

1. **Measure.** Run `tools/code-metrics.mjs` on the area (each function's branches, nesting and
   returns against fixed thresholds, function sizes against their file's median, string
   literals compared, repeated numbers) and take `git grep -c` counts for the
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
     - code smells, by name, beyond copies, each with an example of this code: a function that
       answers several questions (`panelRow` before its table of builders); if chains mixed
       with ternaries (`formatDefaults` before its wording table); nested loops doing several
       checks (`normalizeSprite` before its split); an object literal of many keys written by
       hand in two places (`statusObject` and `demoStatus` before the status parts); flag
       arguments (`withLook` with null arguments); temporary fields (the `save*` fields of
       `Service.qml`); pairs where named fields belong (`JOIN_SERVICES`); and the usual long
       function, duplicated code, shotgun surgery, feature envy. These are lenses for the
       round: only the "Design" section grades a finding;
     - conventions and declarative tables with literal keys, within the constraints above;
     - where a log line on a change would have shortened a past debugging, and what must never
       be logged;
   - the answer as a table: rule, place (file:line), reason, cost, risk; a split names the
     questions each new function answers (Design, "Complexity"), never a line count.
3. **Merge** the two answers into one table by area. Each row says who found it and where the
   readers disagree; your own findings join here as a third source. Check every row on the
   files, and drop what does not hold with its reason.
4. **Check the rejected list** below. An item comes back only when its condition is met.
5. **Scope with the user.** The resulting change names only rules, principles and constraints,
   never a line-by-line plan, and it is placed before the change it makes easier.
6. **Open the OpenSpec change** or changes (`openspec/config.yaml` has the project's rules for
   them). Each split is characterized first: outputs of the code before the change, compared
   after it. The last task of the last change adds its lessons to
   `.claude/skills/ominous-design/patterns.md`.
7. **Close the round after the change is applied**: run `tools/code-metrics.mjs` again, and have
   a reader in a separate context, who did not write the code, read every function the change
   touched and name the questions each answers. A function the measure lists that answers more
   than one, and is neither a dispatcher nor kept with a reason in the change's `design.md`,
   reopens its task.
   Same outputs and a passing unit run prove only that nothing broke.

## Rejected, and what would reopen each

From the round of 2026-12-27 on the shipped code. Keep this list when a later round adds to it.
Each entry states its premise (the "because" or "as"); an entry is reopened when its premise no
longer holds, and then the whole conclusion is weighed again, not only the part that changed.

- **The settings panel's controls as one Repeater per control kind**
  (`components/SettingsPanel.qml`): never in that shape, since it would break the section order
  of `PANEL_ROWS`. Reopen only when a new control kind is added, and then keep the row Repeater
  with a 0/1 Repeater per kind inside each row. If it is ever done together with the next item,
  the menus come first.
- **The three multi-select menus (calendars, hosts, character pool) as one component**: its own
  change, after a live characterization of the three menus, as only the close protocol is shared
  (what is picked, the save on close, closing without applying when the rows are forgotten); the
  three save policies stay in their rows.
- **The state-file blocks of `state.json`, `overrides.json` and `themes.json` as one
  component**: never. The save functions differ (two return on unchanged text, two do not), and
  `tests/style.test.mjs` reads the blocks in place. Decision 1 of
  `2026-12-20-service-files-and-commands` still holds.
- **`CONFIG_FIELDS` carrying the name of its check** (`logic/config.mjs`): rejected, as a
  schema-driven checker is an abstraction the "Design" section avoids ("Free, signals, avoid").
- **The ok/loading/invalid loop of `pickTheme` as a table** (`logic/themes.mjs`): rejected, as
  the precedence (the user's file, the shipped one, the fallback) is documented in that order
  and reads best as that order.
- **Kept as they are**, as each answers one question (Design, "Complexity") or a project rule
  asks for it, by both readers: one IPC function per verb and the
  `command()` switch; `checkConfig` written by hand; `ReadGate` and `isOwnEcho`; `safeUrl` and
  `joinTarget`; the character-level parsers (`stripJsonc`, `utf8Over`, `themeEmoji`);
  `calendarFollow` and `followShown`; `STRATEGY_GROUPS`; `guard()` as the first line of every
  `cmd*`.
