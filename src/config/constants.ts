export const GAME_WIDTH = 640;
export const GAME_HEIGHT = 360;
export const TILE_SIZE = 32;
export const MAX_DUNGEON_FLOOR = 100;

export type ZoneId = 'TOWN' | 'FIELD' | 'BOSS_ARENA';
export type WorldLayer = 'overworld' | 'dungeon';

export const enum WorldTileKind {
  Grass = 0,
  Dirt = 1,
  Stone = 2,
  Tree = 3,
  Wall = 4,
  Pillar = 5,
}

export type PlayerState =
  | 'IDLE'
  | 'MOVE'
  | 'ATTACK'
  | 'DASH'
  | 'PARRY'
  | 'BLOCK'
  | 'GUARD_BREAK'
  | 'SWORD_SKILL'
  | 'SKILL2'
  | 'ULTIMATE'
  | 'TELEPORTING'
  | 'HURT'
  | 'DEAD';

export type BossState =
  | 'IDLE'
  | 'CHASE'
  | 'CLEAVE_WINDUP'
  | 'CLEAVE_STRIKE'
  | 'DELAYED_COMBO_WINDUP'
  | 'DELAYED_COMBO_STRIKE'
  | 'FEINT_BLINK_WINDUP'
  | 'FEINT_BLINK_STRIKE'
  | 'LEAP_WINDUP'
  | 'LEAP_AIR'
  | 'DOUBLE_DASH_WINDUP'
  | 'DOUBLE_DASH_STRIKE'
  | 'RECOVER'
  | 'DEAD';

export type Boss2State =
  | 'CHASE'
  | 'SWEEP_WIND'
  | 'SWEEP_2'
  | 'BREATH_WIND'
  | 'BREATH_FIRE'
  | 'BLINK_MIRAGE'
  | 'SPIRAL_BARRAGE'
  | 'LEAP_WIND'
  | 'LEAP_AIR'
  | 'ERUPTIONS'
  | 'RECOVER';

export type EnemyKind = 'melee' | 'ranged' | 'shield';

export interface TileCoord {
  x: number;
  y: number;
}

export const TEXTURE_KEYS = {
  floor: 'floor_tile_01',
  wall: 'wall_tile',
  grassTile: 'grass_tile_01',
  grassFlower: 'grass_flower_01',
  dirtPath: 'dirt_path_01',
  plazaCobble: 'plaza_cobble',
  treeObstacle: 'tree_obstacle',
  rockPillar: 'rock_pillar',
  brazierProp: 'brazier_prop',
  bannerProp: 'banner_prop',
  oreNode: 'ore_node',
  herbNode: 'herb_node',
  fountain: 'healing_fountain',
  anvil: 'smith_anvil',
  chest: 'chest_icon',
  chestOpen: 'chest_open',
  portal: 'floor_portal',
  player: 'player_idle',
  enemyMelee: 'enemy_melee',
  enemyRanged: 'enemy_ranged',
  enemyShield: 'enemy_shield',
  enemyBullet: 'enemy_bullet',
  blueFlame: 'blue_flame',
  bossFloor1: 'boss_floor1',
  bossGleamEyes: 'boss_gleameyes',
  npcSmith: 'npc_smith',
  bossSigil: 'boss_sigil',
  iconSonicLeap: 'icon_sonic_leap',
  swordBlade: 'sword_blade',
  darkRepulser: 'dark_repulser',
  reflectedBullet: 'reflected_bullet',
} as const;

export const SCENE_KEYS = {
  boot: 'BootScene',
  title: 'TitleScene',
  game: 'GameScene',
  ui: 'UIScene',
} as const;

export const DEPTH = {
  floor: 0,
  landmark: 5,
  telegraph: 6,
  loot: 8,
  wall: 10,
  entity: 20,
  projectile: 22,
  vfx: 30,
  popup: 40,
} as const;

/** Shared continuous Y-depth inside the entity band so roofs, trees, NPCs & Kael sort accurately. */
export function computeYDepth(footY: number, worldH: number, bias = 0): number {
  const norm = worldH > 0 ? Math.max(0, Math.min(1, footY / worldH)) : 0.5;
  return DEPTH.entity - 3 + norm * 6 + bias;
}
