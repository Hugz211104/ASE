import Phaser from 'phaser';
import { computeYDepth, DEPTH, TILE_SIZE } from '../config/constants';
import type { ThemedMapSpec } from '../config/themedMapsConfig';
import { ensureSoftSunbeamTexture, SOFT_SUNBEAM_KEY } from './SoftLightTextures';
import { ThemedTileKind, type GeneratedThemedMap } from './ThemedMapGenerator';

function hash(x: number, y: number, salt: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(salt, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  return (Math.imul(n, 1274126177) >>> 0) / 0xffffffff;
}

function makeCanvasKey(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): string {
  if (scene.textures.exists(key)) return key;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return key;
  ctx.imageSmoothingEnabled = false;
  draw(ctx);
  const tex = scene.textures.addCanvas(key, c);
  tex?.setFilter(Phaser.Textures.FilterMode.NEAREST);
  return key;
}

function ensureThemeTextures(scene: Phaser.Scene, spec: ThemedMapSpec): {
  ground: string;
  groundAlt: string;
  path: string;
  stone: string;
  liquid: string;
  tree: string;
} {
  const p = spec.palette;
  const prefix = `__tm_${spec.id}`;
  const ground = makeCanvasKey(scene, `${prefix}_ground`, 32, 32, (ctx) => {
    ctx.fillStyle = p.groundBase;
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = p.groundAlt;
    ctx.fillRect(2, 4, 8, 4);
    ctx.fillRect(18, 12, 10, 4);
    ctx.fillRect(6, 22, 10, 4);
    ctx.fillStyle = p.groundDetail;
    ctx.fillRect(22, 6, 2, 2);
    ctx.fillRect(8, 16, 2, 2);
  });
  const groundAlt = makeCanvasKey(scene, `${prefix}_ground_alt`, 32, 32, (ctx) => {
    ctx.fillStyle = p.groundAlt;
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = p.groundBase;
    ctx.fillRect(4, 10, 12, 4);
    ctx.fillRect(16, 22, 10, 4);
    ctx.fillStyle = p.groundDetail;
    ctx.fillRect(8, 6, 4, 3);
    ctx.fillRect(20, 14, 4, 3);
    ctx.fillRect(14, 26, 3, 2);
  });
  const path = makeCanvasKey(scene, `${prefix}_path`, 32, 32, (ctx) => {
    ctx.fillStyle = p.pathBase;
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = p.pathEdge;
    ctx.fillRect(0, 14, 32, 2);
    ctx.fillRect(14, 0, 2, 14);
    ctx.fillRect(4, 16, 2, 16);
    ctx.fillRect(22, 16, 2, 16);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(2, 2, 10, 2);
    ctx.fillRect(18, 18, 10, 2);
  });
  const stone = makeCanvasKey(scene, `${prefix}_stone`, 32, 32, (ctx) => {
    ctx.fillStyle = p.stoneBase;
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = p.stoneTop;
    ctx.fillRect(1, 1, 14, 14);
    ctx.fillRect(17, 1, 14, 14);
    ctx.fillRect(1, 17, 14, 14);
    ctx.fillRect(17, 17, 14, 14);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(2, 2, 12, 2);
    ctx.fillRect(18, 18, 12, 2);
  });
  const liquid = makeCanvasKey(scene, `${prefix}_liquid`, 32, 32, (ctx) => {
    ctx.fillStyle = p.liquidDeep;
    ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = p.liquidMid;
    ctx.fillRect(0, 4, 32, 10);
    ctx.fillRect(0, 20, 32, 8);
    ctx.fillStyle = p.liquidEdge;
    ctx.fillRect(4, 8, 12, 2);
    ctx.fillRect(18, 22, 10, 2);
    ctx.fillStyle = p.liquidFoam;
    ctx.fillRect(8, 7, 4, 2);
    ctx.fillRect(22, 21, 3, 2);
  });
  const tree = makeCanvasKey(scene, `${prefix}_tree`, 48, 56, (ctx) => {
    ctx.fillStyle = 'rgba(11,7,20,0.3)';
    ctx.beginPath();
    ctx.ellipse(24, 48, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.trunk;
    ctx.fillRect(20, 32, 8, 18);
    ctx.fillStyle = p.treeShadow;
    ctx.fillRect(8, 18, 32, 18);
    ctx.fillStyle = p.treePrimary;
    ctx.fillRect(6, 12, 36, 20);
    ctx.fillRect(12, 6, 24, 10);
    ctx.fillStyle = p.treeHighlight;
    ctx.fillRect(12, 8, 14, 6);
    ctx.fillRect(22, 14, 10, 5);
  });
  return { ground, groundAlt, path, stone, liquid, tree };
}

export interface RenderedThemedMap {
  readonly objects: Phaser.GameObjects.GameObject[];
  readonly renderTexture: Phaser.GameObjects.RenderTexture;
}

/**
 * Renders one of the 6 themed showcase maps with crisp NEAREST pixel tiles,
 * theme-matched animated FREE VFX spritesheets, Genshin magic circles,
 * soft feathered sunbeams, and drifting ambient particles.
 */
export function renderThemedMap(
  scene: Phaser.Scene,
  data: GeneratedThemedMap,
): RenderedThemedMap {
  const { spec, tiles } = data;
  const worldW = spec.cols * TILE_SIZE;
  const worldH = spec.rows * TILE_SIZE;
  const tex = ensureThemeTextures(scene, spec);
  const objects: Phaser.GameObjects.GameObject[] = [];

  const rt = scene.add
    .renderTexture(0, 0, worldW, worldH)
    .setOrigin(0, 0)
    .setDepth(DEPTH.floor);

  rt.beginDraw();
  for (let row = 0; row < spec.rows; row += 1) {
    const py = row * TILE_SIZE;
    for (let col = 0; col < spec.cols; col += 1) {
      const px = col * TILE_SIZE;
      const k = tiles[row][col];
      if (k === ThemedTileKind.Liquid) {
        rt.batchDrawFrame(tex.liquid, undefined, px, py);
      } else if (k === ThemedTileKind.Path) {
        rt.batchDrawFrame(tex.path, undefined, px, py);
      } else if (k === ThemedTileKind.Stone) {
        rt.batchDrawFrame(tex.stone, undefined, px, py);
      } else {
        const useAlt = hash(col, row, 42) < 0.28;
        rt.batchDrawFrame(useAlt ? tex.groundAlt : tex.ground, undefined, px, py);
      }
    }
  }
  rt.endDraw();

  // Shoreline rim glow separating Liquid vs Ground/Path cleanly
  const rim = scene.add.graphics().setDepth(DEPTH.floor + 0.6);
  for (let row = 0; row < spec.rows; row += 1) {
    for (let col = 0; col < spec.cols; col += 1) {
      if (tiles[row][col] !== ThemedTileKind.Liquid) continue;
      const px = col * TILE_SIZE;
      const py = row * TILE_SIZE;
      const isEdgeN = tiles[row - 1]?.[col] !== ThemedTileKind.Liquid;
      const isEdgeS = tiles[row + 1]?.[col] !== ThemedTileKind.Liquid;
      const isEdgeW = tiles[row]?.[col - 1] !== ThemedTileKind.Liquid;
      const isEdgeE = tiles[row]?.[col + 1] !== ThemedTileKind.Liquid;
      if (isEdgeN || isEdgeS || isEdgeW || isEdgeE) {
        rim.fillStyle(Phaser.Display.Color.HexStringToColor(spec.palette.liquidEdge).color, 0.55);
        if (isEdgeN) rim.fillRect(px, py, TILE_SIZE, 4);
        if (isEdgeS) rim.fillRect(px, py + TILE_SIZE - 4, TILE_SIZE, 4);
        if (isEdgeW) rim.fillRect(px, py, 4, TILE_SIZE);
        if (isEdgeE) rim.fillRect(px + TILE_SIZE - 4, py, 4, TILE_SIZE);
      }
    }
  }
  objects.push(rim);

  // Hand-placed Y-sorted themed trees / pillars / rock silhouettes
  for (let row = 0; row < spec.rows; row += 1) {
    for (let col = 0; col < spec.cols; col += 1) {
      if (tiles[row][col] !== ThemedTileKind.Obstacle) continue;
      const footY = (row + 1) * TILE_SIZE;
      const tintRoll = hash(col, row, 99);
      const tint = tintRoll < 0.3 ? 0xe2e8f0 : tintRoll < 0.65 ? 0xffffff : 0xd8f0d8;
      const sp = scene.add
        .image(col * TILE_SIZE + 16, footY, tex.tree)
        .setOrigin(0.5, 1)
        .setTint(tint)
        .setDepth(computeYDepth(footY, worldH, 0.15));
      objects.push(sp);
    }
  }

  // Animated Genshin-style centerpiece magic circle
  const centerTx = 20.5;
  const centerTy = spec.layout === 'bridge_shrine' || spec.layout === 'sunken_oasis' || spec.layout === 'boardwalk_marsh'
    ? 6.8
    : 15.5;
  const cx = Math.round(centerTx * TILE_SIZE);
  const cy = Math.round(centerTy * TILE_SIZE);
  if (scene.textures.exists(spec.sigilKey) && scene.anims.exists(spec.sigilKey)) {
    const sigil = scene.add
      .sprite(cx, cy, spec.sigilKey)
      .setDisplaySize(168, 168)
      .setTint(spec.sigilTint)
      .setAlpha(0.84)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.floor + 2.1);
    sigil.play(spec.sigilKey);
    objects.push(sigil);
  }

  // Live animated FREE VFX spritesheets at focal & quadrant accents!
  const spawnVfx = (key: string, x: number, y: number, scale: number, alpha = 0.85): void => {
    if (!scene.textures.exists(key) || !scene.anims.exists(key)) return;
    const sp = scene.add
      .sprite(Math.round(x), Math.round(y), key)
      .setScale(scale)
      .setAlpha(alpha)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 1.5);
    sp.play({ key, repeat: -1 });
    objects.push(sp);
  };
  spawnVfx(spec.primaryVfx, cx, cy - 10, 1.1, 0.88);
  for (const [fx, fy] of [[11, 10], [29, 10], [11, 20], [29, 20]]) {
    spawnVfx(spec.secondaryVfx, fx * TILE_SIZE, fy * TILE_SIZE, 0.72, 0.65);
  }

  // Soft feathered diagonal sunbeams (zero hard rectangular edges!)
  ensureSoftSunbeamTexture(scene);
  for (const [rx, ry] of [[14, 10], [26, 16], [20, 22]]) {
    const beam = scene.add
      .image(rx * TILE_SIZE, ry * TILE_SIZE, SOFT_SUNBEAM_KEY)
      .setDisplaySize(130, 280)
      .setTint(spec.palette.sunbeamColor)
      .setAngle(24)
      .setAlpha(0.18)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 3);
    scene.tweens.add({
      targets: beam,
      alpha: { from: 0.1, to: 0.24 },
      duration: 3200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    objects.push(beam);
  }

  // Drifting ambient particles matched to theme (petals, embers, frost, fireflies, sparks)
  for (let i = 0; i < 22; i += 1) {
    const px = (5 + ((i * 19) % 30)) * TILE_SIZE;
    const py = (4 + ((i * 13) % 22)) * TILE_SIZE;
    const mote = scene.add
      .circle(px, py, i % 3 === 0 ? 3 : 2, spec.palette.particleColor, 0.82)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(DEPTH.vfx + 2);
    scene.tweens.add({
      targets: mote,
      x: px + (i % 2 === 0 ? 36 : -36),
      y: py + (spec.id === 'magma_caldera' ? -42 : 28),
      alpha: { from: 0.25, to: 0.9 },
      duration: 2600 + (i % 5) * 450,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });
    objects.push(mote);
  }

  return { objects, renderTexture: rt };
}
