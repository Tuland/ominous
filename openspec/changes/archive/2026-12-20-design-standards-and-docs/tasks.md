# Tasks

## 1. Move the contributor docs

- [x] 1.1 Move the files with `git mv`:
  - `docs/development.md` to `docs/contributing/development.md`;
  - `docs/review-gates.md` to `docs/contributing/review-gates.md`.

  Fix the relative links inside them (`../` becomes `../../`). Verify: `git status` shows two
  renames.
- [x] 1.2 Cut the "Security" section of `docs/contributing/development.md` into
  `docs/contributing/security.md`, word for word, as its own page with the headings one level
  up (`### APIs not allowed` becomes `## APIs not allowed`). Leave a two-line pointer in
  `development.md`. Verify: `git diff -M --color-moved` shows the section as moved lines only,
  apart from the heading levels and the pointer.
- [x] 1.3 Update every reference to the old paths:
  - `README.md`: the docs list gets Development, Security and Review gates;
  - `CLAUDE.md`;
  - `openspec/config.yaml`, including its `context`. The context says `CLAUDE.md` has the
    layout and the checks; it now names `docs/contributing/development.md` for those and
    `security.md` for the map;
  - `.claude/skills/ominous-release/SKILL.md`;
  - the comments in `Logic.js`, `tools/setup-dev.sh` and `tests/style.test.mjs`;
  - in `tests/style.test.mjs`, the APIs test reads `docs/contributing/security.md`, splits on
    `## APIs not allowed`, and names the new path in its failure message;
  - in `tests/style.test.mjs`, the component test reads `docs/contributing/development.md`
    (task 2.1 drops `CLAUDE.md` from it);
  - in `tests/packaging.test.mjs`, the plugin-ID check also reads the pages in
    `docs/contributing/`, so the ID written there stays checked.

  What named "the Security section of `docs/development.md`" now names
  `docs/contributing/security.md`. For `CLAUDE.md` and `openspec/config.yaml` the scope stays
  the same. For the narrowed-audit trigger the scope changes, in task 2.5. Verify: `git grep -n
  "docs/development.md\|docs/review-gates.md" -- README.md CLAUDE.md openspec/config.yaml
  .claude/skills Logic.js tools tests docs` finds nothing.
- [x] 1.4 Extend `tests/docs.test.mjs` to `docs/contributing/`:
  - the README links every page there;
  - each page's local links resolve from the page's own folder (`docs/` for the user pages,
    `docs/contributing/` for the others), and so do its pictures;
  - the glossary's list of user pages becomes the top of `docs/` only, dropping its two
    exclusions by name.

  Verify: `mise exec -- tests/run.sh --unit` passes. Break one link in `security.md` and see
  the link test fail, then restore it.

## 2. One home per rule

