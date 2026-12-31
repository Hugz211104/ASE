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

/**
 * Places a pixel-art sprite strictly at integer coordinates & integer scale (1 or 2)
 * so every pixel remains 100% razor-sharp with zero fractional downscaling blur.
 */
function placePixelSprite(
  scene: Phaser.Scene,
  x: number,
  y: number,
  key: string,
  frame: string,
  depth: number,
  intScale: 1 | 2 = 1,
  out?: Phaser.GameObjects.GameObject[],
): Phaser.GameObjects.Image | null {
  if (!scene.textures.exists(key) || !scene.textures.get(key).has(frame)) return null;
  const img = scene.add
    .image(Math.round(x), Math.round(y), key, frame)
    .setOrigin(0.5, 1)
    .setScale(intScale)
    .setDepth(depth);
  out?.push(img);
  return img;
}

function renderTownGateAndWalls(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Native 1x (32px) stone fortress battlements along the North perimeter
  const wallXs = [2.5, 8.5, 21.5, 27.5];
  for (const wx of wallXs) {
    placePixelSprite(scene, wx * TILE_SIZE, 2.2 * TILE_SIZE, H, 'wall_battlement', DEPTH.wall + 1, 1, out);
  }

  // Native 1x fortified stone watchtowers flanking Town Gate (x: 12..13 and 17..18, y: 1)
  placePixelSprite(scene, 12.2 * TILE_SIZE, 2.4 * TILE_SIZE, H, 'watchtower', DEPTH.wall + 2, 1, out);
  placePixelSprite(scene, 18.8 * TILE_SIZE, 2.4 * TILE_SIZE, H, 'watchtower', DEPTH.wall + 2, 1, out);

  // Native 1x arched stone portcullis gate overhead (DEPTH.entity + 4 so player walks under)
  placePixelSprite(scene, 15.5 * TILE_SIZE, 2.5 * TILE_SIZE, H, 'gate_arch', DEPTH.entity + 4, 1, out);

  // Native 1x royal banners flanking the North Gate
  placePixelSprite(scene, 13.7 * TILE_SIZE, 2.9 * TILE_SIZE, H, 'banner_blue', DEPTH.landmark + 3, 1, out);
  placePixelSprite(scene, 17.3 * TILE_SIZE, 2.9 * TILE_SIZE, H, 'banner_red', DEPTH.landmark + 3, 1, out);
}

function renderDistrictBuildings(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // F. Adventurer Inn (NW: tx 3..7, ty 2..4) — Exact 2x integer scale (16px -> 32px)
  placePixelSprite(scene, 5.5 * TILE_SIZE, 5.4 * TILE_SIZE, A, 'inn_building', DEPTH.wall + 2, 2, out);

  // B. Adventurer Guild (NE: tx 21..26, ty 2..4) — Native 1x stone castle hall + 2x timber wing + banners
  placePixelSprite(scene, 22.8 * TILE_SIZE, 5.3 * TILE_SIZE, H, 'wall_battlement', DEPTH.wall + 2, 1, out);
  placePixelSprite(scene, 25.8 * TILE_SIZE, 5.3 * TILE_SIZE, K, 'slate_house', DEPTH.wall + 2, 2, out);
  placePixelSprite(scene, 21.5 * TILE_SIZE, 5.4 * TILE_SIZE, H, 'banner_blue', DEPTH.landmark + 4, 1, out);
  placePixelSprite(scene, 24.0 * TILE_SIZE, 5.4 * TILE_SIZE, H, 'banner_red', DEPTH.landmark + 4, 1, out);

  // C. Blacksmith Forge (West Wing: tx 2..5, ty 8..10) — Exact 2x slate forge + native 1x ore crates & barrel
  placePixelSprite(scene, 4.0 * TILE_SIZE, 11.2 * TILE_SIZE, K, 'slate_house', DEPTH.wall + 2, 2, out);
  placePixelSprite(scene, 6.8 * TILE_SIZE, 10.6 * TILE_SIZE, H, 'ore_crates', DEPTH.landmark + 2, 1, out);
  placePixelSprite(scene, 6.8 * TILE_SIZE, 11.7 * TILE_SIZE, H, 'barrel', DEPTH.landmark + 2, 1, out);
  const hearthGlow = scene.add
    .circle(Math.round(6.2 * TILE_SIZE), Math.round(10.1 * TILE_SIZE), 28, 0xf97316, 0.16)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(DEPTH.landmark + 1);
  out.push(hearthGlow);

  // E. Residential District — Distinct real cottages at exact 2x integer scale
  placePixelSprite(scene, 5.0 * TILE_SIZE, 21.2 * TILE_SIZE, A, 'gable_house', DEPTH.wall + 2, 2, out);
  placePixelSprite(scene, 25.0 * TILE_SIZE, 21.2 * TILE_SIZE, K, 'terracotta_house', DEPTH.wall + 2, 2, out);

  // Exact 2x wooden fences & native 1x stone well
  placePixelSprite(scene, 2.2 * TILE_SIZE, 21.4 * TILE_SIZE, A, 'wood_fence', DEPTH.landmark + 2, 2, out);
  placePixelSprite(scene, 27.8 * TILE_SIZE, 21.4 * TILE_SIZE, A, 'wood_fence', DEPTH.landmark + 2, 2, out);
  placePixelSprite(scene, 8.2 * TILE_SIZE, 18.8 * TILE_SIZE, H, 'stone_well', DEPTH.landmark + 3, 1, out);
}

