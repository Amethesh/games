"""Caption-band faces: Haar-detected, frontal, centred square crops from a lesson's own clips.

usage: python3 -m kit.faces OUTDIR Saira=raw/s1.mp4@3.5#391 Teju=raw/s3.mp4@2.5#536 Tenex=raw/s2.mp4@0.0#913
(#X picks the detected face whose box starts nearest x=X)
"""
import sys, os
import cv2
from PIL import Image

def grab(path, t):
    cap = cv2.VideoCapture(path)
    cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
    ok, fr = cap.read()
    if not ok:
        raise SystemExit("cannot read %s at %.2f" % (path, t))
    return fr

def detect(fr, min_size=60):
    casc = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")
    g = cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY)
    return [tuple(int(v) for v in f) for f in casc.detectMultiScale(g, 1.08, 6, minSize=(min_size, min_size))]

def crop(fr, box, scale=2.0, drop=0.18, size=300):
    x, y, w, h = box
    cx, cy = x + w / 2, y + h / 2 + drop * w
    s = scale * w / 2
    H, W = fr.shape[:2]
    x0, y0, x1, y1 = [int(round(v)) for v in (cx - s, cy - s, cx + s, cy + s)]
    pad = max(0, -x0, -y0, x1 - W, y1 - H)
    if pad:
        fr = cv2.copyMakeBorder(fr, pad, pad, pad, pad, cv2.BORDER_REPLICATE)
        x0, y0, x1, y1 = x0 + pad, y0 + pad, x1 + pad, y1 + pad
    im = Image.fromarray(cv2.cvtColor(fr[y0:y1, x0:x1], cv2.COLOR_BGR2RGB))
    return im.resize((size, size), Image.LANCZOS)

def main(out, specs):
    os.makedirs(out, exist_ok=True)
    for spec in specs:
        who, rest = spec.split("=")
        path, rest = rest.split("@")
        t, _, near = rest.partition("#")
        fr = grab(path, float(t))
        faces = detect(fr)
        if not faces:
            raise SystemExit("no face for %s" % who)
        box = min(faces, key=lambda f: abs(f[0] - float(near))) if near else max(faces, key=lambda f: f[2])
        crop(fr, box).save(os.path.join(out, who.lower() + ".png"))
        print(who, box)

if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
