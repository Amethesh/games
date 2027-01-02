import math
"""House style for 10X Smart Maths lesson videos (1920x1080).

Every size, colour and font here was measured from an approved lesson video
(Lesson 29, "Starting with repeated 1s"), so new lessons match it.
"""
import os
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 1920, 1080
FPS = 24
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")

# ---- colours -------------------------------------------------------------
WHITE = (255, 255, 255)
NAVY = (26, 32, 62)          # title pill, main digits, rules
INK = (24, 31, 66)
GREEN10X = (118, 208, 27)
BLUE10X = (4, 70, 165)
PINK = (212, 49, 107)        # "?" and highlights
BLUE = (24, 99, 211)         # panel headings, step 1
RED = (214, 50, 92)
GREEN = (35, 139, 70)        # answers
PURPLE = (124, 58, 237)
ORANGE = (232, 114, 10)
TEAL = (13, 128, 112)
GREY = (160, 166, 190)       # dimmed digits
MUTED = (77, 85, 117)        # end-card tip lines
URL = (22, 99, 212)

QPILL_FILL, QPILL_LINE = (252, 246, 212), (238, 204, 89)
PANEL_FILL, PANEL_LINE = (236, 244, 253), (167, 198, 245)
GREENBOX_FILL, GREENBOX_LINE = (234, 247, 235), (159, 213, 174)
STORY_FILL, STORY_LINE = (252, 246, 212), (230, 204, 113)
BAND_LINE = (237, 240, 247)
RING_IDLE = (227, 230, 237)

# speaker colours (caption text and face ring)
SPEAKER = {
    "Tenex": (47, 123, 63),
    "Saira": (39, 108, 187),
    "Teju": (192, 89, 0),
}
RECAP_STYLES = [  # (fill, border, circle/text)
    ((235, 245, 253), (166, 199, 245), (20, 98, 214)),
    ((254, 241, 229), (244, 200, 149), (232, 114, 10)),
    ((233, 247, 235), (159, 213, 174), (35, 139, 70)),
    ((245, 238, 253), (205, 186, 245), (124, 58, 237)),
]

# ---- fonts ---------------------------------------------------------------
@lru_cache(maxsize=256)
def font(size, weight=800, family="Baloo2"):
    f = ImageFont.truetype(os.path.join(ASSETS, "fonts", family + ".ttf"), int(round(size)))
    f.set_variation_by_axes([weight])
    return f

def baloo(size, weight=800):
    return font(size, weight, "Baloo2")

def nunito(size, weight=880):
    return font(size, weight, "Nunito")

CAPTION_FONT = (51, 880)       # Nunito
CLIPCAP_FONT = (60, 880)       # Nunito, clip caption pill
TITLE_FONT = (39, 700)         # Baloo, navy title pill
QPILL_FONT = (60, 800)         # Baloo, question pill
PANEL_HEAD_FONT = (26, 800)    # Baloo, small caps headings
PANEL_ROW_FONT = (36, 700)     # Baloo, panel rows

@lru_cache(maxsize=16)
def asset(name):
    return Image.open(os.path.join(ASSETS, "brand", name)).convert("RGBA")

# ---- primitives ----------------------------------------------------------
def text_w(d, s, f):
    return d.textlength(s, font=f)

def text_box(d, s, f):
    return d.textbbox((0, 0), s, font=f)

def draw_text(d, xy, s, f, fill, anchor="ls", alpha=1.0, img=None):
    """Draw text; alpha<1 is drawn on a layer (needs img)."""
    if alpha >= 0.999 or img is None:
        d.text(xy, s, font=f, fill=fill, anchor=anchor)
        return
    if alpha <= 0.001:
        return
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(lay).text(xy, s, font=f, fill=fill + (int(255 * alpha),), anchor=anchor)
    img.alpha_composite(lay) if img.mode == "RGBA" else img.paste(lay, (0, 0), lay)

def rrect(d, box, r, fill=None, outline=None, width=3):
    d.rounded_rectangle(box, radius=r, fill=fill, outline=outline, width=width)

def fade(a, b, t, dur=0.25):
    """0..1 ramp starting at time a (seconds) over dur; 0 if t<a."""
    if a is None or t < a:
        return 0.0
    return min(1.0, (t - a) / dur) if dur > 0 else 1.0