Follow the table "Where each rule lives" in design.md, one row per task. Before removing a
copy, look up each of its sentences in the home. A sentence the home lacks moves there word for
word. One that does not fit the home's reader is noted for the user in 5.2. A sentence whose
home is a one-line rule `CLAUDE.md` keeps on purpose (the plugin ID, `preview.png`'s origin)
does not move. The rules' texts do not change, except the two rule changes in the proposal.

- [x] 2.1 **Layout and Architecture rows.**
  - `development.md` Layout takes every detail of `CLAUDE.md` Layout that it lacks.
  - The architecture rules go to the Design section, word for word. Task 3.1 writes the rest
    of the section; until then, a heading with these rules.
  - `CLAUDE.md` Layout becomes two pointers: Layout for the paths, Design for the architecture
    rules. It keeps the agent-only notes: the shell's plugin folder is read only, and
    `Commons.Color`.
  - The component test in `tests/style.test.mjs` checks `development.md` only.

  Verify: unit tests pass. Remove one component name from `development.md` and see the test
  fail, then restore it.
- [x] 2.2 **Checks row.** `development.md` Checks gains every command `CLAUDE.md` "Checking a
  change" lists that Checks lacks: `omarchy restart shell`, `tools/shoot-panel.sh`, and the
  development IPC commands (`test`, `preview`, `shell hide`, `status`, `hold`).
  - Checks keeps what the live checks do to the session (the card grabs the keyboard, for how
    long, with `--refresh`).
  - `CLAUDE.md` "Checking a change" keeps the agent's rules: the `mise exec` prefix; say so
    before a live check or before holding alerts; never inject keys unless the card is open;
    check `holdSeconds` afterwards; shoot tools instead of a raw screenshot. It points to
    Checks for the commands and their effects.

  Verify: every command `CLAUDE.md` listed before is in `development.md` Checks (compare with
  `git show HEAD:CLAUDE.md`).
- [x] 2.3 **Code style and Settings rows.** The two `CLAUDE.md` bullets become pointers. The
  Settings pointer keeps "the cases listed there go to the user before a change is written".
  Verify: no condition, number or list of either rule is left in `CLAUDE.md`.
- [x] 2.4 **Review levels and Review task rows.**
  - The `security.md` table of the three levels stays. Its release row keeps only when, what
    and where, and names the skill for the level.
  - The `CLAUDE.md` "Reviews at three levels" bullet becomes a pointer to `security.md`,
    `openspec/config.yaml` and the `ominous-release` skill.
  - `review-gates.md` changes only where it holds an Ominous-specific value (none expected
    beyond paths).

  Verify: reading `CLAUDE.md` alone, an agent finds where each level is defined.
- [x] 2.5 **Audit, lighter path and release rows.**
  - The full audit method moves from `security.md` ("Auditing before a release") into
    `ominous-release` step 2.5, word for word, replacing the skill's pointer to it.
  - Any other sentence of that section the skill lacks moves the same way. "Auditing before a
    release" in `security.md` becomes a pointer naming the three levels.
  - The audit conditions written in the map's own text move the same way, or become pointers:
    the release row's conditions, and the sentences above the file-to-source table on what a
    narrowed audit reads and on a touched file with no line. Afterwards the map says sources,
    uses, rules and tests, and which sources each shipped file handles.
  - The audit-fix and lighter-path sentences of `openspec/config.yaml` and `CLAUDE.md` become
    pointers to the skill.
  - `development.md` Releasing becomes a pointer of a few lines.
  - The skill's narrowed condition names `docs/contributing/security.md` (the map, the
    file-to-source table, the APIs not allowed) in place of the Security section.
  - Beside the condition, one sentence with its reason: an edit to the audit procedure alone
    does not force a narrowed audit; the change's Review covers it, and the next release
    applies the skill as it stands. This follows design.md, "The narrowed-audit trigger names
    `security.md`".
  - `security.md` keeps no "this section" wording for the trigger.

  Verify:
  - `git grep -n "0.80" -- CLAUDE.md openspec/config.yaml .claude/skills docs` finds only the
    skill.
  - Every sentence of the removed "Auditing before a release" and "Releasing" text, and of the
    map's audit sentences, is in the skill or is a sentence the preamble keeps in `CLAUDE.md`.
    Check them one by one against `git show HEAD:docs/development.md`.
- [x] 2.6 **After-archive row.** `CLAUDE.md` keeps "after archiving a change" and tells the
  agent to read the section "When a release is worth it" in the skill's file, not to invoke
  the whole skill (design.md, "Token budget"). Verify: the bullet holds no rule of its own,
  and it names the file and the section.
- [x] 2.7 **Drawing row.** `development.md` "Drawing the shipped characters" becomes an
  overview: the script, the grids, the sheet and storyboard files, the three commands, a
  pointer to `ominous-theme`, and no numbers. Its sentences that the skill and the schemas lack
  move to the skill. Verify: the unit tests pass, including the skills' "names only files that
  exist" check.

## 3. The Design section and the skill

- [x] 3.1 Write the rest of the "Design" section of `docs/contributing/development.md` as
  design.md describes it, including "Grading a copy". Keep the architecture sentences moved in 2.1 word for word, and use
  the terms of `docs/glossary.md` where they apply. Verify: one example from the code for each
  strong rule, as design.md lists them (`TIMING_MAX_SECONDS`, `NOTICES` and its test,
  `isPlainObject`); "Grading a copy" points to the lighter-path threshold and does not write
  its number; nothing restated from another section.
