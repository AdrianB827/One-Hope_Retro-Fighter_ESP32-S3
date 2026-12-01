import asyncio, sys
from playwright.async_api import async_playwright
URL = "http://localhost:8765/web/index.html"; OUT = "/home/claude/work"
async def run(b, w, h, tag):
    pg = await b.new_page(viewport={"width": w, "height": h})
    errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(URL); await pg.wait_for_timeout(900)
    await pg.click(".mbtn[data-act=local]"); await pg.wait_for_timeout(500); await pg.screenshot(path=f"{OUT}/tr_{tag}_hub.png")
    await pg.click("[data-game=tug]"); shots = 0; seen = set()
    for i in range(900):
        s = await pg.evaluate("[OHRF.Party.s.phase, OHRF.Party.s.round, OHRF.Party.s.pos]")
        if s[0] == "result": break
        if s[0] == "pull":
            for _ in range(3): await pg.keyboard.press("l" if i % 4 else "a")
            if abs(s[2]) > 45 and ("mid", s[1]) not in seen: seen.add(("mid", s[1])); await pg.screenshot(path=f"{OUT}/tr_{tag}_tug_mid{s[1]}.png")
        if s[0] == "round_end" and ("end", s[1]) not in seen:
            seen.add(("end", s[1])); await pg.wait_for_timeout(900); await pg.screenshot(path=f"{OUT}/tr_{tag}_tug_splash{s[1]}.png")
        await pg.wait_for_timeout(70)
    await pg.wait_for_timeout(2600); await pg.screenshot(path=f"{OUT}/tr_{tag}_tug_result.png")
    await pg.click(".victory [data-x=games]"); await pg.wait_for_timeout(300)
    await pg.click("[data-game=rps]"); seen = set()
    for i in range(600):
        s = await pg.evaluate("[OHRF.Party.s.phase, OHRF.Party.s.round]")
        if s[0] == "result": break
        if s[0] == "pick" and ("p", s[1]) not in seen:
            seen.add(("p", s[1])); await pg.wait_for_timeout(1200)
            if s[1] == 1: await pg.screenshot(path=f"{OUT}/tr_{tag}_rps_pick.png")
            await pg.keyboard.press(["1","2","3"][s[1] % 3]); await pg.wait_for_timeout(300)
            if s[1] == 1: await pg.screenshot(path=f"{OUT}/tr_{tag}_rps_locked.png")
            await pg.keyboard.press("0"); await pg.wait_for_timeout(1000)
            await pg.screenshot(path=f"{OUT}/tr_{tag}_rps_reveal{s[1]}.png")
        await pg.wait_for_timeout(70)
    await pg.wait_for_timeout(2600); await pg.screenshot(path=f"{OUT}/tr_{tag}_rps_result.png")
    print(tag, "errors:", errs)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        await run(b, int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]); await b.close()
asyncio.run(main())
