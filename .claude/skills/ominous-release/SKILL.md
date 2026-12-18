---
name: ominous-release
description: Cut an Ominous release, or decide whether one is due and which version it should be. Use when asked to release, tag, publish a version, bump the version, write release notes or the changelog, or when asked "what version is next" or "should we release".
---

# Releasing Ominous

The version lives in one place, `manifest.json` (`version`). `CHANGELOG.md` says what each
version changed, and a git tag `vX.Y.Z` marks the commit. Omarchy and the marketplace read only
the manifest; the tag is for people and for GitHub releases. `tests/packaging.test.mjs` fails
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
   An open request for another commit stops the release until it is approved or closed. If `gh`
   cannot answer or a body cannot be read, ask the user.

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
2. **Security audit**, at the level of this decision, taken in order.

   The **record** is the newest tag `vX.Y.Z` that is an ancestor of `HEAD` and has a line
   starting with `Audit: full at ` (`git tag --merged HEAD --sort=-v:refname --format='%(refname:short)%n%(contents)' 'v*'`).
   The **base** is the commit that line names, not the tag. A line whose sha does not resolve to
   one ancestor of `HEAD`, or whose tag differs from that sha in more than `CHANGELOG.md`, the
   `version` line of `manifest.json` and `preview.png`, counts as no record. The **environment** is measured now
   with the commands under "The record" in step 4, and compared field by field with the
   record's `Environment:` line.
   1. **Full**, when the release is a minor or major, or there is no record, or the
      environment differs from the record's, or the record lacks a field measured now.
   2. Otherwise **narrowed**, when the shipped files (the QML files, `components/`, `Logic.js`,
      `themes/`, `manifest.json` except its `version` line) differ from the base beyond
      comments, or anything under `tests/`, `.githooks/` or `.github/` differs: the audit reads
      `git diff <base>..HEAD` and every map row whose source, use or test that diff touches,
      with the points settled by measurement given in the brief as facts.
   3. Otherwise **skipped**: tell the user the base and the files compared. Any doubt on
      "comments only" counts as narrowed.

   Never decide the level on elapsed time: what matters is the code and the context it runs in,
   and both are checked directly. The full audit is as `docs/development.md` describes under
   "Security", over the whole code and not the diff, by a separate reviewer agent given the map
   and the threat model: `/security-review` covers only the pending changes, so it is not this
   audit. Follow the data into the commands the plugin starts, too (`omarchy-launch-browser`
   runs the browser through `systemd-run`, which expands `${VAR}`): follow each untrusted source
   in the map to each of its uses, check the tests that hold each rule, and update the map where
   the code changed. Note the commit the audit read: the tag records it.

Report both to the user: the findings by severity, then a short table (source, use, verdict) for
the audit. A finding that is not fixed stops the release: open an OpenSpec change for it and
start again afterwards.

The marketplace's own scanner (`scripts/security-baseline.mjs`) cannot run here: it reads the
repository through the GitHub API at a pushed commit and has no local-folder mode. It runs at
gate 2 of step 4, right after the push, so keep this audit at least as strict as what it checks.

## 3. Cut it

1. In `CHANGELOG.md`, rename `## [Unreleased]` to `## [X.Y.Z] - <today, YYYY-MM-DD>` and put a
   new empty `## [Unreleased]` above it. Check the entries: user-visible only, and every `ominous.json` key added since the last tag is
   named (`git show <tag>:Logic.js | grep -o '^  { key: "[A-Za-z]*"'` against the same on the
   working tree; before the tag has `CONFIG_FIELDS`, compare `DEFAULTS` by eye), grouped as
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
   for the gates of step 4.

## 4. Gates, then the tag

1. Before any push: `git diff <audited commit>..HEAD` (read it whole, not only `--stat`)
   touches only `CHANGELOG.md`, the `version` line of `manifest.json` and `preview.png` from
   `tools/make-preview.sh`. Anything else goes back to step 2.5. Call the Release commit's full
   SHA `<R>`.
2. Tell the user to run `git push origin main`. That is the only push of the release branch:
   never push a working branch onto `main` by a refspec (`<branch>:main`), which ships whatever
   that branch holds.
3. **Gate 1**: once they say it is pushed, check that `origin/main` is `<R>`, then watch the
   `tests` workflow on it (`gh run list --commit <R>`, `gh run watch`) until it is green.
4. **Gate 2**: clone `omacom/omarchy-plugin-marketplace` into the scratchpad, or `git pull` an
   existing clone. Reread the workflow the marketplace runs for this kind of issue
   (`.github/workflows/validate-plugin-update.yml` for a listed plugin; the submission's
   workflow for a new listing): the scripts and their arguments may change. Then have the user
   run them on `<R>`, as that workflow does (`scripts/validate-plugin-update.mjs`, or
   `scripts/validate-submission.mjs` only for a new listing, and `scripts/security-baseline.mjs`):
   they need the user's gh token. Both must exit 0 with no failure and no compatibility
   warning.
5. Tag `<R>` with the record: write the message to a file in the scratchpad, then
   `git tag -a vX.Y.Z <R> -F <file>`.
6. Tell the user to run `git push origin vX.Y.Z`.
7. Show the user the changelog section and, with their consent, create the GitHub release:
   `gh release create vX.Y.Z --title "Ominous X.Y.Z" --notes-file <the section>`.

A failed gate means a fix through an OpenSpec change, a new commit, and the sequence again from
step 2.5 (the audit level is decided again on the new code). The version is not tagged until
then. In step 3 on that second pass, the `## [X.Y.Z]` section and the manifest version are
already there: add the fix to that section, do not rename `Unreleased` again.

### The record

```
Ominous X.Y.Z

Audit: full at <short sha>
Environment: omarchy <v>, qt6-base <v>, qt6-declarative <v>, quickshell <v>, systemd <v>, uwsm <v>, bash <v>, <owner of timeout> <v>, browser <package> <v>, omacal sha256 <12 hex>, marketplace <short sha>
```

or `Audit: narrowed from vX.Y.Z at <short sha>` / `Audit: skipped, comments only since vX.Y.Z
at <short sha>`, with no `Environment:` line. `<short sha>` is the commit the audit read.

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

The facts come from the marketplace's own `SUBMISSION.md` (in the clone of gate 2); read it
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

Afterwards:

- Reply to a maintainer's review within seven days: the marketplace closes requests left
  without a reply.
- A request a maintainer closed is not reopened by its author: open a fresh [Verify] issue for
  the commit and link it from the old one.

## When a release is worth it

After an OpenSpec change is archived, its user-visible items go under `Unreleased`. Then say
whether to release:

- Now, as a patch: a fix for something users meet (a card that does not show, text out of
  the card).
- Soon, as a minor: a finished, archived addition.
- Before a breaking change starts: release what is stable, so the break ships alone.
- Before the repository goes public or is submitted to the marketplace.
- Not with an active OpenSpec change, with failing tests, or for tooling-only changes.
