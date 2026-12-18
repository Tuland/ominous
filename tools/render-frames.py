#!/usr/bin/env python3
"""Renders a theme's sprite frames as pictures, exactly as the card draws them.

    tools/render-frames.py <theme> <phase> <cell> <outdir> [--bg '#060B1E']

<theme> is a shipped theme name (themes/<theme>.json) or a path to a theme file. Writes one PPM
file per frame of the phase, <outdir>/<theme>-<phase>-NN.ppm, each cell a <cell>-pixel square
over the background color; a color with alpha (#rrggbbaa) is blended over it, transparent cells
show it. ImageMagick reads PPM, so tools/make-doc-images.sh and tools/make-preview.sh compose
these frames without a screenshot. Only fixed colors are drawn: a palette entry naming a theme
role (accent, urgent...) stops the script, since its color depends on the Omarchy theme.
"""
import json
import os
import re
import sys
from typing import Any

THEMES_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "themes")
PHASES = ("relaxed", "tense", "angry")
HEX = re.compile(r"^#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$")

RGB = tuple[int, int, int]


def parse_hex(color: str) -> tuple[RGB, float]:
    """Reads a #rrggbb or #rrggbbaa color.

    Args:
        color: The color as the theme file writes it.

    Returns:
        The red, green and blue values and the opacity from 0 to 1.

    Raises:
        ValueError: When the text is not such a color.
    """
    m = HEX.match(color)
    if not m:
        raise ValueError(f"not a fixed color: {color!r}")
    h = m.group(1)
    alpha = int(m.group(2), 16) / 255 if m.group(2) else 1.0
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)), alpha


def palette_over(palette: dict[str, str], bg: RGB) -> dict[str, RGB]:
    """Turns a theme palette into opaque colors over a background.

    Args:
        palette: One character to a color, as in the theme file.
        bg: The background color.

    Returns:
        One character to its color blended over the background; transparent cells get the
        background itself.
    """
    out: dict[str, RGB] = {}
    for ch, color in palette.items():
        if color == "transparent":
            out[ch] = bg
            continue
        rgb, a = parse_hex(color)
        r, g, b = (round(v * a + w * (1 - a)) for v, w in zip(rgb, bg))
        out[ch] = (r, g, b)
    return out


def render(rows: list[str], colors: dict[str, RGB], cell: int, bg: RGB) -> bytes:
    """Draws one frame as a binary PPM picture.

    Args:
        rows: The frame's text rows.
        colors: One character to its opaque color (palette_over).
        cell: The side of a cell, in pixels.
        bg: The color of a character the palette does not name.

    Returns:
        The PPM file's bytes.
    """
    width = max((len(r) for r in rows), default=0) * cell
    buf = bytearray()
    for row in rows:
        line = bytearray()
        for ch in row.ljust(width // cell if cell else 0):
            line += bytes(colors.get(ch, bg)) * cell
        buf += bytes(line) * cell
    return b"P6 %d %d 255\n" % (width, len(rows) * cell) + bytes(buf)


def load_theme(name: str) -> tuple[str, dict[str, Any]]:
    """Reads a theme by shipped name or by path.

    Args:
        name: A shipped theme's name, or a path to a theme file.

    Returns:
        The theme's short name (the file name without .json) and its JSON object.
    """
    path = name if os.path.isfile(name) else os.path.join(THEMES_DIR, name + ".json")
    with open(path, encoding="utf-8") as f:
        theme: dict[str, Any] = json.load(f)
    return os.path.splitext(os.path.basename(path))[0], theme


def main(argv: list[str]) -> int:
    """Renders the frames the command line asks for.

    Args:
        argv: The arguments after the script's name.

    Returns:
        The exit status: 0 when every frame is written, 2 on a usage error.
    """
    bg_text = "#060B1E"
    if "--bg" in argv:
        i = argv.index("--bg")
        if i + 1 >= len(argv):
            print("--bg needs a color", file=sys.stderr)
            return 2
        bg_text = argv[i + 1]
        argv = argv[:i] + argv[i + 2:]
    if len(argv) != 4 or argv[1] not in PHASES or not argv[2].isdigit() or int(argv[2]) < 1:
        print(__doc__.split("\n\n")[1], file=sys.stderr)
        return 2
    name, theme = load_theme(argv[0])
    phase, cell, outdir = argv[1], int(argv[2]), argv[3]
    try:
        bg, _ = parse_hex(bg_text)
        colors = palette_over(theme.get("palette", {}), bg)
    except ValueError as e:
        print(f"{name}: {e}", file=sys.stderr)
        return 2
    frames: list[list[str]] = theme.get("phases", {}).get(phase, {}).get("frames", [])
    os.makedirs(outdir, exist_ok=True)
    for i, rows in enumerate(frames):
        with open(os.path.join(outdir, f"{name}-{phase}-{i:02d}.ppm"), "wb") as f:
            f.write(render(rows, colors, cell, bg))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
