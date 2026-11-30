// One Hope — Party Pack rules (Quick Draw, Tug of War, Rock Paper Scissors)
//
// This file is the referee. It is the single source of truth for the party games:
//   • the Node party hub (Nicholas) imports it and runs one PartyRoom per cartridge
//   • the browser game (web/index.html) inlines it for same-screen play
//   • the ESP32 firmware ports it to C++ line for line (see docs/Party-Protocol.md)
//
// No I/O here: time and randomness are injected so tests are deterministic.
// Owner of the rules: Mina. Change numbers in PARTY_CONFIG, not in the logic.

export const PARTY_CONFIG = {
  maxPlayers: 2,
  countdownMs: 3000,      // "3, 2, 1" before every game
  roundEndMs: 2200,       // pause showing who won the round
  colors: { 1: "#5D8DFF", 2: "#FF5D6C", idle: "#1A2B6B", tie: "#FFFFFF" },
  games: {
    quickdraw: {
      name: "Quick Draw", firstTo: 3,
      rule: "When the cartridge turns green, tap first. Tap early and you lose the round.",
      waitMinMs: 1500, waitMaxMs: 4500,   // random delay before GO
      tooSlowMs: 3000,                    // nobody tapped after GO → round void
      ledWait: "#FF2020", ledGo: "#20FF40",
    },
    tug: {
      name: "Tug of War", firstTo: 2,
      rule: "Mash your screen. Pull the rope all the way to your side.",
      length: 100,        // rope position runs from -100 (Player 1 wins) to +100 (Player 2 wins)
      perTap: 2.2,        // how far one tap moves the rope
      maxTapsPerMsg: 12,  // anti-cheat: taps per mash message are capped
      minMsgGapMs: 80,    // anti-cheat: mash messages faster than this are ignored
      roundMs: 20000,     // time limit; leader wins when it runs out
    },
    rps: {
      name: "Rock Paper Scissors", firstTo: 3,
      rule: "Pick rock, paper or scissors. Picks stay hidden until both are in.",
      pickMs: 10000,
      hands: ["rock", "paper", "scissors"],
      ledPick: "#8000FF",
    },
  },
};

const BEATS = { rock: "scissors", paper: "rock", scissors: "paper" };

export class PartyError extends Error {
  constructor(code) { super(code); this.code = code; }
}

function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function rgbToHex([r, g, b]) { return "#" + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase(); }
function blend(a, b, t) { const A = hexToRgb(a), B = hexToRgb(b); return rgbToHex(A.map((v, i) => v + (B[i] - v) * t)); }

export class PartyRoom {
  /** @param {{now?:()=>number, random?:()=>number, config?:object}} opts */
  constructor({ now = () => Date.now(), random = Math.random, config = PARTY_CONFIG } = {}) {
    this.now = now; this.random = random; this.cfg = config;
    this.rev = 1;
    this.players = [];      // {id, slot, name, connected, ready, score}
    this.game = null;       // game id or null
    this.phase = "lobby";   // lobby → countdown → (game phases) → round_end → … → result
    this.round = 0;
    this.deadline = 0;      // absolute ms; meaning depends on phase
    this.goAt = 0;          // Quick Draw: when GO happened
    this.pos = 0;           // Tug of War rope position
    this.picks = {};        // RPS: slot → hand (hidden until reveal)
    this.lastMash = {};     // Tug: slot → last accepted mash time
    this.lastEvent = null;  // {seq, kind, ...}
    this.winner = null;     // match winner slot after "result"
    this.seq = 0;
  }

