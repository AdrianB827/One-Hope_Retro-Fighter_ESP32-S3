# Party Pack protocol v1 (WebSocket)

Status: **draft for implementation**, Nov 30, 2026. Rules owner: Mina. Hub owner: Nicholas. ESP32 port: Nicholas with Adrian.

The cartridge is a **party hub**. It runs its own Wi-Fi, serves the game page, and referees every party game. Retro Fighter stays the featured game on its existing protocol ([Match-Protocol.md](Match-Protocol.md), Adrian's ESP32 plan). This document covers the three party games only: **Quick Draw**, **Tug of War** and **Rock Paper Scissors**.

The rules live in one file: [`party/party-rules.js`](../party/party-rules.js) (`PartyRoom`). The hub never re-implements game logic. It moves messages in and out of a `PartyRoom` and drives the LED. The tests in [`party/test/party-rules.test.js`](../party/test/party-rules.test.js) are the contract for every port.

## Transport

| Item | Value |
| --- | --- |
| Endpoint | `ws://<host>/ws` on the same origin as the game page (ESP32: `ws://192.168.4.1/ws`) |
| Frames | JSON text, one object per frame, max 1 KiB from clients |
| Rooms | One room per hub. Max 2 players. A third connection gets `{"t":"error","code":"room_full"}` |
| Identity | The client sends a stable `id` it generates once and keeps in `localStorage`. Reconnecting with the same `id` keeps the player's slot. No tokens: it's a party game on a private hotspot |
| Ticks | The hub calls `room.tick()` every 30 ms |
| Broadcast | After any input or tick that changes `rev`, send each socket `room.snapshot(itsId)`. Also send it every 500 ms so countdown timers stay fresh |
| Disconnect | Socket closes → `room.disconnect(id)`. Still gone after 30 s → `room.leave(id)` |
| LED | Whenever `room.led()` changes, set the cartridge RGB to that hex color (Node: log it, or forward to `http://<esp>/led?color=RRGGBB`) |

## Client → hub

| Message | When | Effect |
| --- | --- | --- |
| `{"t":"hello","id":"k3x9…","name":"Mina"}` | First frame after connecting | `room.join(id, name)`; reply with a state snapshot |
| `{"t":"pick","game":"quickdraw"}` | Lobby or after a match; Player 1 only | `room.pick(id, game)` (`quickdraw`, `tug`, `rps`) |
| `{"t":"ready"}` | Lobby or after a match | `room.ready(id)`; both ready → 3-second countdown |
| `{"t":"tap"}` | Quick Draw | `room.input(id, msg)` |
| `{"t":"mash","n":6}` | Tug of War; send the taps counted since the last message, about every 100 ms | `room.input(id, msg)`; the room caps `n` and ignores messages sent too fast |
| `{"t":"throw","hand":"rock"}` | Rock Paper Scissors; `rock`, `paper` or `scissors` | `room.input(id, msg)` |
| `{"t":"leave"}` | Player quits to the menu | `room.leave(id)`, then the hub closes the socket |
| `{"t":"ping"}` | Optional keep-alive | Reply `{"t":"pong"}` |

Any `PartyError` thrown by the room is sent back as `{"t":"error","code":"<code>"}`: `room_full`, `host_only`, `unknown_game`, `game_running`, `no_game`, `not_joined`, `invalid_request`. Unknown `t` → `invalid_request`.

## Hub → client

`{"t":"state", …}` is exactly what `room.snapshot(id)` returns:

```json
{
  "t": "state", "rev": 42, "game": "rps", "phase": "pick", "round": 2, "firstTo": 3,
  "remainingMs": 6400, "you": 2,
  "players": [
    { "slot": 1, "name": "Mina", "connected": true, "ready": false, "score": 1 },
    { "slot": 2, "name": "Nic",  "connected": true, "ready": false, "score": 0 }
  ],
  "pos": null, "picked": { "1": true, "2": false }, "myPick": null,
  "winner": null, "led": "#FF8000",
  "lastEvent": { "seq": 17, "kind": "picked", "slot": 1 }
}
```

The snapshot is personal: `you` and `myPick` depend on the receiver. An opponent's Rock Paper Scissors pick is **never** sent before the reveal; there's a test for this.

### Phases

`lobby` → `countdown` → game phase → `round_end` → next round … → `result`

| Game | Game phases | Round won when | Match |
| --- | --- | --- | --- |
| Quick Draw | `wait` (random 1.5–4.5 s) → `go` (DRAW! on screen) | First `tap` in `go`. A `tap` in `wait` is a foul: the other player scores. No tap within 3 s of GO: round void | First to 3 |
| Tug of War | `pull` | Rope reaches −100 (Player 1) or +100 (Player 2), or the leader when 20 s run out | First to 2 |
| Rock Paper Scissors | `pick` (10 s) | Rock > scissors > paper > rock. No pick by the deadline loses; both missing or a tie scores nobody | First to 3 |

`lastEvent.kind` values the client animates: `join`, `leave`, `disconnect`, `pick`, `ready`, `start`, `round`, `go`, `picked`, `round_won` (with `winner`, plus `foul`, `ms`, `tooSlow`, `timeUp`, `pos` or `hands`), `match_won` (same fields as the final `round_won`, with `winner` = match winner; the final round's `round_won` is replaced by it in the same update).

## The cartridge (ESP32-S3)

| Item | Value |
| --- | --- |
| Wi-Fi | Soft AP `OneHope-XXXX` (last 4 hex of the MAC), WPA2 password `letsplay`, IP `192.168.4.1` |
| Captive portal | DNS server answers every name with `192.168.4.1`, and the web server redirects unknown paths to `/`, so phones open the game automatically after joining |
| Files | `web/index.html` served from LittleFS at `/` |
| Join QR code | On the cartridge sticker: `WIFI:T:WPA;S:OneHope-XXXX;P:letsplay;;` |
| LED | Single onboard RGB pixel on GPIO48. The party referee supplies the state. Retro Fighter uses character colors |
| Retro Fighter | Unchanged: Adrian's existing ESP32 plan runs alongside on the same web server |

## v2 (Dec 2026): 2–4 players and five more games

- Rooms hold **2–4 players** (slots 1–4). The lowest slot is the host and picks the game; the game starts when every player is Ready. Joining mid-game returns `game_running`; a 5th player gets `room_full`.
- Teams (Tug of War, Air Hockey): **odd slots vs even slots**. Team games score every member, so `winners` can hold several slots.
- New snapshot fields: `host`, `kind` (`rounds` | `turns` | `realtime`), `winners`, `players[].team`, `out` (Quick Draw), `board` / `turnSlot` / `lastDrop` (Connect Four), `sim` (realtime games: positions, shots, ring).
- New client → hub messages (the hub forwards them to `room.input`):

| Message | Game | Meaning |
| --- | --- | --- |
| `{"t":"drop","col":3}` | connect4 | drop a disc on your turn |
| `{"t":"move","x":0.5,"y":0.3}` | hockey | paddle target in your half (0..1, y=0 at your goal line) |
| `{"t":"stick","x":-1..1,"y":-1..1}` | tanks, sumo | joystick direction |
| `{"t":"fire"}` | tanks | shoot (cooldown + max 3 shots) |
| `{"t":"turn","dir":-1/0/1}` | curve | steer left / straight / right |

- Realtime games advance in `room.tick()` (the hub's 30 ms timer) and change `rev` every tick while playing, so the hub publishes ~33 snapshots/s. Snapshots stay under ~1.5 KB with 4 players.
- Rules and tests: `party/party-rules.js`, `party/test/party-v2.test.js` (16 tests). The ESP32 port needs these games too.

### QR join (Dec 2026)
The big screen shows a QR code for `<host>/?join` (opens straight into Party · Phones). On the cartridge, firmware can also set
`window.ONEHOPE_WIFI = {ssid:"OneHope-XXXX", pass:"letsplay"}` in a small script served before the page; the big screen then shows a
second QR that joins the cartridge Wi-Fi. QR generation: qrcode-generator (MIT) inlined from `web/src/vendor/`.

## Party lighting integration

Use the referee snapshot for every phone. The big screen publishes lighting when present. In a session without a screen, the host publishes. The cartridge accepts one lighting writer at a time. Lobby and simultaneous play use orange. For a turn, set `phase` to `turn` and `turnSlot` to the active slot. The UI and pixel use blue, red, green and yellow for slots 1 through 4.

For a competitive result, publish `phase: "result"` and the winning slots in `winners`. One winner flashes their color. Multiple winners flash orange. For solo and cooperative games, publish `playMode: "solo"` or `"cooperative"` and set `outcome: "failure"` for a shared loss. A shared victory flashes orange and a shared loss fades orange to dark. The result holds until a new lobby or countdown. Returning to the main menu releases the light to blue.
### Playing together on the cartridge

Join the same OneHope Wi-Fi on every device and open Party Mode in the cartridge app or visit `http://192.168.4.1/`. Each player joins under their own name. Confirm the lobby shows both names before choosing a game. The first available phone runs the rules automatically. Keep the hosting game open during play. To use a dedicated big screen, join it first.

For a party minigame, the lobby host picks the game and each player taps Ready. For Retro Fighter, both players select Retro Fighter, choose their own fighter and tap Join Match. Fighter seats are assigned in join order. The cartridge relays match requests to the same referee over its local WebSocket. The referee runs the same turn and damage rules used by the Node match server.

If the referee leaves, the remaining phones can form a new lobby. The departing referee's in-memory match cannot be resumed on a different phone.
