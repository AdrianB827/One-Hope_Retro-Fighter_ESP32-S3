# Character #1 - Jayden Kamikage

## Character Overview

- Class: Hero
- RGB Color: White
- Playstyle: Balanced all-rounder
- Weapons: Dual swords (Light and Darkness)
- Accessory: Cross necklace
- Version: 1.0

## Base Statistics

| Stat | Value |
|------|-------|
| HP   | 350   |
| MP   | 150   |
| ATK  | 30    |
| DEF  | 30    |
| ARC  | 30    |
| SPD  | 30    |

## Moveset

### 01. Crescent Fang

- Type: Physical
- Scaling: ATK
- Base Damage: TBD
- MP Cost: 0 MP
- Special Effect: None

**Mechanics:**
- Deals standard ATK-based damage.
- Standard Basic Attack

**Animation:**

Jayden swings the dark sword held in his left
hand horizontally from right to left, releasing
a slash of dark energy.

He immediately follows with a downward strike
using the light sword held in his right hand.

The two energy slashes combine into a cross-shaped
blast of light and darkness that travels toward
the opponent.

Upon impact, the opponent becomes afflicted
with Darkness.

Jayden then returns to his idle stance.

**Visual Effects:**
- Horizontal black energy slash.
- Vertical white energy slash.
- Cross-shaped light and darkness projectile.
- Physical impact effect on the opponent.
- Persistent dark energy particles surrounding
  the afflicted opponent.
- Brief darkness pulse whenever the opponent
  loses HP from the status effect.

### 02. Radiant Light

- Type: Arcana
- Scaling: ARC
- Base Damage: TBD
- MP Cost: TBD
- Special Effect: Reduces the opponent's ATK by 10.
- Debuff Duration: 2 turns

**Mechanics:**
- Deals ARC-based damage.
- Reduces the opponent's ATK by 10 after
  applying damage.
- The ATK reduction lasts for two turns.
- ATK cannot be reduced below 10 under the
  proposed minimum attribute rule.
- The ATK reduction cannot stack.
- Repeated applications do not refresh
  the debuff duration.
- Using Radiant Light while its debuff is
  active still deals its standard ARC damage.
- The opponent's ATK returns to its previous
  value after expiration, accounting for any
  other active stat modifiers.
- The debuff can be reapplied after the
  previous effect expires.

**Animation:**

Jayden outstretches his left hand as his
swords begin emitting bright white energy.

The accumulated light manifests in the
shape of a luminous star.

The star unleashes an intense burst of white
light toward the opponent, dealing magical
damage and temporarily weakening their
physical strength.

The light dissipates as Jayden returns
to his idle stance.

**Visual Effects:**
- White energy surrounding Jayden's swords.
- Luminous star-shaped formation.
- Brilliant white energy burst.
- Brief white battlefield flash.
- Magical impact effect on the opponent.
- ATK decrease indicator.

### 03. Mother's Rosaria

- Type: Utility
- Classification: Regeneration Technique
- Base Damage: None
- MP Cost: TBD
- Special Effect: Restores 5% of maximum HP per turn.
- Effect Duration: 3 turns

**Mechanics:**
- Grants Jayden a temporary HP regeneration effect.
- Restores 5% of his maximum HP at the start of his turn.
- Regeneration lasts for three turns.
- Total potential recovery is 15% of maximum HP.
- With Jayden's maximum HP of 350, the effect
  restores approximately 53 HP over its duration,
  depending on the final rounding rules.
- Cannot restore HP beyond maximum HP.
- Regeneration cannot stack.
- Repeated use does not refresh its duration.
- The effect can be reapplied after expiration.
- The translucent barrier is purely visual
  and does not reduce or absorb incoming damage.
- Jayden sacrifices his offensive action to
  activate this ability.

**Animation:**

Jayden clutches his cross necklace as white
light begins radiating from it.

A translucent white barrier gradually forms
around his body.

The barrier remains visible around Jayden's
sprite throughout the regeneration period.

