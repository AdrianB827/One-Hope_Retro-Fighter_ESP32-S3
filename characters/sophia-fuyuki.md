# Character #3 - Sophia Fuyuki

## Character Overview

- Class: Sorceress
- RGB Color: Light Blue
- Playstyle: Technical magical combat and resource management
- Weapon: Grimoire
- Dominant Hand: Left
- Version: 1.0

## Base Statistics

| Stat | Value |
|------|-------|
| HP   | 280   |
| MP   | 200   |
| ATK  | 10    |
| DEF  | 20    |
| ARC  | 50    |
| SPD  | 30    |

## Moveset

### 01. Glacier

- Type: Arcana
- Scaling: ARC
- Base Damage: TBD
- MP Cost: 0 MP
- Special Effect: None

**Animation:**

A blue outline illuminates Sophia's grimoire as
she begins chanting a spell. She lowers her left
hand before sweeping it upward, causing a large
formation of jagged glass to emerge from the
ground in front of her.

The crystalline formation pierces forward toward
her opponent before shattering into glass particles.

**Visual Effects:**
- Blue grimoire outline.
- Chanting lip animation.
- Jagged crystalline glacier formation.
- Glass shattering particles.
- Crystalline impact effect on the opponent.

### 02. Celestia's Respite

- Type: Physical
- Classification: Recovery Technique
- Scaling: ATK
- Base Damage: TBD
- MP Cost: TBD
- Special Effect: Restores 10% of maximum HP.

**Mechanics:**
- Restores 27 HP based on Sophia's maximum HP of 270.
- Cannot restore HP beyond her maximum HP.
- Deals a small amount of physical damage.
- Recovery is the primary purpose of the ability.
- Physical damage is secondary to recovery.

**Animation:**

Sophia places her left hand over her heart,
closes her eyes, and offers a prayer.

A gentle light blue and white aura surrounds her
as she recovers HP. She then opens her eyes,
closes the grimoire held in her right hand,
and swings it forward to deliver a blunt strike.

After completing the attack, Sophia reopens her
grimoire and returns to her idle stance.

**Visual Effects:**
- Gentle light blue and white healing aura.
- Healing particles surrounding Sophia.
- HP recovery indicator.
- Blunt impact effect on the opponent.

### 03. Frozen Tomb

- Type: Utility
- Classification: Defensive Technique
- Base Damage: None
- MP Cost: TBD
- Special Effect: Reduces incoming damage by 50%.
- Duration: Until the beginning of Sophia's next turn.

**Mechanics:**
- Reduces incoming damage by 50% while active.
- Protection remains active throughout the
  opponent's next turn.
- The effect expires at the beginning of Sophia's
  next turn, regardless of whether she was attacked.
- The effect cannot stack.
- Sophia sacrifices her offensive action to
  activate this defensive ability.

**Animation:**

A blue outline illuminates Sophia's grimoire as
she begins chanting a spell.

Translucent glass gradually forms around her
entire body, resembling an encasement of ice.

The crystalline shell remains visible around
Sophia's sprite throughout the opponent's turn.

At the beginning of Sophia's next turn, the shell
shatters into glass particles, allowing her to
return to her idle stance.

**Visual Effects:**
- Blue grimoire outline.
- Chanting lip animation.
- Translucent crystalline shell.
- Persistent glass encasement overlay.
- Damage reduction indicator.
- Glass shattering particles upon expiration.

### 04. Shattered Dreams

- Type: Arcana
- Classification: Signature Technique
- Scaling: ARC
- Base Damage: TBD
- MP Cost: TBD
- Special Effect: None

**Mechanics:**
- Intended to be Sophia's strongest offensive ability.
- Deals substantial ARC-based damage.
- Damage is applied when the glass replica shatters.
- Requires a substantial amount of MP.

**Animation:**

A blue outline illuminates Sophia's grimoire as
she begins chanting a spell.

A translucent glass replica of her opponent
gradually materializes in front of her.

Sophia extends her left hand as a crystalline
rapier forms within her grasp.

