#!/usr/bin/env bash
# Photographs the bar panel in one demo scene, with made-up data only, and nothing else.
#   tools/shoot-panel.sh <basic|more|strategy|changed> <out.png>
# e.g. tools/shoot-panel.sh more /tmp/panel-more.png
#
# It runs `omarchy-shell ominous demo "<scene> 20"`: the bar widget on the focused monitor opens
# its panel with the service's fixed demo data (docs/usage.md, "Commands") and reports where the
# card is in a capture of that monitor (`demoPanel` in `status`). Once that rectangle has stayed
# the same for a second (the card fades in), the script captures the monitor, crops to the
# rectangle and makes the pixels outside its rounded corners transparent: no part of the bar or
# the desktop, and no value of the user's, reaches the picture. Real alerts are held while it
# runs (`omarchy-shell ominous hold`), so none covers the panel; a card already on screen stops
# it, and so does one that appears before the capture. On exit it ends the demo (the panel
# closes) and the hold, printing a line on stderr at both ends. A caller that sets
# OMINOUS_HOLD_OWNER holds and ends the hold itself; this script then only renews it. The panel
# takes the keyboard while it is open, at most 20 s. It opens only on Omarchy's own bar (the
# widget needs the service object); elsewhere the script stops with a message. Needs the running
# shell, grim and ImageMagick.

set -u
cd "$(dirname "$0")/.." || exit 2
[[ $# -eq 2 ]] || { sed -n '2,3p' "$0"; exit 2; }
scene=$1 out=$2
for tool in grim magick python3 hyprctl; do command -v $tool >/dev/null || { echo "missing: $tool"; exit 1; }; done

omarchy-shell ominous status >/dev/null 2>&1 || { echo "the shell does not answer; is the plugin enabled?"; exit 1; }
output=$(hyprctl monitors -j | python3 -c 'import json,sys; print(next(m["name"] for m in json.load(sys.stdin) if m["focused"]))')
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT

#######################################
# Whether a card of this plugin is on any monitor.
# Returns:
#   0 when the `ominous-alert` layer is on screen, or when Hyprland cannot say (so a doubt
#   never counts as a clear screen); 1 otherwise.
#######################################
card_shown() {
  local layers
  layers=$(hyprctl layers -j 2>/dev/null) || return 0
  python3 -c '
import json, sys
try:
    d = json.loads(sys.argv[1])
    sys.exit(1 if not any(l["namespace"] == "ominous-alert" for v in d.values() for ls in v["levels"].values() for l in ls) else 0)
except Exception:
    sys.exit(0)' "$layers"
}

#######################################
# Holds real alerts for 60 s more, or stops the run when the plugin cannot.
# Outputs:
#   Why the run stopped, on stderr.
#######################################
hold_alerts() {
  [[ $(omarchy-shell ominous hold 60 2>/dev/null) == ok ]] && return 0
  echo "the running plugin cannot hold alerts: restart the shell" >&2
  exit 1
}

#######################################
# Prints where the demo's panel card is in a capture of its monitor.
# Outputs:
#   "<monitor> <x> <y> <width> <height> <radius>" from `demoPanel` in `status`; nothing while it
#   is null or the status cannot be read.
#######################################
panel_rect() {
  omarchy-shell ominous status 2>/dev/null | python3 -c '
import json, sys
try:
    p = json.load(sys.stdin).get("demoPanel")
    if isinstance(p, dict):
        print(str(p["monitor"]), *(int(p[k]) for k in ("x", "y", "width", "height", "radius")))
except Exception:
    pass'
}

# Hold first, then look: a real alert can no longer open after the screen is found clear.
if [[ -z ${OMINOUS_HOLD_OWNER:-} ]]; then
  trap 'omarchy-shell -q ominous hold 0 2>/dev/null; echo "real alerts released" >&2; rm -rf "$TMP"' EXIT
  hold_alerts
  echo "real alerts held while the panel is photographed" >&2
else
  hold_alerts
fi
# A card still on screen after 5 s is not ours: stop, and leave it.
for _ in $(seq 25); do card_shown || break; sleep 0.2; done
if card_shown; then echo "a card is on screen: close it and run again" >&2; exit 1; fi
# From here on a demo may run: it ends on exit (the panel closes), before the hold.
if [[ -z ${OMINOUS_HOLD_OWNER:-} ]]; then
  trap 'omarchy-shell -q ominous demo 0 2>/dev/null; omarchy-shell -q ominous hold 0 2>/dev/null; echo "demo ended, real alerts released" >&2; rm -rf "$TMP"' EXIT
else
  trap 'omarchy-shell -q ominous demo 0 2>/dev/null; echo "demo ended" >&2; rm -rf "$TMP"' EXIT
fi

# The service checks the scene: anything it refuses stops the run with its reply.
reply=$(omarchy-shell ominous demo "$scene 20" 2>&1)
[[ $reply == ok ]] || { echo "$reply" >&2; exit 1; }
rect=""
for _ in $(seq 25); do
  rect=$(panel_rect)
  [[ -n $rect ]] && break
  sleep 0.2
done
[[ -n $rect ]] || { echo "the panel did not open on $output: the Ominous icon must be on Omarchy's own bar there" >&2; exit 1; }
read -r monitor x y w h radius <<<"$rect"
[[ $monitor == "$output" ]] || { echo "the panel opened on $monitor, not on the focused $output: run again" >&2; exit 1; }
# The panel slides in; it must then be where it was.
sleep 1
[[ $(panel_rect) == "$rect" ]] || { echo "the panel moved or closed while it settled: run again" >&2; exit 1; }
if card_shown; then echo "a card appeared over the panel: run again" >&2; exit 1; fi
grim -o "$output" "$TMP/full.png" || exit 1
[[ $(panel_rect) == "$rect" ]] || { echo "the panel moved or closed during the capture: run again" >&2; exit 1; }
# Only the panel: what lies outside its rounded corners becomes transparent, its color dropped
# too (CopyOpacity alone keeps it under alpha 0). A round rectangle of radius 0 draws nothing in
# ImageMagick: square corners take a plain one.
shape="roundrectangle 0,0 $((w - 1)),$((h - 1)) $radius,$radius"
((radius > 0)) || shape="rectangle 0,0 $((w - 1)),$((h - 1))"
magick "$TMP/full.png" -crop "${w}x${h}+${x}+${y}" +repage \
  \( -size "${w}x${h}" xc:black -fill white -draw "$shape" \) \
  -alpha off -compose CopyOpacity -composite -background none -alpha background "$out" && echo "$out"
