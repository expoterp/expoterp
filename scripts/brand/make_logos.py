"""Generate EverAble logo SVGs with text converted to outlines (no font needed to view them).
Font: Inter Display (SIL Open Font License 1.1, free for commercial use).
Usage: python3 scripts/brand/make_logos.py <font-dir> <out-dir>"""
import sys, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

FONT_DIR, OUT = sys.argv[1], sys.argv[2]
TEAL, TEAL_DARK, GOLD, INK = "#0b5d5b", "#073f3e", "#f2b705", "#1d2433"

def text_path(text, font_file, size, x0=0, y0=0, tracking=0):
    font = TTFont(os.path.join(FONT_DIR, font_file))
    gs, cmap, hmtx = font.getGlyphSet(), font.getBestCmap(), font["hmtx"]
    scale = size / font["head"].unitsPerEm
    pen = SVGPathPen(gs)
    x = 0
    for ch in text:
        g = cmap.get(ord(ch))
        if g is None: continue
        tp = TransformPen(pen, (scale, 0, 0, -scale, x0 + x, y0))
        gs[g].draw(tp)
        x += hmtx[g][0] * scale + tracking
    return pen.getCommands(), x - tracking

def mark(x, y, s, bg=TEAL, fg="#fff"):
    k = s / 64
    return (f'<g transform="translate({x} {y}) scale({k})">'
            f'<rect width="64" height="64" rx="14" fill="{bg}"/>'
            f'<path d="M20 16 h24 v7 H28 v6 h14 v7 H28 v6 h16 v7 H20z" fill="{fg}"/>'
            f'<circle cx="51" cy="14" r="4.5" fill="{GOLD}"/></g>')

def svg(w, h, body, bg=None):
    rect = f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{rect}{body}</svg>\n'

def write(name, content):
    with open(os.path.join(OUT, name), "w") as f: f.write(content)

# 1. Icon / app mark
write("everable-icon.svg", svg(64, 64, mark(0, 0, 64)))

# 2. Horizontal logo: mark + two-tone wordmark ("Ever" dark, "Able" teal)
def horizontal(ever_color, able_color, mark_bg=TEAL, mark_fg="#fff", bg=None, name="x"):
    size, pad = 64, 18
    p1, w1 = text_path("Ever", "InterDisplay-Bold.otf", size, 96, 66, -0.5)
    p2, w2 = text_path("Able", "InterDisplay-Bold.otf", size, 96 + w1 - 3, 66, -0.5)
    w = int(96 + w1 + w2 + pad)
    body = mark(0, 4, 80, mark_bg, mark_fg) + f'<path d="{p1}" fill="{ever_color}"/><path d="{p2}" fill="{able_color}"/>'
    write(name, svg(w, 88, body, bg))
    return w

horizontal(TEAL_DARK, TEAL, name="everable-logo.svg")
horizontal("#ffffff", GOLD, mark_bg="#ffffff", mark_fg=TEAL, name="everable-logo-white.svg")
horizontal("#000000", "#000000", mark_bg="#000000", mark_fg="#fff", name="everable-logo-black.svg")

# 3. Logo with tagline
pt, wt = text_path("No age limit. Just ability.", "InterDisplay-Medium.otf", 26, 96, 116, 0)
p1, w1 = text_path("Ever", "InterDisplay-Bold.otf", 64, 96, 66, -0.5)
p2, w2 = text_path("Able", "InterDisplay-Bold.otf", 64, 96 + w1 - 3, 66, -0.5)
w = int(max(96 + w1 + w2, 96 + wt) + 18)
write("everable-logo-tagline.svg", svg(w, 132, mark(0, 4, 80) + f'<path d="{p1}" fill="{TEAL_DARK}"/><path d="{p2}" fill="{TEAL}"/><path d="{pt}" fill="#4b5565"/>'))
print("ok")
