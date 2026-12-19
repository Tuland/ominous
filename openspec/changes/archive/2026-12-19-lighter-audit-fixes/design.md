# Design

## Context

See proposal.md, "Why". The audit rules are written in several places that must keep saying
the same thing: the `ominous-release` skill (step 2.5, "The record", step 4 gate 1, "A failed
gate"), `docs/development.md` (the three-level table under "Security", the map, "Auditing
before a release", "Releasing" steps 2 and 4), `docs/review-gates.md` (the table, the audit
section, "Taking it to another project"), `openspec/config.yaml` (`rules.tasks`, the Review rule)
and `CLAUDE.md` ("Reviews at three levels"). `docs/review-gates.md` is written for copying the
setup to other projects, so it states principles, not Ominous commands.

Only `v0.4.0` carries a record (`Audit: full at 4a4317e`), and `4a4317e` is the commit of the
audit fix (`bound-calendars-child`), not the one the full audit read. The design was worked out
with a separate reviewer (Cursor, read-only) in two rounds before the proposal, then a plan
review and a follow-up question; where they differed, the decisions say which way and why.

Names used below: **`<C>`** the commit an audit read; **`<F>`** the last commit of the audit-fix
change, when there was one; **base** the `<C>` of the newest full record, the commit a narrowed
audit diffs from; a **new name** a command, file, IPC verb or input field that the shipped code at
the base does not use (decision 1).

## Goals / Non-Goals

**Goals:**
- The level of the audit follows what the release changes in the security surface and the
  environment, not its version number, and every trigger of a full audit is checkable with git.
- A finding costs work in proportion to its weight: nits do not stop a release, and an audit
  fix does not repeat the whole planning cycle.
- The tag says what was read and what was only re-checked, and the gates use the right commit.
- The agent asks the user when it takes a lighter path it is not sure of.

**Non-Goals:**
- No change to the per-change Review of ordinary changes, the pre-push hook, the environment
  fields, or gate 2 of step 4. Gate 1 changes only in the commit it compares (decision 4); a
  fix for a failed gate stays an ordinary change and the level is decided again, as today.
- No change to the rule that lets the release *code review* be skipped when earlier reviews
  covered the range, except after an audit fix that changed logic (decision 3).
- Where the backlog lives: it is the maintainer's, outside the repository.
- No tool that computes the level: the decision stays a written procedure.

## Decisions

### 1. The level follows the security surface: new names, checked in the code at the base

In order:

