import Phaser from 'phaser';
import { DEEPWOOD_ATLAS_KEYS } from '../assets/EmeraldDeepwoodManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { DEPTH, TILE_SIZE } from '../config/constants';
import { DEEPWOOD_CREEK_BOUNDS } from '../config/emeraldDeepwoodLayout';
import type { WorldMapData } from './WorldMapGenerator';

const CP = DEEPWOOD_ATLAS_KEYS.cainosProps;
const CS = DEEPWOOD_ATLAS_KEYS.cainosStruct;
const ST = DEEPWOOD_ATLAS_KEYS.stealthixSpring;
const H = HAVENFALL_ATLAS_KEYS.hyptosis;
const A = HAVENFALL_ATLAS_KEYS.ansimuz;
const P = HAVENFALL_ATLAS_KEYS.cainosPlants;

function placeSprite(
  scene: Phaser.Scene,
  tx: number,
  ty: number,
  key: string,
  frame: string,
  depth: number,
  intScale: 1 | 2 = 1,
  out?: Phaser.GameObjects.GameObject[],
): Phaser.GameObjects.Image | null {
  if (!scene.textures.exists(key) || !scene.textures.get(key).has(frame)) return null;
  const img = scene.add
    .image(Math.round((tx + 0.5) * TILE_SIZE), Math.round((ty + 1.0) * TILE_SIZE), key, frame)
    .setOrigin(0.5, 1)
    .setScale(intScale)
    .setDepth(depth);
  out?.push(img);
  return img;
}

function renderForestEntrance(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Real mossy stone entrance arch + East/West wooden signposts + notice board
  placeSprite(scene, 32, 57.5, CS, 'arch_stone', DEPTH.entity + 4, 1, out);
  placeSprite(scene, 34.5, 58.2, CP, 'sign_east', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, 29.5, 58.2, CP, 'sign_west', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, 35.5, 54.5, ST, 'sign_board', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, 27.5, 56, P, 'oak_large_1', DEPTH.entity + 3, 1, out);
  placeSprite(scene, 36.8, 56, P, 'oak_large_2', DEPTH.entity + 3, 1, out);
}

function renderGreenMeadow(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Giant central Meadow Oak (trunk solid at 36,40; canopy passable at DEPTH.entity + 3!)
  placeSprite(scene, 36, 40.5, P, 'oak_large_1', DEPTH.entity + 3, 1, out);
  placeSprite(scene, 26, 40, CP, 'boulder_large', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, 38, 46, ST, 'fallen_log', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, 29, 47, P, 'bush_2', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, 35, 39, P, 'bush_1', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, 30, 38, CP, 'rock_med', DEPTH.landmark + 1, 1, out);

  // Peaceful patrolling Woodland Deer in Green Meadow
  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.deer) && scene.anims.exists('hf_deer_walk')) {
    const deer = scene.add
      .sprite(Math.round(28 * TILE_SIZE), Math.round(42 * TILE_SIZE), HAVENFALL_ATLAS_KEYS.deer)
      .setScale(1)
      .setDepth(DEPTH.entity - 1);
    deer.play('hf_deer_walk');
    scene.tweens.add({
      targets: deer,
      x: Math.round(33 * TILE_SIZE),
      duration: 4200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
      onYoyo: () => deer.setFlipX(true),
      onRepeat: () => deer.setFlipX(false),
    });
    out.push(deer);
  }
}