  /* ---------- players ---------- */
  join(id, name = "") {
    const existing = this.players.find(p => p.id === id);
    if (existing) { existing.connected = true; this.bump(); return existing.slot; }
    if (this.players.length >= this.cfg.maxPlayers) throw new PartyError("room_full");
    const slot = this.players.some(p => p.slot === 1) ? 2 : 1;
    this.players.push({ id, slot, name: String(name).slice(0, 16) || `Player ${slot}`, connected: true, ready: false, score: 0 });
    this.players.sort((a, b) => a.slot - b.slot);
    this.event("join", { slot });
    return slot;
  }
  leave(id) {
    const p = this.player(id); if (!p) return;
    this.players = this.players.filter(x => x.id !== id);
    // A game cannot continue with one player: back to the lobby, keep the chosen game.
    if (this.phase !== "lobby") this.toLobby();
    this.event("leave", { slot: p.slot });
  }
  disconnect(id) { const p = this.player(id); if (p && p.connected) { p.connected = false; this.event("disconnect", { slot: p.slot }); } }
  player(id) { return this.players.find(p => p.id === id); }
  other(slot) { return slot === 1 ? 2 : 1; }

  /* ---------- lobby ---------- */
  pick(id, gameId) {
    const p = this.mustPlayer(id);
    if (p.slot !== 1) throw new PartyError("host_only");             // Player 1 picks the game
    if (!this.cfg.games[gameId]) throw new PartyError("unknown_game");
    if (this.phase !== "lobby" && this.phase !== "result") throw new PartyError("game_running");
    this.toLobby(); this.game = gameId; this.event("pick", { game: gameId });
  }
  ready(id) {
    const p = this.mustPlayer(id);
    if (this.phase !== "lobby" && this.phase !== "result") throw new PartyError("game_running");
    if (!this.game) throw new PartyError("no_game");
    if (this.phase === "result") this.toLobby();
    p.ready = true; this.event("ready", { slot: p.slot });
    if (this.players.length === 2 && this.players.every(x => x.ready && x.connected)) this.start();
  }
  toLobby() {
    this.phase = "lobby"; this.round = 0; this.winner = null; this.picks = {}; this.pos = 0;
    for (const p of this.players) { p.ready = false; p.score = 0; }
    this.bump();
  }
  start() {
    for (const p of this.players) { p.score = 0; p.ready = false; }
    this.round = 0; this.winner = null;
    this.phase = "countdown"; this.deadline = this.now() + this.cfg.countdownMs;
    this.event("start", { game: this.game });
  }
  nextRound() {
    this.round++; this.picks = {}; this.pos = 0; this.lastMash = {};
    const g = this.cfg.games[this.game], t = this.now();
    if (this.game === "quickdraw") { this.phase = "wait"; this.deadline = t + g.waitMinMs + this.random() * (g.waitMaxMs - g.waitMinMs); }
    if (this.game === "tug") { this.phase = "pull"; this.deadline = t + g.roundMs; }
    if (this.game === "rps") { this.phase = "pick"; this.deadline = t + g.pickMs; }
    this.event("round", { round: this.round });
  }
  scoreRound(winnerSlot, detail) {
    const g = this.cfg.games[this.game];
    if (winnerSlot) this.players.find(p => p.slot === winnerSlot).score++;
    this.event("round_won", { winner: winnerSlot || 0, ...detail });
    const champ = this.players.find(p => p.score >= g.firstTo);
    if (champ) { this.phase = "result"; this.winner = champ.slot; this.event("match_won", { ...detail, winner: champ.slot }); } // match_won carries the final round's detail for the result screen
    else { this.phase = "round_end"; this.deadline = this.now() + this.cfg.roundEndMs; }
  }

