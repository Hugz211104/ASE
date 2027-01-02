# Aether Spire — AS-011A Implementation Report

**Milestone:** AS-011A — Combat Damage Foundation & Boss Hit Cap Rework  
**Branch:** `feature/gameplay-overhaul`  
**Priority:** P0 — Combat Formula Integrity

---

## 1. Executive Summary

AS-011A resolves the two structural combat damage formula defects identified in `docs/GAMEPLAY_AUDIT.md` and `docs/COMBAT_BALANCE_REPORT.md` without performing broad class damage buffs, skill redesigns, or save schema migrations:

1. **Boss Per-Hit Damage Cap Rework (Approach C — Hybrid Cadence-Aware Diminishing Cap):** Replaced the flat `6%` Boss hard cliff in `capEnemyHitDamage()` (`src/config/enemyBalance.ts`) with a cadence-aware soft threshold + smooth hyperbolic diminishing returns up to a cadence-bounded hard ceiling (max `12.5%` HP). Normal (`30%`) and Elite (`14%`) caps remain unchanged.
2. **ATK-Scaled Projectile Reflection:** Replaced the flat `32` damage parry reflection in `CombatSystem.ts` with `computeReflectedProjectileDamage(playerAtk, incomingBulletDamage)` (`src/combat/ElixirAndMana.ts`), coupled with `skipCritAndCounter: true` in `DamageResolver.ts` to block unintended crit/counter multipliers and guarantee zero recursive reflection loops.
3. **Deterministic Combat Regression Suite:** Added `src/combat/CombatFormulaRegression.test.ts` testing real production functions (`capEnemyHitDamage`, `computeReflectedProjectileDamage`, `computePlayerStats`, `computeCounterMultiplier`, `computeEffectiveAttackDamage`, `getChargedShotSpec`) plus 5-seed Mulberry32 deterministic combat simulations.

---

## 2. Files Modified & Created

- **Modified (Production Code):**
  - `src/config/enemyBalance.ts` — Added `bossHybridCap` config, `DamageCapContext`, and Hybrid Boss Cap logic + NaN/zero/negative guards in `capEnemyHitDamage()`.
  - `src/config/balance.ts` — Added `reflectBaseDamage: 12`, `reflectAtkScale: 0.85`, `reflectIncomingScale: 0.5` under `BALANCE.parry`.
  - `src/combat/ElixirAndMana.ts` — Added pure `computeReflectedProjectileDamage(playerAtk, incomingBulletDamage)`.
  - `src/combat/DamageResolver.ts` — Added `hitCadenceMs` and `skipCritAndCounter` to `HitStyleOpts`; forwarded `hitCadenceMs` to `enemy.takeHit()`; suppressed crit/execute/counter rolls when `skipCritAndCounter` is set.
  - `src/combat/CombatSystem.ts` — Wired `computeReflectedProjectileDamage()` on projectile parry, tagged reflected bullets with `isReflected: true` and `skipCritAndCounter: true`.
  - `src/combat/PlayerActions.ts` — Passed actual swing duration (`totalDur`) as `hitCadenceMs`.
  - `src/combat/RangedChargeController.ts` — Passed actual charge + recovery time (`heldMs + recoveryMs`) as `hitCadenceMs`.
  - `src/combat/skills/SkillsSlotR.ts` — Passed Vorpal Ultimate total cast window (`640ms`) as `hitCadenceMs`.
  - `src/entities/EnemyBase.ts`, `ShieldEnemy.ts`, `BossFloor1.ts`, `BossFloor2.ts` — Threaded optional `hitCadenceMs` into `capEnemyHitDamage()`.
- **Modified / Created (Tests & Docs):**
  - `src/combat/CombatFormulaRegression.test.ts` (new, 8 test cases)
  - `src/items/InventorySystem.test.ts` (updated Boss cap assertion to match Hybrid Cap ceiling)
  - `docs/AS011A_IMPLEMENTATION_REPORT.md`, `docs/BOSS_DAMAGE_CAP_ANALYSIS.md`, `docs/COMBAT_DAMAGE_FORMULAS.md`, `docs/HEAVY_WEAPON_BALANCE_MATRIX.md`, `docs/PROJECTILE_REFLECTION_ANALYSIS.md`, `docs/COMBAT_REGRESSION_TEST_REPORT.md`

---

## 3. Before / After Benchmark Summary (Boss 1: `boss_iron_fang`, HP=1892, Floor 3 Epic +5 Gear)

| Build | Baseline Sim DPS | AS-011A Sim DPS | DPS Delta | Baseline TTK | AS-011A TTK | Finisher / Hit (NC/Crit) |
|---|---:|---:|---:|---:|---:|---|
| `rapier` | 499 | 492 | -1% | 3.8s | 3.8s | 77/111 → 77/102 |
| `gauntlets` | 502 | 497 | -1% | 3.8s | 3.8s | 71/103 → 71/99 |
| `warhammer` | 308 | 387 | **+26%** | 6.2s | **4.9s** | 113/113 → **160/175** |
| `greatsword` | 236 | 241 | +2% | 8.0s | 7.9s | 94/113 → **94/137** |
| `battleaxe` | 244 | 246 | +1% | 7.8s | 7.7s | 86/113 → **86/124** |
| `staff_T2` | 107 | 145 | **+36%** | 17.7s | **13.0s** | 113/113 → **143/192** |
| `staff_T3` | 68 | 116 | **+70%** | 27.8s | **16.3s** | 113/113 → **189/203** |
| `VORPAL_ULT` | — | — | **+68% crit** | 6.0%/6.0% HP | **8.2%/10.0% HP** | 113/113 → **156/190** |

---

## 4. Regression Protection & Scope Compliance

- **Save Schema:** Zero changes (`SAVE_VERSION` untouched).
- **Normal & Elite Balance:** 100% preserved (`30%` Normal, `14%` Elite flat caps unchanged).
- **Scope Boundaries Respected:** No AS-011B/C/D/E changes, no broad class damage buffs, no skill/class redesigns, pushed to `feature/gameplay-overhaul` (not `main`).
