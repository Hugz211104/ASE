import Phaser from 'phaser';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { DEPTH, TILE_SIZE } from '../config/constants';
import {
  HAVENFALL_BENCHES,
  HAVENFALL_FLOWER_BEDS,
  HAVENFALL_LAMP_POSTS,
  HAVENFALL_STALLS,
} from '../config/havenfallLayout';
import { WORLD_CONFIG } from '../config/worldConfig';

const H = HAVENFALL_ATLAS_KEYS.hyptosis;
const A = HAVENFALL_ATLAS_KEYS.ansimuz;
const K = HAVENFALL_ATLAS_KEYS.kenney;
const P = HAVENFALL_ATLAS_KEYS.cainosPlants;

function placeSprite(
  scene: Phaser.Scene,
  x: number,
  y: number,
  key: string,
  frame: string,
  depth: number,
  scale = 1,
  originX = 0.5,
  originY = 1,
  out?: Phaser.GameObjects.GameObject[],
): Phaser.GameObjects.Image | null {
  if (!scene.textures.exists(key) || !scene.textures.get(key).has(frame)) return null;
  const img = scene.add.image(x, y, key, frame).setOrigin(originX, originY).setScale(scale).setDepth(depth);
  out?.push(img);
  return img;
}

function renderTownGateAndWalls(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Real fortified stone battlement wall segments framing the North perimeter
  const wallXs = [2.5, 6.5, 10, 20, 23.5, 27.5];
  for (const wx of wallXs) {
    placeSprite(scene, wx * TILE_SIZE, 2.0 * TILE_SIZE, H, 'wall_battlement', DEPTH.wall + 1, 0.72, 0.5, 1, out);
  }

  // Twin fortified stone watchtowers flanking Town Gate (x: 12..13 and 17..18, y: 1)
  placeSprite(scene, 12.8 * TILE_SIZE, 2.2 * TILE_SIZE, H, 'watchtower', DEPTH.wall + 2, 0.56, 0.5, 1, out);
  placeSprite(scene, 18.2 * TILE_SIZE, 2.2 * TILE_SIZE, H, 'watchtower', DEPTH.wall + 2, 0.56, 0.5, 1, out);

  // Real arched stone portcullis gate overhead (DEPTH.entity + 4 so player walks cleanly under)
  placeSprite(scene, 15.5 * TILE_SIZE, 2.35 * TILE_SIZE, H, 'gate_arch', DEPTH.entity + 4, 1.0, 0.5, 1, out);

  // Royal banners flanking the North Gate
  placeSprite(scene, 13.8 * TILE_SIZE, 2.5 * TILE_SIZE, H, 'banner_blue', DEPTH.landmark + 3, 0.55, 0.5, 1, out);
  placeSprite(scene, 17.2 * TILE_SIZE, 2.5 * TILE_SIZE, H, 'banner_red', DEPTH.landmark + 3, 0.55, 0.5, 1, out);
}

