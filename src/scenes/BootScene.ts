import Phaser from 'phaser';
import {
  preloadEmeraldDeepwoodAssets,
  registerEmeraldDeepwoodFrames,
} from '../assets/EmeraldDeepwoodManifest';
import {
  preloadGenshinVfxAssets,
  registerGenshinVfxAnims,
} from '../assets/GenshinVfxManifest';
import { preloadWave1Assets, registerWave1Animations } from '../assets/Wave1AssetManifest';
import { preloadScenicArtAssets, registerScenicTilesetFrames } from '../assets/ScenicTilesetManifest';
import {
  preloadWave2HavenfallAssets,
  registerWave2HavenfallFrames,
} from '../assets/Wave2HavenfallManifest';
import {
  preloadWave4ClassAssets,
  registerWave4ClassFilters,
} from '../assets/Wave4ClassManifest';
import {
  preloadWave4CombatAssets,
  registerWave4CombatFilters,
} from '../assets/Wave4CombatManifest';
import {
  preloadWave4SettlementAssets,
  registerWave4NearestFilters,
} from '../assets/Wave4SettlementManifest';
import { preloadVfxSprites, registerVfxAnimations } from '../combat/VfxSprites';
import { SCENE_KEYS, TEXTURE_KEYS } from '../config/constants';
import { preloadItemIcons, registerItemTextureManager } from '../items/WeaponSpriteRenderer';
import { generateBiomeTextures } from '../world/BiomeTextureGenerator';
import {
  generateFallbackByKey,
  generateProceduralAlwaysTextures,
} from './FallbackTextures';
import { startLazyScene } from './LazySceneLoader';

const GENERATED_ASSETS: ReadonlyArray<{ key: string; path: string }> = [
  { key: TEXTURE_KEYS.floor, path: 'assets/generated/floor_tile_01.png' },
  { key: TEXTURE_KEYS.wall, path: 'assets/generated/wall_tile_01.png' },
  { key: TEXTURE_KEYS.grassTile, path: 'assets/generated/grass_tile_01.png' },
  { key: TEXTURE_KEYS.grassFlower, path: 'assets/generated/grass_flower_01.png' },
  { key: TEXTURE_KEYS.dirtPath, path: 'assets/generated/dirt_path_01.png' },
  { key: TEXTURE_KEYS.plazaCobble, path: 'assets/generated/plaza_cobble.png' },
  { key: TEXTURE_KEYS.treeObstacle, path: 'assets/generated/tree_obstacle.png' },
  { key: TEXTURE_KEYS.rockPillar, path: 'assets/generated/rock_pillar.png' },
  { key: TEXTURE_KEYS.brazierProp, path: 'assets/generated/brazier_prop.png' },
  { key: TEXTURE_KEYS.bannerProp, path: 'assets/generated/banner_prop.png' },
  { key: TEXTURE_KEYS.oreNode, path: 'assets/generated/ore_node.png' },
  { key: TEXTURE_KEYS.chest, path: 'assets/generated/chest_closed.png' },
  { key: TEXTURE_KEYS.chestOpen, path: 'assets/generated/chest_open.png' },
  { key: TEXTURE_KEYS.portal, path: 'assets/generated/portal_crystal.png' },
  { key: TEXTURE_KEYS.player, path: 'assets/generated/player_idle.png' },
  { key: TEXTURE_KEYS.enemyMelee, path: 'assets/generated/enemy_melee.png' },
  { key: TEXTURE_KEYS.enemyRanged, path: 'assets/generated/enemy_ranged.png' },
  { key: TEXTURE_KEYS.enemyShield, path: 'assets/generated/enemy_shield.png' },
  { key: TEXTURE_KEYS.bossFloor1, path: 'assets/generated/boss_floor1.png' },
  { key: TEXTURE_KEYS.bossGleamEyes, path: 'assets/generated/boss_gleameyes.png' },
  { key: TEXTURE_KEYS.npcSmith, path: 'assets/generated/npc_smith.png' },
  { key: TEXTURE_KEYS.iconSonicLeap, path: 'assets/generated/icon_sonic_leap.png' },
];

