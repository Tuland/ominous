# Proposal

## Why

Change `rules-in-one-place` removed rules written in several places from the code and checked
each list with an invariant test. The contributor docs still have the same smell. The three
review levels and the audit decision are written in about five places: `CLAUDE.md`,
`openspec/config.yaml`, `docs/development.md` ("Security", "Auditing before a release"),
`docs/review-gates.md` and the `ominous-release` skill. The release steps, the drawing pipeline,
the layout, the checks, the code style and the settings rule are written twice each. A change
to one of these rules has to find every copy, and a copy left behind contradicts the others.
`docs/development.md` also mixes readers: a contributor's guide (setup, layout, checks, style)
and reference or procedure written for agents and auditors (the security map, the audit
decision). At 446 lines it is too long to read through.

What change A taught (one rule in one place, an invariant test per list, structure only with a
named reason) is still not written down, so the next change could undo it. Changes B and C of
0.5.0 will edit the security map and the release steps. If the docs are reorganized first, B
and C write in the new layout and nothing is moved twice.

## What Changes

- **One declared reader per contributor file.**
  - `README.md` and the pages at the top of `docs/` are for users (unchanged here).
  - `docs/contributing/` is for people working on Ominous. `development.md` is the guide: setup,
    layout, checks, code style, design. `security.md` is the reference: the review levels in
    short, the security map, the APIs not allowed. `review-gates.md` explains why the review
    setup is built this way.
  - The `ominous-*` skills hold the detailed procedures for agents: the release and its audit,
    drawing, and design.
  - `CLAUDE.md` holds the agent's rules and an index, with pointers to these files instead of
    copies.
- **Move to `docs/contributing/`.** `docs/development.md` and `docs/review-gates.md` move
  there, and the "Security" section of `development.md` becomes `security.md`. Every
  reference moves with them: `README.md`, `CLAUDE.md`, `openspec/config.yaml`, the
  `ominous-release` skill, `tests/`, and comments in `Logic.js` and `tools/setup-dev.sh`.
  `tests/docs.test.mjs` checks the links in the new folder too.
- **Each rule lives in one place; the other places point to it.** A pointer names the home and
  what the rule is about, but repeats none of its conditions, numbers, lists or commands. Rules
  that only an agent applies, such as the audit decision and the release steps, have their home
  in the skill. People get a short summary and the reasons. Design has the full table.
- **The rule texts do not change.** Text is moved and copies are removed. When a copy holds a
  detail its home lacks, the detail moves into the home word for word. The review compares
  each rule before and after. The two rule changes below are the only exceptions.
- **New "Design" section** in `docs/contributing/development.md`, for people, read in a few
  minutes:
  - one rule in one place;
  - each list checked by an invariant test that a deliberate break makes fail;
  - new structure only with a named reason: a bug, a third copy, a planned change it makes
    easier, or a check of untrusted input;
  - small tidyings in the code a change touches are always welcome, as their own tasks;
  - the signals to watch, and an exception argued in the change's `design.md`.

  The architecture rules move here from `CLAUDE.md`: decisions in `Logic.js`, QML as glue,
  components with properties in and signals out.
- **New skill `ominous-design`** (`.claude/skills/ominous-design/`), for agents. It holds the
  steps and the pitfalls met in change A:
  - find a rule's copies;
  - write characterization tests before a refactor;
  - prove each invariant test with a deliberate break;
  - look up untrusted keys on own keys only, and check the key is a string first;
  - share only the bound between callers that read a value differently;
  - in the tests, Logic.js arrays come from another realm.

  These are techniques, not graded rules. The skill points to the Design section for the
  rules.
- **One new project rule.** The Review of every change reads the Design section beside the
  security reference (`openspec/config.yaml`, `rules.tasks`). It grades findings this way:
  - should-fix when the diff breaks a strong rule: a new list without its invariant test, a
    copy of a rule it adds instead of reading the rule's home, or new structure with no named
    reason;
  - a nit for a signal;
  - no finding when an exception is argued in `design.md`;
  - written exceptions for what is not a copy;
  - the user decides when merging could change behavior, or when a lighter grade has a
    confidence below the project's lighter-path threshold;
  - the Review notes each Design finding's outcome, so the archived changes become the record
    for revising the rule.

  Details are in design.md, "Grading a copy".

  `CLAUDE.md` lists the Design section among the places that hold project rules. This rule is
  open to revision if the reviews show it costs more than it finds.
- **A narrower trigger for the narrowed audit, on purpose.** Today a release audit is at least
  narrowed when "the Security section of `docs/development.md`" changed. That section holds
  both the map and the audit procedure. After this change the trigger is
  `docs/contributing/security.md`: the map, the file-to-source table and the APIs not allowed.
  An edit to the audit procedure alone, now in the `ominous-release` skill, no longer forces a
  narrowed audit:
  - such an audit would read no map row;
  - the Review of the change that edits the procedure covers it;
  - the next release applies the skill as it stands.

  The skill says so in one sentence beside the trigger.
- **A test that each rule stays in one place.** `tests/docs.test.mjs` maps a few distinctive
  phrases, one per rule this change deduplicates, to the only contributor file allowed to
  contain them.
- **A token budget.** The change adds no net load to the context an agent reads. The new
  skill's description is loaded in every session, and `CLAUDE.md` shrinks by more than that:
  - `ominous-design` has at most 100 lines, and a description under 250 characters;
  - `CLAUDE.md` gets shorter and is measured before and after;
  - after an archive, the agent reads one section of the release skill instead of loading all
    of it;
  - the Design pointer in `openspec/config.yaml` stays short.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This change touches contributor docs, agent skills, project rules and tests; the plugin's
behavior does not change (`skip_specs: true`).

## Impact

- Files moved: `docs/development.md` and `docs/review-gates.md` go to `docs/contributing/`. A
  new file, `docs/contributing/security.md`, takes the "Security" section of `development.md`.
- Files edited:
  - `README.md` (the docs list);
  - `CLAUDE.md`;
  - `openspec/config.yaml`;
  - `.claude/skills/ominous-release/SKILL.md`;
  - `.claude/skills/ominous-theme/SKILL.md`, only if a sentence of the Drawing section moves there;
  - `tests/docs.test.mjs`, `tests/style.test.mjs` and `tests/packaging.test.mjs`;
  - comments in `Logic.js` and `tools/setup-dev.sh`.
- New file: `.claude/skills/ominous-design/SKILL.md`.
- Project rules touched, each listed in design.md:
  - what a Review reads;
  - where the audit decision lives;
  - what makes a narrowed audit: a rule change, not only a renamed path;
  - the files `CLAUDE.md` lists as holding project rules.
- No shipped behavior changes: `Logic.js` changes in comments only. Nothing for the changelog.
- Links to the old paths from outside the repository break. None is known: the marketplace
  reads only `README.md` and `manifest.json`.
