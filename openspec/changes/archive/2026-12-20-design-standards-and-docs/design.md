# Design

## Context

See proposal.md, "Why". The facts that shape the approach:

- Tests read some contributor docs and follow their paths:
  - `tests/style.test.mjs` reads the APIs list in the "Security" section of
    `docs/development.md`;
  - it also checks that every component is named in both `docs/development.md` and `CLAUDE.md`,
    which makes that list a copy kept on purpose;
  - `tests/docs.test.mjs` reads only the files at the top of `docs/`, for the README links, the
    local links and the pictures, and leaves `development.md` and `review-gates.md` out of the
    glossary check by name;
  - its "ominous skills" test lists the skills that must exist and checks the paths each one
    names.
- Some files hold project rules, as `CLAUDE.md` defines them:
  - `CLAUDE.md`;
  - `openspec/config.yaml`;
  - the `ominous-release` skill;
  - the "Security" section of `docs/development.md`.

  A narrowed audit runs when that section changes (`ominous-release`, step 2.5).
- The full audit method is written only in `docs/development.md`, "Auditing before a release".
  The skill points to it ("as `docs/development.md` describes under Security").
- `review-gates.md` was written to be copied to another project. It describes the review setup
  without depending on Ominous.

## Goals / Non-Goals

**Goals:**

- A person reads `docs/contributing/development.md` in a sitting. It keeps what a contributor
  needs and points to the rest. The security map stays complete in `security.md`, read by
  section as reference.
- Every rule listed under "Where each rule lives" has one home. Every other place that mentions
  it is a pointer.
- Moving a rule leaves its meaning unchanged. A reviewer can check each table row as "home
  before, home after, same words".

**Non-Goals:**

- The user docs (`README.md` beyond its docs list, and the pages at the top of `docs/`).
- New or changed rules, except the two the proposal names: the Review reads the Design section,
  and the narrowed-audit trigger names `security.md`.
  The release-order fix ([Verify] before the tag) stays in change C.
- Rules that already have one home and a one-line form in `CLAUDE.md` because they bind every
  session: theme art originality, the plugin ID, the OpenSpec exemption, `preview.png`'s
  origin. These are left as they are.
- The personal review workflow, which is not versioned. Its brief is adjusted outside this
  change.

## Decisions

### `docs/contributing/`, not a root `CONTRIBUTING.md`

The pages at the top of `docs/` are for users. The ones in `docs/contributing/` are for people
working on Ominous. With that split, the tests separate them by folder instead of by a list of
names: the glossary's list of user pages drops its two exclusions. Three alternatives were
considered:

- A root `CONTRIBUTING.md`, which GitHub links from issues. It would hold only one of the three
  files, so the guide, the reference and the explanation would sit in two places.
- Keeping `docs/` flat, which leaves the readers mixed.
- `docs/dev/`, which is shorter but says less than "contributing".

### `security.md` takes the "Security" section whole, minus the audit procedure

The map, the file-to-source table, the browser notes and the APIs not allowed move unchanged,
except for the audit conditions written in them. Those are the release row of the levels table,
and the sentences above the file-to-source table on what a narrowed audit reads and on a
touched file with no line. They move to the skill, the home of the audit rules, or become
pointers. Otherwise an edit to them in `security.md` would trigger a narrowed audit while the
same rule in the skill would not. The table of the three levels stays, with its release row
reduced to "when, what, where". The map keeps sources, uses, rules and tests, and the sources
each shipped file handles. `development.md` keeps a two-line pointer. Every rule that names "the Security section of `docs/development.md`" names
`docs/contributing/security.md` instead: the project-rule files in `CLAUDE.md`, the Review
rule in `openspec/config.yaml`, and the narrowed-audit trigger in the skill. The first two keep
their scope, since what they read (the map, the APIs not allowed) is all in `security.md`. The
trigger's scope changes on purpose, as the next section explains. `security.md` no longer says
"this section" for the trigger; that wording lives only in the skill.

