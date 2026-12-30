import Phaser from 'phaser';
import { DEPTH, TEXTURE_KEYS, TILE_SIZE, WorldTileKind } from '../config/constants';
import { WORLD_CONFIG } from '../config/worldConfig';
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

function spawnBrazier(scene: Phaser.Scene, tx: number, ty: number, out: Phaser.GameObjects.GameObject[]): void {
  const x = (tx + 0.5) * TILE_SIZE;
  const y = (ty + 0.5) * TILE_SIZE;
  const glow = scene.add.circle(x, y - 4, 24, 0xf97316, 0.16).setDepth(DEPTH.landmark - 1);
  const core = scene.add.circle(x, y - 6, 10, 0xfacc15, 0.18).setDepth(DEPTH.landmark);
  const sprite = scene.add.image(x, y, TEXTURE_KEYS.brazierProp).setDepth(DEPTH.landmark + 1);
  scene.tweens.add({
    targets: [glow, core],
    scaleX: 1.16,
    scaleY: 1.16,
    alpha: 0.24,
    duration: Phaser.Math.Between(360, 560),
    yoyo: true,
    repeat: -1,
    ease: 'Sine.InOut',
  });
  out.push(glow, core, sprite);
}

function spawnBanner(scene: Phaser.Scene, tx: number, ty: number, out: Phaser.GameObjects.GameObject[]): void {
  const img = scene.add
    .image((tx + 0.5) * TILE_SIZE, (ty + 0.5) * TILE_SIZE, TEXTURE_KEYS.bannerProp)
    .setDepth(DEPTH.landmark + 1);
  out.push(img);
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
    spawnBrazier(scene, sg.tx - 2, sg.ty, out);
    spawnBrazier(scene, sg.tx + 2, sg.ty, out);
    spawnBrazier(scene, ng.tx - 2, ng.ty + 1, out);
    spawnBrazier(scene, ng.tx + 2, ng.ty + 1, out);
    spawnBanner(scene, ng.tx - 3, ng.ty, out);
    spawnBanner(scene, ng.tx + 3, ng.ty, out);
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

  const biome = map.zone === 'FIELD' ? WORLD_CONFIG.field.biomes[map.biomeIndex] : WORLD_CONFIG.field.biomes[0];
  const overlayProps: Phaser.GameObjects.GameObject[] = [];
  const stoneKey = map.zone === 'TOWN' ? TEXTURE_KEYS.plazaCobble : TEXTURE_KEYS.floor;

  rt.beginDraw();
  for (let row = 0; row < map.rows; row += 1) {
    const py = row * TILE_SIZE;
    for (let col = 0; col < map.cols; col += 1) {
      const px = col * TILE_SIZE;
      const kind = map.tiles[row][col];
      if (kind === WorldTileKind.Grass || kind === WorldTileKind.Tree) {
        const useFlower = kind === WorldTileKind.Grass && ((row * 73 + col * 31) % 13 < 3);
        rt.batchDrawFrame(useFlower ? TEXTURE_KEYS.grassFlower : TEXTURE_KEYS.grassTile, undefined, px, py);
      } else if (kind === WorldTileKind.Dirt) {
        rt.batchDrawFrame(TEXTURE_KEYS.dirtPath, undefined, px, py);
      } else if (kind === WorldTileKind.Stone || kind === WorldTileKind.Pillar) {
        rt.batchDrawFrame(stoneKey, undefined, px, py);
      } else if (kind === WorldTileKind.Wall) {
        rt.batchDrawFrame(TEXTURE_KEYS.wall, undefined, px, py);
      }
    }
  }
  rt.endDraw();

  if (map.zone === 'FIELD' && biome.grassTint !== 0xffffff) {
    rt.setTint(biome.grassTint);
  }

  // Draw solid trees and mossy monoliths on top of floor layer
  const propsRt = scene.add
    .renderTexture(0, 0, worldW, worldH)
    .setOrigin(0, 0)
    .setDepth(DEPTH.wall);

  propsRt.beginDraw();
  for (let row = 0; row < map.rows; row += 1) {
    const py = row * TILE_SIZE;
    for (let col = 0; col < map.cols; col += 1) {
      const kind = map.tiles[row][col];
      if (kind === WorldTileKind.Tree) {
        propsRt.batchDrawFrame(TEXTURE_KEYS.treeObstacle, undefined, col * TILE_SIZE, py);
      } else if (kind === WorldTileKind.Pillar) {
        propsRt.batchDrawFrame(TEXTURE_KEYS.rockPillar, undefined, col * TILE_SIZE, py);
      }
    }
  }
  propsRt.endDraw();
  if (map.zone === 'FIELD' && biome.treeTint !== 0xffffff) {
    propsRt.setTint(biome.treeTint);
  }
  overlayProps.push(propsRt);

  spawnMedievalProps(scene, map, overlayProps);

  const wallGroup = buildMergedSolidColliders(scene, map);
  return { wallGroup, renderTexture: rt, overlayProps };
}