1. **Full** when there is no valid record (decision 4), or the environment differs from the
   record's (or the record lacks a field measured now), or `git diff <base>..HEAD` introduces a
   **new name**: an external command, a file read or written, an IPC verb, or an input field (a
   field of an agenda entry, a config or state key, a payload field, a theme field) that the
   code at the base does not use. The **shipped files** are the QML files at the root,
   `components/`, `Logic.js`, `themes/` and `manifest.json` except its `version` line; the
   **code files**, where names are looked up, are `*.qml`, `components/*.qml` and `Logic.js`
   (theme JSON would make an agenda field named like a theme key, `color`, look known).

   *Inventory*, from every added line of `git diff <base>..HEAD -- <code files>` (as applied
   after the Review: by what a line does, the forms below being examples; any `.js` file at the
   root is a code file and a shipped file; `case "<verb>"` of `command()` is an IPC verb; a
   computed key with no fixed list counts as new; the skill holds the procedure):
   - commands: every argument list of a `command:` or `execDetached`, and every program in a
     `bash -c` string, named as executed with its subcommand (`omacal agenda`,
     `omacal calendars`, `timeout`, `head`);
   - files: every file name or path read or written;
   - IPC verbs: every `function <verb>(` inside an `IpcHandler`;
   - input fields and keys, each with its **data class** (agenda entry, calendar list, config,
     state or override file, IPC payload, theme): every `key: "<name>"` and quoted `"<name>"`
     in `CONFIG_FIELDS` or `OVERRIDE_KEYS`, every `has("<name>")`, and every `<object>.<name>`
     read from data of that class, whatever the variable is called (`ev.`, `e.`, `raw.`, `c.`,
     `p.`, `st.`, `cfg.`, `theme.` are examples, not a closed list).

   *Lookups* at the base, one per kind:

   ```
   command      git grep -nwF '<name>' <base> -- '*.qml' 'components/*.qml' '*.js'
   file         git grep -nF '<file name>' <base> -- '*.qml' 'components/*.qml' '*.js'
   IPC verb     git grep -nE 'function <name>\(|case "<name>"' <base> -- Service.qml   (inside the IpcHandler or command() only)
   field, key   git grep -nE '\.<name>\b|"<name>"' <base> -- '*.qml' 'components/*.qml' '*.js'
   ```

   A match counts only on a line that does the same thing at the base: runs the command (an
   argument list, `execDetached`, a `*_COMMAND` string), reads or writes the file, defines the
   verb inside the `IpcHandler` or as a `case` of `command()`, reads the field **from data of the same class** (`manifest.id`
   or a monitor's `name` does not make an agenda field `id` or `name` known). A match in a comment, a description, a log or an error text does not
   count: at v0.3.5, `omacal calendars` matches only the description of the `calendars` key, so
   the calendar list read is new. A name the inventory is unsure of, or a match that is unclear,
   counts as new (decision 5: a mechanical doubt goes heavier). Measured on this repository:
   `omacal agenda` at v0.3.5 matches the `AGENDA_COMMAND` string; `.title` matches
   `Alert.qml`'s payload read; `quiet` finds nothing at `HEAD` today.
2. Otherwise **narrowed**, when the shipped files differ from the base beyond comments, or the
   checks (`tests/`, `.githooks/`, `.github/`) differ, or the "Security" section of
   `docs/development.md` differs. What it reads:
   - the diff since the base;
   - for every shipped file the diff touches, the sources that file handles, from a fixed
     **file-to-source table** kept above the map, with one line for every path of the shipped
     set of shipped files (each QML file at the root, `components/` by the file that uses them, `Logic.js`:
     every source, `themes/`: user and shipped theme files, `manifest.json`); a touched shipped
     file with no line in the table is a mechanical doubt, so the audit is full;
   - every map row of those sources, whole, at `HEAD`: the functions its rule cites, their QML
     callers, and the twin command builder when the diff touches one (`AGENDA_COMMAND` and
     `CALENDARS_COMMAND`).

   Its brief gives the base, the inventory and lookups of step 1 and the same-action rule; its
   verdict states in one line whether it met a new name, that is a name with no match on a line
   that does the same thing at the base (a grep hit alone is not enough: at v0.3.5,
   `omacal calendars` hits only the description of the `calendars` key). A yes, or no such line, makes the audit
   full; no question is asked.
3. Otherwise **skipped**, as today, except right after a release whose record has re-checked
   fixes (the fix has not been in a full read; decision 4): that release is at least narrowed.

The semver class leaves the decision. In the 2026-12-04 design, "minor or major means full" was
the mitigation for "a narrowed audit misses old code in a new context". Its replacement here is
the wider narrowed audit: it reads a source's rows whole as soon as any file handling that
source changes, not only the hunks. Checked against the three audit-fix changes in the archive:

- `fix-release-findings` (0.3.0): the invitation flood was in `claimDue`, unchanged since 0.2.0,
  but the agenda source was touched, so its rows were read; the `--private` link was in a
  changed `safeUrl`. Under the names rule 0.3.0 is full anyway (`config` was a new IPC verb).
- `fix-0-3-1-review-findings` (0.3.1): the `null` entry crash was in `claimDue`, outside the
  audited diff (`Logic.js` was unchanged up to the audited commit `c3fa1ba`; the fix then changed
  it), but `Service.qml` changed (theme folders, `dirsReady`), and
  any change to `Service.qml` makes the agenda rows be read whole, "number of events" included.
  The map out of date with the Omarchy 4.5 launcher is caught by the environment.
- `bound-calendars-child` (0.4.0): `omacal calendars` and the `calendars` verb did not
  exist at v0.3.5, so full; a narrowed audit would also have compared the twin builders.

Residual risk: a fault in a row whose source is handled only by files the release does not
touch. `Logic.js` handles every source and changes in nearly every release, so in practice the
narrowed audit reads most of the map; the gap is narrow, not closed. A narrowed audit also reads
whole the rows whose "Held by" names a changed check, and the rows a change to the "Security"
section touches, so a diff of tests or of the map alone still reads the rows it affects (Review
finding). The inventory is by what a line does (runs, opens, defines, reads), with the forms in
the code today as examples; a computed key with no fixed list counts as new (Review finding).
`v0.4.0`, written before these rules, is read as `<C>` = `4a4317e`, and the skill treats the
release after it as one right after re-checked fixes: at least narrowed, with the fix's diff in
the brief.

The lookup is in the code at the base, not in the map: the map at `HEAD` already lists what the
release added (every change updates it in its own Review), and the map's prose names common
words (`set`, `mode`, `config`) that would make a short new name look known. A name the base
code reads but the map lacks is a map gap, which the next full audit finds. (Release 0.4.0 had no
record and was full in any case; the point holds for the next release that adds a source.)

Alternatives:
- *Keep "minor or major means full"*: a full audit for any added key or theme, while the
  findings followed new sources and environment changes.
- *A full audit every N releases* (count, not time): rejected by the developer; a count has no
  link to what changed.
- *Judge "a new kind of source or sink"*: the first draft. Not mechanical: the map is written by
  use, so a new field of a mapped source could be called "not new" by its author.
- *"Named in the base map's text"*: the plan review's first wording. Not mechanical either: a
  substring of the prose matches common words.
- *A names list kept beside the map*: mechanical, but one more hand-kept list; the code at the
  base already is that list.
- *A trigger on shared functions* (`cleanText`, `safeUrl`, the command builders): their rows are
  already read whole by the narrowed audit when their file changes.

### 2. What stops a release

Blocker and should-fix stop it. A map line that claims a guarantee the code does not give is
always should-fix, never a nit (that was the 0.4.0 finding). A nit does not stop it: it goes to
the maintainer's backlog, or is fixed in the audit-fix change when it is map wording, since that
change edits the map anyway. The project rules name no place for the backlog: one developer keeps
it privately for now, and a shared place is a later decision.

Alternative: *public issues for nits*. Rejected for now: one developer, and an issue per nit is
process with no reader.

### 3. The audit-fix change

One change per audit, for all its findings that are fixed (findings of the release code review of
step 2.5 may join the same list). Its proposal lists each finding with the files its fix touches,
and the **allowed paths**: those files and their tests, `docs/development.md` for the map and file-to-source lines
the findings name, the change's folder (`openspec/changes/<name>/` and, after the archive,
`openspec/changes/archive/<date>-<name>/`), `openspec/specs/` when it has spec deltas, and
`CHANGELOG.md` when a fix is visible to users. `git diff --name-only <C> <F>` must stay within
the allowed paths, and the re-check lists every hunk of `git diff <C> <F>` with the finding it
serves (a path-level check alone lets an unrelated hunk into an allowed file); a hunk with no
finding, or work beyond the list, makes it an ordinary change with the ordinary review.

