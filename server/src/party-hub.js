import { Match } from './match.js';
import { WebSocket, WebSocketServer } from 'ws';
import { PartyRoom, PartyError, PARTY_CONFIG } from '../../party/party-rules.js';

export function createLedSink({ url = process.env.LED_URL, log = console.log } = {}) {
  return async hex => {
    if (!url) { log(`Party LED: ${hex}`); return; }
    const response = await fetch(url.replaceAll('{hex}', hex.replace(/^#/, '')), {
      signal: AbortSignal.timeout(2000),
    });
    await response.body?.cancel();
    if (!response.ok) throw new Error(`LED endpoint returned ${response.status}`);
  };
}

/** One room, attached to the existing HTTP server. Rules remain owned by PartyRoom. */
export function attachPartyHub(server, {
  room = new PartyRoom({ createFight: () => new Match() }), setLed = createLedSink(), disconnectMs = 30000,
  reportError = error => console.error('Party hub:', error.message),
} = {}) {
  // Enforce the 1 KiB application limit below. ws's maxPayload closes the socket,
  // which would violate the protocol's recoverable invalid_request response.
  const wss = new WebSocketServer({ noServer: true, maxPayload: 0, perMessageDeflate: false });
  const identities = new Map(); // socket -> player id
  const sockets = new Map(); // player id -> current socket
  const departures = new Map();
  const viewers = new Set();     // big-screen sockets: watch only, no player slot
  let revision = room.rev, color, closed = false;
  let ledQueue = Promise.resolve();

  function send(socket, message) {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  }
  function publish(force = false) {
    const nextColor = room.led();
    if (nextColor !== color) {
      color = nextColor;
      // Preserve color order even if a bench device responds slowly.
      ledQueue = ledQueue.then(() => { if (!closed) return setLed(nextColor); }).catch(reportError);
    }
    if (!force && revision === room.rev) return;
    revision = room.rev;
    const screens = viewers.size;
    for (const [socket, id] of identities) send(socket, { ...room.snapshot(id), screens });
    for (const socket of viewers) send(socket, { ...room.snapshot(null), screens, role: 'screen' });
  }
  function cancelDeparture(id) {
    clearTimeout(departures.get(id));
    departures.delete(id);
  }
  function disconnect(socket) {
    if (viewers.delete(socket)) { publish(true); return; }
    const id = identities.get(socket);
    if (id === undefined) return;
    identities.delete(socket);
    if (sockets.get(id) !== socket) return;
    sockets.delete(id);
    if (closed) return;
    room.disconnect(id);
    cancelDeparture(id);
    const timer = setTimeout(() => {
      departures.delete(id);
      if (!sockets.has(id)) { room.leave(id); publish(); }
    }, disconnectMs);
    timer.unref();
    departures.set(id, timer);
    publish();
  }
  function receive(socket, data, binary) {
    try {
      if (binary || data.length > 1024) throw new PartyError('invalid_request');
      let message;
      try { message = JSON.parse(data.toString()); }
      catch { throw new PartyError('invalid_request'); }
      if (!message || typeof message !== 'object' || Array.isArray(message)) throw new PartyError('invalid_request');
      const id = identities.get(socket);
      if (viewers.has(socket)) {                       // a big screen only watches
        if (message.t === 'ping') send(socket, { t: 'pong' });
        else if (message.t === 'leave') { viewers.delete(socket); socket.close(1000, 'Left room'); publish(true); }
        else throw new PartyError('screen_only');
        return;
      }
      if (id === undefined && message.t === 'hello' && message.role === 'screen') {
        if (viewers.size >= 4) throw new PartyError('room_full');
        viewers.add(socket); publish(true); return;
      }
      if (id === undefined) {
        if (message.t !== 'hello' || typeof message.id !== 'string' || !message.id.trim()
          || (message.name !== undefined && typeof message.name !== 'string')) throw new PartyError('invalid_request');
        room.join(message.id, message.name);
        cancelDeparture(message.id);
        const previous = sockets.get(message.id);
        if (previous && previous !== socket) {
          identities.delete(previous);
          previous.close(1000, 'Reconnected on another socket');
        }
        identities.set(socket, message.id);
        sockets.set(message.id, socket);
      } else {
        // Account for deadlines before an input, even between the 30 ms ticks.
        room.tick();
        publish();
        switch (message.t) {
          case 'pick':
            // Reject inherited property names before passing a game ID to the rules.
            if (typeof message.game !== 'string' || (message.game !== 'fighter' && !Object.hasOwn(PARTY_CONFIG.games, message.game))) throw new PartyError('unknown_game');
            room.pick(id, message.game); break;
          case 'ready': room.ready(id); break;
          case 'fighter_pick': case 'fighter_move': case 'fighter_exit':
          case 'tap': case 'throw': case 'mash':
          case 'drop': case 'move': case 'stick': case 'turn': case 'fire':   // party pack v2 games (rules validate the values)
            if (message.t === 'mash' && !Number.isFinite(message.n)) throw new PartyError('invalid_request');
            room.input(id, message); break;
          case 'leave':
            identities.delete(socket); sockets.delete(id); cancelDeparture(id);
            room.leave(id); socket.close(1000, 'Left room'); break;
          case 'ping': send(socket, { t: 'pong' }); break;
          default: throw new PartyError('invalid_request');
        }
      }
    } catch (error) {
      if (!(error instanceof PartyError)) reportError(error);
      send(socket, { t: 'error', code: error instanceof PartyError ? error.code : 'invalid_request' });
    }
    publish();
  }
  wss.on('connection', socket => {
    socket.on('error', () => { socket.terminate(); disconnect(socket); });
    socket.on('close', () => disconnect(socket));
    socket.on('message', (data, binary) => {
      // A replaced socket must never reclaim its identity while closing.
      if (!closed && socket.readyState === WebSocket.OPEN) receive(socket, data, binary);
    });
  });
  function upgrade(req, socket, head) {
    let path;
    try { path = new URL(req.url, 'http://localhost').pathname; } catch { /* rejected below */ }
    if (closed || path !== '/ws') {
      socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\nContent-Length: 0\r\n\r\n');
      return;
    }
    wss.handleUpgrade(req, socket, head, ws => wss.emit('connection', ws, req));
  }
  server.on('upgrade', upgrade);
  const tickTimer = setInterval(() => { room.tick(); publish(); }, 30);
  const snapshotTimer = setInterval(() => publish(true), 500);
  tickTimer.unref(); snapshotTimer.unref();
  function close() {
    if (closed) return;
    closed = true;
    clearInterval(tickTimer); clearInterval(snapshotTimer);
    for (const timer of departures.values()) clearTimeout(timer);
    departures.clear(); identities.clear(); sockets.clear();
    server.off('upgrade', upgrade);
    for (const socket of wss.clients) socket.terminate();
    wss.close();
  }
  server.once('close', close);
  publish();
  return { room, close };
}
