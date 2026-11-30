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