- Plan review: none when every fix is local and leaves no design choice (a missing trap, a
  wrong map line). When a fix needs a design choice (in 0.3.0 the flood fix, grouping by start
  time, was changed in review because starts five seconds apart beat it), a short plan review of
  that choice only.
- Review: the auditor's re-check of the fix diff, finding by finding, plus anything new in that
  diff; plus a code reviewer when a fix changes logic (a branch, a condition, a command, a
  limit), not for map, docs or comment wording. This replaces "one code review and one security
  review per diff" for this kind of change only.
- Tests for every code fix, and spec deltas when a requirement changes, as for any change.
- Rounds: the change stays open until the re-check is clean; a failed re-check is fixed in the
  same change. `<F>` is its last commit, after the archive.
- After it, the audit is not run again: the re-check is the audit of the fix. When the re-check
  finds a fault outside the fix, the audit runs again, full: the level that ran has just missed
  it. When the change grew beyond its list, it is an ordinary change and the level is decided
  again on the new code, never lower than the one that ran. After a fix that changed logic, the
  release code review of step 2.5 also reads `<C>..<F>`.

Alternatives: *the full cycle* (today): what this change removes. *No change at all for small
fixes*: rejected, tests and spec deltas must stay, and OpenSpec is where they are checked.

### 4. The record names the read commit and the re-checked commit

```
Audit: full at <C>, fixes re-checked at <F>
Audit: narrowed from vX.Y.Z at <C>, fixes re-checked at <F>
```

With no fix, the lines are today's (`Audit: full at <C>`, `Audit: narrowed from vX.Y.Z at <C>`,
`Audit: skipped, comments only since vX.Y.Z at <C>`). A skipped audit has no fixes.

