# Balance Patch v0.9

**Release note — when the full balance patch is implemented, change the main-menu footer text from “DS 3870 Demo Build v0.8” to “Final Build v0.9”.** Preserve the surrounding footer text.

## Implemented system changes

The shared game rules and roster below are implemented. Unchecked verification items are follow-up playtests.

- [x] **Standard attacks.** Increase the usefulness of each fighter’s free first move. Choose the damage increase per fighter. A basic should sometimes be worth choosing while the fighter can still afford their signature.
- [x] **CPU utility choices.** Skip a pure utility move while its non-refreshable effect is active. For example, skip Mother’s Rosaria during regeneration and Lion’s Roar during its buff. For a damaging move, still consider the hit and any possible knockout when its debuff is already active.
- [x] **Equal-Speed opening turn.** Higher Speed opens as usual. Flip a coin for the first equal-Speed battle, then alternate the opener on equal-Speed rematches between the same players.

## Rules and review criteria

- **Temporary effects.** Reusing a move cannot stack its active effect or restart its duration. Apply this rule to Fenrir’s DEF reduction as well.
- **Defensive moves.** Evaluate what a defensive action lets the fighter do on their next turn. Check Frozen Tomb against both a heavy hit and an opponent who sees the shield and switches to a free attack.
- **Signature attacks.** Review damage and MP cost together. In an even matchup, repeated signatures should give the opponent a meaningful opportunity to respond. Check whether a cost adjustment actually changes how many casts can land before knockout.

## Jayden Kamikage — Hero

Jayden is the roster benchmark. His v0.9 stats are 350 HP, 150 MP, and 30 each in ATK, DEF, ARC, and SPD.

| Move | Agreed v0.9 values |
| --- | --- |
| Crescent Fang | Raise power from 25 to 35. Uses ATK and costs 0 MP. |
| Radiant Light | Keep 60 power and 20 MP. Uses ARC and lowers the opponent’s ATK by 10 for two turns. |
| Mother’s Rosaria | For 20 MP, heal 20 HP immediately and 20 HP at the start of each of Jayden’s next two turns, up to 60 HP total. Healing is capped at maximum HP. Recasting while regeneration is active must neither grant another immediate heal nor stack or restart the remaining ticks. |
| Luminescent Shadow | Raise the cost from 45 to 55 MP. Keep 95 power, ATK and ARC scaling, and Darkness for 5 HP per turn over three turns. Two casts from full MP leave 40 MP for two support moves. |

- [ ] Compare Shadow at 50 and 55 MP with all other values held steady. Record how often Jayden casts it again while Darkness is active. At 50 MP he can spend his full pool on three consecutive casts.
- [ ] Track when Jayden chooses Crescent Fang while he can afford Shadow, and whether Rosaria’s immediate heal lets him survive to take another action.

## Lysander Goldwyn — Warrior

Lysander’s v0.9 stats are 400 HP, 100 MP, 30 ATK, 50 DEF, 20 ARC, and 10 SPD.

| Move | Agreed v0.9 values |
| --- | --- |
| Tempest Slash | Raise power from 25 to 30. Uses ATK and costs 0 MP. |
| Golden Vow | Keep 60 power and ARC scaling. Raise the cost from 15 to 20 MP. |
| Lion’s Roar | For 15 MP, gain 15 ATK and lose 10 DEF for three turns. The stance cannot stack or refresh. The CPU should skip Roar while it is active. |
| Stormbringer | Reduce power from 100 to 85. Uses ATK and costs 30 MP. Raise the HP cost from 25 to 35 per cast. |

- [ ] Against Jayden at base stats, verify that Stormbringer deals 85 damage without Roar and 98 with Roar active.
- [ ] Retest against Sophia’s revised moveset. Track which move Lysander chooses immediately after his first Stormbringer and whether Roar earns back its setup turn.

## Sophia Fuyuki — Sorceress

Sophia’s v0.9 stats are 280 HP, 200 MP, 10 ATK, 20 DEF, 50 ARC, and 30 SPD.

