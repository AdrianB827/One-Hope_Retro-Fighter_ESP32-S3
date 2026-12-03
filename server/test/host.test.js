import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHost } from '../src/server.js';
import { rules } from '../src/rules.js';

async function setup(t, options) {
  const { server, match } = createHost({ rules, ...options, party: { setLed: () => {} } });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${server.address().port}`;
  async function call(path, token, body) {
    const response = await fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, data: await response.json() };
  }
  let sequence = 0;
  function command(player, fields, overrides = {}) {
    return call('/command', player.token, { matchId: match.matchId,
      expectedRevision: match.revision, requestId: `test-${++sequence}`, ...fields, ...overrides });
  }
  async function battle() {
    const p1 = (await call('/join', null, {})).data;
    const p2 = (await call('/join', null, {})).data;
    assert.equal((await command(p1, { type: 'select_fighter', fighterId: 'jayden' })).status, 200);
    assert.equal((await command(p2, { type: 'select_fighter', fighterId: 'jayden' })).status, 200);
    return [p1, p2];
  }
  return { base, match, call, command, battle };
}
const move = { type: 'move', moveId: 'x-slash' };

test('sample turn matches the shared fixture and both players see identical state', async t => {
  const h = await setup(t);
  const [p1, p2] = await h.battle();
  const fixture = JSON.parse(readFileSync(new URL('../../combat/example-turn.json', import.meta.url)));
  const normalize = state => ({ ...state, matchId: 'example-match' });
  assert.deepEqual(normalize(h.match.state()), fixture.before);
  const result = await h.command(p1, fixture.request, { matchId: h.match.matchId });
  assert.equal(result.status, 200);
  assert.deepEqual(normalize(result.data), fixture.after);
  assert.deepEqual((await h.call('/state', p1.token)).data, (await h.call('/state', p2.token)).data);
  assert.ok(!JSON.stringify(result.data).includes(p1.token));
  assert.ok(!JSON.stringify(result.data).includes(p2.token));
});

test('rejects a third player, forged token, out-of-turn move, and unknown move without mutation', async t => {
  const h = await setup(t);
  const [p1, p2] = await h.battle();
  const before = h.match.state();
  assert.equal((await h.call('/join', null, {})).data.error.code, 'match_full');
  assert.equal((await h.call('/state', 'forged')).status, 401);
  assert.equal((await h.call('/state')).status, 401);
  assert.equal((await h.command(p2, move)).data.error.code, 'not_your_turn');
  assert.equal((await h.command(p1, { ...move, moveId: 'invented' })).data.error.code, 'unknown_move');
  assert.deepEqual(h.match.state(), before);
});

test('duplicate, stale, wrong-match and malformed commands do not advance state', async t => {
  const h = await setup(t);
  const [p1, p2] = await h.battle();
  assert.equal((await h.command(p1, move, { requestId: 'one' })).status, 200);
  const before = h.match.state();
  assert.equal((await h.command(p1, move, { requestId: 'one' })).data.error.code, 'duplicate_request');
  assert.equal((await h.command(p2, move, { expectedRevision: 4 })).data.error.code, 'stale_revision');
  assert.equal((await h.command(p2, move, { matchId: 'old' })).data.error.code, 'wrong_match');
  assert.equal((await h.command(p2, move, { expectedRevision: '5' })).status, 400);
  assert.deepEqual(h.match.state(), before);
});

test('simultaneous duplicate moves are applied exactly once', async t => {
  const h = await setup(t);
  const [p1] = await h.battle();
  const overrides = { expectedRevision: h.match.revision, requestId: 'simultaneous' };
  const results = await Promise.all([h.command(p1, move, overrides), h.command(p1, move, overrides)]);
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  assert.equal(h.match.revision, 5);
  assert.equal(h.match.players[1].hp, 300);
});

test('insufficient MP preserves all state', async t => {
  const h = await setup(t, { rules: { ...rules, mp: 0 } });
  const [p1] = await h.battle();
  const before = h.match.state();
  assert.equal((await h.command(p1, move)).data.error.code, 'insufficient_mp');
  assert.deepEqual(h.match.state(), before);
});

test('full fixture match reaches victory and rejects further moves; reset invalidates tokens', async t => {
  const h = await setup(t);
  const players = await h.battle();
  assert.equal((await h.call('/reset', players[0].token, {})).data.error.code, 'match_in_progress');
  for (let i = 0; i < 13; i++) assert.equal((await h.command(players[i % 2], move)).status, 200);
  assert.equal(h.match.phase, 'finished');
  assert.equal(h.match.winner, 1);
  assert.equal(h.match.players[1].hp, 0);
  assert.equal(h.match.activePlayer, null);
  const before = h.match.state();
  assert.equal((await h.command(players[1], move)).data.error.code, 'not_in_battle');
  assert.deepEqual(h.match.state(), before);
  assert.equal((await h.call('/reset', players[0].token, { matchId: before.matchId, expectedRevision: 0 })).status, 409);
  assert.equal((await h.call('/reset', players[0].token, { matchId: before.matchId, expectedRevision: before.revision })).status, 200);
  assert.equal((await h.call('/state', players[1].token)).status, 401);
  assert.notEqual(h.match.matchId, before.matchId);
  await h.battle();
});

test('leaving interrupts the match and allows a new session', async t => {
  const h = await setup(t);
  const [p1, p2] = await h.battle();
  await h.call('/leave', p1.token, {});
  assert.equal((await h.call('/state', p2.token)).data.phase, 'disconnected');
  const before = h.match.state();
  assert.equal((await h.command(p2, move)).data.error.code, 'not_in_battle');
  assert.deepEqual(h.match.state(), before);
  assert.equal((await h.call('/reset', p2.token, { matchId: before.matchId, expectedRevision: before.revision })).status, 200);
  await h.battle();
});

test('a phone returning after a 55-second interruption continues the same turn', async t => {
  let now = 0;
  const h = await setup(t, { now: () => now });
  const [p1, p2] = await h.battle();
  const before = h.match.state();
  now = 55000;
  for (const p of [p1, p2]) {
    const resumed = await h.call('/state', p.token);
    assert.deepEqual(resumed.data, before);
  }
  assert.equal((await h.command(p1, move)).status, 200);
});

test('heartbeat expiry interrupts play and polling does not reconnect an expired player', async t => {
  let now = 0;
  const h = await setup(t, { now: () => now, timeoutMs: 30000 });
  const [p1, p2] = await h.battle();
  now = 20000;
  await h.call('/state', p2.token);
  now = 30000;
  const state = (await h.call('/state', p2.token)).data;
  assert.equal(state.phase, 'disconnected');
  assert.equal(state.players[0].connected, false);
  assert.equal(state.players[1].connected, true);
  await h.call('/state', p1.token);
  assert.equal(h.match.players[0].connected, false);
  assert.equal((await h.command(p1, move)).data.error.code, 'player_disconnected');
});

test('lobby validates selections and the first player cannot attack early', async t => {
  const h = await setup(t);
  const p1 = (await h.call('/join', null, {})).data;
  assert.equal((await h.command(p1, move)).data.error.code, 'not_in_battle');
  assert.equal((await h.command(p1, { type: 'select_fighter', fighterId: 'unknown' })).data.error.code, 'unknown_fighter');
  assert.equal((await h.command(p1, { type: 'select_fighter', fighterId: 'jayden' })).status, 200);
  assert.equal(h.match.phase, 'lobby');
  assert.equal((await h.command(p1, { type: 'select_fighter', fighterId: 'jayden' })).data.error.code, 'already_selected');
});

test('HTTP host serves the test page and rejects invalid request bodies', async t => {
  const h = await setup(t);
  const page = await fetch(h.base + '/diagnostics');
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Select Jayden/);
  for (const body of ['{', 'null', '[]']) {
    const result = await fetch(h.base + '/join', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
    assert.equal(result.status, 400);
  }
  const result = await fetch(h.base + '/join', { method: 'POST', body: '{}' });
  assert.equal(result.status, 415);
  assert.equal(h.match.players.length, 0);
});
