---
name: ominous-release
description: Cut an Ominous release, or decide whether one is due and which version it should be. Use when asked to release, tag, publish a version, bump the version, write release notes or the changelog, or when asked "what version is next" or "should we release".
---

# Releasing Ominous

The version lives in one place, `manifest.json` (`version`). `CHANGELOG.md` says what each
version changed, and a git tag `vX.Y.Z` marks the commit, once the gates passed and, for the
marketplace, once it approved that commit (step 4). Omarchy and the marketplace read only the
manifest; the tag is for people and for GitHub releases. `tests/packaging.test.mjs` fails
when the newest released version in the changelog differs from the manifest.

Never push and never force-move a pushed tag: those steps are the user's. Create a GitHub
release and edit a marketplace issue only after the user says so. Ask before each command that
changes the live system.

## 1. Starting point

A release is cut only on local `main`. Go through these in order and stop and report if one
fails:

1. `git fetch origin`.
2. `git status -sb` shows `main`, in step with `origin/main`.
3. If the release comes from a working branch (such as `releases/X.Y.Z`), merge it into local
   `main`, asking the user before each git command that changes a branch. From here `main` is
   ahead of `origin/main`, as expected. Never release from the working branch itself.
4. `git status --short` is empty.
5. `openspec list` shows no active change (an open change is unfinished work).
6. `mise exec -- tests/run.sh --unit` passes (a non-interactive shell does not run mise's hook).
7. No [Verify] request is open for an earlier commit: list the user's open issues on
   `omacom/omarchy-plugin-marketplace` whose title names Ominous
   (`gh issue list --repo omacom/omarchy-plugin-marketplace --author @me --state open --json
   number,title,body`), and read the commit SHA from each body (the commit field of the form).
   An open request for another commit stops the release until it is approved or closed: while a
   request is open, no tag goes on and no new release starts (step 4.7). If `gh` cannot answer
   or a body cannot be read, ask the user.

## 2. Propose the version

List what changed since the last tag: `git describe --tags --abbrev=0`, then
`git log --oneline <tag>..HEAD`, the folders in `openspec/changes/archive/` dated after the tag,
and the `Unreleased` section of `CHANGELOG.md`. Classify each item by what a user sees. The
public surface is the `ominous.json` keys, the IPC commands (`test`, `preview`, `status`,
`config`, `themes`, `theme`), the user theme format (`docs/custom-themes.md`), the state file paths and
the plugin ID.

| Change | Example | From 1.0.0 | In 0.x |
|---|---|---|---|
| Fix, nothing new to see | a caption that overflowed | patch | patch |
| Compatible addition | a config key, a theme, a command | minor | minor |
| Breaking | a key renamed, a theme field changed, a command removed | major | minor, with a warning in the changelog |
| Tooling, tests, CI, skills | `tests/run.sh` | none | none |

**The languages.** Run `tools/i18n.mjs status --check`: it must pass. Then print the table of the last tag and the
one of today (`git archive <tag> | tar -x -C <a new temporary folder>`, and `tools/i18n.mjs status` in each), and
show the user what differs. A tag without `tools/i18n.mjs`, or whose `status` does not start with that table's
heading, has nothing to compare: say so and go on. A language released in the tag and not today stops the
release until the user decides. A language released since then, and a text that turned to English in a released
one, go in the changelog. Each language of the table is in `README.md` and in `docs/usage.md`.

The highest class wins. Propose 1.0.0 only when all of these hold: Ominous is public and listed
on the marketplace, the config keys and the theme format did not change in the last release,
and nothing planned would break them. Show the user the list, the class of each item and the
proposal with one line of reasoning, for example:

```
Since v0.2.0:
- add-escalation (archived change, adds a requirement): compatible addition -> minor
- Fix caption overflow (commit): fix -> patch
Proposed: 0.3.0 (one compatible addition). Not 1.0.0: not public yet.
```

Wait for the user's choice before changing any file.

## 2.5. Review and audit

Two checks of the whole release, both in a context separate from the one that wrote the code
(`/code-review` and `/security-review` in Claude Code, a reviewer agent elsewhere): an author
reads what they meant, a separate reviewer reads what is there. The per-change reviews saw one
diff each; this one sees the release.

1. **Code review** of `git diff <last tag>..HEAD`, against the archived changes of the release
   and their specs: logic, edge cases, wrong comments, docs and lists that fell behind. Give the
   range explicitly: `/code-review` without a target reviews only the current changes, which
   right after an archive are none. First list the reviews done since the tag (the archived
   changes' Review tasks say who read what). When a separate reviewer already read the whole
   range, or every change of the release, and only small fixes verified by the checks came
   after, skip it: tell the user what was covered, and have a reviewer read only what none saw.
   Not after an audit-fix change whose fix changed logic: then a reviewer reads at least
   `git diff <C>..<F>` (the audit-fix change, below).
2. **Security audit**, at the level of this decision, taken in order.

   Names used here: **`<C>`** the commit an audit read: for this release, `HEAD` when the audit
   runs or the decision to skip it is taken, whatever the level; **`<F>`** the last commit of
   the audit-fix change (below), when there was one; the **base** the `<C>` of the newest valid
   full record, the commit a narrowed audit diffs from (never this release's `<C>`); a **new
   name** an external program, a file read or written, an IPC verb or an input field that the
   code at the base does not use (step 1 of the decision). The **shipped files** are the QML
   files at the root, `components/`, every `.js` file at the root, every file in `logic/` and `view/`,
   `themes/`, `i18n/` and `manifest.json` except its `version` line; the **code files**, where names are
   looked up, are `*.qml`, `components/*.qml`, `*.js`, `logic/*.mjs` and `view/*.mjs` (theme and translation JSON would make
   an agenda field named like a theme key, `color`, look known, and so would the quoted names in
   the `.mjs` files of `tools/` and `tests/`; `*.js` finds a name in `Logic.js` at a base before
   the logic moved to `logic/`).

   The **record** is the newest tag `vX.Y.Z` that is an ancestor of `HEAD` and has a line
   starting with `Audit: full at ` (`git tag --merged HEAD --sort=-v:refname --format='%(refname:short)%n%(contents)' 'v*'`).
   The sha after `Audit: full at ` and before `, fixes re-checked at` is `<C>`; the sha after
   `, fixes re-checked at ` is `<F>`; a line with no such suffix has no `<F>` (`v0.4.0` reads as
   `<C>` = `4a4317e`, no `<F>`). The record is **valid** only when all of these hold, else it
   counts as no record:
   - `<C>` resolves to one commit (`git rev-parse --verify <C>^{commit}`) that is an ancestor of
     `HEAD` (`git merge-base --is-ancestor <C> HEAD`);
   - `<F>`, when present, resolves the same way, is an ancestor of `HEAD`, and
     `git merge-base --is-ancestor <C> <F>` holds;
   - `git diff --name-only <F or, with no F, C> <tag>` lists only `CHANGELOG.md`,
     `manifest.json` (its `version` line only, read in `git diff`) and `preview.png`.

   `v0.4.0` only, written before these rules: its `4a4317e` is the commit of the audit fix
   (`bound-calendars-child`), not the commit the full audit read. Read it as the rule says (base
   `4a4317e`), but treat the next release as one right after re-checked fixes: at least
   narrowed, and its audit brief includes `git diff 3679395 4a4317e`, the fix that no full read
   covered. The tag is never moved.

   The **environment** is measured now with the commands under "The record" in step 4, and
   compared field by field with the record's `Environment:` line.

   1. **Full**, when there is no valid record, or the environment differs from the record's, or
      the record lacks a field measured now, or `git diff <base>..HEAD` brings a new name.
      Find the new names this way:
      - *Inventory*, from every added line of `git diff <base>..HEAD -- '*.qml'
        'components/*.qml' '*.js' 'logic/*.mjs' 'view/*.mjs'`. What counts is what the line does, not its form; the
        forms below are the ones in the code today, not a closed list:
        - programs: every external program a line runs, named as executed with its
          subcommand (`omacal agenda`, `omacal calendars`, `timeout`, `head`), from an argument
          list in a `command:`, an assignment to `.command`, a `*_COMMAND` constant, an
          `execDetached`, or a `bash -c` string (shell builtins such as `set`, `ulimit`, `trap`,
          `wait` are not programs);
        - files: every file name, path or folder read, written or listed (`FileView`,
          `FolderListModel`, `folder:`, a path built in `logic/` or `view/`);
        - IPC verbs: every `function <verb>(` inside an `IpcHandler`, and every `case "<verb>"`
          of `command()`;
        - input fields and keys, each with its **data class** (agenda entry, calendar list,
          config, state or override file, IPC payload, `status` reply, theme): every
          `key: "<name>"` and quoted `"<name>"` in `CONFIG_FIELDS` or `OVERRIDE_KEYS`, every
          `has("<name>")`, every `<object>.<name>` or `<object>?.<name>` and every
          `<object>["<name>"]` read from data of that class, whatever the variable is called
          (`ev.`, `e.`, `raw.`, `c.`, `p.`, `st.`, `cfg.`, `theme.` are examples); a read by a
          computed key (`raw[k]`) names every key the loop can take, and when those keys are
          not a fixed list in the code, it counts as new.
      - *Lookups* at the base, one per kind:

        ```
        command      git grep -nwF '<name>' <base> -- '*.qml' 'components/*.qml' '*.js' 'logic/*.mjs' 'view/*.mjs'
        file         git grep -nF '<file name>' <base> -- '*.qml' 'components/*.qml' '*.js' 'logic/*.mjs' 'view/*.mjs'
        IPC verb     git grep -nE 'function <name>\(|case "<name>"' <base> -- Service.qml   (inside the IpcHandler or command() only)
        field, key   git grep -nE '\.<name>\b|"<name>"' <base> -- '*.qml' 'components/*.qml' '*.js' 'logic/*.mjs' 'view/*.mjs'
        ```

      - *Same action*: a match counts only on a line that does the same thing at the base: runs
        the command (an argument list, `execDetached`, a `*_COMMAND` string), reads or writes
        the file, defines the verb inside the `IpcHandler` or as a `case` of `command()`, reads the field from data of the
        same class (`manifest.id` or a monitor's `name` does not make an agenda field `id` or
        `name` known). A match in a comment, a description, a log or an error text does not
        count: at v0.3.5, `omacal calendars` matches only the description of the `calendars`
        key, so the calendar list read was new. A name the inventory is unsure of, or an unclear
        match, counts as new.
   2. Otherwise **narrowed**, when the shipped files differ from the base beyond comments, or
      anything under `tests/`, `.githooks/` or `.github/` differs, or
      `docs/contributing/security.md` (any line of it: the levels table, the map, the
      file-to-source table, the browser notes, the APIs not allowed) differs. An edit to this audit procedure alone does not make it narrowed: it ties no map
      row to read, the Review of the change that makes it reads it against the map and the
      threat model, and the next release applies the skill as it stands. The audit reads:
      - `git diff <base>..HEAD`;
      - for every shipped file the diff touches, the sources that file handles, from the
        file-to-source table above the map in `docs/contributing/security.md`; a touched
        shipped file with no line in that table makes the audit full;
      - every map row of those sources, whole, at `HEAD`: the functions its rule cites, their
        QML callers, and the twin command builder when the diff touches one (`AGENDA_COMMAND`
        and `CALENDARS_COMMAND`);
      - every map row whose "Held by" names a file under `tests/`, `.githooks/` or `.github/`
        that the diff touches, whole, as above;
      - every map row the diff of `docs/contributing/security.md` touches, whole, as above.

      Its brief gives the base, the inventory and lookups of step 1, the same-action rule, and
      the points settled by measurement as facts. Its verdict states in one line whether it met
      a new name, that is a name with no match on a line that does the same thing at the base (a
      grep hit alone is not enough). A yes, or no such line, makes the audit full; no question
      is asked.
   3. Otherwise **skipped**: tell the user the base and the files compared. Any doubt on
      "comments only" counts as narrowed. Never skipped right after a release whose record has
      `, fixes re-checked at`: the fix has not been in a full read, so that release is at least
      narrowed.

   Never decide the level on elapsed time or on the version class: what matters is the code and
   the context it runs in, and both are checked directly; an unchanged line can break in a new
   context (Qt 6.12 did). The full audit runs over the whole code and not the diff, by a
   separate reviewer agent given the map (`docs/contributing/security.md`) and the threat
   model: `/security-review` covers only the pending changes, so it is not this audit. Walk the
   map over the whole code, not the diff. For every place where calendar, IPC, config, state or
   theme data enters (every file of the table of sources above the map), follow it to every
   use: a `Text`, a process or `execDetached`, a file path, a log line, `status`. A use not in
   the map is a finding, and so is a line in the map that no longer holds. Check that the
   browser is started with an argument list and that nothing built from the data reaches a
   shell. Follow the data into the commands the plugin starts, too (`omarchy-launch-browser`
   runs the browser through `systemd-run`, which expands `${VAR}`). Run the tests that hold each
   rule, then update the map and the table of sources where the code changed. Note
   `<C>`, the commit the audit read (for a skipped audit, `HEAD` when the decision was taken):
   the tag records it.

Report both to the user: the findings by severity (blocker, should-fix, nit), then a short table
(source, use, verdict) for the audit.

**What stops a release.** A blocker or a should-fix stops it. A map line that claims a guarantee
the code does not give is always should-fix, never a nit. A nit does not stop it: it goes to the
maintainer's backlog (kept outside the repository), or is fixed in the audit-fix change when it
is map wording.

**The audit-fix change.** The findings that stop the release are fixed in one OpenSpec change
per audit (findings of the code review of item 1 may join the same list). Its proposal lists
each finding with the files its fix touches, and the **allowed paths**: those files and their
tests, `docs/contributing/security.md` for the map and file-to-source lines the findings name, the change's folder
(`openspec/changes/<name>/` and, after the archive, `openspec/changes/archive/<date>-<name>/`),
`openspec/specs/` when it has spec deltas, and `CHANGELOG.md` when a fix is visible to users.
Nothing outside them: `git diff --name-only <C> <F>` stays within the allowed paths, and the
re-check lists every hunk of `git diff <C> <F>` with the finding it serves (in
`docs/contributing/security.md`, only the map and file-to-source lines the findings name); a hunk with no
finding makes it an ordinary change. Work beyond the list makes it an
ordinary change, with the ordinary reviews, and the level is decided again on the new code,
never lower than the one that ran.
- Plan review: none when every fix is local and leaves no design choice (a missing trap, a
  wrong map line); when a fix needs a design choice, a short plan review of that choice only.
- Review: the auditor's re-check of the fix diff, finding by finding, plus anything new in that
  diff; plus a code reviewer when a fix changes logic (a branch, a condition, a command, a
  limit), not for map, docs or comment wording. Tests for every code fix and spec deltas when a
  requirement changes stay, as for any change.
- The change stays open until the re-check is clean: a failed re-check is fixed in the same
  change. `<F>` is its last commit, after the archive.
- The audit is not run again: the re-check is the audit of the fix. When the re-check finds a
  fault outside the fix, the audit runs again, full. After a fix that changed logic, the code
  review of item 1 also reads `git diff <C>..<F>`.

**When to ask the user.** A doubt on a mechanical check (a record's validity, the name lookups,
a shipped file in the file-to-source table, the narrowed verdict line, "comments only", the
allowed paths) takes the heavier path without asking: no record, full, narrowed, ordinary
change. A judgment that picks a lighter path (nit rather than should-fix, a fix that does not
change logic so no code reviewer, a fix with no design choice so no plan review) comes with a
confidence from 0 to 1 and a reason that cites a file and line or a command's output; below
0.80, or with no citation, ask the user. Always ask when an environment field cannot be
measured or comes out empty, and when the auditor marks a finding both a nit and a guarantee of
the map. A choice towards more checking needs no question.

The marketplace's own scanner (`scripts/security-baseline.mjs`) cannot run here: it reads the
repository through the GitHub API at a pushed commit and has no local-folder mode. It runs at
gate 2 (step 4.5), right after the push of `main`, so keep this audit at least as strict as what it checks.

## 3. Cut it

1. In `CHANGELOG.md` (Keep a Changelog), rename `## [Unreleased]` to `## [X.Y.Z] - <today, YYYY-MM-DD>` and put a
   new empty `## [Unreleased]` above it (after a spent version, also give the old section its
   `Not tagged:` line: step 4, "The version rule"). Check the entries: user-visible only, and every `ominous.json` key added since the last tag is
   named (`node --input-type=module -e 'import { L, logicAt } from "./tools/logic.mjs"; const
   keys = (o) => o.CONFIG_FIELDS.map((f) => f.key), old = keys(logicAt("<tag>")); console.log({
   added: keys(L).filter((k) => !old.includes(k)), removed: old.filter((k) => !keys(L).includes(k)) })'`,
   which reads the tag in either layout, `logic/` or `Logic.js`), grouped as
   Added / Changed / Fixed (Removed and Security when needed), breaking items first with what
   the user does about them. Update the compare links at the bottom.
2. Set `version` in `manifest.json` to `X.Y.Z`.
3. Run `mise exec -- tests/run.sh --restart --refresh` (live checks, after an `omarchy restart shell`;
   `--refresh` adds the minute-long agenda refresh check, so tell the user first). If the card's
   look changed, also run `tests/theme-check.sh <scratchpad dir>` (it switches the Omarchy
   theme for a minute: ask first) and regenerate the picture with `tools/make-preview.sh`,
   which works only under the Omarchy theme `ethereal` (ask the user to switch to it first; the
   script never switches it), showing it to the user before committing.
4. Commit only the files named, with the message `Release X.Y.Z`. No tag yet: the tag waits
   for the gates and the marketplace's approval of step 4.

## 4. Gates, approval, then the tag

One sequence, in this order. A step that waits on the user or on GitHub ends with its check.

1. Before any push: `git diff <audited commit>..HEAD` (read it whole, not only `--stat`), where
   the audited commit is `<F>` when there was an audit-fix change, else `<C>`; it
   touches only `CHANGELOG.md`, the `version` line of `manifest.json` and `preview.png` from
   `tools/make-preview.sh`. With an `<F>`, also `git log --oneline <C>..<F>` holds only the
   commits of the audit-fix change and `git diff --name-only <C> <F>` stays within its allowed
   paths (step 2.5), else the audit runs again. Anything else goes back to step 2.5. Call the
   Release commit's full SHA `<R>`. After `git fetch origin`, write down `<M>`, the full SHA of
   `git rev-parse origin/main`.
2. Tell the user to run `git push origin <R>:refs/heads/releases/X.Y.Z` (the working branch; a
   fast-forward). Never a refspec onto `main`, which would ship whatever that ref holds.
   Check: after `git fetch origin`, `git rev-parse origin/releases/X.Y.Z` is `<R>`.
3. **Gate 1**, before `main` moves: watch the `tests` workflow on `<R>` (`gh run list --commit
   <R>`, `gh run watch`) until it is green. Check: after `git fetch origin`,
   `git rev-parse origin/main` is still `<M>`.
4. Tell the user to run `git push origin main`, the only push of `main` in a release. Check:
   after `git fetch origin`, `git rev-parse origin/main` is `<R>`. From here the version is
   spent (below).
5. **Gate 2**, on `main`'s HEAD, because the marketplace's scripts accept no other commit: clone
   `omacom/omarchy-plugin-marketplace` into the scratchpad, or `git pull` an existing clone.
   Reread the workflow the marketplace runs for this kind of issue
   (`.github/workflows/validate-plugin-update.yml` for a listed plugin; the submission's
   workflow for a new listing): the scripts and their arguments may change. Then have the user
   run them on `<R>`, as that workflow does (`scripts/validate-plugin-update.mjs`, or
   `scripts/validate-submission.mjs` only for a new listing, and `scripts/security-baseline.mjs`):
   they need the user's gh token. Both must exit 0 with no failure and no compatibility
   warning.
6. Write the tag message with the record (below) to a file in the scratchpad now, and keep it
   until step 9. The environment is not measured again at tag time.
7. The marketplace request, by case (step 5): the user opens [Verify] for `<R>`, or for a
   submission edits the issue. `main` gets no new commit while the request is open: a fix that
   cannot wait waits for the request to close or to be dropped, then takes the ordinary path, and
   a commit that was overtaken is never tagged. Check before any push while it is open: after
   `git fetch origin`, `git rev-parse origin/main` is `<R>`.
8. **Approval**: every case ends with the marketplace publishing `<R>` (an update replaces
   `listingValidatedCommit`, as its `VERIFICATION.md` says; a submission in review or a first
   listing adds the entry with it). Check, after a `git pull` of the clone: the Ominous entry of
   `registry.json` names `<R>` as `listingValidatedCommit` (`jq` or `node -e` on the file). The
   label `approved-and-verified` alone is not proof ("A retained label is not proof of
   publication").
9. `git tag -a vX.Y.Z <R> -F <the file of step 6>`; tell the user to run
   `git push origin vX.Y.Z`; then show the user the changelog section (after a spent version,
   both sections: below) and, with their consent,
   create the GitHub release: `gh release create vX.Y.Z --title "Ominous X.Y.Z" --notes-file
   <the file of those sections>`. No step tags `<R>` before the check of step 8.

A failed gate, or a refused request, means a fix through an ordinary OpenSpec change (not the
audit-fix path), a new commit, and the sequence again from step 2.5 (the audit level is decided
again on the new code). On that second pass `<R>` is the new Release commit; a commit without a
tag is never a record, and step 2.5 still reads the newest ancestor tag.

**The version rule.** A version is spent once its Release commit is on `origin/main`: after
`git fetch origin`, `git merge-base --is-ancestor <R> origin/main` holds. A failure is never
sorted by which gate reported it.

- **Not spent** (`main` did not move, as after a failed gate 1): reuse X.Y.Z. In step 3 the `## [X.Y.Z]`
  section and the manifest version are already there: add the fix to that section, do not rename
  `Unreleased` again.
- **Spent** (gate 2 failed, or the request was refused): X.Y.Z is never tagged, and the fix
  ships as X.Y.(Z+1), with no choice of class in step 2. The `## [X.Y.Z]` section stays, with
  this first line: `Not tagged: this commit reached main and did not pass the release gates or
  the marketplace review. The fix is X.Y.(Z+1).` Its compare link points at `<R>`; the link of
  X.Y.(Z+1) compares from the last existing tag, with `...`. The GitHub release of X.Y.(Z+1)
  carries both sections.

### The record

```
Ominous X.Y.Z

Audit: full at <C>[, fixes re-checked at <F>]
Environment: omarchy <v>, qt6-base <v>, qt6-declarative <v>, quickshell <v>, systemd <v>, uwsm <v>, bash <v>, <owner of timeout> <v>, browser <package> <v>, omacal sha256 <12 hex>, marketplace <short sha>
```

or `Audit: narrowed from vX.Y.Z at <C>[, fixes re-checked at <F>]` / `Audit: skipped, comments
only since vX.Y.Z at <C>`, with no `Environment:` line. Short shas: `<C>` is the commit the audit
read, `<F>` the last commit of the audit-fix change; the suffix in brackets is written only when
there was one (a skipped audit has no fixes). Never name `<F>` alone as the commit a full audit
read.

- `pacman -Q omarchy qt6-base qt6-declarative quickshell systemd uwsm bash`;
- the owner of `timeout`: `pacman -Qo "$(command -v timeout)"` (GNU coreutils or uutils);
- the browser `omarchy-launch-browser` starts: run `omarchy-cmd-default-browser`, which prints
  the id of the default browser's desktop entry (such as `brave-browser.desktop`); take the
  first `applications/<id>` that exists in `${XDG_DATA_HOME:-~/.local/share}`, then in each
  directory of `${XDG_DATA_DIRS:-/usr/local/share:/usr/share}` in order (the search
  `omarchy-launch-browser` does), the first word of its `Exec=` line, and record `pacman -Qo` of
  that command;
- OmaCal: the first 12 hex digits of `sha256sum "$(command -v omacal)"` (it prints no version
  and no package owns it);
- the marketplace: `git -C <clone> rev-parse --short HEAD` after a `git pull` of the clone (its scripts
  and `SUBMISSION.md` are its rules).

These are the packages behind every command and type the security map follows; a new one in
the map adds its field here, and an older record without it then means a full audit. Read the
records back with `git tag -l --format='%(refname:short) %(contents)'`.

## 5. Marketplace

How step 4.7 opens the request in each case; in every case the tag waits for the approval of
step 4.8. The facts come from
the marketplace's own `SUBMISSION.md` and `VERIFICATION.md` (in the clone of gate 2); read them
again, since the process may change.

- **Submission still in review** (labels such as `needs-fixes`): the maintainer's approval is
  bound to the exact commit its bots validated, so a new commit needs a new validation, which
  gate 2 ran with the submission's workflow. Show the user a reply for the issue: what changed, the commit and the test
  for each point the maintainer raised, and a pointer to the changelog. Post it on their word,
  then ask them to edit the issue (any edit) so the bots validate again.
- **Plugin listed**: the user opens the marketplace's "Plugin verification" form, chooses
  "Verify and publish a newer upstream commit" and gives the release commit's SHA. Until it is
  approved, the site shows the new version as unverified. Prepare the SHA and a one-paragraph
  summary for them.

- **First listing**, once only, with the repository public: submit it through the marketplace's
  [plugin submission form](https://github.com/omacom/omarchy-plugin-marketplace/issues/new?template=submit-plugin.yml):
  category **Productivity**, tags **quickshell** and **hyprland**. The marketplace reads the
  name, description, version and license from `manifest.json`, and the picture from
  `preview.png`.

Afterwards:

- Reply to a maintainer's review within seven days: the marketplace closes requests left
  without a reply.
- A request a maintainer closed is not reopened by its author: open a fresh [Verify] issue for
  the commit and link it from the old one.

## When a release is worth it

After an OpenSpec change is archived, its user-visible items go under `## [Unreleased]` in
`CHANGELOG.md`. Then say whether a release is worth it now and which version (the version lives
only in `manifest.json`):

- Now, as a patch: a fix for something users meet (a card that does not show, text out of
  the card).
- Soon, as a minor: a finished, archived addition.
- Before a breaking change starts: release what is stable, so the break ships alone.
- Before the repository goes public or is submitted to the marketplace.
- Not with an active OpenSpec change, with failing tests, or for tooling-only changes.
