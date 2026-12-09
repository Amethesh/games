"""Splits the school's certificate artwork into layers, so the logo, signature and footer can change per brand
(The 10X School or a licensed teaching partner) and per trainer.

    python3 tools/make_certificate_layers.py ORIGINAL_BACKGROUND.jpg [PARTNER_BLANK.jpg]

ORIGINAL_BACKGROUND is the first background (git c2597e9: assets/certificate/background.jpg, with the 10X logo,
Karthik Subramanian's signature and the footer baked in). It writes:
  assets/certificate/background-plain.jpg   the background without logo, signature, signer name, "Date" and footer text
  assets/certificate/brand-10x.png          The 10X School logo (transparent)
  assets/certificate/sig-karthik.png        the signature (transparent)
With PARTNER_BLANK (the school's blank Beads & Brain certificate, 2000 × 1414, same artwork and positions):
  - the signature area of background-plain.jpg is taken from it (it has no signature there)
  assets/certificate/brand-beads-brain.png       their logo, and brand-beads-brain-mark.png (the picture only, watermark)
  assets/certificate/seal-10x-head.jpg           the seal with the 10X head (partner certificates), drawn over the plain seal
  assets/certificate/powered-by-10x.jpg          "Powered by The 10X School, India" in the footer strip
Needs: pip install opencv-python-headless pillow numpy
"""
import sys
from pathlib import Path
import numpy as np
import cv2
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "assets" / "certificate"


def white_to_alpha(rgb, soft=60):
    """White background → transparent; keeps anti-aliased edges."""
    a = 255 - rgb.min(axis=2).astype(int)
    a = np.clip(a * 255 // soft, 0, 255).astype(np.uint8)
    # un-premultiply over white so edges keep their colour
    f = np.maximum(a[..., None] / 255.0, 1e-3)
    col = np.clip((rgb.astype(float) - 255 * (1 - f)) / f, 0, 255).astype(np.uint8)
    return np.dstack([col, a])


def keep(path):
    """Logos and signatures the school sent later replace the cut-out ones: never overwrite an existing file."""
    if path.exists():
        print("kept", path.name)
        return None
    return path


def save_new(arr, name):
    p = keep(OUT / name)
    if p: Image.fromarray(arr).save(p, optimize=True)


def trim(rgba, pad=4):
    ys, xs = np.nonzero(rgba[..., 3] > 8)
    return rgba[max(ys.min() - pad, 0):ys.max() + pad + 1, max(xs.min() - pad, 0):xs.max() + pad + 1]


def main(src, partner=None):
    im = np.array(Image.open(src).convert("RGB"))
    out = im.copy()

    # 1. logo, top right, on pure white
    x0, y0, x1, y1 = 1600, 10, 1995, 270
    save_new(trim(white_to_alpha(im[y0:y1, x0:x1])), "brand-10x.png")
    out[y0:y1, x0:x1] = 255

    # 2. signature (green strokes) and the signer's name and role (brown text), above and below the signature line
    r, g, b = [im[..., i].astype(int) for i in range(3)]
    green = (g - np.maximum(r, b))
    lum = (r * 3 + g * 6 + b) // 10
    # The signature area is a soft gradient. Everything that isn't plain background there (the strokes, the letters and
    # the JPEG haze around them) is masked generously and painted in from the clean pixels around it; the blue and gold
    # swirl and the signature line are kept.
    sat = np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)
    swirl = (((b > r + 30) | ((r - b > 90) & (r > 170))) & (sat > 60)).astype(np.uint8)
    swirl[:, 470:] = 0
    swirl = cv2.dilate(swirl, np.ones((7, 7), np.uint8)).astype(bool)
    ink = np.zeros(im.shape[:2], bool)
    ink[1015:1209, 400:850] = True
    ink[1221:1350, 400:850] = True
    ink &= ((green > 4) | ((r > b + 18) & (lum < 235))) & ~swirl
    mask = cv2.dilate(ink.astype(np.uint8) * 255, np.ones((15, 15), np.uint8))
    mask[swirl] = 0
    mask[1210:1221, :] = 0
    out = cv2.inpaint(out, mask, 15, cv2.INPAINT_TELEA)

    sy0, sy1, sx0, sx1 = 1025, 1209, 430, 830
    a = np.clip((green[sy0:sy1, sx0:sx1] - 8) * 255 // 50, 0, 255).astype(np.uint8)
    col = np.zeros((sy1 - sy0, sx1 - sx0, 3), np.uint8); col[:] = (38, 150, 72)
    save_new(trim(np.dstack([col, a])), "sig-karthik.png")

    # 2b. the "Date" label under the right-hand line (printed by the page, because a trainer can sign there instead)
    dm = np.zeros(im.shape[:2], np.uint8)
    dr = (slice(1218, 1262), slice(1360, 1475))
    dm[dr] = (((r > b + 20) & (lum < 235))[dr]).astype(np.uint8) * 255
    out = cv2.inpaint(out, cv2.dilate(dm, np.ones((9, 9), np.uint8)), 9, cv2.INPAINT_TELEA)

    # 3. footer strip: rebuild the text columns from the strip's colours at both ends
    fy0, fx0, fx1 = 1369, 1335, 1998
    left, right = out[fy0:, fx0].astype(float), out[fy0:, fx1].astype(float)
    for x in range(fx0, fx1):
        t = (x - fx0) / (fx1 - fx0)
        out[fy0:, x] = (left * (1 - t) + right * t).astype(np.uint8)

    if partner:
        p = np.array(Image.open(partner).convert("RGB").resize((2000, 1414)))
        # signature area above the line and just below it (the blank has only "Founder & Mentor" lower down)
        y0, y1, x0, x1 = 1005, 1266, 330, 860
        m = np.ones((y1 - y0, x1 - x0), np.float32)
        m = cv2.GaussianBlur(np.pad(m, 12)[6:-6, 6:-6], (0, 0), 3)[6:-6, 6:-6][..., None]   # soft edges
        out[y0:y1, x0:x1] = (p[y0:y1, x0:x1] * m + out[y0:y1, x0:x1] * (1 - m)).astype(np.uint8)
        Image.fromarray(p[1085:1369, 868:1128]).save(OUT / "seal-10x-head.jpg", quality=92)
        Image.fromarray(p[1369:1414, 742:1254]).save(OUT / "powered-by-10x.jpg", quality=92)
        logo = trim(white_to_alpha(p[20:255, 1600:1985]))
        save_new(logo, "brand-beads-brain.png")
        save_new(trim(white_to_alpha(p[30:180, 1690:1895])), "brand-beads-brain-mark.png")

    Image.fromarray(out).save(OUT / "background-plain.jpg", quality=90, optimize=True)
    print("written to", OUT)


if __name__ == "__main__":
    main(*sys.argv[1:3])
