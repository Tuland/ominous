# Proposal

## Why

The checks that run on every push fail: first on the push of 81edf03 (2026-12-31), then on f38d13e. The push before
them, 9bb690b, passed, and did not have these tests yet. Two tests of `tests/scripts.test.mjs` run
`tools/make-doc-images.sh cards` and `panels` under a theme that is not `ethereal`, and expect the message on the theme.
The script looks for ImageMagick first. The machine of the CI has none, so it stops at "missing: magick".

`tools/make-preview.sh`, with the same test, looks at the theme first and passes there.

Nobody saw it before the push, because the machine where the tests were written has ImageMagick. While the checks fail
for this, a real mistake in the next change would not be noticed either.

Measured on 2027-01-01, on a copy of f38d13e thrown away after:

| Script | ImageMagick | `cards` and `panels` under another theme |
|---|---|---|
| as it is | missing | both tests fail, as on the CI |
| as it is | there | both pass |
| theme first | missing | both pass |
| theme first | there | both pass |

Under another theme, with the theme first, both picture scripts need three commands and no more: `bash`, `cat` and
`dirname`.

## What Changes

- `tools/make-doc-images.sh` looks at the theme before it looks for its tools, when `cards` or `panels` is asked for, or
  no part, which means all. `art` alone, which runs under any theme, is as before.
- The tests on the two scripts run them with those three commands alone, and cover the two cases they left out: no
  part, and `art` alone. Whoever puts the check of the tools first again sees the failure on their own machine, and
  not only on the CI.

Not in this change: ImageMagick on the CI, where no test needs it; the pictures; any other script.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None: only a development script and its tests change (`skip_specs: true`).

## Impact

- `tools/make-doc-images.sh` and `tests/scripts.test.mjs`.
- Nothing shipped changes, so nothing goes in `CHANGELOG.md`.
