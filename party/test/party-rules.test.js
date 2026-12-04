// Run: cd party && node --test
// These tests are the contract for every implementation of the party games
// (Node hub, browser same-screen mode, ESP32 C++ port). Port them with the rules.
import test from "node:test";
import assert from "node:assert/strict";
import { PartyRoom, PARTY_CONFIG, partyLighting } from "../party-rules.js";

test("party RGB follows the referee across all eight games and two to four player slots", () => {
  const colors = ["#0000FF", "#FF0000", "#00FF00", "#FFFF00"];
  for (const game of Object.keys(PARTY_CONFIG.games)) {
    for (const count of [2, 3, 4]) {
      const { r, advance } = room();
      for (let n = 1; n <= count; n++) r.join("p" + n, "Player " + n);
      r.pick("p1", game);
      assert.equal(r.led(), "#FF8000");
      for (let n = 1; n <= count; n++) r.ready("p" + n);
      advance(PARTY_CONFIG.countdownMs);
      for (let n = 1; n <= count; n++) {
        const snap = r.snapshot();
        if (game === "connect4") {
          assert.equal(snap.led, colors[snap.turnSlot - 1]);
          snap.players.find(p => p.slot === snap.turnSlot).connected = false;
          assert.equal(partyLighting(snap).color, "#FF8000");
          r.input("p" + snap.turnSlot, { t: "drop", col: n - 1 });
        } else assert.equal(snap.led, "#FF8000");
        assert.deepEqual(partyLighting({ ...snap, phase: "result", winners: [n] }),
          { pattern: "win", color: colors[n - 1] });
      }
    }
  }
});

test("solo and shared outcomes use orange, while competitive losers share the winner's signal", () => {
  const state = { phase: "result", players: [{ slot: 1 }, { slot: 2 }], winners: [2] };
  for (const playMode of ["cooperative", "solo"]) {
    for (const [outcome, pattern] of [["victory", "win"], ["failure", "loss"]]) {
      assert.deepEqual(partyLighting({ ...state, playMode, outcome }), { pattern, color: "#FF8000" });
    }
  }
  assert.deepEqual(partyLighting({ ...state, winners: [1, 2] }), { pattern: "win", color: "#FF8000" });
  assert.deepEqual(partyLighting({ ...state, outcome: "failure" }), { pattern: "win", color: "#FF0000" });
});

function room({ random = () => 0.5 } = {}) {
  const clock = { t: 1000 };
  const r = new PartyRoom({ now: () => clock.t, random });
  const advance = ms => { clock.t += ms; r.tick(); };
  return { r, clock, advance };
}
function startGame(game, opts) {
  const x = room(opts);
  x.r.join("a", "Mina"); x.r.join("b", "Nic");
  x.r.pick("a", game); x.r.ready("a"); x.r.ready("b");
  assert.equal(x.r.phase, "countdown");
  x.advance(PARTY_CONFIG.countdownMs);
  return x;
}

test("lobby: two players, host picks, both ready starts a countdown", () => {
  const { r } = room();
  assert.equal(r.join("a", "Mina"), 1);
  assert.equal(r.join("b", "Nic"), 2);
  assert.throws(() => r.pick("b", "tug"), { code: "host_only" });
  assert.throws(() => r.pick("a", "chess"), { code: "unknown_game" });
  assert.throws(() => r.ready("a"), { code: "no_game" });
  r.pick("a", "tug"); r.ready("a");
  assert.equal(r.phase, "lobby");
  r.ready("b");
  assert.equal(r.phase, "countdown");
  assert.equal(r.snapshot("a").you, 1);
});

test("rejoin with the same id keeps the slot", () => {
  const { r } = room();
  r.join("a"); r.join("b"); r.disconnect("b");
  assert.equal(r.join("b"), 2);
  assert.equal(r.players.find(p => p.id === "b").connected, true);
});

test("leaving mid-game returns to the lobby and keeps the game choice", () => {
  const { r } = startGame("tug");
  r.leave("b");
  assert.equal(r.phase, "lobby");
  assert.equal(r.game, "tug");
});

test("quick draw: tap before GO is a foul, the other player gets the point", () => {
  const { r } = startGame("quickdraw");
  assert.equal(r.phase, "wait");
  assert.equal(r.led(), '#FF8000');
  r.input("a", { t: "tap" });
  assert.equal(r.players[1].score, 1);
  assert.equal(r.lastEvent.kind, "round_won");
  assert.equal(r.lastEvent.foul, 1);
  assert.equal(r.led(), '#FF8000');
});

