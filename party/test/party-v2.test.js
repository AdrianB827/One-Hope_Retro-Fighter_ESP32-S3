// 2–4 player rules and the five phone games added in v2.
import test from "node:test";
import assert from "node:assert/strict";
import { PartyRoom, PARTY_CONFIG } from "../party-rules.js";

const IDS = ["a", "b", "c", "d", "e"];
function start(game, n, { random = () => 0.5 } = {}) {
  const clock = { t: 1000 };
  const r = new PartyRoom({ now: () => clock.t, random });
  for (let i = 0; i < n; i++) r.join(IDS[i], IDS[i].toUpperCase());
  r.pick("a", game); for (let i = 0; i < n; i++) r.ready(IDS[i]);
  assert.equal(r.phase, "countdown");
  const step = (ms, every = 30) => { for (let k = 0; k < ms; k += every) { clock.t += Math.min(every, ms - k); r.tick(); } };
  step(PARTY_CONFIG.countdownMs);
  return { r, clock, step };
}

test("up to 4 players join; the 5th is refused; slots refill after a leave", () => {
  const r = new PartyRoom({ now: () => 0 });
  assert.deepEqual(["a", "b", "c", "d"].map(id => r.join(id)), [1, 2, 3, 4]);
  assert.throws(() => r.join("e"), { code: "room_full" });
  r.leave("b"); assert.equal(r.join("e"), 2);
  assert.throws(() => r.pick("c", "tug"), { code: "host_only" });
});

test("a game only starts when every player is ready (3 players)", () => {
  const r = new PartyRoom({ now: () => 0 });
  r.join("a"); r.join("b"); r.join("c"); r.pick("a", "rps");
  r.ready("a"); r.ready("b"); assert.equal(r.phase, "lobby");
  r.ready("c"); assert.equal(r.phase, "countdown");
  assert.throws(() => r.join("d"), { code: "game_running" });
});

test("quick draw, 4 players: early tappers sit out; first valid tap scores", () => {
  const { r, step } = start("quickdraw", 4, { random: () => 0 });
  r.input("b", { t: "tap" }); r.input("c", { t: "tap" });
  assert.deepEqual(r.snapshot().out, { 2: true, 3: true });
  step(PARTY_CONFIG.games.quickdraw.waitMinMs);
  assert.equal(r.phase, "go");
  r.input("b", { t: "tap" });              // still out: ignored
  r.input("d", { t: "tap" });
  assert.equal(r.lastEvent.kind, "round_won"); assert.equal(r.lastEvent.winner, 4);
});

test("quick draw, 3 players: if two foul, the last one scores", () => {
  const { r } = start("quickdraw", 3);
  r.input("a", { t: "tap" }); r.input("c", { t: "tap" });
  assert.equal(r.lastEvent.winner, 2);
});

test("tug, 3 players: odd team (2 people) splits its pull so 2v1 is fair; whole team scores", () => {
  const { r, clock } = start("tug", 3);
  r.input("a", { t: "mash", n: 10 }); clock.t += 100; r.input("c", { t: "mash", n: 10 });
  assert.equal(r.pos, -22);                 // 2 × 10 taps × 2.2 / 2 people
  r.input("b", { t: "mash", n: 10 });
  assert.equal(r.pos, 0);                   // the solo player pulls at full strength
  for (let i = 0; i < 20; i++) { clock.t += 100; r.input("a", { t: "mash", n: 12 }); r.input("c", { t: "mash", n: 12 }); if (r.phase !== "pull") break; }
  assert.deepEqual(r.lastEvent.winners, [1, 3]);
  assert.deepEqual(r.players.map(p => p.score), [1, 0, 1]);
});

test("rps, 4 players: everyone with the winning hand scores; 3 different hands is a tie", () => {
  const { r, step } = start("rps", 4);
  r.input("a", { t: "throw", hand: "rock" }); r.input("b", { t: "throw", hand: "rock" });
  r.input("c", { t: "throw", hand: "scissors" });
  assert.equal(r.snapshot("d").myPick, null);
  assert.ok(!JSON.stringify(r.snapshot("d")).includes("scissors"));   // hidden until reveal
  r.input("d", { t: "throw", hand: "scissors" });
  assert.deepEqual(r.lastEvent.winners, [1, 2]);
  step(PARTY_CONFIG.roundEndMs);
  for (const [id, h] of [["a", "rock"], ["b", "paper"], ["c", "scissors"], ["d", "rock"]]) r.input(id, { t: "throw", hand: h });
  assert.deepEqual(r.lastEvent.winners, []);
});

test("connect four: turns rotate, wrong-turn drops are ignored, four in a row wins", () => {
  const { r } = start("connect4", 2);
  assert.equal(r.phase, "turn"); assert.equal(r.snapshot().turnSlot, 1);
  r.input("b", { t: "drop", col: 0 });                     // not b's turn
  assert.throws(() => r.input("a", { t: "drop", col: 99 }), { code: "invalid_request" });
  assert.equal(r.board.cells.filter(Boolean).length, 0);
  for (let i = 0; i < 3; i++) { r.input("a", { t: "drop", col: 0 }); r.input("b", { t: "drop", col: 1 }); }
  r.input("a", { t: "drop", col: 0 });
  assert.equal(r.lastEvent.kind, "round_won"); assert.equal(r.lastEvent.winner, 1); assert.equal(r.lastEvent.line.length, 4);
});