- [x] 3.2 Write `.claude/skills/ominous-design/SKILL.md`:
  - frontmatter with a `name` and a `description` that says when to use it;
  - the steps, the techniques and the precedent from design.md;
  - a pointer to the Design section for every rule, with no rule restated.

  Add `ominous-design` to the "exist" list of `tests/docs.test.mjs`. Verify:
  - unit tests pass, including "names only files that exist";
  - SKILL.md has at most 100 lines (`wc -l`);
  - the text of its `description` (without the `description:` key) is under 250 characters.

## 4. The new rule and its test

- [x] 4.1 In `openspec/config.yaml` `rules.tasks`, the Review reads the Design section beside
  `security.md`, graded as the Design section says, and notes the outcome of every Design
  finding (design.md, "The Review reads Design"). The pointer names the section and its
  grading heading and restates neither (design.md, "Token budget"). In `CLAUDE.md`, add the
  Design section to the files that hold project rules. Verify:
  - `openspec instructions tasks --change design-standards-and-docs --json` shows the new
    wording;
  - the `rules:` block, measured up to the commented examples, is no longer than before:
    `sed -n '/^rules:/,/^# Project context/p'` on
    `git show HEAD:openspec/config.yaml` and on the file, each piped to `wc -c`.
- [x] 4.2 Add the one-home test to `tests/docs.test.mjs`:
  - a table of anchors, each with its home: the only contributor file that may contain it;
  - each anchor is present in its home and absent from every other contributor file;
  - the contributor files are read from disk: the pages in `docs/contributing/`, `CLAUDE.md`,
    `openspec/config.yaml`, and every file under `.claude/skills/ominous-*/`;
  - one anchor per table row that has a distinctive phrase, as design.md describes.

  Verify: it passes. For each anchor, copy it into a second contributor file and see the test
  fail, then restore. Delete it from its home and see the test fail, then restore.

## 5. Check and Review

- [x] 5.1 Measure `CLAUDE.md` in lines and characters against `git show HEAD:CLAUDE.md`, before
  anything of this change is committed, and report both numbers to the user. Verify: both are
  lower, and the characters removed from `CLAUDE.md` outnumber the characters of the
  `ominous-design` description (the net load of design.md, "Token budget").
- [x] 5.2 Run `mise exec -- tests/run.sh --unit`; no QML changes, so no live run. List for the
  user any sentence noted in group 2 that did not fit its home. Verify: unit, art check and lint
  all pass, and the list is shown (or "none").
- [x] 5.3 Code and security review of this change's diff (`git diff -M --color-moved` plus
  untracked files). Read it against the proposal and the design, against
  `docs/contributing/security.md`, and against the Design section with its grading. Points to
  check:
  - for every row of "Where each rule lives": its home before and after, with the same words,
    and every other place a pointer that repeats no condition, number, list or command;
  - no rule's meaning changed, except the two rule changes in the proposal: the Review reads
    Design, and the narrowed-audit trigger names `security.md`, worded as design.md decides;
  - every old path updated, outside the archive;
  - the tests still guard what they guarded;
  - the new rule worded as design.md says.

  How it runs:
  - Two Cursor reviewers start together in herdr, `diff-review` and `security-review`, each in
    its own pane, with their re-check rounds. A blocker, or a fix that rewrites a large part,
    gets a fresh full round. No other code review of the same diff.
  - Fix what holds, and take decisions to the user.
  - Note the outcome of every Design finding here: fixed, closed by an argued exception, or
    decided by the user.

  Outcome (2026-12-20). `security-review`: no blocker or should-fix; two nits fixed (the
  narrowed trigger lists all of `security.md`; the full path in `CLAUDE.md`), resolved on
  re-check. `diff-review`: five should-fix and six nits; re-check: every should-fix resolved.
  Design findings:
  - Settings pointer repeating the rule's topic, `ominous-design` restating Design rules, the
    `config.yaml` context restating the architecture: fixed (pointers).
  - "full, narrowed or skipped" in `security.md`: closed by an argued exception (design.md,
    "Where each rule lives", the audit row: "a pointer naming the three levels"); the reviewer
    accepted it.
  - "where the code changed" in the release skill: not a copy, the skill's own words before the
    change; the reviewer accepted it.
  - Missing anchors for Architecture and the three review levels: fixed, each proven by two
    deliberate breaks.
  Watcher: one hit (a python script running `git show` and reading files), checked by hand as a
  read; no other command beyond reading.
