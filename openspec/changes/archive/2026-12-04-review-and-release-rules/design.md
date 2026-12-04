# Design

## Context

See proposal.md, "Why". Today the release audit is "the whole code, never skipped" in several places
that must keep saying the same thing: the skill (step 2.5, "Never skip it"), `docs/development.md`
(the three-level table under "Security", "Auditing before a release", "Releasing" step 2),
`docs/review-gates.md` (the diagram, the table, "The release gets its own review and audit",
"Taking it to another project" step 4) and `CLAUDE.md` ("Reviews at three levels").
`docs/review-gates.md` is written for copying the setup to other projects, so it states principles,
not Ominous commands.

The 0.3.5 audit was already narrowed by hand (diff `v0.3.4..main`, settled points in the brief) and
found nothing; the 0.3.4 one was a full audit of a comment-only diff. No tag records which kind of
audit was run, on which commit, or in which environment.

## Goals / Non-Goals

**Goals:**
- Every audit level is decided from facts the agent can check at release time, in a fixed order.
- A pushed tag means: audited at a recorded commit, CI green and marketplace preview clean on the
  tagged commit.

**Non-Goals:**
- No change to the per-change Review group, the pre-push hook, or the existing rule that lets the
  release *code review* be skipped when earlier reviews covered the range (step 2.5, item 1): that
  is a different rule from the audit levels.
- No branch naming rules, no renaming or deleting branches.
- No tool to automate the gates: the marketplace scripts need the user's gh token.

## Decisions

### 1. Audit level: one decision, in order

The record is the newest release tag that is an ancestor of `HEAD` with a line starting
`Audit: full at `; the base is the commit that line names (not the tag, which may sit on a later
Release commit). A record whose sha does not resolve to one ancestor of `HEAD`, or whose tag
differs from that sha in more than the release commit's files, is not a record.

1. Full, when the release is a minor or major, or there is no record, or the environment measured
   now differs from the record's, or has a field the record lacks.
2. Otherwise narrowed, when the shipped files (QML, `components/`, `Logic.js`, `themes/`,
   `manifest.json` except its `version` line) differ from the base beyond comments, or the checks
   (`tests/`, `.githooks/`, `.github/`) differ: the audit reads `git diff <base>..HEAD` and every
   map row whose source, use or test that diff touches, with points settled by measurement in the
   brief as facts.
3. Otherwise skipped: the user is told the base and the files compared. Any doubt on "comments
   only" counts as narrowed.

The same order, in the same words, goes in the skill, `docs/development.md`, `docs/review-gates.md`
(as a principle) and `CLAUDE.md` (by reference to the skill). Taking the base from the last full
audit, never a narrowed one, keeps a chain of narrowed audits from never rereading old code. Elapsed
time was rejected: it is only a proxy for "the context changed" (Qt 6.12 broke unchanged code with
no diff), and the context can be checked directly. "Auditing before a release" in
`docs/development.md` becomes the full procedure; the other two levels point to the decision.

### 2. The record lives in the annotated tag's message

```
Audit: full at <short sha>
Environment: omarchy 4.5.0-3, qt6-base 6.12.0-3, qt6-declarative 6.12.0-2, quickshell 0.3.2.r7.g2b4501a-1, systemd 262.1-1, uwsm 0.27.1-1, bash 5.3.20-1, coreutils 9.12-2, browser <package> <v>, omacal sha256 <12 hex>, marketplace <short sha>
```

or `Audit: narrowed from vX.Y.Z at <short sha>` / `Audit: skipped, comments only since vX.Y.Z at <short sha>`.
`<short sha>` is the commit the audit read. The environment lists the packages behind every command
the security map follows: Omarchy (`omarchy-launch-browser`), Qt (`qt6-base`, and
`qt6-declarative` for `Text`, `Text.PlainText`, `clip` and the QML engine) and Quickshell (the
card, the process API), the browser `omarchy-launch-browser` starts (it parses the link's host), systemd (`systemd-run`), uwsm (`uwsm-app`, which evals the command its daemon sends),
bash (the `bash -c` in `Logic.AGENDA_COMMAND`), the package that owns `timeout` (`pacman -Qo "$(command -v timeout)"`: GNU coreutils vs uutils), OmaCal (sha256 of its binary: it
prints no version and no package owns it), and the marketplace clone (its scripts and
`SUBMISSION.md` are its rules). Hyprland is left out: no calendar text reaches the compositor.
Read back with `git tag -l --format='%(refname:short) %(contents)'`. Alternatives rejected: a new
`docs/audits.md` (one more hand-kept list), `CHANGELOG.md` (for users), agent memory (not in the
repository). Tags before this change carry no record, so the first release after it (0.4.0, a
minor) is full anyway.

### 3. Release order, gates, and what the tag may differ from

```
step 1 checks -> step 2 version -> step 2.5 code review + audit (decision 1) on commit A
  -> Release X.Y.Z commit R (CHANGELOG.md, manifest version, preview.png if regenerated)
  -> before any push: `git diff A..R` touches only what the Release commit may touch; else back to step 2.5
  -> user: git push origin main
  -> gate 1: origin/main is R, `tests` workflow green on R (gh run list --commit R, gh run watch)
  -> gate 2: in the marketplace clone (pulled), reread the workflow for this kind of issue, then the
             user runs validate-plugin-update.mjs (validate-submission.mjs only for a new listing)
             and security-baseline.mjs on R: both exit 0, no failure, no compatibility warning
  -> git tag -a vX.Y.Z R -F <message file> (decision 2) -> user: git push origin vX.Y.Z
  -> GitHub release (on consent) -> [Verify] issue (or the submission issue edited)
```

A failed gate means a fix through a change, a new commit and the whole sequence again from step 2.5
(the level is decided again on the new code); the version is not tagged until then, and the
second pass adds the fix to the existing `## [X.Y.Z]` section instead of renaming `Unreleased`
again. Before this change the skill's step 5 named `validate-submission.mjs` for an update,
which is wrong for a listed plugin; gate 2 now runs what the marketplace's workflow for that kind
of issue runs.

### 4. Branch invariants, in step 1

Order: `git fetch origin`; on `main`, equal to `origin/main`; a working branch is merged into local
`main` with the user's confirmation for each git step (from here `main` is ahead of `origin/main`,
which is expected); the existing checks stay (clean tree, no active change, unit checks). It stops
while a [Verify] request is open for a commit other than the one being released: list open issues
by the user on `omacom/omarchy-plugin-marketplace` whose title names Ominous, read the commit SHA
from each body (the commit field of the form, read with `gh issue list --json number,title,body`); if gh cannot answer
or a body cannot be read, ask the user. Step 4 names only `git push origin main` and
`git push origin vX.Y.Z`; the forbidden form (pushing another branch onto `main` by refspec) is
described in words. Rejected: releasing from a working branch by refspec, the command that nearly
shipped 0.4.0 work in 0.3.3.

