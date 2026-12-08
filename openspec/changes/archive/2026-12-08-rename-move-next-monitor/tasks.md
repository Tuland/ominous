# Tasks

## 1. Label and key hint (spec "Sending the card to the next monitor")

- [x] 1.1 In `Alert.qml`, label the button "Next monitor" on a normal card (Back on a card set aside is unchanged), the key hint "N  next monitor", and the comment above the button. Verify: `grep -n '"Move"\|N  next"' Alert.qml` finds nothing; `mise exec -- tools/lint.sh` clean.
- [x] 1.2 In `docs/usage.md` ("Set the card aside") and in the `[Unreleased]` entry of `CHANGELOG.md`, name the button **Next monitor**. Verify: `grep -n 'Move\b' docs/usage.md CHANGELOG.md` finds nothing (the "Moved to" notice is another word and stays); `mise exec -- tests/run.sh --unit` green (`tests/docs.test.mjs` included).

## 2. Checks

- [x] 2.1 Tell the user first (the shell restarts; a test card grabs the keyboard for about a minute): `mise exec -- tests/run.sh --live --restart`. All green; record the result line; `status` shows `holdSeconds` 0.
  Result (2026-12-08): `unit - | live 35/35 | OK`; `holdSeconds` 0, `lastError` empty.
- [x] 2.2 Tell the user first (shots hold real alerts for a moment): with two monitors connected, `tools/shoot-card.sh` for `classic` (professional) and for `marine`, `shiba` and `boss` (playful), each with a meeting link (Join, Dismiss and Next monitor on one row), plus one with a long title. Record that "Next monitor" fits on the row, not cut nor wrapped, in every shot; `status` shows `holdSeconds` 0.
  Result (2026-12-08, eDP-1 and HDMI-A-1 connected): five shots (professional `classic`; playful `marine`, `shiba`, `boss`, relaxed; `boss` tense with a three-line title). In every one Join on Meet, Dismiss and Next monitor sit on one row, none cut or wrapped, and the hint line ends with "N  next monitor" inside the card; on the professional card, the narrowest, the hint line still ends before the right edge. `holdSeconds` 0.

## 3. Review

- [x] 3.1 Code review and security review of the change's diff (`git diff` plus new untracked files), read against proposal and specs and the "Security" section of `docs/development.md`: two Cursor reviewers started together in herdr, `diff-review` and `security-review`, each in its own pane, with their re-check rounds (a fresh full round after a blocker or a fix that rewrites a large part). The diff review also checks that no "Move" naming the button is left in the code, the docs, the changelog and the specs after archive (the delta removes and re-adds the requirement, because a scenario cannot be renamed). Fix what holds, take decisions to the user; verify no should-fix or blocker is left in either verdict.
  Result (2026-12-08): `security-review`: no finding (only fixed strings changed; keyboard handling, the input guard and the click mask untouched; the delta keeps every guard and keyboard rule). `diff-review`: no blocker, no should-fix; two nits fixed (task 1.2's grep finds nothing rather than "only the notice"; proposal.md explains the REMOVED + ADDED pair). Re-check: both nits resolved, nothing new; verdict "the diff can be archived". Commands run: read-only `git status`/`git diff`/`git log`, `find`, `grep` and one Python script reading the two spec files; the watcher flagged nothing.

## Workflow follow-up

- Archive the change; its user-visible item is the corrected `[Unreleased]` entry in `CHANGELOG.md` (task 1.2). No release on its own: it waits for 0.4.0.