She then thrusts the rapier into the glass replica,
causing it to shatter completely upon impact.

The actual opponent simultaneously receives
magical damage as the replica is destroyed.

Sophia's conjured rapier dissipates, and she
returns to her idle stance.

**Visual Effects:**
- Blue grimoire outline.
- Chanting lip animation.
- Glass replica of the opponent.
- Crystalline rapier formation.
- Glass shattering particles.
- Magical impact effect on the actual opponent.
- Brief screen shake upon impact.

## Character Design

TBD

**Character Design Guidelines:**
- Sophia is left-handed.
- She holds her grimoire in her right hand.
- Spellcasting gestures are performed with her
  left hand.
- Conjured weapons are wielded in her left hand.
- Her magical effects primarily utilize light blue,
  white, and translucent crystalline visuals.
- Her movements should appear graceful, precise,
  and controlled.

## Sprite Assets

### Base Sprites

- [ ] Idle
- [ ] Hurt

### Shared Spellcasting Sprites

- [ ] Grimoire chanting pose
- [ ] Chanting mouth animation frames

### Glacier

- [ ] Lowered left-hand casting pose
- [ ] Upward left-hand casting pose

### Celestia's Respite

- [ ] Prayer pose with left hand over heart
- [ ] Closed grimoire windup
- [ ] Grimoire strike
- [ ] Reopening grimoire

### Frozen Tomb

- [ ] Encased stance, if the idle or chanting
      sprite cannot be reused

### Shattered Dreams

- [ ] Extended left-hand conjuration pose
- [ ] Glass rapier thrust

## Visual Effects Assets

- [ ] Blue grimoire outline
- [ ] Crystalline formation effect
- [ ] Jagged glass glacier
- [ ] Light blue and white healing aura
- [ ] Healing particles
- [ ] Translucent crystalline shell
- [ ] Glass shattering particles
- [ ] Glass replica effect
- [ ] Glass rapier
- [ ] Crystalline impact effect
- [ ] Blunt impact effect
- [ ] Magical impact effect

## Animation Guidelines

- Sophia remains primarily within her battle zone
  when performing attacks.
- Use limited sprite frames and programmatic
  effects to create unique attack animations.
- Maintain consistent left-handed spellcasting
  and right-handed grimoire usage.
- Reuse the chanting pose, mouth animation,
  and blue grimoire outline between Glacier,
  Frozen Tomb, and Shattered Dreams.
- Celestia's Respite uses a unique prayer
  animation rather than the standard chant.
- Frozen Tomb's crystalline shell should remain
  visible until the defensive effect expires.
- Shattered Dreams should dynamically generate
  a glass replica of the selected opponent.
- Attempt to reuse the opponent's existing idle
  sprite with a translucent crystalline shader
  or filter to create the glass replica.
- Use separate glass replica assets if the
  programmatic effect is visually insufficient.
- Synchronize the shattering of the replica with
  the damage animation of the actual opponent.
- Reuse glass formation and shattering effects
  across multiple abilities where possible.
- Healing particles, glowing outlines, screen
  shake, and impact effects should be handled
  programmatically where possible.

## Balancing Notes

- Sophia possesses the highest ARC and MP in
  the character roster.
- Her primary weaknesses are low ATK and
  relatively low HP and DEF.
- Glacier should serve as her reliable,
  relatively inexpensive magical attack.
- Celestia's Respite provides limited recovery
  while utilizing her otherwise low ATK statistic.
- The MP cost of Celestia's Respite should
  discourage excessive healing and prolonged
  battles.
- Frozen Tomb rewards players for anticipating
  powerful incoming attacks.
- Using Frozen Tomb against an opponent who
  performs a non-attacking move may result
  in a wasted defensive turn.
- Shattered Dreams should provide substantial
  magical damage at a considerable MP cost.
- Sophia's survivability should depend on
  intelligent use of recovery and defensive
  abilities rather than natural durability.
- Her playstyle should reward strategic
  decision-making, defensive timing, and
  resource management.
- All numerical damage values, resource costs,
  and balancing adjustments remain subject to
  beta testing.

