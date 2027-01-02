#!/usr/bin/env bash
# Live checks against the RUNNING Omarchy shell, through the plugin's IPC.
#   tests/live.sh [--restart] [--keys] [--refresh] [--only <block,...>] [--dry-run]
#     --restart  run `omarchy restart shell` first (needed after an edit of the code)
#     --refresh  also check that a test card stays open across an agenda refresh; it waits for
#                the service's next agenda read (about a minute, longer if the agenda is not read;
#                the card holds the keyboard meanwhile), so it is run before a release
#     --keys     also inject keystrokes with wtype (M toggles the mode); opt-in because
#                it types into whatever has the keyboard if the card is not up yet
#     --only     run only the named blocks (BLOCKS below), plus the `afterwards` checks; naming
#                refresh or keys turns that block on, as its flag does; with --restart, the two
#                restart checks are reported right after the restart whatever the list names
#     --dry-run  print the plan (the blocks that would run, refresh/keys/restart, the user files
#                backed up and restored) and exit 0 before any IPC call, backup, restart or
#                keystroke; it names blocks, not checks: some checks decide at run time whether
#                to run (from the agenda, or a card already open)
# The card flashes on screen and grabs the keyboard several times, and so does the bar panel on
# the focused monitor (`demo`). Your state files
# (state.json, themes.json, service.json, overrides.json) and any user theme named marine are restored on exit,
# and ominous.json is only read (its checksum is compared at the end).
# Prints PASS/FAIL per check (a failure with its reason: the command's last stderr line that
# reads like an error, else its last non-blank one) and a final `live: N passed, M failed` line; exits 1 on any failure.

set -u
# The blocks, in the order they run.
BLOCKS=(status language writes mode settings save themes theme-commands characters preview link closing refresh hold demo keys)
# Prints the usage line, which names the blocks, and exits 2.
usage() {
  local IFS=,
  echo "usage: $0 [--restart] [--keys] [--refresh] [--only <block,...>] [--dry-run]   blocks: ${BLOCKS[*]}" >&2
  exit 2
}
RESTART=0; KEYS=0; REFRESH=0; ONLY=""; ONLY_SET=0; DRY_RUN=0
# Why refresh and keys are on: "flag" or "named in --only" (set below).
REFRESH_WHY=flag; KEYS_WHY=flag
while (($#)); do
  case $1 in
    --restart) RESTART=1 ;; --keys) KEYS=1 ;; --refresh) REFRESH=1 ;; --dry-run) DRY_RUN=1 ;;
    --only) (($# >= 2)) || usage; ONLY=$2; ONLY_SET=1; shift ;;
    *) usage ;;
  esac
  shift
done
if ((ONLY_SET)); then
  [[ -n $ONLY ]] || usage
  IFS=, read -ra only_list <<<"$ONLY"
  for b in "${only_list[@]}"; do
    [[ " ${BLOCKS[*]} " == *" $b "* ]] || usage
  done
  [[ ",$ONLY," == *,refresh,* ]] && REFRESH=1 && REFRESH_WHY="named in --only"
  [[ ",$ONLY," == *,keys,* ]] && KEYS=1 && KEYS_WHY="named in --only"
fi
# Every omarchy-shell call of the run waits up to 10 s for its reply, not its default 2 s: after a
# restart, once Ominous already answers `ready: true`, the shell stalls for about 2 s while it
# compiles the other plugins' panels and bar widgets. A value the caller exports wins. No call is
# retried: a call that changes state must not run twice.
export OMARCHY_SHELL_IPC_TIMEOUT="${OMARCHY_SHELL_IPC_TIMEOUT:-10s}"
# Whether block $1 runs: always without --only, else when the list names it.
want() { ((!ONLY_SET)) || [[ ",$ONLY," == *",$1,"* ]]; }
# The block the next checks belong to; check() skips them when it does not run. Empty before the
# first block and for `afterwards`: those checks always run.
BLOCK=""
# Starts block $1.
block() { BLOCK=$1; }

CONFIG=$HOME/.config/omarchy/ominous.json
STATE_DIR=$HOME/.local/state/ominous
STATE=$STATE_DIR/state.json
THEME_CHOICE=$STATE_DIR/themes.json
SERVICE=$STATE_DIR/service.json
OVERRIDES=$STATE_DIR/overrides.json
THEMES=$HOME/.config/omarchy/ominous/themes
ID=io.github.tuland.ominous

pass=0; fail=0; failed=()
#######################################
# Runs one check and records the result.
# Globals:
#   pass, fail, failed, BK (its stderr goes to a file there), BLOCK (skipped when not wanted)
# Arguments:
#   The check's description.
#   The command and its arguments; its stdout is discarded, and its stderr kept until it ends.
# Outputs:
#   PASS or FAIL with the description; a failure also with its reason from stderr (the last line
#   that reads like an error, else the last non-blank one).
#######################################
check() {
  local name=$1 err=$BK/check.err reason; shift
  [[ -z $BLOCK ]] || want "$BLOCK" || return 0
  if "$@" >/dev/null 2>"$err"; then echo "PASS $name"; pass=$((pass + 1)); return; fi
  # A script's error line (node and Python end with a stack or a version), else the last line.
  reason=$(grep -E '^[A-Za-z.]*(Error|Exception)\b' "$err" | tail -n 1)
  [[ -n $reason ]] || reason=$(grep -v '^[[:space:]]*$' "$err" | tail -n 1)
  name+=${reason:+: $reason}
  echo "FAIL $name"; fail=$((fail + 1)); failed+=("$name")
}

# Closes the card.
hide() { omarchy-shell -q shell hide "$ID"; }
# Prints one expression ($1, Python, over the status JSON as `d`).
jsonget() { omarchy-shell ominous status | python3 -c "import json,sys; d=json.load(sys.stdin); print($1)"; }
# Waits for the file watchers to notice a change.
settle() { sleep 1.6; }
# Retries a command ($2...) every 0.2 s, up to $1 times; 1 if it never succeeds.
wait_for() { local n=$1; shift; local i; for ((i = 0; i < n; i++)); do "$@" && return 0; sleep 0.2; done; return 1; }
#######################################
# Copies a user file aside before a check changes it; put_back restores it, whatever the result.
# Globals:
#   BK
# Arguments:
#   The file.
#######################################
keep() { rm -f "$BK/kept"; [[ ! -f $1 ]] || cp -p "$1" "$BK/kept"; }
#######################################
# Puts back the file keep set aside (removes it when there was none) and lets the service read it.
# Globals:
#   BK
# Arguments:
#   The file.
#######################################
put_back() { if [[ -f $BK/kept ]]; then cp -p "$BK/kept" "$1"; else rm -f "$1"; fi; settle; }
# The last line omarchy-shell wrote to stderr when status_ok failed, cut to 200 characters. All of
# its stderr comes from its fail(): its own fixed messages or qs ipc's fixed answers, never a shell
# log (it discards qs ipc's own stderr).
ipc_error=""
#######################################
# Whether the shell answers on the ominous IPC target.
# Globals:
#   ipc_error (set on a failure)
# Returns:
#   0 when the status command succeeds, 1 otherwise.
#######################################
status_ok() {
  local err
  err=$(omarchy-shell ominous status 2>&1 >/dev/null) && return 0
  ipc_error=$(tail -n 1 <<<"$err")
  ipc_error=${ipc_error:0:200}
  return 1
}
# Whether the card's layer is on screen.
overlay_open() {
  hyprctl layers -j | python3 -c 'import json,sys; d=json.load(sys.stdin); sys.exit(0 if any(l["namespace"]=="ominous-alert" for v in d.values() for ls in v["levels"].values() for l in ls) else 1)'
}
# Whether the card's layer is gone.
overlay_closed() { ! overlay_open; }

# The user files the checks change, and their names inside the backup folder.
USER_FILES=("$STATE" "$THEME_CHOICE" "$SERVICE" "$OVERRIDES" "$THEMES/marine.json")
BACKUP_NAMES=(state.json themes.json service.json overrides.json marine.json)
# The save checks write ominous.json and its backup: they run only when neither is a link, so
# they never write through one into a dotfiles folder.
SAVE_CHECKS=0
if [[ ! -L $CONFIG && ! -L $CONFIG.bak ]]; then
  SAVE_CHECKS=1
  USER_FILES+=("$CONFIG" "$CONFIG.bak")
  BACKUP_NAMES+=(ominous.json ominous.json.bak)
fi
#######################################
# Prints the plan of this run for --dry-run, from the run's own gates (want, REFRESH, KEYS,
# RESTART, BACKUP_NAMES).
# Globals:
#   BLOCKS, REFRESH, KEYS, RESTART, REFRESH_WHY, KEYS_WHY, BACKUP_NAMES
# Outputs:
#   The blocks, the refresh/keys/restart line, the afterwards line and the user files.
#######################################
print_plan() {
  local b blocks=() refresh=off keys=off restart=no
  for b in "${BLOCKS[@]}"; do
    want "$b" || continue
    [[ $b == refresh ]] && ! ((REFRESH)) && continue
    [[ $b == keys ]] && ! ((KEYS)) && continue
    blocks+=("$b")
  done
  # The block runs only when want holds too (a flag with --only that does not name it).
  want refresh && ((REFRESH)) && refresh="on ($REFRESH_WHY)"
  want keys && ((KEYS)) && keys="on ($KEYS_WHY)"
  ((RESTART)) && restart=yes
  local list files
  list=$(IFS=,; echo "${blocks[*]}"); files=$(IFS=,; echo "${BACKUP_NAMES[*]}")
  echo "blocks: ${list//,/, }"
  echo "refresh: $refresh    keys: $keys    restart: $restart"
  echo "afterwards checks: always"
  echo "user files backed up and restored: ${files//,/, }"
}
if ((DRY_RUN)); then print_plan; exit 0; fi
BK=$(mktemp -d) || exit 1
#######################################
# Copies one user file into the backup folder, if it exists. A failed copy, or a symlink
# (the checks would write through it into its target), stops the run before anything is
# changed: cleanup() must never run without a usable backup. A file with other hard links stops
# it too: the checks would write through every name, and only this one is put back.
# Globals:
#   BK
# Arguments:
#   The user file.
#   Its name inside the backup folder.
# Outputs:
#   Why the run stopped.
#######################################
backup() {
  [[ -L $1 ]] && { echo "$1 is a symlink: nothing was changed" >&2; rm -rf "$BK"; exit 1; }
  [[ -f $1 ]] || return 0
  (($(stat -c %h "$1") == 1)) || { echo "$1 has other hard links: nothing was changed" >&2; rm -rf "$BK"; exit 1; }
  cp -p "$1" "$BK/$2" && return 0
  echo "cannot back up $1: nothing was changed" >&2
  rm -rf "$BK"
  exit 1
}
for i in "${!USER_FILES[@]}"; do backup "${USER_FILES[i]}" "${BACKUP_NAMES[i]}"; done
#######################################
# Puts the user's state files and theme back as they were, closes the card and ends any hold. A backed-up
# file is copied to a new temporary file beside its place and renamed over it (`mv -T`), so a symlink put there during
# the run is replaced, never written through; a file that had no backup is removed. When a
# file cannot be put back or removed, the backup folder is kept and its path printed, so
# nothing is lost, and the run exits with an error.
# Known limits, kept on purpose: the checks write these same files, so at the end this
# function cannot tell a file the user created or edited during the run from one the checks
# left. It removes the first and puts the second back to its backup: keeping an unknown file
# could leave a check's marine.json that hides the shipped theme. And a symlink put at one of
# these paths after the backup is followed by the checks' own writes (plain redirections), so
# its target keeps what they wrote. Do not edit these files while the live checks run.
# Globals:
#   USER_FILES, BACKUP_NAMES, BK
# Outputs:
#   The backup folder's path, when a file could not be put back or removed.
#######################################
cleanup() {
  hide
  omarchy-shell -q ominous demo 0 2>/dev/null
  omarchy-shell -q ominous hold 0 2>/dev/null
  local i file saved tmp lost=0
  for i in "${!USER_FILES[@]}"; do
    file=${USER_FILES[i]} saved=$BK/${BACKUP_NAMES[i]}
    if [[ -f $saved ]]; then
      # A new, unique file beside the target (mktemp), so no existing file or link is reused.
      mkdir -p "${file%/*}" && tmp=$(mktemp "${file%/*}/.restore.XXXXXX") && cp -p "$saved" "$tmp" \
        && mv -Tf "$tmp" "$file" || lost=1
    else
      rm -f "$file" || lost=1
    fi
  done
  ((lost)) && { echo "could not put every file back: the backups are in $BK" >&2; exit 1; }
  rm -rf "$BK"
}
trap cleanup EXIT

# Prints the seconds left in the hold.
hold_left() { jsonget "d['holdSeconds']"; }
# Whether the hold has $1 to $2 seconds left.
hold_between() { local s; s=$(hold_left) && ((s >= $1 && s <= $2)); }
# A hold set before the restart must be gone right after it (reported below). Skipped when the
# running plugin is older than `hold`.
restart_hold="skip"
# The same for a demo; skipped when the running plugin is older than `demo`.
restart_demo="skip"
# What the restart did, printed in a failed restart check (the diagnostics): never a shell log,
# which may hold meeting titles.
restart_diag=""
# Prints the seconds since the $EPOCHREALTIME value $1, with one decimal.
since() { awk -v a="$1" -v b="$EPOCHREALTIME" 'BEGIN { printf "%.1f", b - a }'; }
# Prints the Omarchy shell instance's process ID and start time, or "none".
shell_instance() {
  local pid
  pid=$(quickshell list -a -j 2>/dev/null \
    | jq -r '[.[] | select(.config_path | endswith("/shell/shell.qml")) | .pid] | first // empty' 2>/dev/null)
  if [[ -n $pid ]]; then echo "pid $pid started $(ps -o lstart= -p "$pid" | xargs)"; else echo none; fi
}
# Seconds a restart may take until the service says `ready: true`: twice the slowest of five
# measured runs (6.9 s on 2026-12-25), and at least the 60 s `omarchy restart shell` waits itself.
RESTART_DEADLINE=60
if ((RESTART)); then
  [[ $(omarchy-shell ominous hold 60 2>/dev/null) == ok ]] && hold_between 50 60 && restart_hold="set"
  [[ $(omarchy-shell ominous demo "basic 60" 2>/dev/null) == ok ]] && restart_demo="set"
  shell_before=$(shell_instance); t0=$EPOCHREALTIME
  omarchy restart shell >/dev/null 2>&1; restart_rc=$?; t_restart=$(since "$t0")
  # Waits by the clock for `ready: true`; hold and demo act on memory, so a new instance answers
  # them before it has read its files.
  t_status=never; t_ready=never; deadline=$((SECONDS + RESTART_DEADLINE))
  while ((SECONDS < deadline)); do
    if r=$(jsonget "d['ready']" 2>/dev/null); then
      [[ $t_status == never ]] && t_status="$(since "$t0") s"
      [[ $r == True ]] && { t_ready="$(since "$t0") s"; break; }
    fi
    sleep 0.2
  done
  read_ok=yes
  if [[ $restart_hold == set ]]; then
    if s=$(hold_left 2>/dev/null); then
      ((s == 0)) && restart_hold="ended" || restart_hold="kept"
    else
      read_ok=no; restart_hold="unreadable"
    fi
  fi
  if [[ $restart_demo == set ]]; then
    if s=$(jsonget "(d['demoScene'], d['demoSeconds'])" 2>/dev/null); then
      [[ $s == "('', 0)" ]] && restart_demo="ended" || restart_demo="kept"
    else
      read_ok=no; restart_demo="unreadable"
    fi
  fi
  [[ $t_ready == never ]] && t_ready="never (deadline ${RESTART_DEADLINE} s)"
  restart_diag="restart ${t_restart} s exit ${restart_rc}; status after ${t_status}; ready after ${t_ready}; status read ok: ${read_ok}; shell before: ${shell_before}; after: $(shell_instance)"
  echo "INFO restart: ready after ${t_ready}"
fi
if ! status_ok; then
  [[ -n $ipc_error ]] && restart_diag="${restart_diag:+$restart_diag; }ipc: $ipc_error"
  echo "FAIL shell answers on the ominous IPC target (is the shell running and the plugin enabled?)${restart_diag:+: $restart_diag}"
  echo "live: 0 passed, 1 failed [shell not reachable${restart_diag:+: $restart_diag}]"
  exit 1
fi
# Whether the restart succeeded, the service became ready and the restart ended what was set
# before it ($1: ended, kept or unreadable); else the result and the diagnostics.
restart_ended() {
  [[ $1 == ended && $restart_rc == 0 && $t_ready != never* ]] && return 0
  echo "${1/unreadable/status unreadable}; $restart_diag" >&2; return 1
}
# The restart's two results, whatever --only names.
case $restart_hold in
  ended|kept|unreadable) check "a shell restart ends a hold" restart_ended "$restart_hold" ;;
  *) ((RESTART)) && echo "SKIP a shell restart ends a hold (the plugin before the restart had no hold)" ;;
