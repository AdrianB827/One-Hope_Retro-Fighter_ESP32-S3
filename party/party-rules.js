// One Hope — Party Pack rules (v2: 2–4 players)
//
// This file is the referee. It is the single source of truth for the party games:
//   • the Node party hub (Nicholas) imports it and runs one PartyRoom per cartridge / server
//   • the browser game (web/index.html) inlines it for same-screen play
//   • the ESP32 firmware ports it to C++ (see docs/Party-Protocol.md)
//
// No I/O here: time and randomness are injected so tests are deterministic.
// Owner of the rules: Mina. Change numbers in PARTY_CONFIG, not in the logic.
//
// Games and where they came from (rules rewritten for phones-as-controllers; credits in the game's Credits screen):
//   quickdraw, tug, rps ............ original
//   connect4 ....................... after caleb531/connect-four (MIT)
//   hockey ......................... after armin-panahi/hockey-game (MIT)
//   tanks .......................... after niccolofanton/tanks-game (MIT) and Jingzhe0915/tank-battle (MIT)
//   curve .......................... after eigilnikolajsen/achtung-die-kurve (MIT) and tulsd/kurve (MIT)
//   sumo ........................... after carlok/neon-bumper-cars (MIT)

export const PARTY_CONFIG = {
  minPlayers: 2,
  maxPlayers: 4,
  countdownMs: 3000,      // "3, 2, 1" before every game
  roundEndMs: 2200,       // pause showing who won the round
  colors: { 1: "#0000FF", 2: "#FF0000", 3: "#00FF00", 4: "#FFFF00", idle: "#1A2B6B", tie: "#FFFFFF" },
  games: {
    quickdraw: {
      name: "Quick Draw", firstTo: 3, kind: "rounds",
      rule: "Tap first when DRAW! appears. Tap early and you're out for the round.",
      waitMinMs: 1500, waitMaxMs: 4500, tooSlowMs: 3000,
    },
    tug: {
      name: "Tug of War", firstTo: 2, kind: "rounds",
      rule: "Mash your screen. Odd players vs even players: pull the rope to your side.",
      length: 100, perTap: 2.2, maxTapsPerMsg: 12, minMsgGapMs: 80, roundMs: 20000,
    },
    rps: {
      name: "Rock Paper Scissors", firstTo: 3, kind: "rounds",
      rule: "Pick rock, paper or scissors. Everyone throwing the winning hand scores.",
      pickMs: 10000, hands: ["rock", "paper", "scissors"],
    },
    connect4: {
      name: "Connect Four", firstTo: 2, kind: "turns",
      rule: "Take turns dropping discs. Four in a row wins the round.",
      cols2: 7, rows2: 6, cols4: 9, rows4: 7, turnMs: 15000,
    },
    hockey: {
      name: "Air Hockey", firstTo: 5, kind: "realtime", roundEndMs: 1300,
      rule: "Drag your paddle. Odd players defend the bottom goal, even players the top.",
      w: 100, h: 160, goal: 40, paddleR: 7, puckR: 4.5, paddleSpeed: 220, maxPuck: 170, friction: 0.995,
    },
    tanks: {
      name: "Tank Battle", firstTo: 3, kind: "realtime",
      rule: "Steer with the stick, tap FIRE. Shots bounce once. Last tank standing wins.",
      size: 100, tankR: 3.6, speed: 26, shotSpeed: 60, shotLife: 2.2, maxShots: 3, cooldownMs: 500,
      walls: [[30, 22, 4, 22], [66, 56, 4, 22], [44, 46, 12, 4]],   // x, y, w, h
    },
    curve: {
      name: "Curve Clash", firstTo: 3, kind: "realtime",
      rule: "Hold LEFT or RIGHT to steer. Don't hit a wall or any trail. Last one alive wins.",
      size: 100, speed: 16, turnRate: 3.0, gapEveryMs: 2600, gapMs: 260, graceMs: 1200, cell: 0.5,
    },
    sumo: {
      name: "Bumper Sumo", firstTo: 3, kind: "realtime",
      rule: "Steer with the stick and ram the others off the ring. Last one on wins.",
      ringR: 44, shrinkAfterMs: 12000, shrinkPerS: 1.4, minRingR: 18, r: 5, accel: 90, maxSpeed: 46, drag: 0.985,
    },
  },
};

