import Phaser from 'phaser';
import { DEPTH, TEXTURE_KEYS, TILE_SIZE } from '../config/constants';
import { getBossThemeForFloor } from './BossArenaThemes';
import type { WorldMapData } from './WorldMapGenerator';

/**
 * Renders a distinct dungeon-themed boss arena matching the active floor's boss:
 * atmospheric tint, royal/ritual carpet, geometric magic sigil, colored braziers, and banners.
 */
export function renderBossArenaTheme(
  scene: Phaser.Scene,
  map: WorldMapData,
  floor: number,
  out: Phaser.GameObjects.GameObject[],
): void {
  const theme = getBossThemeForFloor(floor);
  const worldW = map.cols * TILE_SIZE;
  const worldH = map.rows * TILE_SIZE;
  const cx = worldW * 0.5;
  const cy = (map.rows * 0.44) * TILE_SIZE;

  const gfx = scene.add.graphics().setDepth(DEPTH.floor + 1.6);

  // Subtle floor wash establishing the dungeon wing mood
  gfx.fillStyle(theme.floorTint, theme.floorTintAlpha);
  gfx.fillRect(TILE_SIZE, TILE_SIZE, worldW - TILE_SIZE * 2, worldH - TILE_SIZE * 2);

  // Central processional runner carpet from south entrance to boss dais
  const runnerW = TILE_SIZE * 3.4;
  const runnerTop = TILE_SIZE * 3.2;
  const runnerH = worldH - TILE_SIZE * 4.6;
  gfx.fillStyle(theme.carpetColor, 0.58);
  gfx.fillRect(cx - runnerW / 2, runnerTop, runnerW, runnerH);
  gfx.lineStyle(2, theme.carpetTrimColor, 0.78);
  gfx.strokeRect(cx - runnerW / 2 + 4, runnerTop + 4, runnerW - 8, runnerH - 8);

  // Arena centerpiece sigil tailored per boss theme
  if (theme.runeStyle === 'cross') {
    gfx.lineStyle(3, theme.sigilColor, 0.42);
    gfx.strokeCircle(cx, cy, 88);
    gfx.lineStyle(2, theme.carpetTrimColor, 0.5);
    gfx.strokeCircle(cx, cy, 62);
    gfx.lineBetween(cx - 84, cy, cx + 84, cy);
    gfx.lineBetween(cx, cy - 84, cx, cy + 84);
  } else if (theme.runeStyle === 'arcane_ring') {
    gfx.lineStyle(2.5, theme.sigilColor, 0.55);
    gfx.strokeCircle(cx, cy, 96);
    gfx.strokeCircle(cx, cy, 70);
    gfx.lineStyle(1.8, theme.accentColor, 0.5);
    for (let i = 0; i < 8; i += 1) {
      const a = (Math.PI * 2 * i) / 8;
      gfx.lineBetween(cx + Math.cos(a) * 44, cy + Math.sin(a) * 44, cx + Math.cos(a) * 96, cy + Math.sin(a) * 96);
    }
  } else if (theme.runeStyle === 'lance_lanes') {
    gfx.lineStyle(2.5, theme.sigilColor, 0.45);
    gfx.strokeRect(TILE_SIZE * 3.5, TILE_SIZE * 4, worldW - TILE_SIZE * 7, worldH - TILE_SIZE * 8);
    gfx.lineStyle(2, theme.carpetTrimColor, 0.42);
    gfx.lineBetween(TILE_SIZE * 3.5, cy, worldW - TILE_SIZE * 3.5, cy);
    gfx.strokeCircle(cx, cy, 64);
  } else {
    // Ossuary necromantic hexagram
    gfx.lineStyle(2.5, theme.sigilColor, 0.52);
    gfx.strokeCircle(cx, cy, 92);
    const pts: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI * 2 * i) / 6 - Math.PI / 2;
      pts.push({ x: cx + Math.cos(a) * 82, y: cy + Math.sin(a) * 82 });
    }
    gfx.beginPath();
    gfx.moveTo(pts[0].x, pts[0].y);
    gfx.lineTo(pts[2].x, pts[2].y);
    gfx.lineTo(pts[4].x, pts[4].y);
    gfx.closePath();
    gfx.strokePath();
    gfx.beginPath();
    gfx.moveTo(pts[1].x, pts[1].y);
    gfx.lineTo(pts[3].x, pts[3].y);
    gfx.lineTo(pts[5].x, pts[5].y);
    gfx.closePath();
    gfx.strokePath();
  }
  out.push(gfx);

  // Spawn themed braziers with matching elemental flame/soul glow
  for (const [bx, by] of theme.braziers) {
    const px = (bx + 0.5) * TILE_SIZE;
    const py = (by + 0.5) * TILE_SIZE;
    const glow = scene.add.circle(px, py - 4, 24, theme.brazierGlow, 0.24).setDepth(DEPTH.floor + 2);
    scene.tweens.add({
      targets: glow,
      alpha: { from: 0.14, to: 0.34 },
      scale: { from: 0.9, to: 1.15 },
      duration: 620 + ((bx * 97 + by * 53) % 340),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    const sprite = scene.add.image(px, py, TEXTURE_KEYS.brazierProp).setDepth(DEPTH.wall + 1);
    out.push(glow, sprite);
  }

  for (const [bx, by] of theme.banners) {
    const sprite = scene.add
      .image((bx + 0.5) * TILE_SIZE, (by + 0.5) * TILE_SIZE, TEXTURE_KEYS.bannerProp)
      .setTint(theme.accentColor)
      .setDepth(DEPTH.wall + 1);
    out.push(sprite);
  }
}
