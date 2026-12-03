# Design

## Context

See proposal.md (Why). Today `Logic.AGENDA_COMMAND` is
`bash -c "set -o pipefail; omacal agenda --days 2 --json | head -c 1048577"`, run by the
`agenda` Process in `Service.qml`; a 60 s Timer starts it only when it is not running, and
`Logic.readAgenda` turns the output and exit code into events or an error (size check first,
then any non-zero exit as "omacal exited with N", then the JSON).

Measured on the author's machine (kernel 7.2, glibc): the installed `omacal` is an AppImage of
about 90 MB that loads GTK; at start it maps about 245 MB of address space (`VmPeak`) with about
7 MB resident; a normal run takes about 160 ms. Under `ulimit -v` (`RLIMIT_AS`) it fails to start
below about 245 MB (exit 127, "libgtk-3.so.0: failed to map segment"). Under `ulimit -d`
(`RLIMIT_DATA`) it fails at 32 MiB and runs at 64 MiB. Under `ulimit -d 65536` a 200 MiB anonymous
allocation (above glibc's mmap threshold) is refused: since Linux 4.7 `RLIMIT_DATA` counts private
writable mappings, not only `brk`.

## Goals / Non-Goals

**Goals:**
- Bound OmaCal's private writable memory and wall-clock time on every agenda read.
- Keep the command a fixed string with no data from the calendar or the config in it.
- A hung read never blocks later refreshes.
- A reader of `Logic.js` sees at once why the command looks the way it does.

**Non-Goals:**
- Fixing OmaCal itself (per-title copies, recurrence expansion): that is upstream.
- Bounding CPU, disk or open files; capping the number of events.
- A user setting for the limits.

## Decisions

**1. `ulimit -d` (`RLIMIT_DATA`) for memory.** It counts what the finding is about (heap and
private anonymous mappings: title copies, recurrence buffers; not stacks) and not the mapped
libraries, so its floor does not depend on how OmaCal is packaged (AppImage with GTK, distro
package, cargo build). The `ulimit` builtin sets both soft and hard limits, so OmaCal cannot raise
them, and they apply only to that `bash` and its children.
- Rejected: `ulimit -v` (`RLIMIT_AS`). It also counts read-only and executable mappings; this
  AppImage needs about 245 MB just to start, and a miss fails exec with exit 127, which looks like
  a missing OmaCal. It would need about 1 GiB to be safe across installs, and still mostly
  measures libraries.
- Rejected: `systemd-run --user --scope -p MemoryMax=...` (cgroup). `MemoryMax` leaves swap
  unbounded unless `MemorySwapMax` is set too; it needs a working user manager with a delegated
  memory controller, and a refused scope fails every refresh, freezing alerts on a stale agenda,
  which is worse than the finding; it also creates a transient unit (and a journal line) every
  minute.
- Rejected: a deadline only. It fixes the hang, not memory: a few seconds of fast allocation can
  push the session into swap or the OOM killer before any deadline.

**2. `timeout -k 5 30` for time.** 30 s is about 200 times a normal run; with the kill 5 s later
the read ends within 35 s, before the next 60 s poll, so a hang costs at most one refresh and
`agenda.running` becomes false again whenever the signals can take effect (see Risks). `timeout` is the outermost command and
wraps the whole read (`bash`, OmaCal, `head`): without `--foreground` it runs `bash` in its own
process group and signals the whole group, so helpers OmaCal starts (the AppImage's FUSE mount)
stop with it. Changed in the Review: with `timeout` around OmaCal only, a descendant that
outlived OmaCal and kept the pipe open held `head`, and so the read, past the deadline with no
error (reproduced: exit 0 only when the descendant ended); with `timeout` outermost the read
ends at the deadline with 124 and the descendant is killed (`tests/agenda.test.mjs`, 1 s
variant of the command). Also from the Review: `timeout` sends the SIGKILL only while the
process it waits on, `bash`, still runs, and `bash` died on the first SIGTERM, so an OmaCal that
ignored SIGTERM lived on. The script sets `trap 'wait; exit 143' TERM`: `bash` then outlives the
pipeline, and the kill 5 s later reaches the whole group (and `timeout` itself, so the shell sees
a killed process: Quickshell reports it with the signal's number, 9, checked with a
standalone `quickshell -p` probe running `kill -9 $$`). A trap with a command is reset in children, so
OmaCal keeps the default TERM action.

**3. Values: 512 MiB and 30 s, as constants.** 512 MiB is eight times the measured floor, room
for a real agenda and other installs, and still stops the "32 MiB title times 512 occurrences"
case at a few hundred megabytes. New constants next to `AGENDA_MAX_BYTES`:
`AGENDA_DATA_LIMIT_KIB` (524288; `ulimit -d` counts KiB), `AGENDA_TIMEOUT_SECONDS` (30),
`AGENDA_KILL_AFTER_SECONDS` (5). The command string is built from them, with a comment that names
the threat (untrusted calendar publishers), what each part bounds, that the deadline covers the
whole read and the memory limit covers OmaCal and `head`, and points at the Security table in `docs/development.md`. A comment on the
`agenda` Process in `Service.qml` says the same in one line.
- Rejected: `ominous.json` keys. Ceilings, not preferences; a key is permanent (normalization,
  docs, tests) and a high value removes the bound. Add one only if a real install fails under
  512 MiB; the deadline has no such pressure.

**4. Command shape.**
`timeout -k 5 30 bash -c "set -e -o pipefail; ulimit -d 524288; trap 'wait; exit 143' TERM; omacal agenda --days 2 --json | head -c 1048577"`,
an argument list with fixed strings. `set -e` makes a failed `ulimit` end the script (exit 1)
instead of running OmaCal without the limit. `pipefail` behaves as before: `timeout` returns
`bash`'s own status when it did not fire, so SIGPIPE stays 141 and exactly 1 MiB stays 0; a
missing `omacal` or `head` is 127. `timeout` (GNU coreutils, part of every Arch install) is now
the program the Process starts: if it were missing, the read would not start at all and the
service would keep its last agenda, with no `lastError` (Quickshell's behaviour for a program
that cannot start, not checked by a unit test).

**5. `readAgenda` names the deadline.** After the size check (an output over 1 MiB stays "agenda
too large" whatever the exit) and before the generic message: exit 124 (`timeout` fired) becomes
"omacal timed out". Exit 9 (the read killed after the extra 5 s, as Quickshell reports a SIGKILL) and a memory failure (an abort, usually
134, or whatever OmaCal returns) keep "omacal exited with N": rare, and the number is enough.

## Risks / Trade-offs

- [A hostile feed can make every read fail (over the limit, or slow), so alerts use the last good
  agenda until the feed changes] → Same as an output over 1 MiB today: the error is visible in
  `status` and the log, nothing blocks, and a removed or fixed feed recovers on the next poll.
- [The kernel boot option `ignore_rlimit_data` turns the mmap side of the limit into a log line]
  → Out of the plugin's reach; the deadline still holds. Known limit, in the Security table.
- [A child of OmaCal that leaves the process group (`setsid`) is not killed by `timeout`; if it
  keeps the pipe, the read still ends at the deadline (`head` and `bash` are killed), but the
  child lives on, one per such read; the same for a grandchild that ignores SIGTERM after its
  parent exited] → A feed cannot make OmaCal run code; only OmaCal's own
  design could do it. Known limit.
- [A process in uninterruptible sleep ignores KILL until its system call returns, so "within
  35 s" holds for the stop and kill signals, not for a stuck disk or mount] → Out of the plugin's
  reach; the next poll still waits for the exit. Known limit.
- [A future OmaCal or install needs more than 512 MiB of private writable memory for a normal
  agenda] → It fails visibly with "omacal exited with N"; raise the constant, or add a key then.
- [OmaCal is killed while reading its SQLite database] → SQLite reads and commits are atomic; a
  kill leaves the database consistent.
- [Static analysis flags `timeout ... bash -c` with `ulimit`] → The string has no outside data;
  the comment and the Security row explain it.

## Migration Plan

None: the next refresh after the update uses the new command. Rollback is the previous release.
