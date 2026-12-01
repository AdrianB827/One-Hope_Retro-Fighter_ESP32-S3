# Web client: menu, battle screen, turn banners, victory

Owner: Mina. Branch: `feature/battle-layout`.

`web/index.html` is the whole browser game in one file. It needs no build step, no npm packages and no internet, and the fonts are embedded. It covers Adrian's Wednesday demo list:

- **Main menu** built on Adrian's artwork (`One Hope_ Retro Fighter Menu.png`, embedded with the painted buttons cleaned off). Live buttons sit where the painted ones were, styled the same way: silver bevel with notched corners, cyan diamond gems, and a bright-blue glowing selection with ▶. The options are **Start Game**, **Connect to Player** (the option to play another person in the browser), **Options** and **Credits**. Arrow keys and Enter work, like a console.
- **One visual system everywhere.** HUDs, move cards, dialogs and the turn plate reuse that frame. All text uses the pixel font Press Start 2P. The battlefield is painted in colors sampled from the art: the big moon, moonlit clouds, snowy mountains, the castle on the cliff, the lake reflection and a blue lily field.
- **Battle screen** in the README layout. Player 1 is on the left and Player 2 on the right, facing each other across a grassy field with the moon centered in a starry sky. Each fighter's full name, HP and MP sit in their top corner. The bottom panel shows four moves, each with the stat it scales with, its MP or HP cost, and its effect. On the opponent's turn it shows only "Player N's Turn...".
- **Turn banner**: an ornate "Player 1's Turn" plate accented in the active fighter's color (white for Jayden, gold for Lysander), plus a small LED gem on that fighter's HUD.
- **Victory screen** with a big **VICTORY**, after which the fight ends. In online play the loser sees **DEFEAT**. It offers Rematch or New Match, and Main Menu.
- **Character select.** All five fighters are playable, with portraits, HP and MP, five-segment ATK/DEF/ARC/SPD bars, LED color and all four moves. In same-screen play, P1 picks first and then P2. Online, you pick your own fighter, and the host falls back to Jayden if it doesn't support that fighter yet.

## Run it

**Same screen, no server.** Open `web/index.html` in Chrome and press Start Game. Two players share one screen.

**Two browsers, same Wi-Fi.** Use Nicholas's host (branch `codex/nicholas-match-host`) with the small `/play` route below.

```powershell
cd server
npm start
```

Then open `http://<laptop-ip>:8080/play` on both devices and press **Connect to Player → Join Match** on each. The first device to join is Player 1.

**With music.** The tracks in `/audio` play when the page is served from the repo root, for example with `npx serve .` and then `/web/index.html`. Without them the game is silent and works the same.

## Tested November 30

| Check | Result |
| --- | --- |
| Same-screen match, desktop 1440×900 and phone 390×844 | Full match to victory, then rematch and quit to menu, with no console errors |
| Online match through Nicholas's current host, two separate browsers | Both screens agree on HP, MP and turn after every move. Player 1 wins on the 13th move, which matches the host README. P1 sees VICTORY and P2 sees DEFEAT. New Match resets the room |
| Nicholas's host tests with the `/play` route added | 10 of 10 pass |

## What's placeholder (Adrian, edit `CONFIG` at the top of the script)

Every value Adrian still has to approve lives in one `CONFIG` block.

- **Move damage (`power`), MP and HP costs.** The character files list these as TBD, so the numbers in `CONFIG` are development placeholders. Move names, types, scaling and effects come from `characters/*.md`.
- **Damage formula.** The placeholder is `power × (1 + (attacker stat − defender DEF) / 100)`. Hybrid moves average ATK and ARC.
- **Effects follow the character files.** Darkness deals 5 HP a turn for 3 turns and ignores DEF. Radiant Light lowers ATK by 10 for 2 turns, with a floor of 10. Rosaria heals 5% a turn for 3 turns. Lion's Roar gives +10 ATK and −10 DEF for 3 turns. Effects don't stack or refresh while active.
- **Opening turn.** Higher SPD opens (README proposal) and a tie goes to Player 1.
- **Low MP.** If no move is affordable, a **Rest (+20 MP)** button appears. This is a placeholder until the low-MP rule is decided.
- **One naming mismatch.** The README still lists **X-Slash** as Jayden's move, but `characters/jayden-kamikage.md` now has **Mother's Rosaria** in that slot. The client follows the character file.

