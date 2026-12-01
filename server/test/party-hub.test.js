import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { WebSocket } from 'ws';
import { PartyRoom, PARTY_CONFIG } from '../../party/party-rules.js';
import { createHost } from '../src/server.js';
import { createLedSink } from '../src/party-hub.js';

async function setup(t, options = {}) {
  const clock = { now: 1000 };
  const room = new PartyRoom({ now: () => clock.now, random: () => 0.5 });
  const leds = [], errors = [], clients = [];
  const host = createHost({ party: { room, setLed: hex => leds.push(hex), reportError: e => errors.push(e), ...options } });
  await new Promise(resolve => host.server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${host.server.address().port}`;
  t.after(async () => {
    host.partyHub.close();
    for (const client of clients) client.ws.terminate();
    await new Promise(resolve => { host.server.close(resolve); host.server.closeAllConnections(); });
    assert.deepEqual(errors, []);
  });
  async function connect(id, name = id) {
    const ws = new WebSocket(base.replace('http:', 'ws:') + '/ws');
    const frames = [], waiting = new Set();
    const client = {
      ws, frames,
      send: message => ws.send(JSON.stringify(message)),
      wait(predicate, after = 0) {
        const found = frames.slice(after).find(predicate);
        if (found) return Promise.resolve(found);
        return new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            waiting.delete(check);
            reject(new Error(`Timed out waiting for frame; latest=${JSON.stringify(frames.at(-1))}`));
          }, 2500);
          const check = message => { if (predicate(message)) { clearTimeout(timer); waiting.delete(check); resolve(message); } };
          waiting.add(check);
        });
      },
    };
    ws.on('message', bytes => {
      const frame = JSON.parse(bytes.toString()); frames.push(frame);
      for (const check of waiting) check(frame);
    });
    clients.push(client);
    await once(ws, 'open');
    if (id !== undefined) client.send({ t: 'hello', id, name });
    return client;
  }
  async function players(game) {
    const a = await connect('a'), b = await connect('b');
    await a.wait(s => s.t === 'state' && s.players.length === 2);
    await b.wait(s => s.t === 'state');
    if (game) {
      a.send({ t: 'pick', game });
      await b.wait(s => s.game === game);
      a.send({ t: 'ready' }); b.send({ t: 'ready' });
      await b.wait(s => s.phase === 'countdown');
    }
    return [a, b];
  }
  return { ...host, base, clock, leds, connect, players };
}

test('two real clients get slots, host-only selection, countdown, no mid-game join and pong', async t => {
  const h = await setup(t);
  const [a, b] = await h.players();
  assert.equal((await a.wait(s => s.t === 'state')).you, 1);
  assert.equal((await b.wait(s => s.t === 'state')).you, 2);
  b.send({ t: 'pick', game: 'rps' });
  assert.equal((await b.wait(s => s.t === 'error')).code, 'host_only');
  a.send({ t: 'pick', game: 'rps' }); await b.wait(s => s.game === 'rps');
  a.send({ t: 'ready' }); b.send({ t: 'ready' });
  assert.equal((await b.wait(s => s.phase === 'countdown')).remainingMs, 3000);
  const c = await h.connect('c');
  assert.equal((await c.wait(s => s.t === 'error')).code, 'game_running');   // no joining mid-game
  a.send({ t: 'ping' }); await a.wait(s => s.t === 'pong');
});

test('RPS hides picks in every opponent frame, reveals, finishes and rematches', async t => {
  const h = await setup(t);
  const [a, b] = await h.players('rps');
  h.clock.now += PARTY_CONFIG.countdownMs;
  for (let round = 1; round <= 3; round++) {
    await b.wait(s => s.phase === 'pick' && s.round === round);
    const before = b.frames.length;
    a.send({ t: 'throw', hand: 'rock' });
    await a.wait(s => s.phase === 'pick' && s.round === round && s.myPick === 'rock');
    await b.wait(s => s.phase === 'pick' && s.round === round && s.picked[1]);
    // Include a periodic snapshot, which must also be personalized.
    const periodic = b.frames.length;
    await b.wait(s => s.phase === 'pick' && s.round === round, periodic);
    for (const frame of b.frames.slice(before)) {
      assert.ok(!JSON.stringify(frame).includes('rock'));
      assert.equal(frame.myPick, null);
    }
    b.send({ t: 'throw', hand: 'scissors' });
    const result = await b.wait(s => s.round === round && ['round_end', 'result'].includes(s.phase));
    assert.deepEqual(result.lastEvent.hands, { 1: 'rock', 2: 'scissors' });
    assert.equal(result.lastEvent.winner, 1);
    if (round < 3) h.clock.now += PARTY_CONFIG.roundEndMs;
    else assert.equal(result.winner, 1);
  }
  const before = b.frames.length;
  a.send({ t: 'ready' }); b.send({ t: 'ready' });
  await b.wait(s => s.phase === 'countdown', before);
});

test('Quick Draw runs a full match over the wire and emits LED changes', async t => {
  const h = await setup(t);
  const [a, b] = await h.players('quickdraw');
  h.clock.now += PARTY_CONFIG.countdownMs;
  for (let round = 1; round <= 3; round++) {
    await b.wait(s => s.phase === 'wait' && s.round === round);
    h.clock.now += PARTY_CONFIG.games.quickdraw.waitMaxMs;
    await b.wait(s => s.phase === 'go' && s.round === round);
    h.clock.now += 120;
    a.send({ t: 'tap' });
    const result = await b.wait(s => s.round === round && ['round_end', 'result'].includes(s.phase));
    assert.equal(result.lastEvent.ms, 120);
    if (round < 3) h.clock.now += PARTY_CONFIG.roundEndMs;
    else assert.equal(result.winner, 1);
  }
  assert.ok(h.leds.includes('#FF2020'));
  assert.ok(h.leds.includes('#20FF40'));
  assert.ok(h.leds.includes(PARTY_CONFIG.colors[1]));
  assert.ok(h.leds.every((color, i) => !i || color !== h.leds[i - 1]));
});

test('Tug completes over the wire with room-owned tap caps and rate limits', async t => {
  const h = await setup(t);
  const [a, b] = await h.players('tug');
  h.clock.now += PARTY_CONFIG.countdownMs;
  for (let round = 1; round <= 2; round++) {
    await b.wait(s => s.phase === 'pull' && s.round === round);
    for (let i = 1; i <= 4; i++) {
      h.clock.now += 80;
      a.send({ t: 'mash', n: 999 }); a.send({ t: 'mash', n: 999 });
      await b.wait(s => s.round === round && s.pos === Math.max(-100, Math.round(-26.4 * i * 10) / 10));
    }
    const result = await b.wait(s => s.round === round && ['round_end', 'result'].includes(s.phase));
    if (round === 1) h.clock.now += PARTY_CONFIG.roundEndMs;
    else assert.equal(result.winner, 1);
  }
});

test('disconnect reserves the slot; reconnect cancels expiry; active duplicate replaces old socket', async t => {
  const h = await setup(t, { disconnectMs: 150 });
  const [a, b] = await h.players();
  b.ws.close();
  await a.wait(s => s.players.find(p => p.slot === 2)?.connected === false);
  const again = await h.connect('b');
  assert.equal((await again.wait(s => s.t === 'state')).you, 2);
  const oldClosed = once(again.ws, 'close');
  const replacement = await h.connect('b');
  assert.equal((await replacement.wait(s => s.t === 'state')).you, 2);
  await oldClosed;
  const before = replacement.frames.length;
  // The next 500 ms push falls after the original disconnect grace period.
  const later = await replacement.wait(s => s.t === 'state', before);
  assert.equal(later.players.length, 2);
  assert.ok(later.players.every(p => p.connected));
  await h.connect('c'); await h.connect('d');                                  // up to 4 players
  const fifth = await h.connect('e');
  assert.equal((await fifth.wait(s => s.t === 'error')).code, 'room_full');
});

test('disconnect expiry frees a slot and explicit leave closes immediately', async t => {
  const h = await setup(t, { disconnectMs: 40 });
  const [a, b] = await h.players('tug');
  b.ws.close();
  const lobby = await a.wait(s => s.players.length === 1 && s.lastEvent?.kind === 'leave');
  assert.equal(lobby.phase, 'lobby'); assert.equal(lobby.game, 'tug');
  const c = await h.connect('c');
  assert.equal((await c.wait(s => s.t === 'state')).you, 2);
  const before = a.frames.length, closed = once(c.ws, 'close');
  c.send({ t: 'leave' }); await closed;
  await a.wait(s => s.players.length === 1, before);
  const d = await h.connect('d');
  assert.equal((await d.wait(s => s.t === 'state')).you, 2);
});

test('invalid JSON, oversized UTF-8/fragmented messages, binary and invalid commands are recoverable', async t => {
  const h = await setup(t), a = await h.connect();
  async function rejected(payload, options) {
    const before = a.frames.length;
    a.ws.send(payload, options);
    assert.equal((await a.wait(s => s.t === 'error', before)).code, 'invalid_request');
    assert.equal(a.ws.readyState, WebSocket.OPEN);
  }
  await rejected('{');
  await rejected(JSON.stringify({ t: 'ready' }));
  await rejected(JSON.stringify({ t: 'hello', id: null }));
  a.send({ t: 'hello', id: 'a' }); await a.wait(s => s.t === 'state');
  for (const payload of ['null', '[]', '"hello"', JSON.stringify({ t: 'unknown' }), JSON.stringify({ t: 'hello', id: 'b' }), JSON.stringify({ t: 'mash', n: {} }), JSON.stringify({ t: 'ping', pad: 'é'.repeat(600) }), 'x'.repeat(2048)]) await rejected(payload);
  await rejected(Buffer.from('{"t":"ping"}'));
  a.ws.send('x'.repeat(600), { fin: false });
  await rejected('x'.repeat(600), { fin: true });
  a.send({ t: 'ping' }); await a.wait(s => s.t === 'pong');
  a.send({ t: 'pick', game: '__proto__' });
  assert.equal((await a.wait(s => s.code === 'unknown_game')).code, 'unknown_game');
  a.send({ t: 'pick', game: 'rps' }); await a.wait(s => s.game === 'rps');
});

test('500 ms snapshots refresh timers without changing revision', async t => {
  const h = await setup(t), [, b] = await h.players('rps');
  const initial = await b.wait(s => s.phase === 'countdown');
  const before = b.frames.length;
  h.clock.now += 500;
  const refreshed = await b.wait(s => s.phase === 'countdown', before);
  assert.equal(refreshed.rev, initial.rev);
  assert.equal(refreshed.remainingMs, 2500);
});

test('game routes serve Mina’s unchanged client and assets while HTTP matches coexist', async t => {
  const h = await setup(t);
  await h.players('rps');
  const html = readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
  for (const path of ['/', '/play', '/play/']) {
    const response = await fetch(h.base + path);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.equal(await response.text(), html);
  }
  for (const [path, mime] of [['/assets/battle-background.png', 'image/png'], ['/assets/party-art/western.webp', 'image/webp'], ['/assets/party-art/frame-wood.png', 'image/png'], ['/audio/' + encodeURIComponent('Main Menu Theme - Fantasy Adventure Quest by Alex Morgan.mp3'), 'audio/mpeg']]) {
    const response = await fetch(h.base + path);
    assert.equal(response.status, 200); assert.equal(response.headers.get('content-type'), mime);
    await response.arrayBuffer();
  }
  const response = await fetch(h.base + '/join', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(response.status, 201);
  assert.equal((await response.json()).playerId, 1);
  assert.equal(h.partyHub.room.snapshot('a').phase, 'countdown');
});

test('only /ws accepts upgrades and hub shutdown closes connected clients', async t => {
  const h = await setup(t), a = await h.connect('a');
  await a.wait(s => s.t === 'state');
  const wrong = new WebSocket(h.base.replace('http:', 'ws:') + '/other');
  const [error] = await once(wrong, 'error');
  assert.match(error.message, /404/);
  const closed = once(a.ws, 'close');
  h.partyHub.close(); await closed;
});

test('LED_URL sends ordered GET colors without # and reports HTTP failures', async t => {
  const requests = [];
  const bench = createServer((req, res) => { requests.push(req.url); res.writeHead(req.url.includes('BADBAD') ? 503 : 200); res.end(); });
  await new Promise(resolve => bench.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => { bench.close(resolve); bench.closeAllConnections(); }));
  const sink = createLedSink({ url: `http://127.0.0.1:${bench.address().port}/led?color={hex}` });
  await sink('#20FF40');
  await assert.rejects(() => sink('#BADBAD'), /503/);
  assert.deepEqual(requests, ['/led?color=20FF40', '/led?color=BADBAD']);
  const logs = [];
  await createLedSink({ url: '', log: message => logs.push(message) })('#FFFFFF');
  assert.deepEqual(logs, ['Party LED: #FFFFFF']);
});