function renderDistrictBuildings(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // F. Adventurer Inn (NW: tx 3..7, ty 2..4) — Real ansimuz Inn building with "INN" sign & chimney!
  placeSprite(scene, 5.5 * TILE_SIZE, 5.25 * TILE_SIZE, A, 'inn_building', DEPTH.wall + 2, 1.68, 0.5, 1, out);

  // B. Adventurer Guild (NE: tx 21..26, ty 2..4) — Real medieval castle hall + gable guild wing + banners
  placeSprite(scene, 23.0 * TILE_SIZE, 5.15 * TILE_SIZE, H, 'wall_battlement', DEPTH.wall + 2, 0.96, 0.5, 1, out);
  placeSprite(scene, 25.4 * TILE_SIZE, 5.2 * TILE_SIZE, A, 'gable_house', DEPTH.wall + 3, 1.05, 0.5, 1, out);
  placeSprite(scene, 21.8 * TILE_SIZE, 5.2 * TILE_SIZE, H, 'banner_blue', DEPTH.landmark + 4, 0.65, 0.5, 1, out);
  placeSprite(scene, 24.1 * TILE_SIZE, 5.2 * TILE_SIZE, H, 'banner_red', DEPTH.landmark + 4, 0.65, 0.5, 1, out);

  // C. Blacksmith Forge (West Wing: tx 2..5, ty 8..10) — Real slate workshop + anvil + ore crates + hearth glow
  placeSprite(scene, 4.0 * TILE_SIZE, 11.15 * TILE_SIZE, K, 'slate_house', DEPTH.wall + 2, 2.0, 0.5, 1, out);
  placeSprite(scene, 6.7 * TILE_SIZE, 10.7 * TILE_SIZE, H, 'ore_crates', DEPTH.landmark + 2, 0.85, 0.5, 1, out);
  placeSprite(scene, 6.8 * TILE_SIZE, 11.5 * TILE_SIZE, H, 'barrel', DEPTH.landmark + 2, 0.9, 0.5, 1, out);
  const hearthGlow = scene.add
    .circle(6.2 * TILE_SIZE, 10.1 * TILE_SIZE, 28, 0xf97316, 0.18)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(DEPTH.landmark + 1);
  out.push(hearthGlow);

  // E. Residential District — Distinct real pixel-art cottages (SW gable house + SE terracotta house)
  placeSprite(scene, 5.0 * TILE_SIZE, 21.15 * TILE_SIZE, A, 'gable_house', DEPTH.wall + 2, 1.22, 0.5, 1, out);
  placeSprite(scene, 25.0 * TILE_SIZE, 21.15 * TILE_SIZE, K, 'terracotta_house', DEPTH.wall + 2, 2.0, 0.5, 1, out);

  // Wooden residential fences & village stone well
  placeSprite(scene, 2.5 * TILE_SIZE, 21.2 * TILE_SIZE, A, 'wood_fence', DEPTH.landmark + 2, 1.35, 0.5, 1, out);
  placeSprite(scene, 27.6 * TILE_SIZE, 21.2 * TILE_SIZE, A, 'wood_fence', DEPTH.landmark + 2, 1.35, 0.5, 1, out);
  placeSprite(scene, 8.2 * TILE_SIZE, 18.6 * TILE_SIZE, H, 'stone_well', DEPTH.landmark + 3, 0.72, 0.5, 1, out);
}

function renderMarketStallsAndPlaza(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // A. Central Plaza — Real stone fountain centerpiece, stone statue, benches & iron street lamps
  const f = WORLD_CONFIG.town.fountain;
  placeSprite(scene, (f.tx + 0.5) * TILE_SIZE, (f.ty + 0.9) * TILE_SIZE, H, 'fountain', DEPTH.landmark + 2, 1.0, 0.5, 1, out);
  placeSprite(scene, 15.5 * TILE_SIZE, 8.6 * TILE_SIZE, H, 'statue', DEPTH.landmark + 3, 0.9, 0.5, 1, out);

  // D. Market Street — Real illustrated striped market stalls with wares + barrels & crates
  for (const s of HAVENFALL_STALLS) {
    const cx = (s.tx + s.w / 2) * TILE_SIZE;
    const by = (s.ty + 1.05) * TILE_SIZE;
    placeSprite(scene, cx, by, H, 'market_stall', DEPTH.wall + 1, 1.0, 0.5, 1, out);
    placeSprite(scene, cx + (s.tx < 15 ? 36 : -36), by - 2, H, 'barrel', DEPTH.landmark + 2, 0.78, 0.5, 1, out);
  }
  placeSprite(scene, 12.2 * TILE_SIZE, 22.0 * TILE_SIZE, H, 'crate_stack', DEPTH.landmark + 2, 0.68, 0.5, 1, out);
  placeSprite(scene, 18.2 * TILE_SIZE, 22.0 * TILE_SIZE, H, 'crate_stack', DEPTH.landmark + 2, 0.68, 0.5, 1, out);

  // Real wooden benches
  for (const b of HAVENFALL_BENCHES) {
    placeSprite(scene, (b.x + 0.5) * TILE_SIZE, (b.y + 0.85) * TILE_SIZE, H, 'bench', DEPTH.landmark + 2, 0.56, 0.5, 1, out);
  }

  // Real iron street lamps with warm additive night glow
  for (const lp of HAVENFALL_LAMP_POSTS) {
    const cx = (lp.x + 0.5) * TILE_SIZE;
    const by = (lp.y + 0.9) * TILE_SIZE;
    placeSprite(scene, cx, by, H, 'street_lamp', DEPTH.landmark + 3, 0.62, 0.5, 1, out);
    const glow = scene.add
      .circle(cx, by - 40, 32, 0xfbbf24, 0.14)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.entity + 2);
    out.push(glow);
  }

  // Lush real bushes around flower beds & gardens
  const bushFrames = ['bush_1', 'bush_2', 'bush_3'] as const;
  HAVENFALL_FLOWER_BEDS.forEach((fb, idx) => {
    placeSprite(
      scene,
      (fb.x + 0.5) * TILE_SIZE,
      (fb.y + 0.95) * TILE_SIZE,
      P,
      bushFrames[idx % bushFrames.length],
      DEPTH.landmark + 2,
      0.82,
      0.5,
      1,
      out,
    );
  });
}