### The narrowed-audit trigger names `security.md`

Today a release audit is at least narrowed when the Security section changed. That section
holds the map and the audit procedure together. The trigger came in with `de53ecc` as a proxy
for "the map changed" (the wording `docs/review-gates.md` uses), and no release tag has used it
yet: `git tag --contains de53ecc` prints nothing. After the move, the trigger is `security.md`:
the map, the file-to-source table and the APIs not allowed. An edit to the audit procedure
alone no longer forces a narrowed audit. The skill says so in one sentence beside the trigger,
with the reason.

The reason: a narrowed audit reads the diff and the map rows tied to it (the sources of the
touched shipped files, the rows held by a touched check, the rows the map's diff touches). An
edit to the procedure alone ties no row, so the audit it forced would have almost nothing to
read. Two things already cover such an edit: the Review of the change that makes it, which
reads the map and the threat model; and the next release, which applies the skill as it stands.
An edit that touches only the skill already triggers nothing today (`9518b02`).

Three alternatives were weighed (a separate reviewer, 0.88):

- **Add the release skill to the trigger.** A weakened procedure could never coincide with a
  skipped audit. But it forces audits with no map row to read, and it would also fire on
  unrelated edits to the skill (the marketplace steps, the changelog).
- **Trigger on step 2.5 of the skill only.** More precise, but the mechanical check becomes
  "which heading changed". The audit would still have no rows to read.
- **Keep the procedure in `security.md`.** The trigger stays literal, but the audit rules would
  have two homes again.

### Where each rule lives

A **pointer** names the home (file and section) and, in a few words, what the rule is about and
who acts on it ("goes to the user"). It repeats no condition, number, list or command of the
rule.

| Rule or content | Written today in | Home after | The others become |
|---|---|---|---|
| Layout: each path and what it is, the components | `development.md` Layout; `CLAUDE.md` Layout | `development.md` Layout. Every detail of `CLAUDE.md` Layout that it lacks moves there word for word (for instance who writes each state file, the poll and check intervals, what `command()` shares) | `CLAUDE.md`: a pointer to Layout for the paths and to Design for the architecture, plus the notes only an agent needs (the shell's plugin folder is read only; `Commons.Color`) |
| Architecture: decisions in `Logic.js` with a unit test, QML as glue, components with properties in and signals out that never reach into their user | `CLAUDE.md` Layout; `development.md` Layout (`Logic.js` and `components/` rows) | `development.md` Design | The Layout rows say what the path is; `CLAUDE.md` points |
| Checks: the commands and what each does | `development.md` Checks; `CLAUDE.md` "Checking a change" | `development.md` Checks, gaining every command only `CLAUDE.md` lists (`omarchy restart shell`, `tools/shoot-panel.sh`, `test`, `preview`, `shell hide`, `status`, `hold`), and keeping what the live checks do to the session | `CLAUDE.md` keeps the agent's rules for live checks (the `mise exec` prefix, say so before holding alerts, never inject keys unless the card is open, check `holdSeconds` afterwards, shoot tools instead of a raw screenshot) and points to Checks |
| Code style | `development.md` Code style; `CLAUDE.md` Rules | `development.md` Code style | `CLAUDE.md`: a pointer naming the checks that enforce it |
| Settings: what the agenda decides, panel keys and file-only keys, the cases that go to the user | `development.md` Settings; `CLAUDE.md` Rules | `development.md` Settings | `CLAUDE.md`: a pointer ("the cases listed there go to the user before a change is written") |
| The three review levels | `development.md` Security; `review-gates.md`; `CLAUDE.md` Rules; `openspec/config.yaml`; `ominous-release` | `security.md` table for Ominous (when, what, where it is triggered); `review-gates.md` for the reasons and the general pattern | `CLAUDE.md`: a pointer. `config.yaml` and the skill keep only their own part (next rows) |
| The change's Review task | `openspec/config.yaml` `rules.tasks`; `CLAUDE.md` Rules; `review-gates.md` (why) | `openspec/config.yaml` | `CLAUDE.md`: a pointer; `review-gates.md` keeps the why |
| Audit level, record, environment, full audit method, what stops a release, the audit-fix change | `development.md` "Auditing before a release", the levels table's release row, the sentences above the file-to-source table; `ominous-release` 2.5 and 4; `CLAUDE.md` Rules; `config.yaml` (audit-fix Review); `review-gates.md` (general form) | `ominous-release` skill. The full audit method moves there from `development.md` word for word | `security.md`: a pointer naming the three levels; `CLAUDE.md` and `config.yaml`: a pointer; `review-gates.md` keeps the general pattern (next section) |
| The lighter-path judgment (a confidence from 0 to 1, the 0.80 threshold, a cited reason) | `CLAUDE.md` Rules; `config.yaml`; `development.md`; `ominous-release` | `ominous-release` "When to ask the user" | All others point |
| Release steps, SemVer classes, the gates, the marketplace | `development.md` Releasing; `ominous-release` | `ominous-release` | `development.md` Releasing: a pointer of a few lines |
| After an archive: changelog items and whether to release | `CLAUDE.md` Rules; `ominous-release` "When a release is worth it" | `ominous-release` | `CLAUDE.md` keeps when it applies ("after archiving a change") and points |
| Drawing: references, film counts, showcase, storyboard standards, grid contract | `development.md` "Drawing the shipped characters"; `ominous-theme`; `tools/art/*.schema.json` | `ominous-theme` and the schemas, as today | `development.md`: an overview of the pipeline (script, grids, sheet and storyboard files, the three commands) and a pointer; no numbers |

When a copy is removed, each of its sentences is first looked up in the home. A sentence the
home lacks moves there word for word. If it does not fit the home's reader, it is listed in the
Review task for the user to decide. It is never dropped silently. A sentence whose home is a
one-line rule `CLAUDE.md` keeps on purpose (see Non-Goals: the plugin ID, `preview.png`'s
origin) does not move into a skill.

### `review-gates.md` stays a general description

The file is meant to be copied to another project. If it pointed to Ominous's skill for the
audit decision, it could no longer be copied. It keeps the reasons and the general pattern of
each level, with no Ominous value in it: no threshold number, path, command or names list. A
change to the pattern is a change to its reasons too, so editing it in both places is expected.
Only its paths change here. If it holds an Ominous-specific value, that value is replaced by
words ("a stated threshold" already is).

### The Design section

The section is for people and reads in a few minutes. It has no fixed line cap, since the
architecture rules move into it word for word. Only the strong rules get an example from the
code, one each: `TIMING_MAX_SECONDS`, the timing range read by the config and payload checks
(one rule in one place); `NOTICES` and its test (an invariant test); `isPlainObject`, which
replaced ten copies of a check on untrusted input (new structure with a named reason). Its
content:

- **Strong rules**, which the Review grades as should-fix:
  - one rule in one place: a list, limit or decision written once, with the others reading it.
    A diff that adds a copy of a rule is graded as "Grading a copy" below says;
  - every list that must agree with another has an invariant test, proven by a deliberate break;
  - new structure (a table, a helper, a fixture, a file) only with a named reason: a bug, a
    rule already copied for the third time, a planned change it makes easier, or a check of
    untrusted input.
- **Free**: small tidyings in the code a change touches (dead code, a wrong comment, a name, a
  named constant), each as its own task.
- **Signals**, which the Review grades as a nit:
  - one new key, command, notice kind or character needs edits in many files;
  - a silent fallback;
  - QML that decides;
  - a function far above the file's usual size;
- **Avoid**: abstraction without a concrete duplication (a class, an engine, a schema-driven
  checker), and making a check stricter as a "tidying", which changes behavior.
- **Exception**: argued in the change's `design.md`, which closes the finding.
- **Architecture**: the rules of the table's "Architecture" row.
- **Docs**: one declared reader per file; a rule in one file, pointers elsewhere.

### Grading a copy

Decided by the user on 2026-12-19, after a separate reviewer weighed eight options (confidence
0.84). The Design section states it for the Review:

- **Only copies the diff adds count.** A copy in code the diff does not touch is at most a nit.
- **Same rule** means the same decision with the same policy: the same inputs give the same
  outputs. A second place that applies such a rule without reading its home is a should-fix.
  The usual fix is cheap: a named constant, a shared helper, or a pointer in docs.
- **Not a copy:**
  - a different policy over the same bound (the config check and the payload check). The
    policies are not copies of each other, but the bound itself is shared: a literal bound
    written in both is a copy;
  - an expected value written in a test;
  - another language that cannot read the home: it points to the home, and when the two
    values must agree, an invariant test ties them;
  - a one-line form in `CLAUDE.md` with a pointer to the full rule;
  - a spec or a user page stating a public number;
  - the same number with another meaning (80 calendars, 80 caption characters);
  - an exception argued in the change's `design.md`.
- **Where the user decides:**
  - When merging two places could change behavior, the reviewer asks the user and cites both
    places. Making a lenient check stricter is a behavior change.
  - A lighter grade (a nit, or no finding) for a place that looks like a copy comes with a
    confidence from 0 to 1 and a cited file and line. Below the threshold of the project's
    lighter-path judgment, or with no citation, it goes to the user. The Design section points
    to that judgment's home (`ominous-release`, "When to ask the user") and does not repeat
    its number.
  - When the reviewer doubts whether two places share one policy, it grades should-fix without
    asking: the heavier path.

The third copy is no longer a grading threshold. It stays where change A put it: one of the
named reasons that justify new structure (a table, a helper) when existing copies are merged.

**Record.** The Review task of each change notes the outcome of every Design finding: fixed,
closed by an argued exception, or decided by the user. The archived changes are then the record
read when the rule is revised; no new file is needed.

### The `ominous-design` skill

The skill is for agents and points to the Design section for every rule. Its content:

- **When to use it**: proposing, designing or applying a change that adds a key, command,
  notice kind, character, list, table or helper, or that refactors; writing contributor docs;
  answering a Review finding that cites Design.
- **Steps**:
  1. Find every copy of the rule: `git grep` for its literal and its name.
  2. Write characterization tests before a refactor: today's outputs as literals, left
     untouched until the end.
  3. Decide between a tidying and new structure, and write the reason in `design.md`.
  4. Add the invariant test and prove it: break the list, see the test fail, restore it.
  5. Put docs in one home and point from the other places.
- **Techniques learned in change A**:
  - a lookup keyed by untrusted input uses own keys only, and checks that the key is a string
    first;
  - a map built from outside names uses `Object.create(null)`;
  - share only the bound between callers that read a value differently;
  - share a helper only where the checks are already identical;
  - checks with different policies keep their own reporting and share only the predicates;
  - Logic.js arrays come from another realm in the tests (spread them before `deepEqual`).
- **Precedent**: the archived change `2026-12-19-rules-in-one-place`, design, as an example.

The techniques are how to apply the rules safely; they are not Design rules, and the Review
does not grade them. Their home is the skill. What they protect for untrusted input stays
stated as a guarantee in the map rows of `security.md` (for instance "never a name every object
has", "an object without a prototype"), which the security review reads.

`tests/docs.test.mjs` adds it to the skills that must exist. Its paths pass the
"names only files that exist" check.

### The Review reads Design

`rules.tasks` in `openspec/config.yaml` adds the Design section to what the Review reads, graded
as the section says (strong rules, "Grading a copy", signals, exceptions). It also asks the
Review to note the outcome of every Design finding (the record above).
The grading itself lives in the Design section; `rules.tasks` points to it. `CLAUDE.md` adds the Design
section to the files that hold project rules. The rule may be revised after a few changes if
it costs more than it finds (user's note, 2026-12-19).

### A test that each rule has one home

`tests/docs.test.mjs` gets a table of anchors. An anchor is a distinctive phrase from a rule's
conditions, with its home: the only contributor file that may contain it. The test checks both
directions: the anchor is present in its home, and absent from every other contributor file.
The contributor files are read from disk: the pages in `docs/contributing/`, `CLAUDE.md`,
`openspec/config.yaml`, and every file under `.claude/skills/ominous-*/`. The anchors are
picked during apply from the rows above, one per row that has a distinctive phrase.
Candidates:

- `0.80` (the lighter-path judgment);
- `Audit: full at` (the record);
- `approximates what they want` (Settings);
- `validate-plugin-update.mjs` (release gates);
- `relaxed 1; tense 3` (film counts; a short phrase such as `tense 3` also matches a command
  example in `inspect.md`);
- `` `Globals:` `` (Code style).

An anchor is a phrase of several words or a number in context, never a rule's name, which
pointers may use. Each anchor is proven by two deliberate breaks: a copy in a second file, and
removal from its home. The component test checks `development.md` only.

### Token budget

Context an agent loads costs tokens on every use. A rough measure (characters / 4) on
2026-12-19 gives about 8k tokens loaded in every session of this project. `CLAUDE.md` is 2.8k
of it; the rest is personal files and the skill descriptions. On demand, `ominous-release` is
about 5.9k. Four rules keep this change from adding net load to it (the new skill's
description is loaded in every session; `CLAUDE.md` shrinks by more):

- **`ominous-design` stays small**, because it will be used in many changes. SKILL.md has at
  most 100 lines (about 1.5k tokens), and its description stays under 250 characters,
  since descriptions are loaded in every session. It states no rule; the agent reads only the
  Design section it points to.
- **`CLAUDE.md` shrinks.** It is measured before and after, in lines and characters; the
  pointers replace copies, so it gets shorter.
- **The after-archive pointer reads a section, not the skill.** `CLAUDE.md` tells the agent to
  read "When a release is worth it" in the skill file, not to invoke the whole skill: about
  0.1k tokens instead of 5.9k, after every archive.
- **The Design pointer in `rules.tasks` stays short.** `openspec/config.yaml` is injected into
  every `openspec instructions` call, so `rules.tasks` names the Design section and its
  grading heading without restating them. Moving the audit-fix text out of it to the skill
  already shortens it.

Files outside this change are not touched for tokens here: the third-party and generated
skills (codixel, OpenSpec), the theme skill's `checks.md`, and the personal files.

## Risks / Trade-offs

- [A detail lost when a copy is removed] → The sentence lookup above. The Review compares each
  table row before and after, reading moves with `git diff -M --color-moved`.
- [A weakened audit procedure applies at the next release with no audit of the plugin on that
  text] → It is reviewed in its own change, against the map and the threat model, and the skill
  is a project-rule file. Decided by the user on 2026-12-19 (see "The narrowed-audit trigger
  names `security.md`").
- [Agents lose the commands `CLAUDE.md` loads automatically] → A one-line pointer to Checks.
  The agent's rules for live checks stay in `CLAUDE.md`.
- [A pointer names a section that is later renamed] → Pointers name a file and a section
  heading. The link test checks the files but not the headings. A heading rename is rare, and a
  `git grep` for the old heading finds every pointer.
- [The Design rule costs more Review time than it saves] → Strong rules only for should-fix,
  and the user's revision note.
- [Old links from outside the repository] → None known. The marketplace reads only the README
  and the manifest.

## Migration Plan

Moves first (`git mv`, then the path references, then the tests green), then the deduplication
row by row, then the new section, skill, rule and test. Rollback is `git revert` of the
change's commit: no state, config or shipped behavior is involved.