test("quick draw: first tap after GO wins and reports reaction time", () => {
  const { r, advance } = startGame("quickdraw");
  advance(PARTY_CONFIG.games.quickdraw.waitMaxMs);
  assert.equal(r.phase, "go");
  assert.equal(r.led(), '#FF8000');
  advance(240);
  r.input("b", { t: "tap" });
  assert.equal(r.lastEvent.winner, 2);
  assert.equal(r.lastEvent.ms, 240);
  r.input("a", { t: "tap" }); // late tap is ignored
  assert.equal(r.players[0].score, 0);
});

test("quick draw: nobody taps → round void; first to 3 wins the match", () => {
  const { r, advance } = startGame("quickdraw");
  advance(5000); assert.equal(r.phase, "go");
  advance(PARTY_CONFIG.games.quickdraw.tooSlowMs);
  assert.equal(r.lastEvent.tooSlow, true);
  assert.equal(r.players[0].score + r.players[1].score, 0);
  for (let i = 0; i < 3; i++) {
    advance(PARTY_CONFIG.roundEndMs); advance(5000);
    r.input("a", { t: "tap" });
  }
  assert.equal(r.phase, "result");
  assert.equal(r.winner, 1);
});

test("tug of war: mashing moves the rope; reaching the end wins the round", () => {
  const { r, advance } = startGame("tug");
  const g = PARTY_CONFIG.games.tug;
  assert.equal(r.phase, "pull");
  r.input("b", { t: "mash", n: 5 });
  assert.equal(r.pos, 5 * g.perTap);
  r.input("b", { t: "mash", n: 5 });             // too soon after the last message: ignored
  assert.equal(r.pos, 5 * g.perTap);
  for (let i = 0; i < 100 && r.phase === "pull"; i++) { advance(g.minMsgGapMs); r.input("a", { t: "mash", n: 999 }); }
  assert.equal(r.lastEvent.kind, "round_won");
  assert.equal(r.lastEvent.winner, 1);
});

test("tug of war: taps per message are capped (anti-cheat) and time-up goes to the leader", () => {
  const { r, advance } = startGame("tug");
  const g = PARTY_CONFIG.games.tug;
  r.input("b", { t: "mash", n: 1e9 });
  assert.equal(r.pos, g.maxTapsPerMsg * g.perTap);
  advance(g.roundMs);
  assert.equal(r.lastEvent.timeUp, true);
  assert.equal(r.lastEvent.winner, 2);
});

test("rps: picks stay hidden until both are in; rock beats scissors", () => {
  const { r } = startGame("rps");
  r.input("a", { t: "throw", hand: "rock" });
  const seenByB = r.snapshot("b");
  assert.equal(seenByB.picked[1], true);
  assert.equal(seenByB.myPick, null);
  assert.ok(!JSON.stringify(seenByB).includes("rock"), "Player 2 must never receive Player 1's pick early");
  assert.equal(r.snapshot("a").myPick, "rock");
  r.input("a", { t: "throw", hand: "paper" });   // no changing your pick
  r.input("b", { t: "throw", hand: "scissors" });
  assert.deepEqual(r.lastEvent.hands, { 1: "rock", 2: "scissors" });
  assert.equal(r.lastEvent.winner, 1);
});

test("rps: a tie scores nobody; a missing pick at the deadline loses", () => {
  const { r, advance } = startGame("rps");
  r.input("a", { t: "throw", hand: "paper" }); r.input("b", { t: "throw", hand: "paper" });
  assert.equal(r.lastEvent.winner, 0);
  assert.equal(r.led(), '#FF8000');
  advance(PARTY_CONFIG.roundEndMs);
  r.input("b", { t: "throw", hand: "rock" });
  advance(PARTY_CONFIG.games.rps.pickMs);
  assert.equal(r.lastEvent.winner, 2);
  assert.throws(() => r.input("a", { t: "throw", hand: "lizard" }), { code: "invalid_request" });
});

test("after a match, both ready again starts a rematch of the same game", () => {
  const { r } = startGame("rps");
  r.phase = "result"; r.winner = 1;
  r.ready("a"); r.ready("b");
  assert.equal(r.phase, "countdown");
  assert.equal(r.game, "rps");
});