- **Reading**: the full record is still found by the prefix `Audit: full at `; the sha before
  `, fixes re-checked at` is `<C>`, the one after it `<F>`; with no suffix there is no `<F>`
  (this reads `v0.4.0` as `<C>` = `4a4317e`).
- **Valid record**, all checked with git, else it counts as no record and the audit is full:
  `<C>` resolves to one ancestor of `HEAD`; `<F>`, when present, resolves to one ancestor of
  `HEAD` and `git merge-base --is-ancestor <C> <F>` holds; the tag differs from `<F>` (else
  `<C>`) only in `CHANGELOG.md`, the `version` line of `manifest.json` and `preview.png`.
- **Base**: the `<C>` of the newest valid full record. The next narrowed audit therefore reads
  the fix again: the net for a fix that copies a guarantee and leaves part of it out, as the
  calendar command copied the agenda's limits without its trap. Its cost: the release after a
  fix is at least narrowed (decision 1).
- **Gate 1 and the release commit**: "the audited commit" of step 4 is `<F>` when there was a
  fix, else `<C>`; `git diff <that>..<release commit>` touches only the release files.
- **At tag time** (not later): `git log <C>..<F>` holds only the commits of the audit-fix change
  and `git diff --name-only <C> <F>` stays within its allowed paths, else the audit runs again
  (decision 3).

`v0.4.0` stays as tagged: a pushed tag is never moved. Read by the rule above, its base is the
fix commit `4a4317e`, so the 0.5.0 audit does not re-read that fix; its brief says so, and the
fix's diff (`git diff 3679395 4a4317e`) is given to it.

Alternatives: *`<F>` as the base* (the reviewer's first proposal, with a separate `Closed: <F>`
line): the next narrowed audit would never re-read the fix; the reviewer moved to `<C>`. *One sha
pointing at the fix* (what 0.4.0 did): the record then says the full audit read code it only
re-checked.

### 5. Confidence and when to ask

A wrong choice towards *more* checking costs hours; towards *less*, it can leave a hole. So:

- **Mechanical checks** (a record's validity, the name lookups at the base, a shipped file in
  the file-to-source table, the narrowed verdict line, "comments only", the audit-fix allowed
  paths): a doubt takes the heavier path without asking (no record, full, narrowed, ordinary
  change).
- **Judgments on a lighter path** (nit rather than should-fix, a fix that "does not change
  logic" so no code reviewer, a fix "with no design choice" so no plan review): the agent writes
  a confidence from 0 to 1 and a reason that cites a file and line or a command's output, and
  asks the user below 0.80. A reason with no citation counts as below 0.80.
- **Fixed triggers** always ask: an environment field that cannot be measured or comes out
  empty; a finding the auditor marked as both a nit and a guarantee of the map.
- A choice towards more checking needs no question.

0.80: a level too low is a hole and a full audit too many is hours, so the threshold leans to
asking; 0.90 would ask on nearly every judgment, 0.50 would decide by chance. The number is
written in the skill, `docs/development.md`, `CLAUDE.md` and `CLAUDE.local.md`;
`docs/review-gates.md` states the principle ("below a stated threshold").

Alternatives: *a formula with fixed penalties* (the reviewer's first proposal, withdrawn as false
precision); *triggers only* (misses the cases no trigger foresees, which the developer asked to
cover).

## Risks / Trade-offs

- [The file-to-source table falls behind] → a file that starts handling a new source brings a
  new name (command, file, verb, field), so that release is full, and the full audit updates the
  table with the map.
- [A fault in a source no changed file handles] → the residual risk of decision 1; caught by the
  next full audit (no record, environment, new name).
- [A should-fix filed as a nit] → a false map line is always should-fix; a nit is a lighter-path
  judgment, so it needs a cited 0.80 or the user's word.
- [An audit-fix change that grows] → the closed list, checked with `git diff --name-only`, and
  every hunk tied to a finding by the re-check.
- [The confidence number becomes a ritual] → mechanical doubts never ask, they go heavier; the
  number is only for judgments and must cite its evidence.
- [Two-sha records are harder to read back] → one line, prefix unchanged, `v0.4.0` readable.

## Migration Plan

Rules only: the next release (0.5.0) applies them. `v0.4.0` keeps its tag. The file-to-source
table is written with the map in this change. Rollback is a revert of the commit.