test("connect four, 4 players: bigger board; timeouts drop for you", () => {
  const { r, step } = start("connect4", 4);
  assert.equal(r.board.cols, 9); assert.equal(r.board.rows, 7);
  step(PARTY_CONFIG.games.connect4.turnMs + 30);
  assert.equal(r.board.cells.filter(Boolean).length, 1); assert.equal(r.snapshot().turnSlot, 2);
});

test("air hockey: a puck into the top goal scores for the bottom team (2v2)", () => {
  const { r, step } = start("hockey", 4);
  assert.equal(r.phase, "play"); assert.equal(r.sim.p[1].team, 1); assert.equal(r.sim.p[2].team, 2);
  r.input("a", { t: "move", x: 0, y: 0 });                 // paddles out of the way
  for (const id of ["b", "c", "d"]) r.input(id, { t: "move", x: id === "b" ? 0 : 1, y: 0 });
  step(700);
  r.sim.puck = { x: 50, y: 30, vx: 0, vy: -150 }; r.sim.p[2].x = 5; r.sim.p[4].x = 95;
  step(600);
  assert.equal(r.lastEvent.kind, "round_won"); assert.deepEqual(r.lastEvent.winners, [1, 3]);
});

test("tanks: a shot knocks out a tank; last tank standing wins", () => {
  const { r, step } = start("tanks", 2);
  const A = r.sim.p[1], B = r.sim.p[2];
  A.x = 10; A.y = 50; A.a = 0; B.x = 25; B.y = 50;
  r.input("a", { t: "fire" });
  step(400);
  assert.equal(B.alive, false); assert.equal(r.lastEvent.kind, "round_won"); assert.equal(r.lastEvent.winner, 1);
});

test("tanks: fire cooldown and max shots", () => {
  const { r, clock } = start("tanks", 3);
  r.input("a", { t: "fire" }); r.input("a", { t: "fire" });
  assert.equal(r.sim.shots.length, 1);
  clock.t += 600; r.input("a", { t: "fire" }); assert.equal(r.sim.shots.length, 2);
});

test("curve: driving into a wall knocks you out; 4 players, last one alive wins", () => {
  const { r, step } = start("curve", 4);
  for (const s of [1, 2, 3]) { r.sim.p[s].a = Math.atan2(-1, 0); r.sim.p[s].y = 3; }   // straight into the top wall
  r.sim.p[4].a = Math.atan2(1, 0); r.sim.p[4].y = 20;
  step(600);
  assert.equal(r.lastEvent.kind, "round_won"); assert.equal(r.lastEvent.winner, 4);
});

test("curve: trails kill after the grace period, turning works", () => {
  const { r, step } = start("curve", 2);
  r.input("a", { t: "turn", dir: 1 }); assert.equal(r.sim.p[1].turn, 1);
  r.input("a", { t: "turn", dir: 0 });
  step(PARTY_CONFIG.games.curve.graceMs + 100);
  // place player 2 just behind player 1's fresh trail, heading into it
  const A = r.sim.p[1], B = r.sim.p[2]; A.nextGap = Infinity; B.nextGap = Infinity;
  step(400);
  const tx = A.x - Math.cos(A.a) * 2, ty = A.y - Math.sin(A.a) * 2;
  B.x = tx + Math.cos(A.a + Math.PI / 2) * 3; B.y = ty + Math.sin(A.a + Math.PI / 2) * 3; B.a = A.a - Math.PI / 2;
  step(400);
  assert.equal(B.alive, false); assert.equal(r.lastEvent.winner, 1);
});

test("sumo: falling off the ring knocks you out; the ring shrinks over time", () => {
  const { r, step } = start("sumo", 3);
  const ring0 = r.sim.ring;
  r.sim.p[2].x = 60; r.sim.p[3].x = -60;
  step(60);
  assert.equal(r.lastEvent.kind, "round_won"); assert.equal(r.lastEvent.winner, 1);
  step(PARTY_CONFIG.roundEndMs + 30);
  step(PARTY_CONFIG.games.sumo.shrinkAfterMs + 2000, 50);
  if (r.phase === "play") assert.ok(r.sim.ring < ring0);
});

test("realtime snapshots are compact and never include internals", () => {
  const { r, step } = start("curve", 4);
  step(500);
  const s = r.snapshot("a"), json = JSON.stringify(s);
  assert.ok(!("grid" in s.sim)); assert.ok(json.length < 1500, `snapshot ${json.length} bytes`);
  assert.equal(Object.keys(s.sim.p).length, 4);
});

test("match ends at firstTo and a team can win together", () => {
  const { r } = start("tug", 4);
  for (let round = 0; round < 2; round++) {
    for (let i = 0; i < 40 && r.phase === "pull"; i++) { r.clock = 0; r.now = (() => { let t = r.now(); return () => (t += 100); })(); r.input("a", { t: "mash", n: 12 }); r.input("c", { t: "mash", n: 12 }); }
    if (r.phase === "round_end") { const t0 = r.now(); r.now = () => t0 + PARTY_CONFIG.roundEndMs + 1; r.tick(); }
  }
  assert.equal(r.phase, "result"); assert.deepEqual(r.winners, [1, 3]);
});