export class BootScene extends Phaser.Scene {
  private readonly failedKeys = new Set<string>();

  constructor() {
    super(SCENE_KEYS.boot);
  }

  preload(): void {
    this.failedKeys.clear();
    const cx = this.scale.width / 2;
    const cy = this.scale.height / 2;
    const barW = Math.min(340, this.scale.width - 64);
    const barBg = this.add.rectangle(cx, cy + 12, barW, 14, 0x1e1635).setStrokeStyle(2, 0xd97706);
    const barFill = this.add.rectangle(cx - barW / 2 + 2, cy + 12, 4, 10, 0xfacc15).setOrigin(0, 0.5);
    const label = this.add
      .text(cx, cy - 16, 'AETHER SPIRE — ĐANG TẢI 0%', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fef08a',
      })
      .setOrigin(0.5);

    this.load.on(Phaser.Loader.Events.PROGRESS, (value: number) => {
      const pct = Math.round(value * 100);
      barFill.width = Math.max(4, Math.round((barW - 4) * value));
      label.setText(`AETHER SPIRE — ĐANG TẢI ${pct}%`);
    });
    this.load.once(Phaser.Loader.Events.COMPLETE, () => {
      barBg.destroy();
      barFill.destroy();
      label.destroy();
    });
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      this.failedKeys.add(file.key);
    });
    for (const asset of GENERATED_ASSETS) {
      this.load.image(asset.key, asset.path);
    }
    preloadVfxSprites(this);
    preloadItemIcons(this);
    preloadWave1Assets(this, true);
    preloadScenicArtAssets(this);
    preloadWave2HavenfallAssets(this);
    preloadEmeraldDeepwoodAssets(this);
    preloadWave4SettlementAssets(this);
    preloadWave4CombatAssets(this);
    preloadWave4ClassAssets(this);
    preloadGenshinVfxAssets(this);
  }

  create(): void {
    for (const asset of GENERATED_ASSETS) {
      if (this.failedKeys.has(asset.key) || !this.textures.exists(asset.key)) {
        generateFallbackByKey(this, asset.key);
      }
    }
    generateProceduralAlwaysTextures(this);
    generateBiomeTextures(this);
    registerVfxAnimations(this);
    registerWave1Animations(this);
    registerScenicTilesetFrames(this);
    registerWave2HavenfallFrames(this);
    registerEmeraldDeepwoodFrames(this);
    registerWave4NearestFilters(this);
    registerWave4CombatFilters(this);
    registerWave4ClassFilters(this);
    registerGenshinVfxAnims(this);
    registerItemTextureManager(this.textures);

    if (typeof window !== 'undefined') {
      if (window.location.search.includes('editor=map')) {
        void startLazyScene(this, 'MapEditorScene');
        return;
      }
      if (window.location.search.includes('preview=scenic-regions')) {
        void startLazyScene(this, 'ScenicRegionsPreviewScene');
        return;
      }
      if (window.location.search.includes('preview=guild-hall')) {
        void startLazyScene(this, 'GuildHallPreviewScene');
        return;
      }
      if (window.location.search.includes('preview=themed-maps')) {
        void startLazyScene(this, 'ThemedMapsPreviewScene');
        return;
      }
      if (window.location.search.includes('preview=emerald-deepwood')) {
        void startLazyScene(this, 'EmeraldDeepwoodPreviewScene');
        return;
      }
      if (
        window.location.search.includes('preview=havenfall-v2') ||
        window.location.search.includes('preview=timberbrook') ||
        window.location.search.includes('preview=ironhaven')
      ) {
        void startLazyScene(this, 'HavenfallV2PreviewScene');
        return;
      }
      if (window.location.search.includes('preview=havenfall')) {
        void startLazyScene(this, 'HavenfallPreviewScene');
        return;
      }
      if (window.location.search.includes('preview=wave1')) {
        void startLazyScene(this, 'AssetPreviewScene');
        return;
      }
    }
    this.scene.start(SCENE_KEYS.title);
  }
}
