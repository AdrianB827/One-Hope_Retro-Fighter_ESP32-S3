# Character #4 - Zora Dreamer

## Character Overview

- Class: Rogue
- RGB Color: Red
- Playstyle: High-speed, high-risk physical combat
- Weapons: Dagger and Muay Thai
- Version: 1.0

## Base Statistics

| Stat | Value |
|------|-------|
| HP   | 250   |
| MP   | 160   |
| ATK  | 40    |
| DEF  | 20    |
| ARC  | 10    |
| SPD  | 50    |

## Moveset

### 01. Devil's Kiss

- Type: Physical
- Scaling: ATK
- Base Damage: TBD
- MP Cost: 0 MP
- Special Effect: None

**Mechanics:**
- Deals standard ATK-based damage.
- Serves as Zora's reliable physical attack.
- Intended to have a relatively inexpensive MP cost.
- Does not apply additional status effects.

**Animation:**

Zora steps forward and delivers a powerful
Muay Thai roundhouse kick toward her opponent.

A red impact effect appears as the kick connects.

Following the attack, Zora returns to her
original battle position and resumes her
idle stance.

**Visual Effects:**
- Brief red motion trail following the kick.
- Physical impact effect on the opponent.
- Red impact particles.

### 02. Bloodlust

- Type: Physical
- Classification: Defense Break
- Scaling: ATK + SPD
- Base Damage: TBD
- MP Cost: TBD
- Special Effect: Reduces the opponent's DEF by 10.
- Debuff Duration: 2 turns

**Mechanics:**
- Deals physical damage scaling with both
  ATK and SPD.
- Uses a weighted combination of the two
  attributes.
- Reduces the opponent's DEF by 10 after
  applying damage.
- The DEF reduction lasts for two turns.
- DEF cannot be reduced below 10 under the
  proposed minimum attribute rule.
- The DEF reduction cannot stack.
- Repeated applications do not refresh
  the debuff duration.
- Using Bloodlust while its debuff is active
  still deals its standard damage.
- The opponent's DEF returns to its appropriate
  value after expiration, accounting for other
  active stat modifiers.
- The debuff can be reapplied after the
  previous effect expires.
- The exact ATK and SPD scaling formula
  remains subject to balancing.

**Animation:**

Zora performs a backward handstand roll
before landing on her knees.

While gripping her dagger, she immediately
lunges forward from her lowered position.

She delivers a vicious slicing attack with
her dagger, releasing a red slash effect
toward the opponent.

The attack temporarily compromises the
opponent's defenses.

Zora returns to her original battle position
and resumes her idle stance.

**Visual Effects:**
- Rapid movement during the backward roll.
- Subtle red movement afterimage.
- Forward lunging movement.
- Red dagger slash effect.
- Physical impact effect on the opponent.
- DEF decrease indicator.

### 03. Backstab

- Type: Physical
- Classification: High-Risk Offensive Technique
- Scaling: ATK
- Base Damage: TBD
- MP Cost: TBD
- Special Effect: 5% chance of instant defeat.

**Mechanics:**
- Deals standard ATK-based damage when the
  instant defeat effect does not activate.
- Has a fixed 5% chance of instantly defeating
  the opponent.
- The instant defeat chance does not scale
  with ATK, SPD, or any other attribute.
- The chance is evaluated once per successful
  execution of Backstab.
- A successful instant defeat bypasses the
  opponent's remaining HP and DEF.
- The Blood Moon visual sequence only activates
  when the instant defeat effect succeeds.
- Conditional defeat-prevention mechanics,
  such as Damon's Solar Eclipse, must be
  evaluated before declaring the match complete.

**Animation:**

Zora leans forward as her hair falls over
her face, obscuring most of her features.

Only one of her eyes remains visible,
glowing intensely with red energy.

Zora grips her dagger and suddenly thrusts
it forward toward her opponent.

If the instant defeat effect does not activate,
the attack deals standard physical damage.

If the instant defeat effect activates,
the Blood Moon sequence occurs before
Zora delivers the dagger thrust.

Following a normal attack, Zora returns
to her idle stance.

**Visual Effects:**
- Single glowing red eye.
- Darkened facial appearance.
- Rapid dagger thrust.
- Red piercing impact effect.
- Blood Moon overlay upon successful
  instant defeat.

#### Blood Moon

**Classification:** Conditional Visual Effect

When Backstab's 5% instant defeat effect
successfully activates, the full moon in
the background turns crimson red.

The battlefield briefly takes on a darker,
more ominous appearance as Zora's visible
eye glows intensely.

Zora then thrusts her dagger forward,
reducing the opponent's HP to zero.

**Blood Moon Guidelines:**
- Activates only when Backstab's instant
  defeat effect succeeds.
- The moon changes color before the dagger
  thrust occurs.
- The effect is purely visual and does not
  independently modify character statistics.
