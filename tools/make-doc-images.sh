#!/usr/bin/env bash
# Writes the pictures of the README and docs/ into docs/images/, from synthetic data only.
#   tools/make-doc-images.sh [cards] [panels] [art]      (no part named: all three)
#
#   cards   card-professional.png (classic, tense) and card-playful.png (marine, angry, at its
#           showcase frame), from tools/shoot-card.sh: still cards on an opaque veil.
#   panels  panel-<scene>.png for the four demo scenes, from tools/shoot-panel.sh.
#   art     per playful character (tools/art/<theme>/): <theme>-faces.png (relaxed, then the
#           showcase angry frame), <theme>-film.png (the frames of each phase's `film` in its
#           storyboard.json, captioned) and <theme>-angry.gif (every angry frame at its frameMs,
#           looping). Rendered straight from themes/<theme>.json (tools/render-frames.py): no
#           shell, no screenshot, the same bytes on every run.
#
# Cards and panels take the colors of the Omarchy theme in use, and the pictures were designed
# under `ethereal`: those parts stop with a message under any other theme (switch it yourself;
# the script never does). They need the running shell, grim and ImageMagick, hold real alerts for
# the whole run (renewed before every shot, ended on exit) and open a card or the panel on the
# focused monitor for a few seconds each. `art` runs under any theme, with or without the shell.
# Look at the pictures before committing them.

