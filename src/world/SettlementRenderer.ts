import Phaser from 'phaser';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { computeYDepth, DEPTH, TILE_SIZE, WorldTileKind } from '../config/constants';
import { renderHavenfallLifePass } from './HavenfallLifePass';
import { updateHavenfallLighting } from './HavenfallRenderer';
import { isScenicRiverTile } from './OverworldScenicGenerator';
import type { WorldMapData } from './WorldMapGenerator';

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

/**
 * Village 2: Timberbrook — Rustic Wooden-Palisade Woodland Village (completely distinct from Havenfall!).
 * Features log palisade fence perimeter, Tiny Swords warm yellow timber cottages, ranger lodge,
 * wooden watchtower, plowed garden beds, and a central campfire square.
 */
export function renderTimberbrookVillage(
  scene: Phaser.Scene,
  map: WorldMapData,
  out: Phaser.GameObjects.GameObject[],
): void {
  const worldH = map.rows * TILE_SIZE;
  const K = WAVE4_ASSET_KEYS;

  // Wooden log palisade perimeter (clear of North & South road gates x=14..16)
  const fence = scene.add.graphics().setDepth(DEPTH.wall + 0.4);
  const drawPalisade = (tx: number, ty: number): void => {
    const px = tx * TILE_SIZE;
    const py = ty * TILE_SIZE;
    fence.fillStyle(0x451a03, 1).fillRect(px + 2, py + 4, 28, 24);
    for (let i = 3; i < 28; i += 7) {
      fence.fillStyle(0x78350f, 1).fillRect(px + i, py + 2, 5, 26);
      fence.fillStyle(0xb45309, 1).fillRect(px + i + 1, py + 3, 2, 22);
    }
    fence.fillStyle(0x92400e, 1).fillRect(px + 1, py + 12, 30, 4);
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
  out.push(fence);

  // Rustic Tiny Swords Yellow Timber Buildings
  placeScaledBuilding(scene, 5.5 * TILE_SIZE, 6.2 * TILE_SIZE, K.yellowHouse1, 0.72, worldH, out);
  placeScaledBuilding(scene, 23.5 * TILE_SIZE, 6.5 * TILE_SIZE, K.yellowArchery, 0.68, worldH, out);
  placeScaledBuilding(scene, 5.0 * TILE_SIZE, 13.5 * TILE_SIZE, K.yellowHouse2, 0.72, worldH, out);
  placeScaledBuilding(scene, 5.5 * TILE_SIZE, 20.5 * TILE_SIZE, K.yellowHouse3, 0.72, worldH, out);
  placeScaledBuilding(scene, 24.5 * TILE_SIZE, 20.5 * TILE_SIZE, K.yellowHouse1, 0.72, worldH, out);
  placeScaledBuilding(scene, 11.8 * TILE_SIZE, 4.5 * TILE_SIZE, K.yellowTower, 0.56, worldH, out);
  placeScaledBuilding(scene, 18.2 * TILE_SIZE, 4.5 * TILE_SIZE, K.yellowTower, 0.56, worldH, out);

  // Plowed wooden farm garden plots in SW & SE yards
  const farm = scene.add.graphics().setDepth(DEPTH.floor + 1.1);
  for (const [fx, fy] of [[8, 17], [19, 17]]) {
    const px = fx * TILE_SIZE;
    const py = fy * TILE_SIZE;
    farm.fillStyle(0x5c3a21, 0.95).fillRect(px, py, 96, 64);
    farm.lineStyle(2, 0x78350f, 1).strokeRect(px, py, 96, 64);
    for (let r = 8; r < 58; r += 12) {
      farm.fillStyle(0x3f2412, 1).fillRect(px + 6, py + r, 84, 5);
      for (let c = 12; c < 84; c += 14) {
        farm.fillStyle(0x4ade80, 1).fillCircle(px + c, py + r, 3);
      }
    }
  }
  out.push(farm);

  // Central crackling village campfire ring
  const cx = Math.round(15.5 * TILE_SIZE);
  const cy = Math.round(12.5 * TILE_SIZE);
  const firePit = scene.add.graphics().setDepth(DEPTH.landmark);
  firePit.fillStyle(0x475569, 1).fillCircle(cx, cy, 18);
  firePit.fillStyle(0x1e293b, 1).fillCircle(cx, cy, 13);
  firePit.fillStyle(0x78350f, 1).fillRect(cx - 10, cy - 2, 20, 4).fillRect(cx - 2, cy - 10, 4, 20);
  out.push(firePit);
  if (scene.textures.exists('vfx_pixel_fire') && scene.anims.exists('vfx_pixel_fire')) {
    const fire = scene.add.sprite(cx, cy - 4, 'vfx_pixel_fire').setDepth(DEPTH.landmark + 2).setBlendMode(Phaser.BlendModes.ADD);
    fire.play('vfx_pixel_fire');
    out.push(fire);
  }

  renderHavenfallLifePass(scene, out);
  updateHavenfallLighting(out, 'day');
}

/**
 * Grand City: Ironhaven Citadel — Royal Stone Metropolis (38x30, significantly larger than villages!).
 * Features Tiny Swords Royal Blue Castle Keep, Grand Cathedral, Royal Barracks, 4 Watchtowers,
 * royal townhouses, twin market wings, and grand boulevard.
 */
export function renderIronhavenCitadel(
  scene: Phaser.Scene,
  map: WorldMapData,
  out: Phaser.GameObjects.GameObject[],
): void {
  const worldH = map.rows * TILE_SIZE;
  const K = WAVE4_ASSET_KEYS;

  // Grand fortified dark-slate royal city walls
  const walls = scene.add.graphics().setDepth(DEPTH.wall + 0.4);
  const drawCityWall = (tx: number, ty: number): void => {
    const px = tx * TILE_SIZE;
    const py = ty * TILE_SIZE;
    walls.fillStyle(0x334155, 1).fillRect(px, py, 32, 32);
    walls.fillStyle(0x64748b, 1).fillRect(px + 2, py + 2, 28, 12);
    walls.lineStyle(1, 0x1e293b, 1).strokeRect(px, py, 32, 32);
  };
  for (let x = 0; x < map.cols; x += 1) {
    drawCityWall(x, 0);
    if (x < 17 || x > 21) drawCityWall(x, map.rows - 1);
  }
  for (let y = 1; y < map.rows - 1; y += 1) {
    drawCityWall(0, y);
    drawCityWall(map.cols - 1, y);
  }
  out.push(walls);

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

  // Royal Banner flags along the grand central boulevard
  const H = HAVENFALL_ATLAS_KEYS.hyptosis;
  if (scene.textures.exists(H)) {
    for (const [bx, by, fr] of [
      [16.2, 12.5, 'banner_blue'],
      [21.8, 12.5, 'banner_blue'],
      [16.2, 20.5, 'banner_red'],
      [21.8, 20.5, 'banner_red'],
    ] as const) {
      if (scene.textures.get(H).has(fr)) {
        const b = scene.add
          .image(Math.round(bx * TILE_SIZE), Math.round(by * TILE_SIZE), H, fr)
          .setOrigin(0.5, 1)
          .setDepth(computeYDepth(by * TILE_SIZE, worldH));
        out.push(b);
      }
    }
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
