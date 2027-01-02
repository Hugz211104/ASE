import Phaser from 'phaser';
import type { ShrineKind } from '../config/arpgConfig';
import type { TileCoord, WorldLayer, ZoneId } from '../config/constants';
import type { MonsterTag } from '../config/elementConfig';
import type { EnvironmentState } from '../config/environmentConfig';

export interface PlayerStatsPayload {
  hp: number;
  maxHp: number;
  atk: number;
  critChance: number;
  cdr: number;
  potions: number;
  maxPotions: number;
  potionCooldownRatio: number;
  potionReady: boolean;
  atkPotions?: number;
  defPotions?: number;
  atkBuffSec?: number;
  defBuffSec?: number;
  skillCooldownRatio: number;
  skillReady: boolean;
  skill2CooldownRatio: number;
  skill2Ready: boolean;
  ultCooldownRatio: number;
  ultReady: boolean;
  guard: number;
  maxGuard: number;
  guardBroken: boolean;
  parryReady: boolean;
  dualBlades: boolean;
  dead: boolean;
  zone: ZoneId;
  floor: number;
  playerName: string;
  totalKills: number;
  shrineKind?: ShrineKind;
  shrineSecLeft?: number;
  playerScreenY?: number;
}

export interface BossStatsPayload {
  visible: boolean;
  name: string;
  hp: number;
  maxHp: number;
  phase2: boolean;
  monsterTag?: MonsterTag;
}

export interface MinimapCampDot {
  x: number;
  y: number;
  alive: boolean;
  isElite: boolean;
}

export interface MinimapUpdatePayload {
  mapId?: string;
  zone: ZoneId;
  cols: number;
  rows: number;
  playerTx: number;
  playerTy: number;
  pathCoords: readonly TileCoord[];
  camps: readonly MinimapCampDot[];
  ores: readonly TileCoord[];
  shrines?: readonly TileCoord[];
  townGate?: TileCoord;
  bossGate?: TileCoord;
  exploredGrid?: Uint8Array;
  exploredPct?: number;
  solidGrid?: readonly (readonly boolean[])[];
  biomeFloorColor?: number;
  biomePathColor?: number;
}

export interface TravelPayload {
  zone: ZoneId;
  floor?: number;
  spawnKey?: 'center' | 'north' | 'south';
  layer?: WorldLayer;
  envOverride?: Partial<EnvironmentState>;
}

export interface ComboHitPayload {
  count: number;
  isCrit: boolean;
  color: string;
}

export interface WeaponStrikePayload {
  hand: 'main' | 'off' | 'both';
  isFinisher: boolean;
}

export interface GameEventMap {
  'zone:changed': {
    zone: ZoneId;
    floor: number;
    biomeName: string;
    env: EnvironmentState;
  };
  'minimap:update': MinimapUpdatePayload;
  'player:stats': PlayerStatsPayload;
  'boss:stats': BossStatsPayload;
  'combat:combo': ComboHitPayload;
  'combat:weapon_strike': WeaponStrikePayload;
  'floor:cleared': {
    floor: number;
    bossName: string;
  };
  'player:died': {
    floor: number;
    zone: ZoneId;
    totalKills: number;
    lostSummary: string;
  };
  'world:travel': TravelPayload;
  'world:respawn_town': Record<string, never>;
  'world:save_and_title': Record<string, never>;
  'ui:open_inventory': Record<string, never>;
  'ui:open_blacksmith': Record<string, never>;
  'ui:open_floor_select': Record<string, never>;
  'ui:open_world_map': Record<string, never>;
  'ui:open_help': { tab?: 'tutorial' | 'keyboard' };
  'ui:open_npc_relation': { npcId: string };
  'inventory:changed': Record<string, never>;
  'lang:changed': { lang: 'vi' | 'en' };
  'dual_blades:unlocked': Record<string, never>;
  'ui:toast': {
    message: string;
    color: string;
  };
  'ui:interact_hint': {
    label: string;
    color?: string;
  } | null;
}

class TypedEventBus {
  private readonly emitter = new Phaser.Events.EventEmitter();
  private lastZone?: GameEventMap['zone:changed'];
  private lastMinimap?: MinimapUpdatePayload;
  private lastPlayerStats?: PlayerStatsPayload;
  private lastBossStats?: BossStatsPayload;

  on<K extends keyof GameEventMap>(
    event: K,
    listener: (payload: GameEventMap[K]) => void,
    context?: unknown,
  ): this {
    this.emitter.on(event, listener, context);
    return this;
  }

  off<K extends keyof GameEventMap>(
    event: K,
    listener: (payload: GameEventMap[K]) => void,
    context?: unknown,
  ): this {
    this.emitter.off(event, listener, context);
    return this;
  }

  emit<K extends keyof GameEventMap>(event: K, payload: GameEventMap[K]): boolean {
    if (event === 'zone:changed') this.lastZone = payload as GameEventMap['zone:changed'];
    else if (event === 'minimap:update') this.lastMinimap = payload as MinimapUpdatePayload;
    else if (event === 'player:stats') this.lastPlayerStats = payload as PlayerStatsPayload;
    else if (event === 'boss:stats') this.lastBossStats = payload as BossStatsPayload;
    return this.emitter.emit(event, payload);
  }

  getLastZone(): GameEventMap['zone:changed'] | undefined { return this.lastZone; }
  getLastMinimap(): MinimapUpdatePayload | undefined { return this.lastMinimap; }
  getLastPlayerStats(): PlayerStatsPayload | undefined { return this.lastPlayerStats; }
  getLastBossStats(): BossStatsPayload | undefined { return this.lastBossStats; }
}

export const EventBus = new TypedEventBus();
