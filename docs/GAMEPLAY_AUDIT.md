# Aether Spire — Complete Gameplay Integrity Audit

**Audit Scope:** Full repository gameplay systems (`src/config/`, `src/combat/`, `src/entities/`, `src/items/`, `src/world/`, `src/scenes/`).  
**Baseline Validation:** `vitest run` — 41 test files, 122/122 tests passing prior to fixes.  
**Policy:** Evidence-only audit from actual source code. No invented stats, no arbitrary balance tuning, no unapproved class identity changes.

---

## 1. Discovered Player Classes (12 Actual Classes)

Source: `src/config/heroClasses.ts`, `src/config/weaponsConfig.ts`, `src/config/skillsConfig.ts`, `src/config/classTalentTrees.ts`.

Every class is 1:1 locked to a `WeaponType` (`isWeaponAllowedForClass(classId, weaponType)` enforces `weaponType === classId`), has 3 starter skills (Q/E/R), 6 allowed active skills out of 18 total, a per-point class passive profile (`CLASS_TALENT_PROFILES`), and an 85-node PoE2 constellation tree (`poeTalentTree.ts`).

| # | Class ID | Name (EN / VI) | Category | Default Element | Speed | Damage | Range | Arc | Innate Crit | Innate CDR | Extra Steps / Special | Shield Interaction | Starter Q / E / R |
|---|---|---|---|---|---:|---:|---:|---:|---:|---:|---|---|---|
| 1 | `longsword` | Swordsman / Kiếm Sĩ | `slash` | `physical` | 1.00 | 1.08 | 1.02 | 1.02 | 0% | 0% | Standard 3-hit | None | `gale_dash` / `quad_nova` / `crimson_tempest` |
| 2 | `greatsword` | Vanguard / Đại Kiếm Sĩ | `slash` | `fire` | 0.72 | 1.45 | 1.36 | 1.30 | 4% | 0% | Heavy impact | Finisher breaks | `molten_spear` / `earth_spikes` / `judgement_of_heaven` |
| 3 | `katana` | Ronin / Kiếm Khách | `slash` | `shadow` | 1.24 | 1.08 | 1.16 | 0.96 | 10% | 4% | Finisher +30% delayed phantom | None | `thunder_blink` / `quad_nova` / `abyssal_void_slash` |
| 4 | `battleaxe` | Berserker / Cuồng Chiến | `slash` | `fire` | 0.80 | 1.32 | 1.14 | 1.40 | 7% | 0% | 360° circle finisher | Finisher breaks | `whirlwind_tempest` / `earth_spikes` / `crimson_tempest` |
| 5 | `spear` | Lancer / Thương Sĩ | `pierce` | `lightning` | 1.08 | 1.14 | 1.52 | 0.58 | 6% | 0% | Thrust kinematics | Pierces shield | `gale_dash` / `glacial_lotus` / `judgement_of_heaven` |
| 6 | `twin_daggers` | Assassin / Sát Thủ | `pierce` | `shadow` | 1.40 | 0.92 | 0.86 | 0.92 | 14% | 8% | +1 combo step (4-hit) | None | `thunder_blink` / `quad_nova` / `abyssal_void_slash` |
| 7 | `warhammer` | Paladin / Thiết Chùy | `blunt` | `lightning` | 0.68 | 1.52 | 1.18 | 1.35 | 5% | 0% | Heavy AoE smash finisher | Pierces + breaks | `molten_spear` / `healing_sanctuary` / `judgement_of_heaven` |
| 8 | `scythe` | Reaper / Tử Thần | `slash` | `shadow` | 0.94 | 1.16 | 1.44 | 1.65 | 8% | 4% | +5% innate Lifesteal | Finisher breaks | `whirlwind_tempest` / `glacial_lotus` / `abyssal_void_slash` |
| 9 | `rapier` | Duelist / Kiếm Vũ | `pierce` | `holy` | 1.38 | 1.04 | 1.24 | 0.56 | 16% | 6% | +1 combo step (4-hit) | Pierces shield | `gale_dash` / `quad_nova` / `solar_laser_beam` |
| 10 | `bow` | Ranger / Cung Thủ | `pierce` | `ice` | 1.15 | 1.28 | 1.00 | 1.00 | 16% | 5% | 3-tier hold-to-charge arrows | Pierces + T3 breaks | `arrow_barrage` / `rain_of_arrows` / `piercing_gale_shot` |
| 11 | `staff` | Archmage / Pháp Sư | `magic` | `fire` | 0.95 | 1.24 | 1.00 | 1.00 | 8% | 14% | 3-tier hold-to-charge AoE bolts | Pierces + T2/T3 breaks | `fireball_volley` / `meteor_cataclysm` / `solar_laser_beam` |
| 12 | `gauntlets` | Brawler / Võ Sư | `blunt` | `fire` | 1.52 | 0.96 | 0.84 | 1.08 | 11% | 6% | +1 combo step (4-hit) | Finisher breaks | `thunder_blink` / `earth_spikes` / `crimson_tempest` |

