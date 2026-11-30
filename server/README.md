# Nicholas's multiplayer test host

A dependency-free Node.js host for developing the shared match protocol without an ESP32. This is a proposed integration contract for Adrian and Mina to review, not an already integrated firmware or Flutter implementation.

The first slice supports two players, Jayden selection, alternating X-Slash moves, HP/MP updates, victory, invalid-action rejection, and interrupted-session reset. The bundled browser page is a development client, not the final Flutter Web game.

## Run on Windows

Use Node.js 22 or newer. No npm packages need to be installed. From the repository root:

```powershell
cd server
npm test
npm start
```

Open `http://localhost:8080` in two independent tabs. Each tab has its own player token. Click **Join match** and **Select Jayden** in each. Take turns clicking **X-Slash**. The displayed JSON includes HP, MP, active player, and the final winner. Player 1 wins after the thirteenth accepted move under this fixture.

For two phones, connect the laptop and phones to the same Wi-Fi and open one of the printed `LAN client` addresses on each phone. Keep the laptop running. If Windows Firewall prompts, allow Node on the private network used for testing. Guest Wi-Fi may prevent devices from reaching one another. No ESP32 is involved in this test.

The host listens on all IPv4 interfaces by default. For laptop-only testing:

```powershell
$env:HOST = '127.0.0.1'
npm start
```

`PORT` can override port 8080. Stop with Ctrl+C. This plain-HTTP development server is intended for a trusted local network, not public internet hosting.

## Provisional combat fixture

Both players use Jayden with the documented 350 HP and 150 MP. For this integration slice only, X-Slash deals a fixed 50 damage and costs 10 MP; Player 1 always opens. Damage does not yet use ATK/DEF. These choices are development placeholders requiring Adrian's review. Edit `src/rules.js` and update the example fixture together when rules change.

Only Jayden and X-Slash are supported. The remaining fighters, moves, SPD opening rule, balance, animations, and LED integration remain future work. The default fixture has enough MP to reach victory; insufficient-MP rejection is tested with a separate low-resource setup.

## Session behavior

Clients poll `/state` every 700 ms, which also acts as a heartbeat. After 30 seconds without a request, a player is disconnected and play stops. Backgrounding a phone/browser may trigger this timeout. **Leave** interrupts immediately. There is no automatic reconnection in this slice.

After victory or interruption, either existing player can click **Reset completed/interrupted match**. Reset clears both tokens and creates a new match; both tabs must join again. The other tab may briefly show `unauthorized` when its old token expires. Reloading a tab loses its token; another player can reset after the timeout, or you can restart the server if both tokens are lost.

## Handoff before December 2

- Nicholas: review the [protocol](../docs/Match-Protocol.md) with Adrian and Mina; record any agreed changes. Supply the [sample turn](../combat/example-turn.json) and [test record](../docs/Multiplayer-Test-Record.md).
- Mina: use `/join`, `/command`, and `/state` from Flutter; display the host's values and handle stale revisions and interruptions. Flutter has not been changed by this slice. A separately hosted browser client would need an explicit origin/CORS design; the bundled same-origin test page works without that.
- Adrian: implement the agreed contract in C++ and reproduce the example turn on the ESP32. Confirm combat values and opening order. Verify Wi-Fi and RGB on the physical board.
- Together: finish a two-Android-phone match with the ESP32 hosting and the laptop server stopped. Record the real devices and results; the automated laptop tests do not establish that hardware milestone.

A full standalone web game remains a separate proposed deliverable subject to course clarification.