function renderAncientWoods(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Giant Ancient Oak + dense canopy + red mushrooms + ancient rune monoliths
  placeSprite(scene, 14, 18.5, P, 'oak_large_1', DEPTH.entity + 3, 1, out);
  placeSprite(scene, 10, 22, P, 'oak_large_2', DEPTH.entity + 3, 1, out);
  placeSprite(scene, 18, 16, P, 'oak_med_3', DEPTH.entity + 3, 1, out);
  placeSprite(scene, 11, 16, A, 'pine_single', DEPTH.entity + 3, 2, out);
  placeSprite(scene, 19, 24, A, 'pine_single', DEPTH.entity + 3, 2, out);

  const mushrooms: ReadonlyArray<[number, number]> = [
    [13, 20], [16, 19], [12, 23], [17, 23], [15, 16],
  ];
  for (const [mx, my] of mushrooms) {
    placeSprite(scene, mx, my, ST, 'mushroom_red', DEPTH.landmark + 2, 1, out);
  }
  placeSprite(scene, 12, 19, CP, 'rune_pillar_tall', DEPTH.wall + 2, 1, out);
  placeSprite(scene, 17, 21, CP, 'rune_stone', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, 13, 24, ST, 'fallen_log', DEPTH.landmark + 2, 1, out);

  // Patrolling Woodland Fox in Ancient Woods
  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.fox) && scene.anims.exists('hf_fox_walk')) {
    const fox = scene.add
      .sprite(Math.round(13 * TILE_SIZE), Math.round(25 * TILE_SIZE), HAVENFALL_ATLAS_KEYS.fox)
      .setScale(1)
      .setDepth(DEPTH.entity - 1);
    fox.play('hf_fox_walk');
    scene.tweens.add({
      targets: fox,
      x: Math.round(17 * TILE_SIZE),
      duration: 3400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
      onYoyo: () => fox.setFlipX(true),
      onRepeat: () => fox.setFlipX(false),
    });
    out.push(fox);
  }
}

function renderCrystalCreek(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  const ck = DEEPWOOD_CREEK_BOUNDS;
  // Real water tiles filling the creek channel
  for (let y = ck.y1; y <= ck.y2; y += 1) {
    for (let x = ck.x1; x <= ck.x2; x += 1) {
      placeSprite(scene, x, y, ST, 'water_tile', DEPTH.floor + 2, 1, out);
    }
  }

  // Live animated Wave 1 river surface strips along the creek
  if (scene.textures.exists('w1_env_river') && scene.anims.exists('w1_env_river')) {
    for (let y = ck.y1 + 1; y <= ck.y2 - 1; y += 3) {
      if (y >= ck.bridgeY1 - 1 && y <= ck.bridgeY2 + 1) continue;
      const riv = scene.add
        .sprite(Math.round((ck.x1 + 2) * TILE_SIZE), Math.round((y + 0.5) * TILE_SIZE), 'w1_env_river')
        .setDepth(DEPTH.floor + 3)
        .setAlpha(0.72);
      riv.play('w1_env_river');
      out.push(riv);
    }
  }

  // Real Hyptosis Waterfall cascading into the top of Crystal Creek + animated ripples
  placeSprite(scene, ck.waterfallTx, ck.waterfallTy + 1.5, H, 'waterfall_tall', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, ck.waterfallTx + 1, ck.waterfallTy + 1.5, H, 'waterfall_tall', DEPTH.landmark + 2, 1, out);
  if (scene.textures.exists('w1_env_ripples') && scene.anims.exists('w1_env_ripples')) {
    const splash = scene.add
      .sprite(Math.round((ck.waterfallTx + 1) * TILE_SIZE), Math.round((ck.waterfallTy + 2) * TILE_SIZE), 'w1_env_ripples')
      .setDepth(DEPTH.landmark + 3);
    splash.play('w1_env_ripples');
    out.push(splash);
  }

  // Real traversable stone bridge spanning Crystal Creek at y: 35..37
  placeSprite(scene, ck.x1 + 0.5, ck.bridgeY2 + 0.2, CS, 'bridge_stone', DEPTH.landmark + 1, 1, out);
  placeSprite(scene, ck.x1 + 2.5, ck.bridgeY2 + 0.2, CS, 'bridge_stone', DEPTH.landmark + 1, 1, out);

  // Riverbank boulders & lush bushes
  placeSprite(scene, ck.x1 - 1.2, ck.y1 + 2, CP, 'boulder_large', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, ck.x2 + 1.5, ck.y1 + 3, CP, 'boulder_large', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, ck.x1 - 1, ck.y2 - 2, P, 'bush_3', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, ck.x2 + 1.2, ck.y2 - 3, P, 'bush_2', DEPTH.landmark + 2, 1, out);
}

