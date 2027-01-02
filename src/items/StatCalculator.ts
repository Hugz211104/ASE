import { RUNES_CONFIG } from '../config/arpgConfig';
import { BALANCE } from '../config/balance';
import { computeClassTalentBonus } from '../config/classTalentTrees';
import { computePoeTreeTotals } from '../config/poeTalentTree';
import type { ElementType } from '../config/elementConfig';
import { ITEMS_CONFIG } from '../config/itemsConfig';
import { getWeaponEvoStage, inferWeaponType, WEAPON_ARCHETYPES } from '../config/weaponsConfig';
import type {
  ComputedStats,
  EquippedGear,
  GearItem,
  GearStats,
  LegendaryAspectId,
  TalentRanks,
  WeaponType,
} from './ItemTypes';

export function getItemWeaponType(item: GearItem | null | undefined): WeaponType {
  if (!item) return 'longsword';
  return item.weaponType ?? inferWeaponType(item.name, item.specialId);
}

export function getItemElement(item: GearItem | null | undefined): ElementType {
  if (!item) return 'physical';
  if (item.element) return item.element;
  return WEAPON_ARCHETYPES[getItemWeaponType(item)].defaultElement;
}

export function getEffectiveGearStats(item: GearItem): GearStats {
  const stars = Math.max(0, Math.min(5, item.stars ?? 0));
  const starBaseMult = 1 + stars * 0.18;
  const starPassiveMult = 1 + stars * 0.15;
  const mult = (1 + item.upgradeLevel * ITEMS_CONFIG.upgradeStatBonusPerLevel) * starBaseMult;
  const s = item.stats;
  const rune = item.socketRune ? RUNES_CONFIG[item.socketRune]?.stats : undefined;
  const atk = (s.atk ? Math.round(s.atk * mult) : 0) + (rune?.atk ?? 0);
  const maxHp = (s.maxHp ? Math.round(s.maxHp * mult) : 0) + (rune?.maxHp ?? 0);
  const critChance =
    (s.critChance ? s.critChance * (1 + item.upgradeLevel * 0.04) * starPassiveMult : 0) +
    (stars >= 2 ? 0.03 : 0) +
    (rune?.critChance ?? 0);
  const maxGuard = s.maxGuard ? Math.round(s.maxGuard * mult) : 0;
  const cdr =
    (s.cdr ? s.cdr * (1 + item.upgradeLevel * 0.03) * starPassiveMult : 0) +
    (stars >= 5 ? 0.08 : 0) +
    (rune?.cdr ?? 0);
  const parryBonusMs =
    (s.parryBonusMs ? Math.round(s.parryBonusMs * starPassiveMult) : 0) + (rune?.parryBonusMs ?? 0);
  const lifesteal =
    (s.lifesteal ? s.lifesteal * starPassiveMult : 0) +
    (stars >= 3 ? 0.04 : 0) +
    (rune?.lifesteal ?? 0);
  const moveSpeedPct = (s.moveSpeedPct ? s.moveSpeedPct * starPassiveMult : 0) + (rune?.moveSpeedPct ?? 0);
  const attackSpeedPct =
    (s.attackSpeedPct ? s.attackSpeedPct * starPassiveMult : 0) +
    (stars >= 4 ? 0.05 : 0) +
    (rune?.attackSpeedPct ?? 0);
  const thorns = s.thorns ? s.thorns * starPassiveMult : 0;

  return {
    atk: atk > 0 ? atk : undefined,
    maxHp: maxHp > 0 ? maxHp : undefined,
    critChance: critChance > 0 ? Number(critChance.toFixed(2)) : undefined,
    maxGuard: maxGuard > 0 ? maxGuard : undefined,
    cdr: cdr > 0 ? Number(cdr.toFixed(2)) : undefined,
    parryBonusMs: parryBonusMs > 0 ? parryBonusMs : undefined,
    lifesteal: lifesteal > 0 ? Number(lifesteal.toFixed(3)) : undefined,
    moveSpeedPct: moveSpeedPct > 0 ? Number(moveSpeedPct.toFixed(2)) : undefined,
    attackSpeedPct: attackSpeedPct > 0 ? Number(attackSpeedPct.toFixed(2)) : undefined,
    thorns: thorns > 0 ? Number(thorns.toFixed(2)) : undefined,
  };
}