def mix(c1, c2, k):
    return tuple(int(round(c1[i] + (c2[i] - c1[i]) * k)) for i in range(3))

def faded(col, alpha, bg=WHITE):
    return mix(bg, col, alpha)

# ---- header --------------------------------------------------------------
def header(img, d, title):
    logo = asset("header_logo.png")
    img.paste(logo, (47, 41), logo)
    f = baloo(*TITLE_FONT)
    tw = text_w(d, title, f)
    x0, y0, y1 = 510, 33, 99
    rrect(d, (x0, y0, x0 + tw + 62, y1), 33, fill=NAVY, outline=None)
    d.text((x0 + 31, 66), title, font=f, fill=WHITE, anchor="lm")

def question_pill(d, left, right=None, right_col=None, alpha_right=1.0, img=None):
    """'359 × 1117 = ?' pill. left: text before '=' ; right: '?' or answer."""
    f = baloo(*QPILL_FONT)
    s_left = left + "  =  "
    right = "?" if right is None else right
    if right_col is None:
        right_col = PINK if right == "?" else GREEN
    wl = text_w(d, s_left, f)
    wr = text_w(d, right, f)
    x0, y0, y1 = 62, 128, 224
    rrect(d, (x0, y0, x0 + 36 + wl + wr + 46, y1), 48, fill=QPILL_FILL, outline=QPILL_LINE, width=3)
    d.text((x0 + 36, 176), s_left, font=f, fill=NAVY, anchor="lm")
    draw_text(d, (x0 + 36 + wl, 176), right, f, right_col, anchor="lm", alpha=alpha_right, img=img)

def panel(d, box=(1157, 250, 1858, 885), fill=PANEL_FILL, line=PANEL_LINE, r=30):
    rrect(d, box, r, fill=fill, outline=line, width=3)

def panel_heading(d, xy, s, col=BLUE, size=None):
    f = baloo(size or PANEL_HEAD_FONT[0], PANEL_HEAD_FONT[1])
    d.text(xy, s, font=f, fill=col, anchor="ls")

# ---- caption band --------------------------------------------------------
FACE_R = 78                          # outer radius incl. ring
FACE_POS = {"Tenex": (117, 990), "Teju": (1625, 990), "Saira": (1803, 990)}

@lru_cache(maxsize=8)
def _face_disc(path, r, idle):
    im = Image.open(path).convert("RGB").resize((2 * r, 2 * r), Image.LANCZOS)
    if idle:
        im = Image.blend(im, Image.new("RGB", im.size, WHITE), 0.30)
    m = Image.new("L", (8 * r, 8 * r), 0)
    ImageDraw.Draw(m).ellipse((0, 0, 8 * r - 1, 8 * r - 1), fill=255)
    return im, m.resize((2 * r, 2 * r), Image.LANCZOS)

def face(img, d, who, faces, active):
    cx, cy = FACE_POS[who]
    ring = SPEAKER[who] if active else RING_IDLE
    d.ellipse((cx - FACE_R, cy - FACE_R, cx + FACE_R, cy + FACE_R), fill=ring)
    r = FACE_R - 6
    if who in faces:
        im, m = _face_disc(faces[who], r, not active)
        img.paste(im, (cx - r, cy - r), m)

def caption_band(img, d, faces, speaker=None, text=None, alpha=1.0):
    d.line((0, 901, W, 901), fill=BAND_LINE, width=3)
    for who in ("Tenex", "Teju", "Saira"):
        face(img, d, who, faces, active=(who == speaker))
    if text:
        f = nunito(*CAPTION_FONT)
        col = SPEAKER.get(speaker, SPEAKER["Tenex"])
        if speaker in ("Saira", "Teju"):
            draw_text(d, (1500, 990), text, f, col, anchor="rm", alpha=alpha, img=img)
        else:
            draw_text(d, (242, 990), text, f, col, anchor="lm", alpha=alpha, img=img)

def caption_fits(d, text):
    f = nunito(*CAPTION_FONT)
    return text_w(d, text, f) <= 1250

