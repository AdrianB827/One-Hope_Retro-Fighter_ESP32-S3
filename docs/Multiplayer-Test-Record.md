# Multiplayer integration test record

## Automated host checks — November 29, 2026

Implementation: `codex/nicholas-match-host` working tree. Windows, Node.js v24.22.1, npm 11.19.1. Command: `npm test` from `server`. Result: **10 tests passed, 0 failed**. These tests use actual HTTP requests to temporary localhost servers. Sandbox localhost restrictions required running the tests with local-network permission.

| Check | Observed result |
| --- | --- |
| Shared example turn | Exact before/after fixture matched; both players received identical state |
| Player admission and identity | Third player, missing token, and forged token rejected; tokens absent from shared state |
| Turn and move validation | Out-of-turn and unknown moves rejected without gameplay changes |
| Duplicate/stale requests | Repeated ID, stale revision, wrong match, malformed revision rejected |
| Simultaneous submissions | Two copies of one move produced one success and one rejection |
| Insufficient MP | Rejected with state unchanged using a low-MP test setup |
| Full match | 13 accepted moves reached Player 1 victory; subsequent moves rejected |
| Reset | Active match reset rejected; terminal reset invalidated old credentials and allowed fresh players |
| Disconnect | Explicit leave and simulated heartbeat expiry stopped play; polling did not reconnect expired player |
| Lobby and HTTP | Invalid selections and early attacks rejected; test page served; malformed JSON/content type rejected |

## Physical and interface checks — pending

Automated results do not verify browser interactions, phone networking, Flutter integration, ESP32 firmware, or LEDs. Record device names/builds and actual results when running these checks.

| Check | Steps and expected outcome | Status |
| --- | --- | --- |
| Two browser tabs | Join and select Jayden in each; alternate X-Slash to victory; both views agree | Pending manual run |
| Two phones on laptop host | Open printed LAN URL on both phones; complete same match | Pending devices/network |
| Interrupted session UI | Leave or close one client, wait up to 31 seconds if closed; other sees interruption; reset and rejoin | Pending manual run |
| Flutter client | Mina connects screens to proposed contract; checks HP/MP, disabled controls, error feedback | Pending integration |
| ESP32 example turn | Adrian reproduces the JSON fixture with firmware; both phones agree | Pending board/firmware |
| Portable Android milestone | Complete match with two Android phones and ESP32; internet and laptop server disconnected; observe RGB cue | Pending team demonstration |

Before December 2, confirm the protocol and provisional combat values with Adrian and Mina. Hardware results and course approval for standalone web play remain unresolved.

## Integrated roster checks — November 30, 2026

Branch: `codex/nicholas-match-host`, working tree after main merge. `npm test`: **19 passed, 0 failed**. Existing ten legacy checks remain intact. New coverage exercises all 20 moves, all 25 ordered fighter pairings to victory, speed order, forbidden/foreign moves, HP/MP validation, low-resource Wait, host-only Backstab randomness, effect duration/non-refresh, regeneration, shield, and bounded resource absorption. Real HTTP requests verify game/shared-script/music delivery and matching states for both players.

The browser's actual OnlineSession class was executed against the HTTP host through a complete match and reset. Its full script parses successfully. This checks protocol integration, not DOM rendering. Visual browser QA was attempted but blocked by `GetCursorPos: Access is denied`; rendered desktop/mobile inspection remains pending. No physical-phone, Flutter-to-Node, or ESP32 validation was performed.

Adrian still needs to approve provisional values and reconcile omitted hidden passives/transformations. The firmware and portable-match milestone remain pending hardware integration.
