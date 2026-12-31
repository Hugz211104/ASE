import type { MonsterTag } from '../config/elementConfig';

export type BossThemeId = 'crimson_citadel' | 'void_sanctum' | 'obsidian_vault' | 'bone_ossuary';
export type BossEngineKind = 'warlord' | 'archon';
export type BossRuneStyle = 'cross' | 'arcane_ring' | 'lance_lanes' | 'ossuary_hex';

export interface BossArenaThemeConfig {
  readonly id: BossThemeId;
  readonly bossNameVi: string;
  readonly arenaTitleVi: string;
  readonly bossTextureKey: string;
  readonly bossEngine: BossEngineKind;
  readonly monsterTag: MonsterTag;
  readonly accentColor: number;
  readonly phase2Tint: number;
  readonly floorTint: number;
  readonly floorTintAlpha: number;
  readonly carpetColor: number;
  readonly carpetTrimColor: number;
  readonly sigilColor: number;
  readonly brazierGlow: number;
  readonly runeStyle: BossRuneStyle;
  readonly braziers: ReadonlyArray<readonly [number, number]>;
  readonly banners: ReadonlyArray<readonly [number, number]>;
}

export const BOSS_ARENA_THEMES: readonly BossArenaThemeConfig[] = [
  {
    id: 'crimson_citadel',
    bossNameVi: 'HUYẾT CHIẾN TƯỚNG • CRIMSON WARLORD',
    arenaTitleVi: 'Pháo Đài Huyết Sắt',
    bossTextureKey: 'w4_boss_crimson_warlord',
    bossEngine: 'warlord',
    monsterTag: 'boss_iron_fang',
    accentColor: 0xef4444,
    phase2Tint: 0xff6b81,
    floorTint: 0x450a0a,
    floorTintAlpha: 0.2,
    carpetColor: 0x7f1d1d,
    carpetTrimColor: 0xd97706,
    sigilColor: 0xf97316,
    brazierGlow: 0xf97316,
    runeStyle: 'cross',
    braziers: [[5, 4], [18, 4], [5, 13], [18, 13], [8, 8], [15, 8]],
    banners: [[9, 2], [14, 2], [6, 2], [17, 2]],
  },
  {
    id: 'void_sanctum',
    bossNameVi: 'HƯ KHÔNG PHÁP VƯƠNG • VOID ARCHON',
    arenaTitleVi: 'Thánh Đường Hư Không',
    bossTextureKey: 'w4_boss_void_archon',
    bossEngine: 'archon',
    monsterTag: 'boss_abyssal',
    accentColor: 0xa855f7,
    phase2Tint: 0xc084fc,
    floorTint: 0x1e1b4b,
    floorTintAlpha: 0.26,
    carpetColor: 0x3b0764,
    carpetTrimColor: 0x38bdf8,
    sigilColor: 0x38bdf8,
    brazierGlow: 0x38bdf8,
    runeStyle: 'arcane_ring',
    braziers: [[6, 4], [17, 4], [6, 13], [17, 13], [11, 3], [12, 3]],
    banners: [[8, 2], [15, 2]],
  },
  {
    id: 'obsidian_vault',
    bossNameVi: 'HẮC THIẾT THƯƠNG VƯƠNG • OBSIDIAN LANCER',
    arenaTitleVi: 'Hành Lang Băng Thiết',
    bossTextureKey: 'w4_boss_obsidian_lancer',
    bossEngine: 'warlord',
    monsterTag: 'boss_iron_fang',
    accentColor: 0x38bdf8,
    phase2Tint: 0x7dd3fc,
    floorTint: 0x0f172a,
    floorTintAlpha: 0.28,
    carpetColor: 0x1e293b,
    carpetTrimColor: 0x67e8f9,
    sigilColor: 0x67e8f9,
    brazierGlow: 0x67e8f9,
    runeStyle: 'lance_lanes',
    braziers: [[4, 5], [19, 5], [4, 10], [19, 10], [4, 14], [19, 14]],
    banners: [[9, 2], [14, 2]],
  },
  {
    id: 'bone_ossuary',
    bossNameVi: 'CỐT VƯƠNG BẤT TỬ • BONE SOVEREIGN',
    arenaTitleVi: 'Hầm Mộ Cốt Vương',
    bossTextureKey: 'w4_boss_bone_sovereign',
    bossEngine: 'archon',
    monsterTag: 'boss_abyssal',
    accentColor: 0x34d399,
    phase2Tint: 0xfde047,
    floorTint: 0x064e3b,
    floorTintAlpha: 0.22,
    carpetColor: 0x1c1917,
    carpetTrimColor: 0xfacc15,
    sigilColor: 0x34d399,
    brazierGlow: 0x34d399,
    runeStyle: 'ossuary_hex',
    braziers: [[6, 5], [17, 5], [6, 12], [17, 12], [9, 6], [14, 6]],
    banners: [[10, 2], [13, 2]],
  },
];

export function getBossThemeForFloor(floor: number): BossArenaThemeConfig {
  const safeFloor = Math.max(1, Math.floor(floor));
  return BOSS_ARENA_THEMES[(safeFloor - 1) % BOSS_ARENA_THEMES.length];
}