# ---- story card ----------------------------------------------------------
def story_card(d, line1, line2, alpha=1.0, img=None):
    rrect(d, (526 * 2 - 852, 280, 1719, 665), 40, fill=STORY_FILL, outline=STORY_LINE, width=4)
    f1, f2 = baloo(43, 800), baloo(56, 800)
    draw_text(d, (960, 420), line1, f1, NAVY, anchor="mm", alpha=alpha, img=img)
    draw_text(d, (960, 530), line2, f2, PINK, anchor="mm", alpha=alpha, img=img)

# ---- recap ---------------------------------------------------------------
def recap(img, d, items, sums, shown, sums_alpha=1.0, sums_size=42):
    """items: list of strings (max 4); shown: how many items visible (float for fade)."""
    # four rows keep the house layout; more rows are packed to stay above the caption band (y < 900)
    pitch = 165 if len(items) <= 4 else (880 - 147) // len(items)
    bh = pitch - 26
    k = bh / 139
    fn = baloo(int(52 * k), 800)
    r = 48 * k
    for i, s in enumerate(items):
        a = max(0.0, min(1.0, shown - i))
        if a <= 0:
            continue
        fill, line, col = RECAP_STYLES[i % len(RECAP_STYLES)]
        y0 = 147 + i * pitch
        cy = y0 + bh / 2
        box = (92, y0, 1228, y0 + bh)
        f = baloo(int(60 * min(1, k + 0.08)), 800)
        while ImageDraw.Draw(img).textlength(s, font=f) > 1228 - 285 - 30 and f.size > 30:
            f = baloo(f.size - 2, 800)
        lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
        ld = ImageDraw.Draw(lay)
        rrect(ld, box, int(46 * k), fill=fill, outline=line, width=4)
        ld.ellipse((189 - r, cy - r, 189 + r, cy + r), fill=col)
        ld.text((189, cy), str(i + 1), font=fn, fill=WHITE, anchor="mm")
        ld.text((285, cy), s, font=f, fill=col, anchor="lm")
        if a < 1:
            lay.putalpha(lay.getchannel("A").point(lambda v: int(v * a)))
        img.paste(lay, (0, 0), lay)
    if sums:
        h = 70 + 66 * len(sums)
        box = (1270, 146, 1865, 146 + h)
        lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
        ld = ImageDraw.Draw(lay)
        rrect(ld, box, 30, fill=GREENBOX_FILL, outline=GREENBOX_LINE, width=3)
        ld.text((1305, 190), "OUR SUMS", font=baloo(26, 800), fill=GREEN, anchor="ls")
        fs = baloo(sums_size, 800)
        for j, s in enumerate(sums):
            ld.text((1307, 234 + 66 * j), s, font=fs, fill=NAVY, anchor="lm")
        if sums_alpha < 1:
            lay.putalpha(lay.getchannel("A").point(lambda v: int(v * sums_alpha)))
        img.paste(lay, (0, 0), lay)

# ---- tick ----------------------------------------------------------------
def tickmark(d, cx, cy, r=14, col=GREEN):
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=col)
    w = max(3, int(r * 0.28))
    d.line([(cx - r * 0.5, cy + r * 0.02), (cx - r * 0.12, cy + r * 0.42), (cx + r * 0.55, cy - r * 0.38)],
           fill=WHITE, width=w, joint="curve")

