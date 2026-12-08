#!/usr/bin/env python3
"""Build web/index.html (one self-contained file: the ESP32 serves it from LittleFS).

    python3 web/build.py          # from the repo root; needs only Python 3, no installs

Edit web/src/template.html (the page), party/party-rules.js (party game rules) or shared/combat.cjs
(Retro Fighter combat), then run this. It inlines the fonts, art and both rule files into web/index.html.
Never edit web/index.html by hand: the next build overwrites it.
"""
import base64, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "web", "src")
def rd(*p, mode="r"): return open(os.path.join(*p), mode).read() if mode == "r" else open(os.path.join(*p), "rb").read()
def b64(*p): return base64.b64encode(rd(*p, mode="rb")).decode()

fonts = [("Philosopher", 400, "normal", "philosopher-latin-400-normal"), ("Philosopher", 700, "normal", "philosopher-latin-700-normal"),
         ("Playfair Display", 700, "normal", "playfair-display-latin-700-normal"), ("Playfair Display", 700, "italic", "playfair-display-latin-700-italic"),
         ("Playfair Display", 900, "italic", "playfair-display-latin-900-italic"), ("Press Start 2P", 400, "normal", "press-start-2p-latin-400-normal")]
css = "/* Embedded fonts (SIL Open Font License): Playfair Display, Philosopher, Press Start 2P — offline-safe */\n"
for fam, w, st, f in fonts:
    css += '@font-face{font-family:"%s";font-weight:%d;font-style:%s;font-display:block;src:url(data:font/woff2;base64,%s) format("woff2")}\n' % (fam, w, st, b64(SRC, "fonts", f + ".woff2"))

s = rd(SRC, "template.html").replace("/*__FONTS__*/", css)
webp = lambda n: "data:image/webp;base64," + b64(SRC, "art", n + ".webp")
png = lambda n: "data:image/png;base64," + b64(SRC, "frames", n + ".png")
for key, name in [("__MENU_ART__", "menu_bg"), ("__BATTLE_ART__", "battle_bg"), ("__JUNGLE_ART__", "jungle"), ("__NEON_ART__", "neon"), ("__WESTERN_ART__", "western")]:
    s = s.replace(key, webp(name))
for key, name in [("__FRAME_BAMBOOHOT__", "frame-bamboo-hot"), ("__FRAME_BAMBOO__", "frame-bamboo"), ("__FRAME_WOODHOT__", "frame-wood-hot"), ("__FRAME_WOOD__", "frame-wood"),
                  ("__FRAME_PAPER__", "frame-paper"), ("__FRAME_N__", "frame-n"), ("__FRAME_S__", "frame-s"), ("__FRAME_RS__", "frame-rs"), ("__FRAME_R__", "frame-r"),
                  ("__FRAME_D__", "frame-d"), ("__GEM_SM__", "gem-sm"), ("__GEM_LG__", "gem-lg")]:
    s = s.replace(key, png(name))
assert "/*__PARTY_RULES__*/" in s and "/*__COMBAT__*/" in s
s = s.replace("/*__PARTY_RULES__*/", re.sub(r"^export\s+", "", rd(ROOT, "party", "party-rules.js"), flags=re.M))
s = s.replace("/*__COMBAT__*/", rd(ROOT, "shared", "combat.cjs"))
match = rd(ROOT, "shared", "match.mjs").replace("import combat from './combat.cjs';", "const combat = globalThis.RetroCombat;")
match = re.sub(r"^export\s+", "", match, flags=re.M)
s = s.replace("/*__CARTRIDGE_MATCH__*/", "const CartridgeMatch = (() => {\n" + match + "\nreturn Match; })();\n" + rd(SRC, "cartridge-match.js"))
s = s.replace("/*__QRCODE__*/", rd(SRC, "vendor", "qrcode-generator.js"))   # MIT, Kazuhiko Arase
left = sorted(set(re.findall(r"__[A-Z_]+__", s)))
assert not left, f"unfilled placeholders: {left}"
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "web", "index.html")
open(out, "w").write(s)
print(f"built {os.path.relpath(out, ROOT)} ({len(s) // 1024} KB)")
if len(sys.argv) == 1:   # also refresh the cartridge's copy: gzip, stored in the ESP32's flash (LittleFS)
    import gzip
    data_dir = os.path.join(ROOT, "firmware", "one-hope-cartridge", "data"); os.makedirs(data_dir, exist_ok=True)
    cartridge = s.replace('data-soundtrack="original"', 'data-soundtrack="cartridge"', 1)
    assert cartridge != s
    gz = gzip.compress(cartridge.encode(), compresslevel=9, mtime=0)
    open(os.path.join(data_dir, "index.html.gz"), "wb").write(gz)
    print(f"built firmware/one-hope-cartridge/data/index.html.gz ({len(gz) // 1024} KB)")

    assets = os.path.join(ROOT, "android", "app", "src", "main", "assets")
    launcher = rd(assets, "launcher.html").replace("fonts/PressStart2P.ttf",
        "data:font/woff2;base64," + b64(SRC, "fonts", "press-start-2p-latin-400-normal.woff2"))
    with open(os.path.join(data_dir, "launcher.html.gz"), "wb") as f:
        f.write(gzip.compress(launcher.encode(), compresslevel=9, mtime=0))