Whenever Jayden recovers HP, the barrier
briefly pulses with white light.

After three turns, the barrier dissipates
into light particles.

**Visual Effects:**
- Glowing cross necklace.
- Gentle white energy surrounding Jayden.
- Translucent white barrier.
- Persistent barrier overlay.
- White healing particles.
- HP recovery indicator.
- Barrier dissipation effect.

### 04. Luminescent Shadow

- Type: Hybrid
- Classification: Signature Technique
- Scaling: ATK + ARC
- Base Damage: TBD
- MP Cost: TBD
- Special Effect: Inflicts Darkness.
- Effect Duration: 3 turns

**Mechanics:**
- Deals substantial hybrid damage.
- Damage scales with both ATK and ARC.
- Uses a weighted combination of the two
  offensive attributes.
- Intended to be Jayden's strongest
  offensive ability.
- Requires a substantial amount of MP.
- Does not apply additional status effects.
- The exact hybrid damage formula remains
  subject to balancing.
- Inflicts the Darkness status effect upon impact.
- Darkness causes the opponent to lose 5 HP at the start of their turn.
- The effect lasts for three turns.
- Darkness damage ignores DEF.
- Total potential Darkness damage is 15 HP.
- The Darkness effect cannot stack.
- Repeated applications do not refresh its duration.
- Using Luminescent Shadow while Darkness is active
  still deals its standard physical damage.
- Darkness can be reapplied after the previous
  effect expires.

**Animation:**

Jayden bends his knees and positions both
swords behind his body.

He closes his eyes as white energy channels
through the light sword in his right hand
and black energy channels through the dark
sword in his left hand.

As the energy reaches its peak, Jayden
opens his eyes and rapidly rushes forward.

He delivers a powerful X-shaped slash
using both swords simultaneously.

The combined light and darkness energy
erupts upon impact with the opponent.

Jayden then returns to his original battle
position and resumes his idle stance.

**Visual Effects:**
- White energy surrounding the light sword.
- Black energy surrounding the dark sword.
- Combined light and darkness charging effect.
- Rapid forward movement.
- Light and dark movement afterimages.
- Large X-shaped energy slash.
- Powerful hybrid impact effect.
- Brief screen shake upon impact.

## Status Effect Rules

### Darkness

- Inflicted by Luminescent Shadow.
- Deals 5 HP of damage per turn.
- Lasts for three turns.
- Ignores DEF.
- Cannot stack or refresh while active.

### ATK Reduction

- Inflicted by Radiant Light.
- Reduces the opponent's ATK by 10.
- Lasts for two turns.
- Cannot stack or refresh while active.
- Respects the proposed minimum ATK value of 10.

### Regeneration

- Granted by Mother's Rosaria.
- Restores 5% of maximum HP per turn.
- Lasts for three turns.
- Cannot stack or refresh while active.
- Cannot exceed maximum HP.

### General Rules

- All three effects may coexist independently.
- Each effect maintains its own duration counter.
- Repeated applications do not reset an active
  effect's duration.
- Offensive abilities retain their direct damage
  even when their secondary effects are active.
- Effects can be reapplied once they expire.
- Exact status effect processing order and HP
  rounding rules remain subject to implementation.
- All active effects reset at the beginning
  of a new match.

## Character Design

TBD

**Character Design Guidelines:**
- Jayden wields two swords representing
  light and darkness.
- The light sword is wielded in his right hand.
- The dark sword is wielded in his left hand.
- Jayden wears a cross necklace given to
  him by his mother, Mercedes.
- His light-based effects primarily utilize
  white and luminous silver visuals.
- His darkness-based effects primarily utilize
  black and dark gray visuals.
- Combined techniques contrast light and
  darkness without losing their individual
  visual identities.
- His movements should appear disciplined,
  balanced, graceful, and decisive.
- Cross, star, and X-shaped imagery should
  remain visually distinct between abilities.

## Sprite Assets

### Base Sprites

- [ ] Idle
- [ ] Hurt

### Crescent Fang

