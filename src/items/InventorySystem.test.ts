import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../core/EventBus', () => ({
  EventBus: {
    emit: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  },
}));

import { WorldTileKind } from '../config/constants';
import { computeCounterMultiplier } from '../config/elementConfig';
import { capEnemyHitDamage, ENEMY_BALANCE, getEnemyHpScale } from '../config/enemyBalance';
import { getUpgradeCost, ITEMS_CONFIG } from '../config/itemsConfig';
import { ALL_ACTIVE_SKILLS, BOSS_DROP_SKILL_IDS } from '../config/skillsConfig';
import { ALL_WEAPON_TYPES, getWeaponEvoStage, inferWeaponType } from '../config/weaponsConfig';
import { WORLD_CONFIG } from '../config/worldConfig';
import { MobileInput } from '../core/MobileInput';
import { SAVE_VERSION, SaveSystem } from '../core/SaveSystem';
import { generateWorldMap, pickWalkableGoblinTile } from '../world/WorldMapGenerator';
import { InventorySystem } from './InventorySystem';
import { createSpecialItem } from './ItemGenerator';
import type { GearItem, SaveSnapshot } from './ItemTypes';
import { computePlayerStats } from './StatCalculator';
import { getWeaponPackIconUrl } from './WeaponSpriteRenderer';

