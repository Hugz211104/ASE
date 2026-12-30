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

export function renderWorld(scene: Phaser.Scene, map: WorldMapData): RenderedWorld {
  const worldW = map.cols * TILE_SIZE;
  const worldH = map.rows * TILE_SIZE;
  const rt = scene.add
    .renderTexture(0, 0, worldW, worldH)
    .setOrigin(0, 0)
    .setDepth(DEPTH.floor);

  const biome = map.zone === 'FIELD' ? WORLD_CONFIG.field.biomes[map.biomeIndex] : WORLD_CONFIG.field.biomes[0];
  const overlayProps: Phaser.GameObjects.GameObject[] = [];

  rt.beginDraw();
  for (let row = 0; row < map.rows; row += 1) {
    const py = row * TILE_SIZE;
    for (let col = 0; col < map.cols; col += 1) {
      const px = col * TILE_SIZE;
      const kind = map.tiles[row][col];
      if (kind === WorldTileKind.Grass || kind === WorldTileKind.Tree) {
        rt.batchDrawFrame(TEXTURE_KEYS.grassTile, undefined, px, py);
      } else if (kind === WorldTileKind.Dirt) {
        rt.batchDrawFrame(TEXTURE_KEYS.dirtPath, undefined, px, py);
      } else if (kind === WorldTileKind.Stone || kind === WorldTileKind.Pillar) {
        rt.batchDrawFrame(TEXTURE_KEYS.floor, undefined, px, py);
      } else if (kind === WorldTileKind.Wall) {
        rt.batchDrawFrame(TEXTURE_KEYS.wall, undefined, px, py);
      }
    }
  }
  rt.endDraw();

  if (map.zone === 'FIELD' && biome.grassTint !== 0xffffff) {
    rt.setTint(biome.grassTint);
  }

  // Draw solid tree/pillar sprites onto a second static RenderTexture above floor for crisp biome tint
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
        propsRt.batchDrawFrame(TEXTURE_KEYS.wall, undefined, col * TILE_SIZE, py);
      }
    }
  }
  propsRt.endDraw();
  if (map.zone === 'FIELD' && biome.treeTint !== 0xffffff) {
    propsRt.setTint(biome.treeTint);
  }
  overlayProps.push(propsRt);

  const wallGroup = buildMergedSolidColliders(scene, map);

  return { wallGroup, renderTexture: rt, overlayProps };
}
