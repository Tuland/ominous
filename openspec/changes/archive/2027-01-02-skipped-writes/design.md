# Design

## Context

See proposal.md, "Why". Five views write: `stateWriter`, `themesWriter`, `overridesWriter` and
`serviceWriter` in `Service.qml`, and `stateFile` in `Alert.qml` (the card is created for each alert and
destroyed when hidden). `saveFile` in `Service.qml` both reads and writes `ominous.json` and its
backup, blocking. Each save of the service adds its text to a pending queue, and `onSaved` or
`onSaveFailed` removes the oldest: a read of a pending text is skipped as an echo (`Logic.isOwnEcho`),
and a failed read while one is pending is taken for the save's rename.

Read in the source of the installed Quickshell (0.3.2, commit 2b4501a; `src/io/fileview.cpp`, the same
on its master branch on 2027-01-01; none of the three patches of Omarchy's package touches it):

- `setText` and `setData` return at once when the text equals `writeCmpData()`: the write on its way, or
  else the last text this view read or wrote. No write, no signal. The file is never looked at.
- a view reads its file as soon as its path is set (`preload`, true by default), so even the first write
  can be skipped.
- after a second write has started, `waitForJob` has cleared the text on its way, so a third write equal
  to the first is skipped (A, B, A leaves B).
- `setPath` does not clear the last text at once: `writeNow(".bak", text)`, called right after that text
  was read from `ominous.json`, compares it with itself. The backup is never written, and `writeNow`
  returns true because no failure came.
- an empty path clears the last text (`updatePath`, `updateState`), and `setPath` waits for a write on
  its way without cancelling it, while `setText` over one calls `tryCancel` first.

Measured on 2027-01-01 with the real `Service.qml` in a process of its own, offscreen, with a made-up
home folder:

- today: the same value after a hand edit or a deletion is lost for all four files; the second of two
  `reset "all"` with an outside change between clears nothing; A, B, A leaves B; no `ominous.json.bak`
  after `save`, which replies with `backup: true`; 4, 1, 1 and 1 saves left pending at the end, and
  one "dropped operation" in the log of a first start (Decision 4). The released 0.4.0 and 0.5.0 give
  the same reply and no backup;
- with the decisions below: every case right, no save left pending, a link still a link, an empty file and
  a backup that cannot be written handled as the spec delta says.

## Goals / Non-Goals

**Goals:**
- One place writes files, and it cannot skip a write.
- `save` never replaces `ominous.json` unless the old text is in the backup, whatever the writer reports.
- The faults above are checked on the real service, without the user's files.

**Non-Goals:**
- A change of the pending queues or of `Logic.isOwnEcho`: with a signal for every write they are right as
  they are.
- `components/Texts.qml`: the file of a language asked for is read at once, on the shell's thread, so no read is
  on its way when a change comes. Only an update of the plugin or a translator changes those files.
- Reading the state files back after each write (see Risks, the failed commit).
- A way to give back the comments that earlier versions lost: nothing holds them.

## Decisions

### 1. `components/FileWriter.qml` writes every file

Its root is a `FileView`, so `blockWrites`, `onSaved` and `onSaveFailed` stay the type's own and callers
set them as today. It adds `preload: false`, `atomicWrites: true`, `printErrors: false`, a property
`file`, and one function, `write(text)`, which callers use instead of `setText`: it sets `path` to `""`,
then to `file`, then calls `setText`. The four
writers of the service, the card's and the save's become `FileWriter`s; `path: X` becomes `file: X`, and
their callbacks and `blockWrites` stay as they are. Nothing else in the plugin calls `setText`, `setData`
or `writeAdapter`, which a style test checks. The component's comment says why the path goes through
`""`, that an empty text is not written, and that `write` is never called from the writer's own
`onSaved` or `onSaveFailed` (Decision 4).

Named reason for the new file: the bug it fixes, in six writers.

Alternatives:
- *Wait, read the file again, write only when it differs, and call `saved()` by hand on a skip.* It works
  too: the same checks pass, and so do 985 random writes with outside edits, for both, at 0.1 ms a call
  against 0.3 ms. Rejected: a second way to end a save, which whoever edits it can forget, and a file
  deleted just after the read is reported as saved. In its favour, it uses only documented behavior (see
  Risks).
- *One view that watches and writes*, as the shell's own `shell.json`: with `ReadGate` its reload never
  ends (measured on 2026-12-20, `service-files-and-commands`).
- *A process* (`printf > tmp && mv`), as other plugins do: a program for each save, and no answer before
  `save` and `reset "all"` reply.
- *Retry on a missing signal, with a timer*: it treats the effect, and races a slow disk.

### 2. `writeNow` answers by reading the file

`writeNow(path, text)` writes through a `FileWriter` with `blockWrites`, and returns whether
`readNow(path)` gives that text. The answer no longer depends on a signal: it covers the backup, the new
`ominous.json` and the old one put back, in one line. `saveWriteFailed` and `saveFile.onSaveFailed` go,
and `saveFile` only reads. The cost is one more blocking read of a small file (at most 1 MiB) for each
of the two or three writes of an explicit `save`.

`saveReadBack` stays: it compares settings, not texts.

### 3. An empty `ominous.json` counts as nothing to keep

`FileWriter` cannot write an empty text, since the emptied view already holds it, and an empty backup
keeps nothing. So the three places that ask `now.exists` to decide about the old text (the backup, the
text put back, `backup` in the outcome) ask whether the old text is not empty. An empty file put back
becomes `{}`, as a missing one does today: the same settings. `now.exists` stays in `readNow`, which
`saveReadBack` uses.

### 4. The epoch becomes known after the writer's callback

On a new install `serviceWriter.onSaved` sets `epochKnown`, `ready` turns true, and `refreshNext` saves
`service.json` again inside that callback. `FileView` forgets the operation started there: its signal is
lost (Quickshell issue 1494), and the first save's comes twice, so the queue is right by luck and
the log has "got operation finished from dropped operation". `onSaved` and `onSaveFailed` set it with
`Qt.callLater`, guarded by `if (root)`, through one function. Nothing alerts before `ready`, so a turn of
the event loop later changes nothing else.

Alternative: make `FileWriter.write` itself wait a turn. Rejected: `save` and `reset "all"` need it to
have written when it returns.

### 5. The checks run the real service, offscreen

A new block of `tests/live.sh`, `writes`, beside `language` and like it: `tests/writes.qml` loads
`Service.qml` from a copy of the working tree, in a `quickshell` of its own, with a made-up `HOME` and
`XDG_RUNTIME_DIR` inside the run's temporary folder, no Wayland display, and a `PATH` of `/usr/bin` only.
It calls the service's `cmd*` functions, changes the files with a separate process, and prints one line a
case; the block makes one check of each line, plus one that the log has no "dropped operation". About 10 s.
The IPC target of that process is in its own runtime folder, so the running shell never hears it.
The block touches none of the user's files; the run around it still backs them up, closes the card and ends
a hold, as for any block.

`tests/run.sh --unit` and GitHub have no Quickshell: there only the style test of Decision 1 runs. The
blocks `settings` and `save`, and `keys` for the card's own writer, check the same on the running shell.

Alternative: a fake `FileView` under node. Rejected: it would test our idea of `FileView`, which is what
was wrong.

### 6. A stale read starts again after the callback

`operationFinished` emits `loaded` or `loadFailed` before it forgets the operation, and `loadAsync` starts
nothing while there is one on the same path. So `ReadGate.done()`, which called `view.reload()` in that
callback, started no read and left `reading` true: the service ignored every later change of that file.
`done()` keeps `reading` true, so that a notice meanwhile only marks the read stale, and calls `view.reload()`
with `Qt.callLater`, guarded by `if (root)`, as in Decision 4.

Measured on 2027-01-02, with sixty changes in a row by another process, then one more: the last one was not
followed in 9 of 10 runs, on the code before this change and with Decisions 1 to 5 alone; always followed with
this one (10 of 10). The other cases of the `writes` block, before it had the bursts: 3 wrong runs of 24
without it. The block as it is now: 12 wrong runs of 12 without it, 0 of 24 with it. A service destroyed during such changes, 120 times: no error in the log.

Alternatives:
- *`reading` false, then `Qt.callLater(read)`*: two reads could start in the gap between the two.
- *`Qt.callLater` in every `read()`*: it delays each notice for a case only `done()` has.
- *The path through `""`*, as `FileWriter` does: the watched views' paths are bindings, which it would break.

### 7. A theme file is read once it is still

`ThemeFile` called `reload()` at each notice. A save that empties the file and then writes it gives a notice for
each step: the first starts a read, which finds nothing or a part, and the next ones come during that read, where
`reload()` starts nothing and says nothing. The theme stays "invalid", and the mode uses its default, until the
next change. Now a notice restarts a `Timer` of 100 ms, and the file is read when it ends. The first read, and
the one after a change of path, still start at once.

Measured on 2027-01-02 with the real `ThemeFile.qml` in a process of its own, one save at a time, looked at 130 or
250 ms after each save. In most runs a wrong one was looked at again a second later, and before this change it
was wrong still, each time:

| Saves of a theme of 100 KB | Before | `ReadGate` here too | With the timer |
|---|---|---|---|
| by Neovim, its default settings | 29 wrong of 490 | 1 of 200 | 0 of 400 |
| by the shell, in 818 writes | 103 of 150 | 0 of 100 | 0 of 200 |
| sixty in a row | 6 of 250 | 0 of 200 | 0 of 200 |
| emptied, then written 98 to 104 ms later | 0 of 90 | not run | 0 of 270 |

A file deleted, created again, broken, mended or renamed over, a change of path with the timer running, and an
instance destroyed with it running end as before. Two things are new: a change shows 100 ms later, and a file that
never stops changing is read only when it does. The timer holds no state that could stay wrong: the worst it can
do is what happened before, a theme wrong until the next change.

Known limit, kept: when a read itself lasts more than 100 ms and the file changes during it, the timer ends while the
read is on its way, `reload()` does nothing, and the theme read before stays until the next change. Measured, 30
reads of each size: 100 KB 1 ms at most, 1 MB 5 ms, 8 MB 39 ms, 64 MB 232 ms. A theme that
can be used (1 MiB at most) stays far under that, save on a much slower disk; a file of tens of MB does not, and
a good theme written over it while it is read waits for the next change. Closing it needs a flag that says a read is on its way, which is what `ReadGate`
got wrong (Decision 6).

Alternatives:
- *`ReadGate`, taken out of `Service.qml`*: more code, and the state to keep right at every change of path. It
  also leaves a gap: `FileView` starts the read before it sets the new watcher, so a text that lands between the
  two gives no notice, and no gate can know (the one wrong save of 200). `ReadGate` stays for its five files,
  which are short: `ominous.json` saved 1410 times the same ways, 0 wrong.
- *The path through `""` at each notice*: 7 wrong of 300 by the shell and in a row, looked at once. The same gap.
- *`reload()` at once and again after 100 ms*: as sound, but the card passes through the default theme during a
  save, and each file is read twice.

## Risks / Trade-offs

- [The empty path clears the last text: read in the source, not promised by the documentation] → the
  `writes` block fails if it stops being true. `save` does not depend on it: `writeNow` reads back. The fix
  proposed upstream for failed writes (Quickshell pull request 1585, closed without a merge) would keep it
  working, from its text.
- [A failed commit is reported as saved] → known limit, kept for the four state files. `FileView` only
  logs when the last step of an atomic write fails, for example on a full disk, and emits `saved`
  (Quickshell issue 1634, read and not measured here). The value is in use until the restart, and
  `reset "all"` can then say it cleared a file it did not. `save` is covered by `writeNow` for
  `ominous.json` and the backup. Reading each state file back would put a blocking read behind every
  click in the panel for a case nobody reported.
- [A write on its way makes the next `write` wait for it] → as today (`cancelAsync` waits too), for
  files under 64 KiB. Measured: 2 ms at most.
- [A file that already holds the text is written again, so its watcher reads it once more] → the read
  finds the text in memory and changes nothing (`stateFileLine` logs nothing).
- [`epochKnown` set a turn later, in the failure branch too] → that branch is not run by the checks: it
  needs a state folder that can be created and not written. Same function, same guard.
- [The offscreen process reads another `quickshell` configuration at the same time as the shell] → the
  `language` block already does, with its own folders.

## Migration Plan

None: the files keep their names and formats. A revert brings the fault back and loses nothing.