function renderMarketStallsAndPlaza(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // A. Central Plaza — Native 1x stone fountain & statue
  const f = WORLD_CONFIG.town.fountain;
  placePixelSprite(scene, (f.tx + 0.5) * TILE_SIZE, (f.ty + 1.0) * TILE_SIZE, H, 'fountain', DEPTH.landmark + 2, 1, out);
  placePixelSprite(scene, 15.5 * TILE_SIZE, 8.8 * TILE_SIZE, H, 'statue', DEPTH.landmark + 3, 1, out);

  // D. Market Street — Native 1x striped market stalls, barrels & crates
  for (const s of HAVENFALL_STALLS) {
    const cx = (s.tx + s.w / 2) * TILE_SIZE;
    const by = (s.ty + 1.0) * TILE_SIZE;
    placePixelSprite(scene, cx, by, H, 'market_stall', DEPTH.wall + 1, 1, out);
    placePixelSprite(scene, cx + (s.tx < 15 ? 40 : -40), by, H, 'barrel', DEPTH.landmark + 2, 1, out);
  }
  placePixelSprite(scene, 12.2 * TILE_SIZE, 22.3 * TILE_SIZE, H, 'crate_stack', DEPTH.landmark + 2, 1, out);
  placePixelSprite(scene, 18.2 * TILE_SIZE, 22.3 * TILE_SIZE, H, 'crate_stack', DEPTH.landmark + 2, 1, out);

  // Native 1x wooden benches
  for (const b of HAVENFALL_BENCHES) {
    placePixelSprite(scene, (b.x + 0.5) * TILE_SIZE, (b.y + 1.0) * TILE_SIZE, H, 'bench', DEPTH.landmark + 2, 1, out);
  }

  // Native 1x iron street lamps with warm night glow
  for (const lp of HAVENFALL_LAMP_POSTS) {
    const cx = Math.round((lp.x + 0.5) * TILE_SIZE);
    const by = Math.round((lp.y + 1.0) * TILE_SIZE);
    placePixelSprite(scene, cx, by, H, 'street_lamp', DEPTH.landmark + 3, 1, out);
    const glow = scene.add
      .circle(cx, by - 64, 30, 0xfbbf24, 0.14)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.entity + 2);
    out.push(glow);
  }

  // Native 1x Cainos bushes
  const bushFrames = ['bush_1', 'bush_2', 'bush_3'] as const;
  HAVENFALL_FLOWER_BEDS.forEach((fb, idx) => {
    placePixelSprite(
      scene,
      (fb.x + 0.5) * TILE_SIZE,
      (fb.y + 1.0) * TILE_SIZE,
      P,
      bushFrames[idx % bushFrames.length],
      DEPTH.landmark + 2,
      1,
      out,
    );
  });
}

function renderRealTreesAndWildlife(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Native 1x Cainos hand-shaded large oak trees (zero fractional downscaling!)
  const oaks: ReadonlyArray<[number, number, string]> = [
    [1.6, 5.2, 'oak_large_1'],
    [9.6, 4.4, 'oak_med_3'],
    [20.2, 4.4, 'oak_large_2'],
    [28.4, 5.2, 'oak_large_1'],
    [1.6, 15.0, 'oak_large_2'],
    [28.4, 14.8, 'oak_large_1'],
    [1.6, 23.0, 'oak_med_3'],
    [28.4, 23.0, 'oak_large_2'],
  ];
  for (const [tx, ty, frame] of oaks) {
    placePixelSprite(scene, tx * TILE_SIZE, ty * TILE_SIZE, P, frame, DEPTH.entity + 3, 1, out);
  }

  // Exact 2x ansimuz tall pine trees
  const pines: ReadonlyArray<[number, number]> = [
    [10.4, 6.2],
    [19.6, 6.2],
    [8.6, 23.2],
    [21.4, 23.2],
  ];
  for (const [tx, ty] of pines) {
    placePixelSprite(scene, tx * TILE_SIZE, ty * TILE_SIZE, A, 'pine_single', DEPTH.entity + 3, 2, out);
  }

  // Native 1x animated wildlife (chickens & woodland fox)
  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.chicken) && scene.anims.exists('hf_chicken_walk')) {
    const spots: ReadonlyArray<[number, number]> = [
      [7.5 * TILE_SIZE, 21.4 * TILE_SIZE],
      [22.4 * TILE_SIZE, 21.4 * TILE_SIZE],
    ];
    for (const [sx, sy] of spots) {
      const chick = scene.add
        .sprite(Math.round(sx), Math.round(sy), HAVENFALL_ATLAS_KEYS.chicken)
        .setScale(1)
        .setDepth(DEPTH.entity - 1);
      chick.play('hf_chicken_walk');
      scene.tweens.add({
        targets: chick,
        x: Math.round(sx + 32),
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
      .sprite(Math.round(9.8 * TILE_SIZE), Math.round(6.3 * TILE_SIZE), HAVENFALL_ATLAS_KEYS.fox)
      .setScale(1)
      .setDepth(DEPTH.entity - 1);
    fox.play('hf_fox_walk');
    scene.tweens.add({
      targets: fox,
      x: Math.round(11.4 * TILE_SIZE),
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
 * at strict integer scales (1x for 32px native, 2x for 16px native) for razor-sharp pixels.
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
