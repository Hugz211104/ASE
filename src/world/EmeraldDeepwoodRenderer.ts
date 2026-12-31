import Phaser from 'phaser';
import { DEEPWOOD_ATLAS_KEYS } from '../assets/EmeraldDeepwoodManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { computeYDepth, DEPTH, TILE_SIZE } from '../config/constants';
import { DEEPWOOD_CREEK_BOUNDS } from '../config/emeraldDeepwoodLayout';
import type { WorldMapData } from './WorldMapGenerator';

const CP = DEEPWOOD_ATLAS_KEYS.cainosProps;
const CS = DEEPWOOD_ATLAS_KEYS.cainosStruct;
const CW = DEEPWOOD_ATLAS_KEYS.cainosWall;
const ST = DEEPWOOD_ATLAS_KEYS.stealthixSpring;
const H = HAVENFALL_ATLAS_KEYS.hyptosis;
const A = HAVENFALL_ATLAS_KEYS.ansimuz;
const P = HAVENFALL_ATLAS_KEYS.cainosPlants;
const FIELD_WORLD_H = 64 * TILE_SIZE;

function yDepth(footY: number, bias = 0): number {
  return computeYDepth(footY, FIELD_WORLD_H, bias);
}

function addShadow(
  scene: Phaser.Scene,
  tx: number,
  ty: number,
  w: number,
  h: number,
  out: Phaser.GameObjects.GameObject[],
): void {
  const sh = scene.add
    .ellipse(Math.round((tx + 0.5) * TILE_SIZE), Math.round((ty + 0.92) * TILE_SIZE), w, h, 0x0b0714, 0.28)
    .setDepth(DEPTH.floor + 1);
  out.push(sh);
}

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
  placeSprite(scene, 32, 57.5, CS, 'arch_stone', DEPTH.entity + 6, 1, out);
  placeSprite(scene, 34.5, 58.2, CP, 'sign_east', yDepth(59.2 * TILE_SIZE), 1, out);
  placeSprite(scene, 29.5, 58.2, CP, 'sign_west', yDepth(59.2 * TILE_SIZE), 1, out);
  placeSprite(scene, 35.5, 54.5, ST, 'sign_board', yDepth(55.5 * TILE_SIZE), 1, out);
  addShadow(scene, 27.0, 55.5, 72, 20, out);
  addShadow(scene, 37.0, 55.5, 72, 20, out);
  placeSprite(scene, 27.0, 55.5, P, 'oak_large_1', yDepth(56.5 * TILE_SIZE, 0.3), 1, out);
  placeSprite(scene, 37.0, 55.5, P, 'oak_large_2', yDepth(56.5 * TILE_SIZE, 0.3), 1, out);
}

