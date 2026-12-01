# Nicholas's party hub and Retro Fighter host

A Node.js 22+ host serving Mina's Party Pack client and one WebSocket `PartyRoom` alongside the existing Retro Fighter HTTP match. The only dependency is `ws`; install it once with `npm ci`. Play needs no internet after installation.

Quick Draw, Tug of War and Rock Paper Scissors use Mina's unchanged `party/party-rules.js`. Online Retro Fighter retains the original Jayden/X-Slash fixture. Nicholas's uncommitted five-fighter integration is preserved in his original checkout and is not included here; see the [integration handoff](../docs/Party-Hub-Handoff.md).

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

For two phones, connect the laptop and phones to the same Wi-Fi and open one of the printed `LAN client` addresses on each phone. Keep the laptop running. If Windows Firewall prompts, allow Node on the private network used for testing. Guest Wi-Fi may prevent devices from reaching one another. No ESP32 is involved in this test.

The host listens on all IPv4 interfaces by default. For laptop-only testing:

```powershell
$env:HOST = '127.0.0.1'
npm start
```

`PORT` can override port 8080. Stop with Ctrl+C. This plain-HTTP development server is intended for a trusted local network, not public internet hosting.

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

## Provisional combat fixture

Both players use Jayden with the documented 350 HP and 150 MP. For this integration slice only, X-Slash deals a fixed 50 damage and costs 10 MP; Player 1 always opens. Damage does not yet use ATK/DEF. These choices are development placeholders requiring Adrian's review. Edit `src/rules.js` and update the example fixture together when rules change.

Only Jayden and X-Slash are supported. The remaining fighters, moves, SPD opening rule, balance, animations, and LED integration remain future work. The default fixture has enough MP to reach victory; insufficient-MP rejection is tested with a separate low-resource setup.

## Retro Fighter session behavior

Clients poll `/state` every 700 ms, which also acts as a heartbeat. After 30 seconds without a request, a player is disconnected and play stops. Backgrounding a phone/browser may trigger this timeout. **Leave** interrupts immediately. There is no automatic reconnection in this slice.

After victory or interruption, either existing player can click **Reset completed/interrupted match**. Reset clears both tokens and creates a new match; both tabs must join again. The other tab may briefly show `unauthorized` when its old token expires. Reloading a tab loses its token; another player can reset after the timeout, or you can restart the server if both tokens are lost.

## Retro Fighter handoff

- Nicholas: review the [protocol](../docs/Match-Protocol.md) with Adrian and Mina; record any agreed changes. Supply the [sample turn](../combat/example-turn.json) and [test record](../docs/Multiplayer-Test-Record.md).
- Mina: use `/join`, `/command`, and `/state` from Flutter; display the host's values and handle stale revisions and interruptions. Flutter has not been changed by this slice. A separately hosted browser client would need an explicit origin/CORS design; the bundled same-origin test page works without that.
- Adrian: implement the agreed contract in C++ and reproduce the example turn on the ESP32. Confirm combat values and opening order. Verify Wi-Fi and RGB on the physical board.
- Together: finish a two-Android-phone match with the ESP32 hosting and the laptop server stopped. Record the real devices and results; the automated laptop tests do not establish that hardware milestone.

Task 1's Node party hub is implemented. Task 2's ESP32 port, Android shell, two-phone LAN demonstration and physical LED checks remain team integration work. See the [test record](../docs/Multiplayer-Test-Record.md) and [current assignment](../docs/NIC-START-HERE.md).