| Move | Agreed v0.9 values |
| --- | --- |
| Glacier | Raise power from 30 to 35. Uses ARC and costs 0 MP. |
| Celestia’s Respite | Heal a fixed 30 HP on cast, capped at maximum HP, then deliver an 18-power physical hit using ATK. Costs 20 MP. |
| Frozen Tomb | Costs 22 MP. Reduce direct attack damage by 50% during the opponent’s next turn and 25% during their following turn, then shatter. Each layer expires at the end of its turn even if the opponent uses a setup move. The shield cannot stack or refresh while active. |
| Shattered Dreams | Reduce ARC-based power from 105 to 95 and raise the cost from 50 to 60 MP. |

- [ ] Test Frozen Tomb against a heavy hit followed by a basic attack, then reverse the order. Verify that Sophia can cast Respite between the two enemy turns while the second layer is active.
- [ ] Against full-health Jayden with no healing or other damage, verify that three Shattered Dreams deal 342 total damage, leaving Jayden at 8 HP and Sophia at 20 MP.

## Zora Dreamer — Rogue

Raise Zora’s maximum HP from 270 to 280. Her other stats are 160 MP, 40 ATK, 20 DEF, 10 ARC, and 50 SPD.

| Move | Agreed v0.9 values |
| --- | --- |
| Devil’s Kiss | Raise power from 25 to 35. Uses ATK and costs 0 MP. |
| Bloodlust | 50 power, ATK and SPD scaling, 18 MP. Lowers enemy DEF by 10 for two turns. |
| Backstab | 48 power, ATK scaling, 20 MP. Has a 5% instant-defeat chance. |
| Vengeance | 55 base power, ATK scaling, 40 MP. Retain its existing damage bonus based on the fraction of Zora’s maximum HP she has lost. |

- [ ] Verify that Zora survives two direct hits from Sophia’s v0.9 Shattered Dreams at 32 HP when starting at full health with no other damage or effects.
- [ ] Track fights where Zora survives at 1–10 HP and gets another action. Record the move she chooses and whether it changes the outcome.

## Damon Wolfbane — Lord

Raise Damon’s DEF from 10 to 20. His other stats are 250 HP, 90 MP, 50 ATK, 40 ARC, and 30 SPD.

| Move | Agreed v0.9 values |
| --- | --- |
| Revenge Counter | Raise power from 25 to 35 and the damage bonus from 15% to 25% if Damon was hit on the preceding turn. Uses ATK and costs 0 MP and 0 HP. |
| Siphon | For 10 MP, steal up to 25 HP and 15 MP from the opponent. Recovery is limited to the amount actually drained and capped at Damon’s maximum HP and MP. |
| Fenrir | Raise power from 82 to 83 and lower the HP cost from 25 to 15. Uses ATK and costs 20 MP. Lowers enemy DEF by 10 for two turns. A repeat hit still deals damage while the debuff is active, but cannot stack or refresh it. |
| Twilight Moon | Keep 112 power, ARC scaling, and the 20 MP cost. Lower the HP cost from 35 to 30. |

- [ ] Against Jayden at base stats, verify that Fenrir deals 100 damage. If Jayden hits back, verify that Revenge Counter deals 58 while Fenrir’s DEF reduction is active.
- [ ] Track whether Siphon lets Damon survive a reply and use Fenrir, and whether Damon chooses Counter or Fenrir while Twilight Moon is affordable.

## Patch verification

- [x] Complete the 100-battle pre-patch baseline. Keep Zora’s 20 additional strategy tests separate.
- [ ] Repeat the baseline rotation after implementation using the same seats, seeds, and decision rules. Track wins by opener, actions available to the losing fighter, wins from repeated signatures, and basic attacks chosen while a signature was affordable.
- [ ] Test utility choices with the actual in-game CPU as well as the simulation. Verify that both players see the same opener in multiplayer.
- [ ] Verify the final menu footer before release.
