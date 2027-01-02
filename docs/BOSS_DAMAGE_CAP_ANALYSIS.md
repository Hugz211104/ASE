# Aether Spire — Boss Damage Cap Analysis (AS-011A.1)

## 1. Problem Statement

The legacy `capEnemyHitDamage()` enforced a flat hard ceiling of `floor(maxHp * 0.06)` on every hit against Bosses regardless of attack cadence, charge duration, or skill cooldown. Under mid-game gear (Floor 3 Epic +5, `59 ATK`), slow heavy weapons (`warhammer` 1.45x counter on Boss 1), charged spells (`staff_T2`/`staff_T3`), and single-hit ultimates (`vorpal`) all collided with `113 dmg` (`6.0%` of `1892 HP`), discarding 100% of critical hit and counter scaling while fast multi-hit weapons (`rapier`, `gauntlets`) stayed beneath the cap.

---

## 2. Benchmarked Approaches

**Benchmark Condition:** Floor 3 Epic +5 weapon (`baseAtk=32`, `+8% Crit`) + Epic +5 armor, 0 talents (`ATK=59`), 5 deterministic Mulberry32 seeds (`1001, 2002, 3003, 4004, 5005`), 60-second combat windows. Target: Boss 1 (`boss_iron_fang`, `HP=1892`, 6% = `113`).

- **Baseline:** Flat hard cap `floor(maxHp * 0.06)`.
- **Approach A (Soft Diminishing Cap):** `100%` up to `6%` HP; excess compressed via `T + (H - T) * (E / (E + 1.25*T))`, `H = 12%` HP.
- **Approach B (Speed-Normalized Hard Cap):** `floor(maxHp * 0.06 / clamp(speedMult, 0.65, 1.45))`.
- **Approach C (Hybrid Cadence-Aware Diminishing Cap — SELECTED):**
  - `cadenceFactor = clamp((cadenceMs / 280)^0.55, 0.85, 1.65)`
  - `softThresh = maxHp * 0.06 * cadenceFactor`
  - `hardCap = floor(maxHp * clamp(0.06 * cadenceFactor * 1.45, 0.06, 0.125))`
  - `raw <= softThresh` → `round(raw)`; `raw > softThresh` → `softThresh + (hardCap - softThresh) * (excess / (excess + 1.1 * softThresh))`

---

## 3. Side-by-Side Benchmark Results (Boss 1, HP = 1892)

| Build | Baseline DPS / TTK | Approach A DPS / TTK | Approach B DPS / TTK | **Approach C (Prod) DPS / TTK** |
|---|---|---|---|---|
| `rapier` | 499 / 3.8s | 505 / 3.7s | 468 / 4.0s | **492 / 3.8s** (`-1%`) |
| `gauntlets` | 502 / 3.8s | 504 / 3.8s | 464 / 4.1s | **497 / 3.8s** (`-1%`) |
| `warhammer` | 308 / 6.2s | 386 / 4.9s | 408 / 4.6s | **387 / 4.9s** (`+26%`) |
| `greatsword` | 236 / 8.0s | 239 / 7.9s | 241 / 7.9s | **241 / 7.9s** (`+2%`) |
| `battleaxe` | 244 / 7.8s | 246 / 7.7s | 246 / 7.7s | **246 / 7.7s** (`+1%`) |
| `staff_T2` | 107 / 17.7s | 131 / 14.4s | 112 / 16.9s | **145 / 13.0s** (`+36%`) |
| `staff_T3` | 68 / 27.8s | 96 / 19.7s | 72 / 26.4s | **116 / 16.3s** (`+70%`) |
| `VORPAL_ULT` (NC/Crit) | 113 / 113 (6.0%/6.0%) | 140 / 164 (7.4%/8.7%) | 156 / 162 (8.2%/8.6%) | **156 / 190 (8.2%/10.0%)** |
| `EXTREME_99999` (fast/slow) | 6.0% / 6.0% | 12.0% / 12.0% | 4.1% / 8.8% | **7.4% / 12.5%** |

---

## 4. Selection Rationale (Why Approach C Is Most Stable)

1. **Beats Approach A on Burst Safety:** Approach A gives fast weapons (`0.14s` jab) the same `12.0%` extreme ceiling as a `1.45s` Tier 3 charge — risking burst inflation under Frenzy Shrine + high ATK. Approach C bounds fast hits to `7.4%` max while allowing slow heavy/burst hits up to `12.5%`.
2. **Beats Approach B on Charged Spells & Crits:** Approach B uses weapon `speedMult` (`staff = 0.95`), so it fails to help `staff_T2`/`staff_T3` (`72 DPS` vs `116 DPS`) and retains a hard cliff that still zeroes out Warhammer crits (`166 / 166`).
3. **Zero Regression on Normal/Elite & Backwards-Compatible:** Normal (`30%`) and Elite (`14%`) paths are untouched; callers omitting `hitCadenceMs` default safely to `280ms` (`6.0%` soft / `8.7%` hard ceiling).
