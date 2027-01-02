# Aether Spire — Projectile Reflection Analysis (AS-011A.3)

## 1. Legacy Defect Analysis

In `src/combat/CombatSystem.ts`:
1. `spawnReflectedBullet()` hardcoded `damage: BALANCE.parry.reflectDamage` (`32`), never scaling with player ATK or dungeon floor. By Floor 10, `32` damage was `3.1%` of a normal ranged mob's HP and `0.2%` of a Boss's HP.
2. `handleReflectedBulletEnemyHit()` routed reflected bullets directly into `DamageResolver.applyDamageToEnemy()` without a suppression flag, causing reflected enemy bullets to roll **player Critical Hits**, **Executioner (+28%)**, and **Elemental / Weapon-Category Counter multipliers** from the player's currently equipped mainHand weapon.

---

## 2. AS-011A Scaling Formula & Safety Invariants

**Formula (`src/combat/ElixirAndMana.ts` → `computeReflectedProjectileDamage`):**
$$\text{ReflectDamage} = \max\Big(1,\ \text{round}\big(12 + 0.85 \times \text{EffectiveATK} + 0.50 \times \text{IncomingBulletDamage}\big)\Big)$$

- **Respects existing ATK modifiers:** Uses `player.getAttackDamage()` (gear, upgrades, stars, runes, talents, and active ATK Elixir).
- **No unintended crit/counter multipliers:** `spawnReflectedBullet()` attaches `style.skipCritAndCounter = true`, which disables crit rolls, Executioner, and weapon element/category counter multipliers in `DamageResolver.applyDamageToEnemy()`.
- **No recursive reflection loops:** Reflected projectiles are spawned strictly into `this.playerBullets` (marked `isReflected: true`), never `this.enemyBullets`. `ZoneManager.bindColliders()` overlaps `player` only with `enemyBullets` and overlaps `playerBullets` only with enemies/bosses/walls.
- **Enemy projectile behavior preserved:** `enemyBullets` speed, damage, lifetime, and block/hurt handling remain completely unchanged.

---

## 3. Floor-by-Floor Scaling Verification (Measured from Production Code)

| Floor | Typical Player ATK | Incoming Bullet | Old Flat | **New Reflected DMG** | % of Ranged Mob HP (post-30% cap) | % of Boss 2 HP (post-cap) |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 24 | 13 | 32 | **39** | 29.3% | 3.05% |
| 3 | 45 | 19 | 32 | **60** | 24.1% | 1.73% |
| 5 | 65 | 24 | 32 | **79** | 17.2% | 1.24% |
| 10 | 120 | 39 | 32 | **134** | 12.1% | 0.87% |
| 20 | 220 | 67 | 32 | **233** | 9.4% | 0.68% |
| 50 | 520 | 153 | 32 | **531** | 7.4% | 0.53% |

Reflection stays meaningful against ranged mobs from Floor 1 (`29.3%`) through Floor 50 (`7.4%`), and rewards Boss projectile parries with `0.5%–3.0%` chip damage without ever trivializing Boss fights.