# ---- clip overlay --------------------------------------------------------
def clip_overlay(img, tag, caption, speaker, cap_alpha=1.0):
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    big = asset("smartmaths_big.png")
    logo = big.resize((int(big.width * 0.395), int(big.height * 0.395)), Image.LANCZOS)
    pw = logo.width + 70
    rrect(d, (-40, 36, pw, 119), 42, fill=(255, 255, 255, 222))
    lay.paste(logo, (34, 78 - logo.height // 2), logo)
    if tag:
        f = baloo(*TITLE_FONT)
        tw = d.textlength(tag, font=f)
        x0 = pw + 12
        rrect(d, (x0, 44, x0 + tw + 62, 112), 34, fill=NAVY + (255,))
        d.text((x0 + 31, 78), tag, font=f, fill=WHITE, anchor="lm")
    if caption:
        f = nunito(*CLIPCAP_FONT)
        cx = W // 2
        a = int(255 * cap_alpha)
        col = SPEAKER.get(speaker, NAVY) + (a,)
        fill = (255, 255, 255, int(222 * cap_alpha))
        lines = clip_caption_lines(d, caption, f)
        tw = max(d.textlength(s, font=f) for s in lines)
        top = 1035 - 105 - 76 * (len(lines) - 1)
        rrect(d, (cx - tw / 2 - 52, top, cx + tw / 2 + 52, 1035), 52, fill=fill)
        for i, s in enumerate(lines):
            d.text((cx, top + 53 + 76 * i), s, font=f, fill=col, anchor="mm")
    img.paste(lay, (0, 0), lay)


CLIPCAP_MAX = 1680


def clip_caption_lines(d, caption, f):
    """One line if it fits; otherwise two, split at the word break nearest the middle (after punctuation
    if one is close)."""
    if d.textlength(caption, font=f) <= CLIPCAP_MAX:
        return [caption]
    words = caption.split()
    best = None
    for i in range(1, len(words)):
        a, b = " ".join(words[:i]), " ".join(words[i:])
        score = max(d.textlength(a, font=f), d.textlength(b, font=f)) - (60 if words[i - 1][-1] in ",.?!:;" else 0)
        if best is None or score < best[0]:
            best = (score, [a, b])
    return best[1]

# ---- title card ----------------------------------------------------------
TITLE_BORDER = (255, 189, 205)
TITLE_DOTS = [(251, 43, 111), (10, 97, 228), (255, 124, 0)]
SUBTITLE = (84, 94, 128)


def title_card(img, title, parts, alpha=1.0, t=0.0):
    """White card with a pink border over the blurred last clip frame: logo, lesson title, three key ideas
    and three bouncing dots. alpha fades the card in; t drives the dots."""
    lay = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    a = int(255 * alpha)
    rrect(d, (100, 118, 1820, 581), 66, fill=(255, 255, 255, a), outline=TITLE_BORDER + (a,), width=8)
    big = asset("smartmaths_big.png")
    logo = big.resize((int(big.width * 0.44), int(big.height * 0.44)), Image.LANCZOS)
    if alpha < 1:
        logo.putalpha(logo.getchannel("A").point(lambda v: int(v * alpha)))
    lay.alpha_composite(logo, (W // 2 - logo.width // 2, 186 - logo.height // 2))
    f = baloo(100, 800)
    while d.textlength(title, font=f) > 1560:
        f = baloo(f.size - 4, 800)
    d.text((W // 2, 336), title, font=f, fill=NAVY + (a,), anchor="mm")
    sub = "  ·  ".join(parts)
    fs = nunito(50, 800)
    while d.textlength(sub, font=fs) > 1560:
        fs = nunito(fs.size - 2, 800)
    d.text((W // 2, 478), sub, font=fs, fill=SUBTITLE + (a,), anchor="mm")
    for i, col in enumerate(TITLE_DOTS):
        ph = (t * 2.2 - i * 0.18) % 1.0
        dy = -14 * math.sin(math.pi * ph / 0.45) if ph < 0.45 else 0
        cx, cy = 880 + 64 * i, 655 + dy
        d.ellipse((cx - 21, cy - 21, cx + 21, cy + 21), fill=col + (a,))
    img.paste(lay, (0, 0), lay)


# ---- end card ------------------------------------------------------------
def end_card(img, d, tip1, tip2):
    big = asset("smartmaths_big.png")
    img.paste(big, (W // 2 - big.width // 2, 176), big)
    sub = asset("smartmaths_sub.png")      # from the brand lockup; sits left of centre, as in the lockup
    img.paste(sub, (304, 340), sub)
    d.text((W // 2, 453), tip1, font=nunito(33, 800), fill=MUTED, anchor="mm")
    d.text((W // 2, 525), tip2, font=nunito(45, 800), fill=MUTED, anchor="mm")
    sch = asset("school_logo.png")
    img.paste(sch, (W // 2 - sch.width // 2, 652), sch)
    d.text((W // 2, 840), "the10xschool.com", font=nunito(42, 800), fill=URL, anchor="mm")

def new_frame():
    return Image.new("RGB", (W, H), WHITE)