esac
case $restart_demo in
  ended|kept|unreadable) check "a shell restart ends a demo" restart_ended "$restart_demo" ;;
  *) ((RESTART)) && echo "SKIP a shell restart ends a demo (the plugin before the restart had no demo)" ;;
esac
hide; wait_for 15 overlay_closed
sum_before=$(md5sum "$CONFIG" 2>/dev/null | cut -d' ' -f1)
# No settings from the panel while the checks run (overrides.json is restored on exit).
rm -f "$OVERRIDES"; settle

# ---- status
block "status"
status_shape() { jsonget "d['mode'] in ('professional','playful') and set(d['themes'])=={'professional','playful'} and 'themeError' in d and 'tenseSeconds' in d['config']" | grep -qx True; }
check "status reports mode, themes, themeError and the config" status_shape

config_report_shape() { jsonget "isinstance(d['unknownKeys'], list) and isinstance(d['ignoredValues'], list) and isinstance(d['configError'], str)" | grep -qx True; }
check "status reports unknownKeys, ignoredValues and configError" config_report_shape

# What `config` prints, read back by the logic (comments and all), must be the config `status`
# shows. node is a development tool of this repository, like the unit tests'.
config_round_trip() {
  omarchy-shell ominous config > "$BK/config.out" && omarchy-shell ominous status > "$BK/status.out" || return 1
  node --input-type=module -e '
    import fs from "node:fs"
    import { pathToFileURL } from "node:url"
    const { L } = await import(pathToFileURL(process.argv[1]).href)
    const r = L.parseConfig(fs.readFileSync(process.argv[2], "utf8"))
    const shown = JSON.parse(fs.readFileSync(process.argv[3], "utf8")).config
    const same = JSON.stringify(JSON.parse(JSON.stringify(r.config))) === JSON.stringify(shown)
    process.exit(r.error === "" && r.unknownKeys.length === 0 && r.ignored.length === 0 && same ? 0 : 1)
  ' "$(dirname "$0")/../tools/logic.mjs" "$BK/config.out" "$BK/status.out"
}
check "config prints a complete config that reads back to the one status shows" config_round_trip

no_title_in_status() {
  [[ $(omarchy-shell ominous preview "relaxed professional SECRET_TITLE_QQ") == ok ]] && wait_for 15 overlay_open || return 1
  local out; out=$(omarchy-shell ominous status)
  hide; wait_for 15 overlay_closed
  [[ $out != *SECRET_TITLE_QQ* ]]
}
check "status never prints a meeting title" no_title_in_status

# The spec "Log lines hold no outside text" and "The last event in status": a card with a
# made-up title leaves it out of the journal, and status names the last line logged.
no_title_in_log() {
  local since; since=$(date '+%Y-%m-%d %H:%M:%S')
  [[ $(omarchy-shell ominous preview "relaxed professional SECRET_TITLE_QQ") == ok ]] && wait_for 15 overlay_open || return 1
  hide; wait_for 15 overlay_closed
  jsonget "isinstance(d['lastEvent'], str) and d['lastEvent'] != '' and isinstance(d['lastEventAt'], str)" | grep -qx True || return 1
  ! journalctl --user -t omarchy-shell --since "$since" -o cat | grep -q SECRET_TITLE_QQ
}
check "the journal never holds a meeting title, and status names the last line logged" no_title_in_log

