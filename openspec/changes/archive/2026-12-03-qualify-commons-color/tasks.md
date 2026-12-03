# Tasks

## 1. Qualified theme colors

- [x] 1.0 Before editing: say to the user that the captures hold real alerts, then shoot the six reference cards with `tools/shoot-card.sh` (professional and playful, each phase) and keep them in the scratchpad; afterwards `omarchy-shell ominous status` shows `holdSeconds` 0
- [x] 1.1 Replace every bare `Color.` with `Commons.Color.`: `Alert.qml`, `ActionButton.qml`, `LinkNotice.qml`, `ModeSwitch.qml` and `ProgressLine.qml` add `import qs.Commons as Commons` beside `import qs.Commons` (they also use `Style`, `Util` or `Border`); `PixelSprite.qml`, which uses only `Color`, replaces its import with `import qs.Commons as Commons` alone. Verify: `grep -nE '(^|[^.[:alnum:]_$])Color\.' Alert.qml Service.qml components/*.qml` finds nothing, and `tools/lint.sh` (qmllint) is clean
- [x] 1.2 `tests/style.test.mjs`: a check that fails on a bare `Color.` followed by any member in any QML file of the plugin (`Color.` not preceded by `.`, a word character or `$`; no file-level exemption for a `property ... Color`), on the code with strings, block comments and end-of-line `//` comments removed (the existing `code()` helper drops only block comments and full-line `//`). Verify: it passes after 1.1, and fails when a bare `Color.notifications.text` and, separately, a bare `Color.flatColor(...)` are put back by hand (then reverted)
- [x] 1.3 `CLAUDE.md`, the `Alert.qml` line ("theme tokens from `qs.Commons` (`Color`, `Style`, `Util`, `Border`)"): say colors are reached as `Commons.Color` (Qt 6.12 shadows a bare `Color`). `docs/development.md` has no such line. Verify: `grep -n 'Commons.Color' CLAUDE.md` finds it
- [x] 1.4 The card looks the same: `mise exec -- tests/run.sh --restart` passes (unit, art, lint, live); after saying so to the user, the six cards shot again with `tools/shoot-card.sh` match the 1.0 references by eye (colors, border, dim; animation frames may differ), and `tools/make-preview.sh` output matches the committed `preview.png` by eye (a byte diff is not a failure: the capture timing and the Omarchy theme vary); `omarchy-shell ominous status` shows `holdSeconds` 0 afterwards. `preview.png` is not committed (this change does not change the picture)

## 2. Review

- [x] 2.1 Code review and security review of this change's diff, in a context separate from the author's: two Cursor reviewers started together in herdr (`diff-review` and `security-review`, the second pane under the first), against the proposal, with their re-check rounds until no should-fix is left. Fix the findings inside the change; decisions go to the user

- [x] 2.2 Review findings (Cursor `security-review`: no findings; `diff-review`: approve, nits on the style test's stripper): template literals are no longer stripped, so a `${Color.x}` inside one is seen; a `/*` inside a quoted string, or a `//` or `/*` inside a template literal, can still hide code after it, a documented limit (`ponytail:` comment; no QML file has a template literal in code). Checked with `node --test tests/style.test.mjs` (148/148)

## Workflow follow-up

- Archive, commit on `hotfix/0.3.3` when the user asks.
- Release 0.3.5 on `main`: `git switch main && git merge --ff-only hotfix/0.3.3`, then the `ominous-release` skill with these gates, in this order:
  1. CHANGELOG `[0.3.5]` under Fixed (compatibility with Qt 6.12's `Color`), manifest 0.3.5; commit `Release 0.3.5`, **no tag**.
  2. The user pushes `main`.
  3. Two gates on the pushed commit, both required: the `tests` workflow is green (the SIGTERM test passed, not skipped), and the marketplace's scripts run by the user, the ones its `.github/workflows/validate-plugin-update.yml` runs for a `[Verify]` update (`scripts/validate-plugin-update.mjs` with the draft issue body, then `scripts/security-baseline.mjs`; `validate-submission.mjs` is only for new listings; re-read the workflow before running, as it may change) report no failure, a passed baseline and no compatibility warning (`qt612-unqualified-color` gone). It checks that `qt612-unqualified-color` is gone; it can only run on a pushed commit, so it is a release gate and not a task of this change (the change is archived and committed before the release). A failure in either means a fix commit and the gates again; the version number is still free.
  4. Only then `git tag -a v0.3.5` on that commit; the user pushes the tag; GitHub release on the user's consent.
- Then a fresh `[Verify]: Ominous Meeting 0.3.5` issue (target the release commit, standard-installation box unchecked), a short comment on the finding of #14910, and a one-line pointer on #14910.
