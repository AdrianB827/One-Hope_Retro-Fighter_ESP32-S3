# Nicholas's party hub and Retro Fighter host

A Node.js 22+ host serving Mina's game client with two kinds of multiplayer: one WebSocket `PartyRoom` for the party games (Quick Draw, Tug of War, Rock Paper Scissors, using Mina's unchanged `party/party-rules.js`) and the HTTP Retro Fighter match with five-fighter combat from `shared/combat.cjs`. The only dependency is `ws`; install it once with `npm ci`. No ESP32 is needed for this laptop-hosted mode.

## Run on Windows

From this checkout's repository root:

```powershell
cd server
npm ci
npm test
npm start
```

Open `http://localhost:8080/` and choose **Join Party**. Player 1 chooses a game, then both players press **Ready**. After a result, one player presses **Rematch**, which returns both to the lobby; the other presses **Ready**. **Play** runs same-screen games without joining the network room.

Party identity is stored in `localStorage`: two tabs on the same browser origin are the same player. For two players on one laptop, use different browser profiles, or open `http://localhost:8080/` for P1 and `http://127.0.0.1:8080/` for P2. A second connection with the same ID takes over the existing slot and closes the older socket.

`/` and `/play` serve the same `web/index.html`, read anew on each request. Music and Quick Draw artwork are served from the same origin. The original diagnostic page is now at `/diagnostics`: join and select Jayden in two tabs, then alternate X-Slash. Player 1 wins after 13 accepted moves.

For online Retro Fighter, choose **Join Party**, then the **Retro Fighter** card, pick a fighter and join; the second phone does the same.

`/` and `/play` serve the integrated game; `/diagnostics` is the minimal diagnostic client. `HOST` and `PORT` override the default `0.0.0.0:8080`. Stop with Ctrl+C. Use only a trusted local network; this development service has no production authentication or HTTPS.

## Combat and shared source

`shared/combat.cjs` contains Mina's provisional roster, moves, costs, effects, damage calculation, speed-based opener (ties to Player 1), and match pacing. Both browser same-screen play and Node use this module. The online host decides outcomes, random rolls, resources, effects, and victory. The browser displays the returned state.

All five fighters and 20 current moves are supported. Jayden uses Mother's Rosaria; X-Slash is retained only for the original test fixture. Host ruleset: `development-roster-v1`.

**Balance is provisional.** This implementation uses Mina's values with Nicholas's approval for development, not Adrian's final balancing approval. This includes increasing/decreasing damage phases and the late Eclipse phase disabling healing. The online HUD displays the current phase. No affordable move: **Wait** restores up to 35 MP and ends the turn. The host rejects Wait when a normal move is affordable. Same-screen Blood Pact remains a local-only experiment; it is not an online command.

Status support includes Darkness, regeneration, ATK/DEF changes, shield, resource absorption, revenge bonus, missing-HP scaling, and a host-only Backstab roll. Mina's implemented subset is not every character-spec mechanic: hidden passives, Solar Eclipse transformation, revival, and final rule reconciliation remain pending. Fenrir follows its character-specific refresh exception; other active effects do not refresh or stack. Costs cannot defeat the acting fighter.

## Legacy fixture

For Adrian's original deterministic X-Slash example:

```powershell
$env:RULESET = 'xslash'
npm start
```

This serves `development-xslash-v1`: Jayden mirror, fixed 50 damage, 10 MP cost, Player 1 opens. Remove the environment override to return to the roster:

```powershell
Remove-Item Env:RULESET
```

## Party transport and LED

`/ws` implements [Party Protocol v1](../docs/Party-Protocol.md). It calls `tick()` every 30 ms, sends each connected player their own snapshot whenever the revision changes, and pushes fresh snapshots every 500 ms. Rock Paper Scissors hands remain private until reveal. A closed socket marks its player disconnected; reconnecting within 30 seconds keeps the slot, otherwise the player leaves. Explicit leave frees the slot immediately.

JSON text messages over 1 KiB, malformed JSON, binary messages and invalid commands receive `invalid_request` without closing the connection. The first valid message must be `hello`. `ws`'s automatic payload-close limit is disabled so the application can return that recoverable error; this laptop development host is for the private network specified above.

LED changes log by default. To forward them to a bench ESP32 endpoint, set the URL before starting:

```powershell
$env:LED_URL = 'http://192.168.4.1/led?color={hex}'
npm start
```

The host substitutes six hex digits without `#` and sends a GET for each color change, in order. Requests time out after two seconds; failures are logged and do not stop games. This hook has been tested with a local HTTP stand-in, not physical hardware. Remove the override with `Remove-Item Env:LED_URL`.

When embedding `createHost()`, call `partyHub.close()` before `server.close()` to close upgraded sockets and timers. The command-line host handles Ctrl+C and SIGTERM this way.


The original `combat/example-turn.json` and ten regression tests remain valid for this mode. A roster example is in `combat/roster-example-turn.json`.

## Retro Fighter session behavior

Clients poll `/state` every 700 ms, which also acts as a heartbeat. After 30 seconds without a request, a player is disconnected and play stops. Backgrounding a phone/browser may trigger this timeout. **Leave** interrupts immediately. There is no automatic reconnection in this slice.

After victory or interruption, either existing player can click **Reset completed/interrupted match**. Reset clears both tokens and creates a new match; both tabs must join again. The other tab may briefly show `unauthorized` when its old token expires. Reloading a tab loses its token; another player can reset after the timeout, or you can restart the server if both tokens are lost.

## Retro Fighter handoff

- Nicholas: review the [protocol](../docs/Match-Protocol.md) with Adrian and Mina; record any agreed changes. Supply the [sample turn](../combat/example-turn.json) and [test record](../docs/Multiplayer-Test-Record.md).
- Mina: use `/join`, `/command`, and `/state` from Flutter; display the host's values and handle stale revisions and interruptions. Flutter has not been changed by this slice. A separately hosted browser client would need an explicit origin/CORS design; the bundled same-origin test page works without that.
- Adrian: implement the agreed contract in C++ and reproduce the example turn on the ESP32. Confirm combat values and opening order. Verify Wi-Fi and RGB on the physical board.
- Together: finish a two-Android-phone match with the ESP32 hosting and the laptop server stopped. Record the real devices and results; the automated laptop tests do not establish that hardware milestone.

Task 1's Node party hub is implemented. Task 2's ESP32 port, Android shell, two-phone LAN demonstration and physical LED checks remain team integration work. See the [test record](../docs/Multiplayer-Test-Record.md) and [current assignment](../docs/NIC-START-HERE.md).

Poll every 700 ms. After 30 seconds without requests, the match is interrupted; background tabs may time out. Leave interrupts immediately. Reset after victory/interruption invalidates both tokens, and both players rejoin. There is no reconnect or persistence. The diagnostic page can also reset a session. If both tokens are lost, restart the host.

See [protocol](../docs/Match-Protocol.md), [test record](../docs/Multiplayer-Test-Record.md), and [browser integration notes](../web/README.md). Adrian and Mina still need to agree on the contract and final rules. Flutter currently uses its own phone-hosted demo and has not been connected to this Node host. ESP32 firmware and the two-Android-phone portable demonstration still require physical-board integration.