---

## 2. Discovered Enemies, Elites, and Bosses

### 2.1 Normal Enemy Types
- **3 Base Combat Archetypes** (`src/entities/MeleeEnemy.ts`, `RangedEnemy.ts`, `ShieldEnemy.ts`; stats in `src/config/enemyBalance.ts`):
  1. `melee` (`beast_melee`): Base HP `115`, ATK `15`, Speed `80`, Telegraph `400ms`, Lunge `230 px/s`, Cooldown `950ms`.
  2. `ranged` (`agile_ranged`): Base HP `92`, ATK `13`, Speed `62`, Kites at `105–175px`, Fire CD `1650ms`, Projectile `155 px/s`.
  3. `shield` (`armored_shield`): Base HP `165`, ATK `17`, Speed `62`, Frontal `±60°` shield reduces non-piercing hits to `20%`, Shield Break `2500ms`.
- **10 Distinct Normal Monster Species** (`src/config/monsterArchetypes.ts`) mapped onto those 3 base AI classes:
  - Floor 1+ pool: `slime` (Crimson Raider, melee, 0.82x HP / 0.78x ATK), `goblin` (Bone Swordsman, melee, 0.96x / 0.94x), `skeleton` (Gilded Skeleton, melee, 1.08x / 1.04x), `wolf` (Flame Archer, ranged, 0.95x / 1.08x).
  - Floor 2+ pool: `snake` (Void Archer, ranged, 0.96x / 1.12x), `centipede` (Sun-Forged Spearman, shield, 1.24x / 1.08x), `orc` (Crimson Berserker, shield, 1.44x / 1.26x), `frost_sentinel` (Frost Sentinel, shield, 1.35x / 1.18x).
  - Floor 3+ pool: `shadow_lancer` (Shadow Lancer, shield, 1.38x / 1.24x), `void_cultist` (Abyssal Cultist, ranged, 1.10x / 1.22x).
- **1 Special Non-Combatant Overworld Mob**: `TreasureGoblin` (`src/world/WorldShrines.ts`), base HP `95 * (1 + (floor - 1) * 0.35)`, flees at `112 px/s`, 20% spawn chance per Overworld visit.

### 2.2 Elite Types (3 Archetype Variants)
Source: `src/entities/EnemyBase.ts`, `src/config/worldConfig.ts`, `src/world/CampSpawner.ts`.
- Elites apply `eliteHpMult: 3.0`, `eliteAtkMult: 1.5`, `eliteScale: 1.35`, `damageCapRatio.elite: 0.14`, purple aura, and drop `boss_core` (1st per floor), `2x crystal_shard`, 50% gear roll, 25% rune, 15% skill scroll.
- `CampSpawner.ts` defines visual/AI variants for all **3 `EnemyKind` values** (`melee` → `w4_mob_warrior_red`, `ranged` → `w4_mob_monk_purple`, `shield` → `w4_mob_lancer_black`). In default `WORLD_CONFIG.field.camps`, `camp_elite` spawns 1 `shield` Elite (`isElite: true`).