export function getGearPowerScore(item: GearItem): number {
  const s = getEffectiveGearStats(item);
  let score = 0;
  score += (s.atk ?? 0) * 5;
  score += (s.maxHp ?? 0) * 1.4;
  score += (s.maxGuard ?? 0) * 1.5;
  score += (s.critChance ?? 0) * 320;
  score += (s.cdr ?? 0) * 260;
  score += (s.lifesteal ?? 0) * 850;
  score += (s.attackSpeedPct ?? 0) * 320;
  score += (s.moveSpeedPct ?? 0) * 240;
  score += (s.thorns ?? 0) * 120;
  score += (s.parryBonusMs ?? 0) * 0.8;
  if (item.aspectId) score += 65;
  if (item.hasSocket) score += 20;
  if (item.element && item.element !== 'physical') score += 15;
  return Math.round(score);
}

export function computePlayerStats(equipped: EquippedGear, talents: TalentRanks = {}): ComputedStats {
  let atk: number = BALANCE.player.baseDamage;
  let maxHp: number = BALANCE.player.maxHp;
  let critChance: number = BALANCE.player.baseCritChance;
  let critDamageMult: number = BALANCE.player.critDamageMult;
  let maxGuard: number = BALANCE.block.maxGuard;
  let cdr = 0;
  let parryBonusMs = 0;
  let lifesteal = 0;
  let moveSpeedPct = 0;
  let attackSpeedPct = 0;
  let thorns = 0;

  const aspects = new Set<LegendaryAspectId>();

  const applyItem = (item: GearItem | null | undefined, ratio: number): void => {
    if (!item) return;
    const eff = getEffectiveGearStats(item);
    if (eff.atk) atk += Math.round(eff.atk * ratio);
    if (eff.maxHp) maxHp += Math.round(eff.maxHp * ratio);
    if (eff.critChance) critChance += eff.critChance * ratio;
    if (eff.maxGuard) maxGuard += Math.round(eff.maxGuard * ratio);
    if (eff.cdr) cdr += eff.cdr * ratio;
    if (eff.parryBonusMs) parryBonusMs += eff.parryBonusMs;
    if (eff.lifesteal) lifesteal += eff.lifesteal * ratio;
    if (eff.moveSpeedPct) moveSpeedPct += eff.moveSpeedPct;
    if (eff.attackSpeedPct) attackSpeedPct += eff.attackSpeedPct * ratio;
    if (eff.thorns) thorns += eff.thorns;
    if (item.aspectId) aspects.add(item.aspectId);
  };

  const dualBladesActive = Boolean(equipped.mainHand && equipped.offHand);
  const mainWeaponType: WeaponType = getItemWeaponType(equipped.mainHand);
  const mainElement: ElementType = getItemElement(equipped.mainHand);
  const offWeaponType: WeaponType | null = equipped.offHand ? getItemWeaponType(equipped.offHand) : null;
  const mainArch = WEAPON_ARCHETYPES[mainWeaponType];

  applyItem(equipped.mainHand, 1);
  applyItem(equipped.offHand, dualBladesActive ? BALANCE.dualBlades.offHandStatRatio : 1);
  applyItem(equipped.armor, 1);
  applyItem(equipped.helm, 1);
  applyItem(equipped.boots, 1);
  applyItem(equipped.ring, 1);
  applyItem(equipped.amulet, 1);

  critChance += mainArch.bonusCrit;
  cdr += mainArch.bonusCdr;
  if (mainArch.bonusLifesteal) lifesteal += mainArch.bonusLifesteal;

  // Apply 16-node Passive Skill Tree ranks (balanced anti-inflation curve)
  const rk = (id: keyof TalentRanks): number => Math.max(0, talents[id] ?? 0);
  // Central Origin Core
  atk += rk('origin_core') * 4;
  maxHp += rk('origin_core') * 16;
  critChance += rk('origin_core') * 0.02;

  // Berserker branch + Keystone
  const atkPctMult = 1 + rk('brutal_might') * 0.05 + rk('warlord_wrath') * 0.14;
  if (atkPctMult > 1) atk = Math.round(atk * atkPctMult);
  critChance += rk('lethal_edge') * 0.03;
  critDamageMult += rk('lethal_edge') * 0.08 + rk('warlord_wrath') * 0.25;
  lifesteal += rk('blood_thirst') * 0.02;
  const counterBonusPct = rk('elemental_mastery') * 0.1 + rk('warlord_wrath') * 0.12;

  // Blade Dancer branch + Keystone
  attackSpeedPct += rk('swift_strikes') * 0.05 + rk('tempest_avatar') * 0.18;
  moveSpeedPct += rk('wind_runner') * 0.04 + rk('tempest_avatar') * 0.12;
  cdr += rk('wind_runner') * 0.03 + rk('phantom_reflex') * 0.05;
  critChance += rk('phantom_reflex') * 0.04;
  const chainLightningChance =
    (aspects.has('chain_lightning') ? 0.3 : 0) + rk('storm_conduit') * 0.1 + rk('tempest_avatar') * 0.15;

  // Juggernaut branch + Keystone
  maxHp += rk('titan_vitality') * 22 + rk('aegis_ward') * 28 + rk('immortal_bastion') * 90;
  maxGuard += rk('titan_vitality') * 12 + rk('aegis_ward') * 18 + rk('immortal_bastion') * 45;
  parryBonusMs += rk('iron_counter') * 30 + rk('aegis_ward') * 15 + rk('immortal_bastion') * 45;
  thorns += rk('iron_counter') * 0.12 + rk('immortal_bastion') * 0.25;
  const magicFindPct = rk('fortune_hunter') * 0.08;
  const xpBonusPct = rk('fortune_hunter') * 0.15;

  // PoE2 Expanded Outer Ring Nodes
  atk += rk('savage_cleave') * 7;
  critDamageMult += rk('savage_cleave') * 0.05;
  critChance += rk('flame_conduit') * 0.04;
  const outerCounterBonusPct = rk('flame_conduit') * 0.06;
  moveSpeedPct += rk('shadow_step') * 0.05;
  attackSpeedPct += rk('shadow_step') * 0.06;
  cdr += rk('arcane_echo') * 0.04 + rk('mana_well') * 0.03;
  maxGuard += rk('arcane_echo') * 10 + rk('mana_well') * 18;
  maxHp += rk('iron_will') * 25;
  parryBonusMs += rk('iron_will') * 20;

  // Apply Class-Specific Skill Tree Specialization Buffs + 85-node PoE2 Constellation Totals
  const poeTotals = computePoeTreeTotals(mainWeaponType, talents);
  atk += poeTotals.atk;
  maxHp += Math.round(poeTotals.maxHp);
  maxGuard += Math.round(poeTotals.maxGuard);
  critChance += poeTotals.critChance;
  critDamageMult += poeTotals.critDamageMult;
  attackSpeedPct += poeTotals.attackSpeedPct;
  moveSpeedPct += poeTotals.moveSpeedPct;
  cdr += poeTotals.cdr;
  lifesteal += poeTotals.lifesteal;
  parryBonusMs += Math.round(poeTotals.parryBonusMs);
  thorns += poeTotals.thorns;

  const clsBonus = computeClassTalentBonus(mainWeaponType, talents);
  const totalBonusAtkPct = poeTotals.atkPct + clsBonus.atkPct;
  if (totalBonusAtkPct > 0) atk = Math.round(atk * (1 + totalBonusAtkPct));
  maxHp += clsBonus.maxHp;
  maxGuard += clsBonus.maxGuard;
  critChance += clsBonus.critChance;
  critDamageMult += clsBonus.critDamageMult;
  attackSpeedPct += clsBonus.attackSpeedPct;
  moveSpeedPct += clsBonus.moveSpeedPct;
  cdr += clsBonus.cdr;
  lifesteal += clsBonus.lifesteal;
  parryBonusMs += clsBonus.parryBonusMs;
  thorns += clsBonus.thorns;
  const totalMagicFindPct = magicFindPct + poeTotals.magicFindPct;
  const totalXpBonusPct = xpBonusPct + poeTotals.xpBonusPct;
  const totalCounterBonusPct = counterBonusPct + outerCounterBonusPct + poeTotals.counterBonusPct + clsBonus.counterBonusPct;

  const mainLvl = equipped.mainHand?.upgradeLevel ?? 0;
  const offLvl = equipped.offHand?.upgradeLevel ?? 0;
  const highestWeaponLvl = Math.max(mainLvl, offLvl);
  const upgradeGlowTier = highestWeaponLvl >= 8 ? 2 : highestWeaponLvl >= 5 ? 1 : 0;

  return {
    atk: Math.max(1, atk),
    maxHp: Math.max(20, maxHp),
    critChance: Math.min(0.85, Number(critChance.toFixed(2))),
    critDamageMult: Number(critDamageMult.toFixed(2)),
    maxGuard: Math.max(20, maxGuard),
    cdr: Math.min(0.55, Number(cdr.toFixed(2))),
    parryWindowMs: BALANCE.parry.windowMs + parryBonusMs,
    lifesteal: Math.min(0.28, Number(lifesteal.toFixed(3))),
    moveSpeedPct: Math.min(0.75, Number(moveSpeedPct.toFixed(2))),
    attackSpeedPct: Math.min(0.85, Number(attackSpeedPct.toFixed(2))),
    thorns: Math.min(1.5, Number(thorns.toFixed(2))),
    magicFindPct: Number(totalMagicFindPct.toFixed(2)),
    xpBonusPct: Number(totalXpBonusPct.toFixed(2)),
    counterBonusPct: Number(totalCounterBonusPct.toFixed(2)),
    chainLightningChance: Math.min(0.8, Number(chainLightningChance.toFixed(2))),
    dualBladesActive,
    upgradeGlowTier,
    mainWeaponType,
    mainElement,
    offWeaponType,
    mainEvoStage: getWeaponEvoStage(mainLvl),
    offEvoStage: getWeaponEvoStage(offLvl),
    activeAspects: [...aspects],
  };
}

export function formatGearStats(stats: GearStats): string {
  const parts: string[] = [];
  if (stats.atk) parts.push(`ATK+${stats.atk}`);
  if (stats.maxHp) parts.push(`HP+${stats.maxHp}`);
  if (stats.critChance) parts.push(`CM+${Math.round(stats.critChance * 100)}%`);
  if (stats.maxGuard) parts.push(`GRD+${stats.maxGuard}`);
  if (stats.cdr) parts.push(`CDR+${Math.round(stats.cdr * 100)}%`);
  if (stats.attackSpeedPct) parts.push(`TĐĐ+${Math.round(stats.attackSpeedPct * 100)}%`);
  if (stats.moveSpeedPct) parts.push(`TĐC+${Math.round(stats.moveSpeedPct * 100)}%`);
  if (stats.lifesteal) parts.push(`HÚT+${(stats.lifesteal * 100).toFixed(1)}%`);
  if (stats.thorns) parts.push(`PHẢN+${Math.round(stats.thorns * 100)}%`);
  if (stats.parryBonusMs) parts.push(`PARRY+${stats.parryBonusMs}ms`);
  return parts.join(' ');
}
