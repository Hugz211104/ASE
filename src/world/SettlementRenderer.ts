import Phaser from 'phaser';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { computeYDepth, DEPTH, TILE_SIZE, WorldTileKind } from '../config/constants';
import { renderHavenfallLifePass } from './HavenfallLifePass';
import { ensureLampGlowTexture, LAMP_GLOW_KEY, updateHavenfallLighting } from './HavenfallRenderer';
import { isScenicRiverTile } from './OverworldScenicGenerator';
import { ensureSettlementTextures, SETTLEMENT_TEX_KEYS } from './SettlementTextures';
import type { WorldMapData } from './WorldMapGenerator';

const H = HAVENFALL_ATLAS_KEYS.hyptosis;
const P = HAVENFALL_ATLAS_KEYS.cainosPlants;
const A = HAVENFALL_ATLAS_KEYS.ansimuz;

function placeScaledBuilding(
  scene: Phaser.Scene,
  x: number,
  y: number,
  key: string,
  scale: number,
  worldH: number,
  out: Phaser.GameObjects.GameObject[],
): void {
  if (!scene.textures.exists(key)) return;
  const shadow = scene.add
    .ellipse(Math.round(x), Math.round(y - 4), Math.round(92 * scale), Math.round(22 * scale), 0x0b0714, 0.3)
    .setDepth(DEPTH.floor + 1);
  const img = scene.add
    .image(Math.round(x), Math.round(y), key)
    .setOrigin(0.5, 1)
    .setScale(scale)
    .setDepth(computeYDepth(y, worldH));
  out.push(shadow, img);
}

function placeAtlasProp(
  scene: Phaser.Scene,
  tx: number,
  ty: number,
  key: string,
  frame: string,
  worldH: number,
  scale: 1 | 2,
  out: Phaser.GameObjects.GameObject[],
  bias = 0,
): void {
  if (!scene.textures.exists(key) || !scene.textures.get(key).has(frame)) return;
  const y = Math.round((ty + 1) * TILE_SIZE);
  const img = scene.add
    .image(Math.round((tx + 0.5) * TILE_SIZE), y, key, frame)
    .setOrigin(0.5, 1)
    .setScale(scale)
    .setDepth(computeYDepth(y, worldH, bias));
  out.push(img);
}

function addWarmGlow(
  scene: Phaser.Scene,
  x: number,
  y: number,
  size: number,
  color: number,
  nightAlpha: number,
  dayAlpha: number,
  out: Phaser.GameObjects.GameObject[],
): void {
  ensureLampGlowTexture(scene);
  const glow = scene.add
    .image(Math.round(x), Math.round(y), LAMP_GLOW_KEY)
    .setDisplaySize(size, size)
    .setTint(color)
    .setAlpha(dayAlpha)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(DEPTH.vfx + 6);
  glow.setData('hfGlowNightAlpha', nightAlpha);
  glow.setData('hfGlowDayAlpha', dayAlpha);
  out.push(glow);
}

/**
 * Village 2: Timberbrook — Rustic Wooden-Palisade Woodland Village (distinct from Havenfall!).
 * Features pixel-art sharpened log palisades, glowing entrance gate lanterns, warm yellow
 * timber cottages, ranger lodge, plowed crop beds, perimeter oaks/pines, and central campfire.
 */