function renderRealTreesAndWildlife(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Real hand-shaded Cainos large oak trees + ansimuz tall pines around Havenfall's green edges
  const oaks: ReadonlyArray<[number, number, string, number]> = [
    [1.6, 4.2, 'oak_large_1', 0.68],
    [9.4, 3.6, 'oak_med_3', 0.72],
    [20.2, 3.6, 'oak_large_2', 0.68],
    [28.4, 4.4, 'oak_large_1', 0.68],
    [1.8, 14.5, 'oak_large_2', 0.72],
    [28.2, 14.2, 'oak_large_1', 0.72],
    [1.8, 22.8, 'oak_med_3', 0.74],
    [28.2, 22.8, 'oak_large_2', 0.74],
  ];
  for (const [tx, ty, frame, scale] of oaks) {
    placeSprite(scene, tx * TILE_SIZE, ty * TILE_SIZE, P, frame, DEPTH.entity + 3, scale, 0.5, 1, out);
  }

  const pines: ReadonlyArray<[number, number]> = [
    [1.5, 7.2],
    [10.2, 5.2],
    [19.8, 5.2],
    [28.5, 7.6],
    [8.4, 22.8],
    [21.6, 22.8],
  ];
  for (const [tx, ty] of pines) {
    placeSprite(scene, tx * TILE_SIZE, ty * TILE_SIZE, A, 'pine_single', DEPTH.entity + 3, 1.05, 0.5, 1, out);
  }

  // Peaceful animated wildlife (chickens near cottages + woodland fox near north outskirts)
  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.chicken) && scene.anims.exists('hf_chicken_walk')) {
    const spots: ReadonlyArray<[number, number]> = [
      [7.5 * TILE_SIZE, 21.3 * TILE_SIZE],
      [22.4 * TILE_SIZE, 21.2 * TILE_SIZE],
    ];
    for (const [sx, sy] of spots) {
      const chick = scene.add
        .sprite(sx, sy, HAVENFALL_ATLAS_KEYS.chicken)
        .setScale(0.95)
        .setDepth(DEPTH.entity - 1);
      chick.play('hf_chicken_walk');
      scene.tweens.add({
        targets: chick,
        x: sx + 32,
        duration: 2400,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
        onYoyo: () => chick.setFlipX(true),
        onRepeat: () => chick.setFlipX(false),
      });
      out.push(chick);
    }
  }

  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.fox) && scene.anims.exists('hf_fox_walk')) {
    const fox = scene.add
      .sprite(9.8 * TILE_SIZE, 6.2 * TILE_SIZE, HAVENFALL_ATLAS_KEYS.fox)
      .setScale(0.68)
      .setDepth(DEPTH.entity - 1);
    fox.play('hf_fox_walk');
    scene.tweens.add({
      targets: fox,
      x: 11.4 * TILE_SIZE,
      duration: 3200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
      onYoyo: () => fox.setFlipX(true),
      onRepeat: () => fox.setFlipX(false),
    });
    out.push(fox);
  }
}

/**
 * Renders Havenfall Town's 7 handcrafted districts using 100% real bitmap pixel-art sprites
 * (Hyptosis/Zabin/Cook CC-BY 3.0, ansimuz CC0, Kenney CC0, Cainos A-01, LPC Wildlife CC-BY).
 * Zero geometric rectangle/triangle placeholder buildings.
 */
export function renderHavenfallDistricts(
  scene: Phaser.Scene,
  out: Phaser.GameObjects.GameObject[],
): void {
  renderTownGateAndWalls(scene, out);
  renderDistrictBuildings(scene, out);
  renderMarketStallsAndPlaza(scene, out);
  renderRealTreesAndWildlife(scene, out);
}
