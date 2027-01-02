import type { EnemyKind } from './constants';

export interface GateCoord {
  readonly tx: number;
  readonly ty: number;
}

export interface BiomeConfig {
  readonly name: string;
  readonly grassTint: number;
  readonly treeTint: number;
  readonly dirtTint: number;
}

export interface CampMemberSpec {
  readonly kind: EnemyKind;
  readonly isElite?: boolean;
}

export interface CampConfig {
  readonly id: string;
  readonly label: string;
  readonly tx: number;
  readonly ty: number;
  readonly isEliteCamp: boolean;
  readonly members: readonly CampMemberSpec[];
}

export const WORLD_CONFIG = {
  town: {
    cols: 56,
    rows: 42,
    plaza: { x1: 21, y1: 16, x2: 35, y2: 26 },
    fountain: { tx: 28, ty: 21, healRadiusTiles: 3.0, healPerSec: 25 },
    blacksmith: { tx: 13, ty: 20, anvilTx: 14, anvilTy: 20 },
    teleportGate: { tx: 44, ty: 19 },
    northExit: { x1: 26, x2: 30, ty: 1 },
    spawnCenter: { tx: 28, ty: 24 },
    spawnFromNorth: { tx: 28, ty: 4 },
    interactRadius: 48,
  },
  field: {
    cols: 64,
    rows: 64,
    borderTiles: 2,
    southGate: { tx: 32, ty: 60 } as GateCoord,
    crossroads: { tx: 32, ty: 34 } as GateCoord,
    northBossGate: { tx: 32, ty: 4 } as GateCoord,
    campClearRadiusTiles: 5,
    gateClearRadiusTiles: 4,
    patrolRadiusTiles: 4,
    aggroRadiusTiles: 7.5,
    assistRadiusTiles: 5,
    leashRadiusTiles: 13,
    leashSpeedMult: 1.5,
    respawnMs: 25000,
    eliteRespawnMs: 180000,
    respawnDelayNearPlayerMs: 3000,
    respawnSafeDistTiles: 8,
    eliteScale: 1.35,
    eliteHpMult: 3.0,
    eliteAtkMult: 1.5,
    interactRadius: 48,
    harvest: {
      oreCount: 6,
      oreHits: 3,
      oreRespawnMs: 40000,
      herbCount: 5,
      herbHits: 1,
      herbRespawnMs: 40000,
      chestCount: 2,
    },
    biomes: [
      { name: 'EMERALD MEADOW', grassTint: 0xffffff, treeTint: 0xffffff, dirtTint: 0xffffff },
      { name: 'MOSSWOOD GROVE', grassTint: 0x9ad4c4, treeTint: 0x7cb8a8, dirtTint: 0xb6cbc4 },
      { name: 'ASHEN HIGHLAND', grassTint: 0xd9a79c, treeTint: 0xb8847a, dirtTint: 0xcfb0a8 },
    ] as readonly BiomeConfig[],
    camps: [
      {
        id: 'camp_sw',
        label: 'SW Meadow',
        tx: 16,
        ty: 48,
        isEliteCamp: false,
        members: [{ kind: 'melee' }, { kind: 'melee' }, { kind: 'melee' }],
      },
      {
        id: 'camp_se',
        label: 'SE Meadow',
        tx: 48,
        ty: 48,
        isEliteCamp: false,
        members: [{ kind: 'melee' }, { kind: 'melee' }, { kind: 'ranged' }, { kind: 'ranged' }],
      },
      {
        id: 'camp_wm',
        label: 'West Outpost',
        tx: 14,
        ty: 28,
        isEliteCamp: false,
        members: [{ kind: 'shield' }, { kind: 'shield' }, { kind: 'ranged' }, { kind: 'ranged' }],
      },
      {
        id: 'camp_em',
        label: 'East Outpost',
        tx: 50,
        ty: 28,
        isEliteCamp: false,
        members: [
          { kind: 'melee' },
          { kind: 'melee' },
          { kind: 'shield' },
          { kind: 'shield' },
          { kind: 'ranged' },
        ],
      },
      {
        id: 'camp_elite',
        label: 'Elite Bastion',
        tx: 18,
        ty: 12,
        isEliteCamp: true,
        members: [
          { kind: 'shield', isElite: true },
          { kind: 'melee' },
          { kind: 'ranged' },
        ],
      },
    ] as readonly CampConfig[],
  },
  bossArena: {
    cols: 24,
    rows: 18,
    playerSpawn: { tx: 12, ty: 15 },
    bossSpawn: { tx: 12, ty: 6 },
    triggerRow: 14,
    pillars: [
      { tx: 4, ty: 4 },
      { tx: 19, ty: 4 },
      { tx: 4, ty: 13 },
      { tx: 19, ty: 13 },
    ] as readonly GateCoord[],
    townPortal: { tx: 9, ty: 5 },
    nextFloorPortal: { tx: 15, ty: 5 },
    floorScalePerFloor: 0.25,
  },
  minimap: {
    marginRight: 10,
    marginTop: 10,
    padding: 4,
    width: 112,
    height: 112,
    updateIntervalMs: 120,
  },
} as const;
