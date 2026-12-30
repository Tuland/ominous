# Design

How the code and these docs are kept easy to change. The Review of every change reads this
section, as `rules.tasks` in `openspec/config.yaml` asks; agents follow the `ominous-design`
skill for the steps.

## Strong rules

A diff that breaks one of these is a should-fix in the Review.

- **One rule in one place.** A list, limit or decision is written once, and the other places
  read it. `TIMING_MAX_SECONDS` in `logic/config.mjs` is the timing range that both the config check
  and the payload check read. A diff that adds a copy of a rule is graded as "Grading a copy"
  below says.
- **Every list that must agree with another has an invariant test**, proven by a deliberate
  break: the test fails when the list is broken, and passes again once it is restored.
  `NOTICE_KINDS` in `logic/card.mjs` is the notice kinds and `NOTICES` in `view/card.mjs` their
  card lines; a test in `tests/payload.test.mjs` checks that every kind has its own text and that
  only the listed kinds pass.
- **New structure only with a named reason**: a table, a helper, a fixture or a file comes with
  a bug it fixes, a rule already copied for the third time, a planned change it makes easier,
  a check of untrusted input, or a function that answers more than one question at or over a
  threshold of `tools/code-metrics.mjs` ("Complexity" below). Under the thresholds, a split
  needs one of the other reasons. `isPlainObject` in `logic/values.mjs` replaced ten copies of a check on
  untrusted input.
- **A closed set of strings is one list with a literal-union type.** The list is written once
  (`MODES` in `logic/config.mjs`), and the type of its values is a literal union that `tsc`
  checks (`Mode`), derived from the list or tied to it by an invariant test. Code compares a
  value through the list or the typed value, never against a loose string literal written
  somewhere else. A table keyed by the set falls under the invariant-test rule above; an
  expected value written in a test is not a loose literal ("Grading a copy").
- **User-visible text is built only in `view/`.** Words, sentences, the joining of fields into a
  line, and number or time formats meant to be read come from a function in `view/`, as the
  panel's labels come from `view/panel.mjs`; QML only places them, and `logic/` returns kinds and
  values. Icon names, layout values and ids are not user text. The words that programs, the log
  or a file's format read stay in `logic/`: `tests/view.test.mjs` lists where they are and why.
- **A text of the card or the panel is written once, in `i18n/<area>/reference.json`.** There it is
  in English, beside its rules; the other languages and `en.json` follow it. `view/` holds keys and
  gets the texts as its first parameter, `texts` (`components/Texts.qml`, or `textsOf` of
  `tools/i18n.mjs` under node), never from a variable of a module: a QML binding follows a change
  of language only through what it is given. A text is looked up when it is shown, never copied
  when a module loads.
- **A decision never reads text meant for the user.** Code decides on a kind from a closed set,
  never by comparing, matching or parsing an error message, a reply, a label or a note, and the
  text of a kind comes from a table keyed by it, as `replyText` in `view/terminal.mjs` words the
  outcome of a command. Testing whether a text is empty is not reading it.
- **What the user has to know or do is on screen, whole.** A warning, a failure and its remedy, or
  something still to save shows without the mouse and without a selection, wraps instead of being
  cut, and covers no other text. A tooltip only says more: what a control does, or why; a control
  whose label says it all has none. The card's
  `View.linkWarning` and the panel's `Note` lines are that text; `tests/style.test.mjs` checks that
  they wrap. In the panel a text about something still to do takes two lines at most
  (`tests/i18n.test.mjs`) and cannot be closed: it goes once it is done. Only the result of an
  action, such as a save, can be closed.
- **A log line is written when something changes, never on every poll or tick.** It names keys,
  ids and fixed words, never a value read from outside (calendar data, config or file
  contents), and it is built by a function in `logic/log.mjs` with a unit test, as
  `followLogLine` is. A key is a config or command key name, quoted with `Logic.quoted` when it
  comes from outside, as the unknown keys of `ominous.json` are logged; a refused value is file
  contents, so a refused value is logged by its key only.

## Grading a copy

- **Only copies the diff adds count.** A copy in code the diff does not touch is at most a nit.
- **Same rule** means the same decision with the same policy: the same inputs give the same
  outputs. A second place that applies such a rule without reading its home is a should-fix.
  The usual fix is cheap: a named constant, a shared helper, or a pointer in docs.