### 2.3 Bosses (2 AI Engines, 4 Dungeon Boss Themes + 2 Overworld World Event Bosses)
Source: `src/entities/BossFloor1.ts`, `src/entities/BossFloor2.ts`, `src/world/BossArenaThemes.ts`, `src/world/WorldEventEncounterManager.ts`.
- **2 Boss AI Engines**:
  1. `BossFloor1` (`warlord` engine): Base HP `980`, Speed `76`, Phase 2 at `<=45% HP` (`1.25x` speed). Kit: `CLEAVE` (24 dmg), `DELAYED_COMBO` (2–3 hits × 0.92×24), `FEINT_BLINK` (teleports behind player, 1.15×24), `LEAP_SLAM` (**Gold unparryable** 28 dmg + 8 radial bullets × 15 dmg), `DOUBLE_DASH` (2–3 dashes × 22 dmg).
  2. `BossFloor2` (`archon` engine): Base HP `1280`, Speed `74`, Phase 2 at `<=45% HP` (`1.25x` speed + roar 10 dmg). Kit: `SWEEP` (2-hit × 26 dmg), `BLINK_MIRAGE` (flank blink + 3-bolt fan × 16), `BREATH_FIRE` (3 waves × 5 bolts × 16), `SPIRAL_BARRAGE` (3–4 waves × 6 bolts × 16), `LEAP_CRUSH` (**Gold unparryable** 30 dmg), `ERUPTIONS` (3 delayed ground blasts × 26 dmg).
- **4 Cycling Dungeon Boss Arena Themes** (`(floor - 1) % 4`):
  1. Floor 1/5/…: **Crimson Warlord** (`warlord`, `boss_iron_fang`)
  2. Floor 2/6/…: **Void Archon** (`archon`, `boss_abyssal`)
  3. Floor 3/7/…: **Obsidian Lancer** (`warlord`, `boss_iron_fang`)
  4. Floor 4/8/…: **Bone Sovereign** (`archon`, `boss_abyssal`)
- **2 Named Overworld World Event Bosses** (`WorldEventEncounterManager.ts`, running on `BossFloor1` engine with `0.65x HP`, `0.85x ATK`):
  1. **Ancient Treant Elite Leader** (`evt_deepwood_elite_hunt`)
  2. **Alpha Night Wolf Leader** (`evt_wolf_pack_hunt`)

---

## 3. Complete Combat Calculation Pipeline Audit

1. **Stat Aggregation (`src/items/StatCalculator.ts`)**:
   - Base: `atk=14`, `maxHp=100`, `critChance=0.05`, `critDamageMult=1.45`, `maxGuard=100`, `parryWindowMs=220`.
   - Item scaling: `mult = (1 + upgradeLevel * 0.08) * (1 + stars * 0.18)`; passive stats scale by `1 + stars * 0.15`.
   - Off-hand scaling: `offHandStatRatio = 0.45` when `dualBladesActive`.
   - Class weapon archetype innate bonuses (`bonusCrit`, `bonusCdr`, `bonusLifesteal`).
   - Legacy 22-node talent block (`TALENT_NODES`) + 85-node PoE2 tree (`computePoeTreeTotals`) + Class per-point bonus (`computeClassTalentBonus`).
   - Caps: `critChance <= 0.85` (player runtime `<= 0.95` with Frenzy/Momentum), `cdr <= 0.55`, `lifesteal <= 0.28`, `moveSpeedPct <= 0.75`, `attackSpeedPct <= 0.85`, `thorns <= 1.50`.
2. **Player Damage Resolution (`src/combat/DamageResolver.ts` → `EnemyBase.takeHit/takeDamage`)**:
   - `raw = (isCrit ? baseDamage * critDamageMult : baseDamage) * counter.mult * (isExecute ? 1.28 : 1.0)`
   - `ShieldEnemy.takeHit`: if frontal (`±60°`), not staggered, not shield-broken, and `!piercesShield`, reduces to `20%` and returns `blocked: true` (blocks lifesteal, aspects, combo bump).
   - `EnemyBase.takeDamage`: applies `staggerDamageMult (1.5x)` if staggered, `armor_break (1.25x)` if debuffed, then **clamps via `capEnemyHitDamage`**:
     - Normal: `floor(maxHp * 0.30)` (min 4 hits to kill)
     - Elite: `floor(maxHp * 0.14)` (min 8 hits to kill)
     - Boss: `floor(maxHp * 0.06)` (min 17 hits to kill)
3. **Scaling Curves (`src/config/enemyBalance.ts`)**:
   - `getEnemyHpScale(floor, playerAtk) = (1 + (f-1)*0.68 + (f-1)^1.32 * 0.14) * overgearMult`
   - `getEnemyAtkScale(floor) = 1 + (f-1)*0.22`