const BEATS = { rock: "scissors", paper: "rock", scissors: "paper" };
const P_TAU = Math.PI * 2;

// Accepts either the referee room or its public snapshot.
export function partyLighting(state) {
  const orange = "#FF8000";
  const colors = PARTY_CONFIG.colors;
  if (state.phase === "turn") {
    const active = state.players.find(p => p.slot === state.turnSlot && p.connected);
    return { pattern: "active", color: colors[active?.slot] || orange };
  }
  if (state.phase !== "result") return { pattern: "active", color: orange };

  const shared = state.playMode === "cooperative" || state.playMode === "solo" || state.players.length === 1;
  if (shared && state.outcome === "failure") return { pattern: "loss", color: orange };
  const winners = state.winners ?? (state.winner ? [state.winner] : []);
  const individual = !shared && winners.length === 1 && state.players.some(p => p.slot === winners[0]);
  return { pattern: "win", color: individual ? colors[winners[0]] : orange };
}

export class PartyError extends Error {
  constructor(code) { super(code); this.code = code; }
}

const pClamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pRound1 = v => Math.round(v * 10) / 10;
const pNum = (v, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);

export class PartyRoom {
  /** @param {{now?:()=>number, random?:()=>number, config?:object}} opts */
  constructor({ now = () => Date.now(), random = Math.random, config = PARTY_CONFIG, createFight = null } = {}) {
    this.now = now; this.random = random; this.cfg = config; this.createFight = createFight;
    this.rev = 1;
    this.players = [];      // {id, slot, name, connected, ready, score}
    this.game = null;
    this.phase = "lobby";   // lobby → countdown → (game phase) → round_end → … → result
    this.round = 0;
    this.deadline = 0;
    this.goAt = 0; this.out = {};         // Quick Draw
    this.pos = 0; this.lastMash = {};     // Tug
    this.picks = {};                      // RPS (hidden until reveal)
    this.board = null; this.turn = 0; this.turnOrder = []; this.lastDrop = null; // Connect Four
    this.sim = null; this.lastTick = 0;   // realtime games
    this.lastEvent = null;
    this.winner = null;     // match winner slot (first of winners)
    this.winners = [];      // match winner slots (teams can win together)
    this.seq = 0;
  }

  /* ---------- players ---------- */
  join(id, name = "") {
    const existing = this.players.find(p => p.id === id);
    if (existing) { existing.connected = true; this.bump(); return existing.slot; }
    if (this.players.length >= this.cfg.maxPlayers) throw new PartyError("room_full");
    if (this.phase !== "lobby" && this.phase !== "result") throw new PartyError("game_running");
    let slot = 1; while (this.players.some(p => p.slot === slot)) slot++;
    this.players.push({ id, slot, name: String(name).slice(0, 16) || `Player ${slot}`, connected: true, ready: false, score: 0 });
    this.players.sort((a, b) => a.slot - b.slot);
    this.event("join", { slot });
    return slot;
  }
  leave(id) {
    const p = this.player(id); if (!p) return;
    this.previousFight = null;
    this.players = this.players.filter(x => x.id !== id);
    if (this.phase !== "lobby") this.toLobby();          // a game cannot continue short-handed
    this.event("leave", { slot: p.slot });
  }
  disconnect(id) { const p = this.player(id); if (p && p.connected) { p.connected = false; this.event("disconnect", { slot: p.slot }); } }
  player(id) { return this.players.find(p => p.id === id); }
  slots() { return this.players.map(p => p.slot); }
  host() { return this.players[0]; }                     // lowest slot picks the game
  team(slot) { return slot % 2 === 1 ? 1 : 2; }           // odd slots vs even slots
  teamSlots(t) { return this.slots().filter(s => this.team(s) === t); }

