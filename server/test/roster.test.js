import test from 'node:test';
import assert from 'node:assert/strict';
import combat from '../../shared/combat.cjs';
import { Match } from '../src/match.js';
import { createHost } from '../src/server.js';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const { CONFIG, createLocalMatch } = combat;

function battle(a, b, random = () => 0.9) {
  const match = new Match({ random });
  const players = [match.join(), match.join()];
  let n = 0;
  const command = (id, fields) => match.command(match.authenticate(players[id - 1].token), {
    matchId: match.matchId, expectedRevision: match.revision, requestId: `r${++n}`, ...fields,
  });
  command(1, { type: 'select_fighter', fighterId: a });
  command(2, { type: 'select_fighter', fighterId: b });
  return { match, command, players };
}

test('every fighter and all twenty moves resolve on the authoritative host', () => {
  let count = 0;
  for (const [fighterId, fighter] of Object.entries(CONFIG.fighters)) for (const moveId of fighter.moves) {
    const { match, command } = battle(fighterId, fighterId);
    const result = command(1, { type: 'move', moveId });
    assert.equal(result.lastEvent.moveId, moveId);
    assert.equal(result.players[0].mp, fighter.mp - CONFIG.moves[moveId].mp + (result.lastEvent.drain?.mp ?? 0));
    assert.ok(result.players.every(p => p.hp >= 0 && p.mp >= 0));
    assert.equal(result.activePlayer, 2);
    count++;
  }
  assert.equal(count, 20);
  const fixture = JSON.parse(readFileSync(new URL('../../combat/roster-example-turn.json', import.meta.url)));
  const example = battle('jayden', 'lysander');
  const normalize = state => ({ ...state, matchId: 'roster-example' });
  assert.deepEqual(normalize(example.match.state()), fixture.before);
  const after = example.command(1, { type: 'move', moveId: 'crescent-fang' });
  assert.deepEqual(normalize(after), fixture.after);
});

test('all 25 pairings finish with valid resources and synchronized clients', () => {
  for (const a of Object.keys(CONFIG.fighters)) for (const b of Object.keys(CONFIG.fighters)) {
    const { match, command, players } = battle(a, b);
    let turns = 0;
    while (match.phase === 'battle' && turns++ < 200) {
      const id = match.activePlayer;
      const p = match.engine.state.players[id - 1];
      const moveId = CONFIG.fighters[p.fighterId].moves.find(m => !match.engine.canUse(p, m)) ?? 'rest';
      command(id, { type: 'move', moveId });
      match.authenticate(players[0].token);
      const state1 = match.state();
      match.authenticate(players[1].token);
      assert.deepEqual(match.state(), state1);
      for (const p of state1.players) {
        assert.ok(p.hp >= 0 && p.hp <= CONFIG.fighters[p.fighterId].hp);
        assert.ok(p.mp >= 0 && p.mp <= CONFIG.fighters[p.fighterId].mp);
      }
    }
    assert.equal(match.phase, 'finished', `${a} vs ${b}`);
  }
});

test('speed opens, foreign moves and unaffordable HP costs are rejected atomically', () => {
  const { match, command } = battle('lysander', 'zora');
  assert.equal(match.activePlayer, 2);
  const before = match.state();
  assert.throws(() => command(2, { type: 'move', moveId: 'twilight-moon' }), /unknown_move/);
  assert.throws(() => command(2, { type: 'move', moveId: 'rest' }), /rest_not_needed/);
  assert.deepEqual(match.state(), before);
  const d = battle('damon', 'damon');
  d.match.engine.state.players[0].hp = CONFIG.moves.fenrir.hpCost;
  const low = d.match.state();
  assert.throws(() => d.command(1, { type: 'move', moveId: 'fenrir' }), /insufficient_hp/);
  assert.deepEqual(d.match.state(), low);
});

