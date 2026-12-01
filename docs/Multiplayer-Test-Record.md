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

## Party hub Task 1 — November 30, 2026

Separate checkout: `codex/party-hub`, based on `feature/party-pack` `cd6cd7b` and the committed Nicholas branch `a997995`. The original checkout's uncommitted roster changes were preserved separately. The preceding entries describe the earlier Retro Fighter milestone.

`cd server; npm test`: **21 passed, 0 failed** (10 existing HTTP tests and 11 party integration tests). `cd party; node --test`: **11 passed, 0 failed**, with Mina's rules and client unchanged.

Real `ws` clients verified slots 1/2, host-only picks, countdown, third-player rejection, private RPS hands on immediate and periodic frames, full matches of all three games, rematch, reconnect/duplicate-socket handling, shortened injected disconnect expiry, explicit leave, malformed/oversized UTF-8 and fragmented messages, binary rejection, pong, periodic timers, route/asset delivery, coexistence with the HTTP match and shutdown. Production disconnect grace is 30 seconds. A local HTTP LED stand-in received the expected color GET; HTTP failures were surfaced. No physical LED was used.

Browser check: two in-app browser tabs at `localhost:8765` and `127.0.0.1:8765` supplied separate localStorage identities. Both joined the same Node room. P1 selected RPS, both readied, and the match finished 3–0 with VICTORY for P1 and DEFEAT for P2. Before reveal, P2 saw only that P1 was locked in. Rematch returned to the lobby; P2's Ready restarted the countdown. Quit returned both to the game hub. Neither tab recorded console errors during the match. This was desktop browser validation, not a two-phone or mobile-layout test.

The server printed its localhost URL, diagnostic route and LAN URL at startup. The temporary verification server used port 8765; the normal default remains 8080. Physical-phone LAN play, ESP32 LED forwarding, Android shell and Task 2 firmware remain pending.

## Integrated roster checks — November 30, 2026

Branch: `codex/nicholas-match-host`, working tree after main merge. `npm test`: **19 passed, 0 failed**. Existing ten legacy checks remain intact. New coverage exercises all 20 moves, all 25 ordered fighter pairings to victory, speed order, forbidden/foreign moves, HP/MP validation, low-resource Wait, host-only Backstab randomness, effect duration/non-refresh, regeneration, shield, and bounded resource absorption. Real HTTP requests verify game/shared-script/music delivery and matching states for both players.

The browser's actual OnlineSession class was executed against the HTTP host through a complete match and reset. Its full script parses successfully. This checks protocol integration, not DOM rendering. Visual browser QA was attempted but blocked by `GetCursorPos: Access is denied`; rendered desktop/mobile inspection remains pending. No physical-phone, Flutter-to-Node, or ESP32 validation was performed.

Adrian still needs to approve provisional values and reconcile omitted hidden passives/transformations. The firmware and portable-match milestone remain pending hardware integration.
