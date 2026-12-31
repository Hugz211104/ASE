import Phaser from 'phaser';
import { DEPTH, TILE_SIZE, WorldTileKind } from '../config/constants';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { getScenicPaletteForFloor, riverCenterRowAt } from './OverworldScenicGenerator';
import type { WorldMapData } from './WorldMapGenerator';

/**
 * Chill Stardew-inspired visual pass for Overworld maps:
 * sparkling winding brook + wooden plank bridges, pastel wildflower clusters,
 * glowing roadside lanterns, drifting butterflies, and peaceful grazing wildlife.
 */
export function renderScenicOverworld(
  scene: Phaser.Scene,
  map: WorldMapData,
  floor: number,
  out: Phaser.GameObjects.GameObject[],
): void {
  const palette = getScenicPaletteForFloor(floor);
  const seedOffset = floor * 7;

  // 1. Winding blue brook + foam banks + wooden plank bridges wherever dirt road crosses!
  const waterG = scene.add.graphics().setDepth(DEPTH.floor + 1.4);
  const bridgeG = scene.add.graphics().setDepth(DEPTH.floor + 2.2);

  for (let col = 3; col < map.cols - 3; col += 1) {
    const centerRow = riverCenterRowAt(col, palette, seedOffset);
    const px = col * TILE_SIZE;
    const py = centerRow * TILE_SIZE;
    const isRoad =
      map.tiles[centerRow]?.[col] === WorldTileKind.Dirt ||
      map.tiles[centerRow - 1]?.[col] === WorldTileKind.Dirt ||
      map.tiles[centerRow + 1]?.[col] === WorldTileKind.Dirt;

    // Soft river bed & banks
    waterG.fillStyle(palette.riverEdgeColor, 0.52);
    waterG.fillRect(px, py - 14, TILE_SIZE + 1, 44);
    waterG.fillStyle(palette.riverColor, 0.72);
    waterG.fillRect(px, py - 8, TILE_SIZE + 1, 32);
    // Shimmering water highlights
    if ((col + floor) % 2 === 0) {
      waterG.fillStyle(0xe0f2fe, 0.55);
      waterG.fillRect(px + 6, py + ((col * 5) % 12), 14, 3);
    }

    if (isRoad) {
      // Rustic wooden arched plank bridge spanning the brook
      bridgeG.fillStyle(palette.bridgeWoodColor, 0.96);
      bridgeG.fillRect(px, py - 14, TILE_SIZE + 1, 44);
      bridgeG.lineStyle(1, 0x451a03, 0.7);
      for (let plankY = py - 12; plankY <= py + 26; plankY += 6) {
        bridgeG.lineBetween(px, plankY, px + TILE_SIZE, plankY);
      }
      // Top/bottom bridge timber railings
      bridgeG.fillStyle(0xd97706, 0.95);
      bridgeG.fillRect(px, py - 16, TILE_SIZE + 1, 4);
      bridgeG.fillRect(px, py + 28, TILE_SIZE + 1, 4);
    } else if (col % 5 === 0) {
      // Lily pad + tiny pink lotus blossom on calm water
      waterG.fillStyle(0x22c55e, 0.85).fillCircle(px + 14, py + 8, 5);
      waterG.fillStyle(0xf9a8d4, 0.9).fillCircle(px + 15, py + 7, 2);
    }
  }
  out.push(waterG, bridgeG);

  // 2. Pastel wildflower clusters & soft grass tufts across open meadows
  const flowerG = scene.add.graphics().setDepth(DEPTH.floor + 1.8);
  for (let row = 4; row < map.rows - 4; row += 2) {
    for (let col = 4; col < map.cols - 4; col += 2) {
      if (map.tiles[row][col] !== WorldTileKind.Grass) continue;
      const riverRow = riverCenterRowAt(col, palette, seedOffset);
      if (Math.abs(row - riverRow) <= 1) continue;
      const h = (row * 73 + col * 41 + floor * 19) % 100;
      if (h > 22) continue;
      const baseX = col * TILE_SIZE + (h % 14) + 6;
      const baseY = row * TILE_SIZE + ((h * 3) % 14) + 6;
      const colHex = palette.flowerColors[h % palette.flowerColors.length];
      flowerG.fillStyle(0x16a34a, 0.7).fillRect(baseX - 1, baseY + 2, 2, 3);
      flowerG.fillStyle(colHex, 0.92).fillRect(baseX - 2, baseY, 4, 3);
      flowerG.fillStyle(colHex, 0.85).fillRect(baseX + 4, baseY + 3, 3, 3);
    }
  }
  out.push(flowerG);

  // 3. Warm glowing roadside lanterns & drifting chill butterflies
  const lanternCoords: Array<[number, number]> = [
    [30, 56], [34, 56], [30, 8], [34, 8], [16, 38], [47, 20],
  ];
  for (const [lx, ly] of lanternCoords) {
    const px = (lx + 0.5) * TILE_SIZE;
    const py = (ly + 0.5) * TILE_SIZE;
    const glow = scene.add.circle(px, py - 8, 22, palette.ambientGlowColor, 0.18).setDepth(DEPTH.floor + 2.4);
    scene.tweens.add({
      targets: glow,
      alpha: { from: 0.1, to: 0.28 },
      scale: { from: 0.92, to: 1.14 },
      duration: 950 + ((lx * 37 + ly * 17) % 400),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    out.push(glow);
    if (scene.textures.exists(WAVE4_ASSET_KEYS.lanternPost)) {
      const lantern = scene.add
        .image(px, py + 4, WAVE4_ASSET_KEYS.lanternPost)
        .setOrigin(0.5, 0.85)
        .setDepth(DEPTH.wall + 1.1);
      out.push(lantern);
    } else {
      const post = scene.add.rectangle(px, py, 4, 14, 0x78350f).setDepth(DEPTH.wall + 1);
      const bulb = scene.add.rectangle(px, py - 6, 6, 6, palette.ambientGlowColor).setDepth(DEPTH.wall + 1.2);
      out.push(post, bulb);
    }
  }

  // Drifting sunlit butterflies fluttering gently over the meadows
  for (let i = 0; i < 8; i += 1) {
    const bx = (10 + ((i * 19 + floor * 7) % 44)) * TILE_SIZE;
    const by = (10 + ((i * 13 + floor * 11) % 44)) * TILE_SIZE;
    const bCol = palette.flowerColors[i % palette.flowerColors.length];
    const bf = scene.add.rectangle(bx, by, 4, 3, bCol, 0.92).setDepth(DEPTH.vfx + 1);
    scene.tweens.add({
      targets: bf,
      x: bx + (i % 2 === 0 ? 48 : -48),
      y: by + (i % 3 === 0 ? -24 : 24),
      duration: 3200 + (i % 4) * 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    out.push(bf);
  }

  // Peaceful grazing wildlife (animated walking deer & foxes!)
  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.deer)) {
    const deerSpots: Array<[number, number]> = [[20, 42], [44, 24]];
    for (const [dx, dy] of deerSpots) {
      const deer = scene.add
        .sprite((dx + 0.5) * TILE_SIZE, (dy + 0.5) * TILE_SIZE, HAVENFALL_ATLAS_KEYS.deer)
        .setScale(0.95)
        .setDepth(DEPTH.entity - 1);
      if (scene.anims.exists('hf_deer_walk')) deer.play('hf_deer_walk');
      scene.tweens.add({
        targets: deer,
        x: deer.x + 26,
        duration: 4600,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
        onYoyo: () => deer.setFlipX(!deer.flipX),
        onRepeat: () => deer.setFlipX(!deer.flipX),
      });
      out.push(deer);
    }
  }
}
