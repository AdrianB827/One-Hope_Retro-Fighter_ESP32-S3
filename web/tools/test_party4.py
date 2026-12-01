"""4 browsers on the hub; each page runs a little bot; checks every game reaches a result."""
import asyncio, sys
from playwright.async_api import async_playwright
URL = sys.argv[1]; GAMES = sys.argv[2].split(","); N = int(sys.argv[3]); OUT = "/home/claude/work"
BOT = """(() => { const P = OHRF.Party; clearInterval(window.__bot); window.__bot = setInterval(() => { const s = P.s; if (!s) return; const me = s.you, r = Math.random;
  if (s.game === 'connect4' && s.phase === 'turn' && s.turnSlot === me) P.send({t:'drop', col: me === 1 ? 0 : Math.floor(r()*s.board.cols)});
  if (s.game === 'hockey' && s.phase === 'play' && s.sim) { const pk = s.sim.puck, q = s.sim.p[me]; P.send({t:'move', x: Math.min(1, Math.max(0, pk.x/100 + (r()-.5)*.2)), y: r()}); }
  if ((s.game === 'tanks' || s.game === 'sumo') && s.phase === 'play' && s.sim) { const q = s.sim.p[me], o = Object.entries(s.sim.p).find(([k,v]) => +k !== me && v.alive !== false); if (q && o) { const t = o[1]; const dx = s.game==='sumo'? t.x-q.x : t.x-q.x, dy = t.y-q.y, d = Math.hypot(dx,dy)||1; P.send({t:'stick', x: dx/d, y: dy/d}); } if (s.game === 'tanks') P.send({t:'fire'}); }
  if (s.game === 'curve' && s.phase === 'play') P.send({t:'turn', dir: [-1,0,1][Math.floor(r()*3)]});
  if (s.game === 'quickdraw' && s.phase === 'go' && me === 2) P.send({t:'tap'});
  if (s.game === 'tug' && s.phase === 'pull' && me % 2 === 1) P.send({t:'mash', n: 12});
  if (s.game === 'rps' && s.phase === 'pick' && !s.myPick) P.send({t:'throw', hand: me === 1 ? 'rock' : 'scissors'});
}, 120); })()"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome")
        errs, pages = [], []
        for i in range(N):
            c = await b.new_context(viewport={"width": 390, "height": 800}); pg = await c.new_page()
            pg.on("pageerror", lambda e, i=i: errs.append(f"P{i+1}: {e}"))
            await pg.goto(URL); await pg.wait_for_timeout(600); await pg.click(".mbtn[data-act=online]"); await pg.wait_for_timeout(900)
            pages.append(pg)
        await pages[0].screenshot(path=f"{OUT}/m4_hub.png")
        for game in GAMES:
            host = pages[0]
            await host.evaluate(f"OHRF.Party.send({{t:'pick', game:'{game}'}})"); await host.wait_for_timeout(400)
            for pg in pages: await pg.evaluate("OHRF.Party.send({t:'ready'})"); await pg.evaluate(BOT)
            shot = False
            for it in range(1500):
                st = await host.evaluate("[OHRF.Party.s.phase, OHRF.Party.s.round]")
                if st[0] == "result": break
                if st[0] in ("play", "turn") and not shot:
                    await host.wait_for_timeout(2500); shot = True
                    await host.screenshot(path=f"{OUT}/m4_{game}.png"); await pages[1].screenshot(path=f"{OUT}/m4_{game}_p2.png")
                await host.wait_for_timeout(200)
            for pg in pages: await pg.evaluate("clearInterval(window.__bot)")
            await host.wait_for_timeout(1500)
            res = await host.evaluate("[OHRF.Party.s.phase, OHRF.Party.s.winners, OHRF.Party.s.players.map(p=>p.score)]")
            print(game, res, [await pg.evaluate("document.querySelector('.victory h2')?.getAttribute('aria-label')") for pg in pages], flush=True)
            await host.screenshot(path=f"{OUT}/m4_{game}_result.png")
            for pg in pages: await pg.evaluate("document.querySelectorAll('.victory').forEach(n=>n.remove())")
        print("errors:", errs[:6], flush=True)
        for pg in pages: await pg.evaluate("OHRF.Party.send({t:'leave'})")
        await b.close()
asyncio.run(main())