### 5. When OpenSpec is not needed

A `CLAUDE.md` rule next to "Every change goes through OpenSpec", and one sentence in
`openspec/config.yaml`'s context pointing to it. The kinds, each by path:

| Kind | Paths | Example |
|---|---|---|
| Release commit | `CHANGELOG.md`, the `version` line of `manifest.json`, `preview.png` from `tools/make-preview.sh` | `Release 0.3.5` |
| Regenerated by `openspec update` | the OpenSpec skills and commands it writes | 6b08047, 632a9db |
| Skill edit, no project rule | `.claude/skills/<name>/` other than the OpenSpec skills | none yet |
| Docs or comments explaining a rule the code already enforces | `docs/`, and comments in shipped sources (`Logic.js`, QML, `components/`) | df948a6 |
| Ignore list | `.gitignore` | |

A **project rule** is: when a review or an audit runs and what it reads, what stops a release, the
security map, the APIs not allowed, and this exemption itself. Counter-examples: 9518b02 (a skill
edit that let the release code review be skipped: a project rule) and a496e23 (a new rule cell in
the map), 5572a03 and abce744 (code and tests). `mise.toml`, `tools/`, `.github/` and test files are
checks, so they always open a change. A diff that is not wholly one kind opens a change.

Who judges: "changes no project rule" and "explains a rule the code already enforces" are
judgments, and the agent that wrote the diff is not the one to make them alone (a review found
that an edit to the release skill or the map could otherwise land with no review at all). So the
agent proposes the exemption with its reasons (the kind, the files, why no rule changes) and the
user decides, as for every commit; it flags explicitly a diff touching a file that holds project
rules (`.claude/skills/ominous-release/`, `CLAUDE.md`, `openspec/config.yaml`, the "Security"
section of `docs/development.md`). Rejected: a fixed list of paths that always open a change
(more rigid, and still a list to keep), and the author's judgment alone.

### 6. Test nits

- `Function(`: the forbidden-API regex puts `\b` before every name, not only those without `(`.
  The test itself asserts fixed strings: `new Function("x")` matches, `isFunction(` and `function(`
  do not (match is case-sensitive; `Service.qml` has `function(k)`). The docs list gets the entry
  (the existing test compares both lists).
- `clip: true`: every `Text` in `Alert.qml` whose body reads `root.title`, `root.location` or
  `root.calendar` has `clip: true` as its own property (not a nested item's); braces in strings
  and comments do not count, and a `Text` that never closes fails; the map row "Long text from a
  calendar" says clip on those `Text` items and cites this test (elision and clipping are different
  constraints: the row keeps both).
- `Logic.quoted`: in `Service.qml`, `Alert.qml` and `components/`, a log call (`root.log(`,
  `console.log(`, possibly over several lines) names `eventId` only inside `Logic.quoted(...)`;
  the test asserts fixed bad calls fail too.
- `Function(` (and every name ending in `(`) matches with whitespace before the parenthesis.

### 7. The flaky live check is left out

Planned here, dropped during apply with the user's agreement. `tests/results.log` shows its three
failures all on 5572a03 (2026-11-23, twice on 2026-12-03); the three full runs after it (afb15f2,
bdd96d6, df948a6) passed, so whether it still fails is unknown, and finding out takes several
runs that each hold the keyboard for about a minute. It has nothing to do with the release rules.
The 0.4.0 release runs `tests/run.sh --restart --refresh` anyway, and `live.sh` prints the
diagnostic line on a failure; a failure there opens a change of its own.

## Risks / Trade-offs

- [A narrowed audit misses old code in a new context the record does not name] -> the record lists
  the package behind every command the map follows; minor and major releases are always full; the
  per-change reviews still read every diff. A new external command in the map means a new package
  in the record, in the same change.
- ["Comments only" is judged by reading the diff] -> the skipped level names base and files to the
  user, who sees the diff; any doubt counts as narrowed.
- [The [Verify] check depends on gh and on the form's layout] -> on any doubt, ask the user.
- [Rewriting the skill drops an existing check] -> tasks list every check that stays and verify
  each by name.