test('a zero-MP fighter can use its basic attack', () => {
  const { match, command } = battle('jayden', 'jayden');
  match.engine.state.players[0].mp = 0;
  const before = match.state();
  assert.throws(() => command(1, { type: 'move', moveId: 'radiant-light' }), /insufficient_mp/);
  assert.deepEqual(match.state(), before);
  const result = command(1, { type: 'move', moveId: 'crescent-fang' });
  assert.equal(result.players[0].mp, 0);
  assert.equal(result.activePlayer, 2);
});

test('Backstab randomness is evaluated once by host and shared', () => {
  let calls = 0;
  const { match, command } = battle('zora', 'lysander', () => { calls++; return 0; });
  const result = command(1, { type: 'move', moveId: 'backstab' });
  assert.equal(calls, 1);
  assert.equal(result.winner, 1);
  assert.equal(result.lastEvent.instakill, true);
  assert.deepEqual(match.state(), result);
});

test('Darkness ticks, expires, and cannot refresh while active; regeneration heals immediately and ticks twice', () => {
  const engine = createLocalMatch('jayden', 'jayden', { tieOpener: 1 });
  engine.act(1, 'luminescent-shadow');
  assert.equal(engine.startTurn()[0].amount, 5);
  engine.act(2, 'radiant-light'); engine.startTurn();
  assert.throws(() => engine.act(1, 'luminescent-shadow'), /another move/);
  engine.act(1, 'crescent-fang'); engine.startTurn(); engine.act(2, 'radiant-light'); engine.startTurn();
  assert.equal(engine.act(1, 'luminescent-shadow').blocked, 'darkness');
  assert.equal(engine.state.players[1].effects.darkness, undefined);
  assert.deepEqual(engine.startTurn(), []);
  const regen = createLocalMatch('jayden', 'lysander');
  regen.state.players[0].hp = 100;
  assert.equal(regen.act(1, 'mothers-rosaria').heal, 20);
  for (let i = 0; i < 2; i++) {
    regen.startTurn();
    if (i === 1) {
      const before = structuredClone(regen.state);
      assert.throws(() => regen.act(2, 'lions-roar'), /Roar already active/);
      assert.deepEqual(regen.state, before);
    }
    regen.act(2, i === 0 ? 'lions-roar' : 'golden-vow');
    assert.equal(regen.startTurn().find(t => t.kind === 'regen').amount, 20);
    const beforeRecast = structuredClone(regen.state);
    assert.throws(() => regen.act(1, 'mothers-rosaria'), /Regeneration already active/);
    assert.deepEqual(regen.state, beforeRecast);
    regen.act(1, 'radiant-light');
  }
  assert.equal(regen.state.players[0].effects.regen, undefined);
  assert.equal(regen.canUse(regen.state.players[0], 'mothers-rosaria'), null);
});

test('Bloodlust benefits both follow-ups and a repeated hit cannot refresh DEF down', () => {
  const e = createLocalMatch('zora', 'lysander');
  const foe = e.state.players[1];
  const reply = () => { e.startTurn(); e.act(2, 'tempest-slash'); e.startTurn(); };
  const opening = e.act(1, 'bloodlust');
  reply();
  assert.equal(foe.effects.defDown.turns, 2);
  const repeat = e.act(1, 'bloodlust');
  assert.equal(repeat.blocked, 'defDown');
  assert.ok(repeat.damage > opening.damage);
  reply();
  assert.equal(foe.effects.defDown.turns, 1);
  const boosted = e.act(1, 'devils-kiss');
  assert.equal(foe.effects.defDown, undefined);
  reply();
  assert.ok(e.act(1, 'devils-kiss').damage < boosted.damage);
});

test('shared engine shield, drain, and damage modifiers affect results', () => {
  const e = createLocalMatch('sophia', 'lysander');
  e.act(1, 'frozen-tomb'); e.startTurn();
  const event = e.act(2, 'tempest-slash');
  assert.equal(event.shielded, true);
  e.startTurn(); assert.equal(e.state.players[0].effects.shield.pct, 50);
  e.act(1, "glacier"); e.startTurn(); e.act(2, "lions-roar");
  e.startTurn(); assert.equal(e.state.players[0].effects.shield.hits, 1);
  assert.throws(() => e.act(1, 'frozen-tomb'), /already active/);
  e.act(1, 'glacier'); e.startTurn();
  const second = e.act(2, 'tempest-slash');
  assert.equal(second.shieldPct, 50);
  assert.equal(second.shattered, true);
  assert.equal(e.state.players[0].effects.shield, undefined);
  const d = createLocalMatch('damon', 'damon', { tieOpener: 1 });
  d.state.players[0].hp = 100; d.state.players[1].mp = 3;
  const drain = d.act(1, 'siphon');
  assert.deepEqual(drain.drain, { hp: 25, mp: 3 });
  assert.equal(d.state.players[1].mp, 0);
});