function renderAbandonedCamp(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Real weathered camp shelter canopy + wooden crates + barrels + logs + live campfire
  placeSprite(scene, 11.5, 41.2, H, 'market_stall', DEPTH.wall + 2, 1, out);
  placeSprite(scene, 13.8, 41.2, CP, 'crate_tall', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, 14.8, 41.6, CP, 'barrel_wood', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, 10.2, 43.2, CP, 'crate_small', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, 15.5, 44.8, ST, 'fallen_log', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, 11.5, 45.2, ST, 'fallen_log', DEPTH.landmark + 2, 1, out);

  // Live campfire flame + warm ember halo at camp center (13.5, 43.5)
  const fx = Math.round(13.5 * TILE_SIZE);
  const fy = Math.round(43.5 * TILE_SIZE);
  const glow = scene.add.circle(fx, fy, 36, 0xf97316, 0.2).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.landmark);
  out.push(glow);
  if (scene.textures.exists('vfx_pixel_fire') && scene.anims.exists('vfx_pixel_fire')) {
    const fire = scene.add.sprite(fx, fy - 4, 'vfx_pixel_fire').setDepth(DEPTH.landmark + 3).setBlendMode(Phaser.BlendModes.ADD);
    fire.play('vfx_pixel_fire');
    out.push(fire);
  }
}

function renderAncientRuins(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Real Cainos Ancient Ruins Sanctuary: central rune altar, Goddess statue, 4 stone pillars, mossy arches
  placeSprite(scene, 32, 17.2, CP, 'rune_altar', DEPTH.landmark + 1, 1, out);
  placeSprite(scene, 32, 13.2, CP, 'goddess_statue', DEPTH.wall + 2, 1, out);
  placeSprite(scene, 32, 11.0, CS, 'arch_mossy', DEPTH.entity + 4, 1, out);
  placeSprite(scene, 32, 20.5, CS, 'arch_mossy', DEPTH.entity + 4, 1, out);

  placeSprite(scene, 27, 13.6, CP, 'pillar_intact', DEPTH.wall + 2, 1, out);
  placeSprite(scene, 37, 13.6, CP, 'pillar_intact', DEPTH.wall + 2, 1, out);
  placeSprite(scene, 27, 17.6, CP, 'pillar_ruined', DEPTH.wall + 2, 1, out);
  placeSprite(scene, 37, 17.6, CP, 'pillar_ruined', DEPTH.wall + 2, 1, out);

  placeSprite(scene, 29, 15.5, CP, 'stone_bench', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, 35.5, 16.5, CP, 'ruined_well', DEPTH.landmark + 2, 1, out);
  placeSprite(scene, 25.5, 12.5, P, 'oak_large_2', DEPTH.entity + 3, 1, out);
  placeSprite(scene, 38.5, 12.5, P, 'oak_large_1', DEPTH.entity + 3, 1, out);
}

/**
 * Renders Emerald Deepwood's 6 handcrafted open-world forest areas using 100% real bitmap pixel art
 * at strict integer scales (1x for 32px native, 2x for 16px native).
 */
export function renderEmeraldDeepwood(
  scene: Phaser.Scene,
  map: WorldMapData,
  out: Phaser.GameObjects.GameObject[],
): void {
  if (map.zone !== 'FIELD' || !map.mapId.startsWith('emerald_deepwood_')) return;
  renderForestEntrance(scene, out);
  renderGreenMeadow(scene, out);
  renderAncientWoods(scene, out);
  renderCrystalCreek(scene, out);
  renderAbandonedCamp(scene, out);
  renderAncientRuins(scene, out);
}
