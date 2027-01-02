import Phaser from 'phaser';
import { DEPTH, TILE_SIZE, WorldTileKind } from '../config/constants';
import { GENSHIN_VFX_KEYS } from '../assets/GenshinVfxManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { getScenicPaletteForFloor, isScenicRiverTile, riverCenterRowAt } from './OverworldScenicGenerator';
import { ensureSoftSunbeamTexture, SOFT_SUNBEAM_KEY } from './SoftLightTextures';
import type { WorldMapData } from './WorldMapGenerator';

function drawArcaneMagicCircle(
  scene: Phaser.Scene,
  cx: number,
  cy: number,
  radius: number,
  color: number,
  out: Phaser.GameObjects.GameObject[],
  sigilKey: string = GENSHIN_VFX_KEYS.sigil1,
): void {
  if (scene.textures.exists(sigilKey) && scene.anims.exists(sigilKey)) {
    const sp = scene.add
      .sprite(cx, cy, sigilKey)
      .setDisplaySize(radius * 2.15, radius * 2.15)
      .setTint(color)
      .setAlpha(0.86)
      .setDepth(DEPTH.floor + 2.1)
      .setBlendMode(Phaser.BlendModes.ADD);
    sp.play(sigilKey);
    out.push(sp);
    return;
  }
  const g = scene.add
    .graphics()
    .setPosition(cx, cy)
    .setDepth(DEPTH.floor + 2.1)
    .setBlendMode(Phaser.BlendModes.ADD);

  g.lineStyle(2, color, 0.55).strokeCircle(0, 0, radius);
  g.lineStyle(1.5, 0xffffff, 0.4).strokeCircle(0, 0, radius * 0.84);
  g.lineStyle(1.5, color, 0.45).strokeCircle(0, 0, radius * 0.52);

  // 6-pointed arcane hexagram sigil (Overlord / Log Horizon / SAO style)
  for (let tri = 0; tri < 2; tri += 1) {
    const offset = tri * (Math.PI / 3);
    g.lineStyle(1.5, color, 0.5);
    g.beginPath();
    for (let i = 0; i <= 3; i += 1) {
      const a = offset + (i * Math.PI * 2) / 3;
      const px = Math.cos(a) * radius * 0.84;
      const py = Math.sin(a) * radius * 0.84;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.strokePath();
  }
  // 8 glowing runic nodes around the outer ring
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    g.fillStyle(0xffffff, 0.72).fillCircle(Math.cos(a) * radius * 0.92, Math.sin(a) * radius * 0.92, 2.6);
  }

  scene.tweens.add({
    targets: g,
    angle: 360,
    duration: 28000,
    repeat: -1,
    ease: 'Linear',
  });
  scene.tweens.add({
    targets: g,
    alpha: { from: 0.65, to: 1 },
    duration: 2200,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });
  out.push(g);
}

/**
 * Enchanted High-Fantasy Anime Overworld Renderer (SAO Aincrad, Shangri-La Frontier,
 * Overlord & Log Horizon): glowing crystal spires, colossal sacred World-Tree,
 * floating arcane monoliths, rotating runic magic circles, god-rays, and luminous rivers.
 */
