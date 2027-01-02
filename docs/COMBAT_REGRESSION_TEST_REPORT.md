# Aether Spire — Combat Regression Test Report (AS-011A)

## 1. New Production Test Suite

**File:** `src/combat/CombatFormulaRegression.test.ts` (8 tests) — imports and exercises real production functions (`capEnemyHitDamage`, `computeReflectedProjectileDamage`, `computeEffectiveAttackDamage`, `computeCounterMultiplier`, `computePlayerStats`, `getChargedShotSpec`, `ENEMY_BALANCE`, `WEAPON_ARCHETYPES`).

### Test Coverage Matrix
| # | Test Case | Production Target | Status |
|---|---|---|---|
| 1 | Damage below Boss soft threshold passes unchanged | `capEnemyHitDamage` | PASS |
| 2 | Smooth diminishing returns above soft threshold + extreme burst (`999,999`) bounded | `capEnemyHitDamage` | PASS |
| 3 | Slow heavy (`warhammer`) & Ultimate (`vorpal`) beat fast multi-hit (`gauntlets`) at Boss cap; extreme burst stays `<= 12.5%` HP | `capEnemyHitDamage` | PASS |
| 4 | Crit & counter differentiation preserved on Warhammer and Vorpal Ultimate vs Boss 1 | `capEnemyHitDamage`, `computeCounterMultiplier`, `computePlayerStats` | PASS |
| 5 | Normal (`30%`) and Elite (`14%`) flat caps preserved with zero regression | `capEnemyHitDamage` | PASS |
| 6 | Zero, negative, `NaN`, and `Infinity` damage/HP edge cases return `0` safely | `capEnemyHitDamage` | PASS |
| 7 | Projectile reflection scales with ATK, ATK Elixir, and floor; never trivializes Floor 20 Boss; handles zero/negative/NaN inputs | `computeReflectedProjectileDamage`, `computeEffectiveAttackDamage` | PASS |
| 8 | 5-seed Mulberry32 deterministic simulation (`1001, 2002, 3003, 4004, 5005`, 60s window) confirms Warhammer (`+26%`) & Staff T3 (`+70%`) Boss gains | `capEnemyHitDamage`, `getChargedShotSpec` | PASS |

---

## 2. Deterministic Simulation Methodology

- **PRNG:** Mulberry32 seeded with `[1001, 2002, 3003, 4004, 5005]` (5 independent repetitions per build).
- **Fixed Conditions:** Floor 3 Epic +5 weapon (`baseAtk=32`, `+8% Crit`) + Epic +5 armor, 0 talents (`ATK=59`), 60-second sustained rotation, Boss 1 (`HP=1892`) & Boss 2 (`HP=3628`).
- **Theoretical vs Simulated Convergence:** Across all 6 tested weapon profiles, 5-seed simulated DPS converged within `±1 DPS` of theoretical expected DPS (e.g., Warhammer Boss 1: theoretical `387`, simulated `387`; Rapier Boss 1: theoretical `491`, simulated `492`).

---

## 3. Project Validation Gate Results

Executed `npm.cmd run check`:
- `tsc --noEmit`: **PASS** (0 errors)
- `node tools/check_hygiene.mjs`: **PASS** (166 non-test `.ts` files, 0 violations)
- `vitest run`: **PASS** (43 test files, 134 tests passing)
- `vite build`: **PASS** (production bundle built cleanly)
