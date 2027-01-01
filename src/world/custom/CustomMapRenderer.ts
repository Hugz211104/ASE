import Phaser from 'phaser';
import { computeYDepth, DEPTH, TILE_SIZE } from '../../config/constants';
import type { WorldMapData } from '../WorldMapGenerator';
import type { PlacedProp } from './CustomMapSchema';
import { EDITOR_ASSET_MAP } from './EditorAssetCatalog';

function renderArcaneCircleProp(
  scene: Phaser.Scene,
  x: number,
  y: number,
  scale: number,
  out: Phaser.GameObjects.GameObject[],
): Phaser.GameObjects.Graphics {
  const radius = Math.round(62 * scale);
  const g = scene.add
    .graphics()
    .setPosition(x, y)
    .setDepth(DEPTH.floor + 2.1)
    .setBlendMode(Phaser.BlendModes.ADD);
  g.lineStyle(2, 0x38bdf8, 0.6).strokeCircle(0, 0, radius);
  g.lineStyle(1.5, 0xfef08a, 0.48).strokeCircle(0, 0, radius * 0.8);
  for (let tri = 0; tri < 2; tri += 1) {
    const offset = tri * (Math.PI / 3);
    g.lineStyle(1.5, 0x38bdf8, 0.55);
    g.beginPath();
    for (let i = 0; i <= 3; i += 1) {
      const a = offset + (i * Math.PI * 2) / 3;
      const px = Math.cos(a) * radius * 0.8;
      const py = Math.sin(a) * radius * 0.8;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.strokePath();
  }
  scene.tweens.add({ targets: g, angle: 360, duration: 28000, repeat: -1, ease: 'Linear' });
  out.push(g);
  return g;
}

/**
 * Renders a single custom-placed prop at authentic Y-depth sorting.
 * Used both by MapEditorScene (with POI badges) and by live GameScene via WorldRenderer.
 */
export function renderPlacedProp(
  scene: Phaser.Scene,
  prop: PlacedProp,
  worldH: number,
  out: Phaser.GameObjects.GameObject[],
  editorMode = false,
): Phaser.GameObjects.GameObject | null {
  const def = EDITOR_ASSET_MAP.get(prop.assetId);
  if (!def) return null;

  if (def.poiKind === 'magic_circle') {
    return renderArcaneCircleProp(scene, prop.x, prop.y, prop.scale, out);
  }

  // Gameplay POIs (shrine/camp/ore/herb/chest) are spawned by ZoneManager in live gameplay,
  // so only render their visual marker badges when inside MapEditorScene.
  if (def.poiKind && !editorMode) return null;

  if (!scene.textures.exists(def.textureKey)) return null;
  const img = def.frame
    ? scene.add.image(prop.x, prop.y, def.textureKey, def.frame)
    : scene.add.image(prop.x, prop.y, def.textureKey);
  img
    .setOrigin(0.5, def.originY)
    .setScale(prop.scale)
    .setFlipX(prop.flipX)
    .setDepth(computeYDepth(prop.y, worldH, def.poiKind ? 1.5 : 0.2));
  out.push(img);

  if (prop.assetId === 'aether_crystal' || prop.assetId === 'sacred_world_tree' || prop.assetId === 'lantern_post') {
    const col = prop.assetId === 'lantern_post' ? 0xfde68a : prop.assetId === 'sacred_world_tree' ? 0x6ee7b7 : 0x38bdf8;
    const glow = scene.add
      .circle(prop.x, prop.y - 12, prop.assetId === 'sacred_world_tree' ? 56 * prop.scale : 24 * prop.scale, col, 0.18)
      .setDepth(DEPTH.floor + 2.2)
      .setBlendMode(Phaser.BlendModes.ADD);
    out.push(glow);
  }

  if (editorMode && def.poiKind) {
    const badge = scene.add
      .text(prop.x, prop.y - 22, def.nameVi, {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: def.accentColor ?? '#fef08a',
        backgroundColor: '#0b0714cc',
        padding: { x: 3, y: 1 },
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.popup);
    out.push(badge);
  }
  return img;
}

export function renderCustomMapProps(
  scene: Phaser.Scene,
  map: WorldMapData,
  out: Phaser.GameObjects.GameObject[],
): void {
  if (!map.customProps || map.customProps.length === 0) return;
  const worldH = map.rows * TILE_SIZE;
  for (const prop of map.customProps) {
    renderPlacedProp(scene, prop, worldH, out, false);
  }
}
