"""Cut the 15s ad from the captured gameplay. Usage: python3 edit.py v|w"""
import json, math, subprocess, sys
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops, ImageEnhance

M = sys.argv[1]
W, H = (1080, 1920) if M == "v" else (1920, 1080)
FPS = 30; BEAT = 60 / 128; DUR = 15.0
FONT = "/home/claude/ad/art/PressStart2P.ttf"
CAP = "/home/claude/ad/cap"
PINK, CYAN, GOLD = (255, 79, 216), (79, 243, 255), (255, 215, 107)


def font(sz): return ImageFont.truetype(FONT, sz)


@lru_cache(maxsize=64)
def load(fn, size): return Image.open(fn).convert("RGB").resize(size, Image.LANCZOS)


class Clip:
    def __init__(self, name, t0=None):
        self.meta = json.load(open(f"{CAP}/{name}/meta.json")); self.t0 = self.meta[0][1] if t0 is None else t0
        self.ts = [m[1] - self.t0 for m in self.meta]

    def at(self, t, size):
        i = 0
        lo, hi = 0, len(self.ts) - 1
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if self.ts[mid] <= t: lo = mid
            else: hi = mid - 1
        return load(self.meta[lo][0], size)


def cover(img, w, h, zoom=1.0, cx=.5, cy=.5):
    s = max(w / img.width, h / img.height) * zoom; nw, nh = int(img.width * s), int(img.height * s)
    im = img.resize((nw, nh), Image.LANCZOS); x = int((nw - w) * cx); y = int((nh - h) * cy)
    return im.crop((x, y, x + w, y + h))