test('game, shared rules, and audio are served; HTTP roster state agrees for both clients', async t => {
  const { server } = createHost();
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(() => new Promise(r => { server.close(r); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${server.address().port}`;
  for (const path of ['/play', '/play/', '/shared/combat.cjs']) {
    const res = await fetch(base + path); assert.equal(res.status, 200); await res.arrayBuffer();
  }
  const audio = await fetch(base + '/audio/' + encodeURIComponent(CONFIG.music.menu.split('/').at(-1)));
  assert.equal(audio.status, 200); assert.equal(audio.headers.get('content-type'), 'audio/mpeg'); await audio.arrayBuffer();
  const request = async (path, body, token) => {
    const r = await fetch(base + path, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    assert.ok(r.ok); return r.json();
  };
  const p1 = await request('/join', {}), p2 = await request('/join', {});
  let state = p2.state;
  for (const [p, fighterId] of [[p1, 'jayden'], [p2, 'sophia']]) state = await request('/command', {
    type: 'select_fighter', fighterId, matchId: state.matchId, expectedRevision: state.revision, requestId: 'select',
  }, p.token);
  const [actor, observer] = state.activePlayer === 1 ? [p1, p2] : [p2, p1];
  const fighter = state.players.find(player => player.id === state.activePlayer);
  const moveId = CONFIG.fighters[fighter.fighterId].moves[0];
  state = await request('/command', { type: 'move', moveId, matchId: state.matchId, expectedRevision: state.revision, requestId: 'move' }, actor.token);
  assert.equal(state.ruleset, 'development-roster-v1');
  assert.deepEqual(await request('/state', undefined, observer.token), state);
});

test('browser JavaScript parses and its actual OnlineSession completes a match against the host', async t => {
  const html = readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
  // The page inlines shared/combat.cjs as its own <script>; parse every block, then use the one with OnlineSession.
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
  for (const source of scripts) new vm.Script(source);
  const script = scripts.find(source => source.includes('class OnlineSession'));
  const sessionSource = script.slice(script.indexOf('class OnlineSession'), script.indexOf('const Screens ='));
  const context = vm.createContext({ fetch, AbortController, setTimeout, clearTimeout, CONFIG });
  const Session = vm.runInContext(sessionSource + '\nOnlineSession', context);
  const { server } = createHost({ random: () => 0.9 });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  t.after(() => new Promise(r => { server.close(r); server.closeAllConnections(); }));
  const base = `http://127.0.0.1:${server.address().port}`;
  const sessions = [new Session(base), new Session(base)];
  for (const session of sessions) await session.join();
  for (const [i, session] of sessions.entries()) {
    await session.refresh();
    await session.command({ type: 'select_fighter', fighterId: ['jayden', 'sophia'][i] });
  }
  let turns = 0;
  while (turns++ < 100) {
    for (const session of sessions) await session.refresh();
    const state = sessions[0].state;
    assert.deepEqual(state, sessions[1].state);
    if (state.phase === 'finished') break;
    const p = state.players[state.activePlayer - 1];
    const moveId = CONFIG.fighters[p.fighterId].moves.find(id => p.mp >= CONFIG.moves[id].mp && p.hp > (CONFIG.moves[id].hpCost || 0)) ?? 'rest';
    await sessions[state.activePlayer - 1].command({ type: 'move', moveId });
  }
  assert.equal(sessions[0].state.phase, 'finished');
  await sessions[0].reset();
  await assert.rejects(() => sessions[1].req('/state'), /unauthorized/);
});
