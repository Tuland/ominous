#!/usr/bin/env bash
# Builds preview.png (the marketplace picture, 1600x900) from the plugin's own rendering.
#   tools/make-preview.sh            needs the running shell, grim, ImageMagick and python3
#
# The layout: the title and tagline top left, the shiba's and the boss's faces under them
# (relaxed, an arrow, the showcase angry frame of tools/art/<theme>/character.json), rendered
# straight from the theme files (tools/render-frames.py); on the right the marine's relaxed card
# behind its angry card (the showcase frame), still cards from tools/shoot-card.sh, and a quiet
# hint with an arrow to the relaxed card's mode switch. Behind it all, tools/preview/background.jpg
# (its origin in tools/preview/background.md). Only the pixels of the relaxed card's own color
# turn see-through (60 %), so it reads as behind; its text, art and border stay opaque.
#
# The cards take the colors of the Omarchy theme in use and the layout's colors were chosen
# under `ethereal`: under any other theme the script writes nothing and says so (switch the
# theme yourself; the script never does). Title, tagline and hint use JetBrains Mono Nerd Font
# (Omarchy's default font); the script stops if it is missing rather than use another font.
# Real alerts are held for the whole run (renewed before each card, ended on exit). Look at the
# result before committing it.

set -u
cd "$(dirname "$0")/.." || exit 2
theme_name=$(cat "$HOME/.local/state/omarchy/current/theme.name" 2>/dev/null)
if [[ $theme_name != ethereal ]]; then
  echo "preview.png is made under the Omarchy theme ethereal (now: ${theme_name:-unknown}); switch to it and run again" >&2
  exit 1
fi
for tool in magick fc-match python3; do command -v $tool >/dev/null || { echo "missing: $tool"; exit 1; }; done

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
FONT_B=$(font_file "JetBrainsMono Nerd Font:style=Bold") || exit 1
FONT_R=$(font_file "JetBrainsMono Nerd Font:style=Regular") || exit 1

#######################################
# Prints a character's showcase angry frame (tools/art/<theme>/character.json).
# Arguments:
#   The theme name.
#######################################
showcase() {
  python3 -I -c 'import json, sys; print(json.load(open(sys.argv[1]))["angry.showcase"])' "tools/art/$1/character.json"
}

#######################################
# Holds real alerts for 60 s more, or stops the run when the plugin cannot.
#######################################
hold_alerts() {
  [[ $(omarchy-shell ominous hold 60 2>/dev/null) == ok ]] && return 0
  echo "the running plugin cannot hold alerts: restart the shell" >&2
  exit 1
}

TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
omarchy-shell ominous status >/dev/null 2>&1 || { echo "the shell does not answer; is the plugin enabled?" >&2; exit 1; }
hold_alerts
export OMINOUS_HOLD_OWNER=1
trap 'omarchy-shell -q ominous hold 0 2>/dev/null; echo "real alerts released" >&2; rm -rf "$TMP"' EXIT
echo "real alerts held while the cards are photographed" >&2

BG='#060B1E'   # ethereal's background: the card's own color
hold_alerts
tools/shoot-card.sh marine playful relaxed "$TMP/relaxed.png" >/dev/null || exit 1
hold_alerts
OMINOUS_SHOOT_FRAME=$(showcase marine) tools/shoot-card.sh marine playful angry "$TMP/angry.png" >/dev/null || exit 1

# Faces at 4 px a cell (160 px), each on a framed 184 px tile.
for who in shiba boss; do
  tools/render-frames.py "$who" relaxed 4 "$TMP" || exit 1
  tools/render-frames.py "$who" angry 4 "$TMP" || exit 1
  for f in "relaxed 0" "angry $(showcase "$who")"; do
    read -r phase k <<<"$f"
    magick -size 184x184 xc:none -fill '#0B1230' -stroke 'rgba(125,130,217,0.55)' -strokewidth 3 \
      -draw "roundrectangle 1,1 182,182 12,12" "$TMP/$who-$phase-$(printf %02d "$k").ppm" -geometry +12+12 \
      -composite "$TMP/tile-$who-$phase.png"
  done
done

# Both columns span the same band, from top to 817. Right: the hint, the relaxed card behind,
# the angry card in front, lower left, covering the relaxed card from just under its caption.
top=83
rx=791 ry=$((top + 64)) ax=520 ay=$((top + 312))
magick "$TMP/relaxed.png" -filter Lanczos -resize 745x "$TMP/r.png"
magick "$TMP/r.png" \( +clone -fuzz 4% -fill black -opaque "$BG" -fill white +opaque black \
  +level 60%,100% \) -alpha off -compose CopyOpacity -composite "$TMP/r.png"
magick "$TMP/angry.png" -filter Lanczos -resize 950x "$TMP/a.png"
args=(tools/preview/background.jpg -resize '1600x900^' -gravity center -extent 1600x900 +gravity
  "$TMP/r.png" -geometry "+$rx+$ry" -composite
  \( "$TMP/a.png" -background black -shadow 80x18+0+14 \) -geometry "+$((ax - 54))+$((ay - 40))" -composite
  "$TMP/a.png" -geometry "+$ax+$ay" -composite
  -font "$FONT_B" -fill '#F6C9A0' -pointsize 120 -annotate "+64+$((top + 87))" 'Ominous'
  -font "$FONT_R" -fill '#B9A99A' -pointsize 48 -annotate "+64+$((top + 157))" "Meeting alerts\nyou can't miss."
  -font "$FONT_R" -pointsize 26 -fill 'rgba(246,201,160,0.85)' -annotate "+968+$((top + 22))" 'Professional mode, one key away'
  -fill none -stroke 'rgba(246,201,160,0.85)' -strokewidth 3
  -draw "path 'M 1462,$((top + 14)) Q 1493,$((top + 16)) 1493,$((ry + 20))'"
  -draw "path 'M 1483,$((ry + 8)) L 1493,$((ry + 24)) L 1503,$((ry + 8))'" -stroke none)
# The faces, relaxed then angry, with a plain arrow between them.
fx=64 fy=$((top + 326)) gx=56 gy=40 i=0
for who in shiba boss; do
  y=$((fy + i * (184 + gy))) m=$((fy + i * (184 + gy) + 92)) x2=$((fx + 184 + gx))
  args+=("$TMP/tile-$who-relaxed.png" -geometry "+$fx+$y" -composite
    "$TMP/tile-$who-angry.png" -geometry "+$x2+$y" -composite
    -stroke '#7D82D9' -strokewidth 4 -fill none
    -draw "line $((fx + 194)),$m $((x2 - 10)),$m"
    -draw "polyline $((x2 - 22)),$((m - 12)) $((x2 - 10)),$m $((x2 - 22)),$((m + 12))" -stroke none)
  i=$((i + 1))
done
magick "${args[@]}" -strip -define png:exclude-chunks=date,time -define png:compression-level=9 "$TMP/preview.png" || exit 1
size=$(magick identify -format '%wx%h' "$TMP/preview.png")
[[ $size == 1600x900 ]] || { echo "the picture is $size, not 1600x900; preview.png is unchanged" >&2; exit 1; }
mv "$TMP/preview.png" preview.png
echo "wrote preview.png (1600x900); look at it before committing"
