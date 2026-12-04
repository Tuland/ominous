# Tasks

## 1. Release skill

- [x] 1.1 `.claude/skills/ominous-release/SKILL.md`, step 1, in the order of design decision 4: `git fetch origin`; on `main` equal to `origin/main`; a working branch merged into local `main` with the user's confirmation per git step; the existing checks kept (clean tree, no active OpenSpec change, `mise exec -- tests/run.sh --unit`); stop while a [Verify] request is open for another commit (open issues by the user on `omacom/omarchy-plugin-marketplace` naming Ominous, commit SHA read from each body; ask the user on any doubt). Verify: reading step 1 finds each of these items, in this order
- [x] 1.2 Same file, step 2.5 item 2: the audit decision of design decision 1 (base = newest ancestor tag with `Audit: full`; full / narrowed / skipped, in order), replacing "Never skip it"; the full procedure stays as it is; item 1 (when the release code review may be skipped) is kept unchanged. Verify: `sed -n '/## 2.5/,/## 3/p' .claude/skills/ominous-release/SKILL.md | grep -n -i -E 'recent|same day|[0-9]+ days|week'` prints nothing, and the step lists the three levels in order
- [x] 1.3 Same file, steps 3 to 5, as design decision 3: the Release commit without a tag; the user pushes `main`; gate 1 (`tests` workflow green), gate 2 (reread the clone's `validate-plugin-update.yml`, then the user runs `validate-plugin-update.mjs`, or `validate-submission.mjs` only for a new listing, and `security-baseline.mjs`: both exit 0, no failure, no compatibility warning); `git diff <audited commit>..HEAD` touches only `CHANGELOG.md`, the `version` line of `manifest.json` and `preview.png` from `tools/make-preview.sh`, else back to step 2.5; `git tag -a` with the record of decision 2; the user's tag push; GitHub release on consent; [Verify] issue. The forbidden refspec push is described in words. Kept: `tests/run.sh --restart --refresh` before the Release commit, theme-check and preview when the card's look changed. Verify: `grep -n 'git push' .claude/skills/ominous-release/SKILL.md` shows only `git push origin main` and `git push origin vX.Y.Z`; the tag step comes after both gates and the diff check
- [x] 1.4 Same file, step 5: reply to a maintainer's review within seven days; a request a maintainer closed is not reopened by the author: a fresh [Verify] issue, linked from the old one. Verify: both rules are in step 5

## 2. Project rules and docs

- [x] 2.1 `docs/development.md`: the "Before every release" row of the three-level table, "Auditing before a release" (the full procedure, plus the decision of design decision 1 and the tag record) and "Releasing" (step 2 points to the decision; steps 4 and 5 in the order of decision 3). Verify: reading the three places finds the same three levels in the same order, and "Releasing" names the tag after both gates
- [x] 2.2 `docs/review-gates.md`: the diagram (line ~13), the table row "Before every release", "The release gets its own review and audit" and "Taking it to another project" step 4: the release audit follows the decision of design decision 1 in its order (full for a minor or major, no record, or a changed environment; otherwise narrowed when the shipped code changed beyond comments; otherwise skipped), never on elapsed time; written as a principle, no Ominous commands. Verify: `grep -n -i 'whole code' docs/review-gates.md` shows each hit qualified by the levels, and no command of this repo appears in the new text
- [x] 2.3 `CLAUDE.md`: "Reviews at three levels" says the release audit follows the skill's decision (full by default); a new rule after "Every change goes through OpenSpec" with the kinds of design decision 5 by path, the definition of a project rule, the examples and counter-examples, and "a mixed diff opens a change"; `openspec/config.yaml` context gets one sentence pointing to that rule. Verify: `openspec instructions proposal --change review-and-release-rules --json` shows the new context sentence, and `mise exec -- node --test tests/style.test.mjs tests/docs.test.mjs` passes

## 3. Parked audit nits

- [x] 3.1 `tests/style.test.mjs` and `docs/development.md` "APIs not allowed": add `Function(`; the regex puts `\b` before every name; the test asserts `new Function("x")` matches and `isFunction(` and `function(` do not. Verify: `mise exec -- node --test tests/style.test.mjs` passes and includes those assertions
- [x] 3.2 `tests/style.test.mjs`: every `Text` in `Alert.qml` whose `text` reads `root.title`, `root.location` or `root.calendar` has `clip: true` in its block, with a fixed bad block in the test that fails the check; the map row "Long text from a calendar" in `docs/development.md` names clip on those items and cites this test. Verify: the style tests pass, and the row cites `tests/style.test.mjs`
- [x] 3.3 `tests/style.test.mjs`: a log line in `Service.qml` that names `eventId` wraps it in `Logic.quoted(`, with a fixed bad line in the test that fails the check. Verify: the style tests pass and include it
- [x] 3.4 `docs/usage.md` (~33, ~36), `docs/development.md` (~150, ~188) and the `GROUP_SECONDS` comment in `Logic.js` (~103): the bound is one card per minute of start times, not of wall clock. Verify: `grep -n -E 'card (a|per) minute' docs/*.md Logic.js` shows only the new wording; `CHANGELOG.md` released entries and the spec scenario are left as they are
- [x] 3.5 `mise exec -- tests/run.sh --unit` passes

## 4. Review

- [x] 4.1 Code review and security review of this change's diff, in a context separate from the author's: two Cursor reviewers started together in herdr, `diff-review` (code review) and `security-review` (security brief, with the narrowed and skipped audit levels read against the threat model in `docs/development.md`, "Security"), each in its own pane, with their re-check rounds until no should-fix is left. Fix the findings inside the change; decisions go to the user

## Workflow follow-up

- Archive, then commit on `releases/0.4.0` when the user asks. No CHANGELOG entry: nothing a user sees changes.
- The first release under the new skill is 0.4.0 (a minor): its audit is full and its tag carries the first environment record.