export function renderTimberbrookVillage(
  scene: Phaser.Scene,
  map: WorldMapData,
  out: Phaser.GameObjects.GameObject[],
): void {
  ensureSettlementTextures(scene);
  const worldH = map.rows * TILE_SIZE;
  const K = WAVE4_ASSET_KEYS;

  // Crisp pixel-art log palisade perimeter (clear of North & South road gates x=13..17)
  const drawPalisade = (tx: number, ty: number): void => {
    const img = scene.add
      .image(tx * TILE_SIZE, ty * TILE_SIZE, SETTLEMENT_TEX_KEYS.palisade)
      .setOrigin(0, 0)
      .setDepth(DEPTH.wall + 0.4);
    out.push(img);
  };
  for (let x = 0; x < map.cols; x += 1) {
    if (x >= 13 && x <= 17) continue;
    drawPalisade(x, 0);
    drawPalisade(x, map.rows - 1);
  }
  for (let y = 1; y < map.rows - 1; y += 1) {
    drawPalisade(0, y);
    drawPalisade(map.cols - 1, y);
  }

  // Timber gate entrance lanterns tucked cleanly INSIDE North & South roads
  for (const [lx, ly] of [[12.6, 2.8], [17.4, 2.8], [12.6, map.rows - 1.6], [17.4, map.rows - 1.6]]) {
    placeAtlasProp(scene, lx, ly, H, 'street_lamp', worldH, 1, out);
    addWarmGlow(scene, (lx + 0.5) * TILE_SIZE, (ly - 1.0) * TILE_SIZE, 74, 0xfbbf24, 0.46, 0.08, out);
  }

  // Rustic Tiny Swords Yellow Timber Buildings
  placeScaledBuilding(scene, 5.5 * TILE_SIZE, 6.2 * TILE_SIZE, K.yellowHouse1, 0.72, worldH, out);
  placeScaledBuilding(scene, 23.5 * TILE_SIZE, 6.5 * TILE_SIZE, K.yellowArchery, 0.68, worldH, out);
  placeScaledBuilding(scene, 5.0 * TILE_SIZE, 13.5 * TILE_SIZE, K.yellowHouse2, 0.72, worldH, out);
  placeScaledBuilding(scene, 5.5 * TILE_SIZE, 20.5 * TILE_SIZE, K.yellowHouse3, 0.72, worldH, out);
  placeScaledBuilding(scene, 24.5 * TILE_SIZE, 20.5 * TILE_SIZE, K.yellowHouse1, 0.72, worldH, out);
  placeScaledBuilding(scene, 11.8 * TILE_SIZE, 4.5 * TILE_SIZE, K.yellowTower, 0.56, worldH, out);
  placeScaledBuilding(scene, 18.2 * TILE_SIZE, 4.5 * TILE_SIZE, K.yellowTower, 0.56, worldH, out);

  // Crisp pixel-art plowed farm garden plots with wheat & green sprouts
  for (const [fx, fy] of [[8, 17], [19, 17]]) {
    const plot = scene.add
      .image(fx * TILE_SIZE, fy * TILE_SIZE, SETTLEMENT_TEX_KEYS.farmBed)
      .setOrigin(0, 0)
      .setDepth(DEPTH.floor + 1.1);
    out.push(plot);
  }

  // Woodland perimeter oaks, pines & bushes breaking up open grass edges
  for (const [ox, oy, fr] of [[1.5, 4.2, 'oak_large_1'], [28.0, 4.5, 'oak_large_2'], [1.8, 21.8, 'oak_med_3'], [27.8, 21.8, 'oak_large_1']] as const) {
    placeAtlasProp(scene, ox, oy, P, fr, worldH, 1, out, 0.25);
  }
  for (const [px, py] of [[9.2, 16.0], [20.6, 16.0]]) {
    placeAtlasProp(scene, px, py, A, 'pine_single', worldH, 2, out, 0.15);
  }
  for (const [bx, by, fr] of [[8.5, 20.4, 'bush_1'], [20.8, 20.4, 'bush_2'], [2.5, 9.2, 'bush_3'], [26.8, 12.2, 'bush_2']] as const) {
    placeAtlasProp(scene, bx, by, P, fr, worldH, 1, out);
  }

  // Cozy village gathering props around the central campfire square
  placeAtlasProp(scene, 12.8, 11.4, H, 'bench', worldH, 1, out);
  placeAtlasProp(scene, 17.2, 11.4, H, 'bench', worldH, 1, out);
  placeAtlasProp(scene, 11.6, 13.8, H, 'barrel', worldH, 1, out);
  placeAtlasProp(scene, 18.6, 13.8, H, 'crate_single', worldH, 1, out);
  placeAtlasProp(scene, 21.8, 7.6, H, 'apple_bin', worldH, 1, out);
  placeAtlasProp(scene, 7.8, 7.6, H, 'crate_single', worldH, 1, out);

  // Central crackling village campfire ring with warm flickering halo
  const cx = Math.round(15.5 * TILE_SIZE);
  const cy = Math.round(12.5 * TILE_SIZE);
  const firePit = scene.add.graphics().setDepth(DEPTH.landmark);
  firePit.fillStyle(0x475569, 1).fillCircle(cx, cy, 18);
  firePit.fillStyle(0x1e293b, 1).fillCircle(cx, cy, 13);
  firePit.fillStyle(0x78350f, 1).fillRect(cx - 10, cy - 2, 20, 4).fillRect(cx - 2, cy - 10, 4, 20);
  out.push(firePit);
  addWarmGlow(scene, cx, cy - 4, 148, 0xf97316, 0.56, 0.16, out);
  if (scene.textures.exists('vfx_pixel_fire') && scene.anims.exists('vfx_pixel_fire')) {
    const fire = scene.add.sprite(cx, cy - 4, 'vfx_pixel_fire').setDepth(DEPTH.landmark + 2).setBlendMode(Phaser.BlendModes.ADD);
    fire.play('vfx_pixel_fire');
    out.push(fire);
  }

  renderHavenfallLifePass(scene, out);
  updateHavenfallLighting(out, 'day');
}

