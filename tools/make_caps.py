"""Recolour the graduation cap for each certificate level.

Takes assets/certificate/cap-steel.png as the template (blue body, tan ribbon on the band and tassel)
and repaints the body and the ribbon in the given colours, keeping the template's shading.
Run from the project folder:  python3 tools/make_caps.py
"""
import colorsys
import numpy as np
from PIL import Image

CAPS = {  # file: (body colour, ribbon colour)
    # M3 Genius: the main colour of the level's logo, and a second colour from it for the ribbon
    "cap-m3-beginner.png": ("#1f5a8c", "#8fca76"),
    "cap-m3-mover.png": ("#e6aa4c", "#d34772"),
    "cap-m3-explorer.png": ("#1d2a5c", "#62a8d6"),
    "cap-m3-builder.png": ("#4a6fc0", "#34a882"),
    "cap-m3-master.png": ("#4e7ead", "#e8a33a"),
    "cap-m3-challenger.png": ("#5f8790", "#c03f28"),
    "cap-m3-prodigy.png": ("#d9803a", "#5a2d12"),
    "cap-m3-grandmaster.png": ("#3f7a1f", "#c0392b"),
    "cap-m3-vedic-champ.png": ("#b97a3e", "#8a5cc4"),
    # Vedic Maths: the letter's colour, and a lighter shade of it for the ribbon
    "cap-vedic-basics.png": ("#2d840e", "light"),
    "cap-vedic-advanced.png": ("#024768", "light"),
    "cap-vedic-master.png": ("#7d0d71", "light"),
    "cap-vedic-grandmaster.png": ("#bc470a", "light"),
    # 10X Smart Maths: Fundamental, Accelerator, Master and Grand Master use the caps above; Strategist is new
    "cap-smart-strategist.png": ("#0e8a8a", "light"),
}
SRC = "assets/certificate/cap-steel.png"


def hls(hex_):
    r, g, b = (int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5))
    return colorsys.rgb_to_hls(r, g, b)


def lighter(hex_, amount=0.5):
    h, l, s = hls(hex_)
    l = l + (1 - l) * amount
    r, g, b = colorsys.hls_to_rgb(h, l, s * 0.85)
    return "#%02x%02x%02x" % (round(r * 255), round(g * 255), round(b * 255))


def main():
    im = np.array(Image.open(SRC).convert("RGBA")).astype(float) / 255
    rgb, alpha = im[:, :, :3], im[:, :, 3]
    ribbon = (rgb[:, :, 0] > rgb[:, :, 2] + 0.03) & (alpha > 0)
    body = (~ribbon) & (alpha > 0)
    light = rgb.max(2) * 0.5 + rgb.min(2) * 0.5   # HLS lightness of each pixel
    means = {"body": light[body & (alpha > .5)].mean(), "ribbon": light[ribbon & (alpha > .5)].mean()}
    for name, (c_body, c_ribbon) in CAPS.items():
        if c_ribbon == "light":
            c_ribbon = lighter(c_body)
        out = im.copy()
        for mask, col, key in ((body, c_body, "body"), (ribbon, c_ribbon, "ribbon")):
            h, l, s = hls(col)
            ys, xs = np.nonzero(mask)
            for y, x in zip(ys, xs):
                ll = min(1, max(l - 0.12, l + (light[y, x] - means[key]) * 1.1))   # no dark seams
                out[y, x, :3] = colorsys.hls_to_rgb(h, ll, s)
        out[:, :, 3] = np.clip(alpha * 1.35, 0, 1)   # the template is see-through; a solid cap keeps the colour true
        Image.fromarray((out * 255).round().astype("uint8")).save("assets/certificate/" + name, optimize=True)
        print(name, c_body, c_ribbon)


if __name__ == "__main__":
    main()
