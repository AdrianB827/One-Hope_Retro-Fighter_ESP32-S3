import combat from './combat.cjs';
const { CONFIG, createLocalMatch } = combat;
// getRandomValues also works on the cartridge's plain HTTP origin.
function randomUUID() {
  if (globalThis.crypto.randomUUID) return globalThis.crypto.randomUUID();
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  return Array.from(bytes, (b, i) => ([4, 6, 8, 10].includes(i) ? '-' : '') + b.toString(16).padStart(2, '0')).join('');
}
export const rosterRules = { id: 'development-roster-v1' };

export class MatchError extends Error {
  constructor(code, status = 409) { super(code); this.code = code; this.status = status; }
}

export class Match {
  constructor({ rules = rosterRules, now = Date.now, timeoutMs = 90000, random = Math.random } = {}) {
    this.rules = rules;
    this.random = random;
    this.now = now;
    this.timeoutMs = timeoutMs;
    this.reset();
  }

  reset() {
    this.engine = null;
    this.matchId = randomUUID();
    this.revision = 0;
    this.phase = 'lobby';
    this.players = [];
    this.activePlayer = null;
    this.winner = null;
    this.lastEvent = null;
  }

  state() {
    return {
      protocolVersion: 1, ruleset: this.rules.id, matchId: this.matchId,
      revision: this.revision, phase: this.phase, activePlayer: this.activePlayer,
      winner: this.winner, lastEvent: this.lastEvent,
      ...(this.engine ? { turnCount: this.engine.state.turnCount } : {}),
      players: this.players.map(({ id, connected, fighterId, hp, mp }) => {
        const fighter = this.engine?.state.players[id - 1];
        return { id, connected, fighterId, hp: fighter?.hp ?? hp, mp: fighter?.mp ?? mp,
          ...(fighter ? { effects: structuredClone(fighter.effects), ...(fighter.signatureLocked ? { signatureLocked: true } : {}) } : {}) };
      }),
    };
  }

  expire() {
    const expired = this.players.filter(p => p.connected && this.now() - p.lastSeen >= this.timeoutMs);
    for (const player of expired) this.disconnect(player);
  }

  authenticate(token) {
    this.expire();
    const player = this.players.find(p => p.token === token);
    if (!player) throw new MatchError('unauthorized', 401);
    if (player.connected) player.lastSeen = this.now();
    return player;
  }

  join() {
    this.expire();
    if (this.phase !== 'lobby' || this.players.length === 2) throw new MatchError('match_full');
    const player = { id: this.players.length + 1, token: randomUUID(), connected: true,
      lastSeen: this.now(), fighterId: null, hp: null, mp: null, requests: new Set() };
    this.players.push(player);
    this.revision++;
    return { playerId: player.id, token: player.token, state: this.state() };
  }

  command(player, body) {
    const { matchId, expectedRevision, requestId, type } = body;
    if (typeof requestId !== 'string' || !requestId.length || requestId.length > 100 ||
        !Number.isSafeInteger(expectedRevision) || typeof matchId !== 'string') {
      throw new MatchError('invalid_request', 400);
    }
    if (matchId !== this.matchId) throw new MatchError('wrong_match');
    if (player.requests.has(requestId)) throw new MatchError('duplicate_request');
    if (expectedRevision !== this.revision) throw new MatchError('stale_revision');
    if (!player.connected) throw new MatchError('player_disconnected');
    if (type === 'select_fighter') {
      if (this.phase !== 'lobby') throw new MatchError('not_in_lobby');
      const modern = this.rules.id === rosterRules.id;
      if (modern ? !Object.hasOwn(CONFIG.fighters, body.fighterId) : body.fighterId !== this.rules.fighterId) throw new MatchError('unknown_fighter');
      if (player.fighterId) throw new MatchError('already_selected');
      player.fighterId = body.fighterId;
      player.hp = modern ? CONFIG.fighters[body.fighterId].hp : this.rules.hp;
      player.mp = modern ? CONFIG.fighters[body.fighterId].mp : this.rules.mp;
      if (this.players.length === 2 && this.players.every(p => p.fighterId)) {
        this.phase = 'battle';
        this.activePlayer = 1; // Provisional opening order; SPD rules remain undecided.
        if (modern) {
          this.engine = createLocalMatch(this.players[0].fighterId, this.players[1].fighterId, { random: this.random, tieOpener: this.nextTieOpener });
          this.activePlayer = this.engine.state.activePlayer;
          if (CONFIG.fighters[this.players[0].fighterId].spd === CONFIG.fighters[this.players[1].fighterId].spd) this.nextTieOpener = 3 - this.activePlayer;
        }
      }
      this.lastEvent = { type, playerId: player.id, fighterId: body.fighterId };
    } else if (type === 'move') {
      if (this.phase !== 'battle') throw new MatchError('not_in_battle');
      if (player.id !== this.activePlayer) throw new MatchError('not_your_turn');
      if (this.engine) {
        try {
          const event = this.engine.act(player.id, body.moveId);
          if (this.engine.state.phase === 'battle') event.ticks = this.engine.startTurn();
          this.lastEvent = event;
          this.phase = this.engine.state.phase;
          this.activePlayer = this.engine.state.activePlayer;
          this.winner = this.engine.state.winner;
        } catch (error) {
          throw new MatchError(({ 'Not enough MP': 'insufficient_mp', 'Not enough HP': 'insufficient_hp' })[error.message] ?? error.message);
        }
        player.requests.add(requestId);
        this.revision++;
        return this.state();
      }
      if (body.moveId !== this.rules.moveId) throw new MatchError('unknown_move');
      if (player.mp < this.rules.mpCost) throw new MatchError('insufficient_mp');
      const opponent = this.players.find(p => p.id !== player.id);
      const damage = Math.min(opponent.hp, this.rules.damage);
      player.mp -= this.rules.mpCost;
      opponent.hp -= damage;
      this.lastEvent = { type, playerId: player.id, moveId: body.moveId, damage, mpCost: this.rules.mpCost };
      if (opponent.hp === 0) {
        this.phase = 'finished';
        this.winner = player.id;
        this.activePlayer = null;
      } else this.activePlayer = opponent.id;
    } else throw new MatchError('unknown_command', 400);
    player.requests.add(requestId);
    this.revision++;
    return this.state();
  }

  disconnect(player) {
    if (!player.connected) return;
    player.connected = false;
    if (this.phase !== 'finished') {
      this.phase = 'disconnected';
      this.activePlayer = null;
    }
    this.lastEvent = { type: 'disconnect', playerId: player.id };
    this.revision++;
  }
}
