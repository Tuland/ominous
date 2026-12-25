# Proposal

## Why

The full audit of release 0.4.0 found one should-fix and two nits in the security map. Fixing
them took most of a day: a whole OpenSpec cycle (proposal, three rounds of plan review,
implementation, two diff reviewers, archive), then the audit again. The rules force that path
for every finding, whatever its weight: any finding not fixed stops the release, the fix is an
ordinary change, and a minor release always gets a full audit, so the audit after the fix is a
full one again. The tag of 0.4.0 also names the fix commit as the commit the full audit read,
which it did not. Release 0.5.0 is meant to be small and to ship issue #1 soon; this change
comes first so that 0.5.0 runs under the new rules.

## What Changes

- **Audit level by security surface, not by version class** (`ominous-release` skill,
  `docs/development.md`, `docs/review-gates.md`): full when there is no valid record, when the
  environment differs from the record, or when the diff since the base introduces a **new name**:
  an external command, a file, an IPC verb or an input field that the shipped code at the base
  does not use, checked from an inventory of the diff with one `git grep` lookup per kind, a match counting
  only on a line that does the same thing (runs, reads, defines). Otherwise narrowed, now wider and mechanical: every shipped file the diff
  touches maps, through a fixed file-to-source table kept with the map (one line per shipped
  path; a touched file with no line means full), to the sources it handles, and every map row of those sources is read whole (the functions its rule cites, their
  QML callers, the twin command builder). The narrowed verdict states whether it met a name
  has no match on a line that does the same thing at the base; a yes, or no statement, makes the audit full. Otherwise skipped, as
  today, but never right after a release whose record has re-checked fixes, and never when the
  map itself changed. The semver class no longer decides the level.
- **Only blocker and should-fix stop a release.** A map line that claims a guarantee the code
  does not give is always should-fix. Nits go to the maintainer's backlog, or are fixed in the
  audit-fix change when they are map wording.
- **A lighter path for audit fixes** (`openspec/config.yaml`, skill, `CLAUDE.md`): one change per
  audit, open until its re-check is clean, whose proposal lists each finding with the files its
  fix touches and the allowed paths (those files, their tests, the map lines named, the change's
  folder before and after the archive, `openspec/specs/` for deltas, `CHANGELOG.md` for a visible fix); nothing outside them. No plan review when every fix is local with no design
  choice, else a short plan review of the fix's design only. Review: the auditor's re-check of
  the fix, plus a code reviewer when a fix changes logic. Tests and spec deltas stay mandatory.
  The re-check is the audit of the fix; a fault outside the fix means a full audit, and a change
  that grew becomes ordinary, with the level decided again and never lower.
- **The record names what was read and what was re-checked**: `Audit: full at <C>, fixes
  re-checked at <F>` (`<C>` the commit this audit read, `<F>` the last commit of the audit-fix
  change), the same suffix on a narrowed line, and today's lines when there was no fix. The base
  of the next release stays the `<C>` of the newest full record; the tag and gate 1 compare the
  release commit with `<F>` when present, else `<C>`; a record that fails a mechanical check
  counts as no record. Records written before this change (`v0.4.0`) read as one sha, no `<F>`.
- **When the agent asks the user** (skill, `CLAUDE.md`): a doubt on a mechanical check takes the
  heavier path without asking; a judgment that picks a lighter path (nit rather than should-fix,
  no code reviewer, no plan review for an audit fix) comes with a confidence from 0 to 1 and a
  reason citing a file, line or command, and is asked below 0.80; fixed triggers always ask.
- **Local workflow** (`CLAUDE.local.md`, not versioned): the audit-fix change's plan review and
  Review as above, with the auditor, in its own context, in place of `security-review`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None: an agent skill, project rules and docs; the plugin's behavior does not change
(`skip_specs: true`, as in `review-and-release-rules`).

## Impact

- `.claude/skills/ominous-release/SKILL.md`, `docs/development.md`, `docs/review-gates.md`,
  `openspec/config.yaml`, `CLAUDE.md`; `CLAUDE.local.md` outside git.
- No QML, `Logic.js`, theme, test or manifest change; no CHANGELOG entry (nothing a user sees
  changes).
- Relaxes security gates (a minor release may get a narrowed audit; nits no longer stop a
  release; audit fixes get a lighter review) and tightens others (a wider narrowed audit, no skip
  after a fix or a map change, invalid records always full). The change's Review reads both
  against the threat model in `docs/development.md`, "Security", and the archived audit findings.
- The level of release 0.5.0 is decided at its tag, under these rules.
