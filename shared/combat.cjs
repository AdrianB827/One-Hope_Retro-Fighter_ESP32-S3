// Provisional values and combat adapted from Mina, commit 36e8632.
// Shared by the browser demo and authoritative Node host. Balance awaits Adrian review.
(function(root) {
const CONFIG = {
  // Character select is skipped for the Wednesday demo build.
  matchup: { p1: "jayden", p2: "lysander" },

  // Stats from README roster table. Colors from the RGB/LED column.
  fighters: {
    jayden:   { name: "Jayden Kamikage",  short: "Jayden",   cls: "Hero",      hp: 350, mp: 150, atk: 30, def: 30, arc: 30, spd: 30, color: "#FFFFFF", led: "FFFFFF",
      style: "Balanced all-rounder with light and dark swords", signature: "luminescent-shadow",
      moves: ["crescent-fang", "radiant-light", "mothers-rosaria", "luminescent-shadow"] },
    lysander: { name: "Lysander Goldwyn", short: "Lysander", cls: "Warrior",   hp: 400, mp: 100, atk: 30, def: 50, arc: 20, spd: 10, color: "#F2C94C", led: "FFC000",
      style: "Highest defense, slowest swing, huge claymore", signature: "stormbringer",
      moves: ["tempest-slash", "golden-vow", "lions-roar", "stormbringer"] },
    sophia:   { name: "Sophia Fuyuki",    short: "Sophia",   cls: "Sorceress", hp: 270, mp: 200, atk: 10, def: 20, arc: 50, spd: 30, color: "#8FD3FF", led: "66CCFF",
      style: "Arcana specialist with the biggest MP pool", signature: "shattered-dreams",
      moves: ["glacier", "celestias-respite", "frozen-tomb", "shattered-dreams"] },
    zora:     { name: "Zora Dreamer",     short: "Zora",     cls: "Rogue",     hp: 250, mp: 160, atk: 40, def: 20, arc: 10, spd: 50, color: "#FF5D6C", led: "FF0000",
      style: "Fastest fighter, risky knife play", signature: "vengeance",
      moves: ["devils-kiss", "bloodlust", "backstab", "vengeance"] },
    damon:    { name: "Damon Wolfbane",   short: "Damon",    cls: "Lord",      hp: 230, mp: 90,  atk: 50, def: 10, arc: 40, spd: 30, color: "#B07CFF", led: "8000FF",
      style: "Glass cannon who pays HP for power", signature: "twilight-moon",
      moves: ["revenge-counter", "siphon", "fenrir", "twilight-moon"] },
  },

  // Moves: names, types, scaling and effects come from characters/*.md.
  // power / mp / hp costs are PLACEHOLDERS (marked TBD in the character files).
  moves: {
    // Jayden
    "crescent-fang":      { name: "Crescent Fang",      type: "physical", scale: "ATK", power: 55, mp: 15, fx: "crescent",
                            effect: { kind: "darkness", target: "foe", turns: 3, perTurn: 5 }, text: "Inflicts Darkness: −5 HP per turn for 3 turns (ignores DEF)" },
    "radiant-light":      { name: "Radiant Light",      type: "arcana",   scale: "ARC", power: 60, mp: 20, fx: "radiant",
                            effect: { kind: "atkDown", target: "foe", turns: 2, amount: 10 }, text: "Lowers enemy ATK by 10 for 2 turns" },
    "mothers-rosaria":    { name: "Mother's Rosaria",   type: "utility",  scale: null,  power: 0,  mp: 20, fx: "rosaria",
                            effect: { kind: "regen", target: "self", turns: 3, pct: 5 }, text: "Restores 5% max HP per turn for 3 turns" },
    "luminescent-shadow": { name: "Luminescent Shadow", type: "hybrid",   scale: "ATK+ARC", power: 95, mp: 45, fx: "xslash", signature: true,
                            effect: null, text: "Signature X-slash of light and darkness" },
    // Lysander
    "tempest-slash":      { name: "Tempest Slash",      type: "physical", scale: "ATK", power: 42, mp: 0, fx: "tempest", effect: null, text: "Diagonal wind slash. Free to use" },
    "golden-vow":         { name: "Golden Vow",         type: "arcana",   scale: "ARC", power: 60, mp: 15, fx: "vow", effect: null, text: "Golden lightning from his open hand" },
    "lions-roar":         { name: "Lion's Roar",        type: "utility",  scale: null,  power: 0,  mp: 15, fx: "roar",
                            effect: { kind: "roar", target: "self", turns: 3, atk: 10, def: -10 }, text: "+10 ATK, −10 DEF for 3 turns" },
    "stormbringer":       { name: "Stormbringer",       type: "physical", scale: "ATK", power: 100, mp: 30, hpCost: 25, fx: "storm", signature: true, effect: null, text: "Crimson-lightning slash. Costs HP and MP" },
    // Sophia
    "glacier":            { name: "Glacier",            type: "arcana",   scale: "ARC", power: 58, mp: 18, fx: "glacier", effect: null, text: "Jagged glass erupts from the ground" },
    "celestias-respite":  { name: "Celestia's Respite", type: "physical", scale: "ATK", power: 16, mp: 20, heal: 10, fx: "respite", effect: null, text: "Heal 10% max HP, then a grimoire bonk" },
    "frozen-tomb":        { name: "Frozen Tomb",        type: "utility",  scale: null,  power: 0,  mp: 22, fx: "tomb",
                            effect: { kind: "shield", target: "self", turns: 99, pct: 50 }, text: "Glass shell: 50% less damage until her next turn" },
    "shattered-dreams":   { name: "Shattered Dreams",   type: "arcana",   scale: "ARC", power: 105, mp: 60, fx: "dreams", signature: true, effect: null, text: "Shatters a glass replica of the foe" },
    // Zora
    "devils-kiss":        { name: "Devil's Kiss",       type: "physical", scale: "ATK", power: 44, mp: 8, fx: "kiss", effect: null, text: "Muay Thai roundhouse kick" },
    "bloodlust":          { name: "Bloodlust",          type: "physical", scale: "ATK+SPD", stats: ["atk", "spd"], power: 50, mp: 18, fx: "bloodlust",
                            effect: { kind: "defDown", target: "foe", turns: 2, amount: 10 }, text: "Roll, lunge, slash. Enemy DEF −10 for 2 turns" },
    "backstab":           { name: "Backstab",           type: "physical", scale: "ATK", power: 48, mp: 20, instakill: 0.05, fx: "backstab", effect: null, text: "5% chance to instantly defeat (Blood Moon)" },
    "vengeance":          { name: "Vengeance",          type: "physical", scale: "ATK+LOST HP", power: 55, missingHpBonus: 1.6, mp: 40, fx: "vengeance", signature: true, effect: null, text: "Hits harder the more HP Zora has lost" },
    // Damon
    "revenge-counter":    { name: "Revenge Counter",    type: "physical", scale: "ATK", power: 50, mp: 0, revenge: 0.25, fx: "counter", effect: null, text: "+25% damage if Damon was hit last turn" },
    "siphon":             { name: "Siphon",             type: "drain",    scale: "DRAIN", power: 0, mp: 10, drain: { hp: 18, mp: 25 }, fx: "siphon", effect: null, text: "Claw that steals 18 HP and 25 MP" },
    "fenrir":             { name: "Fenrir",             type: "physical", scale: "ATK", power: 82, mp: 0, hpCost: 25, fx: "fenrir",
                            effect: { kind: "defDown", target: "foe", turns: 2, amount: 10, refresh: true }, text: "Prosthetic blast. Costs HP. Enemy DEF −10" },
    "twilight-moon":      { name: "Twilight Moon",      type: "arcana",   scale: "ARC", power: 112, mp: 0, hpCost: 35, fx: "twilight", signature: true, effect: null, text: "Crescent claw wave. Costs HP" },
    // Nicholas's current dev host (ruleset development-xslash-v1) only knows this move.
    "x-slash":            { name: "X-Slash",            type: "physical", scale: "ATK", power: null, mp: 10, fx: "xslash", effect: null, text: "Dev host fixture: fixed 50 damage" },
  },

  rules: {
    // PLACEHOLDER damage: power × (1 + (attacker stat − defender DEF) / 100). Hybrid uses the average of ATK and ARC.
    statMin: 10,                       // README: ATK cannot drop below 10 (proposed minimum attribute rule)
    opener: "spd",                     // PROPOSAL: higher SPD opens; ties → Player 1
    // PROPOSAL for Adrian — the out-of-MP ultimatum (same rule for both players).
    // When no move is affordable the player must choose fast: WAIT (skip the turn, refill MP) or
    // PAY (a Blood Pact: spend HP for MP and attack right away). If the timer runs out, they wait.
    lowMp: { rest: true, restMp: 35, pactHpPct: 15, pactMp: 40, seconds: 10 },
    // PROPOSAL for Adrian — match pacing, the same for both players (never rigged per player):
    // an easy warm-up, then the moon rises and every hit lands harder, then a sudden-death Eclipse.
    // turnCount counts moves by both players. Set enabled:false to turn it all off.
    pacing: { enabled: true, phases: [
      { from: 0,  key: "warmup",   name: "Warm-up",       mult: 0.85, heal: true,  sub: "Hits deal 15% less while you find your footing" },
      { from: 6,  key: "normal",   name: "Full Moon",     mult: 1.0,  heal: true,  sub: "Normal damage" },
      { from: 12, key: "moonrise", name: "The Moon Rises", mult: 1.25, heal: true, sub: "All damage +25%" },
      { from: 16, key: "lull",     name: "Clouds Pass",   mult: 0.9,  heal: true,  sub: "A breather before the storm: damage −10%" },
      { from: 20, key: "eclipse",  name: "Eclipse",       mult: 1.5,  heal: false, sub: "Sudden death: damage +50%, no healing" },
    ] },
  },

  // Online play: moves the host supports for a given ruleset. Unknown rulesets fall back to the roster above.
  hostRulesets: { "development-xslash-v1": { jayden: ["x-slash"], lysander: ["x-slash"] } },

  // Music in /audio (repo root). Used when this page is served next to it; otherwise silently skipped.
  music: {
    menu:    "../audio/Main Menu Theme - Fantasy Adventure Quest by Alex Morgan.mp3",
    select:  "../audio/Character Select Theme - Cyberpunk Moonlight Sonata by Joth.mp3",
    battle:  "../audio/Battle Theme - Japanese Gaming Boss Battle Music by OpenMindAudio.mp3",
    victory: "../audio/Victory Screen Theme - Video Game Pixel Chiptune Music by Alex Morgan.mp3",
  },
  pollMs: 700,
};


const F = id => CONFIG.fighters[id];
const M = id => CONFIG.moves[id];
function createLocalMatch(p1, p2, { random = Math.random } = {}) {
  const mk = (id, fighterId) => { const f = F(fighterId); return { id, connected: true, fighterId, hp: f.hp, mp: f.mp, effects: {} }; };
  const players = [mk(1, p1), mk(2, p2)];
  const s1 = F(p1).spd, s2 = F(p2).spd;
  const pacing = n => { const P = CONFIG.rules.pacing; if (!P?.enabled) return { key: "normal", name: "", mult: 1, heal: true }; let cur = P.phases[0]; for (const ph of P.phases) if (n >= ph.from) cur = ph; return cur; };
  const state = { phase: "battle", revision: 1, activePlayer: CONFIG.rules.opener === "spd" && s2 > s1 ? 2 : 1, winner: null, lastEvent: null, players, turnCount: 0 };

  const stat = (p, key) => {
    const base = F(p.fighterId)[key]; let v = base;
    if (key === "atk" && p.effects.atkDown) v -= p.effects.atkDown.amount;
    if (key === "def" && p.effects.defDown) v -= p.effects.defDown.amount;
    if (p.effects.roar) v += key === "atk" ? p.effects.roar.atk : key === "def" ? p.effects.roar.def : 0;
    return key === "atk" || key === "def" ? Math.max(CONFIG.rules.statMin, v) : v;
  };
  function damageOf(move, a, d) {
    const def = stat(d, "def");
    const factor = s => 1 + (s - def) / 100;
    const keys = move.stats || ({ arcana: ["arc"], hybrid: ["atk", "arc"] }[move.type]) || ["atk"];
    const k = keys.reduce((sum, key) => sum + factor(stat(a, key)), 0) / keys.length;
    return Math.max(1, Math.round(move.power * k));
  }
  function canUse(p, moveId) {
    if (!F(p.fighterId).moves.includes(moveId)) return "unknown_move";
    const m = M(moveId);
    if (p.mp < m.mp) return "Not enough MP";
    if (m.hpCost && p.hp <= m.hpCost) return "Not enough HP";
    return null;
  }
  // Start-of-turn effects for the player about to act. Returns list of tick events for animation.
  function startTurn() {
    const p = players[state.activePlayer - 1], ticks = [];
    if (p.effects.shield) { delete p.effects.shield; ticks.push({ kind: "shatter", playerId: p.id }); } // Frozen Tomb lasts until her next turn
    if (p.effects.darkness) { const dmg = Math.min(p.hp, p.effects.darkness.perTurn); p.hp -= dmg; ticks.push({ kind: "darkness", playerId: p.id, amount: dmg }); }
    if (p.effects.regen && p.hp > 0 && !pacing(state.turnCount).heal) { ticks.push({ kind: "noheal", playerId: p.id, amount: 0 }); }
    else if (p.effects.regen && p.hp > 0) { const max = F(p.fighterId).hp; const heal = Math.min(max - p.hp, Math.round(max * p.effects.regen.pct / 100)); p.hp += heal; ticks.push({ kind: "regen", playerId: p.id, amount: heal }); }
    if (p.hp <= 0) { state.phase = "finished"; state.winner = 3 - p.id; state.activePlayer = null; }
    return ticks;
  }
  function endTurn(p) {
    for (const [k, e] of Object.entries(p.effects)) { if (e.fresh) { e.fresh = false; continue; } if (--e.turns <= 0) delete p.effects[k]; }
  }
  function act(playerId, moveId) {
    if (state.phase !== "battle") throw Error("not_in_battle");
    if (playerId !== state.activePlayer) throw Error("not_your_turn");
    const a = players[playerId - 1], d = players[2 - playerId];
    const ev = { type: "move", playerId, moveId, damage: 0, mpCost: 0, hpCost: 0, applied: null, blocked: null };
    if (moveId === "rest") { if (F(a.fighterId).moves.some(id => !canUse(a, id))) throw Error("rest_not_needed"); a.wasHit = false; const gain = Math.min(F(a.fighterId).mp - a.mp, CONFIG.rules.lowMp.restMp); a.mp += gain; ev.type = "rest"; ev.mpGain = gain; }
    else {
      const m = M(moveId), why = canUse(a, moveId); if (why) throw Error(why);
      a.mp -= m.mp; ev.mpCost = m.mp; if (m.hpCost) { a.hp -= m.hpCost; ev.hpCost = m.hpCost; }
      const pc = pacing(state.turnCount); ev.mult = pc.mult;
      if (m.heal) { if (pc.heal) { const max = F(a.fighterId).hp; ev.heal = Math.min(max - a.hp, Math.round(max * m.heal / 100)); a.hp += ev.heal; } else ev.noheal = true; }
      if (m.power) {
        let dmg = damageOf(m, a, d) * pc.mult;
        if (m.missingHpBonus) dmg *= 1 + (1 - a.hp / F(a.fighterId).hp) * m.missingHpBonus;
        if (m.revenge && a.wasHit) { dmg *= 1 + m.revenge; ev.revenge = true; }
        if (d.effects.shield) { dmg *= 1 - d.effects.shield.pct / 100; ev.shielded = true; }
        ev.damage = Math.min(d.hp, Math.max(1, Math.round(dmg)));
        if (m.instakill && random() < m.instakill) { ev.instakill = true; ev.damage = d.hp; }
        d.hp -= ev.damage;
      }
      if (m.drain) {
        const hp = Math.min(d.hp, m.drain.hp), take = Math.min(d.mp, m.drain.mp), fa = F(a.fighterId);
        d.hp -= hp; d.mp -= take; ev.damage += hp;
        const gh = pc.heal ? Math.min(fa.hp - a.hp, hp) : 0, gm = Math.min(fa.mp - a.mp, take); a.hp += gh; a.mp += gm;
        ev.drain = { hp: gh, mp: gm };
      }
      d.wasHit = ev.damage > 0;
      a.wasHit = false;
      if (m.effect) {
        const tgt = m.effect.target === "self" ? a : d;
        if (tgt.effects[m.effect.kind] && !m.effect.refresh) ev.blocked = m.effect.kind; // README: no stacking or refreshing while active
        else { tgt.effects[m.effect.kind] = { ...m.effect, fresh: tgt === a }; ev.applied = { kind: m.effect.kind, playerId: tgt.id }; }
      }
    }
    state.lastEvent = ev; state.revision++; state.turnCount++;
    endTurn(a);
    if (d.hp <= 0) { state.phase = "finished"; state.winner = a.id; state.activePlayer = null; }
    else state.activePlayer = d.id;
    return ev;
  }
  function pactCost(p) { return Math.max(1, Math.round(F(p.fighterId).hp * CONFIG.rules.lowMp.pactHpPct / 100)); }
  function pact(playerId) {
    if (state.phase !== "battle" || playerId !== state.activePlayer) throw Error("not_your_turn");
    const a = players[playerId - 1], cost = pactCost(a);
    if (a.hp <= cost) throw Error("Not enough HP for a Blood Pact");
    const gain = Math.min(F(a.fighterId).mp - a.mp, CONFIG.rules.lowMp.pactMp);
    a.hp -= cost; a.mp += gain; state.revision++;
    return { type: "pact", playerId, hpCost: cost, mpGain: gain };
  }
  return { state, act, pact, pactCost, startTurn, canUse, damageOf, pacing: () => pacing(state.turnCount) };
}


const api = { CONFIG, createLocalMatch };
if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.RetroCombat = api;
})(globalThis);
