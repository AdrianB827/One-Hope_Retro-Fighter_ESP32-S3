"""Pixel-art 9-slice frames and diamond gems in the style of the menu painting.
Writes PNGs to /home/claude/work/pixel/ and prints nothing else.
Frame: 24x24, slice 8. Gem: 11x11 (and 13x13 for the big top gem)."""
from PIL import Image
import os

OUT = "assets/ui"  # run from the repo root
os.makedirs(OUT, exist_ok=True)
N = 24
C = 4  # chamfer (notched corner) size
INK = (10, 18, 56, 255)


def hexc(h, a=255):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)


def lerpc(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(4))


VARIANTS = {
    # name: (face_top, face_bot, inner_light, inner_dark, silver_scale)
    "n": ("#24399c", "#0e1b56", "#8fa4dc", "#0a1238", 1.0),
    "s": ("#5584ff", "#1430a6", "#e6f6ff", "#0e2a8f", 1.08),
    "r": ("#8e2040", "#30071a", "#e99aac", "#1e0410", 1.0),
    "rs": ("#e0365c", "#6e0c27", "#ffe0e7", "#3a0612", 1.08),
    "d": ("#1b244a", "#0f1638", "#4d5a86", "#0a1238", 0.8),
}

SIL = {"top": ["#ffffff", "#d7deee"], "bottom": ["#5d6a8f", "#8e9ab9"], "left": ["#e4e9f5", "#aeb9d4"], "right": ["#7d89aa", "#a3aecb"]}


def scale(c, k):
    return tuple(min(255, int(v * k)) for v in c[:3]) + (c[3],)


def frame(name):
    ft, fb, il, idk, sk = VARIANTS[name]
    ft, fb, il, idk = hexc(ft), hexc(fb), hexc(il), hexc(idk)
    im = Image.new("RGBA", (N, N), (0, 0, 0, 0))
    px = im.load()
    for y in range(N):
        for x in range(N):
            terms = {"left": x, "top": y, "right": N - 1 - x, "bottom": N - 1 - y,
                     "tl": x + y - C, "tr": (N - 1 - x) + y - C, "bl": x + (N - 1 - y) - C, "br": (N - 1 - x) + (N - 1 - y) - C}
            side = min(terms, key=terms.get)
            d = terms[side]
            if d < 0:
                continue
            if side in ("tl", "tr"):
                side = "top"
            elif side in ("bl", "br"):
                side = "bottom"
            if d == 0:
                c = INK
            elif d in (1, 2):
                c = scale(hexc(SIL[side][d - 1]), sk)
            elif d == 3:
                c = idk
            elif d == 4:
                c = il
            else:
                # banded, dithered vertical gradient (4 bands)
                t = (y - 5) / (N - 11)
                band = t * 3
                lo = int(band)
                frac = band - lo
                ca = lerpc(ft, fb, min(lo, 3) / 3)
                cb = lerpc(ft, fb, min(lo + 1, 3) / 3)
                c = cb if (frac > 0.5 and (x + y) % 2 == 0) or frac > 0.8 else ca
                if y == 5:
                    c = lerpc(c, (255, 255, 255, 255), 0.12)
            px[x, y] = c
    im.save(f"{OUT}/frame-{name}.png")


def gem(size, name):
    im = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = im.load()
    r = size // 2
    hi, mid, lo = hexc("#eafcff"), hexc("#5fc8ff"), hexc("#0d55c4")
    for y in range(size):
        for x in range(size):
            dx, dy = x - r, y - r
            dist = abs(dx) + abs(dy)
            if dist > r:
                continue
            if dist == r:
                c = INK
            elif dist == r - 1:
                c = hexc("#f1f4fb") if (dx + dy) < 0 or (dx < 0 and dy <= 0) else hexc("#8e9ab9")
            elif dist == r - 2:
                c = INK
            else:
                t = (dx + dy + (r - 3)) / (2 * (r - 3) or 1)
                c = lerpc(hi, mid, t * 2) if t < .5 else lerpc(mid, lo, (t - .5) * 2)
            px[x, y] = c
    # sparkle highlight
    px[r - 1, r - 2] = (255, 255, 255, 255)
    im.save(f"{OUT}/gem-{name}.png")


for v in VARIANTS:
    frame(v)
gem(11, "sm")
gem(15, "lg")
