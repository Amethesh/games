"""Letter logos for the 10X Smart Maths certificate levels that have no letter of their own yet.

Draws a letter as 3 parallel lines per stroke, in the style of the school's letter logos
(assets/certificate/logo-vedic-*.png: A, M and G are reused for Accelerator, Master and Grand Master).
Run from the project folder (needs shapely: pip install shapely):
    python3 tools/make_letter_logos.py
writes assets/certificate/logo-smart-fundamental.png (F) and logo-smart-strategist.png (S).
"""
import math, numpy as np
from shapely.geometry import LineString
from shapely.ops import unary_union
from PIL import Image, ImageDraw

LW, GAP = 17.5, 15.5           # line width and gap, measured from logo-vedic-master.png
STEP = LW + GAP                # centre-to-centre
H = 372                        # letter height incl. line widths
HALF = STEP + LW / 2           # half the stroke's full width

def parallels(coords, n=3, cap=2, join=2):
    ls = LineString(coords)
    out = []
    for k in range(n):
        off = (k - (n - 1) / 2) * STEP
        l = ls if off == 0 else ls.offset_curve(off, join_style=join, mitre_limit=10)
        out.append(l.buffer(LW / 2, cap_style=cap, join_style=join, mitre_limit=10))
    return out

def F():
    t, b = HALF, H - HALF                # skeleton top/bottom
    x0, w = HALF, 205
    shapes = parallels([(x0, b + HALF), (x0, t), (x0 + w, t)])        # stem + top bar, nested corner
    my = H * 0.53
    inner = x0 + STEP + LW / 2            # the bar starts at the innermost stem line
    shapes += parallels([(inner - LW / 2, my), (x0 + w * 0.82, my)])
    return shapes

def S():
    # two elliptical arcs; y grows downwards
    W = 250
    top, bot = HALF, H - HALF
    mid = (top + bot) / 2
    rx, ry1, ry2 = (W - 2 * HALF) / 2, (mid - top) / 2, (bot - mid) / 2
    cx = HALF + rx
    pts = []
    # upper bowl: from the upper-right terminal, over the top and down the left to the middle
    for a in np.linspace(math.radians(20), math.radians(270), 80):      # angles in the y-up sense
        pts.append((cx + rx * math.cos(a), top + ry1 - ry1 * math.sin(a)))
    for a in np.linspace(math.radians(90), math.radians(-160), 80):     # lower bowl, clockwise
        pts.append((cx + rx * math.cos(a), mid + ry2 - ry2 * math.sin(a)))
    return parallels(pts, cap=1, join=1)

def render(shapes, color, out, ss=4):
    g = unary_union(shapes)
    minx, miny, maxx, maxy = g.bounds
    Wd, Hd = int(math.ceil(maxx - minx)) + 4, int(math.ceil(maxy - miny)) + 4
    im = Image.new("L", (Wd * ss, Hd * ss), 0); d = ImageDraw.Draw(im)
    geoms = getattr(g, "geoms", [g])
    for p in geoms:
        d.polygon([((x - minx + 2) * ss, (y - miny + 2) * ss) for x, y in p.exterior.coords], fill=255)
        for r in p.interiors:
            d.polygon([((x - minx + 2) * ss, (y - miny + 2) * ss) for x, y in r.coords], fill=0)
    a = im.resize((Wd, Hd), Image.LANCZOS)
    rgb = tuple(int(color[i:i + 2], 16) for i in (1, 3, 5))
    o = Image.new("RGBA", (Wd, Hd), rgb + (0,)); o.putalpha(a)
    o.save(out); print(out, o.size)

LOGOS = {  # file: (letter, colour)
    "assets/certificate/logo-smart-fundamental.png": ("F", "#2d840e"),   # the green of the old Basics letter
    "assets/certificate/logo-smart-strategist.png": ("S", "#0e8a8a"),
}

if __name__ == "__main__":
    for out, (which, color) in LOGOS.items():
        render({"F": F, "S": S}[which](), color, out)