  /* ---------- lobby ---------- */
  pick(id, gameId) {
    const p = this.mustPlayer(id);
    if (p !== this.host()) throw new PartyError("host_only");
    if (gameId === "fighter" && this.players.length > 2) throw new PartyError("fighter_two_players");
    if (!(gameId === "fighter" && this.createFight) && !Object.hasOwn(this.cfg.games, gameId)) throw new PartyError("unknown_game");
    if (this.phase !== "lobby" && this.phase !== "result") throw new PartyError("game_running");
    this.toLobby(); this.game = gameId; this.event("pick", { game: gameId });
  }
  ready(id) {
    const p = this.mustPlayer(id);
    if (this.phase !== "lobby" && this.phase !== "result") throw new PartyError("game_running");
    if (!this.game) throw new PartyError("no_game");
    if (this.phase === "result") this.toLobby();
    if (this.game === "fighter" && this.players.length !== 2) throw new PartyError("fighter_two_players");
    p.ready = true; this.event("ready", { slot: p.slot });
    const n = this.players.length;
    if (n >= this.cfg.minPlayers && this.players.every(x => x.ready && x.connected)) this.start();
  }
  toLobby() {
    this.fight = null; this.playMode = null; this.outcome = null;
    this.phase = "lobby"; this.round = 0; this.winner = null; this.winners = []; this.picks = {}; this.pos = 0; this.sim = null; this.board = null;
    for (const p of this.players) { p.ready = false; p.score = 0; }
    this.bump();
  }
  start() {
    for (const p of this.players) { p.score = 0; p.ready = false; }
    this.round = 0; this.winner = null; this.winners = [];
    if (this.game === "fighter") {
      this.fight = this.previousFight || this.createFight();
      this.fight.reset(); this.previousFight = this.fight;
      this.fight.join(); this.fight.join();
      this.phase = "fighter"; this.event("start", { game: this.game }); return;
    }
    this.phase = "countdown"; this.deadline = this.now() + this.cfg.countdownMs;
    this.event("start", { game: this.game, players: this.slots() });
  }
  nextRound() {
    this.round++; this.picks = {}; this.pos = 0; this.lastMash = {}; this.out = {}; this.sim = null;
    const g = this.cfg.games[this.game], t = this.now();
    if (this.game === "quickdraw") { this.phase = "wait"; this.deadline = t + g.waitMinMs + this.random() * (g.waitMaxMs - g.waitMinMs); }
    else if (this.game === "tug") { this.phase = "pull"; this.deadline = t + g.roundMs; }
    else if (this.game === "rps") { this.phase = "pick"; this.deadline = t + g.pickMs; }
    else if (this.game === "connect4") this.c4Start();
    else if (g.kind === "realtime") { this.phase = "play"; this.lastTick = t; this.sim = this[this.game + "Start"](); }
    this.event("round", { round: this.round });
  }
  /** winners: array of slots that score this round ([] = nobody). */
  scoreRound(winners, detail = {}) {
    const g = this.cfg.games[this.game];
    winners = [...new Set(winners)].filter(s => this.players.some(p => p.slot === s));
    for (const s of winners) this.players.find(p => p.slot === s).score++;
    const winner = winners[0] || 0;
    this.event("round_won", { winner, winners, ...detail });
    const top = Math.max(...this.players.map(p => p.score));
    if (top >= g.firstTo) {
      this.phase = "result"; this.winners = this.players.filter(p => p.score === top).map(p => p.slot); this.winner = this.winners[0];
      this.event("match_won", { ...detail, winner: this.winner, winners: this.winners });
    } else { this.phase = "round_end"; this.deadline = this.now() + (g.roundEndMs || this.cfg.roundEndMs); }
  }

