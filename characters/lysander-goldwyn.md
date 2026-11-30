# Character #2 - Lysander Goldwyn

## Character Overview

- Class: Warrior
- RGB Color: Gold
- Playstyle: High durability and strong physical combat
- Weapon: Claymore
- Version: 1.0

## Base Statistics

| Stat | Value |
|------|-------|
| HP   | 400   |
| MP   | 100   |
| ATK  | 30    |
| DEF  | 50    |
| ARC  | 20    |
| SPD  | 10    |

## Moveset

### 01. Tempest Slash

- Type: Physical
- Scaling: ATK
- Base Damage: TBD
- MP Cost: TBD
- Special Effect: None

**Animation:**

Lysander grips his claymore with both hands as wind
channels around the blade. He then delivers a
powerful diagonal slash, releasing a gust of wind
toward his opponent.

**Visual Effects:**
- Wind particles surrounding the claymore.
- Diagonal wind slash.
- Impact effect on the opponent.

### 02. Golden Vow

- Type: Arcana
- Scaling: ARC
- Base Damage: TBD
- MP Cost: TBD
- Special Effect: None

**Animation:**

A golden aura surrounds Lysander's body. With an
arrogant smirk, he extends his left hand and releases
a bolt of yellow lightning toward his opponent.

**Visual Effects:**
- Golden aura surrounding Lysander.
- Yellow lightning emitted from his left hand.
- Electrical impact effect on the opponent.

### 03. Lion's Roar

- Type: Utility
- Classification: Offensive Stance
- Base Damage: None
- MP Cost: TBD
- Special Effect: Increases ATK by 10 and decreases DEF by 10.
- Duration: 3 turns

**Mechanics:**
- ATK increases from 30 to 40.
- DEF decreases from 50 to 40.
- Both effects last for Lysander's next three turns.
- The activation turn does not count toward the duration.
- Repeated use refreshes the duration.
- The stat modifications cannot stack.
- Both ATK and DEF return to their original values
  after expiration.

**Animation:**

Lysander beats his chest three times with his fist.
Each strike releases a pulse of golden energy.

Following the third strike, his ATK increases
while his DEF decreases.

**Visual Effects:**
- Three golden energy pulses.
- Golden aura surrounding Lysander.
- ATK increase indicator.
- DEF decrease indicator.

### 04. Stormbringer

- Type: Physical
- Classification: Signature Technique
- Scaling: ATK
- Base Damage: TBD
- HP Cost: TBD
- MP Cost: TBD
- Special Effect: Consumes both HP and MP.

**Mechanics:**
- Consumes HP and MP upon activation.
- Cannot be activated with insufficient MP.
- Cannot be activated if the HP cost would defeat Lysander.
- Benefits from the ATK increase provided by Lion's Roar.
- Intended to be Lysander's strongest offensive ability.

**Animation:**

Lysander raises his claymore toward the heavens
with both hands. A bolt of crimson lightning
descends from the sky and strikes the blade,
enveloping it in red electricity.

Lysander then delivers a devastating downward
slash, releasing the accumulated electrical energy
toward his opponent.

**Visual Effects:**
- Crimson lightning descending from above.
- Red electricity surrounding the claymore.
- Powerful downward slash effect.
- Crimson electrical impact on the opponent.
- Brief screen shake upon impact.

## Character Design

TBD

## Sprite Assets

### Base Sprites

- [ ] Idle
- [ ] Hurt

### Tempest Slash

- [ ] Two-handed claymore windup
- [ ] Diagonal claymore slash

### Golden Vow

- [ ] Left-hand casting pose with arrogant smirk

### Lion's Roar

- [ ] Chest-beating windup
- [ ] Chest-beating strike

### Stormbringer

- [ ] Raised claymore
- [ ] Downward claymore strike

## Visual Effects Assets

- [ ] Wind particles
- [ ] Diagonal wind slash
- [ ] Golden aura
- [ ] Golden energy pulse
- [ ] Yellow lightning
- [ ] Crimson lightning
- [ ] Electrical impact
- [ ] Crimson slash effect

## Animation Guidelines

- Lysander remains primarily within his battle zone
  when performing attacks.
- Use limited sprite frames and programmatic effects
  to create unique attack animations.
- Reuse the chest-beating animation three times
  during Lion's Roar.
- Yellow and crimson lightning may reuse the same
  underlying effect assets with different color filters.
- Golden aura effects may be reused between Golden
  Vow and Lion's Roar.
- Screen shake, energy pulses, color changes, and
  impact effects should be handled programmatically
  where possible.

## Balancing Notes

- Lysander possesses the highest HP and DEF in
  the character roster.
- His primary weaknesses are low SPD and limited MP.
- Tempest Slash should serve as his reliable,
  relatively inexpensive physical attack.
- Golden Vow must remain a viable offensive option
  despite his relatively low ARC statistic.
- Lion's Roar should reward preparation without
  making his offensive capabilities excessive.
- Stormbringer's HP and MP costs should prevent
  repeated use of his strongest attack.
- Monitor the synergy between Lion's Roar and
  Stormbringer during beta testing.
- All numerical damage values, resource costs,
  and balancing adjustments remain subject to
  beta testing.

