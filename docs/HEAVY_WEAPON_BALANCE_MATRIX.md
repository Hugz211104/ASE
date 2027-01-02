# Aether Spire — Heavy Weapon Balance Matrix (AS-011A.2)

**Scope:** Evaluates heavy weapon parity (`warhammer`, `greatsword`, `battleaxe`) and burst casters (`staff_T2`, `staff_T3`) against fast melee benchmarks (`rapier`, `gauntlets`) strictly from the AS-011A Boss cap rework — with **zero** base weapon damage buffs.

---

## 1. Weapon Identity & Performance Bands

| Archetype | Speed Mult | Damage Mult | Step 3 Cadence | Boss 1 Soft / Hard Cap (% HP) | Intended Role |
|---|---:|---:|---:|---|---|
| `gauntlets` | 1.52 | 0.96 | 197ms | 5.1% / 7.4% | Rapid flurry, high uptime, low per-hit burst |
| `rapier` | 1.38 | 1.04 | 217ms | 5.2% / 7.6% | Precision pierce & deflect duelist |
| `battleaxe` | 0.80 | 1.32 | 375ms | 7.0% / 10.2% | Wide 360° cleave & shield breaker |
| `greatsword` | 0.72 | 1.45 | 417ms | 7.5% / 10.8% | Heavy sweeping cleave, high single-swing impact |
| `warhammer` | 0.68 | 1.52 | 441ms | 7.7% / 11.2% | Armor-crushing blunt impact, highest melee burst |
| `staff_T3` | 0.95 | 1.24 × 2.65 | 1660ms | 9.9% / 12.5% | Long-windup high-radius arcane nuke |

---

## 2. Measured Parity Before vs After AS-011A

**Condition:** Floor 3 Epic +5 (`ATK=59`), 5 seeds (`1001..5005`), 60s window.

### Boss 1 (`boss_iron_fang`, HP=1892 — Weak to `blunt`/`magic` + `ice`/`lightning`; Resists `slash` + `fire`)
| Class | Counter | Baseline Sim DPS | AS-011A Sim DPS | Delta | Finisher NC / Crit (Before → After) |
|---|---:|---:|---:|---:|---|
| `rapier` | 1.00x | 499 | 492 | -1% | 77/111 → 77/102 |
| `gauntlets` | 1.00x | 502 | 497 | -1% | 71/103 → 71/99 |
| `warhammer` | **1.45x** | 308 | **387** | **+26%** | 113/113 → **160/175** |
| `greatsword` | 0.76x | 236 | 241 | +2% | 94/113 → **94/137** |
| `battleaxe` | 0.76x | 244 | 246 | +1% | 86/113 → **86/124** |
| `staff_T2` | 1.00x | 107 | **145** | **+36%** | 113/113 → **143/192** |
| `staff_T3` | 1.00x | 68 | **116** | **+70%** | 113/113 → **189/203** |

### Boss 2 (`boss_abyssal`, HP=3628 — Weak to `pierce`/`magic` + `holy`/`fire`; Resists `shadow`)
| Class | Counter | Baseline Sim DPS | AS-011A Sim DPS | Delta | Finisher NC / Crit (Before → After) |
|---|---:|---:|---:|---:|---|
| `rapier` | 1.45x | 735 | 735 | 0% | 111/161 → 111/161 |
| `gauntlets` | 1.28x | 646 | 646 | 0% | 91/131 → 91/131 |
| `warhammer` | 1.00x | 316 | 316 | 0% | 130/189 → 130/189 |
| `greatsword` | 1.28x | 403 | 406 | +1% | 159/217 → **159/230** |
| `battleaxe` | 1.28x | 416 | 416 | 0% | 145/210 → 145/210 |
| `staff_T2` | 1.45x | 197 | **215** | **+9%** | 207/217 → **207/300** |
| `staff_T3` | 1.45x | 131 | **182** | **+39%** | 217/217 → **281/369** |

---

## 3. Conclusions for Subsequent Phases

- The Boss cap distortion is now **fully isolated and resolved**: heavy weapons retain higher per-hit impact (`160–175` vs `71–102`), crits and elemental counters are no longer discarded, and fast weapons did not gain burst inflation.
- Remaining sustained DPS gaps between `rapier`/`gauntlets` and `warhammer`/`greatsword`/`battleaxe` on neutral matchups (e.g., Boss 2 `316` vs `646`) are caused by base `speedMult * damageMult` ratios and Dual Wield scaling — intentionally deferred to **AS-011B** and **AS-011E** per scope restrictions.