/**
 * Grand City: Ironhaven Citadel — Royal Stone Metropolis (38x30, distinct from villages!).
 * Features pixel-art coursed ashlar battlements, woven royal blue-gold carpet runner,
 * Royal Castle Keep, Grand Cathedral, Barracks, 4 Watchtowers, market stalls & street lamps.
 */
export function renderIronhavenCitadel(
  scene: Phaser.Scene,
  map: WorldMapData,
  out: Phaser.GameObjects.GameObject[],
): void {
  ensureSettlementTextures(scene);
  const worldH = map.rows * TILE_SIZE;
  const K = WAVE4_ASSET_KEYS;

  // Crisp pixel-art royal ashlar battlement walls
  const drawCityWall = (tx: number, ty: number): void => {
    const img = scene.add
      .image(tx * TILE_SIZE, ty * TILE_SIZE, SETTLEMENT_TEX_KEYS.royalWall)
      .setOrigin(0, 0)
      .setDepth(DEPTH.wall + 0.4);
    out.push(img);
  };
  for (let x = 0; x < map.cols; x += 1) {
    drawCityWall(x, 0);
    if (x < 17 || x > 21) drawCityWall(x, map.rows - 1);
  }
  for (let y = 1; y < map.rows - 1; y += 1) {
    drawCityWall(0, y);
    drawCityWall(map.cols - 1, y);
  }

  // Woven royal blue-and-gold boulevard carpet runner leading up to the Royal Citadel Keep
  for (let ry = 9; ry <= 26; ry += 1) {
    if (ry >= 14 && ry <= 16) continue;
    const carpet = scene.add
      .image(19 * TILE_SIZE, ry * TILE_SIZE, SETTLEMENT_TEX_KEYS.royalCarpet)
      .setOrigin(0.5, 0)
      .setAlpha(0.92)
      .setDepth(DEPTH.floor + 0.8);
    out.push(carpet);
  }

  // Grand Royal Citadel Keep dominating the north plaza
  placeScaledBuilding(scene, 19.0 * TILE_SIZE, 8.2 * TILE_SIZE, K.blueCastle, 0.85, worldH, out);
  // West Grand Cathedral & East Royal Knight Barracks
  placeScaledBuilding(scene, 8.5 * TILE_SIZE, 10.2 * TILE_SIZE, K.blueMonastery, 0.72, worldH, out);
  placeScaledBuilding(scene, 29.5 * TILE_SIZE, 10.2 * TILE_SIZE, K.blueBarracks, 0.76, worldH, out);
  // 4 Royal Watchtowers flanking Citadel & Grand South Gate
  placeScaledBuilding(scene, 13.0 * TILE_SIZE, 8.6 * TILE_SIZE, K.blueTower, 0.62, worldH, out);
  placeScaledBuilding(scene, 25.0 * TILE_SIZE, 8.6 * TILE_SIZE, K.blueTower, 0.62, worldH, out);
  placeScaledBuilding(scene, 15.2 * TILE_SIZE, 28.4 * TILE_SIZE, K.blueTower, 0.62, worldH, out);
  placeScaledBuilding(scene, 22.8 * TILE_SIZE, 28.4 * TILE_SIZE, K.blueTower, 0.62, worldH, out);
  // City Townhouses along West & East avenues
  placeScaledBuilding(scene, 6.5 * TILE_SIZE, 18.0 * TILE_SIZE, K.blueHouse1, 0.74, worldH, out);
  placeScaledBuilding(scene, 6.5 * TILE_SIZE, 24.5 * TILE_SIZE, K.blueHouse2, 0.74, worldH, out);
  placeScaledBuilding(scene, 31.5 * TILE_SIZE, 18.0 * TILE_SIZE, K.blueHouse2, 0.74, worldH, out);
  placeScaledBuilding(scene, 31.5 * TILE_SIZE, 24.5 * TILE_SIZE, K.blueHouse1, 0.74, worldH, out);

  // Royal Castle courtyard trees & flanking greenery grounding the Cathedral, Barracks & outer lawns
  for (const [ox, oy, fr] of [
    [2.5, 4.5, 'oak_large_1'], [35.5, 4.5, 'oak_large_2'],
    [2.5, 13.5, 'oak_med_3'], [35.5, 13.5, 'oak_med_3'],
    [2.5, 27.2, 'oak_large_2'], [35.5, 27.2, 'oak_large_1'],
  ] as const) {
    placeAtlasProp(scene, ox, oy, P, fr, worldH, 1, out, 0.25);
  }
  for (const [px, py] of [[11.0, 2.8], [26.8, 2.8], [10.0, 27.4], [27.8, 27.4]]) {
    placeAtlasProp(scene, px, py, A, 'pine_single', worldH, 2, out, 0.15);
  }
  placeAtlasProp(scene, 15.2, 15.2, H, 'bench', worldH, 1, out);
  placeAtlasProp(scene, 21.8, 15.2, H, 'bench', worldH, 1, out);

  // Central royal plaza fountain framed by manicured bushes
  placeAtlasProp(scene, 18.5, 14.6, H, 'fountain', worldH, 1, out);
  for (const [bx, by, fr] of [[12.5, 11.4, 'bush_2'], [24.5, 11.4, 'bush_2'], [12.5, 18.6, 'bush_1'], [24.5, 18.6, 'bush_1']] as const) {
    placeAtlasProp(scene, bx, by, P, fr, worldH, 1, out);
  }

  // Grand boulevard iron street lamps with warm night glows
  for (const [lx, ly] of [[16.2, 17.5], [21.8, 17.5], [16.2, 24.0], [21.8, 24.0]]) {
    placeAtlasProp(scene, lx, ly, H, 'street_lamp', worldH, 1, out);
    addWarmGlow(scene, (lx + 0.5) * TILE_SIZE, (ly - 1.2) * TILE_SIZE, 86, 0xfbbf24, 0.42, 0.04, out);
  }

  // Bustling merchant market wing stalls flanking the grand south avenue
  for (const [sx, sy] of [[12.0, 21.8], [26.0, 21.8]] as const) {
    placeAtlasProp(scene, sx, sy, H, 'market_stall', worldH, 1, out);
    placeAtlasProp(scene, sx + (sx < 19 ? -1.4 : 1.4), sy, H, 'barrel', worldH, 1, out);
    placeAtlasProp(scene, sx + (sx < 19 ? 1.5 : -1.5), sy, H, 'gold_bin', worldH, 1, out);
  }

  // Royal Banner flags along the grand central boulevard
  for (const [bx, by, fr] of [
    [16.2, 12.5, 'banner_blue'],
    [21.8, 12.5, 'banner_blue'],
    [16.2, 20.5, 'banner_red'],
    [21.8, 20.5, 'banner_red'],
  ] as const) {
    placeAtlasProp(scene, bx, by, H, fr, worldH, 1, out);
  }
}

