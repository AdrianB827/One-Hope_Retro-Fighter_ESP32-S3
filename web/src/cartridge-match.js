// Requests travel through the existing player socket. The elected referee runs the
// same Match as the Node host and binds each seat to its cartridge player ID.
class CartridgeFightHost {
  constructor(notify) {
    this.notify = notify;
    this.match = new CartridgeMatch();
    this.seats = new Map();
  }
  reply(id, { seq, path, body = {}, token }) {
    const result = { t: "fightReply", seq };
    const match = this.match;
    const revision = match.revision;
    try {
      match.expire();
      if (path === "/join") {
        if (["finished", "disconnected"].includes(match.phase)) {
          match.reset();
          this.seats.clear();
        }
        const previous = this.seats.get(id);
        if (previous) {
          const p = match.authenticate(previous);
          result.data = { playerId: p.id, token: previous, state: match.state() };
        } else {
          result.data = match.join();
          this.seats.set(id, result.data.token);
        }
      } else {
        if (!token || this.seats.get(id) !== token) throw Error("unauthorized");
        const player = match.authenticate(token);
        if (path === "/command") result.data = match.command(player, body);
        else if (path === "/state") result.data = match.state();
        else if (path === "/leave") { match.disconnect(player); result.data = match.state(); }
        else if (path === "/reset") {
          if (!["finished", "disconnected"].includes(match.phase)) throw Error("match_in_progress");
          if (match.matchId !== body.matchId || match.revision !== body.expectedRevision) throw Error("stale_revision");
          match.reset(); this.seats.clear(); result.data = match.state();
        } else throw Error("invalid_request");
      }
    } catch (e) { result.error = e.code || e.message; }
    if (match.revision !== revision) {
      const state = match.state();
      for (const peer of this.seats.keys()) {
        if (peer !== id) this.notify(peer, { t: "fightState", state });
      }
    }
    return result;
  }
}

class CartridgeFightSession extends OnlineSession {
  constructor() { super(); this.pending = new Map(); this.counter = 0; this.prefix = Math.random().toString(36).slice(2); }
  // The referee pushes moves immediately. Poll occasionally to recover a missed update.
  get pollMs() { return 3000; }
  receiveState(state) {
    if (this.token && state.matchId === this.state?.matchId && state.revision > this.state.revision) this.apply(state);
  }
  req(path, body) {
    if (Party.ws?.readyState !== 1 || !Party.s?.you) return Promise.reject(Error("no_host"));
    const seq = this.prefix + "-" + ++this.counter;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => { this.pending.delete(seq); reject(Error("timeout")); }, 4500);
      this.pending.set(seq, { resolve, reject, timer });
      Party.send({ t: "fight", path, body, seq, token: this.token });
    });
  }
  receive(reply) {
    const call = this.pending.get(reply.seq);
    if (!call) return;
    clearTimeout(call.timer); this.pending.delete(reply.seq);
    if (reply.error) call.reject(Object.assign(Error(reply.error), { code: reply.error }));
    else call.resolve(reply.data);
  }
}
