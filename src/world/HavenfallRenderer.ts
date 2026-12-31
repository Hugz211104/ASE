import Phaser from 'phaser';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { DEPTH, TILE_SIZE } from '../config/constants';
import type { TimeOfDay } from '../config/environmentConfig';
import {
  HAVENFALL_BENCHES,
  HAVENFALL_FLOWER_BEDS,
  HAVENFALL_LAMP_POSTS,
  HAVENFALL_STALLS,
} from '../config/havenfallLayout';
import { WORLD_CONFIG } from '../config/worldConfig';

const H = HAVENFALL_ATLAS_KEYS.hyptosis;
const A = HAVENFALL_ATLAS_KEYS.ansimuz;
const P = HAVENFALL_ATLAS_KEYS.cainosPlants;
const TOWN_WORLD_H = WORLD_CONFIG.town.rows * TILE_SIZE;

/** Computes smooth dynamic Y-depth inside the entity layer band so player/NPCs layer naturally. */
function yDepth(footY: number, bias = 0): number {
  return DEPTH.entity + Math.min(3.5, Math.max(-2.5, (footY / TOWN_WORLD_H) * 4 - 1.5)) + bias;
}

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

function registerGlow(
  scene: Phaser.Scene,
  x: number,
  y: number,
  radius: number,
  color: number,
  nightAlpha: number,
  out: Phaser.GameObjects.GameObject[],
): void {
  const glow = scene.add
    .circle(Math.round(x), Math.round(y), radius, color, 1)
    .setAlpha(0)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(DEPTH.vfx + 6);
  glow.setData('hfGlowNightAlpha', nightAlpha);
  out.push(glow);
}

/** Adjusts Havenfall street lamp & hearth glows smoothly to match current TimeOfDay (off during Day!). */
export function updateHavenfallLighting(
  objects: readonly Phaser.GameObjects.GameObject[] | undefined,
  timeOfDay: TimeOfDay,
): void {
  if (!objects) return;
  const mult = timeOfDay === 'day' ? 0 : timeOfDay === 'night' ? 1 : 0.48;
  for (const obj of objects) {
    const base = (obj as Phaser.GameObjects.Shape).getData?.('hfGlowNightAlpha');
    if (typeof base === 'number' && 'setAlpha' in obj) {
      (obj as Phaser.GameObjects.Shape).setAlpha(base * mult);
    }
  }
}

function renderTownGateAndWalls(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Seamless continuous battlement top row (y=0..32) & matching stone body (y=32..96) across north edge
  for (const wx of [2, 6, 10, 20, 24, 28]) {
    placePixelSprite(scene, wx * TILE_SIZE, 32, H, 'wall_top_light', DEPTH.wall + 0.5, 1, out);
  }
  for (let tx = 0; tx < 30; tx += 1) {
    if (tx >= 12 && tx <= 18) continue;
    placePixelSprite(scene, (tx + 0.5) * TILE_SIZE, 96, H, 'wall_body_strip', DEPTH.wall + 0.2, 1, out);
  }

  // Seamless merlon parapet directly above the Town Gate arch (x: 13.5..17.5, y: 0..32)
  placePixelSprite(scene, 15.5 * TILE_SIZE, 32, H, 'wall_top_light', DEPTH.wall + 0.6, 1, out);

  // Fortified watchtowers aligned pixel-for-pixel at y=0..128 flanking the Town Gate
  placePixelSprite(scene, 12.1 * TILE_SIZE, 128, H, 'watchtower', DEPTH.wall + 1.5, 1, out);
  placePixelSprite(scene, 18.9 * TILE_SIZE, 128, H, 'watchtower', DEPTH.wall + 1.5, 1, out);

  // Arched stone portcullis gate overhead (player walks cleanly underneath)
  placePixelSprite(scene, 15.5 * TILE_SIZE, 114, H, 'gate_arch', DEPTH.entity + 6, 1, out);

  // Royal banners mounted cleanly in FRONT of the watchtower piers
  placePixelSprite(scene, 13.4 * TILE_SIZE, 136, H, 'banner_blue', DEPTH.entity + 1, 1, out);
  placePixelSprite(scene, 17.6 * TILE_SIZE, 136, H, 'banner_red', DEPTH.entity + 1, 1, out);
}