  /* ---------- input ---------- */
  input(id, msg) {
    const p = this.mustPlayer(id), t = this.now(), s = p.slot;
    if (!msg || typeof msg !== "object") throw new PartyError("invalid_request");
    const g = this.game && this.cfg.games[this.game];

    if (this.fight) {
      if (msg.matchId !== this.fight.matchId) throw new PartyError("wrong_match");
      if (msg.t === "fighter_exit") { this.toLobby(); return; }
      if (!["fighter_pick", "fighter_move"].includes(msg.t)) throw new PartyError("invalid_request");
      const pick = msg.t === "fighter_pick";
      const player = this.fight.players[this.players.indexOf(p)];
      try {
        this.fight.command(player, { ...msg, expectedRevision: pick ? this.fight.revision : msg.expectedRevision,
          type: pick ? "select_fighter" : "move" });
      } catch (error) { throw new PartyError(error.code || "invalid_request"); }
      this.bump(); return;
    }
    if (this.game === "quickdraw" && msg.t === "tap") {
      if (this.out[s]) return;
      if (this.phase === "wait") {           // tapped early: out for this round
        this.out[s] = true; this.event("foul", { slot: s });
        const left = this.slots().filter(x => !this.out[x]);
        if (left.length === 1) return this.scoreRound(left, { foul: s });
        if (left.length === 0) return this.scoreRound([], { foul: s, allFouled: true });
        return;
      }
      if (this.phase === "go") return this.scoreRound([s], { ms: Math.round(t - this.goAt) });
      return;
    }
    if (this.game === "tug" && msg.t === "mash") {
      if (this.phase !== "pull") return;
      const last = this.lastMash[s] || 0;
      if (t - last < g.minMsgGapMs) return;
      this.lastMash[s] = t;
      const n = pClamp(Math.floor(Number(msg.n) || 0), 0, g.maxTapsPerMsg); if (!n) return;
      const team = this.team(s), size = this.teamSlots(team).length || 1;
      this.pos += (team === 1 ? -1 : 1) * n * g.perTap / size;   // bigger teams split the pull so 2v1 stays fair
      if (this.pos <= -g.length) { this.pos = -g.length; return this.scoreRound(this.teamSlots(1), { pos: this.pos, team: 1 }); }
      if (this.pos >= g.length) { this.pos = g.length; return this.scoreRound(this.teamSlots(2), { pos: this.pos, team: 2 }); }
      return this.bump();
    }
    if (this.game === "rps" && msg.t === "throw") {
      if (!g.hands.includes(msg.hand)) throw new PartyError("invalid_request");
      if (this.phase !== "pick" || this.picks[s]) return;
      this.picks[s] = msg.hand; this.event("picked", { slot: s });
      if (this.players.filter(x => x.connected).every(x => this.picks[x.slot])) this.reveal();
      return;
    }
    if (this.game === "connect4" && msg.t === "drop") {
      if (this.phase !== "turn" || this.turnOrder[this.turn] !== s) return;
      const col = Math.floor(pNum(msg.col, -1));
      if (col < 0 || col >= this.board.cols) throw new PartyError("invalid_request");
      return this.c4Drop(s, col);
    }
    if (g && g.kind === "realtime" && ["stick", "move", "turn", "fire"].includes(msg.t)) {
      if (!this.sim) return;                                  // between rounds: ignore controls
      const me = this.sim.p[s]; if (!me) return;
      if (msg.t === "stick") { me.ix = pClamp(pNum(msg.x), -1, 1); me.iy = pClamp(pNum(msg.y), -1, 1); return; }
      if (msg.t === "move") { me.tx = pClamp(pNum(msg.x, .5), 0, 1); me.ty = pClamp(pNum(msg.y, .5), 0, 1); return; }
      if (msg.t === "turn") { me.turn = pClamp(Math.round(pNum(msg.dir)), -1, 1); return; }
      if (msg.t === "fire") { if (this.phase === "play" && this.game === "tanks") this.tankFire(s, t); return; }
      return;
    }
    if (this.game === "connect4" && msg.t === "drop") return;   // not your turn / between rounds
    throw new PartyError("invalid_request");
  }
  reveal() {
    const hands = {}; for (const s of this.slots()) hands[s] = this.picks[s] || null;
    const thrown = [...new Set(Object.values(hands).filter(Boolean))];
    let win = [];
    if (thrown.length === 2) { const [a, b] = thrown, w = BEATS[a] === b ? a : b; win = this.slots().filter(s => hands[s] === w); }
    else if (thrown.length === 1 && Object.values(hands).some(h => !h)) win = this.slots().filter(s => hands[s]);  // only pickers score
    this.scoreRound(win, { hands });
  }