function renderGreenMeadow(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Giant central Meadow Oak (trunk solid at 36,40; canopy passable!)
  addShadow(scene, 36, 40.2, 74, 22, out);
  addShadow(scene, 26, 40.2, 54, 16, out);
  placeSprite(scene, 36, 40.2, P, 'oak_large_1', yDepth(41.2 * TILE_SIZE, 0.3), 1, out);
  placeSprite(scene, 26, 40.2, CP, 'boulder_large', yDepth(41.2 * TILE_SIZE), 1, out);
  placeSprite(scene, 38, 46, ST, 'fallen_log', yDepth(47 * TILE_SIZE), 1, out);
  placeSprite(scene, 29, 47, P, 'bush_2', yDepth(48 * TILE_SIZE), 1, out);
  placeSprite(scene, 35, 39, P, 'bush_1', yDepth(40 * TILE_SIZE), 1, out);
  placeSprite(scene, 30, 38, CP, 'rock_med', DEPTH.landmark + 1, 1, out);

  // Peaceful patrolling Woodland Deer in Green Meadow
  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.deer) && scene.anims.exists('hf_deer_walk')) {
    const dy = Math.round(42 * TILE_SIZE);
    const deer = scene.add
      .sprite(Math.round(28 * TILE_SIZE), dy, HAVENFALL_ATLAS_KEYS.deer)
      .setScale(1)
      .setDepth(yDepth(dy, -0.4));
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
  addShadow(scene, 14, 18.2, 74, 22, out);
  addShadow(scene, 10, 21.2, 72, 20, out);
  addShadow(scene, 18, 15.2, 64, 18, out);
  addShadow(scene, 11, 16, 28, 10, out);
  addShadow(scene, 19, 24, 28, 10, out);
  placeSprite(scene, 14, 18.2, P, 'oak_large_1', yDepth(19.2 * TILE_SIZE, 0.3), 1, out);
  placeSprite(scene, 10, 21.2, P, 'oak_large_2', yDepth(22.2 * TILE_SIZE, 0.3), 1, out);
  placeSprite(scene, 18, 15.2, P, 'oak_med_3', yDepth(16.2 * TILE_SIZE, 0.3), 1, out);
  placeSprite(scene, 11, 16, A, 'pine_single', yDepth(17 * TILE_SIZE, 0.2), 2, out);
  placeSprite(scene, 19, 24, A, 'pine_single', yDepth(25 * TILE_SIZE, 0.2), 2, out);

  const mushrooms: ReadonlyArray<[number, number]> = [
    [13, 20], [16, 19], [12, 23], [17, 23], [15, 16],
  ];
  for (const [mx, my] of mushrooms) {
    placeSprite(scene, mx, my, ST, 'mushroom_red', DEPTH.landmark + 2, 1, out);
  }
  placeSprite(scene, 12, 19, CP, 'rune_pillar_tall', yDepth(20 * TILE_SIZE), 1, out);
  placeSprite(scene, 17, 21, CP, 'rune_stone', yDepth(22 * TILE_SIZE), 1, out);
  placeSprite(scene, 13, 24, ST, 'fallen_log', yDepth(25 * TILE_SIZE), 1, out);

  // Patrolling Woodland Fox in Ancient Woods
  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.fox) && scene.anims.exists('hf_fox_walk')) {
    const fy = Math.round(25 * TILE_SIZE);
    const fox = scene.add
      .sprite(Math.round(13 * TILE_SIZE), fy, HAVENFALL_ATLAS_KEYS.fox)
      .setScale(1)
      .setDepth(yDepth(fy, -0.4));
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

  // Solid south-facing stone cliff wall anchoring the waterfall (NO floating waterfall on flat grass!)
  placeSprite(scene, ck.x1 - 1, ck.waterfallTy, CW, 'cliff_l', DEPTH.wall + 1, 1, out);
  placeSprite(scene, ck.x1, ck.waterfallTy, CW, 'cliff_m', DEPTH.wall + 1, 1, out);
  placeSprite(scene, ck.x1 + 1, ck.waterfallTy, CW, 'cliff_m2', DEPTH.wall + 1, 1, out);
  placeSprite(scene, ck.x1 + 2, ck.waterfallTy, CW, 'cliff_m', DEPTH.wall + 1, 1, out);
  placeSprite(scene, ck.x2, ck.waterfallTy, CW, 'cliff_r', DEPTH.wall + 1, 1, out);

  // Real water tiles with Stealthix grass-to-water shoreline banks along every edge (zero sharp 90° cuts!)
  for (let y: number = ck.y1; y <= ck.y2; y += 1) {
    const atTop = y === ck.y1;
    const atBottom = y === ck.y2;
    for (let x: number = ck.x1; x <= ck.x2; x += 1) {
      const atLeft = x === ck.x1;
      const atRight = x === ck.x2;
      let frame = 'water_tile';
      if (atBottom && atLeft) frame = 'bank_bl';
      else if (atBottom && atRight) frame = 'bank_br';
      else if (atBottom) frame = 'bank_bottom';
      else if (atTop && atLeft) frame = 'bank_tl';
      else if (atTop && atRight) frame = 'bank_tr';
      else if (atLeft) frame = 'bank_left';
      else if (atRight) frame = 'bank_right';
      placeSprite(scene, x, y, ST, frame, DEPTH.floor + 2, 1, out);
    }
  }

  // Real Hyptosis Waterfall cascading down the stone cliff face into Crystal Creek + animated splash
  placeSprite(scene, ck.waterfallTx, ck.waterfallTy + 1.8, H, 'waterfall_tall', DEPTH.landmark + 3, 1, out);
  placeSprite(scene, ck.waterfallTx + 1, ck.waterfallTy + 1.8, H, 'waterfall_tall', DEPTH.landmark + 3, 1, out);
  if (scene.textures.exists('w1_env_ripples') && scene.anims.exists('w1_env_ripples')) {
    const splash = scene.add
      .sprite(Math.round((ck.waterfallTx + 1) * TILE_SIZE), Math.round((ck.waterfallTy + 2.2) * TILE_SIZE), 'w1_env_ripples')
      .setDepth(DEPTH.landmark + 4);
    splash.play('w1_env_ripples');
    out.push(splash);
  }

  // Stone bridge spanning Crystal Creek cleanly across the east/west dirt trail at y: 35..37
  placeSprite(scene, ck.x1 + 0.5, ck.bridgeY2 + 0.2, CS, 'bridge_stone', DEPTH.landmark + 1, 1, out);
  placeSprite(scene, ck.x1 + 2.5, ck.bridgeY2 + 0.2, CS, 'bridge_stone', DEPTH.landmark + 1, 1, out);

  // Riverbank boulders & lush bushes
  placeSprite(scene, ck.x1 - 1.2, ck.y1 + 2, CP, 'boulder_large', yDepth((ck.y1 + 3) * TILE_SIZE), 1, out);
  placeSprite(scene, ck.x2 + 1.5, ck.y1 + 3, CP, 'boulder_large', yDepth((ck.y1 + 4) * TILE_SIZE), 1, out);
  placeSprite(scene, ck.x1 - 1, ck.y2 - 2, P, 'bush_3', yDepth((ck.y2 - 1) * TILE_SIZE), 1, out);
  placeSprite(scene, ck.x2 + 1.2, ck.y2 - 3, P, 'bush_2', yDepth((ck.y2 - 2) * TILE_SIZE), 1, out);
}

