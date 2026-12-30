# shellcheck shell=bash
# The capture helpers shared by the scripts that photograph the card or the bar panel, or that
# need the Omarchy theme in use: tools/shoot-card.sh, tools/shoot-panel.sh, tools/make-preview.sh,
# tools/make-doc-images.sh and tests/theme-check.sh source it; it is never run on its own.
# tests/tools.test.mjs ties CAPTURE_HOLD_SECONDS to HOLD_MAX_SECONDS of logic/card.mjs and ALERT_LAYER to
# the namespace in Alert.qml, and checks that the scripts that source it write neither value.

# Seconds of each hold of real alerts: the longest hold the plugin takes (HOLD_MAX_SECONDS).
CAPTURE_HOLD_SECONDS=60
# The card's layer namespace on Hyprland (WlrLayershell.namespace in Alert.qml).
ALERT_LAYER=ominous-alert

# Whether real alerts are now held for CAPTURE_HOLD_SECONDS more.
can_hold() { [[ $(omarchy-shell ominous hold "$CAPTURE_HOLD_SECONDS" 2>/dev/null) == ok ]]; }

#######################################
# Holds real alerts for CAPTURE_HOLD_SECONDS more, or stops the run when the plugin cannot.
# Outputs:
#   Why the run stopped, on stderr.
#######################################
hold_alerts() {
  can_hold && return 0
  echo "the running plugin cannot hold alerts: restart the shell" >&2
  exit 1
}

#######################################
# Whether a card of this plugin is on any monitor.
# Globals:
#   ALERT_LAYER
# Returns:
#   0 when the card's layer is on screen, or when Hyprland cannot say (so a doubt never counts
#   as a clear screen); 1 otherwise.
#######################################
alert_layer_up() {
  local layers
  layers=$(hyprctl layers -j 2>/dev/null) || return 0
  python3 -c '
import json, sys
try:
    d = json.loads(sys.argv[1])
    sys.exit(1 if not any(l["namespace"] == sys.argv[2] for v in d.values() for ls in v["levels"].values() for l in ls) else 0)
except Exception:
    sys.exit(0)' "$layers" "$ALERT_LAYER"
}

#######################################
# Prints the file of an installed font, or stops the run when fontconfig only has a stand-in.
# Arguments:
#   The family and style, as fc-match reads them (e.g. "JetBrainsMono Nerd Font:style=Bold").
# Outputs:
#   The font file's path; the reason on stderr when it is missing.
#######################################
font_file() {
  local file family
  file=$(fc-match -f '%{file}' "$1") family=$(fc-match -f '%{family}' "$1")
  [[ $family == *"${1%%:*}"* && -f $file ]] && { echo "$file"; return; }
  echo "font missing: $1 (Omarchy's default font)" >&2
  exit 1
}

# Prints the shipped characters, one per line: the folders of tools/art/, which the themes are drawn from.
shipped_characters() {
  local d
  for d in "$(dirname "${BASH_SOURCE[0]}")"/art/*/; do [[ -d $d ]] || continue; d=${d%/}; echo "${d##*/}"; done
}

# Prints the name of the Omarchy theme in use; nothing when it cannot be read.
omarchy_theme_name() { cat "$HOME/.local/state/omarchy/current/theme.name" 2>/dev/null; }

# Prints Omarchy's language as the shell reads it, from OMARCHY_LANGUAGE_FILE when it is set; nothing without Omarchy.
omarchy_language() { omarchy language 2>/dev/null; }

#######################################
# Stops the run unless Omarchy is in English: the pictures of the README, the docs and the
# marketplace show the English texts.
# Outputs:
#   Why the run stopped, on stderr.
#######################################
need_english() {
  local code
  code=$(omarchy_language)
  [[ $code == en ]] && return
  echo "the pictures are made with Omarchy in English (now: ${code:-unknown}); set it with 'omarchy language en' and run again" >&2
  exit 1
}
