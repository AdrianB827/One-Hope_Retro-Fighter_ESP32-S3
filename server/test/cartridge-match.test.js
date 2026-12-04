import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { Match } from '../../shared/match.mjs';

test('two cartridge clients join one fight, exchange turns, reconnect and rematch', async () => {
  const page = readFileSync(new URL('../../web/index.html', import.meta.url), 'utf8');
  const session = page.slice(page.indexOf('class OnlineSession'), page.indexOf('const Screens ='));
  const bridge = readFileSync(new URL('../../web/src/cartridge-match.js', import.meta.url), 'utf8');
  const load = (Party) => vm.runInNewContext(session + bridge + '\n;[CartridgeFightHost, CartridgeFightSession]', {
    Party, CartridgeMatch: Match, setTimeout, clearTimeout
  });
  const [Host] = load({});
  const phones = new Map();
  const host = new Host((id, event) => phones.get(id)?.receiveState(event.state));
  function phone(id) {
    const transport = { ws: { readyState: 1 }, s: { you: 1 }, send(msg) {
      queueMicrotask(() => client.receive(host.reply(id, msg)));
    } };
    const [, Client] = load(transport);
    const client = new Client();
    phones.set(id, client);
    return client;
  }
  const a = phone('alpha'), b = phone('beta');
  await Promise.all([a.join(), b.join()]);
  assert.deepEqual([a.playerId, b.playerId], [1, 2]);
  assert.equal((await a.join()).token, a.token);
  await assert.rejects(phone('extra').join(), /match_full/);
  assert.equal(host.reply('extra', { path: '/state', token: b.token }).error, 'unauthorized');
  await a.refresh(); await a.command({ type: 'select_fighter', fighterId: 'jayden' });
  await b.refresh(); await b.command({ type: 'select_fighter', fighterId: 'lysander' });
  assert.equal(a.state.phase, 'battle');
  for (let i = 0; i < 100; i++) {
    // Both clients see each move without polling.
    assert.deepEqual(a.state, b.state);
    if (a.state.phase === 'finished') break;
    const p = a.state.activePlayer;
    await [a,b][p-1].command({ type: 'move', moveId: ['crescent-fang','tempest-slash'][p-1] });
  }
  assert.equal(a.state.phase, 'finished');
  await b.reset();
  await assert.rejects(a.req('/state'), /unauthorized/);
  assert.equal((await b.join()).playerId, 1);
});