function isClearMeadowFootprint(map: WorldMapData, floor: number, tx: number, ty: number): boolean {
  const isScenic = map.mapId.startsWith('overworld_scenic_');
  for (let dy = -1; dy <= 1; dy += 1) {
    for (let dx = -1; dx <= 1; dx += 1) {
      const x = tx + dx;
      const y = ty + dy;
      if (x < 4 || y < 4 || x >= map.cols - 4 || y >= map.rows - 4) return false;
      if (map.tiles[y]?.[x] !== WorldTileKind.Grass) return false;
      if (map.solidGrid[y]?.[x]) return false;
      if (isScenic && isScenicRiverTile(x, y, floor)) return false;
    }
  }
  return true;
}

function findClearMeadowSpot(
  map: WorldMapData,
  floor: number,
  prefTx: number,
  prefTy: number,
): { tx: number; ty: number } | null {
  if (isClearMeadowFootprint(map, floor, prefTx, prefTy)) return { tx: prefTx, ty: prefTy };
  for (let r = 1; r <= 7; r += 1) {
    for (let dy = -r; dy <= r; dy += 1) {
      for (let dx = -r; dx <= r; dx += 1) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        if (isClearMeadowFootprint(map, floor, prefTx + dx, prefTy + dy)) {
          return { tx: prefTx + dx, ty: prefTy + dy };
        }
      }
    }
  }
  return null;
}

