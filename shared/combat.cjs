// Provisional values and combat adapted from Mina, commit 36e8632.
// Shared by the browser demo and authoritative Node host. Balance awaits Adrian review.
(function(root) {
const CONFIG = {
  // Character select is skipped for the Wednesday demo build.
  matchup: { p1: "jayden", p2: "lysander" },

  // Stats from README roster table. Colors from the RGB/LED column.
  fighters: {
    jayden:   { name: "Jayden Kamikage",  short: "Jayden",   cls: "Hero",      hp: 340, mp: 150, atk: 30, def: 30, arc: 30, spd: 30, color: "#FFFFFF", led: "FFFFFF",
      style: "Balanced all-rounder with light and dark swords", signature: "luminescent-shadow",
      moves: ["crescent-fang", "radiant-light", "mothers-rosaria", "luminescent-shadow"] },
    lysander: { name: "Lysander Goldwyn", short: "Lysander", cls: "Warrior",   hp: 360, mp: 100, atk: 30, def: 45, arc: 20, spd: 10, color: "#F2C94C", led: "FFD700",
      style: "Highest defense, slowest swing, huge claymore", signature: "stormbringer",
      moves: ["tempest-slash", "golden-vow", "lions-roar", "stormbringer"] },
    sophia:   { name: "Sophia Fuyuki",    short: "Sophia",   cls: "Sorceress", hp: 280, mp: 200, atk: 10, def: 20, arc: 50, spd: 30, color: "#8FD3FF", led: "87CEFA",
      style: "Arcana specialist with the biggest MP pool", signature: "shattered-dreams",
      moves: ["glacier", "celestias-respite", "frozen-tomb", "shattered-dreams"] },
    zora:     { name: "Zora Dreamer",     short: "Zora",     cls: "Rogue",     hp: 280, mp: 160, atk: 40, def: 20, arc: 10, spd: 50, color: "#FF5D6C", led: "FF0000",
      style: "Fastest fighter, risky knife play", signature: "vengeance",
      moves: ["devils-kiss", "bloodlust", "backstab", "vengeance"] },
    damon:    { name: "Damon Wolfbane",   short: "Damon",    cls: "Lord",      hp: 250, mp: 90,  atk: 50, def: 20, arc: 40, spd: 30, color: "#B07CFF", led: "8000FF",
      style: "Glass cannon who pays HP for power", signature: "twilight-moon",
      moves: ["revenge-counter", "siphon", "fenrir", "twilight-moon"] },
  },

  // Moves: names, types, scaling and effects come from characters/*.md.
  // power / mp / hp costs are PLACEHOLDERS (marked TBD in the character files).
  moves: {
    // Jayden
    "crescent-fang":      { name: "Crescent Fang",      type: "physical", scale: "ATK", power: 35, mp: 0, fx: "crescent",
                            effect: null, text: "A quick, low-power sword strike" },
    "radiant-light":      { name: "Radiant Light",      type: "arcana",   scale: "ARC", power: 50, mp: 20, fx: "radiant",
                            effect: { kind: "atkDown", target: "foe", turns: 1, amount: 10 }, text: "Lowers enemy ATK by 10 for 1 turn" },
    "mothers-rosaria":    { name: "Mother's Rosaria",   type: "utility",  scale: null,  power: 0,  mp: 20, fx: "rosaria",
                            effect: { kind: "regen", target: "self", turns: 2, amount: 20 }, text: "Heal 20 HP now and on your next two turns" },
    "luminescent-shadow": { name: "Luminescent Shadow", type: "hybrid",   scale: "ATK+ARC", power: 85, mp: 55, fx: "xslash", signature: true,
                            effect: { kind: "darkness", target: "foe", turns: 2, perTurn: 5 }, text: "Inflicts Darkness: −5 HP per turn for 2 turns (ignores DEF)" },
    // Lysander
    "tempest-slash":      { name: "Tempest Slash",      type: "physical", scale: "ATK", power: 30, mp: 0, fx: "tempest", effect: null, text: "Diagonal wind slash. Free to use" },
    "golden-vow":         { name: "Golden Vow",         type: "arcana",   scale: "ARC", power: 60, mp: 20, fx: "vow", effect: null, text: "Golden lightning from his open hand" },
    "lions-roar":         { name: "Lion's Roar",        type: "utility",  scale: null,  power: 0,  mp: 15, fx: "roar",
                            effect: { kind: "roar", target: "self", turns: 3, atk: 15, arc: 10, stormBonus: 0.40 }, text: "+15 ATK, +10 ARC and +40% Stormbringer damage for 3 turns" },
    "stormbringer":       { name: "Stormbringer",       type: "physical", scale: "ATK", power: 85, mp: 30, hpCost: 35, fx: "storm", signature: true, effect: null, text: "Deals 40% more damage during Lion’s Roar. Costs HP and MP" },
    // Sophia
    "glacier":            { name: "Glacier",            type: "arcana",   scale: "ARC", power: 35, mp: 0, fx: "glacier", effect: null, text: "Jagged glass erupts from the ground" },
    "celestias-respite":  { name: "Celestia's Respite", type: "physical", scale: "ATK", power: 18, mp: 20, heal: 30, fx: "respite", effect: null, text: "Heal 30 HP, then a grimoire bonk" },
    "frozen-tomb":        { name: "Frozen Tomb",        type: "utility",  scale: null,  power: 0,  mp: 20, fx: "tomb",
                            effect: { kind: "shield", target: "self", hits: 2, pct: 50 }, text: "Glass shell: the next two direct hits each deal 50% less damage" },
    "shattered-dreams":   { name: "Shattered Dreams",   type: "arcana",   scale: "ARC", power: 95, mp: 60, fx: "dreams", signature: true, effect: null, text: "Shatters a glass replica of the foe" },
    // Zora
    "devils-kiss":        { name: "Devil's Kiss",       type: "physical", scale: "ATK", power: 35, mp: 0, fx: "kiss", effect: null, text: "Muay Thai roundhouse kick" },
    "bloodlust":          { name: "Bloodlust",          type: "physical", scale: "ATK+SPD", stats: ["atk", "spd"], power: 50, mp: 18, fx: "bloodlust",
                            effect: { kind: "defDown", target: "foe", turns: 2, amount: 10 }, text: "Roll, lunge, slash. Enemy DEF −10 through your next 2 actions" },
    "backstab":           { name: "Backstab",           type: "physical", scale: "ATK", power: 48, mp: 20, instakill: 0.05, fx: "backstab", effect: null, text: "5% chance to instantly defeat (Blood Moon)" },
    "vengeance":          { name: "Vengeance",          type: "physical", scale: "ATK+LOST HP", power: 55, missingHpBonus: 1.6, mp: 40, fx: "vengeance", signature: true, effect: null, text: "Hits harder the more HP Zora has lost" },
    // Damon
    "revenge-counter":    { name: "Revenge Counter",    type: "physical", scale: "ATK", power: 35, mp: 0, revenge: 0.25, fx: "counter", effect: null, text: "+25% damage if Damon was hit last turn" },
    "siphon":             { name: "Siphon",             type: "drain",    scale: "DRAIN", power: 0, mp: 10, drain: { hp: 25, mp: 15 }, fx: "siphon", effect: null, text: "Claw that steals 25 HP and 15 MP" },
    "fenrir":             { name: "Fenrir",             type: "physical", scale: "ATK", power: 83, mp: 20, hpCost: 5, fx: "fenrir",
                            effect: { kind: "defDown", target: "foe", turns: 2, amount: 10 }, text: "Prosthetic blast. Costs HP. Enemy DEF −10" },
    "twilight-moon":      { name: "Twilight Moon",      type: "arcana",   scale: "ARC", power: 112, mp: 20, hpCost: 20, fx: "twilight", signature: true, effect: null, text: "Crescent claw wave. Costs HP" },
    // Nicholas's current dev host (ruleset development-xslash-v1) only knows this move.
    "x-slash":            { name: "X-Slash",            type: "physical", scale: "ATK", power: null, mp: 10, fx: "xslash", effect: null, text: "Dev host fixture: fixed 50 damage" },
  },

  rules: {
    // PLACEHOLDER damage: power × (1 + (attacker stat − defender DEF) / 100). Hybrid uses the average of ATK and ARC.
    statMin: 10,                       // README: ATK cannot drop below 10 (proposed minimum attribute rule)
    opener: "spd",                     // PROPOSAL: higher SPD opens; equal speeds use the series tie opener
    lowMp: { restMp: 35 },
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
function moveUnavailable(p, m) {
  if (m.signature && p.signatureLocked) return "Use another move first";
  if (m.effect?.kind === "regen" && p.effects?.regen) return "Regeneration already active";
  if (m.effect?.kind === "roar" && p.effects?.roar) return "Roar already active";
  if (m.effect?.kind === "shield" && p.effects?.shield) return "Shell already active";
  if (p.mp < m.mp) return "Not enough MP";
  if (m.hpCost && p.hp <= m.hpCost) return "Not enough HP";
  return null;
}

function createLocalMatch(p1, p2, { random = Math.random, tieOpener } = {}) {
  const mk = (id, fighterId) => { const f = F(fighterId); return { id, connected: true, fighterId, hp: f.hp, mp: f.mp, effects: {} }; };
  const players = [mk(1, p1), mk(2, p2)];
  const s1 = F(p1).spd, s2 = F(p2).spd;
  const state = { phase: "battle", revision: 1, activePlayer: s1 === s2 ? (tieOpener ?? (random() < 0.5 ? 2 : 1)) : s2 > s1 ? 2 : 1, winner: null, lastEvent: null, players, turnCount: 0 };

  const stat = (p, key) => {
    const base = F(p.fighterId)[key]; let v = base;
    if (key === "atk" && p.effects.atkDown) v -= p.effects.atkDown.amount;
    if (key === "def" && p.effects.defDown) v -= p.effects.defDown.amount;
    if (p.effects.roar) v += p.effects.roar[key] ?? 0;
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
    return moveUnavailable(p, m);
  }
  // Start-of-turn effects for the player about to act. Returns list of tick events for animation.
  function startTurn() {
    const p = players[state.activePlayer - 1], ticks = [];
    if (p.effects.darkness) { const dmg = Math.min(p.hp, p.effects.darkness.perTurn); p.hp -= dmg; ticks.push({ kind: "darkness", playerId: p.id, amount: dmg }); }
    if (p.effects.regen && p.hp > 0) { const max = F(p.fighterId).hp; const heal = Math.min(max - p.hp, p.effects.regen.amount); p.hp += heal; ticks.push({ kind: "regen", playerId: p.id, amount: heal }); }
    if (p.hp <= 0) { state.phase = "finished"; state.winner = 3 - p.id; state.activePlayer = null; }
    return ticks;
  }
  function endTurn(p) {
    for (const [k, e] of Object.entries(p.effects)) { if (k === "shield" || e.target === "foe") continue; if (e.fresh) { e.fresh = false; continue; } if (--e.turns <= 0) delete p.effects[k]; }
  }
  function act(playerId, moveId) {
    if (state.phase !== "battle") throw Error("not_in_battle");
    if (playerId !== state.activePlayer) throw Error("not_your_turn");
    const a = players[playerId - 1], d = players[2 - playerId];
    // Only debuffs present before this action spend a turn, after damage resolves.
    const priorDebuffs = Object.entries(d.effects).filter(([, effect]) => effect.target === "foe");
    const ev = { type: "move", playerId, moveId, damage: 0, mpCost: 0, hpCost: 0, applied: null, blocked: null };
    if (moveId === "rest") { if (F(a.fighterId).moves.some(id => !canUse(a, id))) throw Error("rest_not_needed"); a.wasHit = false; const gain = Math.min(F(a.fighterId).mp - a.mp, CONFIG.rules.lowMp.restMp); a.mp += gain; ev.type = "rest"; ev.mpGain = gain; }
    else {
      const m = M(moveId), why = canUse(a, moveId); if (why) throw Error(why);
      a.mp -= m.mp; ev.mpCost = m.mp; if (m.hpCost) { a.hp -= m.hpCost; ev.hpCost = m.hpCost; }
      if (m.heal) { const max = F(a.fighterId).hp; ev.heal = Math.min(max - a.hp, m.heal); a.hp += ev.heal; }
      const shield = d.effects.shield;
      function shieldDamage(amount) {
        if (!shield) return amount;
        ev.shielded = true;
        ev.shieldPct = shield.pct;
        return Math.round(amount * (1 - shield.pct / 100));
      }
      if (m.power) {
        let dmg = damageOf(m, a, d);
        if (m.missingHpBonus) dmg *= 1 + (1 - a.hp / F(a.fighterId).hp) * m.missingHpBonus;
        if (m.revenge && a.wasHit) { dmg *= 1 + m.revenge; ev.revenge = true; }
        if (moveId === "stormbringer" && a.effects.roar) dmg *= 1 + (a.effects.roar.stormBonus ?? 0);
        dmg = shieldDamage(dmg);
        ev.damage = Math.min(d.hp, Math.max(1, Math.round(dmg)));
        if (m.instakill && random() < m.instakill) { ev.instakill = true; ev.damage = d.hp; }
        d.hp -= ev.damage;
      }
      if (m.drain) {
        const hp = Math.min(d.hp, shieldDamage(m.drain.hp)), take = Math.min(d.mp, m.drain.mp), fa = F(a.fighterId);
        d.hp -= hp; d.mp -= take; ev.damage += hp;
        const gh = Math.min(fa.hp - a.hp, hp), gm = Math.min(fa.mp - a.mp, take); a.hp += gh; a.mp += gm;
        ev.drain = { hp: gh, mp: gm };
      }
      if (ev.shielded && --shield.hits === 0) { delete d.effects.shield; ev.shattered = true; }
      d.wasHit = ev.damage > 0;
      a.wasHit = false;
      if (m.effect) {
        const tgt = m.effect.target === "self" ? a : d;
        if (tgt.effects[m.effect.kind] && !m.effect.refresh) ev.blocked = m.effect.kind; // README: no stacking or refreshing while active
        else { tgt.effects[m.effect.kind] = { ...m.effect, fresh: tgt === a }; if (m.effect.kind === "regen") { ev.heal = Math.min(F(a.fighterId).hp - a.hp, m.effect.amount); a.hp += ev.heal; } ev.applied = { kind: m.effect.kind, playerId: tgt.id }; }
      }
    }
    a.signatureLocked = Boolean(M(moveId)?.signature);
    state.lastEvent = ev; state.revision++; state.turnCount++;
    for (const [kind, effect] of priorDebuffs) {
      if (--effect.turns === 0) delete d.effects[kind];
    }
    endTurn(a);
    if (d.hp <= 0) { state.phase = "finished"; state.winner = a.id; state.activePlayer = null; }
    else state.activePlayer = d.id;
    return ev;
  }
  return { state, act, startTurn, canUse, damageOf };
}


const api = { CONFIG, createLocalMatch, moveUnavailable };
if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.RetroCombat = api;
})(globalThis);
