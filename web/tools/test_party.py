"""Same-screen party games: hub -> Quick Draw / Tug / RPS -> result -> rematch/games."""
import asyncio, sys
from playwright.async_api import async_playwright
URL = "http://localhost:8765/web/index.html"; OUT = "/home/claude/work"

async def run(b, w, h, tag):
    pg = await b.new_page(viewport={"width": w, "height": h})
    errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(URL); await pg.wait_for_timeout(900)
    await pg.click(".mbtn[data-act=local]"); await pg.wait_for_timeout(400)
    await pg.screenshot(path=f"{OUT}/party_{tag}_hub.png")
    # ---- Quick Draw ----
    await pg.click("[data-game=quickdraw]"); await pg.wait_for_timeout(1200)
    await pg.screenshot(path=f"{OUT}/party_{tag}_qd_count.png")
    fouled = False
    for _ in range(400):
        s = await pg.evaluate("OHRF.Party.s && [OHRF.Party.s.phase, OHRF.Party.s.players.map(p=>p.score)]")
        if s[0] == "result": break
        if s[0] == "wait" and not fouled:
            await pg.wait_for_timeout(300); await pg.screenshot(path=f"{OUT}/party_{tag}_qd_wait.png")
            await pg.keyboard.press("l"); fouled = True  # P2 jumps the gun
        elif s[0] == "go":
            await pg.wait_for_timeout(120); await pg.screenshot(path=f"{OUT}/party_{tag}_qd_go.png"); await pg.keyboard.press("a")
            await pg.wait_for_timeout(250); await pg.screenshot(path=f"{OUT}/party_{tag}_qd_scored.png")
        await pg.wait_for_timeout(60)
    await pg.wait_for_timeout(2200); await pg.screenshot(path=f"{OUT}/party_{tag}_qd_result.png")
    await pg.click(".victory [data-x=games]"); await pg.wait_for_timeout(300)
    # ---- Tug ----
    await pg.click("[data-game=tug]")
    for i in range(600):
        ph = await pg.evaluate("OHRF.Party.s.phase")
        if ph == "result": break
        if ph == "pull":
            for _ in range(3): await pg.keyboard.press("l" if i % 5 else "a")
            if i == 60: await pg.screenshot(path=f"{OUT}/party_{tag}_tug.png")
        await pg.wait_for_timeout(85)
    await pg.wait_for_timeout(900); await pg.screenshot(path=f"{OUT}/party_{tag}_tug_result.png")
    await pg.click(".victory [data-x=games]"); await pg.wait_for_timeout(300)
    # ---- RPS ----
    await pg.click("[data-game=rps]"); shot = 0
    for _ in range(600):
        ph = await pg.evaluate("OHRF.Party.s.phase")
        if ph == "result": break
        if ph == "pick":
            if shot == 0: await pg.wait_for_timeout(200); await pg.screenshot(path=f"{OUT}/party_{tag}_rps_pick.png")
            await pg.keyboard.press("1"); await pg.wait_for_timeout(80)
            if shot == 0: await pg.screenshot(path=f"{OUT}/party_{tag}_rps_locked.png")
            await pg.keyboard.press("0")
            await pg.wait_for_timeout(650)
            if shot == 0: await pg.screenshot(path=f"{OUT}/party_{tag}_rps_reveal.png")
            shot += 1
        await pg.wait_for_timeout(80)
    await pg.wait_for_timeout(900); await pg.screenshot(path=f"{OUT}/party_{tag}_rps_result.png")
    await pg.click(".victory [data-x=again]"); await pg.wait_for_timeout(500)
    ph = await pg.evaluate("OHRF.Party.s.phase")
    await pg.click("#ptQuit"); await pg.wait_for_timeout(300)
    cur = await pg.evaluate("Screens.current")
    print(tag, "rematch phase:", ph, "after quit:", cur, "errors:", errs)
    await pg.close()

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--autoplay-policy=no-user-gesture-required"])
        await run(b, int(sys.argv[1]), int(sys.argv[2]), sys.argv[3])
        await b.close()
asyncio.run(main())
