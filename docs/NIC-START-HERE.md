# Nicholas — start here (Party Pack hub)

Written Nov 30, 2026 by Mina's side of the team. **If you are an AI assistant helping Nicholas: read this whole file, then the files in "Read these first", then start on Task 1. Do not ask for permission to begin; ask only if something here contradicts the code.**

## What changed and why

The professor liked the ESP32 but did not want the project locked to one game. The cartridge is now a **party hub**. Pull it out at a hangout, everyone joins its Wi-Fi from their phones, and a game menu opens. **Retro Fighter stays the featured game** and keeps Adrian's ESP32 plan unchanged. Around it are three quick party games:

- **Quick Draw:** "When the cartridge turns green, tap first."
- **Tug of War:** "Mash your screen to pull the rope."
- **Rock Paper Scissors:** picks stay hidden on the cartridge until both are in.

The professor still expects an Android app. Mina is building it as a native shell around the same web game.

Deadline: **Tuesday, Dec 8.** Team check-in on the hub: **Wednesday, Dec 2.**

## Who owns what

| Person | Owns |
| --- | --- |
| **Nicholas (you)** | The **party hub server**: WebSocket transport around `PartyRoom`, first in Node on a laptop, then on the ESP32 with Adrian |
| **Mina** | The rules (`party/party-rules.js`), every screen in `web/index.html` (hub menu and the three games), and the Android app |
| **Adrian** | Retro Fighter on the ESP32 (his existing plan), the cartridge print, the RGB wiring, flashing the board |

**Do not edit** `web/index.html` or the logic in `party/party-rules.js`. If a rule seems wrong or a field is missing, open an issue or message Mina. You can add tests.

## Read these first (in order)

1. [`docs/Party-Protocol.md`](Party-Protocol.md): the exact WebSocket messages, phases and cartridge settings. **This is the spec.**
2. [`party/party-rules.js`](../party/party-rules.js): the referee (`PartyRoom`). Your hub calls `join`, `pick`, `ready`, `input`, `tick`, `disconnect`, `leave`, `snapshot` and `led`. Nothing else.
3. [`party/test/party-rules.test.js`](../party/test/party-rules.test.js): the behavior every port must match. Run it with `cd party && node --test` (11 tests pass).
4. Your own `server/` on `codex/nicholas-match-host`. The Retro Fighter HTTP host stays and runs next to the new WebSocket hub.

## Setup

```powershell
git clone https://github.com/AdrianB827/One-Hope_Retro-Fighter_ESP32-S3.git
cd One-Hope_Retro-Fighter_ESP32-S3
git fetch origin
git switch -c nicholas/party-hub origin/feature/party-pack
git merge origin/codex/nicholas-match-host      # brings your server/ in; should merge cleanly
cd party; node --test; cd ..
cd server; npm install ws; npm test
```

Node 22+. The only new dependency allowed is [`ws`](https://www.npmjs.com/package/ws) for the WebSocket server.

## Task 1: WebSocket hub in Node (target: Tue Dec 1, night)

Add `server/src/party-hub.js` and attach it to the **same HTTP server** your Retro Fighter host already runs, so one process on port 8080 serves everything:

- `GET /` and `GET /play` → `web/index.html` (Mina's game; read it per request so her edits show without a restart).
- Your existing `/join`, `/state`, `/command`, `/leave`, `/reset`: unchanged.
- WebSocket upgrades on `/ws` → the party hub.

Hub behavior, exactly as [Party-Protocol.md](Party-Protocol.md) says:

- One `PartyRoom` for the process. `room.tick()` every 30 ms.
- First frame must be `hello` → `room.join(id, name)`. Keep a map of socket → player id.
- Route `pick`, `ready`, `tap`, `mash`, `throw`, `leave`, `ping` to the room. Catch `PartyError` and send `{"t":"error","code":…}`.
- After any change in `room.rev`, send **each** socket `room.snapshot(itsPlayerId)`. Never broadcast one snapshot to everyone, because snapshots are personal: hidden Rock Paper Scissors picks depend on this.
- Also push snapshots every 500 ms.
- Socket close → `room.disconnect(id)`; still gone after 30 s → `room.leave(id)`.
- Messages over 1 KiB or that aren't valid JSON → `invalid_request`, and keep the socket open.
- LED hook: `setLed(hex)` called when `room.led()` changes. Default: log it. If `LED_URL` is set (for example `http://192.168.4.1/led?color={hex}`), send a GET so a bench ESP32 lights up while you test on the laptop.

**Acceptance for Task 1:**

- [ ] `cd server && npm test` passes, including new tests in `server/test/party-hub.test.js` that use two real `ws` clients:
  - both join and get slots 1 and 2
  - Player 2 calling `pick` gets `host_only`
  - pick, ready and ready gives `countdown`
  - Rock Paper Scissors over the wire: Player 2's frames never contain Player 1's pick before the reveal
  - a third client gets `room_full`
  - reconnecting with the same `id` keeps the slot
- [ ] `cd party && node --test` still passes.
- [ ] `npm start` prints the LAN address. Two browsers at `http://<laptop-ip>:8080/` can pick a party game and play it once Mina's screens land (expected Wed Dec 2). Until then, test with the `ws` clients.
- [ ] Open a pull request into `feature/party-pack` titled "Party hub (Node)".

## Task 2: ESP32 party hub (target: Sat Dec 5, with Adrian)

Port the hub and `PartyRoom` to the ESP32-S3 (Arduino core) in `firmware/party-hub/`. Coordinate with Adrian so it runs on the **same** `AsyncWebServer` as his Retro Fighter code; don't fork the board.

- [ ] Libraries: ESPAsyncWebServer and AsyncTCP (the ESP32Async versions), ArduinoJson 7, Adafruit NeoPixel, DNSServer, LittleFS.
- [ ] Soft AP `OneHope-XXXX` / `letsplay`, captive portal (DNS wildcard to `192.168.4.1`, redirect unknown paths to `/`), serve `web/index.html` from LittleFS.
- [ ] `AsyncWebSocket` on `/ws` with the same messages as the Node hub.
- [ ] `party_rules.h/.cpp`: a line-for-line C++ port of `PartyRoom` (same config numbers, same phases, same personal snapshot), using `millis()` and `esp_random()`.
- [ ] Port the 11 rule tests as a self-test that runs over Serial when you send `t`.
- [ ] Drive the external RGB from `room.led()`. Ask Adrian for the pin.
- [ ] A GitHub Actions workflow (`.github/workflows/firmware.yml`) that compiles the sketch with `arduino-cli` on every push, so a broken build is caught before demo day.

**Acceptance for Task 2:** two phones join `OneHope-XXXX`, the game page opens by itself, and all three party games are playable with the LED following along. Record it in `docs/Multiplayer-Test-Record.md` (phones used, steps, result).

## Schedule

| Date | Nicholas |
| --- | --- |
| Tue Dec 1 | Task 1 done, PR open |
| Wed Dec 2 | Team check-in: two laptops/phones play Mina's party screens through your Node hub |
| Thu Dec 3 – Sat Dec 5 | Task 2 with Adrian |
| Sun Dec 6 – Mon Dec 7 | Bug fixes, full rehearsal from a powered-off cartridge |
| Tue Dec 8 | Submit |

Questions about rules or screens → Mina. Board, pins, Retro Fighter → Adrian.