function renderAbandonedCamp(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Authentic weathered adventurer camp — genuine ThomasWasTaken canvas tent + spaced camp props + campfire
  if (scene.textures.exists(DEEPWOOD_ATLAS_KEYS.campTent)) {
    const tentX = Math.round(12.0 * TILE_SIZE);
    const tentY = Math.round(41.4 * TILE_SIZE);
    const tentShadow = scene.add.ellipse(tentX, tentY - 2, 74, 18, 0x0b0714, 0.28).setDepth(DEPTH.floor + 1);
    const tent = scene.add
      .image(tentX, tentY, DEEPWOOD_ATLAS_KEYS.campTent)
      .setOrigin(0.5, 1)
      .setDepth(yDepth(tentY));
    out.push(tentShadow, tent);
  }
  addShadow(scene, 10.6, 42.0, 46, 12, out);
  addShadow(scene, 14.2, 41.2, 28, 10, out);
  addShadow(scene, 15.2, 42.2, 24, 9, out);
  addShadow(scene, 10.6, 44.0, 24, 9, out);
  addShadow(scene, 12.6, 41.9, 26, 9, out);
  placeSprite(scene, 10.6, 42.0, CP, 'stone_bench', yDepth(43.0 * TILE_SIZE), 1, out);
  placeSprite(scene, 14.2, 41.2, CP, 'crate_tall', yDepth(42.2 * TILE_SIZE), 1, out);
  placeSprite(scene, 15.2, 42.2, CP, 'barrel_wood', yDepth(43.2 * TILE_SIZE), 1, out);
  placeSprite(scene, 10.6, 44.0, CP, 'crate_small', yDepth(45.0 * TILE_SIZE), 1, out);
  placeSprite(scene, 12.6, 41.9, CP, 'chest_wood', yDepth(42.9 * TILE_SIZE), 1, out);
  placeSprite(scene, 15.8, 44.8, ST, 'fallen_log', yDepth(45.8 * TILE_SIZE), 1, out);
  placeSprite(scene, 11.4, 45.2, ST, 'fallen_log', yDepth(46.2 * TILE_SIZE), 1, out);
  placeSprite(scene, 13.5, 43.5, ST, 'rock_moss', DEPTH.landmark + 1, 1, out);

  // Live campfire flame + soft warm ember halo at camp center (13.5, 43.5)
  const fx = Math.round(13.5 * TILE_SIZE);
  const fy = Math.round(43.5 * TILE_SIZE);
  const glow = scene.add.circle(fx, fy, 34, 0xf97316, 0.16).setBlendMode(Phaser.BlendModes.ADD).setDepth(DEPTH.landmark + 1);
  out.push(glow);
  if (scene.textures.exists('vfx_pixel_fire') && scene.anims.exists('vfx_pixel_fire')) {
    const fire = scene.add.sprite(fx, fy - 4, 'vfx_pixel_fire').setDepth(DEPTH.landmark + 3).setBlendMode(Phaser.BlendModes.ADD);
    fire.play('vfx_pixel_fire');
    out.push(fire);
  }
}