export function renderScenicOverworld(
  scene: Phaser.Scene,
  map: WorldMapData,
  floor: number,
  out: Phaser.GameObjects.GameObject[],
): void {
  const palette = getScenicPaletteForFloor(floor);
  const seedOffset = floor * 7;
  const K = WAVE4_ASSET_KEYS;

  // 1. Luminous enchanted river + shimmering starlight current + arched stone-timber bridge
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

    waterG.fillStyle(palette.riverEdgeColor, 0.58).fillRect(px, py - 15, TILE_SIZE + 1, 46);
    waterG.fillStyle(palette.riverColor, 0.78).fillRect(px, py - 9, TILE_SIZE + 1, 34);
    if ((col + floor) % 2 === 0) {
      waterG.fillStyle(0xe0f2fe, 0.65).fillRect(px + 5, py + ((col * 7) % 14), 16, 3);
    }

    if (isRoad) {
      bridgeG.fillStyle(palette.bridgeWoodColor, 0.98).fillRect(px, py - 15, TILE_SIZE + 1, 46);
      bridgeG.lineStyle(1, 0x451a03, 0.75);
      for (let plankY = py - 12; plankY <= py + 26; plankY += 6) {
        bridgeG.lineBetween(px, plankY, px + TILE_SIZE, plankY);
      }
      bridgeG.fillStyle(0xf59e0b, 0.95).fillRect(px, py - 17, TILE_SIZE + 1, 4);
      bridgeG.fillRect(px, py + 29, TILE_SIZE + 1, 4);
    } else if (col % 4 === 0) {
      waterG.fillStyle(0x22c55e, 0.85).fillCircle(px + 14, py + 8, 5);
      waterG.fillStyle(palette.petalColor, 0.95).fillCircle(px + 15, py + 7, 2.5);
    }
  }
  out.push(waterG, bridgeG);

  // 2. Animated Genshin-style Elemental Magic Circles at the Grand North Sanctuary, Crystal Terrace & South Plaza
  drawArcaneMagicCircle(scene, 32.5 * TILE_SIZE, 18.5 * TILE_SIZE, 74, palette.runeColor, out, GENSHIN_VFX_KEYS.sigil1);
  drawArcaneMagicCircle(scene, 49.5 * TILE_SIZE, 17.5 * TILE_SIZE, 54, palette.ambientGlowColor, out, GENSHIN_VFX_KEYS.sigil2);
  drawArcaneMagicCircle(scene, 32.5 * TILE_SIZE, 45.5 * TILE_SIZE, 46, palette.runeColor, out, GENSHIN_VFX_KEYS.sigil6);

  // 3. Colossal Sacred World-Tree + Pulsing Spirit Aura (strictly on dry land!)
  if (scene.textures.exists(K.sacredWorldTree)) {
    const treeTx = floor % 2 === 0 ? 49 : 32;
    const treeTy = floor % 2 === 0 ? 45 : 17;
    const tx = (treeTx + 0.5) * TILE_SIZE;
    const ty = (treeTy + 0.5) * TILE_SIZE;
    const aura = scene.add
      .circle(tx, ty - 14, 68, palette.ambientGlowColor, 0.16)
      .setDepth(DEPTH.floor + 2.3)
      .setBlendMode(Phaser.BlendModes.ADD);
    scene.tweens.add({
      targets: aura,
      alpha: { from: 0.1, to: 0.24 },
      scale: { from: 0.94, to: 1.08 },
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    const tree = scene.add
      .image(tx, ty + 8, K.sacredWorldTree)
      .setOrigin(0.5, 0.78)
      .setScale(1.38)
      .setDepth(DEPTH.wall + 2.4);
    out.push(aura, tree);
  }

  // 4. Glowing Aether Crystal Spires framing the Crystal Terrace, Plazas & River Vista
  if (scene.textures.exists(K.aetherCrystal)) {
    const crystalSpots: ReadonlyArray<readonly [number, number, number]> = [
      [46, 15, 1.08], [52, 15, 0.92], [51, 20, 1.02],
      [27, 43, 0.95], [37, 43, 0.95], [12, 43, 1.0], [52, 48, 0.92],
    ];
    for (const [cx, cy, sc] of crystalSpots) {
      if (isScenicRiverTile(cx, cy, floor)) continue;
      const px = (cx + 0.5) * TILE_SIZE;
      const py = (cy + 0.5) * TILE_SIZE;
      const glow = scene.add
        .circle(px, py - 8, 28 * sc, palette.runeColor, 0.2)
        .setDepth(DEPTH.floor + 2.3)
        .setBlendMode(Phaser.BlendModes.ADD);
      scene.tweens.add({
        targets: glow,
        alpha: { from: 0.12, to: 0.28 },
        duration: 1600 + ((cx * 41 + cy * 19) % 700),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      const crystal = scene.add
        .image(px, py + 6, K.aetherCrystal)
        .setOrigin(0.5, 0.8)
        .setScale(sc)
        .setDepth(DEPTH.wall + 1.6);
      out.push(glow, crystal);
    }
  }

  // 5. Hovering Arcane Rune Monoliths flanking the Sanctuary & NW Ruins
  if (scene.textures.exists(K.arcaneObelisk)) {
    const obeliskSpots: ReadonlyArray<readonly [number, number]> = [
      [28, 16], [36, 16], [13, 15], [17, 19],
    ];
    for (const [ox, oy] of obeliskSpots) {
      if (isScenicRiverTile(ox, oy, floor)) continue;
      const px = (ox + 0.5) * TILE_SIZE;
      const py = (oy + 0.5) * TILE_SIZE;
      const ob = scene.add
        .image(px, py, K.arcaneObelisk)
        .setOrigin(0.5, 0.78)
        .setScale(0.95)
        .setDepth(DEPTH.wall + 1.8);
      scene.tweens.add({
        targets: ob,
        y: py - 5,
        duration: 1700 + ((ox * 31) % 500),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      out.push(ob);
    }
  }

  // 6. Ancient Overgrown Marble Ruin Archways at NW Ruins & Southern Approach
  if (scene.textures.exists(K.gateArchway)) {
    const ruinArches: ReadonlyArray<readonly [number, number]> = [[15, 14], [32, 41]];
    for (const [ax, ay] of ruinArches) {
      if (isScenicRiverTile(ax, ay, floor)) continue;
      const arch = scene.add
        .image((ax + 0.5) * TILE_SIZE, (ay + 0.5) * TILE_SIZE, K.gateArchway)
        .setOrigin(0.5, 0.72)
        .setScale(1.1)
        .setTint(0xdbeafe)
        .setDepth(DEPTH.wall + 1.5);
      out.push(arch);
    }
  }

  // 7. Dense luminous wildflower meadows + bioluminescent mana mushrooms
  const flowerG = scene.add.graphics().setDepth(DEPTH.floor + 1.8);
  for (let row = 4; row < map.rows - 4; row += 2) {
    for (let col = 4; col < map.cols - 4; col += 2) {
      if (map.tiles[row][col] !== WorldTileKind.Grass) continue;
      if (isScenicRiverTile(col, row, floor)) continue;
      const h = (row * 73 + col * 41 + floor * 19) % 100;
      if (h > 34) continue;
      const baseX = col * TILE_SIZE + (h % 14) + 6;
      const baseY = row * TILE_SIZE + ((h * 3) % 14) + 6;
      const colHex = palette.flowerColors[h % palette.flowerColors.length];
      if (h < 8) {
        // Bioluminescent fantasy mushroom cluster
        flowerG.fillStyle(0xf8fafc, 0.85).fillRect(baseX, baseY + 2, 2, 4);
        flowerG.fillStyle(palette.runeColor, 0.95).fillCircle(baseX + 1, baseY + 1, 3.5);
      } else {
        flowerG.fillStyle(0x16a34a, 0.75).fillRect(baseX - 1, baseY + 2, 2, 3);
        flowerG.fillStyle(colHex, 0.94).fillRect(baseX - 2, baseY, 4, 3);
        flowerG.fillStyle(colHex, 0.88).fillRect(baseX + 4, baseY + 3, 3, 3);
      }
    }
  }
  out.push(flowerG);

  // 8. Warm glowing roadside lantern posts at gates, bridge corners & plazas
  const bridgeRow = riverCenterRowAt(32, palette, seedOffset);
  const lanternCoords: Array<[number, number]> = [
    [30, 56], [34, 56], [30, 8], [34, 8],
    [30, bridgeRow - 2], [34, bridgeRow - 2], [30, bridgeRow + 2], [34, bridgeRow + 2],
    [28, 21], [36, 21],
  ];
  for (const [lx, ly] of lanternCoords) {
    if (isScenicRiverTile(lx, ly, floor)) continue;
    const px = (lx + 0.5) * TILE_SIZE;
    const py = (ly + 0.5) * TILE_SIZE;
    const glow = scene.add
      .circle(px, py - 8, 24, palette.ambientGlowColor, 0.2)
      .setDepth(DEPTH.floor + 2.4)
      .setBlendMode(Phaser.BlendModes.ADD);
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
    if (scene.textures.exists(K.lanternPost)) {
      const lantern = scene.add
        .image(px, py + 4, K.lanternPost)
        .setOrigin(0.5, 0.85)
        .setDepth(DEPTH.wall + 1.1);
      out.push(lantern);
    }
  }

  // 9. Soft feathered diagonal sunlight shafts (zero hard rectangular edges!)
  ensureSoftSunbeamTexture(scene);
  const raySpots: ReadonlyArray<readonly [number, number]> = [
    [32, 18], [16, 17], [49, 17], [32, 45], [16, 46], [49, 46],
  ];
  for (let i = 0; i < raySpots.length; i += 1) {
    const [rx, ry] = raySpots[i];
    const ray = scene.add
      .image((rx + 0.5) * TILE_SIZE, (ry + 0.5) * TILE_SIZE - 40, SOFT_SUNBEAM_KEY)
      .setDisplaySize(112, 260)
      .setTint(palette.godRayColor)
      .setAngle(24)
      .setAlpha(0.18)
      .setDepth(DEPTH.vfx + 0.6)
      .setBlendMode(Phaser.BlendModes.ADD);
    scene.tweens.add({
      targets: ray,
      alpha: { from: 0.1, to: 0.25 },
      duration: 2800 + i * 350,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    out.push(ray);
  }

  // 10. Drifting Aether Mana Wisps & Falling Fantasy Blossom Petals
  for (let i = 0; i < 18; i += 1) {
    const bx = (8 + ((i * 17 + floor * 7) % 48)) * TILE_SIZE;
    const by = (8 + ((i * 13 + floor * 11) % 48)) * TILE_SIZE;
    const isWisp = i % 2 === 0;
    const particle = isWisp
      ? scene.add.circle(bx, by, 2.5, palette.ambientGlowColor, 0.85).setBlendMode(Phaser.BlendModes.ADD)
      : scene.add.rectangle(bx, by, 4, 3, palette.petalColor, 0.9);
    particle.setDepth(DEPTH.vfx + 1);
    scene.tweens.add({
      targets: particle,
      x: bx + (i % 2 === 0 ? 54 : -46),
      y: by + (isWisp ? -34 : 36),
      alpha: { from: 0.35, to: 0.95 },
      duration: 3000 + (i % 5) * 650,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    out.push(particle);
  }

  // 11. Peaceful grazing wildlife (animated walking deer on dry clearings)
  if (scene.textures.exists(HAVENFALL_ATLAS_KEYS.deer)) {
    const deerSpots: Array<[number, number]> = [[20, 44], [44, 22]];
    for (const [dx, dy] of deerSpots) {
      if (isScenicRiverTile(dx, dy, floor)) continue;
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