function renderDistrictBuildings(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // F. Adventurer Inn (NW) — anchored so entire chimney & roof stay strictly inside y >= 0!
  placePixelSprite(scene, 5.5 * TILE_SIZE, 6.9 * TILE_SIZE, A, 'inn_building', DEPTH.wall + 2, 2, out);

  // B. Adventurer Guild (NE) — cohesive ansimuz twin-building complex (ZERO Kenney clash!)
  placePixelSprite(scene, 22.8 * TILE_SIZE, 6.8 * TILE_SIZE, A, 'inn_wing', DEPTH.wall + 2, 2, out);
  placePixelSprite(scene, 25.6 * TILE_SIZE, 8.4 * TILE_SIZE, A, 'gable_house', DEPTH.wall + 2.1, 2, out);
  placePixelSprite(scene, 21.6 * TILE_SIZE, 7.2 * TILE_SIZE, H, 'banner_blue', yDepth(7.2 * TILE_SIZE), 1, out);
  placePixelSprite(scene, 24.1 * TILE_SIZE, 7.2 * TILE_SIZE, H, 'banner_red', yDepth(7.2 * TILE_SIZE), 1, out);

  // C. Blacksmith Forge (West Wing) — cohesive ansimuz timber-stone workshop + real forge props
  placePixelSprite(scene, 4.0 * TILE_SIZE, 11.4 * TILE_SIZE, A, 'inn_wing', DEPTH.wall + 2, 2, out);
  placePixelSprite(scene, 6.5 * TILE_SIZE, 10.0 * TILE_SIZE, H, 'ore_crates', yDepth(10.0 * TILE_SIZE), 1, out);
  placePixelSprite(scene, 6.5 * TILE_SIZE, 11.1 * TILE_SIZE, H, 'gold_bin', yDepth(11.1 * TILE_SIZE), 1, out);
  placePixelSprite(scene, 6.5 * TILE_SIZE, 12.1 * TILE_SIZE, H, 'barrel', yDepth(12.1 * TILE_SIZE), 1, out);
  registerGlow(scene, 6.2 * TILE_SIZE, 10.1 * TILE_SIZE, 36, 0xf97316, 0.24, out);

  // E. Residential District — cohesive ansimuz cottages (SW gable house + SE timber cottage connected by path!)
  placePixelSprite(scene, 4.6 * TILE_SIZE, 21.6 * TILE_SIZE, A, 'gable_house', yDepth(21.6 * TILE_SIZE, -0.5), 2, out);
  placePixelSprite(scene, 25.0 * TILE_SIZE, 21.2 * TILE_SIZE, A, 'inn_wing', yDepth(21.2 * TILE_SIZE, -0.5), 2, out);

  // Clean horizontal picket fences, flowers & solid stone well
  placePixelSprite(scene, 2.2 * TILE_SIZE, 21.4 * TILE_SIZE, A, 'wood_fence', yDepth(21.4 * TILE_SIZE), 2, out);
  placePixelSprite(scene, 27.6 * TILE_SIZE, 21.4 * TILE_SIZE, A, 'wood_fence', yDepth(21.4 * TILE_SIZE), 2, out);
  placePixelSprite(scene, 6.8 * TILE_SIZE, 21.4 * TILE_SIZE, A, 'flower_patch', DEPTH.landmark, 2, out);
  placePixelSprite(scene, 22.8 * TILE_SIZE, 21.8 * TILE_SIZE, A, 'daisy_pair', DEPTH.landmark, 2, out);
  placePixelSprite(scene, 8.5 * TILE_SIZE, 19.0 * TILE_SIZE, H, 'stone_well', yDepth(19.0 * TILE_SIZE), 1, out);
}

function renderMarketStallsAndPlaza(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // A. Central Plaza — real Hyptosis stone fountain & flanking statue
  const f = WORLD_CONFIG.town.fountain;
  const fy = (f.ty + 1.0) * TILE_SIZE;
  placePixelSprite(scene, (f.tx + 0.5) * TILE_SIZE, fy, H, 'fountain', yDepth(fy), 1, out);
  placePixelSprite(scene, 17.5 * TILE_SIZE, 9.0 * TILE_SIZE, H, 'statue', yDepth(9.0 * TILE_SIZE), 1, out);

  // D. Market Street — varied stalls & rich merchant supply clusters (no 4x copy-paste!)
  HAVENFALL_STALLS.forEach((s, idx) => {
    const cx = (s.tx + s.w / 2) * TILE_SIZE;
    const by = (s.ty + 1.0) * TILE_SIZE;
    if (idx === 0 || idx === 3) {
      placePixelSprite(scene, cx, by, H, 'market_stall', yDepth(by), 1, out);
      placePixelSprite(scene, cx + (s.tx < 15 ? 40 : -40), by, H, 'barrel', yDepth(by), 1, out);
    } else if (idx === 1) {
      placePixelSprite(scene, cx - 16, by, H, 'apple_bin', yDepth(by), 1, out);
      placePixelSprite(scene, cx + 16, by, H, 'crate_single', yDepth(by), 1, out);
    } else {
      placePixelSprite(scene, cx - 16, by, H, 'crate_2stack', yDepth(by), 1, out);
      placePixelSprite(scene, cx + 16, by, H, 'gold_bin', yDepth(by), 1, out);
    }
  });
  placePixelSprite(scene, 12.2 * TILE_SIZE, 22.4 * TILE_SIZE, H, 'crate_single', yDepth(22.4 * TILE_SIZE), 1, out);
  placePixelSprite(scene, 18.2 * TILE_SIZE, 22.4 * TILE_SIZE, H, 'crate_single', yDepth(22.4 * TILE_SIZE), 1, out);

  // Wooden benches
  for (const b of HAVENFALL_BENCHES) {
    const by = (b.y + 1.0) * TILE_SIZE;
    placePixelSprite(scene, (b.x + 0.5) * TILE_SIZE, by, H, 'bench', yDepth(by), 1, out);
  }

  // Iron street lamps with Day/Night controlled warm glows (invisible during broad daylight!)
  for (const lp of HAVENFALL_LAMP_POSTS) {
    const cx = Math.round((lp.x + 0.5) * TILE_SIZE);
    const by = Math.round((lp.y + 1.0) * TILE_SIZE);
    placePixelSprite(scene, cx, by, H, 'street_lamp', yDepth(by), 1, out);
    registerGlow(scene, cx, by - 68, 40, 0xfbbf24, 0.28, out);
  }

  // Cainos bushes
  const bushFrames = ['bush_1', 'bush_2', 'bush_3'] as const;
  HAVENFALL_FLOWER_BEDS.forEach((fb, idx) => {
    const by = (fb.y + 1.0) * TILE_SIZE;
    placePixelSprite(scene, (fb.x + 0.5) * TILE_SIZE, by, P, bushFrames[idx % bushFrames.length], yDepth(by), 1, out);
  });
}

