import asyncio, sys
from playwright.async_api import async_playwright
URL = "http://localhost:8765/web/index.html"; OUT = "/home/claude/work"
async def run(b, w, h, tag):
    pg = await b.new_page(viewport={"width": w, "height": h})
    errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(URL); await pg.wait_for_timeout(900)
    await pg.click(".mbtn[data-act=local]"); await pg.click("[data-game=quickdraw]")
    await pg.wait_for_timeout(1500); await pg.screenshot(path=f"{OUT}/qd_{tag}_1count.png")
    rnd = 0; seen = set()
    for _ in range(500):
        s = await pg.evaluate("[OHRF.Party.s.phase, OHRF.Party.s.round]")
        if s[0] == "result": break
        k = tuple(s)
        if s[0] == "wait" and k not in seen:
            seen.add(k); rnd += 1
            await pg.wait_for_timeout(600); await pg.screenshot(path=f"{OUT}/qd_{tag}_2wait{rnd}.png")
            if rnd == 1:
                await pg.keyboard.press("l"); await pg.wait_for_timeout(400); await pg.screenshot(path=f"{OUT}/qd_{tag}_3misfire.png")
        elif s[0] == "go" and k not in seen:
            seen.add(k); await pg.wait_for_timeout(100); await pg.screenshot(path=f"{OUT}/qd_{tag}_4go.png")
            await pg.keyboard.press("a"); await pg.wait_for_timeout(350); await pg.screenshot(path=f"{OUT}/qd_{tag}_5bang{rnd}.png")
        await pg.wait_for_timeout(40)
    await pg.wait_for_timeout(3000); await pg.screenshot(path=f"{OUT}/qd_{tag}_6result.png")
    await pg.click(".victory [data-x=games]"); await pg.wait_for_timeout(400)
    art = await pg.evaluate("BattleArt.scene")
    print(tag, "scene after back:", art, "errors:", errs)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        await run(b, int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]); await b.close()
asyncio.run(main())