- **Not a copy:**
  - a different policy over the same bound (the config check and the payload check). The
    policies are not copies of each other, but the bound itself is shared: a literal bound
    written in both is a copy;
  - an expected value written in a test;
  - another language that cannot read the home: it points to the home, and when the two values
    must agree, an invariant test ties them;
  - a one-line form in `CLAUDE.md` with a pointer to the full rule;
  - a spec or a user page stating a public number;
  - the same number with another meaning (80 calendars, 80 caption characters);
  - an exception argued in the change's `design.md`.
- **Where the user decides:**
  - When merging two places could change behavior, the reviewer asks the user and cites both
    places. Making a lenient check stricter is a behavior change.
  - A lighter grade (a nit, or no finding) for a place that looks like a copy comes with a
    confidence from 0 to 1 and a cited file and line. Below the threshold of the lighter-path
    judgment (the `ominous-release` skill, "When to ask the user"), or with no citation, it
    goes to the user.
  - When the reviewer doubts whether two places share one policy, it grades should-fix without
    asking: the heavier path.

The Review task of each change notes the outcome of every Design finding: fixed, closed by an
argued exception, or decided by the user. The archived changes are the record read when these
rules are revised.

## Complexity

`tools/code-metrics.mjs` lists each function at or over a threshold of branches, nesting or
returns; the numbers live in the tool, and it measures only functions written with the
`function` keyword (its limits are in its header). This section grades what it lists.

- **A question** is one decision the caller needs: keep or close the card, this payload or
  null. Checking the next field of the same input, or the next step of one documented
  precedence, is the same question. `normalizeNotice` in `logic/payloads.mjs` checks one payload
  field by field: one question, kept whole. `panelRow` in `view/panel.mjs`, before its split,
  built nine kinds of row in one switch: nine questions; it now only looks up `ROW_BUILDERS`,
  which has one builder per control, and fills the fields every row has.
- **Should-fix:** a listed function that answers more than one question, and that the diff adds
  or makes worse. Makes worse: one of its counts reaches its threshold, or a count already at
  or over it rises. The fix is one function per question, joined by one that only dispatches,
  or a reason in the change's `design.md`. A split is judged by the questions each function
  answers, never by its lines.
- **Nit:** a listed function that answers one question, when the diff adds it or raises one of
  its counts.
- **No finding:** a listed function the diff leaves listed without raising a count (a bug fix
  inside it included); one kept with a reason in an archived change, unless the diff adds a
  question to it. This bullet wins over "Should-fix".
- **Where the user decides:** when the reviewer is unsure how many questions a function answers,
  it grades should-fix and cites the questions it counted; the author answers in `design.md`,
  and a disagreement goes to the user.

## Free, signals, avoid

- **Free:** small tidyings in the code a change touches (dead code, a wrong comment, a name, a
  named constant), each as its own task.
- **Signals**, a nit in the Review: one new key, command, notice kind or character needs edits
  in many files; a silent fallback; QML that decides (other than user-visible text, a strong
  rule above); a function far above the file's usual size (`tools/code-metrics.mjs` gives
  the numbers).
- **Avoid:** abstraction without a concrete duplication or, behind it, a listed function that
  answers more than one question ("Complexity"): a class, an engine, a schema-driven checker;
  and making a check stricter as a "tidying", which changes behavior.
- **Exception:** argued in the change's `design.md`, which closes the finding.

## Docs

One declared reader per file: the README and the pages at the top of `docs/` are for users;
`docs/contributing/` for people working on Ominous; the `ominous-*` skills for agents'
procedures; `CLAUDE.md` for the agent's rules and an index. A rule is written in one file, and
the others point to it: a pointer names the file and section and what the rule is about, and
repeats none of its conditions, numbers, lists or commands.

## Architecture

- Every decision goes in `logic/`, as pure functions with no QML types, so node can run them.
  Anything with a decision in it goes there, with a unit test; the QML files stay glue.
- Which line a character says (the user's, ours in their language, the theme file's) is decided in
  `withCaptions` of `logic/themes.mjs` and joined in `components/ThemeSlot.qml`; nothing after it
  knows where a line came from.
- Every text a person reads on the card, in the panel or as a reply in the terminal, and the
  panel's model, are built in `view/`, as pure functions too. `view/` imports modules of `logic/`;
  `logic/` never imports `view/`. The words of the card and the panel come from `i18n/`; the
  terminal's, English only, are in `view/terminal.mjs`.
- `components/` holds QML pieces with explicit properties in and signals out, never reaching
  into the file that uses them.
- A subfolder of `logic/` only for an extension point with a table. It holds the table's modules
  and the modules only those import; `logic/index.mjs` still re-exports every module.