function renderRealTreesAndWildlife(scene: Phaser.Scene, out: Phaser.GameObjects.GameObject[]): void {
  // Cainos hand-shaded oak trees aligned directly with solid trunk tiles in WorldMapGenerator
  const oaks: ReadonlyArray<[number, number, string]> = [
    [1.5, 5.9, 'oak_large_1'],
    [9.5, 4.9, 'oak_med_3'],
    [20.5, 4.9, 'oak_large_2'],
    [28.5, 5.9, 'oak_large_1'],
    [1.5, 15.9, 'oak_large_2'],
    [28.5, 14.9, 'oak_large_1'],
    [1.5, 22.9, 'oak_med_3'],
    [28.5, 22.9, 'oak_large_2'],
  ];
  for (const [tx, ty, frame] of oaks) {
    const by = ty * TILE_SIZE;
    placePixelSprite(scene, tx * TILE_SIZE, by, P, frame, yDepth(by, 1.5), 1, out);
  }

  // Tightly cropped ansimuz pine trees (zero stray pixel bleed!)
  const pines: ReadonlyArray<[number, number]> = [
    [9.5, 22.9],
    [21.5, 22.9],
  ];
  for (const [tx, ty] of pines) {
    const by = ty * TILE_SIZE;
    placePixelSprite(scene, tx * TILE_SIZE, by, A, 'pine_single', yDepth(by, 1.2), 2, out);
  }

  // Animated wildlife kept safely on open walkways clear of lamps & props
  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.chicken) && scene.anims.exists('hf_chicken_walk')) {
    const spots: ReadonlyArray<[number, number]> = [
      [7.2 * TILE_SIZE, 22.2 * TILE_SIZE],
      [22.4 * TILE_SIZE, 22.2 * TILE_SIZE],
    ];
    for (const [sx, sy] of spots) {
      const chick = scene.add
        .sprite(Math.round(sx), Math.round(sy), HAVENFALL_ATLAS_KEYS.chicken)
        .setScale(1)
        .setDepth(yDepth(sy, -0.5));
      chick.play('hf_chicken_walk');
      scene.tweens.add({
        targets: chick,
        x: Math.round(sx + 28),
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
    const foxY = Math.round(7.4 * TILE_SIZE);
    const fox = scene.add
      .sprite(Math.round(10.2 * TILE_SIZE), foxY, HAVENFALL_ATLAS_KEYS.fox)
      .setScale(1)
      .setDepth(yDepth(foxY, -0.5));
    fox.play('hf_fox_walk');
    scene.tweens.add({
      targets: fox,
      x: Math.round(12.2 * TILE_SIZE),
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
 * Renders Havenfall Town's 7 handcrafted districts using cohesive real bitmap pixel-art sprites
 * (Hyptosis + ansimuz + Cainos, ZERO Kenney clash) at strict integer scales and dynamic Y-depth.
 */
export function renderHavenfallDistricts(
  scene: Phaser.Scene,
  out: Phaser.GameObjects.GameObject[],
): void {
  renderTownGateAndWalls(scene, out);
  renderDistrictBuildings(scene, out);
  renderMarketStallsAndPlaza(scene, out);
  renderRealTreesAndWildlife(scene, out);
  updateHavenfallLighting(out, 'day');
}