def glow_text(base, text, sz, center, color=(255, 255, 255), glow=PINK, scale=1.0, alpha=1.0, outline=(18, 4, 40)):
    if alpha <= 0: return
    f = font(max(8, int(sz * scale)))
    lines = text.split("\n"); lh = int(f.size * 1.35)
    tw = max(f.getbbox(l)[2] for l in lines); th = lh * len(lines)
    layer = Image.new("RGBA", (tw + 120, th + 120), (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    for k, l in enumerate(lines):
        x = 60 + (tw - f.getbbox(l)[2]) // 2; y = 60 + k * lh
        d.text((x, y), l, font=f, fill=glow + (255,))
    g = layer.filter(ImageFilter.GaussianBlur(14)); g2 = layer.filter(ImageFilter.GaussianBlur(5))
    out = Image.new("RGBA", layer.size, (0, 0, 0, 0)); out = Image.alpha_composite(out, g); out = Image.alpha_composite(out, g2)
    d2 = ImageDraw.Draw(out)
    for k, l in enumerate(lines):
        x = 60 + (tw - f.getbbox(l)[2]) // 2; y = 60 + k * lh
        o = max(2, f.size // 9)
        for dx, dy in ((-o, 0), (o, 0), (0, -o), (0, o), (o, o)): d2.text((x + dx, y + dy), l, font=f, fill=outline + (255,))
        d2.text((x, y), l, font=f, fill=color + (255,))
    if alpha < 1: out.putalpha(out.getchannel("A").point(lambda a: int(a * alpha)))
    base.alpha_composite(out, (int(center[0] - out.width / 2), int(center[1] - out.height / 2)))


def pop(t, t0, dur=.18):
    k = (t - t0) / dur
    if k < 0: return 0, 0
    if k >= 1: return 1.0, 1.0
    return 1 + .35 * (1 - k) ** 2 * math.sin(k * 6), min(1, k * 2.5)


def scrim(img, top=True, bottom=True):
    g = Image.new("L", (1, 256)); g.putdata([int(200 * (1 - i / 255) ** 2) for i in range(256)])
    sh = int(H * (.32 if M == "v" else .4))
    if top: img.paste((10, 4, 26), (0, 0, W, sh), g.resize((W, sh)))
    if bottom: img.paste((10, 4, 26), (0, H - sh, W, H), g.resize((W, sh)).transpose(Image.FLIP_TOP_BOTTOM))


def caption(img, t, t0, text, glow=PINK, where=None):
    s, a = pop(t, t0)
    y = where if where is not None else (H * (.84 if M == "v" else .82))
    glow_text(img, text, 64 if M == "v" else 72, (W / 2, y), glow=glow, scale=s, alpha=a)


# ---------------- assets ----------------
cart = Image.open(f"/home/claude/ad/art/cart_{M}.png").convert("RGB").resize((W, H), Image.LANCZOS)
LED = (500, 850) if M == "v" else (1335, 469)
clips = {k: Clip(f"{k}_{M}") for k in ("qd", "tug", "rps", "fighter")}
_t0 = min(json.load(open(f"{CAP}/two_p1/meta.json"))[0][1], json.load(open(f"{CAP}/two_p2/meta.json"))[0][1])
two1, two2 = Clip("two_p1", _t0), Clip("two_p2", _t0)


def phone(img, w):
    h = int(w * img.height / img.width); bz = max(10, w // 22); r = w // 9
    fr = Image.new("RGBA", (w + 2 * bz, h + 2 * bz), (0, 0, 0, 0)); d = ImageDraw.Draw(fr)
    d.rounded_rectangle((0, 0, fr.width - 1, fr.height - 1), r + bz, fill=(12, 12, 18, 255), outline=(70, 70, 90, 255), width=3)
    scr = img.resize((w, h), Image.LANCZOS).convert("RGBA"); m = Image.new("L", (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255)
    fr.paste(scr, (bz, bz), m); d.rounded_rectangle((fr.width / 2 - w * .14, bz + 10, fr.width / 2 + w * .14, bz + 10 + w * .05), 20, fill=(0, 0, 0, 255))
    return fr


def led_glow(img, t, color=(200, 80, 255), strength=1.0):
    r = int((120 if M == "v" else 110) * (1 + .15 * math.sin(t * 9)))
    g = Image.new("RGB", (r * 4, r * 4), (0, 0, 0)); ImageDraw.Draw(g).ellipse((r, r, 3 * r, 3 * r), fill=tuple(int(c * strength) for c in color))
    g = g.filter(ImageFilter.GaussianBlur(r * .6)); box = (LED[0] - 2 * r, LED[1] - 2 * r)
    reg = img.crop((box[0], box[1], box[0] + 4 * r, box[1] + 4 * r)); img.paste(ImageChops.screen(reg, g), box)


# ---------------- timeline (in beats) ----------------
B = lambda b: b * BEAT
SEG = [("open", 0, 5), ("two", 5, 9), ("qd", 9, 14), ("tug", 14, 17), ("rps", 17, 20), ("fight", 20, 27), ("end", 27, 32)]
FIGHT_CUTS = [(1.25, 1.2), (2.65, .85), (7.55, .62), (10.35, .61)]   # (source start, length) — signature, hit, KO dance, victory


def frame(t):
    seg = next(s for s in SEG if B(s[1]) <= t < B(s[2]) or s[0] == "end" and t >= B(s[1]))
    name, b0, b1 = seg; lt = t - B(b0); L = B(b1) - B(b0)
    if name == "open":
        k = lt / L; img = cover(cart, W, H, 1.0 + .10 * k)
        img = ImageEnhance.Brightness(img).enhance(min(1, .15 + lt * 1.4))
        on = lt > .25; led_glow(img, t, strength=(min(1, (lt - .25) * 3) if on else 0))
        img = img.convert("RGBA"); scrim(img, top=True, bottom=False)
        glow_text(img, "ONE HOPE", 44 if M == "v" else 52, (W / 2, H * .12), color=(255, 255, 255), glow=PINK, alpha=min(1, max(0, (lt - .4) * 3)))
        caption(img, t, B(2), "PLUG IN.", glow=PINK)
        return img
    if name == "two":
        bg = ImageEnhance.Brightness(cover(cart, W, H, 1.1).filter(ImageFilter.GaussianBlur(18))).enhance(.45).convert("RGBA")
        src = 3.0 + lt * 2.0
        pw = int(W * .43) if M == "v" else int(H * .36)
        a, b2 = phone(two1.at(src, (780, 1600)), pw), phone(two2.at(src, (780, 1600)), pw)
        a = a.rotate(5, expand=True, resample=Image.BICUBIC); b2 = b2.rotate(-5, expand=True, resample=Image.BICUBIC)
        cy = H * (.47 if M == "v" else .5); dx = W * (.235 if M == "v" else .2)
        slide = min(1, lt / .35) ; off = int((1 - slide) ** 2 * W * .5)
        bg.alpha_composite(a, (int(W / 2 - dx - a.width / 2 - off), int(cy - a.height / 2)))
        bg.alpha_composite(b2, (int(W / 2 + dx - b2.width / 2 + off), int(cy - b2.height / 2)))
        caption(bg, t, B(5), "TWO PHONES.\nONE CARTRIDGE.", glow=CYAN, where=H * (.86 if M == "v" else .88))
        return bg
    if name == "end":
        k = lt / L; img = cover(cart, W, H, 1.12 - .04 * k, cx=.5, cy=.5); led_glow(img, t, color=(255, 90, 230))
        img = ImageEnhance.Brightness(img).enhance(.55).convert("RGBA"); scrim(img)
        s, a = pop(t, B(27), .25)
        glow_text(img, "ONE HOPE", 96 if M == "v" else 110, (W / 2, H * (.2 if M == "v" else .2)), color=(255, 255, 255), glow=PINK, scale=s, alpha=a)
        s2, a2 = pop(t, B(28))
        glow_text(img, "PARTY CARTRIDGE", 40 if M == "v" else 44, (W / 2, H * (.28 if M == "v" else .33)), color=GOLD, glow=(255, 120, 40), scale=s2, alpha=a2)
        s3, a3 = pop(t, B(29))
        glow_text(img, "ESP32-S3 · 2 PLAYERS · 4 GAMES" if M == "w" else "ESP32-S3\n2 PLAYERS · 4 GAMES", 26, (W / 2, H * (.78 if M == "v" else .72)), glow=CYAN, scale=s3, alpha=a3)
        s4, a4 = pop(t, B(30))
        blink = 1 if int(t * 3) % 2 == 0 or t < B(31) else .55
        glow_text(img, "LET'S PLAY.", 56 if M == "v" else 64, (W / 2, H * (.87 if M == "v" else .85)), glow=PINK, scale=s4, alpha=a4 * blink)
        if lt > L - .3: img = Image.blend(img, Image.new("RGBA", (W, H), (0, 0, 0, 255)), (lt - (L - .3)) / .3)
        return img
    # gameplay segments
    c = clips["fighter" if name == "fight" else name]
    if name == "fight":
        acc = 0
        for s0, ln in FIGHT_CUTS:
            if lt < acc + ln or (s0, ln) == FIGHT_CUTS[-1]: src = s0 + (lt - acc); sub = acc; break
            acc += ln
        z = 1.0 + .05 * ((lt - sub) / .9)
    else:
        start, speed = {"qd": (1.0, 1.0), "tug": (1.0, 1.6), "rps": (.75, 1.5)}[name]
        src = start + lt * speed; z = 1.0 + .05 * (lt / L); sub = 0
    img = cover(c.at(src, (W, H)), W, H, z).convert("RGBA")
    scrim(img, top=False, bottom=True)
    cap = {"qd": ("DRAW.", (255, 140, 60)), "tug": ("PULL.", (150, 255, 90)), "rps": ("OUTSMART.", PINK), "fight": ("FIGHT.", (120, 170, 255))}[name]
    caption(img, t, B(b0), cap[0], glow=cap[1])
    cut_t = lt - sub if name == "fight" else lt
    if cut_t < 2 / FPS: img = Image.blend(img, Image.new("RGBA", (W, H), (255, 255, 255, 255)), .55)
    return img


ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                       "-i", "/home/claude/ad/out/music.wav", "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p",
                       "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", f"/home/claude/ad/out/one-hope-ad-{'9x16' if M == 'v' else '16x9'}.mp4"], stdin=subprocess.PIPE)
for i in range(int(DUR * FPS)):
    fr = frame(i / FPS).convert("RGB")
    if i in (30, 100, 160, 220, 260, 300, 330, 360, 420): fr.save(f"/home/claude/ad/frames/{M}_{i:03d}.jpg", quality=85)
    ff.stdin.write(fr.tobytes())
ff.stdin.close(); ff.wait(); print("done", M)
