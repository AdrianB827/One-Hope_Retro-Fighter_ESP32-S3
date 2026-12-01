# Character #5 - Damon Wolfbane

## Character Overview

- Class: Lord
- RGB Color: Purple
- Playstyle: High-risk, high-damage offensive combat
- Weapons: Greatsword and left prosthetic hand w/ claws
- Hidden Passive: Solar Eclipse
- Version: 1.0

## Base Statistics

| Stat | Value |
|------|-------|
| HP   | 230   |
| MP   | 90    |
| ATK  | 50    |
| DEF  | 10    |
| ARC  | 40    |
| SPD  | 30    |

## Moveset

### 01. Revenge Counter

- Type: Physical
- Scaling: ATK
- Base Damage: TBD
- MP Cost: 0 MP
- Special Effect: Increased damage when attacked
  before executing the move.

**Mechanics:**
- Standard Basic Attack
- Deals standard physical damage under normal
  circumstances.
- Deals additional damage if Damon receives damage
  before executing Revenge Counter in the same round.
- The damage bonus does not activate if Damon
  attacks first.
- The damage bonus does not activate if the
  opponent performs a non-damaging ability.
- Proposed bonus damage: 25%, subject to testing.

**Animation:**

Damon reaches over his shoulder with his right
hand and grasps the hilt of his greatsword.

In one swift motion, he pulls the greatsword from
his back, places his left prosthetic hand on its
grip, and delivers a powerful two-handed downward
slash.

Following the attack, Damon returns the greatsword
to his back and resumes his idle stance.

**Visual Effects:**
- Swift downward sword slash.
- Physical impact effect on the opponent.
- Enhanced impact effect when the counter
  damage bonus activates.

### 02. Siphon

- Type: Resource Absorption
- Base Damage: TBD
- Resource Cost: TBD
- HP Absorption: TBD
- MP Absorption: TBD
- Special Effect: Absorbs HP and MP from the opponent.

**Mechanics:**
- Absorbs a small amount of HP from the opponent.
- Absorbs a greater amount of MP from the opponent.
- Transfers the absorbed resources to Damon.
- Cannot absorb more resources than the opponent
  currently possesses.
- Cannot restore Damon beyond his maximum HP or MP.
- Each successful execution contributes toward
  the activation of Solar Eclipse.
- Absorption amounts should initially use fixed
  values rather than scaling with ATK or ARC.

**Animation:**

Damon raises his left prosthetic hand and positions
it across the right side of his body.

Purple energy gathers around his fingertips before
he delivers a horizontal clawing motion from
right to left.

Purple claw marks appear across the opponent.
Energy then travels from the opponent toward
Damon's prosthetic hand as he absorbs their
HP and MP.

**Visual Effects:**
- Purple energy surrounding the prosthetic hand.
- Horizontal purple claw marks.
- Resource absorption particles.
- Green HP recovery indicator.
- Blue MP recovery indicator.

### 03. Fenrir

- Type: Physical
- Classification: Heavy Offensive Technique
- Scaling: ATK
- Base Damage: TBD
- HP Cost: TBD
- Special Effect: Reduces the opponent's DEF.
- Debuff Duration: 2 turns

**Mechanics:**
- Deals substantial ATK-based damage.
- Consumes HP instead of MP in Damon's base form.
- Reduces the opponent's DEF by 10 after
  applying damage.
- The DEF reduction lasts for the opponent's
  next two turns.
- DEF cannot be reduced below 10 under the
  proposed minimum attribute rule.
- Repeated use refreshes the debuff duration.
- The DEF reduction cannot stack.
- The opponent's DEF returns to its normal
  value after expiration.
- Cannot be activated if its HP cost would
  defeat Damon.
- Resource cost changes during Solar Eclipse.

**Animation:**

Damon clasps his left prosthetic hand with his
right hand as purple energy begins accumulating
inside the prosthetic.

Once the energy is charged, he extends his left
hand forward while continuing to support it
with his right hand.

Damon smirks as a massive explosion of energy
erupts from his prosthetic hand, striking the
opponent.

The intensity of the explosion pushes Damon
backward slightly before he regains his footing
and returns to his idle stance.

**Visual Effects:**
- Purple energy accumulating within the prosthetic.
- Bright energy charging effect.
- Massive purple explosion with a bright core.
- Explosive impact effect on the opponent.
- Brief screen shake.
- Backward recoil movement.
- DEF decrease indicator.