describe('InventorySystem & Economy Logic', () => {
  beforeEach(() => {
    InventorySystem.initNewGame();
  });

  it('consumeMaterials drains stashed first, then trip, and fails atomically', () => {
    InventorySystem.stashedMaterials.iron_ore = 5;
    InventorySystem.tripMaterials.iron_ore = 4;

    expect(InventorySystem.consumeMaterials({ iron_ore: 10 })).toBe(false);
    expect(InventorySystem.stashedMaterials.iron_ore).toBe(5);
    expect(InventorySystem.tripMaterials.iron_ore).toBe(4);

    expect(InventorySystem.consumeMaterials({ iron_ore: 7 })).toBe(true);
    expect(InventorySystem.stashedMaterials.iron_ore).toBe(0);
    expect(InventorySystem.tripMaterials.iron_ore).toBe(2);
  });

  it('salvageFromBag returns rarity materials plus 50% of upgrade ore spent', () => {
    const rareSword: GearItem = {
      id: 'test_rare_1',
      name: 'Azure Saber',
      slot: 'mainHand',
      rarity: 'rare',
      floor: 2,
      upgradeLevel: 4,
      oreSpent: 30,
      stats: { atk: 20 },
    };
    InventorySystem.addGearToBag(rareSword);
    const res = InventorySystem.salvageFromBag('test_rare_1');

    // Rare base: 4 ore + 1 crystal; + floor(30 * 0.5) = 15 ore => 19 ore total
    expect(res).toEqual({ ore: 19, crystal: 1 });
    expect(InventorySystem.stashedMaterials.iron_ore).toBe(19);
    expect(InventorySystem.stashedMaterials.crystal_shard).toBe(1);
    expect(InventorySystem.bag).toHaveLength(0);
  });

  it('getUpgradeCost matches all three upgrade tiers (+1..4, +5..7, +8..10)', () => {
    expect(getUpgradeCost(0)).toEqual({ iron_ore: 3, monster_fang: 2 });
    expect(getUpgradeCost(3)).toEqual({ iron_ore: 12, monster_fang: 8 });
    expect(getUpgradeCost(4)).toEqual({ iron_ore: 20, monster_fang: 10, crystal_shard: 2 });
    expect(getUpgradeCost(6)).toEqual({ iron_ore: 28, monster_fang: 14, crystal_shard: 6 });
    expect(getUpgradeCost(7)).toEqual({ iron_ore: 40, monster_fang: 24, crystal_shard: 4, boss_core: 1 });
    expect(getUpgradeCost(9)).toEqual({ iron_ore: 50, monster_fang: 30, crystal_shard: 4, boss_core: 1 });
  });

  it('computePlayerStats applies balanced upgrade mult, 45% offHand Dual Blades ratio, and glow tiers', () => {
    const main = createSpecialItem('obsidian_fang', 2);
    main.upgradeLevel = 5; // mult = 1 + 5*0.08 = 1.4 -> atk round(26 * 1.4) = 36
    const off = createSpecialItem('azure_edge', 2);
    off.upgradeLevel = 0; // atk 24 * 0.45 = round(10.8) = 11
    const armor = createSpecialItem('shadowscale_coat', 2);

    const stats = computePlayerStats({ mainHand: main, offHand: off, armor });
    expect(stats.dualBladesActive).toBe(true);
    expect(stats.atk).toBe(14 + 36 + 11);
    expect(stats.maxHp).toBe(100 + 60);
    expect(stats.maxGuard).toBe(100 + 35);
    expect(stats.parryWindowMs).toBe(220 + 40);
    expect(stats.upgradeGlowTier).toBe(1);

    main.upgradeLevel = 8;
    expect(computePlayerStats({ mainHand: main, offHand: off, armor }).upgradeGlowTier).toBe(2);
  });

  it('loadSnapshot sanitizes corrupt items and migrates legacy specialIds safely', () => {
    const corruptSnap = {
      version: 1,
      currentFloor: 2,
      maxUnlockedFloor: 3,
      dualBladesUnlocked: true,
      potions: 99,
      equipped: {
        mainHand: { id: 'bad_no_stats', name: 'Broken', slot: 'mainHand', rarity: 'epic' },
        offHand: { id: 'leg1', name: 'Dark Repulser', slot: 'offHand', rarity: 'epic', floor: 2, upgradeLevel: 2, oreSpent: 9, stats: { atk: 34 }, specialId: 'dark_repulser' },
        armor: null,
      },
      bag: [
        { id: 'bad_slot', name: 'X', slot: 'wings', rarity: 'common', stats: { atk: 5 } },
        { id: 'good_1', name: 'Steel Edge', slot: 'mainHand', rarity: 'common', floor: 1, upgradeLevel: 0, oreSpent: 0, stats: { atk: 12 } },
      ],
      stashedMaterials: { iron_ore: -5, monster_fang: 7, healing_herb: 0, crystal_shard: 0, boss_core: 0 },
      stats: { bestFloor: 3, totalKills: 42 },
    } as unknown as SaveSnapshot;

    const hadCorrupt = InventorySystem.loadSnapshot(corruptSnap);
    expect(hadCorrupt).toBe(true);
    expect(InventorySystem.equipped.mainHand?.name).toBe('Iron Longsword');
    expect(InventorySystem.equipped.offHand?.specialId).toBe('azure_edge');
    expect(InventorySystem.equipped.offHand?.name).toBe('Azure Edge');
    expect(InventorySystem.bag).toHaveLength(1);
    expect(InventorySystem.potions).toBe(5);
    expect(InventorySystem.stashedMaterials.iron_ore).toBe(0);
    expect(InventorySystem.stashedMaterials.monster_fang).toBe(7);
  });

  it('tracks opened chests and elite boss core claims per floor and resets on boss clear', () => {
    expect(InventorySystem.isChestOpened(1, 6, 56)).toBe(false);
    InventorySystem.markChestOpened(1, 6, 56);
    expect(InventorySystem.isChestOpened(1, 6, 56)).toBe(true);

    expect(InventorySystem.claimEliteCore(1)).toBe(true);
    expect(InventorySystem.claimEliteCore(1)).toBe(false);

    InventorySystem.clearFloorChests(1);
    expect(InventorySystem.isChestOpened(1, 6, 56)).toBe(false);
    expect(InventorySystem.claimEliteCore(1)).toBe(true);
  });

  it('supports forging all 6 weapon archetypes, innate stat bonuses, and 4 evolution stages', () => {
    expect(getWeaponEvoStage(0)).toBe(0);
    expect(getWeaponEvoStage(2)).toBe(0);
    expect(getWeaponEvoStage(3)).toBe(1);
    expect(getWeaponEvoStage(5)).toBe(1);
    expect(getWeaponEvoStage(6)).toBe(2);
    expect(getWeaponEvoStage(8)).toBe(2);
    expect(getWeaponEvoStage(9)).toBe(3);
    expect(getWeaponEvoStage(10)).toBe(3);

    expect(inferWeaponType('Molten Greatsword')).toBe('greatsword');
    expect(inferWeaponType('Sakura Edge')).toBe('katana');
    expect(inferWeaponType('Crimson Labrys')).toBe('battleaxe');
    expect(inferWeaponType('Gale Halberd')).toBe('spear');
    expect(inferWeaponType('Venom Kukri')).toBe('twin_daggers');

    InventorySystem.stashedMaterials.iron_ore = 60;
    for (const wt of ALL_WEAPON_TYPES) {
      const res = InventorySystem.forgeBasicWeapon(wt);
      expect(res.ok).toBe(true);
      expect(res.item?.weaponType).toBe(wt);
    }
    expect(ALL_WEAPON_TYPES).toHaveLength(12);
    expect(InventorySystem.bag).toHaveLength(12);

    const scythe = InventorySystem.bag.find((i) => i.weaponType === 'scythe')!;
    expect(computePlayerStats({ mainHand: scythe, offHand: null, armor: null }).lifesteal).toBeGreaterThanOrEqual(0.05);

    const daggers = InventorySystem.bag.find((i) => i.weaponType === 'twin_daggers')!;
    daggers.upgradeLevel = 9;
    const stats = computePlayerStats({ mainHand: daggers, offHand: null, armor: null });
    expect(stats.mainWeaponType).toBe('twin_daggers');
    expect(stats.mainEvoStage).toBe(3);
    expect(stats.critChance).toBeGreaterThanOrEqual(0.25);
    expect(stats.cdr).toBeGreaterThanOrEqual(0.14);
  });

  it('supports 7 gear slots, flexible main/off weapon swapping, Rune socketing, PoE2 Orbs, and Talent leveling', () => {
    InventorySystem.dualBladesUnlocked = true;
    const katana: GearItem = {
      id: 'k1', name: 'Sakura Edge', slot: 'mainHand', rarity: 'rare', floor: 1, upgradeLevel: 0, oreSpent: 0,
      weaponType: 'katana', hasSocket: true, stats: { atk: 18 },
    };
    const boots: GearItem = {
      id: 'b1', name: 'Gale Striders', slot: 'boots', rarity: 'rare', floor: 1, upgradeLevel: 0, oreSpent: 0,
      stats: { maxHp: 20, moveSpeedPct: 0.14 },
    };
    InventorySystem.addGearToBag(katana);
    InventorySystem.addGearToBag(boots);

    // Class weapon lock rejects off-class katana on longsword class; switching to katana class auto-equips k1 & allows k2 in offHand!
    expect(InventorySystem.equipFromBag('k1', 'offHand').ok).toBe(false);
    InventorySystem.switchHeroClass('katana');
    expect(InventorySystem.equipped.mainHand?.id).toBe('k1');
    const katana2: GearItem = {
      id: 'k2', name: 'Moonlit Blade', slot: 'mainHand', rarity: 'rare', floor: 1, upgradeLevel: 0, oreSpent: 0,
      weaponType: 'katana', hasSocket: true, stats: { atk: 16 },
    };
    InventorySystem.addGearToBag(katana2);
    expect(InventorySystem.equipFromBag('k2', 'offHand').ok).toBe(true);
    expect(InventorySystem.equipped.offHand?.id).toBe('k2');
    expect(InventorySystem.swapWeaponHands()).toBe(true);
    expect(InventorySystem.equipped.mainHand?.id).toBe('k2');

    expect(InventorySystem.equipFromBag('b1').ok).toBe(true);
    expect(InventorySystem.equipped.boots?.id).toBe('b1');
    expect(InventorySystem.getComputedStats().moveSpeedPct).toBeGreaterThanOrEqual(0.14);

    // Rune socketing
    InventorySystem.addRune('ruby', 1);
    expect(InventorySystem.socketRuneIntoItem(InventorySystem.equipped.mainHand!, 'ruby').ok).toBe(true);
    expect(InventorySystem.equipped.mainHand?.socketRune).toBe('ruby');
    expect(InventorySystem.unsocketRuneFromItem(InventorySystem.equipped.mainHand!)).toBe(true);
    expect(InventorySystem.runes.ruby).toBe(1);

    // Exalted Promote & XP/Talents (new anti-inflation orb costs: 18 ore, 10 crystal, 3 core per promote)
    InventorySystem.stashedMaterials.iron_ore = 40;
    InventorySystem.stashedMaterials.crystal_shard = 25;
    InventorySystem.stashedMaterials.boss_core = 8;
    expect(InventorySystem.exaltedPromote('mainHand').newRarity).toBe('epic');
    expect(InventorySystem.exaltedPromote('mainHand').newRarity).toBe('legendary');
    expect(InventorySystem.equipped.mainHand?.aspectId).toBeTruthy();

    const lv = InventorySystem.addXp(500);
    expect(lv.levelsGained).toBeGreaterThanOrEqual(2);
    expect(InventorySystem.talentPoints).toBeGreaterThanOrEqual(2);
    // Skill Tree prerequisites: brutal_might is locked until origin_core has >= 1 rank!
    expect(InventorySystem.spendTalent('brutal_might')).toBe(false);
    expect(InventorySystem.spendTalent('origin_core')).toBe(true);
    expect(InventorySystem.spendTalent('brutal_might')).toBe(true);
    expect(InventorySystem.resetTalents()).toBe(true);
    expect(InventorySystem.talentPoints).toBeGreaterThanOrEqual(InventorySystem.level);

    // High-level save missing points after tree migration -> reset restores full level points!
    InventorySystem.level = 15;
    InventorySystem.talents = {};
    InventorySystem.talentPoints = 2;
    expect(InventorySystem.resetTalents()).toBe(true);
    expect(InventorySystem.talentPoints).toBe(15);
  });

  it('supports bulk salvage by max rarity & batch selection while refunding socketed runes', () => {
    const c1: GearItem = { id: 'c1', name: 'Iron Blade', slot: 'mainHand', rarity: 'common', floor: 1, upgradeLevel: 0, oreSpent: 0, stats: { atk: 8 } };
    const r1: GearItem = { id: 'r1', name: 'Azure Edge', slot: 'mainHand', rarity: 'rare', floor: 1, upgradeLevel: 2, oreSpent: 10, hasSocket: true, socketRune: 'ruby', stats: { atk: 14 } };
    const e1: GearItem = { id: 'e1', name: 'Void Scythe', slot: 'mainHand', rarity: 'epic', floor: 2, upgradeLevel: 0, oreSpent: 0, stats: { atk: 20 } };
    const l1: GearItem = { id: 'l1', name: 'Dawnbreaker', slot: 'mainHand', rarity: 'legendary', floor: 3, upgradeLevel: 0, oreSpent: 0, stats: { atk: 30 } };
    InventorySystem.addGearToBag(c1);
    InventorySystem.addGearToBag(r1);
    InventorySystem.addGearToBag(e1);
    InventorySystem.addGearToBag(l1);

    const sweep = InventorySystem.salvageByMaxRarity('rare');
    expect(sweep.count).toBe(2);
    expect(sweep.runesReturned).toBe(1);
    expect(InventorySystem.runes.ruby).toBe(1);
    expect(InventorySystem.bag.map((i) => i.id)).toEqual(['e1', 'l1']);

    const batch = InventorySystem.salvageBatch(['e1']);
    expect(batch.count).toBe(1);
    expect(InventorySystem.bag.map((i) => i.id)).toEqual(['l1']);
  });

  it('computes Elemental & Weapon-Type counter multipliers and PoE2 maze wall density', () => {
    // Double counter: lightning + blunt (Warhammer) vs Armored Shield
    const dbl = computeCounterMultiplier('lightning', 'blunt', 'armored_shield');
    expect(dbl.verdict).toBe('super');
    expect(dbl.mult).toBe(1.45);
    // Double counter: holy + pierce (Rapier/Bow) vs Abyssal Boss
    const bossWeak = computeCounterMultiplier('holy', 'pierce', 'boss_abyssal', 0.2);
    expect(bossWeak.verdict).toBe('super');
    expect(bossWeak.mult).toBeCloseTo(1.65, 2);
    // Resist: shadow + slash vs Abyssal Boss (shadow resist = -1)
    const resist = computeCounterMultiplier('shadow', 'slash', 'boss_abyssal');
    expect(resist.verdict).toBe('resist');
    expect(resist.mult).toBe(0.76);

    // PoE2 Maze verification: meaningful interior wall corridors (>=22% solid walls inside interior)
    const maze = generateWorldMap('FIELD', 2, 'shadow_cavern', 424242);
    let solidInterior = 0;
    let totalInterior = 0;
    for (let y = 4; y < maze.rows - 4; y += 1) {
      for (let x = 4; x < maze.cols - 4; x += 1) {
        totalInterior += 1;
        if (maze.solidGrid[y][x]) solidInterior += 1;
      }
    }
    expect(solidInterior / totalInterior).toBeGreaterThan(0.22);
    expect(solidInterior / totalInterior).toBeLessThan(0.8);
  });

  it('generates randomized organic road networks with 5 camps, shrines, chests, and reachable portals', () => {
    const mapA = generateWorldMap('FIELD', 1, 'emerald_forest', 101);
    const mapB = generateWorldMap('FIELD', 1, 'emerald_forest', 99991);

    expect(mapA.camps).toHaveLength(5);
    expect(mapA.shrineSpots).toHaveLength(2);
    expect(mapA.chestSpots).toHaveLength(2);
    expect(mapA.mapId).not.toBe(mapB.mapId);

    // Every portal, camp center, shrine, and chest tile must be walkable (non-solid)
    const isWalkable = (m: typeof mapA, tx: number, ty: number) => m.solidGrid[ty]?.[tx] === false;

    expect(isWalkable(mapA, WORLD_CONFIG.field.southGate.tx, WORLD_CONFIG.field.southGate.ty)).toBe(true);
    expect(isWalkable(mapA, WORLD_CONFIG.field.northBossGate.tx, WORLD_CONFIG.field.northBossGate.ty)).toBe(true);
    for (const c of mapA.camps) expect(isWalkable(mapA, c.tx, c.ty)).toBe(true);
    for (const sh of mapA.shrineSpots) expect(isWalkable(mapA, sh.x, sh.y)).toBe(true);
    for (const ch of mapA.chestSpots) expect(isWalkable(mapA, ch.x, ch.y)).toBe(true);

    // Road layouts across different seeds should differ meaningfully
    let diffPaths = 0;
    for (let y = 0; y < mapA.rows; y += 1) {
      for (let x = 0; x < mapA.cols; x += 1) {
        if ((mapA.tiles[y][x] === WorldTileKind.Dirt) !== (mapB.tiles[y][x] === WorldTileKind.Dirt)) {
          diffPaths += 1;
        }
      }
    }
    expect(diffPaths).toBeGreaterThan(80);
  });

  it('learns, auto-equips, ranks up, swaps, and persists all 18 Active Skills with pixel icons', () => {
    expect(ALL_ACTIVE_SKILLS).toHaveLength(18);
    expect(BOSS_DROP_SKILL_IDS).toHaveLength(12);
    for (const s of ALL_ACTIVE_SKILLS) {
      expect(s.iconUrl).toBe(`assets/skills/${s.id}.png`);
    }

    expect(InventorySystem.equippedSkills).toEqual({
      q: 'gale_dash',
      e: 'quad_nova',
      r: 'crimson_tempest',
    });
    expect(InventorySystem.equipActiveSkill('fireball_volley')).toBe(false);

    InventorySystem.addSkillScroll('fireball_volley', 1);
    expect(InventorySystem.useSkillScroll('fireball_volley').ok).toBe(false); // Locked to Bow/Staff classes

    InventorySystem.addSkillScroll('whirlwind_tempest', 2);
    InventorySystem.addSkillScroll('healing_sanctuary', 1);
    InventorySystem.addSkillScroll('judgement_of_heaven', 1);
    expect(InventorySystem.getTotalScrollCount()).toBe(5);

    // First class-compatible scroll learns & auto-equips to Q
    const learnRes = InventorySystem.useSkillScroll('whirlwind_tempest');
    expect(learnRes).toEqual({ ok: true, learned: true, newRank: 1 });
    expect(InventorySystem.equippedSkills.q).toBe('whirlwind_tempest');
    expect(InventorySystem.getSkillRank('whirlwind_tempest')).toBe(1);

    // Second scroll upgrades rank 1 -> 2
    const upRes = InventorySystem.useSkillScroll('whirlwind_tempest');
    expect(upRes).toEqual({ ok: true, learned: false, newRank: 2 });
    expect(InventorySystem.getSkillRank('whirlwind_tempest')).toBe(2);
    expect(InventorySystem.getTotalScrollCount()).toBe(3);

    // Learn E magic scroll too
    expect(InventorySystem.useSkillScroll('healing_sanctuary').learned).toBe(true);
    expect(InventorySystem.equippedSkills.e).toBe('healing_sanctuary');

    // Can swap back to starter & persist via SaveSnapshot
    expect(InventorySystem.equipActiveSkill('gale_dash')).toBe(true);
    const snap = InventorySystem.toSnapshot();
    InventorySystem.initNewGame();
    expect(InventorySystem.learnedSkills.has('whirlwind_tempest')).toBe(false);
    expect(InventorySystem.loadSnapshot(snap)).toBe(false);
    expect(InventorySystem.learnedSkills.has('whirlwind_tempest')).toBe(true);
    expect(InventorySystem.learnedSkills.has('healing_sanctuary')).toBe(true);
    expect(InventorySystem.getSkillRank('whirlwind_tempest')).toBe(2);
    expect(InventorySystem.equippedSkills.q).toBe('gale_dash');
    expect(InventorySystem.equippedSkills.e).toBe('healing_sanctuary');
    expect(InventorySystem.skillScrolls.judgement_of_heaven).toBe(1);
  });

  it('handles MobileInput virtual joystick deadzone, clamping, action queue, and clean reset', () => {
    MobileInput.setEnabled(true, false);
    expect(MobileInput.enabled).toBe(true);

    // Deadzone filters micro-jitter
    MobileInput.setJoystick(0.05, 0.05);
    expect(MobileInput.moveX).toBe(0);
    expect(MobileInput.moveY).toBe(0);

    // Clamps magnitude to 1 and records facing angle
    MobileInput.setJoystick(2, 0);
    expect(MobileInput.moveX).toBeCloseTo(1, 5);
    expect(MobileInput.moveY).toBeCloseTo(0, 5);
    expect(MobileInput.lastAimAngle).toBeCloseTo(0, 5);

    MobileInput.queueAction('skill1');
    MobileInput.queueAction('interact');
    expect(MobileInput.consumeActions()).toEqual(['skill1', 'interact']);
    expect(MobileInput.consumeActions()).toEqual([]);

    MobileInput.attackHeld = true;
    MobileInput.blockHeld = true;
    MobileInput.resetInputs();
    expect(MobileInput.moveX).toBe(0);
    expect(MobileInput.attackHeld).toBe(false);
    expect(MobileInput.blockHeld).toBe(false);
    MobileInput.setEnabled(false, false);
  });

  it('enforces anti-1-shot / anti-2-shot damage caps, dynamic HP scaling, anti-inflation loot rates, and Hedgy weapon icons', () => {
    // Even with astronomical 99999 raw damage, normal mobs take >=4 hits, elites >=8 hits, bosses >=17 hits!
    expect(capEnemyHitDamage(99999, 115, 'normal')).toBe(Math.floor(115 * ENEMY_BALANCE.damageCapRatio.normal));
    expect(capEnemyHitDamage(99999, 115, 'normal') * 2).toBeLessThan(115);

    expect(capEnemyHitDamage(99999, 450, 'elite')).toBe(Math.floor(450 * ENEMY_BALANCE.damageCapRatio.elite));
    expect(capEnemyHitDamage(99999, 450, 'elite') * 7).toBeLessThan(450);

    expect(capEnemyHitDamage(99999, 980, 'boss')).toBeLessThanOrEqual(
      Math.floor(980 * ENEMY_BALANCE.bossHybridCap.maxHardCapRatio),
    );
    expect(capEnemyHitDamage(99999, 980, 'boss') * 11).toBeLessThan(980);

    // Dynamic HP scale lifts HP smoothly per floor & against overgeared players
    expect(getEnemyHpScale(1, 20)).toBe(1);
    expect(getEnemyHpScale(5, 20)).toBeGreaterThan(4);
    expect(getEnemyHpScale(1, 140)).toBeGreaterThan(4);
    // Floor 24 stays challenging without the old 2,235x exponential wall
    expect(getEnemyHpScale(24, 300)).toBeLessThan(60);

    // Anti-inflation loot table: normal & shield mobs cannot drop Legendaries; elite <= 50% gear chance
    expect(ITEMS_CONFIG.dropRates.melee.weights.legendary).toBe(0);
    expect(ITEMS_CONFIG.dropRates.shield.weights.legendary).toBe(0);
    expect(ITEMS_CONFIG.dropRates.melee.gearChance).toBeLessThanOrEqual(0.12);
    expect(ITEMS_CONFIG.dropRates.elite.gearChance).toBeLessThanOrEqual(0.5);

    // Hedgy / Raven 32x32 weapon icon mapping + visible model evolution on upgrade (+0 -> +3 -> +6)
    const fang = createSpecialItem('obsidian_fang', 1);
    expect(getWeaponPackIconUrl(fang)).toBe('assets/icons/weapons/h29.png');
    const rareScythe: GearItem = {
      id: 'sc1', name: 'Moonlit Crescent', slot: 'mainHand', rarity: 'rare', floor: 1,
      upgradeLevel: 0, oreSpent: 0, weaponType: 'scythe', stats: { atk: 16 },
    };
    expect(getWeaponPackIconUrl(rareScythe, 0)).toBe('assets/icons/weapons/w_scythe_1.png');
    expect(getWeaponPackIconUrl(rareScythe, 3)).toBe('assets/icons/weapons/w_scythe_2.png');
    expect(getWeaponPackIconUrl(rareScythe, 6)).toBe('assets/icons/weapons/w_scythe_3.png');
  });

  it('persists tripMaterials and gear pickups, migrates v1 saves safely, and spawns Goblin on walkable tiles', () => {
    const persistSpy = vi.fn();
    InventorySystem.setPersistCallback(persistSpy);

    const drop: GearItem = {
      id: 'leg_drop_1',
      name: 'Sunfire Edge',
      slot: 'mainHand',
      rarity: 'legendary',
      floor: 2,
      upgradeLevel: 0,
      oreSpent: 0,
      stats: { atk: 28 },
    };
    expect(InventorySystem.addGearToBag(drop)).toBe(true);
    expect(persistSpy).toHaveBeenCalledTimes(1);

    InventorySystem.addTripMaterial('crystal_shard', 5);
    InventorySystem.addTripMaterial('boss_core', 2);
    const snap = InventorySystem.toSnapshot();
    expect(snap.version).toBe(SAVE_VERSION);
    expect(snap.tripMaterials?.crystal_shard).toBe(5);
    expect(snap.tripMaterials?.boss_core).toBe(2);

    InventorySystem.initNewGame();
    InventorySystem.loadSnapshot(snap);
    expect(InventorySystem.tripMaterials.crystal_shard).toBe(5);
    expect(InventorySystem.tripMaterials.boss_core).toBe(2);

    // SaveSystem accepts v1 and v2 saves, rejects invalid versions
    const store = new Map<string, string>();
    const origWin = globalThis.window;
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: {
        localStorage: {
          getItem: (k: string) => store.get(k) ?? null,
          setItem: (k: string, v: string) => { store.set(k, v); },
          removeItem: (k: string) => { store.delete(k); },
        },
      },
    });
    try {
      store.set('aether_spire_save_v1', JSON.stringify({ ...snap, version: 1, tripMaterials: undefined }));
      const migratedV1 = SaveSystem.loadSnapshotDetailed();
      expect(migratedV1.status).toBe('migrated');
      expect(migratedV1.migratedFromVersion).toBe(1);
      expect(migratedV1.snapshot?.version).toBe(SAVE_VERSION);
      SaveSystem.saveSnapshot(snap);
      expect(SaveSystem.loadSnapshot()?.version).toBe(SAVE_VERSION);
      store.set('aether_spire_save_v1', JSON.stringify({ ...snap, version: 99 }));
      expect(SaveSystem.loadSnapshot()).toBeNull();
    } finally {
      Object.defineProperty(globalThis, 'window', { configurable: true, value: origWin });
    }

    // Treasure Goblin always picks a walkable tile on maze maps and falls back to pathCoords if center is solid
    const maze = generateWorldMap('FIELD', 3, 'shadow_cavern', 777123);
    for (let i = 0; i < 15; i += 1) {
      const tile = pickWalkableGoblinTile(maze.solidGrid, maze.pathCoords);
      expect(maze.solidGrid[tile.y]?.[tile.x]).toBe(false);
    }
    const allSolid = Array.from({ length: 64 }, () => Array.from({ length: 64 }, () => true));
    expect(pickWalkableGoblinTile(allSolid, [{ x: 10, y: 12 }, { x: 14, y: 16 }])).toEqual({ x: 14, y: 16 });
  });
});
