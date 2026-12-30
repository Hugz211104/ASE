import { BALANCE } from '../config/balance';
import { ITEMS_CONFIG } from '../config/itemsConfig';
import { getWeaponEvoStage, inferWeaponType, WEAPON_ARCHETYPES } from '../config/weaponsConfig';
import type { ComputedStats, EquippedGear, GearItem, GearStats, WeaponType } from './ItemTypes';

export function getItemWeaponType(item: GearItem | null | undefined): WeaponType {
  if (!item) return 'longsword';
  return item.weaponType ?? inferWeaponType(item.name, item.specialId);
}

export function getEffectiveGearStats(item: GearItem): GearStats {
  const mult = 1 + item.upgradeLevel * ITEMS_CONFIG.upgradeStatBonusPerLevel;
  const s = item.stats;
  return {
    atk: s.atk ? Math.round(s.atk * mult) : undefined,
    maxHp: s.maxHp ? Math.round(s.maxHp * mult) : undefined,
    critChance: s.critChance ? Number((s.critChance * (1 + item.upgradeLevel * 0.04)).toFixed(2)) : undefined,
    maxGuard: s.maxGuard ? Math.round(s.maxGuard * mult) : undefined,
    cdr: s.cdr ? Number((s.cdr * (1 + item.upgradeLevel * 0.03)).toFixed(2)) : undefined,
    parryBonusMs: s.parryBonusMs,
  };
}

export function computePlayerStats(equipped: EquippedGear): ComputedStats {
  let atk: number = BALANCE.player.baseDamage;
  let maxHp: number = BALANCE.player.maxHp;
  let critChance: number = BALANCE.player.baseCritChance;
  let maxGuard: number = BALANCE.block.maxGuard;
  let cdr = 0;
  let parryBonusMs = 0;

  const applyItem = (item: GearItem | null, ratio: number): void => {
    if (!item) return;
    const eff = getEffectiveGearStats(item);
    if (eff.atk) atk += Math.round(eff.atk * ratio);
    if (eff.maxHp) maxHp += Math.round(eff.maxHp * ratio);
    if (eff.critChance) critChance += eff.critChance * ratio;
    if (eff.maxGuard) maxGuard += Math.round(eff.maxGuard * ratio);
    if (eff.cdr) cdr += eff.cdr * ratio;
    if (eff.parryBonusMs) parryBonusMs += eff.parryBonusMs;
  };

  const dualBladesActive = Boolean(equipped.mainHand && equipped.offHand);
  const mainWeaponType: WeaponType = getItemWeaponType(equipped.mainHand);
  const offWeaponType: WeaponType | null = equipped.offHand ? getItemWeaponType(equipped.offHand) : null;
  const mainArch = WEAPON_ARCHETYPES[mainWeaponType];

  applyItem(equipped.mainHand, 1);
  applyItem(equipped.offHand, dualBladesActive ? BALANCE.dualBlades.offHandStatRatio : 1);
  applyItem(equipped.armor, 1);

  critChance += mainArch.bonusCrit;
  cdr += mainArch.bonusCdr;

  const mainLvl = equipped.mainHand?.upgradeLevel ?? 0;
  const offLvl = equipped.offHand?.upgradeLevel ?? 0;
  const highestWeaponLvl = Math.max(mainLvl, offLvl);
  const upgradeGlowTier = highestWeaponLvl >= 8 ? 2 : highestWeaponLvl >= 5 ? 1 : 0;

  return {
    atk: Math.max(1, atk),
    maxHp: Math.max(20, maxHp),
    critChance: Math.min(0.75, Number(critChance.toFixed(2))),
    maxGuard: Math.max(20, maxGuard),
    cdr: Math.min(0.45, Number(cdr.toFixed(2))),
    parryWindowMs: BALANCE.parry.windowMs + parryBonusMs,
    dualBladesActive,
    upgradeGlowTier,
    mainWeaponType,
    offWeaponType,
    mainEvoStage: getWeaponEvoStage(mainLvl),
    offEvoStage: getWeaponEvoStage(offLvl),
  };
}

export function formatGearStats(stats: GearStats): string {
  const parts: string[] = [];
  if (stats.atk) parts.push(`ATK+${stats.atk}`);
  if (stats.maxHp) parts.push(`HP+${stats.maxHp}`);
  if (stats.critChance) parts.push(`CRIT+${Math.round(stats.critChance * 100)}%`);
  if (stats.maxGuard) parts.push(`GRD+${stats.maxGuard}`);
  if (stats.cdr) parts.push(`CDR+${Math.round(stats.cdr * 100)}%`);
  if (stats.parryBonusMs) parts.push(`PARRY+${stats.parryBonusMs}ms`);
  return parts.join(' ');
}