**Sprites.** The fighters are procedural pixel-art placeholders drawn from the appearance notes, with idle, attack, cast, hurt, defeated and victory poses. To drop in real art, define the following before the main script and each pose swaps to the image automatically:

```js
window.SPRITES = { jayden: { idle: "...png", hurt: "...png", defeated: "...png" } };
```

## Integration notes for Nicholas

- The client speaks [Match Protocol v1](../docs/Match-Protocol.md) as written: join, select, move, state polling at 700 ms, leave and reset. It renders the host's state as the source of truth and serializes requests.
- **Fighter selection.** P1 asks for `jayden` and P2 asks for `lysander`. If the host answers `unknown_fighter`, the client falls back to `jayden`. The current host therefore plays a Jayden mirror, and Lysander appears automatically once the host accepts him.
- **Move IDs** the client sends: `crescent-fang`, `radiant-light`, `mothers-rosaria`, `luminescent-shadow`, `tempest-slash`, `golden-vow`, `lions-roar`, `stormbringer`. For ruleset `development-xslash-v1` the client shows only X-Slash. Any new ruleset ID uses the full roster. Add a line to `CONFIG.hostRulesets` if you ship a partial ruleset.
- **Status effects online.** If you add `players[].effects` to state (for example `{ "darkness": { "turns": 2 } }`), the HUD chips show it.
- **Same-origin requirement.** Serve the page from the host so no CORS setup is needed. The 7-line `/play` route is in `nic-host-play-route.patch` and keeps your test page at `/`.
- **Cartridge LED.** Options has a "Cartridge LED URL" field, for example `http://192.168.4.1/led?color={hex}`. On every turn change the page sends a fire-and-forget GET with the fighter's color (Jayden `FFFFFF`, Lysander `FFC000`). This can drive the white/gold demo light from the browser if the firmware exposes an endpoint.

# Integrated browser client

Imported from Mina's `feature/battle-layout` commit `36e8632`. The original interface, art, animation, character selection, and online session client are preserved. Combat configuration and engine now live in `shared/combat.cjs` and are shared with Nicholas's Node host.

Run `npm start` from `server`, then open `http://localhost:8080/play`. Two devices on the laptop's Wi-Fi can open `http://<laptop-ip>:8080/play`. Choose **Connect to Player** for online play or **Start Game** for a two-player same-screen match. No separate route patch is necessary. Same-origin audio files are served by the host. The browser and server require no internet during play.

Online mode supports all five fighters and all 20 current moves with provisional balance. It sends move choices through Match Protocol v1 and displays the server's HP, MP, effects, turn, and winner. Backstab randomness is rolled only on the host. Wait is available if no move is affordable. HP-consuming moves are disabled if their cost would defeat the actor. An interrupted match offers Reset Match.

Mina's legacy `development-xslash-v1` fallback remains supported. The default is now `development-roster-v1`, which uses the full roster including Mother's Rosaria. Edit shared configuration rather than maintaining independent browser/server balance tables.

Provisional extras include damage pacing, late-match healing suppression, and low-resource recovery. Same-screen Blood Pact remains local-only. Hidden passives and transformations from the evolving character specs are not implemented. These are development rules requiring Adrian's review.

Validation on November 30: the actual OnlineSession code completed a match against the HTTP host and reset it; all 19 server tests pass. Browser script syntax was checked. Native browser access failed during visual QA, so rendered desktop/mobile layout and click-through checks remain pending. ESP32 and physical-phone checks also remain pending.