- Both players must observe the same
  Blood Moon activation sequence.
- If the opponent survives through a conditional
  awakening mechanic, the background transitions
  to the appropriate ongoing battle state.
- The Blood Moon effect resets when the
  match ends.

### 04. Vengeance

- Type: Physical
- Classification: Signature Technique
- Scaling: ATK + Missing HP
- Base Damage: TBD
- MP Cost: TBD
- Special Effect: Damage increases as Zora's
  remaining HP decreases.

**Mechanics:**
- Deals physical damage scaling primarily
  with ATK.
- Receives additional damage scaling based
  on Zora's missing HP.
- Damage increases as her remaining HP decreases.
- Damage is lowest when Zora is at full HP.
- Damage becomes increasingly powerful as
  Zora approaches defeat.
- Remaining HP is evaluated when the ability
  is executed.
- Intended to be Zora's strongest attack
  when her remaining HP is sufficiently low.
- The exact missing HP damage multiplier
  remains subject to balancing.
- The four visual aura stages do not necessarily
  represent discrete damage multipliers.
- Damage may scale continuously with missing HP
  independently of the visual stages.

**Animation:**

Zora tightly grips her dagger in a reverse
grip as red energy begins surrounding her body.

A crimson aura outlines her sprite as both
of her eyes begin glowing red.

The intensity of the aura depends on her
remaining HP at the time of activation.

While maintaining her reverse dagger grip,
Zora lunges forward and delivers a powerful
fist-like strike toward her opponent.

Red energy erupts upon impact.

Zora returns to her original battle position
as the aura dissipates, resuming her idle stance.

**Visual Effects:**
- Reverse-grip dagger charging pose.
- Crimson aura outlining Zora's body.
- Both eyes glowing red.
- Variable aura intensity based on remaining HP.
- Red energy particles.
- Powerful physical impact effect.
- Brief screen shake upon impact.

#### Vengeance Aura Stages

Vengeance features four visual intensity stages
determined by Zora's remaining HP percentage.

| Stage | Remaining HP | Aura Intensity |
|-------|--------------|----------------|
| I     | Above 75%    | Faint          |
| II    | 51% - 75%    | Moderate       |
| III   | 26% - 50%    | Intense        |
| IV    | 25% or below | Maximum        |

For implementation, use the exact percentage
thresholds rather than rounded display values.

**Stage I — Faint Aura**
- Activates above 75% remaining HP.
- A faint red outline surrounds Zora.
- Both eyes emit a subtle red glow.
- Minimal surrounding energy particles.

**Stage II — Moderate Aura**
- Activates above 50% and at or below 75% HP.
- The red outline becomes brighter.
- Both eyes glow more intensely.
- Additional red energy particles appear.

**Stage III — Intense Aura**
- Activates above 25% and at or below 50% HP.
- A pronounced crimson aura surrounds Zora.
- Both eyes glow brightly.
- More aggressive energy particles appear.

**Stage IV — Maximum Aura**
- Activates at or below 25% HP while alive.
- Zora's sprite is enveloped in an intense
  crimson aura.
- Both eyes emit their strongest red glow.
- Red energy particles surround her body
  with maximum intensity.

**Aura Implementation Guidelines:**
- Reuse the same character sprites across
  all four aura stages.
- Adjust aura brightness, opacity, intensity,
  and particle density programmatically.
- Determine the visual stage when Vengeance
  is executed.
- The aura is present during the attack
  animation rather than permanently active
  throughout the battle.
- The aura dissipates after the attack concludes.
- Additional visual intensity must not alter
  the underlying damage calculation.

## Status Effect: Defense Reduction

- Inflicted by Bloodlust.
- Reduces the opponent's DEF by 10.
- Lasts for two turns.
- Cannot stack while active.
- Cannot refresh its duration while active.
- Can be reapplied after expiration.
- Respects the proposed minimum DEF value of 10.
- Direct damage remains unaffected when the
  status effect is already active.
- Duration processing follows the global
  combat rules.

## Character Design

TBD

**Character Design Guidelines:**
- Zora utilizes a combination of dagger
  combat and Muay Thai techniques.
- Her dagger should remain visually
  consistent across all applicable sprites.
- Her combat movements should appear fast,
  aggressive, ruthless, and unpredictable.
- Her attack effects primarily utilize red,
  crimson, and black visuals.
- Glowing red eyes serve as a recurring
  visual element during powerful attacks.
- Backstab features only one visible
  glowing red eye.
- Vengeance features both eyes glowing red.
- Her movements should emphasize agility
  rather than overwhelming physical size
  or brute strength.
- Maintain consistent clothing, hairstyle,
  and dagger placement across animations.

## Sprite Assets

### Base Sprites

- [ ] Idle
- [ ] Hurt

### Devil's Kiss

- [ ] Step-in kick windup
- [ ] Muay Thai roundhouse kick

