# Match protocol v1 — proposed integration contract

Owner: Nicholas. Review with Adrian (firmware) and Mina (Flutter). Implemented by the Node.js test host; not yet implemented on the ESP32 or in the shared Flutter app. HTTP/JSON with polling is the initial transport proposal. One server process hosts one match.

## Transport and identity

Every POST uses `Content-Type: application/json` and a JSON object (including `{}` for empty requests). Bodies are limited to 8 KiB. Join is public; all other API requests require `Authorization: Bearer <token>` using the opaque token returned by join. The host derives player identity from that token; clients cannot choose their acting player ID. Tokens never appear in public match state.

| Request | Body | Success |
| --- | --- | --- |
| `POST /join` | `{}` | 201: `{playerId, token, state}`; assigns Player 1 then Player 2 |
| `GET /state` | None | 200: latest state; refreshes connected player's heartbeat |
| `POST /command` | Command envelope below | 200: new state |
| `POST /leave` | `{}` | 200: interrupted state (or preserved victory if already finished) |
| `POST /reset` | `{matchId, expectedRevision}` | 200: empty lobby with new match ID; allowed only after finish/interruption |

The token is per player session. Keep it for subsequent requests. `matchId` changes on reset or server restart. Old credentials become invalid after reset. A disconnected player's token may still read state and reset a completed/interrupted match, but cannot submit gameplay actions.

## Commands

```json
{
  "matchId": "value-returned-by-host",
  "expectedRevision": 2,
  "requestId": "unique-player-request-1",
  "type": "select_fighter",
  "fighterId": "jayden"
}
```

For an attack, use `"type": "move"` and `"moveId": "x-slash"` instead of `fighterId`. Those are the only supported fighter and move IDs in this development slice. Both players selecting Jayden starts battle automatically. The first selection may happen before the second player joins.

`expectedRevision` is the integer revision from the latest state. Each accepted join, selection, move, or disconnect increases it by one. Reads and rejected commands do not increase it. `requestId` is a nonempty string of at most 100 characters, unique for each intended action within that player's session. The host remembers IDs of accepted commands and rejects repeats, even if the client supplies a newer revision.

Submit the move choice only; the host calculates costs, damage, HP, and victory. Extra client-supplied damage or player ID fields have no effect.

## Shared state

| Field | Meaning |
| --- | --- |
| `protocolVersion` | `1` |
| `ruleset` | `development-xslash-v1`; provisional balance fixture |
| `matchId`, `revision` | Session identity and monotonic state version within the session |
| `phase` | `lobby`, `battle`, `finished`, or `disconnected` |
| `activePlayer` | `1` or `2` during battle, otherwise `null` |
| `players` | Zero to two entries containing `id`, `connected`, `fighterId`, `hp`, `mp` |
| `winner` | Winning player ID after knockout, otherwise `null` |
| `lastEvent` | Latest selection, move, or disconnect event; initially `null` |

Fighter/HP/MP values are `null` until selected. Move events include acting `playerId`, `moveId`, actual damage (clamped to remaining HP), and MP cost. See [the executable example](../combat/example-turn.json) for complete before/request/after objects. Its fixed `example-match` ID stands in for the live host's generated ID.

This slice provides the latest state and event, not an event history. Render state as authoritative; do not assume every intermediate event will be observed when polling. If concurrent responses arrive, only apply the latest revision for the current match. A simple client can serialize requests, as the bundled page does.

## Errors and retries

Errors have the shape `{"error":{"code":"not_your_turn"}}`.

| HTTP | Codes |
| --- | --- |
| 400 | `invalid_json`, `invalid_request`, `unknown_command` |
| 401 | `unauthorized` |
| 404 | `not_found` (authenticated unknown route) |
| 409 | `match_full`, `wrong_match`, `duplicate_request`, `stale_revision`, `player_disconnected`, `not_in_lobby`, `unknown_fighter`, `already_selected`, `not_in_battle`, `not_your_turn`, `unknown_move`, `insufficient_mp`, `match_in_progress` |
| 413 / 415 | `body_too_large` / `json_required` |
| 500 | `internal_error` |

After a stale revision, duplicate response, or ambiguous network failure, fetch `/state` to reconcile before allowing another action. Do not silently resubmit an attack with a new ID. A retry of an uncertain submission should retain its original request ID; an already accepted action returns `duplicate_request` and must not execute twice. Join is not retry-idempotent: if its response is lost, restart/reset the development session rather than repeatedly claiming slots.

## Disconnects and reset

Poll every 700 ms. A 30-second heartbeat gap marks the player disconnected, clears the active turn, and interrupts an unfinished match without declaring a winner. Timeout detection occurs every second and before authenticated requests/joins. Timeout state changes can therefore happen independently of rejected commands. A finished match keeps its winner if a player subsequently disconnects.

Reset requires the current match ID and revision. It invalidates both tokens, removes both players, and starts revision zero with a new ID. There is no reconnect/resume or persisted match storage in this slice.