- [ ] Horizontal left-hand dark sword slash
- [ ] Downward right-hand light sword slash

### Radiant Light

- [ ] Extended left-hand casting pose

### Mother's Rosaria

- [ ] Cross necklace-clutching pose

### Luminescent Shadow

- [ ] Crouched charging pose with both swords
      positioned behind his body
- [ ] Forward rushing pose
- [ ] Dual sword X-slash pose

## Visual Effects Assets

### Light and Darkness

- [ ] White sword energy
- [ ] Black sword energy
- [ ] Horizontal darkness slash
- [ ] Vertical light slash
- [ ] Combined cross-shaped energy projectile
- [ ] Persistent Darkness status particles
- [ ] Darkness damage pulse

### Radiant Light

- [ ] Luminous star formation
- [ ] White energy burst
- [ ] Magical impact effect

### Mother's Rosaria

- [ ] Cross necklace glow
- [ ] Translucent white barrier
- [ ] White healing particles
- [ ] Barrier pulse effect
- [ ] Barrier dissipation particles

### Luminescent Shadow

- [ ] Combined energy charging effect
- [ ] Light and darkness afterimages
- [ ] X-shaped energy slash
- [ ] Hybrid impact effect

## Animation Guidelines

- Jayden remains primarily within his battle
  zone when performing attacks.
- Luminescent Shadow may temporarily move Jayden
  forward before returning him to his original
  battle position.
- Use limited sprite frames and programmatic
  effects to create unique attack animations.
- Maintain consistent placement of the light
  sword in his right hand and the dark sword
  in his left hand.
- Temporarily hide or dismiss the dark sword
  when Jayden requires his left hand for casting.
- Maintain the visibility and placement of
  his cross necklace across character sprites.
- Crescent Fang's two slashes should be treated
  as one attack mechanically.
- Radiant Light should feature star-shaped
  imagery rather than cross-shaped imagery.
- Mother's Rosaria's barrier must remain visible
  throughout its regeneration duration.
- Darkness particles must remain visible around
  the opponent while the status effect is active.
- Luminescent Shadow should feature a noticeable
  charging phase followed by rapid movement.
- Reuse light and darkness energy assets across
  multiple abilities whenever possible.
- Screen shake, sprite movement, glowing effects,
  afterimages, barrier pulses, and impact effects
  should be handled programmatically where possible.

## Multiplayer Synchronization

- The authoritative battle state must track
  all active status effects and their durations.
- Both players must receive identical Darkness
  damage and regeneration results.
- Both players must receive identical ATK
  modifications and expiration events.
- Repeated applications must not refresh or
  stack active effects.
- Persistent status effect visuals must remain
  synchronized with the authoritative battle state.
- All status effects must be cleared when a
  new match begins.

## Balancing Notes

- Jayden possesses balanced combat attributes
  with no exceptionally high or low attribute.
- He possesses the second-highest HP in
  the character roster.
- His MP reserves allow for flexible use of
  physical, magical, and utility abilities.
- Crescent Fang should serve as his reliable
  and relatively inexpensive physical attack.
- Darkness provides consistent chip damage
  without overwhelming the opponent.
- Radiant Light provides magical offense
  alongside temporary physical weakening.
- Radiant Light may require a higher MP cost
  or lower base damage than Crescent Fang
  to compensate for its secondary effect.
- Mother's Rosaria provides gradual recovery
  rather than immediate healing.
- Regeneration must not provide additional
  damage reduction.
- Luminescent Shadow rewards Jayden's balanced
  offensive attributes through hybrid scaling.
- The hybrid damage formula must avoid granting
  excessive damage through double scaling.
- Preventing status effect stacking and refreshing
  should encourage players to rotate abilities.
- Monitor the combined effectiveness of Darkness,
  ATK reduction, and regeneration during testing.
- Jayden should remain approachable for new
  players while rewarding strategic play.
- His versatility should be his primary strength
  rather than overwhelming damage or durability.
- All numerical damage values, resource costs,
  and balancing adjustments remain subject to
  beta testing.

