import Phaser from 'phaser';
import { DEPTH, TEXTURE_KEYS, TILE_SIZE, WorldTileKind } from '../config/constants';
import { BIOME_CONFIGS } from '../config/environmentConfig';
import { WORLD_CONFIG } from '../config/worldConfig';
import { renderEmeraldDeepwood } from './EmeraldDeepwoodRenderer';
import { ensureLampGlowTexture, LAMP_GLOW_KEY, renderHavenfallDistricts } from './HavenfallRenderer';
import type { WorldMapData } from './WorldMapGenerator';

export interface RenderedWorld {
  wallGroup: Phaser.Physics.Arcade.StaticGroup;
  renderTexture: Phaser.GameObjects.RenderTexture;
  overlayProps: Phaser.GameObjects.GameObject[];
}

function buildMergedSolidColliders(
  scene: Phaser.Scene,
  map: WorldMapData,
): Phaser.Physics.Arcade.StaticGroup {
  const group = scene.physics.add.staticGroup();
  for (let row = 0; row < map.rows; row += 1) {
    let col = 0;
    while (col < map.cols) {
      if (!map.solidGrid[row][col]) {
        col += 1;
        continue;
      }
      const startCol = col;
      while (col < map.cols && map.solidGrid[row][col]) {
        col += 1;
      }
      const width = (col - startCol) * TILE_SIZE;
      const cx = startCol * TILE_SIZE + width / 2;
      const cy = row * TILE_SIZE + TILE_SIZE / 2;
      const zone = scene.add.zone(cx, cy, width, TILE_SIZE);
      scene.physics.add.existing(zone, true);
      group.add(zone);
    }
  }
  group.refresh();
  return group;
}

function spawnBrazier(
  scene: Phaser.Scene,
  tx: number,
  ty: number,
  out: Phaser.GameObjects.GameObject[],
  glowColor = 0xf97316,
): void {
  ensureLampGlowTexture(scene);
  const x = Math.round((tx + 0.5) * TILE_SIZE);
  const y = Math.round((ty + 0.5) * TILE_SIZE);
  const shadow = scene.add
    .ellipse(x, y + 7, 18, 7, 0x0b0714, 0.28)
    .setDepth(DEPTH.floor + 1);
  const glow = scene.add
    .image(x, y - 4, LAMP_GLOW_KEY)
    .setDisplaySize(78, 78)
    .setTint(glowColor)
    .setAlpha(0.05)
    .setDepth(DEPTH.vfx + 6)
    .setBlendMode(Phaser.BlendModes.ADD);
  glow.setData('hfGlowNightAlpha', 0.42);
  glow.setData('hfGlowDayAlpha', 0.04);
  const core = scene.add
    .image(x, y - 6, LAMP_GLOW_KEY)
    .setDisplaySize(32, 32)
    .setTint(0xfacc15)
    .setAlpha(0.08)
    .setDepth(DEPTH.vfx + 6)
    .setBlendMode(Phaser.BlendModes.ADD);
  core.setData('hfGlowNightAlpha', 0.46);
  core.setData('hfGlowDayAlpha', 0.06);
  const sprite = scene.add.image(x, y, TEXTURE_KEYS.brazierProp).setDepth(DEPTH.landmark + 1);
  scene.tweens.add({
    targets: [glow, core],
    scaleX: 1.14,
    scaleY: 1.14,
    duration: Phaser.Math.Between(380, 580),
    yoyo: true,
    repeat: -1,
    ease: 'Sine.InOut',
  });
  out.push(shadow, glow, core, sprite);

  // Live looping pixel fire VFX sprite from CodeManu Free VFX Pack!
  if (scene.textures.exists('vfx_pixel_fire') && scene.anims.exists('vfx_pixel_fire')) {
    const flame = scene.add
      .sprite(x, y - 10, 'vfx_pixel_fire')
      .setScale(0.45)
      .setDepth(DEPTH.landmark + 2)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(glowColor === 0xf97316 ? 0xffffff : glowColor);
    flame.setData('hfGlowNightAlpha', 0.95);
    flame.setData('hfGlowDayAlpha', 0.52);
    flame.play('vfx_pixel_fire');
    out.push(flame);
  }
}

