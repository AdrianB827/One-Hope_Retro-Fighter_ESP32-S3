import asyncio, sys
from playwright.async_api import async_playwright
URL = "http://localhost:8765/web/index.html"; OUT = "/home/claude/work"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        pg = await b.new_page(viewport={"width": int(sys.argv[1]), "height": int(sys.argv[2])}); tag = sys.argv[3]
        errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto(URL); await pg.wait_for_timeout(900)
        await pg.click(".mbtn[data-act=local]"); await pg.click("[data-game=rps]")
        shots = {}
        for i in range(900):
            s = await pg.evaluate("[OHRF.Party.s.phase, OHRF.Party.s.round, !!document.querySelector('#secretCurtain.on'), !!document.querySelector('#secretHands [data-hand]'), OHRF.Party.shooting||false]")
            ph, rnd, cur, hands, shooting = s
            if ph == "result": break
            if ph == "pick" and cur:
                if f"cur{rnd}" not in shots and rnd == 1: shots[f"cur{rnd}"] = 1; await pg.wait_for_timeout(500); await pg.screenshot(path=f"{OUT}/sec_{tag}_curtain.png")
                await pg.keyboard.press("Enter"); await pg.wait_for_timeout(150)
            elif ph == "pick" and hands:
                n = await pg.evaluate("OHRF.Party.secret.side")
                if rnd == 1 and n == 1 and "hands" not in shots: shots["hands"] = 1; await pg.screenshot(path=f"{OUT}/sec_{tag}_hands.png")
                # P1 always rock; P2 scissors -> P1 wins each round
                await pg.keyboard.press("1" if n == 1 else "0"); await pg.wait_for_timeout(200)
                if rnd == 1 and n == 1: await pg.screenshot(path=f"{OUT}/sec_{tag}_locked.png")
            elif shooting and "shoot" not in shots:
                shots["shoot"] = 1; await pg.wait_for_timeout(450); await pg.screenshot(path=f"{OUT}/sec_{tag}_shoot.png"); await pg.wait_for_timeout(900); await pg.screenshot(path=f"{OUT}/sec_{tag}_reveal.png")
            await pg.wait_for_timeout(40)
        await pg.wait_for_timeout(2500); await pg.screenshot(path=f"{OUT}/sec_{tag}_result.png")
        print("rps score", await pg.evaluate("OHRF.Party.s.players.map(p=>p.score)"))
        # Retro Fighter same screen: cover + move call
        await pg.goto(URL); await pg.wait_for_timeout(900)
        await pg.click(".mbtn[data-act=local]"); await pg.click("[data-game=fighter]"); await pg.click("#selLock"); await pg.wait_for_timeout(200); await pg.click("#selLock")
        await pg.wait_for_selector("#readyCover", timeout=20000); await pg.wait_for_timeout(400); await pg.screenshot(path=f"{OUT}/sec_{tag}_ready.png")
        await pg.click("#readyCover"); await pg.wait_for_timeout(300)
        btn = pg.locator("#panel [data-move]:not([disabled])"); await btn.first.click(); await pg.wait_for_timeout(260); await pg.screenshot(path=f"{OUT}/sec_{tag}_call.png")
        await pg.wait_for_selector("#readyCover", timeout=20000); print("P2 cover:", await pg.inner_text("#readyCover"))
        print("errors:", errs); await b.close()
asyncio.run(main())