/**
 * Adds unique handcrafted architectural landmarks to each of the 6 non-Deepwood Overworld route maps
 * (F2..F7) so NO two connecting maps ever look the same — strictly off roads, plazas & rivers!
 */
export function renderOverworldRouteLandmarks(
  scene: Phaser.Scene,
  map: WorldMapData,
  floor: number,
  out: Phaser.GameObjects.GameObject[],
): void {
  if (map.zone !== 'FIELD' || map.mapId.startsWith('emerald_deepwood_')) return;
  const worldH = map.rows * TILE_SIZE;
  const K = WAVE4_ASSET_KEYS;
  const placeOnMeadow = (prefTx: number, prefTy: number, key: string, scale: number): void => {
    const spot = findClearMeadowSpot(map, floor, prefTx, prefTy);
    if (!spot) return;
    placeScaledBuilding(scene, (spot.tx + 0.5) * TILE_SIZE, (spot.ty + 0.8) * TILE_SIZE, key, scale, worldH, out);
  };

  if (floor === 2) {
    placeOnMeadow(20, 12, K.yellowArchery, 0.62);
  } else if (floor === 3) {
    placeOnMeadow(20, 51, K.yellowTower, 0.65);
  } else if (floor === 4) {
    placeOnMeadow(20, 51, K.yellowHouse3, 0.72);
    placeOnMeadow(44, 12, K.yellowArchery, 0.64);
  } else if (floor === 5) {
    placeOnMeadow(20, 12, K.yellowTower, 0.62);
    placeOnMeadow(44, 51, K.yellowTower, 0.62);
  } else if (floor === 6) {
    placeOnMeadow(20, 12, K.redBarracks, 0.76);
    placeOnMeadow(44, 12, K.redTower, 0.64);
    placeOnMeadow(20, 51, K.redTower, 0.64);
  } else if (floor === 7) {
    placeOnMeadow(25, 11, K.blueTower, 0.66);
    placeOnMeadow(39, 11, K.blueTower, 0.66);
    placeOnMeadow(25, 51, K.blueTower, 0.62);
    placeOnMeadow(39, 51, K.blueTower, 0.62);
  }
}