function renderAncientRuins(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Real Cainos Ancient Ruins Sanctuary: central rune altar, Goddess statue, 4 stone pillars, mossy arches
  addShadow(scene, 32, 13.2, 34, 12, out);
  addShadow(scene, 27, 13.6, 30, 10, out);
  addShadow(scene, 37, 13.6, 30, 10, out);
  addShadow(scene, 27, 17.6, 30, 10, out);
  addShadow(scene, 37, 17.6, 30, 10, out);
  addShadow(scene, 29, 15.5, 48, 12, out);
  addShadow(scene, 35.5, 16.5, 46, 14, out);
  addShadow(scene, 25.2, 12.2, 72, 20, out);
  addShadow(scene, 38.2, 12.2, 72, 20, out);
  placeSprite(scene, 32, 17.2, CP, 'rune_altar', DEPTH.landmark + 1, 1, out);
  placeSprite(scene, 32, 13.2, CP, 'goddess_statue', yDepth(14.2 * TILE_SIZE), 1, out);
  placeSprite(scene, 32, 11.0, CS, 'arch_mossy', DEPTH.entity + 6, 1, out);
  placeSprite(scene, 32, 20.5, CS, 'arch_mossy', DEPTH.entity + 6, 1, out);

  placeSprite(scene, 27, 13.6, CP, 'pillar_intact', yDepth(14.6 * TILE_SIZE), 1, out);
  placeSprite(scene, 37, 13.6, CP, 'pillar_intact', yDepth(14.6 * TILE_SIZE), 1, out);
  placeSprite(scene, 27, 17.6, CP, 'pillar_ruined', yDepth(18.6 * TILE_SIZE), 1, out);
  placeSprite(scene, 37, 17.6, CP, 'pillar_ruined', yDepth(18.6 * TILE_SIZE), 1, out);

  placeSprite(scene, 29, 15.5, CP, 'stone_bench', yDepth(16.5 * TILE_SIZE), 1, out);
  placeSprite(scene, 35.5, 16.5, CP, 'ruined_well', yDepth(17.5 * TILE_SIZE), 1, out);
  placeSprite(scene, 25.2, 12.2, P, 'oak_large_2', yDepth(13.2 * TILE_SIZE, 1.5), 1, out);
  placeSprite(scene, 38.2, 12.2, P, 'oak_large_1', yDepth(13.2 * TILE_SIZE, 1.5), 1, out);
}

/**
 * Renders Emerald Deepwood's 6 handcrafted open-world forest areas using cohesive real bitmap pixel art
 * at strict integer scales (1x for 32px native, 2x for 16px native) with dynamic Y-depth sorting.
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
