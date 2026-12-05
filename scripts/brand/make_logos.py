"""Generate Lessa Shaghal (لسه شغّال) logo SVGs with text converted to outlines (no font needed to view them).
Fonts (SIL Open Font License 1.1, free for commercial use): Inter Display (Latin), Cairo (Arabic).
Usage: python3 scripts/brand/make_logos.py <latin-font-dir> <cairo-font-dir> <out-dir>
Needs: pip install fonttools uharfbuzz"""
import sys, os
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import uharfbuzz as hb

LATIN, ARABIC, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
TEAL, TEAL_DARK, GOLD, INK = "#0b5d5b", "#073f3e", "#f2b705", "#1d2433"
_fonts = {}

def font(path):
    if path not in _fonts:
        _fonts[path] = (TTFont(path), hb.Font(hb.Face(hb.Blob.from_file_path(path))))
    return _fonts[path]

def text_path(text, path, size, x0=0, y0=0, tracking=0.0, rtl=False):
    """Shape with HarfBuzz (needed for Arabic joining and the shadda), draw outlines with fontTools."""
    tt, hfont = font(path)
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
    if rtl: buf.direction = "rtl"
    hb.shape(hfont, buf, {"kern": True, "liga": True})
    gs, order = tt.getGlyphSet(), tt.getGlyphOrder()
    scale = size / tt["head"].unitsPerEm
    pen = SVGPathPen(gs)
    x = 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        name = order[info.codepoint]
        tp = TransformPen(pen, (scale, 0, 0, -scale, x0 + x + pos.x_offset * scale, y0 - pos.y_offset * scale))
        gs[name].draw(tp)
        x += pos.x_advance * scale + (tracking if pos.x_advance else 0)
    return pen.getCommands(), x

def mark(x, y, s, bg=TEAL, fg="#fff"):
    # Rounded square, a white "L" that rises like a step, and a gold dot: the spark that is still on.
    k = s / 64
    return (f'<g transform="translate({x} {y}) scale({k})">'
            f'<rect width="64" height="64" rx="14" fill="{bg}"/>'
            f'<path d="M19 15 h9 v26 h17 v8 H19z" fill="{fg}"/>'
            f'<circle cx="46" cy="22" r="6" fill="{GOLD}"/></g>')

def svg(w, h, body, bg=None):
    rect = f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else ""
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{rect}{body}</svg>\n'

def write(name, content):
    with open(os.path.join(OUT, name), "w") as f: f.write(content)

BOLD = os.path.join(LATIN, "InterDisplay-Bold.otf")
MED = os.path.join(LATIN, "InterDisplay-Medium.otf")
AR = os.path.join(ARABIC, "Cairo-ExtraBold.ttf")

write("lessashaghal-icon.svg", svg(64, 64, mark(0, 0, 64)))

def wordmarks(c1, c2, y_en=58, y_ar=112):
    """English 'Lessa Shaghal' above, Arabic 'لسه شغّال' below; first word dark, second word teal."""
    p1, w1 = text_path("Lessa ", BOLD, 52, 100, y_en, -0.5)
    p2, w2 = text_path("Shaghal", BOLD, 52, 100 + w1, y_en, -0.5)
    # Arabic reads right to left: "لسه" on the right, "شغّال" on the left.
    a2, aw2 = text_path("شغّال", AR, 46, 100, y_ar, rtl=True)
    _, gap = text_path(" ", AR, 46)
    a1, aw1 = text_path("لسه", AR, 46, 100 + aw2 + gap, y_ar, rtl=True)
    body = f'<path d="{p1}" fill="{c1}"/><path d="{p2}" fill="{c2}"/><path d="{a1}" fill="{c1}"/><path d="{a2}" fill="{c2}"/>'
    return body, max(w1 + w2, aw1 + aw2 + gap)

def horizontal(c1, c2, mark_bg=TEAL, mark_fg="#fff", bg=None, name="x"):
    body, w = wordmarks(c1, c2)
    write(name, svg(int(100 + w + 18), 132, mark(0, 22, 84, mark_bg, mark_fg) + body, bg))

horizontal(TEAL_DARK, TEAL, name="lessashaghal-logo.svg")
horizontal("#ffffff", GOLD, mark_bg="#ffffff", mark_fg=TEAL, name="lessashaghal-logo-white.svg")
horizontal("#000000", "#000000", mark_bg="#000000", mark_fg="#fff", name="lessashaghal-logo-black.svg")

body, w = wordmarks(TEAL_DARK, TEAL)
tag_ar, tw_ar = text_path("الخبرة ملهاش سن", AR, 26, 100, 160, rtl=True)
tag_en, tw_en = text_path("Experience has no age limit.", MED, 22, 100, 192)
W = int(100 + max(w, tw_ar, tw_en) + 18)
write("lessashaghal-logo-tagline.svg", svg(W, 208, mark(0, 22, 84) + body + f'<path d="{tag_ar}" fill="#4b5565"/><path d="{tag_en}" fill="#4b5565"/>'))
print("ok")
