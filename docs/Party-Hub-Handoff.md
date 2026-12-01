# Party hub integration handoff — November 30, 2026

Task 1 lives on `codex/party-hub`, based on `feature/party-pack` commit `cd6cd7b` with Nicholas's committed local branch merged at `a997995`. This includes his 25 commits beyond the remote Nicholas branch; it does not include any of his uncommitted changes. The separate worktree is `.worktrees/party-hub` inside his original repository. His original branch remains `codex/nicholas-match-host`.

## Delivered

- `server/src/party-hub.js` attaches one `PartyRoom` to `/ws` on the HTTP host, with personal snapshots, 30 ms ticks, 500 ms pushes, reconnect grace, recoverable invalid messages and the LED hook.
- `/` and `/play` read Mina's client from disk per request. `/diagnostics` retains the original HTTP test client. Music and Quick Draw assets use the same server.
- The HTTP match endpoints and X-Slash fixture remain intact. `ws` is the only added dependency; `server/package-lock.json` pins installation.
- `web/index.html` and `party/party-rules.js` are unchanged from Mina's branch.

Run instructions and the two-browser identity setup are in [server/README.md](../server/README.md). Test results are in [Multiplayer-Test-Record.md](Multiplayer-Test-Record.md).

## Preserved roster integration for Mina and Nicholas

The original checkout contains a separate, uncommitted five-fighter host integration with 19 passing server tests. Keep it until its client changes have been reconciled with Mina's current party client. Do not overwrite either client wholesale.

| Existing local work | Follow-up before integrating it into Party Pack |
| --- | --- |
| `shared/combat.cjs` and host roster engine | Agree how Mina's inline combat configuration/engine will share the authoritative source. This is Retro Fighter work, separate from `PartyRoom`. |
| Online Wait action and rest-event handling | Preserve the online recovery button when no move is affordable. Mina's party-pack client currently offers recovery only in same-screen play. |
| HP affordability checks | Carry over validation and button states for moves whose HP cost would defeat the acting fighter. |
| Online pacing display | Preserve the host-reported phase, damage multiplier and healing state. |
| Roster tests and sample turn | Retain all 20-move/25-pairing coverage and `combat/roster-example-turn.json` when the roster host is brought over. |
| Updated protocol and test records | Merge the roster notes alongside the new party notes; retain the original X-Slash fixture as a regression check. |

These are handoff notes only: no message has been sent to Mina and no edits to her client or rule logic were made. The latest client already contains the party screens, despite the brief's earlier estimate of December 2.

## Remaining physical checks

Two real phones on the laptop's LAN, a real ESP32 LED endpoint, and Task 2's firmware/Android cartridge demonstration remain unverified. For Task 2, coordinate Adrian's shared `AsyncWebServer` integration and obtain the external RGB pin from him.
