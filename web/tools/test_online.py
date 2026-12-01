"""Two independent browsers play a full online match through Nicholas's Node host (protocol v1)."""
import asyncio
from playwright.async_api import async_playwright

import sys
URL = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8090/"
OUT = "/home/claude/work"


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        errs = {1: [], 2: []}
        pages = {}
        for n, vp in [(1, {"width": 1280, "height": 800}), (2, {"width": 844, "height": 390})]:
            ctx = await b.new_context(viewport=vp)
            pg = await ctx.new_page()
            pg.on("pageerror", lambda e, n=n: errs[n].append(str(e)))
            pg.on("console", lambda m, n=n: errs[n].append(m.text) if m.type == "error" else None)
            await pg.goto(URL)
            await pg.evaluate("OHRF.settings.fast=true")
            pages[n] = pg
        p1, p2 = pages[1], pages[2]
        await p1.click(".mbtn[data-act=online]"); await p1.click("[data-game=fighter]"); await p1.click("#selLock")
        await p1.click("#cxJoin")
        await p1.wait_for_timeout(900)
        await p1.screenshot(path=f"{OUT}/on_p1_lobby.png")
        print("P1 lobby:", await p1.text_content("#cxStatus"))
        await p2.click(".mbtn[data-act=online]"); await p2.click("[data-game=fighter]"); await p2.keyboard.press("ArrowRight"); await p2.keyboard.press("ArrowRight"); await p2.click("#selLock")
        await p2.click("#cxJoin")
        await p1.wait_for_selector("#battle.on", timeout=8000)
        await p2.wait_for_selector("#battle.on", timeout=8000)
        await p1.wait_for_selector("#readyCover, #panel .move:not([disabled])", timeout=10000)
        await p1.wait_for_timeout(200)
        await p1.screenshot(path=f"{OUT}/on_p1_turn.png")
        await p2.screenshot(path=f"{OUT}/on_p2_wait.png")
        print("P2 panel while P1 acts:", (await p2.text_content("#panel")).strip())
        moves = 0
        while moves < 160:
            if await p1.locator(".victory").count() and await p2.locator(".victory").count():
                break
            for pg in (p1, p2):
                if await pg.locator("#readyCover").count(): await pg.click("#readyCover")
                btn = pg.locator("#panel [data-move]:not([disabled]), #online-rest:not([disabled])")
                if await btn.count():
                    await btn.nth(moves % await btn.count()).click()
                    moves += 1
                    if moves == 3:
                        await pg.wait_for_timeout(250)
                        await p2.screenshot(path=f"{OUT}/on_p2_anim.png")
            await asyncio.sleep(0.25)
        await p1.wait_for_selector(".victory", timeout=15000)
        await p2.wait_for_selector(".victory", timeout=15000)
        print("errors DURING match P1:", errs[1], "P2:", errs[2])
        await p1.wait_for_timeout(1800)
        await p1.screenshot(path=f"{OUT}/on_p1_victory.png")
        await p2.screenshot(path=f"{OUT}/on_p2_defeat.png")
        print("moves sent:", moves)
        print("P1 result:", (await p1.text_content(".victory h2")), "|", (await p1.text_content(".victory .who")))
        print("P2 result:", (await p2.text_content(".victory h2")), "|", (await p2.text_content(".victory .who")))
        hp = await p1.evaluate("OHRF.Battle.view.players.map(p=>p.hp+'/'+p.mp)")
        print("final host state seen by P1:", hp)
        # New match -> both back in lobby, rejoin works
        await p1.click("text=New Match")
        await p1.wait_for_selector("#connect.on", timeout=5000)
        print("after reset P1 status:", await p1.text_content("#cxStatus"))
        print("errors P1:", errs[1], "P2:", errs[2])
        await b.close()

asyncio.run(main())