function spawnBanner(scene: Phaser.Scene, tx: number, ty: number, out: Phaser.GameObjects.GameObject[]): void {
  const img = scene.add
    .image((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE, TEXTURE_KEYS.bannerProp)
    .setDepth(DEPTH.landmark + 1);
  out.push(img);
}

function spawnCrystalGlow(scene: Phaser.Scene, tx: number, ty: number, color: number, out: Phaser.GameObjects.GameObject[]): void {
  const x = (tx + 0.5) * TILE_SIZE;
  const y = (ty + 0.5) * TILE_SIZE;
  const halo = scene.add.circle(x, y, 36, color, 0.16).setDepth(DEPTH.landmark).setBlendMode(Phaser.BlendModes.ADD);
  scene.tweens.add({
    targets: halo,
    scaleX: 1.24,
    scaleY: 1.24,
    alpha: 0.26,
    duration: Phaser.Math.Between(900, 1500),
    yoyo: true,
    repeat: -1,
    ease: 'Sine.InOut',
  });
  out.push(halo);
}

function spawnMedievalProps(scene: Phaser.Scene, map: WorldMapData, out: Phaser.GameObjects.GameObject[]): void {
  if (map.zone === 'TOWN') {
    const braziers: Array<[number, number]> = [
      [13, 2], [17, 2],
      [10, 8], [20, 8], [10, 16], [20, 16],
      [7, 9], [23, 9],
    ];
    for (const [bx, by] of braziers) spawnBrazier(scene, bx, by, out);
    const banners: Array<[number, number]> = [
      [13, 7], [17, 7], [12, 16], [18, 16],
    ];
    for (const [x, y] of banners) spawnBanner(scene, x, y, out);
  } else if (map.zone === 'FIELD') {
    const sg = WORLD_CONFIG.field.southGate;
    const ng = WORLD_CONFIG.field.northBossGate;
    const glowCol = map.biomeId === 'crystal_grotto' ? 0x38bdf8 : map.biomeId === 'frost_sanctum' ? 0x67e8f9 : 0xf97316;
    spawnBrazier(scene, sg.tx - 2, sg.ty, out, glowCol);
    spawnBrazier(scene, sg.tx + 2, sg.ty, out, glowCol);
    spawnBrazier(scene, ng.tx - 2, ng.ty + 1, out, glowCol);
    spawnBrazier(scene, ng.tx + 2, ng.ty + 1, out, glowCol);
    spawnBanner(scene, ng.tx - 3, ng.ty, out);
    spawnBanner(scene, ng.tx + 3, ng.ty, out);

    // Dynamic torch-braziers / crystal glows placed cleanly inside labyrinth shrines & camps!
    if (map.biomeId === 'shadow_cavern' || map.biomeId === 'ashen_ruins') {
      for (const sh of map.shrineSpots) spawnBrazier(scene, sh.x + 1, sh.y, out, 0xf97316);
      for (const c of map.camps.slice(0, 3)) spawnBrazier(scene, c.tx - 1, c.ty - 1, out, 0xf97316);
    } else if (map.biomeId === 'crystal_grotto') {
      const palette = [0x38bdf8, 0xc084fc, 0xe879f9, 0x67e8f9];
      map.camps.forEach((c, idx) => spawnCrystalGlow(scene, c.tx, c.ty, palette[idx % palette.length], out));
      map.shrineSpots.forEach((sh, idx) => spawnCrystalGlow(scene, sh.x, sh.y, palette[(idx + 2) % palette.length], out));
    }
  } else {
    const braziers: Array<[number, number]> = [
      [6, 4], [17, 4], [6, 13], [17, 13],
    ];
    for (const [bx, by] of braziers) spawnBrazier(scene, bx, by, out);
    spawnBanner(scene, 9, 2, out);
    spawnBanner(scene, 14, 2, out);
  }
}

export function renderWorld(scene: Phaser.Scene, map: WorldMapData): RenderedWorld {
  const worldW = map.cols * TILE_SIZE;
  const worldH = map.rows * TILE_SIZE;
  const rt = scene.add
    .renderTexture(0, 0, worldW, worldH)
    .setOrigin(0, 0)
    .setDepth(DEPTH.floor);

  const biome = BIOME_CONFIGS[map.biomeId] ?? BIOME_CONFIGS.emerald_forest;
  const overlayProps: Phaser.GameObjects.GameObject[] = [];
  const stoneKey = map.zone === 'TOWN' ? TEXTURE_KEYS.plazaCobble : TEXTURE_KEYS.floor;
  const borderTiles = WORLD_CONFIG.field.borderTiles;

  rt.beginDraw();
  for (let row = 0; row < map.rows; row += 1) {
    const py = row * TILE_SIZE;
    for (let col = 0; col < map.cols; col += 1) {
      const px = col * TILE_SIZE;
      const kind = map.tiles[row][col];
      const isOuterBorder =
        map.zone === 'FIELD' &&
        (col < borderTiles || col >= map.cols - borderTiles || row < borderTiles || row >= map.rows - borderTiles);

      if (map.zone === 'FIELD' && isOuterBorder && biome.id === 'azure_coast') {
        rt.batchDrawFrame(biome.borderKey, undefined, px, py);
      } else if (kind === WorldTileKind.Grass || kind === WorldTileKind.Tree) {
        if (map.zone === 'FIELD') {
          const useAlt = kind === WorldTileKind.Grass && ((row * 73 + col * 31) % 13 < 3);
          rt.batchDrawFrame(useAlt ? biome.floorAltKey : biome.floorKey, undefined, px, py);
        } else {
          const useFlower = kind === WorldTileKind.Grass && ((row * 73 + col * 31) % 13 < 3);
          rt.batchDrawFrame(useFlower ? TEXTURE_KEYS.grassFlower : TEXTURE_KEYS.grassTile, undefined, px, py);
        }
      } else if (kind === WorldTileKind.Dirt) {
        rt.batchDrawFrame(map.zone === 'FIELD' ? biome.pathKey : TEXTURE_KEYS.dirtPath, undefined, px, py);
      } else if (kind === WorldTileKind.Stone || kind === WorldTileKind.Pillar) {
        rt.batchDrawFrame(map.zone === 'FIELD' ? biome.floorKey : stoneKey, undefined, px, py);
      } else if (kind === WorldTileKind.Wall) {
        rt.batchDrawFrame(TEXTURE_KEYS.wall, undefined, px, py);
      }
    }
  }
  rt.endDraw();

  // Soft pixel edge transitions along Grass <-> Dirt / Stone borders (eliminates harsh flat tile seams)
  if (map.zone === 'TOWN' || (map.zone === 'FIELD' && biome.id === 'emerald_forest')) {
    const edgeGfx = scene.add.graphics().setDepth(DEPTH.floor + 0.6);
    for (let row = 0; row < map.rows; row += 1) {
      for (let col = 0; col < map.cols; col += 1) {
        const k = map.tiles[row][col];
        if (k !== WorldTileKind.Dirt && k !== WorldTileKind.Stone) continue;
        const px = col * TILE_SIZE;
        const py = row * TILE_SIZE;
        const isGrass = (r: number, c: number) =>
          r >= 0 && r < map.rows && c >= 0 && c < map.cols && map.tiles[r][c] === WorldTileKind.Grass;
        const edgeCol = k === WorldTileKind.Stone ? 0x3f4a59 : 0x3e5430;
        const alpha = k === WorldTileKind.Stone ? 0.34 : 0.28;
        edgeGfx.fillStyle(edgeCol, alpha);
        if (isGrass(row - 1, col)) edgeGfx.fillRect(px, py, TILE_SIZE, 3);
        if (isGrass(row + 1, col)) edgeGfx.fillRect(px, py + TILE_SIZE - 3, TILE_SIZE, 3);
        if (isGrass(row, col - 1)) edgeGfx.fillRect(px, py, 3, TILE_SIZE);
        if (isGrass(row, col + 1)) edgeGfx.fillRect(px + TILE_SIZE - 3, py, 3, TILE_SIZE);
      }
    }
    overlayProps.push(edgeGfx);
  }

  // Organic foam shoreline accents along azure_coast water edges so ocean border isn't razor-straight
  if (map.zone === 'FIELD' && biome.id === 'azure_coast') {
    const foam = scene.add.graphics().setDepth(DEPTH.floor + 1.5);
    for (let row = 0; row < map.rows; row += 1) {
      for (let col = 0; col < map.cols; col += 1) {
        const isBorder = col < borderTiles || col >= map.cols - borderTiles || row < borderTiles || row >= map.rows - borderTiles;
        if (!isBorder) continue;
        const onShore = col === borderTiles - 1 || col === map.cols - borderTiles || row === borderTiles - 1 || row === map.rows - borderTiles;
        if (!onShore) continue;
        const jitter = ((row * 17 + col * 31) % 5) - 2;
        foam.fillStyle(0xe0f2fe, 0.34).fillRect(col * TILE_SIZE + jitter, row * TILE_SIZE + 26, TILE_SIZE - Math.abs(jitter), 4);
      }
    }
    overlayProps.push(foam);
  }

  // Draw solid obstacles (trees, palms, stalagmites, quartz spires, lava obelisks, snow pines)
  const propsRt = scene.add
    .renderTexture(0, 0, worldW, worldH)
    .setOrigin(0, 0)
    .setDepth(DEPTH.wall);

  propsRt.beginDraw();
  for (let row = 0; row < map.rows; row += 1) {
    const py = row * TILE_SIZE;
    for (let col = 0; col < map.cols; col += 1) {
      const kind = map.tiles[row][col];
      const isOuterBorder =
        map.zone === 'FIELD' &&
        (col < borderTiles || col >= map.cols - borderTiles || row < borderTiles || row >= map.rows - borderTiles);

      if (kind === WorldTileKind.Tree) {
        if (map.zone === 'FIELD') {
          if (isOuterBorder && biome.id === 'azure_coast') continue; // ocean water border!
          propsRt.batchDrawFrame(isOuterBorder ? biome.borderKey : biome.treeKey, undefined, col * TILE_SIZE, py);
        } else if (map.zone !== 'TOWN') {
          propsRt.batchDrawFrame(TEXTURE_KEYS.treeObstacle, undefined, col * TILE_SIZE, py);
        }
      } else if (kind === WorldTileKind.Pillar) {
        propsRt.batchDrawFrame(map.zone === 'FIELD' ? biome.pillarKey : TEXTURE_KEYS.rockPillar, undefined, col * TILE_SIZE, py);
      }
    }
  }
  propsRt.endDraw();
  overlayProps.push(propsRt);

  spawnMedievalProps(scene, map, overlayProps);
  if (map.zone === 'TOWN') {
    renderHavenfallDistricts(scene, overlayProps);
  } else if (map.zone === 'FIELD') {
    renderEmeraldDeepwood(scene, map, overlayProps);
  }

  const wallGroup = buildMergedSolidColliders(scene, map);
  return { wallGroup, renderTexture: rt, overlayProps };
}