4. **Player Defense & Resource (`src/entities/Player.ts`, `PlayerDefense.ts`, `ElixirAndMana.ts`)**:
   - **Shared Guard/Mana Pool**: `guard` (`maxGuard = 100` base) is BOTH Block stamina AND Skill Mana (`Q=20`, `E=28`, `R=42`).
   - Regen: `2/s` after `2200ms` delay (`1.35x` with DEF Elixir). Basic attack restores `+2`, Deflect restores `+12`.
   - Deflect (`PARRY`): `220ms + parryBonusMs`, staggers melee attackers (`1200ms`, `1500ms` on ShieldEnemy) or reflects projectiles (`32` flat damage, ignores player ATK scaling).
   - Block: `70%` damage reduction, guard cost `amount * 1.4` (`16` for bullets).

---

## 4. Dual Wield & Equipment Interactions Audit

- **Unlock Conditions**: Defeating Floor 1 Boss (`ZoneManager.ts:471`) OR forging `azure_edge` (`InventoryCrafting.ts:311`).
- **Class Lock**: `offHand` enforces `isWeaponAllowedForClass(heroClass, wt)` — **any** class (including `greatsword`, `warhammer`, `spear`, `scythe`, `bow`, `staff`) can equip a second weapon of its own type in `offHand`.
- **Combat Effects of `dualBladesActive`**:
  - StatCalculator: `offHand` contributes `45%` of `atk`, `maxHp`, `critChance`, `maxGuard`, `cdr`, `lifesteal`, `attackSpeedPct` — **but `100%` of `parryBonusMs`, `moveSpeedPct`, `thorns`, and full `aspectId`**.
  - Melee (`PlayerActions.ts`): Gains `BALANCE.dualBlades.speedMult = 1.25` (+25% attack speed) AND appends `BALANCE.dualBlades.step4` (`210ms`, `1.6x` dmg, `185°` arc). Combined with off-hand ATK, melee classes gain **+74% to +82% DPS**.
  - Ranged (`RangedChargeController.ts`): Gains **ONLY** the off-hand ATK (+28% DPS); neither `speedMult` nor `step4` applies.
  - Ultimate (`crimson_tempest`): Switches from single-hit Vorpal (`2.65x` ATK, full i-frames) to 8-hit Starburst + Finisher (`8*0.45 + 1.35 = 4.95x` ATK, super-armor `0.45x` damage taken instead of i-frames).

---

## 5. Verified Reproducible Gameplay Bugs

### Confirmed Critical / High Bugs (Targeted for Immediate Fix — Zero Design Redesign)

| ID | Severity | Location | Verified Defect |
|---|---|---|---|
| **BUG-01** | **CRITICAL** | `src/entities/Player.ts:213, 320, 521` | **ATK Elixir (+30% ATK) deals 0% bonus damage.** `emitStats()` multiplies `this.atk * ATK_ELIXIR_MULT` for the HUD, but `getAttackDamage()` returns raw `this.atk`! Conduit Shrine (`L320`) also reads raw `this.atk`. |
| **BUG-02** | **CRITICAL** | `src/items/StatCalculator.ts:188-226` | **PoE2 Talent Tree & Outer Ring silently drop stats.** `computePoeTreeTotals()` computes `atkPct`, `counterBonusPct`, `magicFindPct`, `xpBonusPct` — none are applied in `StatCalculator.ts` (even though `ComputedStats` already has them!). Also `savage_cleave` drops `+5% critDamageMult/rank` and `flame_conduit` drops `+6% counterBonusPct/rank`. |
| **BUG-03** | **CRITICAL** | `src/entities/Player.ts:354, 378-380` | **Bow & Staff basic attacks NEVER restore Mana.** `tryStartAttack()` returns early on `rangedCharge.begin(this)` before `restoreMana(MANA_PER_BASIC_ATTACK)`, and `RangedChargeController.release()` never restores mana. |
| **BUG-04** | **CRITICAL** | `src/entities/EnemyBase.ts:183, 252` | **`burn_slow` movement slow has zero effect.** Velocity is multiplied by `0.6` at `L183` *before* `this.updateAI()` at `L252` unconditionally overwrites `body.setVelocity(...)` every frame. |
| **BUG-05** | **HIGH** | `src/items/InventorySystem.ts:138-158` | **`switchHeroClass()` permanently deletes equipped weapons when bag is full (30/30).** `if (curMain && this.bag.length < maxBagSize) this.bag.push(curMain)` silently discards `curMain`/`curOff` if bag is full. |
| **BUG-06** | **MEDIUM-HIGH** | `src/items/InventorySystem.ts:91-127` | **`initNewGame()` leaks `atkPotions` and `defPotions` across runs.** Neither counter is reset to `0`. |
| **BUG-07** | **MEDIUM-HIGH** | `src/world/CampSpawner.ts:77, 90` | **Wrong enemy kind reported on kill.** Non-elite camp members spawn using `species.baseKind` (`effectiveKind`), but `onDeath` calls `onEnemyKilled(dead, slot.kind, slot.isElite)`, awarding wrong XP and drop tables. |

