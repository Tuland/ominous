# Design

## Context

See proposal.md for why. What shapes the approach:

- `tools/i18n.mjs` with no argument writes each `en.json` from its `reference.json`. The records of `i18n/`
  are written by other commands: `reviewed`, `valid` and `reread` rewrite `reviews/<code>.json`, `checked`
  rewrites `checks/<code>.json`, and both leave out what the English no longer has as they go. Nothing does it
  when only a text is removed. `tests/language-checks.mjs` finds such an entry, with a function of its own, and
  the tests fail.
- The panel's line takes the name of the button from its own label (`NAMED_CONTROLS` in `view/panel.mjs`), so
  the quoted name cannot differ from the button.
- `omarchy-shell shell reloadPlugins` unloads the panels, the services and the bar widgets, clears the
  component cache when Qt offers that, and scans the plugins again. During `first-translations` the bar panel
  still showed the old code after it, on Omarchy 4.6.3. A marketplace update runs the same function.
- `mise run <task> <arguments>` passes everything after the name to the command, runs it from the folder of
  `mise.toml` and gives back its exit status: tried on 2026-12-30 with mise 2026.12.18, options included.

## Goals / Non-Goals

**Goals:**

- Each text says one thing that a reader cannot take for another.
- A removed text needs one command, the one already run for the English.
- The development page states only what was measured.

**Non-Goals:**

- Changing how Omarchy reloads plugins, or working around it in Ominous. If the measure shows that an
  updated plugin keeps an old bar panel, the user decides what to do about it, in a change of its own.
- New names for commands: a task is a second way to call the documented one.

## Decisions

### 1. The panel's line names the place to open, not the button to press

Chosen by the user, 2026-12-30:

| Language | Text |
|---|---|
| English | Settings not yet in ominous.json: open “%1” to save them |
| Italian | Impostazioni non ancora in ominous.json: per salvarle apri “%1” |
| Brazilian Portuguese | Configurações ainda não salvas no ominous.json: para salvar, abra “%1” |

`%1` stays "More settings". Naming "Save to config file" as well was the alternative: it says the whole path,
but the Portuguese comes to 117 characters where 110 are allowed, and to name only that button would send
the reader looking for something that is not on screen until "More settings" is open.

The fault was in the English, so it is fixed there; no translation gets a rejected word for it.

### 2. The Italian button is "Schermo di prima"

Chosen by the user, 2026-12-30. It takes the place of "Altro schermo", names the place as that one does, and
is true on whichever monitor the card started. "Riporta indietro" does not say where; "Primo schermo" may be
read as the main monitor, and "Torna indietro" as the previous page, which the reference forbids. The line of
buttons comes to 42 characters of 45.

The Filipino draft had the same fault ("dito", here), so the reason belongs to every language: it goes in the
`note` of `ui.card.button.back`, which also stops saying "the first monitor" and says the one the card was
moved from. It is advice, not a `must`: no language has to be read again for it. "riporta qui" goes in the
Italian rejected words, by a person.

The key is not marked `"calculable": false`: the cause is in the rules, and is fixed there.

### 3. Who reads the new texts

The user, on 2026-12-30, said that the texts are right in Italian and in Brazilian Portuguese, after getting
them with where each shows and when. So `reviewed` is recorded for the three translations as soon as they are
in the files, and no check by reviewers is needed for them. It holds for these words: a text changed later in
this change, the Review included, goes back to a person.

The Italian button is also looked at on a real card, moved to the other monitor, since a text read alone says
nothing of how it sits beside the others.

### 4. The run that writes the English files also clears the records

A function in `tools/i18n.mjs` finds, for a language, the entries of `reviews/` and of `checks/` whose text
the English no longer has. The shared language checks of the tests use that same function in place of
their own, so what the test calls wrong is exactly what the command removes. The command then
writes only the records that lose an entry, keeps every other entry and the count of the first check as they
are, and prints one line for each entry removed. It reads every record before it writes one, and refuses an
area with no English at all: a missing reference reads as empty, and would pass for an area whose texts were
all removed.

Alternatives: a command of its own is one more thing to remember, and forgetting it is the fault being fixed;
letting `--check` do it would make a comparison write.

The evidence is not touched: a label still has it for as long as another text uses the same English, and no
test asks for more. The rejected words are not either: they are written by hand, with reasons
worth keeping, so the guide tells who removes a text to take them out.

### 5. Tasks named after what they run

`test`, `test:unit`, `test:no-writes`, `test:live`, `lint` and `i18n`, each one command with a one-line
description; those of `test` and `test:live` say that they take over the session. The options of the scripts are
not repeated as tasks: `mise run test:live --restart --keys` passes them on. The development page says that
`mise tasks` lists them, and does not copy the list.

### 6. The measure of reloadPlugins

One temporary line in each part prints its own name and a number when that part is loaded: `Service.qml`,
`BarWidget.qml`, `components/SettingsPanel.qml`, `Alert.qml` and one module of `view/`. With the number at 1,
restart the shell, then open the panel and a test card, read the lines and close both, three times:

1. before any edit: every part must print 1, or the measure stops there;
2. with every number changed to 2, before any reload. This is the control: a part that prints 2 here is read
   from disk each time it opens, so step 3 says nothing about the reload for it;
3. after `reloadPlugins`: 2 is fresh code, 1 is old code built again, no line is a part never rebuilt.

Each step counts only the lines written since it began, never those of the step before.

The card is built each time it opens, and the bar widget once, so a part may print nothing in step 2. A part
may print more than once (a bar on each monitor, several files that import `view/`): what counts is which
numbers it prints, and both together count as old. The files are then put back, compared with a copy taken
before. The unit tests refuse such a line in the QML, so they are not run in between.

The page gets what the table shows, with the Omarchy version it was measured on. If a part stays old, the
page says to restart the shell after editing it; for a part that printed 2 in the control, the page does not
credit `reloadPlugins`. If no part stays old, the page keeps its line, and the earlier
observation is recorded in tasks.md as not reproduced.

## Risks / Trade-offs

- [A key renamed or deleted by mistake loses its reading record in the next run] → the command names each
  entry it removes, and the records are in git. For a rename, move the entry by hand before the run; the guide
  says so.
- [Italian is `ai` between the edit and the record of the reading] → the two are done one after the other;
  `i18n/status.json` is not recorded in between, so the tests fail until the reading is there.
- [The measure and the picture restart the shell and change Omarchy's language] → all of it in one sitting,
  announced, with the language and the theme put back and checked.
- [The probe lines reach a commit] → the files are compared byte by byte with their copies, and `git diff`
  shows none of them.
