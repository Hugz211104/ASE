import Phaser from 'phaser';
import { SCENE_KEYS, TEXTURE_KEYS } from '../config/constants';
import {
  generateFallbackByKey,
  generateProceduralAlwaysTextures,
} from './FallbackTextures';

const GENERATED_ASSETS: ReadonlyArray<{ key: string; path: string }> = [
  { key: TEXTURE_KEYS.floor, path: 'assets/generated/floor_tile_01.png' },
  { key: TEXTURE_KEYS.wall, path: 'assets/generated/wall_tile_01.png' },
  { key: TEXTURE_KEYS.oreNode, path: 'assets/generated/ore_node.png' },
  { key: TEXTURE_KEYS.chest, path: 'assets/generated/chest_closed.png' },
  { key: TEXTURE_KEYS.chestOpen, path: 'assets/generated/chest_open.png' },
  { key: TEXTURE_KEYS.portal, path: 'assets/generated/portal_crystal.png' },
  { key: TEXTURE_KEYS.player, path: 'assets/generated/player_idle.png' },
  { key: TEXTURE_KEYS.enemyMelee, path: 'assets/generated/enemy_melee.png' },
  { key: TEXTURE_KEYS.enemyRanged, path: 'assets/generated/enemy_ranged.png' },
  { key: TEXTURE_KEYS.bossFloor1, path: 'assets/generated/boss_floor1.png' },
  { key: TEXTURE_KEYS.iconSonicLeap, path: 'assets/generated/icon_sonic_leap.png' },
];

// Procedural pixel-art fallbacks used until gemini-nano-banana-3 quota/capacity resets
const PROCEDURAL_FALLBACK_KEYS: readonly string[] = [
  TEXTURE_KEYS.grassTile,
  TEXTURE_KEYS.dirtPath,
  TEXTURE_KEYS.treeObstacle,
  TEXTURE_KEYS.enemyShield,
  TEXTURE_KEYS.bossGleamEyes,
  TEXTURE_KEYS.npcSmith,
];

export class BootScene extends Phaser.Scene {
  private readonly failedKeys = new Set<string>();

  constructor() {
    super(SCENE_KEYS.boot);
  }

  preload(): void {
    this.failedKeys.clear();
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      this.failedKeys.add(file.key);
    });
    for (const asset of GENERATED_ASSETS) {
      this.load.image(asset.key, asset.path);
    }
  }

  create(): void {
    for (const asset of GENERATED_ASSETS) {
      if (this.failedKeys.has(asset.key) || !this.textures.exists(asset.key)) {
        generateFallbackByKey(this, asset.key);
      }
    }
    for (const key of PROCEDURAL_FALLBACK_KEYS) {
      generateFallbackByKey(this, key);
    }
    generateProceduralAlwaysTextures(this);

    this.scene.start(SCENE_KEYS.title);
  }
}