### Verified Medium / Architectural Bugs (Documented for AS-011)

| ID | Severity | Location | Verified Defect |
|---|---|---|---|
| **BUG-08** | MEDIUM | `src/items/StatCalculator.ts:116-127` | Off-hand `parryBonusMs`, `moveSpeedPct`, and `thorns` ignore `offHandStatRatio (0.45)` and apply at 100%. |
| **BUG-09** | MEDIUM | `src/items/StatCalculator.ts:146, 200` | `origin_core` is double-counted in BOTH the legacy 22-node block and `computePoeTreeTotals()`. |
| **BUG-10** | MEDIUM | `src/config/poeTalentTree.ts` / `StatCalculator.ts` | PoE2 tree exposes `damageReducePct`, `manaRegenPct`, `armorPenPct`, `goldFindPct`, `dropRatePct` that have zero runtime effect (and gold currency does not exist). |
| **BUG-11** | MEDIUM | `src/entities/Player.ts:395-401` | `tagSkillDebuff()` applies skill debuffs (including 1s stagger) around the **player** on cast start rather than on skill hit, causing ranged aimed skills to miss debuffing distant targets while staggering enemies behind the player. |
| **BUG-12** | MEDIUM | `src/world/ZoneManager.ts:409` / `GameScene.ts:183` | Defeating an Overworld World Event Boss triggers `onBossKilled`, which increments `maxUnlockedFloor` without clearing the Dungeon Boss Arena. |
| **BUG-13** | LOW-MED | `src/combat/DamageResolver.ts:81` | `triggerChainLightning` deals `baseDmg * 0.42`, contradicting `arpgConfig.ts` (`65% ATK`). |
| **BUG-14** | LOW-MED | `src/combat/DamageResolver.ts:192-215` | `frost_shatter` and `inferno_nova` popups display raw `frostDmg`/`blastDmg` rather than capped `appliedDamage`. |
| **BUG-15** | LOW | `src/combat/PlayerActions.ts:291-334` | Dead `wt === 'bow'` and `wt === 'staff'` attack code paths never execute because `RangedChargeController` intercepts them. |

---

## 6. Existing Automated Test Coverage Audit

- **Total:** 41 test files, 122 passing tests (`vitest run`).
- **Well-covered domains:** World persistence/migrations, WorldClock, WorldEvents, Habitat ecology, NPC schedules/relationships, World map/layout generation, Inventory/Blacksmith crafting, Hero class config & talent tree structure.
- **Severely under-covered gameplay/combat domains (0 tests):**
  - `DamageResolver.ts` (crit, counter, execute, lifesteal, aspects, phantom slash) — **0 tests**
  - `CombatSystem.ts` (slash/circle hitboxes, projectiles, AoE pierce, bullet reflection) — **0 tests**
  - `PlayerActions.ts` & `SkillsSlotQ/E/R.ts` (all 18 active skills, Dual Wield step4) — **0 tests**
  - `Player.ts` & `PlayerDefense.ts` (ATK/DEF elixirs, mana spend/regen, block/guard-break, parry) — **0 tests**
  - `EnemyBase.ts`, `ShieldEnemy.ts`, `BossFloor1.ts`, `BossFloor2.ts` (debuffs, stagger, shield block/break, phase 2) — **0 tests**
  - `StatCalculator.ts` PoE2 talent aggregation & Outer Ring nodes — **0 tests**