### 04. Twilight Moon

- Type: Arcana
- Classification: Signature Technique
- Scaling: ARC
- Base Damage: TBD
- HP Cost: TBD
- Special Effect: None beyond HP consumption.

**Mechanics:**
- Deals substantial ARC-based damage.
- Consumes HP instead of MP in Damon's base form.
- Intended to be one of Damon's strongest
  offensive abilities.
- Cannot be activated if its HP cost would
  defeat Damon.
- Resource cost changes during Solar Eclipse.

**Animation:**

Damon draws his greatsword with his right hand
and holds it at a downward diagonal angle.

He places the fingers of his left prosthetic
hand against the blade and drags them downward
in a clawing motion, leaving trails of purple
energy across the greatsword.

Dark violet energy envelops the blade as Damon
swings the greatsword upward.

A massive claw-shaped wave of energy erupts
from the blade and travels toward the opponent.

Following the attack, Damon returns his greatsword
to his back and resumes his idle stance.

**Visual Effects:**
- Purple energy trails across the greatsword.
- Dark violet energy surrounding the blade.
- Large crescent-shaped claw wave.
- Magical impact effect on the opponent.
- Brief screen shake upon impact.

**Character Design Guidelines:**
- Damon possesses a left prosthetic hand.
- His greatsword is carried on his back when
  not in use.
- His right hand primarily wields the greatsword.
- His prosthetic hand is utilized for energy
  manipulation and claw attacks.
- His magical effects primarily utilize dark
  purple, violet, black, and white visuals.
- His movements should appear powerful,
  deliberate, confident, and controlled.
- His attacks should convey overwhelming
  offensive strength.

## Sprite Assets

### Base Sprites

- [ ] Idle
- [ ] Hurt

### Revenge Counter

- [ ] Right hand grasping greatsword hilt
- [ ] Two-handed downward greatsword slash

### Siphon

- [ ] Left-hand cross-body claw windup
- [ ] Horizontal left-hand claw strike

### Fenrir

- [ ] Clasped prosthetic charging pose
- [ ] Extended prosthetic firing pose with smirk

### Twilight Moon

- [ ] Downward diagonal greatsword stance
- [ ] Left-hand blade-clawing pose
- [ ] Upward greatsword slash

### Transfusion

- Reuses Siphon's existing sprites.
- Applies awakened shadow and modified effects.

## Visual Effects Assets

### Base Moveset

- [ ] Downward sword slash
- [ ] Enhanced counter impact
- [ ] Purple prosthetic energy
- [ ] Horizontal purple claw marks
- [ ] HP absorption particles
- [ ] MP absorption particles
- [ ] Prosthetic charging effect
- [ ] Purple explosion
- [ ] Explosive impact effect
- [ ] Greatsword energy trails
- [ ] Dark violet blade aura
- [ ] Crescent-shaped claw wave
- [ ] Magical impact effect

## Animation Guidelines

- Damon remains primarily within his battle zone
  when performing attacks.
- Use limited sprite frames and programmatic
  effects to create unique attack animations.
- Maintain consistent placement of Damon's left
  prosthetic hand and greatsword.
- Revenge Counter should be executed quickly
  compared to his heavier offensive abilities.
- Fenrir's backward recoil should be handled
  through programmatic sprite movement.
- Screen shake, energy trails, glowing effects,
  and recoil should be handled programmatically
  where possible.

## Balancing Notes

- Damon possesses the highest ATK and the
  second-highest ARC in the character roster.
- His primary weaknesses are extremely low DEF,
  limited HP, and limited MP.
- Revenge Counter serves as his reliable
  MP-consuming physical attack.
- Its counter mechanic rewards Damon for
  surviving an opponent's attack.
- Siphon provides limited sustainability while
  contributing toward Solar Eclipse.
- Siphon's HP absorption should not eliminate
  Damon's intended vulnerability.
- Siphon's MP absorption should not excessively
  restrict the opponent's available abilities.
- Fenrir provides powerful physical damage
  alongside temporary defense reduction.
- Twilight Moon provides powerful magical damage.
- Fenrir and Twilight Moon should require
  meaningful HP sacrifices in his base form.
- Damon's playstyle should reward calculated
  aggression and resource management.