  /* ---------- input ---------- */
  input(id, msg) {
    const p = this.mustPlayer(id), t = this.now();
    if (!msg || typeof msg !== "object") throw new PartyError("invalid_request");
    if (this.game === "quickdraw" && msg.t === "tap") {
      if (this.phase === "wait") return this.scoreRound(this.other(p.slot), { foul: p.slot });
      if (this.phase === "go") return this.scoreRound(p.slot, { ms: Math.round(t - this.goAt) });
      return; // taps between rounds are ignored
    }
    if (this.game === "tug" && msg.t === "mash") {
      if (this.phase !== "pull") return;
      const g = this.cfg.games.tug, last = this.lastMash[p.slot] || 0;
      if (t - last < g.minMsgGapMs) return;
      this.lastMash[p.slot] = t;
      const n = Math.max(0, Math.min(g.maxTapsPerMsg, Math.floor(Number(msg.n) || 0)));
      if (!n) return;
      this.pos += (p.slot === 1 ? -1 : 1) * n * g.perTap;
      if (this.pos <= -g.length) { this.pos = -g.length; return this.scoreRound(1, { pos: this.pos }); }
      if (this.pos >= g.length) { this.pos = g.length; return this.scoreRound(2, { pos: this.pos }); }
      return this.bump();
    }
    if (this.game === "rps" && msg.t === "throw") {
      if (!this.cfg.games.rps.hands.includes(msg.hand)) throw new PartyError("invalid_request");
      if (this.phase !== "pick") return;
      if (this.picks[p.slot]) return;  // no changing your pick
      this.picks[p.slot] = msg.hand; this.event("picked", { slot: p.slot });
      if (this.picks[1] && this.picks[2]) this.reveal();
      return;
    }
    throw new PartyError("invalid_request");
  }
  reveal() {
    const a = this.picks[1], b = this.picks[2];
    let w = 0;
    if (a && !b) w = 1; else if (b && !a) w = 2; else if (a && b && a !== b) w = BEATS[a] === b ? 1 : 2;
    this.scoreRound(w, { hands: { 1: a || null, 2: b || null } });
  }

  /* ---------- time ---------- */
  /** Call every ~30-50 ms. Returns true if the state changed. */
  tick() {
    const t = this.now(), before = this.rev, g = this.game && this.cfg.games[this.game];
    if (this.phase === "countdown" && t >= this.deadline) this.nextRound();
    else if (this.phase === "round_end" && t >= this.deadline) this.nextRound();
    else if (this.phase === "wait" && t >= this.deadline) { this.phase = "go"; this.goAt = t; this.deadline = t + g.tooSlowMs; this.event("go", {}); }
    else if (this.phase === "go" && t >= this.deadline) this.scoreRound(0, { tooSlow: true });
    else if (this.phase === "pull" && t >= this.deadline) this.scoreRound(this.pos < 0 ? 1 : this.pos > 0 ? 2 : 0, { timeUp: true, pos: this.pos });
    else if (this.phase === "pick" && t >= this.deadline) this.reveal();
    return this.rev !== before;
  }

  /* ---------- output ---------- */
  led() {
    const C = this.cfg.colors, g = this.game && this.cfg.games[this.game], ev = this.lastEvent;
    if (this.phase === "wait") return g.ledWait;
    if (this.phase === "go") return g.ledGo;
    if (this.phase === "pick") return g.ledPick;
    if (this.phase === "pull") { const k = (this.pos + g.length) / (2 * g.length); return blend(C[1], C[2], k); }
    if ((this.phase === "round_end" || this.phase === "result") && ev) { const w = this.phase === "result" ? this.winner : ev.winner; return w ? C[w] : C.tie; }
    return C.idle;
  }
  /** The state sent to one player. Hidden RPS picks are never sent before the reveal. */
  snapshot(forId = null) {
    const t = this.now(), me = forId && this.player(forId);
    return {
      t: "state", rev: this.rev, game: this.game, phase: this.phase, round: this.round,
      firstTo: this.game ? this.cfg.games[this.game].firstTo : null,
      remainingMs: ["countdown", "pull", "pick", "round_end"].includes(this.phase) ? Math.max(0, Math.round(this.deadline - t)) : null,
      you: me ? me.slot : null,
      players: this.players.map(p => ({ slot: p.slot, name: p.name, connected: p.connected, ready: p.ready, score: p.score })),
      pos: this.game === "tug" ? Math.round(this.pos * 10) / 10 : null,
      picked: this.game === "rps" ? { 1: !!this.picks[1], 2: !!this.picks[2] } : null,
      myPick: me && this.game === "rps" ? this.picks[me.slot] || null : null,
      winner: this.winner, led: this.led(), lastEvent: this.lastEvent,
    };
  }

  /* ---------- helpers ---------- */
  mustPlayer(id) { const p = this.player(id); if (!p) throw new PartyError("not_joined"); return p; }
  event(kind, data) { this.lastEvent = { seq: ++this.seq, kind, ...data }; this.bump(); }
  bump() { this.rev++; }
}