### Bloodlust

- [ ] Backward handstand roll
- [ ] Kneeling dagger stance
- [ ] Forward lunging dagger slash

### Backstab

- [ ] Forward-leaning stance with obscured face
- [ ] Forward dagger thrust

### Vengeance

- [ ] Reverse-grip dagger charging stance
- [ ] Forward fist-like strike

### Conditional Visual Variants

- Backstab's glowing red eye should be
  implemented as an overlay where possible.
- Vengeance's glowing eyes and four aura
  stages should reuse its existing sprites.
- Blood Moon does not require a separate
  character sprite.

## Visual Effects Assets

### Physical Combat

- [ ] Red kick motion trail
- [ ] Physical impact effect
- [ ] Red dagger slash
- [ ] Red piercing impact
- [ ] Red movement afterimage
- [ ] Heavy physical impact effect

### Backstab

- [ ] Single glowing red eye
- [ ] Facial shadow effect
- [ ] Blood Moon background overlay
- [ ] Crimson battlefield tint

### Vengeance

- [ ] Dual glowing red eyes
- [ ] Crimson character outline
- [ ] Variable-intensity red aura
- [ ] Red energy particles
- [ ] Powerful red impact effect

## Animation Guidelines

- Zora remains primarily within her battle
  zone when performing attacks.
- Lunging attacks may temporarily move Zora
  forward before returning her to her
  original battle position.
- Use limited sprite frames and programmatic
  movement to create unique attack animations.
- Her animations should generally appear
  faster and more agile than those of
  Lysander and Damon.
- Devil's Kiss should resemble a proper
  Muay Thai roundhouse kick.
- Bloodlust should transition smoothly from
  the backward handstand roll to the kneeling
  stance and forward dagger slash.
- Backstab should briefly emphasize Zora's
  obscured face and single glowing eye
  before the dagger thrust.
- The Blood Moon must appear before the
  dagger thrust when instant defeat activates.
- Vengeance should emphasize the reverse
  dagger grip and fist-like striking motion.
- Vengeance's aura should become more intense
  as Zora's remaining HP decreases.
- Reuse the same Vengeance sprites for all
  four visual intensity stages.
- Glowing eyes, auras, screen shake, movement,
  afterimages, and impact effects should
  be handled programmatically where possible.
- Keep the moon on a separate background
  layer to support Blood Moon and Solar
  Eclipse effects.

## Multiplayer Synchronization

- The authoritative battle state must determine
  Backstab's instant defeat result.
- The 5% chance must be evaluated only once
  per execution, rather than independently
  on each player's device.
- Both devices must receive the same
  Backstab outcome.
- Blood Moon must only appear when the
  authoritative instant defeat result succeeds.
- The Blood Moon sequence must precede
  the dagger thrust on both devices.
- Any conditional revival mechanics must
  be evaluated before the final victory
  screen appears.
- The authoritative battle state must track
  Bloodlust's DEF reduction and its duration.
- Both players must receive identical DEF
  modifications and expiration events.
- Vengeance damage must be calculated using
  Zora's authoritative remaining HP.
- Both players must display the same
  Vengeance aura intensity stage.
- Persistent status effects and background
  changes must remain synchronized.
- All temporary effects and background
  modifications must reset when a new
  match begins.

## Balancing Notes

- Zora possesses the highest base SPD in
  the character roster.
- She possesses strong ATK and relatively
  generous MP reserves.
- Her primary weaknesses are relatively
  low HP, DEF, and ARC.
- Zora's offensive moves exclusively deal
  physical damage.
- Devil's Kiss should serve as her reliable
  and relatively inexpensive physical attack.
- Bloodlust rewards Zora's specialization
  in SPD while weakening enemy defenses.
- The combined ATK and SPD scaling must
  avoid granting excessive damage through
  double scaling.
- Bloodlust's DEF reduction creates opportunities
  for stronger follow-up attacks.
- Backstab provides a high-risk opportunity
  to instantly defeat an opponent.
- Its normal damage and MP cost should prevent
  repeated Backstab use from becoming the
  dominant strategy.
- The instant defeat chance should remain
  fixed at 5% unless balancing demonstrates
  a significant issue.
- Vengeance rewards players for surviving
  with low remaining HP.
- Vengeance should provide meaningful comeback
  potential without encouraging players to
  deliberately take excessive damage.
- Vengeance's damage at full HP should not
  overshadow Zora's other offensive abilities.
- Monitor the synergy between Bloodlust's
  DEF reduction and Vengeance's missing
  HP damage scaling.
- Zora does not possess dedicated healing
  or defensive abilities.
- Her survivability should primarily depend
  on offensive pressure and intelligent
  decision-making.
- Her playstyle should reward aggression,
  opportunism, calculated risks, and
  comeback potential.
- All numerical damage values, resource costs,
  and balancing adjustments remain subject
  to beta testing.