# ---- the texts in Omarchy's language: components/Texts.qml, offscreen and in a process of its own
block "language"
# The process reads copies of i18n/, logic/, view/ and the two components, and the shell's own Commons and Ui.
# The list of lookups is one module, read by the process and by node, whose answers must be the same.
LANGUAGE_DIR=$BK/language
LANGUAGE_REPO=$(cd "$(dirname "$0")/.." && pwd)
# The user's allowAiTranslations in the process and in node, the language asked for one preview or
# one demo ("" for none), and the i18n/ node reads.
ALLOW_AI=false
ASKED=""
LANGUAGE_TEXTS=$LANGUAGE_DIR/i18n/
#######################################
# Writes the folder the process runs from.
# Globals:
#   LANGUAGE_DIR, LANGUAGE_REPO
#######################################
language_folder() {
  mkdir -p "$LANGUAGE_DIR/components" && cp "$LANGUAGE_REPO"/components/{Texts,TickMenu}.qml "$LANGUAGE_DIR/components/" \
    && cp -r "$LANGUAGE_REPO/i18n" "$LANGUAGE_REPO/logic" "$LANGUAGE_REPO/view" "$LANGUAGE_DIR/" \
    && ln -s /usr/share/omarchy/shell/{Commons,Ui} "$LANGUAGE_DIR/" || return 1
  cat > "$LANGUAGE_DIR/lookups.mjs" <<'EOF'
export function lookups(card, others) {
  return JSON.stringify([
    card.find("ui.card.button.dismiss"), others.find("ui.panel.button.reset"), others.find("theme.marine.angry"),
    ...[0, 1, 2].map((n) => others.find("ui.panel.file.days", n)),
    ...[0, 1, 2, 3, 4, 5, 6].map((day) => others.weekday(day)),
    others.rightToLeft, others.digits("10:59"), others.separator,
    others.find("ui.card.none")
  ])
}
EOF
  cat > "$LANGUAGE_DIR/shell.qml" <<'EOF'
import QtQuick
import Quickshell
import "components"
import "lookups.mjs" as Lookups

ShellRoot {
  readonly property var eleven: Array.from({ length: 11 }, (_, i) => "site " + i)
  Texts { id: words; allowAi: Quickshell.env("ALLOW_AI") === "true" }
  TickMenu { id: ticks; texts: words; options: eleven; inUse: eleven }
  // Asked and cleared in one turn, as the service does for a preview.
  Component.onCompleted: {
    words.asked = Quickshell.env("ASKED")
    const asked = Lookups.lookups(words, words)
    const menu = JSON.stringify([ticks.selectionLabel(), ticks.placeholderText, ticks.emptyText, ticks.noSelectionText])
    words.asked = ""
    console.log("after: " + Lookups.lookups(words, words))
    console.log("menu: " + menu)
    console.log("texts: " + asked)
  }
}
EOF
}
#######################################
# Prints what textsOf of tools/i18n.mjs gives for the lookups.
# Globals:
#   LANGUAGE_DIR, LANGUAGE_REPO, LANGUAGE_TEXTS, ALLOW_AI
# Arguments:
#   The language of the panel's texts; the one of the card's; not empty when they are asked for.
#######################################
language_wanted() {
  node --input-type=module -e '
    import { pathToFileURL } from "node:url"
    const [lookups, tool, folder, allowAi, code, card, asked] = process.argv.slice(1)
    const { textsOf } = await import(pathToFileURL(tool).href)
    const of = (code) => textsOf(code, allowAi === "true", pathToFileURL(folder), asked !== "")
    console.log((await import(pathToFileURL(lookups).href)).lookups(of(card), of(code)))
  ' "$LANGUAGE_DIR/lookups.mjs" "$LANGUAGE_REPO/tools/i18n.mjs" "$LANGUAGE_TEXTS" "$ALLOW_AI" "$1" "$2" "$3"
}
#######################################
# Whether components/Texts.qml gives, in a language, what textsOf of tools/i18n.mjs gives for it; with
# ASKED, first in the language asked for, then in Omarchy's again.
# Globals:
#   LANGUAGE_DIR, LANGUAGE_REPO, LANGUAGE_TEXTS, ALLOW_AI, ASKED
# Arguments:
#   Omarchy's language, such as "da".
#   The language expected for the card's texts; the same without it.
#   Texts the answer must hold, each as JSON, so that two equal mistakes do not pass.
# Outputs:
#   On a failure, what each of the two gave.
#######################################
language_gives() {
  local pid got want text after
  echo "$1" > "$LANGUAGE_DIR/language"
  # The process never ends by itself: it is stopped once its line is out, or after 15 s.
  env -u WAYLAND_DISPLAY QT_QPA_PLATFORM=offscreen OMARCHY_LANGUAGE_FILE="$LANGUAGE_DIR/language" OMARCHY_PATH="$LANGUAGE_OMARCHY" ALLOW_AI="$ALLOW_AI" ASKED="$ASKED" \
    quickshell --no-color -p "$LANGUAGE_DIR/shell.qml" > "$LANGUAGE_DIR/out" 2>&1 &
  pid=$!
  wait_for 75 grep -q "texts: " "$LANGUAGE_DIR/out"
  kill "$pid" 2>/dev/null; wait "$pid" 2>/dev/null
  got=$(sed -n 's/^.*texts: //p' "$LANGUAGE_DIR/out")
  after=$(sed -n 's/^.*after: //p' "$LANGUAGE_DIR/out")
  want=$(language_wanted "${ASKED:-$1}" "${2:-${ASKED:-$1}}" "$ASKED") || return 1
  [[ -n $got && $got == "$want" ]] || { echo "the shell gives ${got:-nothing}, i18n/ has $want" >&2; return 1; }
  if [[ -n $ASKED ]]; then
    want=$(language_wanted "$1" "$1" "") || return 1
    [[ $after == "$want" ]] || { echo "after $ASKED the shell gives ${after:-nothing}, i18n/ has $want" >&2; return 1; }
  fi
  for text in "${@:3}"; do
    [[ $got == *"$text"* ]] || { echo "no $text in $got" >&2; return 1; }
  done
}
want language && language_folder
# The words of a menu of the panel: with Omarchy in $1 and $2 asked for ("" for none), eleven ticks,
# the empty search field, no entry and no tick read as $3.
language_menu() {
  ASKED=$2 language_gives "$1" || return 1
  grep -qF "menu: $3" "$LANGUAGE_DIR/out" || { echo "no $3 in $(grep "menu: " "$LANGUAGE_DIR/out")" >&2; return 1; }
}
# Omarchy's own files, of which one check makes a copy.
LANGUAGE_OMARCHY=/usr/share/omarchy
LANGUAGE_MENU_EN='["11 selected","Search...","No options","None selected"]'
check "Omarchy in English: a text of each area, a count and the weekdays" language_gives en "" '"Dismiss"' '"Tue"'
check "Omarchy in Italian" language_gives it "" '"mar"'
check "Omarchy in Brazilian Portuguese" language_gives pt-BR "" '"dom."'
# A language Omarchy has, without its texts in this copy. With allowAiTranslations, or any language that
# is not released would be in English too.
want language && rm -f "$LANGUAGE_DIR"/i18n/{card,panel,themes}/fi.json
language_lacking() { local ALLOW_AI=true; language_gives "fi" "" '"Dismiss"' '"Tue"'; }
language_lacking_menu() { local ALLOW_AI=true; language_menu "fi" "" "$LANGUAGE_MENU_EN"; }
check "Omarchy in a language Ominous lacks: all in English" language_lacking
check "its menus too: the count of the ticks and Omarchy's other words" language_lacking_menu
check "Omarchy in Italian: its menus in Italian" language_menu it "" '["11 selezionati",'
check "Omarchy in Italian, English asked for: its menus in English" language_menu it en "$LANGUAGE_MENU_EN"
# A made-up Danish, that nobody released: always written over the files of this copy, so the texts of
# the repository do not count.
language_danish() {
  echo '{}' > "$LANGUAGE_DIR/i18n/themes/da.json"
  echo '{ "ui.card.button.dismiss": "Luk nu" }' > "$LANGUAGE_DIR/i18n/card/da.json"
  echo '{ "ui.panel.button.reset": "Nulstil nu", "ui.panel.file.days": { "one": "%1 dag", "other": "%1 dage" } }' > "$LANGUAGE_DIR/i18n/panel/da.json"
}
want language && language_danish
check "a language not released: all in English, weekdays too" language_gives da "" '"Dismiss"' '"Reset"' '"Tue"'
language_asked() { local ALLOW_AI=true; language_gives da "" '"Luk nu"' '"Nulstil nu"' '"%1 dag"' '"tirs'; }
check "the same with allowAiTranslations: its texts, forms and weekdays" language_asked
# In language $1 of Omarchy, language $2 asked for one preview: the texts $3... are in the answer.
language_preview() { local ASKED=$2; language_gives "$1" "" "${@:3}"; }
check "Danish asked for one preview, though not released, with Omarchy in Italian; then Italian again" language_preview it da '"Luk nu"' '"Nulstil nu"' '"%1 dag"' '"tirs'
check "its menus in Danish, with Omarchy's own words" language_menu it da '["11 valgte","Søg...","Ingen valgmuligheder","Ingen valgt"]'
check "English asked for with Omarchy in Italian: weekdays too" language_preview it en '"Dismiss"' '"Tue"'
check "a language Ominous lacks asked for: all in English" language_preview it xx '"Dismiss"' '"Tue"'
# A made-up Spanish for every country, which Omarchy lists only for Mexico: written over, as the Danish.
language_spanish() {
  for area in card panel themes; do echo '{}' > "$LANGUAGE_DIR/i18n/$area/es.json"; done
  echo '{ "ui.card.button.dismiss": "Cerrar ya" }' > "$LANGUAGE_DIR/i18n/card/es.json"
  echo '{ "ui.panel.button.reset": "Volver ya" }' > "$LANGUAGE_DIR/i18n/panel/es.json"
}
want language && language_spanish
check "Spanish asked for, which Omarchy lists only for a country: its texts and weekdays" language_preview it es '"Cerrar ya"' '"Volver ya"' '"mar"'
check "its menus in the only Spanish Omarchy has" language_menu it es '["11 seleccionados","Buscar...","Sin opciones","Ninguno seleccionado"]'
# Welsh, which Omarchy does not list at all. The answer of node is not looked at: it shortens the days in
# another way.
language_unlisted() {
  echo '{ "ui.panel.button.reset": "Volver ya" }' > "$LANGUAGE_DIR/i18n/panel/cy.json" || return 1
  language_preview it cy > /dev/null 2>&1
  grep -q 'texts: .*"Volver ya"' "$LANGUAGE_DIR/out" && grep -qF "menu: $LANGUAGE_MENU_EN" "$LANGUAGE_DIR/out"
}
check "a language Omarchy does not have asked for: its menus in English" language_unlisted
# The words Omarchy's menus take from its files, by the keys the components ask for.
language_words() {
  node --input-type=module -e '
    import { readFileSync, readdirSync } from "node:fs"
    import { pathToFileURL } from "node:url"
    const [repo, omarchy] = process.argv.slice(1)
    const { englishForm, listedLanguage } = await import(pathToFileURL(repo + "/logic/index.mjs").href)
    const { languages } = await import(pathToFileURL(repo + "/tools/i18n.mjs").href)
    const json = (file) => JSON.parse(readFileSync(omarchy + "/default/i18n/" + file, "utf8"))
    const qml = readdirSync(repo + "/components").map((file) => readFileSync(repo + "/components/" + file, "utf8")).join("\n")
    const keys = [...qml.matchAll(/\.ofOmarchy\("([^"]+)"/g)].map((m) => m[1])
    const listed = Object.keys(json("locales.json"))
    const missing = ["en", ...languages()].flatMap((code) => {
      const own = listedLanguage(code, listed), words = own ? json(own + "/shell.json") : {}
      return own ? keys.filter((key) => !englishForm(words[key], 11)).map((key) => code + ": " + key) : []
    })
    if (!keys.length || missing.length) { console.error("Omarchy lacks " + (missing.join(", ") || "every key: none found in components/")); process.exit(1) }
  ' "$LANGUAGE_REPO" "$LANGUAGE_OMARCHY"
}
check "Omarchy has the words of its menus in every language of Ominous it lists" language_words
# A copy of Omarchy's files where Danish has no search word, and nobody has the count.
language_word_gone() {
  local LANGUAGE_OMARCHY=$LANGUAGE_DIR/omarchy
  mkdir -p "$LANGUAGE_OMARCHY/default" && cp -r /usr/share/omarchy/default/i18n "$LANGUAGE_OMARCHY/default/" || return 1
  python3 - "$LANGUAGE_OMARCHY/default/i18n" <<'EOF_GONE' || return 1
import json, sys
for code, gone in (("en", ["multiSelect.selectedCount"]), ("da", ["multiSelect.selectedCount", "common.search"])):
    path = f"{sys.argv[1]}/{code}/shell.json"
    words = json.load(open(path))
    for key in gone: del words[key]
    json.dump(words, open(path, "w"))
EOF_GONE
  ! language_words 2>/dev/null || { echo "the check above does not see a missing word" >&2; return 1; }
  language_menu it da '["11","Search...","Ingen valgmuligheder","Ingen valgt"]'
}
check "a word Omarchy no longer has: in English, and a count as the number alone" language_word_gone
check "Omarchy in Mexican Spanish: all in English, weekdays too" language_gives es-MX "" '"Dismiss"' '"Tue"'
language_mexican() { local ALLOW_AI=true; language_gives es-MX "" '"Cerrar ya"' '"Volver ya"' '"mar"'; }
check "the same with allowAiTranslations: the Spanish of every country, with the weekdays" language_mexican
# A path in place of a code. The answer of node is not looked at: it takes the path as it is.
language_no_path() {
  mkdir -p "$LANGUAGE_DIR/outside" && echo '{"ui.card.button.dismiss": "OUTSIDE"}' > "$LANGUAGE_DIR/outside/xx.json" || return 1
  language_preview it ../../outside/xx > /dev/null 2>&1
  grep -qF 'texts: ["Dismiss",' "$LANGUAGE_DIR/out"
}
check "a path asked for in place of a code: no file is read, all in English" language_no_path
# How a language is written, by Omarchy's list and by textsOf: from right to left, other digits, other
# lists. In a made-up file of each, asked for one preview: the same as with Omarchy set to it, so an
# update of Omarchy cannot part the two. The count of the lookups stays out: its form is Omarchy's.
language_written() {
  local code=$1 set asked
  for area in card panel; do echo '{}' > "$LANGUAGE_DIR/i18n/$area/$code.json"; done
  echo '{ "ui.panel.button.reset": "Nulstil nu" }' > "$LANGUAGE_DIR/i18n/panel/$code.json"
  set=$(ALLOW_AI=true; language_gives "$code" "" "${@:2}" && cat "$LANGUAGE_DIR/out") || return 1
  asked=$(ASKED=$code; language_gives it "" "${@:2}" && cat "$LANGUAGE_DIR/out") || return 1
  set=$(sed -n 's/^.*texts: //p' <<<"$set"); asked=$(sed -n 's/^.*texts: //p' <<<"$asked")
  [[ -n $set && $set == "$asked" ]] || { echo "Omarchy in $code gives $set, lang=$code $asked" >&2; return 1; }
}
check "Persian: from right to left, its digits and its comma, the same with lang=" language_written fa 'true,"۱۰:۵۹","، "'
check "Bengali: its digits, the same with lang=" language_written bn 'false,"১০:৫৯",", "'
check "Hebrew: from right to left, the same with lang=" language_written he 'true,"10:59",", "'
check "Japanese: its comma, the same with lang=" language_written ja 'false,"10:59","、"'
check "a Persian that may not show: written as English" language_gives fa "" '"Reset"' 'false,"10:59",", "'
# Brazilian Portuguese without a text that a made-up Portuguese, not released, has.
language_base() {
  echo '{ "ui.card.button.dismiss": "Fechar isto" }' > "$LANGUAGE_DIR/i18n/card/pt.json"
  sed -i '/"ui.card.button.dismiss"/d' "$LANGUAGE_DIR/i18n/card/pt-BR.json"
  language_gives pt-BR "" '"Dismiss"' '"dom."'
}
check "a text missing in Brazilian Portuguese: in English, not in a Portuguese nobody released" language_base
language_asked_base() { local ALLOW_AI=true; language_preview it pt-BR '"Dismiss"' '"dom."'; }
check "the same asked for one preview: in English, whatever allowAiTranslations" language_asked_base
# An Italian file of the card that is not JSON: those texts in English, the others in Italian.
# Node cannot read the broken file: it reads the texts of the repository.
language_broken() {
  local LANGUAGE_TEXTS=$LANGUAGE_REPO/i18n/
  echo '{ "ui.card.button.dismiss": ' > "$LANGUAGE_DIR/i18n/card/it.json" && language_gives it en '"Dismiss"' '"mar"'
}
check "a broken Italian file: its texts in English, the others in Italian" language_broken

# ---- every save reaches its file: Service.qml, offscreen and in a process of its own, about 10 s
block "writes"
WRITES_DIR=$BK/writes
#######################################
# Runs tests/writes.qml on a copy of the plugin. Its home and runtime folders are made up and its
# environment is empty, so it reaches neither the user's files nor the running shell's IPC.
# Globals:
#   WRITES_DIR, LANGUAGE_REPO
# Returns:
#   0 when the process went through every case.
#######################################
writes_run() {
  local app=$WRITES_DIR/app home=$WRITES_DIR/home run=$WRITES_DIR/run
  mkdir -p "$app" "$home/.config/omarchy" && mkdir -m 700 "$run" \
    && cp -r "$LANGUAGE_REPO"/{Service.qml,components,i18n,logic,themes,view} "$app/" \
    && cp "$LANGUAGE_REPO/tests/writes.qml" "$app/shell.qml" && ln -s /usr/share/omarchy/shell/{Commons,Ui} "$app/" \
    && printf '// my comment\n{}\n' > "$home/.config/omarchy/ominous.json" || return 1
  env -i HOME="$home" XDG_RUNTIME_DIR="$run" PATH=/usr/bin LANG=C.UTF-8 QT_QPA_PLATFORM=offscreen \
    timeout 60 quickshell --no-color -p "$app/shell.qml" > "$WRITES_DIR/out" 2>&1
  grep -q 'case pending: ' "$WRITES_DIR/out" || { echo "the cases stopped after: $(grep -o 'case .*' "$WRITES_DIR/out" | tail -n 1)" >&2; return 1; }
}
#######################################
# Whether a case of tests/writes.qml found what it must.
# Globals:
#   WRITES_DIR
# Arguments:
#   The case's name.
#   What it must find; a line break is written \n.
# Outputs:
#   On a failure, what it found.
#######################################
writes_found() {
  local got; got=$(sed -n "s/^.*case $1: //p" "$WRITES_DIR/out")
  [[ $got == "$2" ]] || { echo "${got:-nothing} instead of $2" >&2; return 1; }
}
check "the service runs by itself, in a home folder of its own" writes_run
check "a new install: the latest defaults and the strategy's state in service.json" writes_found "first start" "latest shuffle"
check "a new install: service.json edited by hand just after is followed" writes_found "first start, then a hand edit" "boss"
check "the same mode again after state.json was edited by hand" writes_found "state.json" '{"mode":"professional"}'
check "a second reset all after state.json was edited by hand" writes_found "second reset" '{}'
check "professional, playful and professional in one turn" writes_found "three in a row" 'professional {"mode":"professional"}'
check "state.json changed many times in a row by hand: the last change is in use" writes_found "many changes in a row" "professional"
check "state.json changed once more after them: it is followed" writes_found "one more change after them" "playful"
check "the same setting again after overrides.json was deleted" writes_found "overrides.json" '{"leadSeconds":90}'
check "overrides.json deleted once more: the default is in use" writes_found "overrides.json, deleted again" "60"
check "the same theme again after themes.json was deleted" writes_found "themes.json" '{"playful":"boss"}'
check "the same exclusion again after service.json was edited by hand" writes_found "service.json" "boss"
check "save: the backup holds the file as it was, comment included" writes_found "backup" '// my comment\n{}'
check "a second save: the backup holds the file the first one wrote" writes_found "second backup" "as the first save wrote it"
check "save with an empty ominous.json: no backup named, an older one stays" writes_found "empty file" "saved false 85 // older"
check "save with a backup that cannot be written: refused, nothing changed" \
  writes_found "backup refused" 'not-written ominous.json.bak // kept\n{} {"leadSeconds":86}'
check "save with ominous.json a link: its target is written" writes_found "linked file" "saved 87"
check "save with ominous.json a link: still a link" writes_found "still a link" "true"
check "save with ominous.json a link: the backup is beside the link" writes_found "linked file's backup" '// kept\n{}'
check "eight themes saved by emptying the file and writing it: all in use" writes_found "themes emptied, then written" "8 of 8"
check "no save is left pending" writes_found "pending" "0 0 0 0"
writes_no_dropped() { grep -q 'case pending: ' "$WRITES_DIR/out" && ! grep 'dropped operation' "$WRITES_DIR/out" >&2; }
check "no save started inside another's callback" writes_no_dropped

# ---- saved mode
block "mode"
# Whether the service reports mode $1.
mode_is() { [[ $(jsonget "d['mode']") == "$1" ]]; }
# Prints the mode ominous.json asks for.
cfg_mode() { jsonget "d['config']['mode']"; }
state_playful() { mkdir -p "$STATE_DIR"; echo '{"mode":"playful"}' > "$STATE"; settle; mode_is playful; }
state_garbage() { echo 'garbage' > "$STATE"; settle; mode_is "$(cfg_mode)"; }
state_removed() { rm -f "$STATE"; settle; mode_is "$(cfg_mode)"; }
check "a saved playful mode wins over the config" state_playful
check "a garbage state file falls back to the config mode" state_garbage
check "deleting the state file falls back to the config mode" state_removed

# ---- settings from the panel (overrides.json) and the mode command
block "settings"
# The file's own value of leadSeconds, before any panel value.
file_lead() { jsonget "d['config']['leadSeconds']"; }
set_shows_in_status() {
  local file; file=$(file_lead)
  [[ $(omarchy-shell ominous set "leadSeconds 90") == "leadSeconds 90"* ]] || return 1
  [[ $(jsonget "(d['config']['leadSeconds'], d['sources']['leadSeconds'])") == "(90, 'panel')" ]] || return 1
  grep -q '"leadSeconds": *90' "$OVERRIDES" || return 1
  omarchy-shell ominous config > "$BK/config.out" || return 1
  grep -q '^//   leadSeconds: 90  (back to this file: omarchy-shell ominous reset "leadSeconds")' "$BK/config.out" || return 1
  grep -q "^  \"leadSeconds\": $file," "$BK/config.out"
}
check "set leadSeconds 90: status shows it from the panel, config keeps the file's value" set_shows_in_status
reset_goes_back() {
  [[ $(omarchy-shell ominous reset "leadSeconds") == "leadSeconds back to"* ]] || return 1
  [[ $(jsonget "d['sources']['leadSeconds']") != panel ]]
}
check "reset leadSeconds: the value comes from ominous.json or the default again" reset_goes_back
dim_theme() {
  local file_dim r
  omarchy-shell ominous reset "dim" >/dev/null
  file_dim=$(jsonget "d['config']['dim']")
  [[ $(omarchy-shell ominous set "dim 0.35") == "dim 0.35"* ]] || return 1
  [[ $(omarchy-shell ominous set "dim theme") == "dim theme"* ]] || return 1
  if [[ $file_dim == None ]]; then
    # The theme's veil is what the file gives already: no panel value is kept.
    [[ $(jsonget "(d['config']['dim'], d['sources']['dim'])") != *panel* ]]; r=$?
  else
    [[ $(jsonget "(d['config']['dim'], d['sources']['dim'])") == "(None, 'panel')" ]]; r=$?
  fi
  omarchy-shell ominous reset "dim" >/dev/null; return $r
}
check "set dim theme keeps a panel value only where it differs from ominous.json" dim_theme
set_refused() {
  local before after
  omarchy-shell ominous set "tenseSeconds 20" >/dev/null
  before=$(md5sum "$OVERRIDES" | cut -d' ' -f1)
  [[ $(omarchy-shell ominous set "leadSeconds soon") == *refused* ]] || return 1
  [[ $(omarchy-shell ominous set "joinHosts []") == "unknown key"* ]] || return 1
  [[ $(omarchy-shell ominous set 'joinHostsAdd ["not a host"]') == *refused* ]] || return 1
  settle; after=$(md5sum "$OVERRIDES" | cut -d' ' -f1)
  omarchy-shell ominous reset "tenseSeconds" >/dev/null
  [[ $before == "$after" ]]
}
check "a refused set changes nothing" set_refused
set_list() {
  local r
  [[ $(omarchy-shell ominous set 'joinServicesRemove ["Proton Meet", "Webex"]') == "joinServicesRemove "* ]] || return 1
  [[ $(jsonget "(d['config']['joinServicesRemove'], d['sources']['joinServicesRemove'])") == "(['Proton Meet', 'Webex'], 'panel')" ]]; r=$?
  omarchy-shell ominous reset "joinServicesRemove" >/dev/null; return $r
}
check "set takes a JSON list with spaces in its names, and reset drops it" set_list
calendar_list() {
  [[ $(omarchy-shell ominous calendars) == "reading the calendars" ]] || return 1
  settle
  jsonget "isinstance(d['calendarList'], list) and all(set(c) == {'name', 'value'} for c in d['calendarList'])" | grep -qx True
}
check "calendars reads OmaCal's list again; status gives names and values only" calendar_list
mode_command() {
  local was; was=$(jsonget "d['mode']")
  [[ $(omarchy-shell ominous mode "professional") == "mode: professional"* ]] && state_file_mode professional && mode_is professional || return 1
  [[ $(omarchy-shell ominous mode "loud") == usage:* ]] || return 1
  omarchy-shell ominous mode "$was" >/dev/null; settle; mode_is "$was"
}
# Whether state.json holds mode $1.
state_file_mode() { [[ $(python3 -c "import json,sys;print(json.load(open(sys.argv[1]))['mode'])" "$STATE" 2>/dev/null) == "$1" ]]; }
check "mode professional saves the mode as the switch does; a bad mode is refused" mode_command
status_new_fields() {
  jsonget "isinstance(d['sources'], dict) and isinstance(d['overrides'], dict) and isinstance(d['ignoredOverrides'], list) and isinstance(d['characters'], list) and d['ready'] is True" | grep -qx True
}
check "status reports sources, overrides, ignoredOverrides, characters and ready" status_new_fields
# The service follows its files after it wrote them itself (configuration, "Saved files followed
# after every change").
mode_then_hand_edit() {
  local r=1
  keep "$STATE"
  # A saved mode on disk first: the fault needs a file the service then rewrites.
  echo '{"mode":"playful"}' > "$STATE"
  if wait_for 10 mode_is playful && [[ $(omarchy-shell ominous mode "professional") == "mode: professional"* ]]; then
    settle; echo '{"mode":"playful"}' > "$STATE"
    wait_for 10 mode_is playful && r=0
  fi
  put_back "$STATE"; return $r
}
check "mode professional, then state.json written by hand: the service follows it" mode_then_hand_edit
# Whether the lead time in use is $1.
lead_is() { [[ $(jsonget "d['config']['leadSeconds']") == "$1" ]]; }
back_to_earlier_overrides() {
  local r=1
  keep "$OVERRIDES"
  if omarchy-shell ominous set "leadSeconds 90" >/dev/null; then
    settle; cp "$OVERRIDES" "$BK/overrides.first"
    if omarchy-shell ominous set "leadSeconds 30" >/dev/null; then
      settle; cp "$BK/overrides.first" "$OVERRIDES"
      wait_for 10 lead_is 90 && r=0
    fi
  fi
  omarchy-shell ominous reset "leadSeconds" >/dev/null; put_back "$OVERRIDES"; return $r
}
check "set leadSeconds 90, then 30, then the first overrides.json written back: 90 is in use" back_to_earlier_overrides
two_sets_in_a_row() {
  local r=1
  keep "$OVERRIDES"
  omarchy-shell ominous set "leadSeconds 90" >/dev/null && omarchy-shell ominous set "leadSeconds 30" >/dev/null \
    && settle && lead_is 30 && grep -q '"leadSeconds": *30' "$OVERRIDES" && r=0
  omarchy-shell ominous reset "leadSeconds" >/dev/null; put_back "$OVERRIDES"; return $r
}
check "two sets in the same second: status and overrides.json give the second" two_sets_in_a_row

# ---- save to the config file, and reset all (they rewrite ominous.json, put back after each)
block "save"
#######################################
# Puts ominous.json and its backup back as they were before the run, and lets the service read it.
# Globals:
#   BK, CONFIG
#######################################
config_back() {
  if [[ -f $BK/ominous.json ]]; then cp -p "$BK/ominous.json" "$CONFIG"; else rm -f "$CONFIG"; fi
  if [[ -f $BK/ominous.json.bak ]]; then cp -p "$BK/ominous.json.bak" "$CONFIG.bak"; else rm -f "$CONFIG.bak"; fi
  settle
}
# Prints the md5 of a file, empty when it is missing.
sum_of() { md5sum "$1" 2>/dev/null | cut -d' ' -f1; }
# What the next check's save finds and leaves: the md5 of ominous.json before it, and of its backup after it.
before_save=""; backup_sum=""
save_moves_value() {
  local v r
  before_save=$(sum_of "$CONFIG")
  v=$(jsonget "91 if d['config']['leadSeconds'] != 91 else 92")
  omarchy-shell ominous set "leadSeconds $v" >/dev/null || return 1
  [[ $(omarchy-shell ominous save) == "saved to ominous.json: leadSeconds"* ]] || { config_back; return 1; }
  r=0
  [[ $(jsonget "(d['config']['leadSeconds'], d['sources']['leadSeconds'])") == "($v, 'ominous.json')" ]] || r=1
  grep -q leadSeconds "$OVERRIDES" && r=1
  backup_sum=$(sum_of "$CONFIG.bak")
  config_back; return $r
}
save_kept_backup() { [[ $backup_sum == "$before_save" ]] || { echo "the backup is ${backup_sum:-missing}, the file was $before_save" >&2; return 1; }; }
save_refuses_range() {
  local before r
  rm -f "$CONFIG.bak"; echo '{"leadSeconds": 9999}' > "$CONFIG"; settle
  omarchy-shell ominous set "tenseSeconds 21" >/dev/null
  before=$(sum_of "$CONFIG")
  r=0
  [[ $(omarchy-shell ominous save) == *"fix leadSeconds in ominous.json first"* ]] || r=1
  [[ $before == "$(sum_of "$CONFIG")" && ! -e $CONFIG.bak ]] || r=1
  [[ $(jsonget "d['sources']['tenseSeconds']") == panel ]] || r=1
  omarchy-shell ominous reset "tenseSeconds" >/dev/null
  config_back; return $r
}
save_then_hand_edit() {
  local v r=1
  v=$(jsonget "91 if d['config']['leadSeconds'] != 91 else 92")
  if omarchy-shell ominous set "leadSeconds $v" >/dev/null \
    && [[ $(omarchy-shell ominous save) == "saved to ominous.json: leadSeconds"* ]]; then
    settle; echo '{"leadSeconds": 45}' > "$CONFIG"
    wait_for 10 lead_is 45 && r=0
  fi
  omarchy-shell ominous reset "leadSeconds" >/dev/null; config_back; return $r
}
reset_all() {
  local service r
  omarchy-shell ominous set "leadSeconds 93" >/dev/null && omarchy-shell ominous mode "professional" >/dev/null || return 1
  settle; service=$(sum_of "$SERVICE")
  [[ $(omarchy-shell ominous reset "all") == "every panel setting"* ]] || return 1
  settle
  r=0
  [[ $(jsonget "(d['sources']['leadSeconds'], d['sources']['mode'])") != *panel* ]] || r=1
  [[ $(jsonget "d['sources']['mode']") != saved && $service == "$(sum_of "$SERVICE")" ]] || r=1
  return $r
}
help_answers() { [[ $(omarchy-shell ominous help) == *"save "* ]]; }
if ((SAVE_CHECKS)); then
  check "save moves a set value into ominous.json; status then names ominous.json" save_moves_value
  if [[ -s $CONFIG ]]; then
    check "that save left ominous.json as it was in ominous.json.bak" save_kept_backup
  elif want save; then
    echo "SKIP the backup of that save: no ominous.json to keep"
  fi
  check "save refuses a file with an out-of-range value: no file, no backup, the panel value stays" save_refuses_range
  check "save, then ominous.json edited by hand: the service follows it" save_then_hand_edit
elif want save; then
  echo "SKIP save checks: ominous.json or its backup is a link"
fi
check "reset all clears a set value and a saved mode, and leaves service.json (the pin) as it was" reset_all
check "help answers with the commands" help_answers

# ---- user themes
# These checks break and fix a user marine.json, so playful must use marine: forget a saved
# theme choice (themes.json is restored on exit).
block "themes"
want themes && { rm -f "$THEME_CHOICE"; settle; }
# Prints the service's theme error, empty when none.
theme_err() { jsonget "d['themeError']"; }
want themes && mkdir -p "$THEMES"
theme_valid() { echo '{"progress":true}' > "$THEMES/marine.json"; settle; [[ -z $(theme_err) ]]; }
theme_broken() { echo 'not json' > "$THEMES/marine.json"; settle; [[ $(theme_err) == *marine* ]]; }
theme_fixed() { echo '{"progress":true}' > "$THEMES/marine.json"; settle; [[ -z $(theme_err) ]]; }
check "a valid user theme loads without error" theme_valid
check "a broken user theme is reported in themeError" theme_broken
broken_still_opens() {
  echo 'not json' > "$THEMES/marine.json"; settle
  [[ $(omarchy-shell ominous preview "angry playful") == ok ]] && wait_for 15 overlay_open || return 1
  hide; wait_for 15 overlay_closed
}
check "the card still opens with a broken user theme" broken_still_opens
check "fixing the user theme clears the error" theme_fixed
theme_removed() { rm -f "$THEMES/marine.json"; settle; [[ -z $(theme_err) ]]; }
check "removing the user theme falls back to the shipped one" theme_removed

# ---- theme commands
block "theme-commands"
want theme-commands && { rm -f "$THEME_CHOICE"; settle; }
# Whether the playful mode uses theme $1.
playful_is() { [[ $(jsonget "d['themes']['playful']") == "$1" ]]; }
lists_shipped() {
  local out; out=$(omarchy-shell ominous themes)
  grep -q '^classic  *shipped' <<<"$out" && grep -q '^marine ' <<<"$out" && grep -q '^shiba  *shipped' <<<"$out"
}
lists_user_override() {
  echo '{"progress":true}' > "$THEMES/marine.json"; settle
  local out; out=$(omarchy-shell ominous themes); rm -f "$THEMES/marine.json"; settle
  grep -q '^marine  *user (overrides shipped)' <<<"$out"
}
theme_to_shiba() {
  [[ $(omarchy-shell ominous theme shiba) == "playful theme: shiba"* ]] || return 1
  playful_is shiba || return 1
  settle; [[ $(python3 -c "import json;print(json.load(open('$THEME_CHOICE'))['playful'])") == shiba ]]
}
unknown_refused() {
  [[ $(omarchy-shell ominous theme poodle) == 'no theme "poodle"'* ]] && playful_is shiba
}
reset_to_config() {
  [[ $(omarchy-shell ominous theme reset) == "themes back to ominous.json" ]] && playful_is "$(jsonget "d['config']['themes']['playful']")"
}
check "themes lists the shipped themes" lists_shipped
check "themes shows a user file overriding a shipped one" lists_user_override
check "theme shiba makes the dog the playful theme, saved in themes.json" theme_to_shiba
check "theme poodle is refused and changes nothing" unknown_refused
check "theme reset goes back to ominous.json" reset_to_config
theme_then_hand_edit() {
  local r=1
  keep "$THEME_CHOICE"
  if [[ $(omarchy-shell ominous theme shiba) == "playful theme: shiba"* ]]; then
    settle; echo '{"playful":"boss"}' > "$THEME_CHOICE"
    wait_for 10 playful_is boss && r=0
  fi
  omarchy-shell ominous theme reset >/dev/null; put_back "$THEME_CHOICE"; return $r
}
check "theme shiba, then themes.json written by hand with boss: the service follows it" theme_then_hand_edit

# ---- characters (the pin, the exclusions and the strategy's state are in service.json, put back
# on exit; the checks expect the shipped themes only in the pool: the folders of tools/art/)
block "characters"
status_rotation_shape() {
  jsonget "isinstance(d['defaults']['epoch'], int) and d['defaults']['latest'] >= 2 and d['defaults']['known'] is True and 'strategy' in d and 'next' in d and isinstance(d['excluded'], list) and 'cardCharacter' in d" | grep -qx True
}
check "status reports the defaults, the strategy, the next and excluded characters, and the card's" status_rotation_shape
pin_refused_when_fixed() {
  [[ $(omarchy-shell ominous theme marine) == "playful theme: marine"* ]] || return 1
  [[ $(omarchy-shell ominous pin "shiba") == "no strategy in use"* ]]
}
check "pin is refused while playful has a fixed theme" pin_refused_when_fixed
# Opens a card with the command in "$@"; fails while the service answers anything but ok.
card_opens() { [[ $(omarchy-shell ominous "$@") == ok ]]; }
# Pins shiba, opens a card with the command in "$@" ("test" or "preview" and its phase), and checks
# the card carried shiba and that it is still next.
card_keeps_pin() {
  [[ $(omarchy-shell ominous theme shuffle) == "playful theme: shuffle"* ]] || return 1
  [[ $(omarchy-shell ominous pin "shiba") == "next: shiba"* ]] || return 1
  # The pinned character's file may still be loading: the card waits for it ("not ready yet").
  wait_for 25 card_opens "$@" && wait_for 15 overlay_open || return 1
  local card; card=$(jsonget "d['cardCharacter']")
  hide; wait_for 15 overlay_closed
  [[ $card == shiba ]] || { echo "the card carried $card" >&2; return 1; }
  [[ $(omarchy-shell ominous next) == "next: shiba"* ]]
}
check "pin shiba, then test: the card carries shiba and it is still next" card_keeps_pin test
check "pin shiba, then preview: the card carries shiba and it is still next" card_keeps_pin preview "relaxed playful"
exclude_round_trip() {
  [[ $(omarchy-shell ominous exclude "boss") == "boss excluded"* ]] || return 1
  [[ $(omarchy-shell ominous excluded) == "excluded: boss;"* ]] || return 1
  [[ $(jsonget "d['excluded']") == "['boss']" ]] || return 1
  [[ $(omarchy-shell ominous include "boss") == "boss back in the pool"* ]] || return 1
  [[ $(omarchy-shell ominous excluded) == "excluded: none;"* ]]
}
check "exclude boss, excluded lists it, include boss puts it back" exclude_round_trip
exclude_too_few() {
  omarchy-shell ominous exclude "boss" >/dev/null
  [[ $(omarchy-shell ominous exclude "shiba") == *"fewer than two"* ]] && [[ $(jsonget "d['excluded']") == "['boss']" ]]; local r=$?
  omarchy-shell ominous include "boss" >/dev/null; return $r
}
check "an exclusion that would leave one character is refused" exclude_too_few
defaults_change_nothing() {
  local before after out
  before=$(md5sum "$SERVICE" | cut -d' ' -f1)
  out=$(omarchy-shell ominous defaults)
  [[ $(omarchy-shell ominous adopt "99") == "unknown defaults"* ]] || return 1
  settle; after=$(md5sum "$SERVICE" | cut -d' ' -f1)
  [[ $out == "your defaults: epoch "* && $before == "$after" ]]
}
check "defaults prints, and it and a refused adopt change nothing" defaults_change_nothing
# Whether no theme is excluded.
none_excluded() { [[ $(jsonget "d['excluded']") == "[]" ]]; }
exclude_then_hand_edit() {
  local r=1
  settle; keep "$SERVICE"
  if [[ $(omarchy-shell ominous exclude "boss") == "boss excluded"* ]]; then
    settle; cp -p "$BK/kept" "$SERVICE"
    wait_for 10 none_excluded && r=0
  fi
  omarchy-shell ominous include "boss" >/dev/null; put_back "$SERVICE"; return $r
}
check "exclude boss, then the service.json from before written back: nothing is excluded" exclude_then_hand_edit
want characters && { omarchy-shell ominous theme reset >/dev/null; settle; }

# ---- preview
block "preview"
usage_on_bad_phase() { [[ $(omarchy-shell ominous preview "bogus") == usage:* ]]; }
check "preview rejects an unknown phase" usage_on_bad_phase

preview_opens() {
  [[ $(omarchy-shell ominous preview "$1") == ok ]] && wait_for 15 overlay_open || return 1
  hide; wait_for 15 overlay_closed
}
for phase in relaxed tense angry; do
  for mode in professional playful; do
    check "preview $phase $mode opens and closes" preview_opens "$phase $mode"
  done
done
# What the user keeps: ominous.json and the state files, as one sum.
kept_sum() { cat "$CONFIG" "$STATE_DIR"/*.json 2>/dev/null | md5sum | cut -d' ' -f1; }
preview_in_language() {
  local before; before=$(kept_sum)
  preview_opens "angry playful lang=en Weekly sync" && [[ $(kept_sum) == "$before" ]]
}
check "preview with lang=en opens and closes, and writes nothing" preview_in_language
preview_unknown_language() {
  [[ $(omarchy-shell ominous preview "angry lang=xx") == 'no texts in "xx"; lang= takes one of: '*en,* ]] || return 1
  sleep 1; overlay_closed
}
check "preview refuses a language without texts, and opens nothing" preview_unknown_language
check "a very long title still opens" preview_opens "relaxed playful $(printf 'word%.0s ' {1..60})Supercalifragilisticexpialidocious_without_spaces"

# ---- an unrecognized link
block "link"
UNKNOWN_LINK=https://evil.example/ominous-live-check
# Summons a card for a meeting whose link is not in the join hosts.
summon_unknown_link() {
  local payload
  payload=$(python3 -c 'import json, sys, time; n = time.time() * 1000; print(json.dumps({"title": "Live check", "startMs": n + 600000, "endMs": n + 1800000, "leadSeconds": 900, "url": sys.argv[1]}))' "$UNKNOWN_LINK")
  omarchy-shell shell summon "$ID" "$payload" >/dev/null
}
unknown_link_opens() {
  summon_unknown_link && wait_for 15 overlay_open || return 1
  hide; wait_for 15 overlay_closed
}
check "a card with an unrecognized link opens and closes" unknown_link_opens

# ---- a note about a calendar change
block "closing"
# Summons a card with a "removed" note that closes by itself after $1 seconds. Real alerts are
# held first, so none replaces this card (the caller ends the hold).
summon_closing() {
  local payload
  [[ $(omarchy-shell ominous hold 60) == ok ]] || return 1
  payload=$(python3 -c 'import json, sys, time; n = time.time() * 1000; print(json.dumps({"title": "Live check", "startMs": n + 600000, "endMs": n + 1800000, "leadSeconds": 900, "notice": {"kind": "removed", "closeInSeconds": int(sys.argv[1])}}))' "$1")
  omarchy-shell shell summon "$ID" "$payload" >/dev/null
}
closes_after_countdown() {
  if ! { summon_closing 2 && wait_for 15 overlay_open; }; then omarchy-shell ominous hold 0 >/dev/null; return 1; fi
  wait_for 20 overlay_closed; local r=$?
  omarchy-shell ominous hold 0 >/dev/null; return $r
}
check "a card with a closing note closes at the end of its countdown" closes_after_countdown

# ---- an agenda refresh (opt-in)
block "refresh"
# Prints when the service last read the agenda.
last_fetch() { jsonget "d['lastFetch']"; }
# Whether the agenda was read again since FETCH_BEFORE.
fetched_since() { [[ $(last_fetch) != "$FETCH_BEFORE" ]]; }
# Opens a card with `test`, waits for the next agenda refresh (once a minute), and checks the card
# is still there: the follow-up only touches agenda cards. On failure the last stderr line says
# what was seen: the summon answer, the card after the summon, lastFetch before and after the
# wait, lastError, and the card before it is closed.
stays_across_refresh() {
  local answer="" opened=no after="-" error="-" open_end=no r=1
  FETCH_BEFORE="-"
  {
    answer=$(omarchy-shell ominous test)
    if [[ $answer == ok ]] && wait_for 15 overlay_open; then
      opened=yes
      # Read once the card is up, so the refresh waited for comes after it opened.
      FETCH_BEFORE=$(last_fetch)
      if wait_for 450 fetched_since; then
        sleep 1
        overlay_open && { open_end=yes; r=0; }
      else
        overlay_open && open_end=yes
      fi
      after=$(last_fetch); error=$(jsonget "d['lastError']")
      hide; wait_for 15 overlay_closed
    fi
  } 2>/dev/null
  ((r == 0)) || echo "summon=${answer:-none} open_after_summon=$opened lastFetch_before=$FETCH_BEFORE lastFetch_after=$after lastError=${error:-none} open_before_hide=$open_end" >&2
  return $r
}
if ((REFRESH)) && want refresh; then
  check "a test card stays open across an agenda refresh" stays_across_refresh
elif want refresh; then
  echo "SKIP a test card stays open across an agenda refresh (needs --refresh)"
fi

# ---- holding real alerts
block "hold"
holds_and_ends() {
  [[ $(omarchy-shell ominous hold 5) == ok ]] && hold_between 1 5 || return 1
  [[ $(omarchy-shell ominous hold 0) == "hold ended" ]] && hold_between 0 0
}
check "hold 5 holds, hold 0 ends it" holds_and_ends
refuses_bad() {
  omarchy-shell ominous hold 30 >/dev/null; local a b
  a=$(omarchy-shell ominous hold 61) b=$(omarchy-shell ominous hold abc)
  [[ $a == *"0 to 60"* && $b == *"0 to 60"* ]] && hold_between 28 30; local r=$?
  omarchy-shell ominous hold 0 >/dev/null; return $r
}
check "hold refuses 61 and abc and keeps the running hold" refuses_bad
renews() {
  omarchy-shell ominous hold 10 >/dev/null; sleep 2; omarchy-shell ominous hold 60 >/dev/null
  hold_between 58 60; local r=$?
  omarchy-shell ominous hold 0 >/dev/null; return $r
}
check "a new hold replaces the time left" renews
test_during_hold() {
  omarchy-shell ominous hold 30 >/dev/null
  [[ $(omarchy-shell ominous test) == ok ]] && wait_for 15 overlay_open && hold_between 1 30; local r=$?
  hide; wait_for 15 overlay_closed; omarchy-shell ominous hold 0 >/dev/null; return $r
}
check "test opens a card during a hold and the hold stays" test_during_hold
ends_by_itself() { omarchy-shell ominous hold 2 >/dev/null && sleep 3 && hold_between 0 0; }
check "a hold ends by itself" ends_by_itself

# ---- the panel demo (it opens the bar panel on the focused monitor, which takes the keyboard)
block "demo"
# Prints the seconds left in the demo.
demo_left() { jsonget "d['demoSeconds']"; }
# Whether the demo has $1 to $2 seconds left.
demo_between() { local s; s=$(demo_left) && ((s >= $1 && s <= $2)); }
# Whether no demo runs: no scene, no time left, no panel rectangle.
no_demo() { [[ $(jsonget "(d['demoScene'], d['demoSeconds'], d['demoPanel'])") == "('', 0, None)" ]]; }
# Whether the demo runs scene $1.
demo_is() { [[ $(jsonget "d['demoScene']") == "$1" ]]; }
# Prints the focused monitor's name.
focused_monitor() { hyprctl monitors -j | python3 -c 'import json,sys; print(next(m["name"] for m in json.load(sys.stdin) if m["focused"]))'; }
# Whether a panel of the shell is open on monitor $1 (every panel of the shell has this layer).
panel_on() {
  hyprctl layers -j | python3 -c '
import json, sys
levels = json.load(sys.stdin).get(sys.argv[1], {}).get("levels", {})
sys.exit(0 if any(l["namespace"] == "omarchy-keyboard-panel" for ls in levels.values() for l in ls) else 1)' "$1"
}
# Whether no panel of the shell is open on monitor $1.
no_panel_on() { ! panel_on "$1"; }
# Whether status shows the panel's rectangle.
demo_panel_shown() { [[ $(jsonget "d['demoPanel'] is not None") == True ]]; }

check "outside a demo, status shows no scene, no time and no panel" no_demo
demo_runs() {
  [[ $(omarchy-shell ominous demo "more 30") == ok ]] && demo_is more && demo_between 28 30; local r=$?
  omarchy-shell ominous demo 0 >/dev/null; return $r
}
check "demo more 30 runs the scene for 30 s" demo_runs
demo_replaced() {
  omarchy-shell ominous demo "basic 60" >/dev/null
  [[ $(omarchy-shell ominous demo "strategy 20") == ok ]] && demo_is strategy && demo_between 18 20; local r=$?
  omarchy-shell ominous demo 0 >/dev/null; return $r
}
check "a new demo replaces the scene and the time left" demo_replaced
demo_refuses_bad() {
  local a r=0
  omarchy-shell ominous demo "strategy 20" >/dev/null || return 1
  for a in "party 30" "more 61" "more 0" "more 1.5" "more" "abc" ""; do
    [[ $(omarchy-shell ominous demo "$a") == *"basic, more, strategy, changed"* ]] || { echo "demo \"$a\" was not refused" >&2; r=1; }
  done
  # With no argument at all the shell's IPC refuses the call before the service sees it.
  omarchy-shell ominous demo >/dev/null 2>&1 && { echo "demo with no argument was not refused" >&2; r=1; }
  demo_is strategy && demo_between 15 20 || r=1
  omarchy-shell ominous demo 0 >/dev/null; return $r
}
check "demo refuses bad arguments and keeps the running demo" demo_refuses_bad
demo_in_language() {
  local before r=0; before=$(kept_sum)
  [[ $(omarchy-shell ominous demo "basic 20 lang=en") == ok && $(jsonget "d['demo']['language']") == en ]] || r=1
  [[ $(omarchy-shell ominous demo "more 30 lang=xx") == 'no texts in "xx"; '* ]] || r=1
  demo_is basic && demo_between 15 20 && [[ $(jsonget "d['demo']['language']") == en ]] || r=1
  omarchy-shell ominous demo "basic 20" >/dev/null; [[ -z $(jsonget "d['demo']['language']") ]] || r=1
  omarchy-shell ominous demo 0 >/dev/null; [[ $(kept_sum) == "$before" ]] || r=1
  return $r
}
check "demo with lang=en: status names it, an unknown one changes nothing, the next demo has none" demo_in_language
demo_ends_early() {
  omarchy-shell ominous demo "basic 30" >/dev/null
  [[ $(omarchy-shell ominous demo 0) == "demo ended" ]] && no_demo && [[ $(jsonget "'demo' in d") == False ]]
}
check "demo 0 ends the demo, and status is the user's again" demo_ends_early
demo_ends_by_itself() { omarchy-shell ominous demo "basic 2" >/dev/null && sleep 7 && no_demo; }
check "a demo ends by itself" demo_ends_by_itself
demo_ends_in_hold() {
  omarchy-shell ominous hold 60 >/dev/null && omarchy-shell ominous demo "basic 2" >/dev/null || return 1
  sleep 7; no_demo && hold_between 1 60; local r=$?
  omarchy-shell ominous hold 0 >/dev/null; return $r
}
check "a demo ends by itself during a hold, and the hold stays" demo_ends_in_hold
demo_with_hold() {
  omarchy-shell ominous hold 60 >/dev/null && omarchy-shell ominous demo "basic 30" >/dev/null || return 1
  hold_between 55 60 && demo_between 25 30; local r=$?
  omarchy-shell ominous demo 0 >/dev/null; omarchy-shell ominous hold 0 >/dev/null; return $r
}
check "a hold and a demo together: both report their own time" demo_with_hold
demo_real_data_out() {
  local r=0
  omarchy-shell ominous set 'calendars ["live-check-calendar"]' >/dev/null && omarchy-shell ominous set 'joinHostsAdd ["live-check.example"]' >/dev/null || return 1
  omarchy-shell ominous demo "basic 20" >/dev/null || r=1
  omarchy-shell ominous status > "$BK/demo.out" || r=1
  grep -q live-check "$BK/demo.out" && { echo "a value of the user's reached the demo status" >&2; r=1; }
  python3 -c '
import json, os, sys
d = json.load(open(sys.argv[1]))
ok = ([c["value"] for c in d["calendarList"]] == ["personal", "work@example.com"]
      and set(d["config"]["calendars"]) <= {"personal", "work@example.com"}
      and d["config"]["joinHostsAdd"] == [] and d["config"]["joinHostsRemove"] == [] and d["config"]["joinServicesRemove"] == []
      and [c["name"] for c in d["characters"]] == sorted(e.name for e in os.scandir(sys.argv[2]) if e.is_dir()))
sys.exit(0 if ok else 1)' "$BK/demo.out" "$(dirname "$0")/../tools/art" || r=1
  omarchy-shell ominous demo 0 >/dev/null
  [[ $(jsonget "d['config']['calendars']") == "['live-check-calendar']" ]] || r=1
  omarchy-shell ominous reset "calendars" >/dev/null; omarchy-shell ominous reset "joinHostsAdd" >/dev/null
  return $r
}
check "a demo lists only its fixed calendars, the built-in hosts and the shipped characters" demo_real_data_out
demo_refuses_changes() {
  local lead before r=0 c a
  lead=$(jsonget "d['config']['leadSeconds']"); before=$(sum_of "$OVERRIDES")
  omarchy-shell ominous demo "basic 20" >/dev/null || return 1
  for c in 'set|leadSeconds 120' 'test|' 'adopt|latest'; do
    if [[ -n ${c#*|} ]]; then a=$(omarchy-shell ominous "${c%%|*}" "${c#*|}"); else a=$(omarchy-shell ominous "${c%%|*}"); fi
    [[ $a == "demo running: nothing changed" ]] || { echo "${c%%|*} answered: $a" >&2; r=1; }
  done
  [[ $(omarchy-shell ominous defaults) == "your defaults: epoch "* ]] || r=1
  overlay_closed || r=1
  omarchy-shell ominous demo 0 >/dev/null; settle
  [[ $(jsonget "d['config']['leadSeconds']") == "$lead" && $(sum_of "$OVERRIDES") == "$before" ]] || r=1
  hide; wait_for 15 overlay_closed; return $r
}
check "during a demo set, test and adopt are refused and defaults prints" demo_refuses_changes
demo_opens_panel() {
  local mon r=0 more basic
  mon=$(focused_monitor)
  omarchy-shell ominous demo "more 5" >/dev/null && wait_for 25 demo_panel_shown || return 1
  [[ $(jsonget "d['demoPanel']['monitor']") == "$mon" ]] && panel_on "$mon" || r=1
  more=$(jsonget "d['demoPanel']['height']")
  # It closes by itself: the demo ends at the service's next check, within 5 s of its end.
  wait_for 60 no_panel_on "$mon" && no_demo || r=1
  omarchy-shell ominous demo "basic 10" >/dev/null && wait_for 25 demo_panel_shown || return 1
  basic=$(jsonget "d['demoPanel']['height']")
  ((more > basic)) || { echo "the panel with More settings open ($more) is not taller than closed ($basic)" >&2; r=1; }
  omarchy-shell ominous demo 0 >/dev/null
  no_demo && wait_for 25 no_panel_on "$mon" || r=1
  return $r
}
check "a demo opens the panel on the focused monitor with its look, reports it, and closes it" demo_opens_panel

# ---- keys (opt-in)
block "keys"
state_mode_is() { [[ $(python3 -c "import json;print(json.load(open('$STATE'))['mode'])" 2>/dev/null) == "$1" ]]; }
if ((KEYS)) && want keys; then
  if command -v wtype >/dev/null; then
    rm -f "$STATE"; settle
    omarchy-shell ominous preview "relaxed professional" >/dev/null
    # Never type unless the card is up: the keys would go to whatever has focus.
    if wait_for 15 overlay_open; then
      sleep 0.3   # the card asks for keyboard focus a moment after it appears; its guard lasts a full second
      wtype m; sleep 1.4
      check "M inside the first second is ignored" test ! -f "$STATE"
      wtype m; sleep 1
      check "M toggles to playful and saves it" state_mode_is playful
      wtype m; sleep 1
      check "M toggles back to professional and saves it" state_mode_is professional
    else
      check "the card opened for the key checks" false
    fi
    hide; wait_for 15 overlay_closed
    # The card's M after the service saved the mode itself: status follows, not only state.json.
    m_after_mode_command() {
      local r=1
      keep "$STATE"
      echo '{"mode":"playful"}' > "$STATE"
      if wait_for 10 mode_is playful && [[ $(omarchy-shell ominous mode "professional") == "mode: professional"* ]] \
        && wait_for 10 mode_is professional \
        && omarchy-shell ominous preview "relaxed professional" >/dev/null && wait_for 15 overlay_open; then
        sleep 1.4   # past the input guard
        wtype m
        wait_for 10 mode_is playful && r=0
      fi
      hide; wait_for 15 overlay_closed
      put_back "$STATE"; return $r
    }
    check "mode professional, then M on the card: status reports playful" m_after_mode_command
    # Both writers of state.json in turn: the service saves again the text it wrote before the card's.
    mode_after_m() {
      local r=1
      keep "$STATE"
      if omarchy-shell ominous mode "professional" >/dev/null && wait_for 10 state_mode_is professional \
        && omarchy-shell ominous preview "relaxed professional" >/dev/null && wait_for 15 overlay_open; then
        sleep 1.4   # past the input guard
        wtype m
        # `mode` saves nothing while the service still has professional.
        wait_for 10 mode_is playful && omarchy-shell ominous mode "professional" >/dev/null \
          && settle && state_mode_is professional && mode_is professional && r=0
      fi
      hide; wait_for 15 overlay_closed
      put_back "$STATE"; return $r
    }
    check "mode professional, M on the card, mode professional: state.json gives professional" mode_after_m
    # The card read playful as it opened, and M writes playful: the file changed in between.
    m_after_hand_edit() {
      local r=1
      keep "$STATE"
      echo '{"mode":"playful"}' > "$STATE"
      if wait_for 10 mode_is playful && omarchy-shell ominous preview "relaxed professional" >/dev/null && wait_for 15 overlay_open; then
        echo '{"mode":"professional"}' > "$STATE"
        wait_for 10 mode_is professional
        sleep 1.4   # past the input guard
        wtype m
        wait_for 10 mode_is playful && state_mode_is playful && r=0
      fi
      hide; wait_for 15 overlay_closed
      put_back "$STATE"; return $r
    }
    check "state.json changed while a card is open, then M: playful in the file and in status" m_after_hand_edit
    # Someone still typing when the card appears stays guarded: a space every 300 ms for two
    # seconds does nothing, and the first space after a one-second pause dismisses the card.
    typing_keeps_guard() {
      summon_unknown_link && wait_for 15 overlay_open || return 1
      sleep 0.3
      for _ in 1 2 3 4 5 6 7; do wtype -k space; sleep 0.3; done
      overlay_open || return 1
      sleep 1.4
      wtype -k space
      wait_for 15 overlay_closed
    }
    check "typing keeps the card guarded until a one-second pause" typing_keeps_guard
    hide; wait_for 15 overlay_closed
    # Enter on an unrecognized link dismisses the card and opens nothing: the link would show
    # in the command line of the browser launcher.
    enter_dismisses_unknown_link() {
      summon_unknown_link && wait_for 15 overlay_open || return 1
      sleep 1.4   # past the input guard
      wtype -k Return
      wait_for 15 overlay_closed || return 1
      sleep 1; ! pgrep -f 'omarchy-launch-browser.*ominous-live-check' >/dev/null
    }
    check "Enter on an unrecognized link dismisses it and opens nothing" enter_dismisses_unknown_link
    hide; wait_for 15 overlay_closed
    # Esc closes a card counting down at once, long before its countdown ends.
    esc_closes_countdown() {
      # Held, so the key can only reach this card, never a real alert that replaced it.
      if ! { summon_closing 20 && wait_for 15 overlay_open; }; then omarchy-shell ominous hold 0 >/dev/null; return 1; fi
      sleep 1.4   # past the input guard
      wtype -k Escape
      wait_for 10 overlay_closed; local r=$?
      omarchy-shell ominous hold 0 >/dev/null; return $r
    }
    check "Esc closes a card counting down at once" esc_closes_countdown
    hide
  else
    echo "SKIP key checks: wtype not installed"
  fi
fi

# ---- afterwards
block ""
check "ominous.json was not modified" test "$sum_before" = "$(md5sum "$CONFIG" 2>/dev/null | cut -d' ' -f1)"
check "no overlay is left open" overlay_closed

names=""; for f in "${failed[@]}"; do [[ -n $f ]] && names+="${names:+; }$f"; done
echo "live: $pass passed, $fail failed${names:+ [$names]}"
((fail == 0))
