# Aether Spire — Combat Balance & Matchup Report

**Methodology:** All 12 player classes evaluated under identical standardized conditions using the actual formulas in `src/items/StatCalculator.ts`, `src/config/weaponsConfig.ts`, `src/config/balance.ts`, `src/config/elementConfig.ts`, `src/config/enemyBalance.ts`, and `src/combat/RangedChargeModel.ts`.

**Standardized Benchmark Condition:**
- Gear: Floor 3 Rare `mainHand` (`atk: 20`, `+3` → effective `25 ATK`) + Floor 3 Rare `armor` (`maxHp: 45`, `maxGuard: 20`, `+3`), 0 talents (pure baseline).
- Dual Wield comparison: Identical Floor 3 Rare `+3` `offHand` of the same class (`45%` stat ratio → `+11 ATK`).
- Boss targets: Floor 1 Boss (`boss_iron_fang`, `1250 HP`, 6% hit cap = `75 dmg`), Floor 2 Boss (`boss_abyssal`, `2397 HP`, 6% hit cap = `143 dmg`).

---

## 1. Standardized 12-Class DPS & Boss TTK Matrix

| Class | Cat / Elem | ATK (1H / DW) | Crit | 1H Neutral DPS | DW Neutral DPS | DW Gain | Ranged T2 / T3 DPS | vs Boss 1 Mult / TTK | vs Boss 2 Mult / TTK | vs Shield Mult |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| `rapier` | pierce / holy | 39 / 50 | 21% | **321** | **559** | +74% | — | 1.00x / **3.9s** | 1.45x / **5.1s** | 1.00x (pierce) |
| `gauntlets` | blunt / fire | 39 / 50 | 16% | **320** | **556** | +74% | — | 1.00x / **3.9s** | 1.28x / **5.9s** | 1.45x (fin. break) |
| `katana` | slash / shadow | 39 / 50 | 15% | **294** | **521** | +78% | — | 0.76x / 5.5s | 0.76x / 10.5s | 0.76x |
| `twin_daggers` | pierce / shadow | 39 / 50 | 19% | **286** | **497** | +74% | — | 1.00x / 4.4s | 1.00x / 8.4s | 1.00x |
| `spear` | pierce / lightning | 39 / 50 | 11% | 239 | 433 | +82% | — | 1.28x / 4.4s | 1.28x / 7.8s | 1.28x (pierce) |
| `bow` | pierce / ice | 39 / 50 | 21% | 221 | 283 | **+28%** | 213 / 190* | 1.28x / 4.7s | 1.28x / 8.5s | 0.76x (pierce) |
| `scythe` | slash / shadow | 39 / 50 | 13% | 213 | 387 | +82% | — | 0.76x / 7.7s | 0.76x / **14.8s** | 0.76x (fin. break) |
| `battleaxe` | slash / fire | 39 / 50 | 12% | 205 | 373 | +82% | — | 0.76x / 8.0s | 1.28x / 9.1s | 1.00x (fin. break) |
| `longsword` | slash / physical | 39 / 50 | 5% | 204 | 370 | +82% | — | 0.76x / 8.1s | 1.00x / 11.8s | 0.76x |
| `greatsword` | slash / fire | 39 / 50 | 9% | 201 | 364 | +82% | — | 0.76x / 8.3s | 1.28x / 9.4s | 1.00x (fin. break) |
| `warhammer` | blunt / lightning | 39 / 50 | 10% | 199 | 362 | +82% | — | 1.45x / **6.1s** | 1.00x / 12.0s | 1.45x (pierce+break) |
| `staff` | magic / fire | 39 / 50 | 13% | **197** | **252** | **+28%** | **94 / 82** | 1.00x / 6.4s | 1.45x / 8.4s | 1.45x (pierce) |

*\*Bow T2/T3 DPS assumes all 3 fan arrows hit the same single target point-blank; at normal kiting range (1 arrow hits), T2 = 71 DPS and T3 = 63 DPS.*

---

## 2. Confirmed Combat Formula Problems

