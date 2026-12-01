"""Record real gameplay for the ad with Chrome's screencast (frames + timestamps)."""
import asyncio, base64, json, os, sys
from playwright.async_api import async_playwright

URL = "http://localhost:8765/web/index.html"
HUB = "http://localhost:8099/"
CAP = "/home/claude/ad/cap"
MODES = {"v": dict(viewport={"width": 432, "height": 768}), "w": dict(viewport={"width": 1280, "height": 720}), "p": dict(viewport={"width": 390, "height": 800})}
DSF = {"v": 2.5, "w": 1.5, "p": 2}


class Rec:
    def __init__(self, page, name):
        self.page, self.name, self.n, self.meta = page, name, 0, []
        self.dir = f"{CAP}/{name}"; os.makedirs(self.dir, exist_ok=True)
        for f in os.listdir(self.dir): os.remove(f"{self.dir}/{f}")

    async def start(self):
        self.cdp = await self.page.context.new_cdp_session(self.page)
        async def on_frame(ev):
            self.n += 1; fn = f"{self.dir}/{self.n:05d}.jpg"
            open(fn, "wb").write(base64.b64decode(ev["data"])); self.meta.append([fn, ev["metadata"]["timestamp"]])
            try: await self.cdp.send("Page.screencastFrameAck", {"sessionId": ev["sessionId"]})
            except Exception: pass
        self.cdp.on("Page.screencastFrame", lambda ev: asyncio.ensure_future(on_frame(ev)))
        await self.cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 94, "maxWidth": 2000, "maxHeight": 2000, "everyNthFrame": 1})

    async def stop(self):
        await self.cdp.send("Page.stopScreencast"); await asyncio.sleep(.2)
        json.dump(self.meta, open(f"{self.dir}/meta.json", "w")); print(self.name, self.n, "frames")


async def phase(pg): return await pg.evaluate("OHRF.Party.s && OHRF.Party.s.phase")


async def until(pg, ph, t=20000):
    for _ in range(t // 30):
        if await phase(pg) == ph: return
        await pg.wait_for_timeout(30)


async def open_game(b, m, game):
    pg = await b.new_page(**MODES[m]); await pg.goto(URL); await pg.wait_for_timeout(900)
    await pg.click(".mbtn[data-act=local]"); await pg.wait_for_timeout(300); await pg.click(f"[data-game={game}]")
    return pg


async def hub(b, m):
    pg = await b.new_page(**MODES[m]); await pg.goto(URL); await pg.wait_for_timeout(1200)
    r = Rec(pg, f"hub_{m}"); await r.start(); await pg.wait_for_timeout(700)
    await pg.click(".mbtn[data-act=local]"); await pg.wait_for_timeout(700)
    for _ in range(3): await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(380)
    await r.stop(); await pg.close()


async def qd(b, m):
    pg = await open_game(b, m, "quickdraw"); await pg.evaluate("OHRF.Party.room.random = () => 0")
    for _ in range(300):
        if await pg.evaluate("OHRF.Party.s.phase === 'countdown' && OHRF.Party.s.remainingMs < 900"): break
        await pg.wait_for_timeout(30)
    r = Rec(pg, f"qd_{m}"); await r.start(); await until(pg, "go"); await pg.wait_for_timeout(260)
    await pg.keyboard.press("a"); await pg.wait_for_timeout(2000); await r.stop(); await pg.close()


async def tug(b, m):
    pg = await open_game(b, m, "tug"); await until(pg, "pull")
    r = Rec(pg, f"tug_{m}"); await r.start()
    for i in range(400):
        if await phase(pg) != "pull": break
        for _ in range(3): await pg.keyboard.press("l")
        if i % 3 == 0: await pg.keyboard.press("a")
        await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(2000); await r.stop(); await pg.close()


async def rps(b, m):
    pg = await open_game(b, m, "rps"); await until(pg, "pick")
    r = Rec(pg, f"rps_{m}"); await r.start(); await pg.wait_for_timeout(900)
    await pg.keyboard.press("3"); await pg.wait_for_timeout(600); await pg.keyboard.press("9"); await pg.wait_for_timeout(2300)
    await r.stop(); await pg.close()


async def fighter(b, m):
    pg = await b.new_page(**MODES[m]); await pg.goto(URL); await pg.wait_for_timeout(900)
    await pg.click(".mbtn[data-act=local]"); await pg.click("[data-game=fighter]"); await pg.wait_for_timeout(400)
    await pg.click("#selLock"); await pg.wait_for_timeout(300); await pg.keyboard.press("ArrowRight"); await pg.wait_for_timeout(300); await pg.click("#selLock")
    await pg.wait_for_selector('#panel [data-move="luminescent-shadow"]:not([disabled])', timeout=20000)
    await pg.evaluate("OHRF.Battle.engine.state.players[1].hp = 45")
    await pg.wait_for_timeout(400)
    r = Rec(pg, f"fighter_{m}"); await r.start(); await pg.wait_for_timeout(500)
    await pg.click('#panel [data-move="luminescent-shadow"]'); await pg.wait_for_timeout(10500)
    await r.stop(); await pg.close()


async def twophone(b):
    p1 = await b.new_page(**MODES["p"]); p2 = await b.new_page(**MODES["p"])
    for pg in (p1, p2): await pg.goto(HUB); await pg.wait_for_timeout(900); await pg.click(".mbtn[data-act=online]"); await pg.wait_for_timeout(700)
    r1, r2 = Rec(p1, "two_p1"), Rec(p2, "two_p2"); await r1.start(); await r2.start(); await p1.wait_for_timeout(500)
    await p1.click("[data-game=quickdraw]"); await p1.wait_for_timeout(700)
    await p1.click("#hubReady"); await p1.wait_for_timeout(250); await p2.click("#hubReady")
    await until(p1, "go"); await p2.wait_for_timeout(240); await p2.click("#ptControls [data-pad]")
    await p1.wait_for_timeout(2200); await r1.stop(); await r2.stop(); await p1.close(); await p2.close()


async def main():
    which = sys.argv[1:]
    async with async_playwright() as p:
        for job in which:
            m = "p" if job == "two" else job.split("_")[1]
            b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--autoplay-policy=no-user-gesture-required", f"--force-device-scale-factor={DSF[m]}"])
            if job == "two": await twophone(b)
            else: await globals()[job.split("_")[0]](b, m)
            await b.close()

asyncio.run(main())
