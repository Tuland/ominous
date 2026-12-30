#!/usr/bin/env bash
# Every check in one command, with a history line per run in tests/results.log.
#   tests/run.sh                  unit (node --test, themes vs tools/draw-themes.py, tools/lint.sh) + live (needs the running shell)
#   tests/run.sh --unit           unit only; needs no shell
#   tests/run.sh --live           live only
#   tests/run.sh --restart --keys --refresh --only <block,...>  passed on to tests/live.sh (see its
#                                 header); results.log marks a partial run with `(only <list>)`,
#                                 and keeps the ready time of a --restart run
#   tests/run.sh --no-writes      the unit tests that write nothing, under Node's permission model
#                                 (no file write, no child process), then the art check; no lint,
#                                 no live checks, no temporary file and no results.log line
# tests/live.sh --dry-run is not passed on: results.log would record a run that did not happen.
cd "$(dirname "$0")/.." || exit 2

UNIT=1; LIVE=1; LIVE_ARGS=(); ONLY=""; NO_WRITES=0; LIVE_ASKED=0
# The test files --no-writes skips: each one imports node:child_process or a function of node:fs
# that writes (tests/tools.test.mjs keeps this list true). The permission model stops any other
# file that writes, so a missing name fails the run loudly instead of writing.
WRITING_TESTS=(agenda calendar-file grid-inspect i18n-folder packaging scripts)
# Prints the usage line and exits 2.
usage() { echo "usage: $0 [--unit|--live|--no-writes] [--restart] [--keys] [--refresh] [--only <block,...>]" >&2; exit 2; }
while (($#)); do
  case $1 in
    --unit) LIVE=0 ;;
    --live) UNIT=0; LIVE_ASKED=1 ;;
    --no-writes) NO_WRITES=1; LIVE=0 ;;
    --restart|--keys|--refresh) LIVE_ARGS+=("$1") ;;
    --only) (($# >= 2)) || usage; ONLY=$2; LIVE_ARGS+=("$1" "$2"); shift ;;
    *) usage ;;
  esac
  shift
done

if ((NO_WRITES)); then
  # The live checks write the user's state files.
  ((LIVE_ASKED || ${#LIVE_ARGS[@]})) && usage
  files=(); skipped=()
  for f in tests/*.test.mjs; do
    name=${f#tests/}; name=${name%.test.mjs}
    if [[ " ${WRITING_TESTS[*]} " == *" $name "* ]]; then skipped+=("$f"); else files+=("$f"); fi
  done
  echo "== unit (no writes)"
  echo "skipped, they write or run a program: ${skipped[*]}"
  # One process (--test-isolation=none), so the permission model also covers the test files;
  # the output stays in a variable, not a temporary file.
  res=$(node --permission --allow-fs-read='*' --test --test-isolation=none --test-reporter=spec "${files[@]}" 2>&1)
  node_rc=$?
  echo "$res"
  echo "== art"
  PYTHONDONTWRITEBYTECODE=1 tools/draw-themes.py --check; art_rc=$?
  echo
  if ((node_rc || art_rc)); then echo "no-writes: FAILED"; exit 1; fi
  echo "no-writes: OK   (not recorded in tests/results.log; tests/run.sh --unit is the gate)"
  exit 0
fi

out=$(mktemp); trap 'rm -f "$out"' EXIT
unit_res="-"; live_res="-"; problems=""; rc=0

if ((UNIT)); then
  echo "== unit"
  # A glob, not a folder: Node before 26 reads a folder argument as a file. The spec reporter
  # gives the summary lines parsed below on every Node version, terminal or not.
  node --test --test-reporter=spec 'tests/*.test.mjs' 2>&1 | tee "$out"
  node_rc=${PIPESTATUS[0]}
  p=$(sed -n 's/^ℹ pass \([0-9]*\).*/\1/p' "$out"); f=$(sed -n 's/^ℹ fail \([0-9]*\).*/\1/p' "$out")
  unit_res="${p:-0}/$(( ${p:-0} + ${f:-1} ))"
  # node's exit status too: a suite that throws while it is being defined shows as ✖ but is in
  # neither the pass nor the fail count.
  if [[ ${f:-1} != 0 || $node_rc != 0 ]]; then
    rc=1
    failed=$(grep -E '^\s*✖' "$out" | sed 's/([0-9.]*ms)//; s/^\s*✖ //' | head -5 | paste -sd';')
    problems+="unit: ${failed:-node exited $node_rc} "
  fi
fi

if ((UNIT)); then
  echo "== art"
  # The playful themes are drawn by tools/draw-themes.py; their JSON must match it.
  if ! tools/draw-themes.py --check; then rc=1; problems+="art: themes differ from tools/draw-themes.py "; fi
  echo "== lint"
  if ! tools/lint.sh; then rc=1; problems+="lint: tools/lint.sh found problems "; fi
fi

if ((LIVE)); then
  echo "== live"
  tests/live.sh "${LIVE_ARGS[@]}" 2>&1 | tee "$out"
  # A usage error (the block names live in live.sh only): nothing ran, so no results.log line.
  ((PIPESTATUS[0] == 2)) && exit 2
  line=$(grep '^live: ' "$out" | tail -1)
  p=$(sed -n 's/^live: \([0-9]*\) passed.*/\1/p' <<<"$line"); f=$(sed -n 's/^live: [0-9]* passed, \([0-9]*\) failed.*/\1/p' <<<"$line")
  # A run with --restart keeps the ready time that live.sh prints.
  ready=$(sed -n 's/^INFO restart: \(ready after .*\)$/\1/p' "$out" | tail -1)
  live_res="${p:-0}/$(( ${p:-0} + ${f:-1} ))${ONLY:+ (only $ONLY)}${ready:+; $ready}"
  if [[ ${f:-1} != 0 ]]; then rc=1; problems+="live: $(sed -n 's/^live: .*failed \[\(.*\)\]$/\1/p' <<<"$line") "; fi
fi

# One line per run: when, which commit (+ -dirty if uncommitted changes), results, what failed.
commit=$(git rev-parse --short HEAD 2>/dev/null || echo none)
[[ -n $(git status --porcelain 2>/dev/null) ]] && commit+="-dirty"
printf '%s\t%s\tunit %s\tlive %s\t%s\n' "$(date -Is)" "$commit" "$unit_res" "$live_res" "${problems:-ok}" >> tests/results.log

echo
echo "unit $unit_res | live $live_res | $([[ $rc == 0 ]] && echo OK || echo FAILED)   (history: tests/results.log)"
exit $rc