### Formula Problem 1: Anti-1-Shot Per-Hit Cap (`capEnemyHitDamage`) Severely Punishes Heavy & Burst Archetypes
- `ENEMY_BALANCE.damageCapRatio.boss = 0.06` caps every single hit at 6% of Boss Max HP (`75 dmg` on Floor 1 Boss).
- **Warhammer** (`speedMult: 0.68`, `damageMult: 1.52`) has **Double Super Effective (1.45x)** against Boss 1 (`boss_iron_fang`), yet its Floor 1 Boss TTK is **6.1s** — **56% slower than Rapier (3.9s) and Gauntlets (3.9s)**! Why? Warhammer's normal hits, crits, and finishers exceed `75 dmg` and get clipped to `75`, while Rapier/Gauntlets/Daggers hit 2.0–2.2x faster underneath the cap.
- Same penalty hits **Greatsword**, **Battleaxe**, **Staff Tier 2/3**, and single-hit ultimates (`vorpal`: 2.65x ATK gets capped to 6% Boss HP, whereas multi-hit `starburst` 8×0.45 + 1.35 = 9 hits can deal up to `9 × 6% = 54%` of a Boss's HP in one cast!).

### Formula Problem 2: Ranged Hold-to-Charge Inversion
- In `RangedChargeModel.ts`, charging to Tier 2 (`850ms`) or Tier 3 (`1450ms`) **reduces single-target DPS** compared to rapid Tier 0 tap-firing (`~50ms + 210ms CD`):
  - **Staff**: Tier 0 = `197 DPS` → Tier 2 = `94 DPS` (**-52%**) → Tier 3 = `82 DPS` (**-58%**).
  - **Bow**: Tier 0 = `221 DPS` → Tier 2/3 single-arrow = `63–71 DPS` (**-68%**) unless shotgunning point-blank.
- Additionally, `RangedChargeController` ignores `arch.speedMult` (Bow 1.15 vs Staff 0.95) and `dualBlades.speedMult`.

### Formula Problem 3: Dual Wield Power Spike Asymmetry
- Melee classes gain **+74% to +82% DPS** from Dual Wield (off-hand ATK + `1.25x` attack speed + 4th/5th fast 1.6x finisher step), while Bow & Staff gain only **+28%** (off-hand ATK only).
- This turns a 1.63x 1H DPS gap (`321` vs `197`) into a **2.22x DW DPS gap** (`559` vs `252`).

### Formula Problem 4: Flat Unscaled Deflect Reflection & Linear High-Floor Enemy ATK
- Reflected enemy bullets deal a flat `BALANCE.parry.reflectDamage = 32` (`CombatSystem.ts:75`), never scaling with player ATK or floor, making projectile reflection negligible past Floor 3.
- Enemy ATK scales linearly forever (`1 + (f - 1) * 0.22`: `2.98x` at Floor 10, `5.18x` at Floor 20), while `damageReducePct` from the PoE2 talent tree is unimplemented, creating steep one-shot/two-shot risk on high-floor unparryable Boss Leap attacks.

---

## 3. Most Problematic Enemy & Boss Matchups

1. **Scythe (`slash` + `shadow`) vs Both Boss Archetypes & Shield Enemies**:
   - Resisted (`0.76x`) by `boss_iron_fang` (resists `slash`), `boss_abyssal` (resists `shadow`), AND `armored_shield` (resists `slash`). Boss 2 TTK is **14.8s** vs Rapier's **5.1s** (**2.9x slower**).
2. **Warhammer / Greatsword / Battleaxe vs Bosses (`boss_iron_fang` / `boss_abyssal`)**:
   - Slow swing speed + high single-hit multiplier collides with the 6% Boss per-hit cap, negating crits, finishers, and counter multipliers.
3. **Longsword (`slash` + `physical`) vs Early Progression (Floor 1 Boss & Shield Enemies)**:
   - `0%` innate crit, `0%` innate CDR, no shield pierce or break, resisted (`0.76x`) by both `armored_shield` and `boss_iron_fang`. Strictly outclassed by Rapier and Spear in every metric.
4. **Bow & Staff vs Extended Boss Fights (Pre-Fix)**:
   - Due to BUG-03 (0 mana gained from basic attacks) + slow `2 mana/s` regen, Bow and Staff run dry on Mana/Guard after 1 skill rotation (`Q+E+R = 90/100` Guard), leaving them unable to block or cast skills unless they parry melee hits.
5. **Melee Classes vs `BossFloor2` (`archon`) Phase 2**:
   - `BLINK_MIRAGE` (teleports 118px away) + `SPIRAL_BARRAGE` + `ERUPTIONS` heavily punish short-range melee (`gauntlets` 0.84x range, `twin_daggers` 0.86x range) while `rapier`/`spear` maintain uptime.

---

## 4. Evidence-Based Priority List & Proposed AS-011 Work Packages

### P0 — Implemented Immediately (Critical Bug Fixes, Zero Design Changes)
- **Fix BUG-01**: Apply `ATK_ELIXIR_MULT` inside `Player.getAttackDamage()` (and Conduit Shrine).
- **Fix BUG-02**: Wire `poeTotals.atkPct`, `counterBonusPct`, `magicFindPct`, `xpBonusPct`, `savage_cleave` critDamageMult, and `flame_conduit` counterBonusPct in `StatCalculator.ts`.
- **Fix BUG-03**: Restore `MANA_PER_BASIC_ATTACK` when Bow/Staff release a charged/basic shot.
- **Fix BUG-04**: Apply `burn_slow` velocity reduction *after* `EnemyBase.updateAI()` so slow actually works.
- **Fix BUG-05**: Prevent `InventorySystem.switchHeroClass()` from deleting equipped weapons when bag is full.
- **Fix BUG-06**: Reset `atkPotions` and `defPotions` in `InventorySystem.initNewGame()`.
- **Fix BUG-07**: Report `effectiveKind` instead of `slot.kind` in `CampSpawner.ts` on enemy death.
- **Add Combat Integrity Vitest Suite**: Unit tests covering all 7 fixes + `StatCalculator` + `ElixirAndMana` + `EnemyBase` slow + `CampSpawner` kind + `InventorySystem` class switch safety.

### Proposed AS-011 Work Packages (Require Design Approval Before Implementation)

- **AS-011A — Combat Cap & Heavy/Burst Parity**:
  - Replace flat per-hit 6% Boss cap with a **DPS-aware or speed-normalized cap** (e.g., scaling cap by `1 / speedMult` or soft-diminishing returns above 6% HP) so Warhammer, Greatsword, Battleaxe, Staff T3, and single-hit Ultimates stop losing crits/counters to the cap.
  - Scale `parry.reflectDamage` with player ATK.
- **AS-011B — Ranged Charge & Dual Wield Parity**:
  - Re-tune `RangedChargeModel.ts` Tier 1/2/3 damage & charge curves so holding to charge rewards single-target DPS rather than halving it; apply `arch.speedMult` to charge speed.
  - Decide Dual Wield identity: either restrict off-hand Dual Wield to 1H classes (with a compensating 2H/Ranged mastery passive) OR grant Bow/Staff a proportional Dual/Quiver/Focus bonus, and fix `offHandStatRatio` on `parryBonusMs`/`moveSpeedPct`/`thorns` (BUG-08).
- **AS-011C — Talent Tree Cleanup & Unwired Stats**:
  - Resolve `origin_core` double-counting (BUG-09).
  - Implement `damageReducePct`, `manaRegenPct`, and `armorPenPct` from `poeTalentTree.ts` in `Player`/`PlayerDefense`/`DamageResolver`, and replace non-existent `goldFindPct` with a real resource stat (e.g. material/crystal yield) (BUG-10).
- **AS-011D — Skill Debuff Targeting & World Event Progression Integrity**:
  - Move `tagSkillDebuff` from cast-start player radius to actual skill hit application (BUG-11).
  - Decouple Overworld World Event Boss kills from Dungeon `maxUnlockedFloor` unlocking (BUG-12).
  - Align Chain Lightning `0.42` vs `0.65` (BUG-13) and AoE popup capped damage display (BUG-14), and remove dead ranged code in `PlayerActions.ts` (BUG-15).
- **AS-011E — Class Balance Tuning Pass (Post-Formula Fixes)**:
  - Re-run the 12-class benchmark after AS-011A/B/C, then tune outliers (`rapier`/`gauntlets` top-end vs `longsword`/`scythe`/`warhammer` bottom-end) with targeted multiplier/affinity adjustments.
