## 1. The release skill

- [x] 1.1 In `.claude/skills/ominous-release/SKILL.md`, step 2.5, item 2: the record and the
  level decision as design decisions 1 and 4: the names `<C>`, `<F>`, base and new name; reading
  a record with and without the `, fixes re-checked at` suffix; the validity checks (each with its
  git command) and "invalid counts as no record"; full on no record, environment, or a new name
  (the inventory rules, the code files, the four `git grep` lookups at the base
  and the rule that a match counts only on a line that does the same thing); narrowed with the file-to-source
  table (a touched shipped file with no line means full), whole rows, twin builders, the brief
  carrying the base, the inventory, the lookups and the same-action rule, and the verdict line that makes it full; skipped, not after a record
  with fixes. Drop "the release is a minor or major". Verify: the step gives the
  inventory (with the data classes), the four lookup commands and the same-action rule,
  `git merge-base --is-ancestor`, both record forms and the
  three full triggers; `grep -n "minor or major" .claude/skills/ominous-release/SKILL.md` finds
  nothing.
- [x] 1.2 Same file, the end of step 2.5 (from "Note the commit the audit read" to "start again
  afterwards"): what stops a release (design decision 2), the audit-fix change (decision 3: the
  closed list, plan review only for a design choice, the auditor's re-check plus a code reviewer
  for logic, one change until clean, no new audit unless the fix grew or a fault lies outside it,
  the allowed paths; a fault outside the fix means full, a grown change is ordinary and never
  lower; the release code review reads `<C>..<F>` after a logic fix), and when to ask
  (decision 5). Verify: the step states the four parts in that order; `grep -n "start again"`
  finds no line about audit findings.
- [x] 1.3 Same file, step 4 gate 1, "A failed gate" and "The record": "the audited commit" is
  `<F>` when there was a fix, else `<C>`; the two record forms with the suffix; at tag time
  `git log <C>..<F>` and `git diff --name-only <C> <F>` against the list; a failed gate stays an
  ordinary change. Verify: every "audited commit" in the file is defined as `<F>` or `<C>`; the
  read-back command `git tag -l --format=...` is unchanged.

## 2. The docs

- [x] 2.1 `docs/development.md`, "Security": the "Before every release" row of the table; the
  file-to-source table above the map, one line per shipped path (each root QML file,
  `components/*` by the file that uses them, `Logic.js`, `themes/`, `manifest.json`), with a line
  saying that a touched shipped file with no line means a full audit; "Auditing before a release" in the same words as the skill
  (level, record, what stops a release, the audit-fix path, when to ask). Verify: the table has a line
  for every path of `ls -d *.qml components/*.qml Logic.js themes manifest.json`; `grep -n "minor or major\|a
  finding stops\|finding that is not fixed" docs/development.md` finds nothing in "Security".
- [x] 2.2 `docs/development.md`, "Releasing" steps 2 and 4: step 2 points to the decision and to
  what stops a release; step 4's "the audited commit" means `<F>` or `<C>`. Verify: `grep -n
  "a finding stops" docs/development.md` finds nothing; `mise exec -- node --test
  tests/docs.test.mjs` passes.
- [x] 2.3 `docs/review-gates.md`: the release row of the table (line 22), the audit section
  (lines 92-114) and "Taking it to another project" step 4, as principles: level by new names the
  shipped code at the last full audit does not use, environment and no record; a wider narrowed audit that
  reads whole rows of every source a changed file handles; only blocker and should-fix stop; a
  lighter review for audit fixes; the record names the read and the re-checked commit; heavier
  path on a mechanical doubt, ask below a stated threshold on a lighter judgment (no number here). Verify: `grep
  -n "minor or major\|stop the release\|stops the release\|unfixed finding" docs/review-gates.md`
  finds only the new wording; no Ominous command or path added.

## 3. Project rules

- [x] 3.1 `openspec/config.yaml`, `rules.tasks`, the Review rule, edited through the `openspec`
  skill: an audit-fix change (as the `ominous-release` skill defines it) has as Review the
  auditor's re-check of its diff, plus a code review when a fix changes logic, instead of one code
  review and one security review. Verify: `openspec instructions tasks --change
  lighter-audit-fixes --json | jq -r '.rules[]?'` shows the new wording; `openspec validate --all`
  passes.
- [x] 3.2 `CLAUDE.md`, "Reviews at three levels": the audit's level follows the skill's decision
  (no "full by default"), only blocker and should-fix stop a release, audit fixes take the lighter
  path, mechanical doubts go heavier and lighter judgments are asked below 0.80. Verify: the bullet
  points to the skill for the details; `grep -n "full by default" CLAUDE.md` finds nothing.
- [x] 3.3 `CLAUDE.local.md` (outside git): plan review for an audit-fix change only when a fix
  has a design choice, and then of that choice only; its Review is the auditor's re-check in its
  own pane, plus `diff-review` when a fix changes logic, no `security-review` beside the auditor;
  the private backlog for nits and when to revisit it (a second contributor). Verify: the plan
  review and Review paragraphs name the exception.

## 4. Consistency

- [x] 4.1 Read the six places side by side (skill, `docs/development.md`, `docs/review-gates.md`,
  `openspec/config.yaml`, `CLAUDE.md`, `CLAUDE.local.md`) for the same level order, the same
  stop rule, the same record forms, and 0.80 in all but `docs/review-gates.md` (principle only). Verify: `grep -rn "minor or major\|finding
  stops\|not fixed stops\|unfixed finding\|full by default\|start again" .claude/skills/ominous-release
  docs CLAUDE.md openspec/config.yaml` finds only new wording; `mise exec -- tests/run.sh --unit`
  passes; `git diff --stat` touches only the files of proposal.md, "Impact".

## 5. Review

- [x] 5.1 Code and security review of this change's diff (`git diff` plus untracked files), read
  against the proposal and the design, the "Security" section of `docs/development.md`, and the
  archived audit-fix changes (`fix-release-findings`, `fix-0-3-1-review-findings`,
  `bound-calendars-child`). The points to check: no path reaches narrowed or skipped for a release
  with no valid record, a changed environment or a new name (the lookups at the base); the record's
  two shas give the right base and the right gate-1 commit; the audit-fix path cannot carry other
  work; every place says the same thing.
  - Two Cursor reviewers start together in herdr, `diff-review` and `security-review`, each in
    its own pane, with their re-check rounds. A blocker, or a fix that rewrites a large part,
    gets a fresh full round. No other code review of the same diff.
  - Fix what holds, and take decisions to the user.

  Verify: neither verdict leaves a should-fix or a blocker; `mise exec -- tests/run.sh --unit`
  passes after the fixes.

## Workflow follow-up

- Archive the change. No CHANGELOG entry: nothing a user sees changes.
- Commit when the user asks. Next: 0.5.0 item 2, OmaCal quiet events (issue #1).
