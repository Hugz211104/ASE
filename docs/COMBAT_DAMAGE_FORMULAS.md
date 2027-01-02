# Aether Spire — Complete Combat Damage Formulas

This document records the verified execution order and exact production formulas of the Aether Spire combat pipeline as of AS-011A.

---

## 1. Execution Order (Player → Enemy)

1. **Stat Aggregation (`src/items/StatCalculator.ts`):**
   - `baseAtk = 14`, `baseCrit = 0.05`, `baseCritDmg = 1.45`.
   - Item scaling: `itemMult = (1 + upgradeLevel * 0.08) * (1 + stars * 0.18)`.
   - Off-hand ratio: `0.45` when `dualBladesActive` (mainHand + offHand equipped).
   - Add weapon archetype innate `bonusCrit`, `bonusCdr`, `bonusLifesteal`, legacy talents, PoE2 85-node totals, and class per-point bonuses.
2. **Runtime Effective ATK (`src/entities/Player.ts`, `src/combat/ElixirAndMana.ts`):**
   - `effectiveAtk = computeEffectiveAttackDamage(this.atk, atkElixirMs > 0)` = `max(1, round(atk * (elixir ? 1.30 : 1.0)))`.
3. **Attack / Skill Base Damage:**
   - Melee combo (`PlayerActions.ts`): `effectiveAtk * step.damageMult * arch.damageMult`, `hitCadenceMs = step.durationMs / spd`.
   - Ranged charge (`RangedChargeController.ts`): `effectiveAtk * arch.damageMult * spec.damageMult`, `hitCadenceMs = heldMs + recoveryMs`.
   - Active skills (`SkillsSlotQ/E/R.ts`): `effectiveAtk * skillMult * getSkillRankDamageMult(rank)`.
   - Reflected projectile (`CombatSystem.ts`): `computeReflectedProjectileDamage(effectiveAtk, incomingBulletDamage)` with `skipCritAndCounter: true`.
4. **Crit, Counter & Execute (`src/combat/DamageResolver.ts`):**
   - If `skipCritAndCounter` is `true`: `isCrit = false`, `counter.mult = 1.0`, `isExecute = false`.
   - Otherwise:
     - `isCrit = Math.random() < player.getCritChance()` (capped at `0.95` with Frenzy/Momentum).
     - `counter = computeCounterMultiplier(atkElem, atkCat, enemy.monsterTag, counterBonusPct)`:
       - `score >= 2` → `1.45 + counterBonusPct`
       - `score == 1` → `1.28 + counterBonusPct`
       - `score == 0` → `1.00`
       - `score <= -1` → `0.76`
     - `isExecute = hasAspect('executioner') && enemy.hpRatio < 0.35` (`1.28x`).
   - `rawAmount = (isCrit ? baseDamage * critDamageMult : baseDamage) * counter.mult * (isExecute ? 1.28 : 1.0)`.
5. **Shield Enemy Frontal Block (`src/entities/ShieldEnemy.ts`):**
   - If `!isStaggered && shieldBrokenMs <= 0 && !piercesShield` and incoming angle within `±60°` of facing: damage reduced to `max(1, round(rawAmount * 0.20))`, returns `{ blocked: true }` (skips lifesteal/aspects/combo).
6. **Target Vulnerability & Damage Cap (`src/entities/EnemyBase.ts` → `src/config/enemyBalance.ts`):**
   - `baseRaw = isStaggered ? rawAmount * 1.5 : rawAmount`
   - `raw = armorBreakMs > 0 ? baseRaw * 1.25 : baseRaw`
   - `finalDmg = capEnemyHitDamage(raw, maxHp, tier, { hitCadenceMs })`:
     - **Normal:** `min(round(raw), floor(maxHp * 0.30))`
     - **Elite:** `min(round(raw), floor(maxHp * 0.14))`
     - **Boss (AS-011A Hybrid Cap):**
       - `cadenceFactor = clamp((clamp(hitCadenceMs ?? 280, 100, 2000) / 280)^0.55, 0.85, 1.65)`
       - `softThresh = max(1, maxHp * 0.06 * cadenceFactor)`
       - `hardCap = max(1, floor(maxHp * clamp(0.06 * cadenceFactor * 1.45, 0.06, 0.125)))`
       - If `raw <= softThresh`: `clamp(round(raw), 1, hardCap)`
       - Else: `clamp(round(softThresh + (hardCap - softThresh) * ((raw - softThresh) / (raw - softThresh + 1.1 * softThresh))), 1, hardCap)`
7. **Post-Hit Effects (`DamageResolver.ts`):** Lifesteal, Vampiric Frenzy (every 4th hit), Chain Lightning (`0.42x ATK`), Frost Shatter (`0.45x ATK` on crit), Inferno Nova (`1.30x ATK` on kill), Katana delayed phantom (`0.30x baseDamage`).

---

## 2. Enemy Scaling & Player Defense Formulas

- **Enemy HP Scale:** `floorMult * overgearMult` where `floorMult = 1 + (f - 1) * 0.68 + (f - 1)^1.32 * 0.14`.
- **Enemy ATK Scale:** `1 + (f - 1) * 0.22` (Elites multiply by `1.5x`).
- **Player Damage Taken (`Player.ts`):** `max(1, round(amount * (attacker.isWeakened ? 0.7 : 1) * (aegisShrine ? 0.55 : 1) * (defElixir ? 0.65 : 1)))`.
- **Projectile Reflection (`ElixirAndMana.ts`):** `max(1, round(12 + 0.85 * effectiveAtk + 0.50 * incomingBulletDamage))`.