set -u
cd "$(dirname "$0")/.." || exit 2
OUT=docs/images
BG='#060B1E' FG='#B9A99A' HEAD='#F6C9A0' LABEL='#7D82D9' FRAME='#1E2650'
CELL=3
parts=("$@")
((${#parts[@]})) || parts=(cards panels art)
for p in "${parts[@]}"; do
  case $p in cards|panels|art) ;; *) sed -n '2,2p' "$0"; exit 2 ;; esac
done
for tool in magick python3 fc-match; do command -v $tool >/dev/null || { echo "missing: $tool"; exit 1; }; done
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
mkdir -p "$OUT"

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

#######################################
# Writes a PNG with no time stamps, at the highest compression, so a rerun gives the same bytes.
# Arguments:
#   The ImageMagick arguments, the output file last.
#######################################
png() {
  local n=$#
  magick "${@:1:n-1}" -strip -define png:exclude-chunks=date,time -define png:compression-level=9 "${!n}"
}

#######################################
# Prints a value of a character's files, for the art part.
# Arguments:
#   The theme name and what to print: showcase, ms <phase>, or film <phase> (one
#   "<frame>:<caption>" per line).
#######################################
art_data() {
  python3 -I - "$@" <<'EOF'
import json, sys
name, what = sys.argv[1], sys.argv[2]
if what == "showcase":
    print(json.load(open(f"tools/art/{name}/character.json"))["angry.showcase"])
elif what == "ms":
    print(json.load(open(f"themes/{name}.json"))["phases"][sys.argv[3]].get("frameMs", 500))
elif what == "loopfrom":
    print(json.load(open(f"themes/{name}.json"))["phases"][sys.argv[3]].get("loopFrom", 0))
else:
    for t in json.load(open(f"tools/art/{name}/storyboard.json"))[sys.argv[3]]["film"]:
        print(f"{t['frame']}:{t['caption']}")
EOF
}

#######################################
# The faces, filmstrip and angry animation of one character.
# Globals:
#   TMP, OUT, the colors, CELL, FONT_R, FONT_B
# Arguments:
#   The theme name.
#######################################
art_character() {
  local t=$1 phase
  local d=$TMP/$t
  mkdir -p "$d"
  for phase in relaxed tense angry; do tools/render-frames.py "$t" "$phase" "$CELL" "$d" || exit 1; done
  local frame tile side
  side=$(magick identify -format %w "$d/$t-relaxed-00.ppm") || exit 1

  # Faces: relaxed, an arrow, the showcase angry frame.
  local show
  show=$(art_data "$t" showcase) || exit 1
  show=$(printf %02d "$show")
  local m=$((side / 2)) gap=48
  png -size "$((side * 2 + gap + 32))x$((side + 32))" "xc:$BG" \
    "$d/$t-relaxed-00.ppm" -geometry +16+16 -composite \
    "$d/$t-angry-$show.ppm" -geometry "+$((16 + side + gap))+16" -composite \
    -stroke "$LABEL" -strokewidth 3 -fill none \
    -draw "line $((16 + side + 10)),$((16 + m)) $((16 + side + gap - 10)),$((16 + m))" \
    -draw "polyline $((16 + side + gap - 20)),$((16 + m - 9)) $((16 + side + gap - 10)),$((16 + m)) $((16 + side + gap - 20)),$((16 + m + 9))" \
    "$OUT/$t-faces.png" || exit 1

  # Filmstrip: one row per phase, a header with the frame interval, Intro and Loop labels over
  # their tiles (Still for relaxed), a wider gap between intro and loop, a caption under each tile.
  local rows=() loop_from film ms tiles group groups label g header n
  for phase in relaxed tense angry; do
    loop_from=$(art_data "$t" loopfrom "$phase") || exit 1
    film=$(art_data "$t" film "$phase") || exit 1
    groups=() n=0
    for part in intro loop; do
      tiles=()
      while IFS=: read -r frame caption; do
        if [[ $part == intro && $frame -ge $loop_from ]] || [[ $part == loop && $frame -lt $loop_from ]]; then continue; fi
        tile=$d/tile-$phase-$frame.png
        magick "$d/$t-$phase-$(printf %02d "$frame").ppm" -background "$BG" -fill "$FG" -font "$FONT_R" \
          -pointsize 15 -gravity south -splice 0x24 -annotate +0+4 "$caption" "$tile" || exit 1
        ((${#tiles[@]})) && tiles+=(-size "4x$((side + 24))" "xc:$BG")
        tiles+=("$tile")
      done <<<"$film"
      ((${#tiles[@]})) || continue
      label=Intro
      [[ $part == loop ]] && label=Loop
      [[ $phase == relaxed ]] && label=Still
      group=$d/group-$phase-$part.png
      magick "${tiles[@]}" +append -background "$BG" -fill "$LABEL" -font "$FONT_R" -pointsize 15 \
        -gravity northwest -splice 0x22 -annotate +2+2 "$label" +repage "$group" || exit 1
      ((n++)) && groups+=(-size "28x$((side + 46))" "xc:$BG")
      groups+=("$group")
    done
    header=$phase
    if [[ $phase != relaxed ]]; then
      ms=$(art_data "$t" ms "$phase") || exit 1
      header="$phase  ·  $ms ms a frame"
    fi
    g=$d/row-$phase.png
    magick "${groups[@]}" -background "$BG" -gravity north +append -gravity northwest -font "$FONT_B" \
      -fill "$HEAD" -pointsize 19 -splice 0x30 -annotate +2+4 "$header" +repage "$g" || exit 1
    rows+=("$g")
  done
  png "${rows[@]}" -background "$BG" -gravity northwest -splice 0x14 -append -bordercolor "$BG" -border 16 \
    -fill none -stroke "$FRAME" -strokewidth 2 -draw "roundrectangle 1,1 %[fx:w-2],%[fx:h-2] 14,14" +repage \
    "$OUT/$t-film.png" || exit 1
  local width; width=$(magick identify -format %w "$OUT/$t-film.png")
  ((width <= 830)) || { echo "$OUT/$t-film.png is $width px wide, more than 830" >&2; exit 1; }

  # The angry phase, every frame at its interval, looping (GIF delays are in hundredths).
  ms=$(art_data "$t" ms angry) || exit 1
  local delay=$(((ms + 5) / 10))
  magick -delay "$delay" -loop 0 "$d/$t-angry-"*.ppm -layers Optimize "$OUT/$t-angry.gif" || exit 1
  echo "$OUT/$t-faces.png $OUT/$t-film.png $OUT/$t-angry.gif"
}

#######################################
# Stops the run unless the Omarchy theme in use is ethereal: the card and panel pictures take
# its colors.
#######################################
need_ethereal() {
  local name
  name=$(cat "$HOME/.local/state/omarchy/current/theme.name" 2>/dev/null)
  [[ $name == ethereal ]] && return
  echo "the card and panel pictures are made under the Omarchy theme ethereal (now: ${name:-unknown}); switch to it, or run only: $0 art" >&2
  exit 1
}

#######################################
# Holds real alerts for 60 s more, or stops the run when the plugin cannot.
#######################################
hold_alerts() {
  [[ $(omarchy-shell ominous hold 60 2>/dev/null) == ok ]] && return 0
  echo "the running plugin cannot hold alerts: restart the shell" >&2
  exit 1
}

#######################################
# Whether the command line asks for a part (all three when it names none).
# Arguments:
#   The part: cards, panels or art.
#######################################
want() { [[ " ${parts[*]} " == *" $1 "* ]]; }

if want cards || want panels; then
  need_ethereal
  omarchy-shell ominous status >/dev/null 2>&1 || { echo "the shell does not answer; is the plugin enabled?" >&2; exit 1; }
  hold_alerts
  export OMINOUS_HOLD_OWNER=1
  trap 'omarchy-shell -q ominous hold 0 2>/dev/null; omarchy-shell -q ominous demo 0 2>/dev/null; echo "real alerts released" >&2; rm -rf "$TMP"' EXIT
  echo "real alerts held while the pictures are taken" >&2
fi

if want cards; then
  hold_alerts
  tools/shoot-card.sh marine professional tense "$TMP/pro.png" >/dev/null || exit 1
  png "$TMP/pro.png" "$OUT/card-professional.png"
  hold_alerts
  OMINOUS_SHOOT_FRAME=$(art_data marine showcase) tools/shoot-card.sh marine playful angry "$TMP/play.png" >/dev/null || exit 1
  png "$TMP/play.png" "$OUT/card-playful.png"
  echo "$OUT/card-professional.png $OUT/card-playful.png"
fi

if want panels; then
  for scene in basic more strategy changed; do
    hold_alerts
    tools/shoot-panel.sh "$scene" "$TMP/panel.png" >/dev/null || exit 1
    png "$TMP/panel.png" "$OUT/panel-$scene.png"
    echo "$OUT/panel-$scene.png"
  done
fi

if want art; then
  FONT_R=$(font_file "JetBrainsMono Nerd Font:style=Regular") || exit 1
  FONT_B=$(font_file "JetBrainsMono Nerd Font:style=Bold") || exit 1
  for dir in tools/art/*/; do
    [[ -f $dir/storyboard.json ]] && art_character "$(basename "$dir")"
  done
fi