  /* ---------- Connect Four ---------- */
  c4Start() {
    const g = this.cfg.games.connect4, big = this.players.length > 2;
    const cols = big ? g.cols4 : g.cols2, rows = big ? g.rows4 : g.rows2;
    this.board = { cols, rows, cells: Array(cols * rows).fill(0) };
    const order = this.slots(), k = (this.round - 1) % order.length;
    this.turnOrder = order.slice(k).concat(order.slice(0, k));   // a different player starts each round
    this.turn = 0; this.lastDrop = null; this.phase = "turn"; this.deadline = this.now() + g.turnMs;
  }
  c4Drop(s, col) {
    const b = this.board; let row = -1;
    for (let r = b.rows - 1; r >= 0; r--) if (!b.cells[r * b.cols + col]) { row = r; break; }
    if (row < 0) return;                                  // column full: ignore
    b.cells[row * b.cols + col] = s; this.lastDrop = { col, row, slot: s };
    const line = this.c4Line(col, row, s);
    if (line) return this.scoreRound([s], { line, col, row });
    if (b.cells.every(Boolean)) return this.scoreRound([], { full: true });
    this.turn = (this.turn + 1) % this.turnOrder.length; this.deadline = this.now() + this.cfg.games.connect4.turnMs;
    this.event("drop", { slot: s, col, row });
  }
  c4Line(c, r, s) {
    const b = this.board, at = (x, y) => (x >= 0 && y >= 0 && x < b.cols && y < b.rows ? b.cells[y * b.cols + x] : 0);
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
      const cells = [[c, r]];
      for (const k of [1, -1]) { let x = c + dx * k, y = r + dy * k; while (at(x, y) === s) { cells.push([x, y]); x += dx * k; y += dy * k; } }
      if (cells.length >= 4) return cells;
    }
    return null;
  }
  c4Timeout() {   // ran out of time: drop in a random open column
    const b = this.board, open = []; for (let c = 0; c < b.cols; c++) if (!b.cells[c]) open.push(c);
    this.c4Drop(this.turnOrder[this.turn], open[Math.floor(this.random() * open.length)]);
  }

  /* ---------- realtime: shared ---------- */
  spawnRing(n, cx, cy, rad) { return Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i * P_TAU / n + Math.PI / n; return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad, a]; }); }
  alive() { return Object.entries(this.sim.p).filter(([, q]) => q.alive).map(([s]) => +s); }
  lastStanding(detail) {
    const alive = this.alive(); if (alive.length > 1) return false;
    this.scoreRound(alive, detail); return true;
  }

  /* ---------- Air Hockey ---------- */
  hockeyStart() {
    const g = this.cfg.games.hockey, p = {};
    const t1 = this.teamSlots(1), t2 = this.teamSlots(2);
    t1.forEach((s, i) => { const x = t1.length > 1 ? (i ? .7 : .3) : .5; p[s] = { x: x * g.w, y: g.h * .85, tx: x, ty: .7, team: 1 }; });
    t2.forEach((s, i) => { const x = t2.length > 1 ? (i ? .7 : .3) : .5; p[s] = { x: x * g.w, y: g.h * .15, tx: x, ty: .7, team: 2 }; });
    const toward = this.round % 2 ? 1 : -1;                        // alternate serve
    return { p, puck: { x: g.w / 2, y: g.h / 2, vx: 0, vy: 0 }, serveAt: this.now() + 600, serve: toward };
  }
  hockeyStep(dt) {
    const g = this.cfg.games.hockey, S = this.sim, P = S.puck;
    if (S.serveAt && this.now() >= S.serveAt) { P.vx = (this.random() - .5) * 30; P.vy = 45 * S.serve; S.serveAt = 0; }
    for (const q of Object.values(S.p)) {
      // tx/ty are 0..1 inside the player's own half, measured from their goal line toward the centre
      const half = g.h / 2, minY = q.team === 1 ? half + g.paddleR : g.paddleR, maxY = q.team === 1 ? g.h - g.paddleR : half - g.paddleR;
      const ty = q.team === 1 ? g.h - g.paddleR - q.ty * (half - 2 * g.paddleR) : g.paddleR + q.ty * (half - 2 * g.paddleR);
      const tx = g.paddleR + q.tx * (g.w - 2 * g.paddleR);
      const dx = tx - q.x, dy = pClamp(ty, minY, maxY) - q.y, d = Math.hypot(dx, dy), step = g.paddleSpeed * dt;
      const ox = q.x, oy = q.y;
      if (d <= step) { q.x += dx; q.y += dy; } else { q.x += dx / d * step; q.y += dy / d * step; }
      q.vx = (q.x - ox) / dt; q.vy = (q.y - oy) / dt;
      const cx = P.x - q.x, cy = P.y - q.y, cd = Math.hypot(cx, cy), min = g.paddleR + g.puckR;
      if (cd < min && cd > 0) {
        const nx = cx / cd, ny = cy / cd; P.x = q.x + nx * min; P.y = q.y + ny * min;
        const rel = (P.vx - q.vx) * nx + (P.vy - q.vy) * ny;
        if (rel < 0) { P.vx -= 1.9 * rel * nx; P.vy -= 1.9 * rel * ny; }
        this.sim.hit = (this.sim.hit || 0) + 1;
      }
    }
    const sp = Math.hypot(P.vx, P.vy); if (sp > g.maxPuck) { P.vx *= g.maxPuck / sp; P.vy *= g.maxPuck / sp; }
    P.vx *= Math.pow(g.friction, dt * 60); P.vy *= Math.pow(g.friction, dt * 60);
    P.x += P.vx * dt; P.y += P.vy * dt;
    if (P.x < g.puckR) { P.x = g.puckR; P.vx = Math.abs(P.vx); } if (P.x > g.w - g.puckR) { P.x = g.w - g.puckR; P.vx = -Math.abs(P.vx); }
    const inGoal = Math.abs(P.x - g.w / 2) < g.goal / 2;
    if (P.y < g.puckR) { if (inGoal && P.y < -g.puckR) return this.scoreRound(this.teamSlots(1), { goal: 1 }); if (!inGoal) { P.y = g.puckR; P.vy = Math.abs(P.vy); } }
    if (P.y > g.h - g.puckR) { if (inGoal && P.y > g.h + g.puckR) return this.scoreRound(this.teamSlots(2), { goal: 2 }); if (!inGoal) { P.y = g.h - g.puckR; P.vy = -Math.abs(P.vy); } }
  }

  /* ---------- Tank Battle ---------- */
  tanksStart() {
    const g = this.cfg.games.tanks, p = {}, spots = [[12, 12], [88, 88], [88, 12], [12, 88]];
    this.slots().forEach((s, i) => { const [x, y] = spots[i]; p[s] = { x, y, a: Math.atan2(50 - y, 50 - x), ix: 0, iy: 0, alive: true, cd: 0 }; });
    return { p, shots: [], sid: 0 };
  }
  tankFire(s, t) {
    const g = this.cfg.games.tanks, q = this.sim.p[s];
    if (!q.alive || t < q.cd || this.sim.shots.filter(b => b.o === s).length >= g.maxShots) return;
    q.cd = t + g.cooldownMs;
    this.sim.shots.push({ id: ++this.sim.sid, o: s, x: q.x + Math.cos(q.a) * (g.tankR + 1.5), y: q.y + Math.sin(q.a) * (g.tankR + 1.5),
      vx: Math.cos(q.a) * g.shotSpeed, vy: Math.sin(q.a) * g.shotSpeed, life: g.shotLife, b: 1 });
    this.bump();
  }
  tankWallHit(x, y, r) {
    const g = this.cfg.games.tanks;
    if (x < r || y < r || x > g.size - r || y > g.size - r) return true;
    return g.walls.some(([wx, wy, ww, wh]) => x > wx - r && x < wx + ww + r && y > wy - r && y < wy + wh + r);
  }
  tanksStep(dt) {
    const g = this.cfg.games.tanks, S = this.sim;
    for (const q of Object.values(S.p)) {
      if (!q.alive) continue;
      const m = Math.hypot(q.ix, q.iy); if (m < .15) continue;
      q.a = Math.atan2(q.iy, q.ix);
      const sp = g.speed * Math.min(1, m) * dt, nx = q.x + Math.cos(q.a) * sp, ny = q.y + Math.sin(q.a) * sp;
      if (!this.tankWallHit(nx, q.y, g.tankR)) q.x = nx;
      if (!this.tankWallHit(q.x, ny, g.tankR)) q.y = ny;
    }
    for (const b of S.shots) {
      b.life -= dt;
      const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
      if (this.tankWallHit(nx, b.y, .6)) { if (b.b-- <= 0) b.life = 0; else b.vx = -b.vx; } else b.x = nx;
      if (this.tankWallHit(b.x, ny, .6)) { if (b.b-- <= 0) b.life = 0; else b.vy = -b.vy; } else b.y = ny;
      for (const [s, q] of Object.entries(S.p)) {
        if (!q.alive || b.life <= 0) continue;
        if (Math.hypot(b.x - q.x, b.y - q.y) < g.tankR + .6) { q.alive = false; b.life = 0; this.event("ko", { slot: +s, by: b.o }); }
      }
    }
    S.shots = S.shots.filter(b => b.life > 0);
    this.lastStanding({ lastTank: true });
  }

  /* ---------- Curve Clash ---------- */
  curveStart() {
    const g = this.cfg.games.curve, p = {}, n = this.players.length, t = this.now();
    const spots = this.spawnRing(n, g.size / 2, g.size / 2, g.size * .3);
    this.slots().forEach((s, i) => { const [x, y, a] = spots[i]; p[s] = { x, y, a: a + Math.PI + (this.random() - .5) * .8, turn: 0, alive: true, gapUntil: 0, nextGap: t + g.graceMs + g.gapEveryMs * (.5 + this.random()), seg: 0 }; });
    const cells = Math.round(g.size / g.cell);
    return { p, grid: new Uint8Array(cells * cells), cells, startedAt: t };
  }
  curveStep(dt) {
    const g = this.cfg.games.curve, S = this.sim, t = this.now(), grace = t - S.startedAt < g.graceMs;
    for (const [sk, q] of Object.entries(S.p)) {
      if (!q.alive) continue;
      const s = +sk;
      q.a += q.turn * g.turnRate * dt;
      const steps = Math.max(1, Math.ceil(g.speed * dt / (g.cell * .8))), stepLen = g.speed * dt / steps;
      if (t >= q.nextGap) { q.gapUntil = t + g.gapMs; q.nextGap = t + g.gapMs + g.gapEveryMs * (.6 + this.random() * .8); q.seg++; }
      const drawing = !grace && t >= q.gapUntil;
      for (let k = 0; k < steps; k++) {
        const ox = q.x, oy = q.y;
        q.x += Math.cos(q.a) * stepLen; q.y += Math.sin(q.a) * stepLen;
        if (q.x < 0 || q.y < 0 || q.x >= g.size || q.y >= g.size) { q.alive = false; this.event("ko", { slot: s, wall: true }); break; }
        const ci = Math.floor(q.y / g.cell) * S.cells + Math.floor(q.x / g.cell), oi = Math.floor(oy / g.cell) * S.cells + Math.floor(ox / g.cell);
        if (ci !== oi && S.grid[ci] && !grace) { q.alive = false; this.event("ko", { slot: s, by: S.grid[ci] }); break; }
        if (drawing && ci !== oi) S.grid[oi] = s;           // mark the cell we left so our own head never hits itself
      }
      q.drawing = drawing;
    }
    this.lastStanding({ lastCurve: true });
  }

  /* ---------- Bumper Sumo ---------- */
  sumoStart() {
    const g = this.cfg.games.sumo, p = {}, n = this.players.length;
    this.spawnRing(n, 0, 0, g.ringR * .55).forEach(([x, y], i) => { p[this.slots()[i]] = { x, y, vx: 0, vy: 0, ix: 0, iy: 0, alive: true }; });
    return { p, ring: g.ringR, startedAt: this.now() };
  }
  sumoStep(dt) {
    const g = this.cfg.games.sumo, S = this.sim, t = this.now(), qs = Object.entries(S.p).filter(([, q]) => q.alive);
    if (t - S.startedAt > g.shrinkAfterMs) S.ring = Math.max(g.minRingR, S.ring - g.shrinkPerS * dt);
    for (const [, q] of qs) {
      q.vx += pClamp(q.ix, -1, 1) * g.accel * dt; q.vy += pClamp(q.iy, -1, 1) * g.accel * dt;
      const sp = Math.hypot(q.vx, q.vy); if (sp > g.maxSpeed) { q.vx *= g.maxSpeed / sp; q.vy *= g.maxSpeed / sp; }
      q.vx *= Math.pow(g.drag, dt * 60); q.vy *= Math.pow(g.drag, dt * 60);
    }
    for (let i = 0; i < qs.length; i++) for (let j = i + 1; j < qs.length; j++) {
      const a = qs[i][1], b = qs[j][1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = 2 * g.r;
      if (d > 0 && d < min) {
        const nx = dx / d, ny = dy / d, push = (min - d) / 2; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rel < 0) { const k = -1.6 * rel / 2; a.vx -= k * nx; a.vy -= k * ny; b.vx += k * nx; b.vy += k * ny; S.bump = (S.bump || 0) + 1; }
      }
    }
    for (const [s, q] of qs) {
      q.x += q.vx * dt; q.y += q.vy * dt;
      if (Math.hypot(q.x, q.y) > S.ring + g.r * .3) { q.alive = false; this.event("ko", { slot: +s, ringOut: true }); }
    }
    this.lastStanding({ lastSumo: true });
  }

  /* ---------- time ---------- */
  /** Call every ~30 ms. Returns true if the state changed. */
  tick() {
    const t = this.now(), before = this.rev, g = this.game && this.cfg.games[this.game];
    if (this.phase === "countdown" && t >= this.deadline) this.nextRound();
    else if (this.phase === "round_end" && t >= this.deadline) this.nextRound();
    else if (this.phase === "wait" && t >= this.deadline) { this.phase = "go"; this.goAt = t; this.deadline = t + g.tooSlowMs; this.event("go", {}); }
    else if (this.phase === "go" && t >= this.deadline) this.scoreRound([], { tooSlow: true });
    else if (this.phase === "pull" && t >= this.deadline) this.scoreRound(this.pos < 0 ? this.teamSlots(1) : this.pos > 0 ? this.teamSlots(2) : [], { timeUp: true, pos: this.pos });
    else if (this.phase === "pick" && t >= this.deadline) this.reveal();
    else if (this.phase === "turn" && t >= this.deadline) this.c4Timeout();
    else if (this.phase === "play" && this.sim) {
      const dt = pClamp((t - this.lastTick) / 1000, 0, 0.05); this.lastTick = t;
      if (dt > 0) { this[this.game + "Step"](dt); if (this.phase === "play") this.bump(); }
    }
    return this.rev !== before;
  }

  /* ---------- output ---------- */
  get turnSlot() { return this.phase === "turn" ? this.turnOrder[this.turn] : null; }
  led() {
    return partyLighting(this).color;
  }
  simView() {
    const S = this.sim; if (!S) return null;
    const P = {}; for (const [s, q] of Object.entries(S.p)) {
      const v = { x: pRound1(q.x), y: pRound1(q.y) };
      if ("alive" in q) v.alive = q.alive;
      if ("a" in q) v.a = Math.round(q.a * 100) / 100;
      if (this.game === "curve") { v.d = q.drawing ? 1 : 0; v.g = q.seg; }
      if (this.game === "hockey") v.team = q.team;
      P[s] = v;
    }
    const out = { p: P };
    if (S.puck) out.puck = { x: pRound1(S.puck.x), y: pRound1(S.puck.y) };
    if (S.shots) out.shots = S.shots.map(b => [b.id, pRound1(b.x), pRound1(b.y), b.o]);
    if (S.ring) out.ring = pRound1(S.ring);
    if (S.hit) out.hit = S.hit; if (S.bump) out.bump = S.bump;
    return out;
  }
  /** The state sent to one player. Hidden RPS picks are never sent before the reveal. */
  snapshot(forId = null) {
    const t = this.now(), me = forId && this.player(forId), g = this.game && this.cfg.games[this.game];
    return {
      t: "state", rev: this.rev, game: this.game, phase: this.phase, round: this.round,
      ...(this.fight ? { fight: this.fight.state() } : {}),
      firstTo: g ? g.firstTo : null, kind: g ? g.kind : null,
      remainingMs: ["countdown", "pull", "pick", "round_end", "turn"].includes(this.phase) ? Math.max(0, Math.round(this.deadline - t)) : null,
      you: me ? me.slot : null, host: this.host() ? this.host().slot : null,
      players: this.players.map(p => ({ slot: p.slot, name: p.name, connected: p.connected, ready: p.ready, score: p.score, team: this.team(p.slot) })),
      pos: this.game === "tug" ? pRound1(this.pos) : null,
      out: this.game === "quickdraw" ? { ...this.out } : null,
      picked: this.game === "rps" ? Object.fromEntries(this.slots().map(s => [s, !!this.picks[s]])) : null,
      myPick: me && this.game === "rps" ? this.picks[me.slot] || null : null,
      board: this.board ? { cols: this.board.cols, rows: this.board.rows, cells: this.board.cells.join("") } : null,
      turnSlot: this.turnSlot, lastDrop: this.lastDrop,
      sim: this.simView(),
      winner: this.winner, winners: this.winners, led: this.led(), lastEvent: this.lastEvent,
      ...(this.playMode ? { playMode: this.playMode } : {}),
      ...(this.outcome ? { outcome: this.outcome } : {}),
    };
  }

  /* ---------- helpers ---------- */
  mustPlayer(id) { const p = this.player(id); if (!p) throw new PartyError("not_joined"); return p; }
  event(kind, data) { this.lastEvent = { seq: ++this.seq, kind, ...data }; this.bump(); }
  bump() { this.rev++; }
}
