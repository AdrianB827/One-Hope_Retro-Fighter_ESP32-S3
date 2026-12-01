# Nicholas's integrated multiplayer host

The default host now serves Mina's browser game and resolves five-fighter combat. No ESP32 is needed for this laptop-hosted development mode. Node.js 22+ is required; there are no npm dependencies.

## Run

From the repository root:

```powershell
cd server
npm test
npm start
```

Open `http://localhost:8080/play` in two tabs. On each, choose **Connect to Player**, join, and select a fighter. For phones on the same Wi-Fi, use the printed LAN address with `/play` appended. Keep the laptop running. Windows may require Node access on the private network; guest Wi-Fi may block device-to-device traffic.

`/` remains a minimal diagnostic client. `/play` serves the integrated game, shared combat script, and same-origin music. `HOST` and `PORT` override the default `0.0.0.0:8080`. Stop with Ctrl+C. Use only a trusted local network; this development service has no production authentication or HTTPS.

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

The original `combat/example-turn.json` and ten regression tests remain valid for this mode. A roster example is in `combat/roster-example-turn.json`.

## Sessions and handoff

Poll every 700 ms. After 30 seconds without requests, the match is interrupted; background tabs may time out. Leave interrupts immediately. Reset after victory/interruption invalidates both tokens, and both players rejoin. There is no reconnect or persistence. The diagnostic page can also reset a session. If both tokens are lost, restart the host.

See [protocol](../docs/Match-Protocol.md), [test record](../docs/Multiplayer-Test-Record.md), and [browser integration notes](../web/README.md). Adrian and Mina still need to agree on the contract and final rules. Flutter currently uses its own phone-hosted demo and has not been connected to this Node host. ESP32 firmware and the two-Android-phone portable demonstration still require physical-board integration.
