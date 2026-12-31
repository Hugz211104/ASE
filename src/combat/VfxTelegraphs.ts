import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { DEPTH } from '../config/constants';
import { UI_FONT } from '../ui/UiHelpers';
import type { PlayVfxSpriteOpts } from './VfxSprites';

export type VfxTrackFn = (obj: Phaser.GameObjects.GameObject, props: Record<string, number | string>) => void;

export function spawnDamagePopupVfx(
  scene: Phaser.Scene,
  track: VfxTrackFn,
  x: number,
  y: number,
  amount: number,
  color = '#ffffff',
  fontSize = '11px',
  isCrit = false,
): void {
  const label = scene.add
    .text(x + Phaser.Math.Between(-8, 8), y - 16, isCrit ? `★${Math.round(amount)}!` : `${Math.round(amount)}`, {
      fontFamily: UI_FONT,
      fontSize,
      fontStyle: 'bold',
      color,
      stroke: '#060a14',
      strokeThickness: isCrit ? 4 : 3,
      padding: { top: 2, bottom: 2 },
    })
    .setResolution(2)
    .setOrigin(0.5)
    .setScale(isCrit ? 1.55 : 1.15)
    .setDepth(DEPTH.popup);
  track(label, { y: y - (isCrit ? 46 : 34), scaleX: 1, scaleY: 1, alpha: 0, duration: isCrit ? 680 : 520, ease: 'Cubic.Out' });
}

export function spawnTextPopupVfx(
  scene: Phaser.Scene,
  track: VfxTrackFn,
  x: number,
  y: number,
  text: string,
  color = '#f4c542',
): void {
  const label = scene.add
    .text(x, y, text, {
      fontFamily: UI_FONT,
      fontSize: '10.5px',
      fontStyle: 'bold',
      color,
      stroke: '#060a14',
      strokeThickness: 3,
      padding: { top: 2, bottom: 2 },
    })
    .setResolution(2)
    .setOrigin(0.5)
    .setScale(1.2)
    .setDepth(DEPTH.popup);
  track(label, { y: y - 24, scaleX: 1, scaleY: 1, alpha: 0, duration: 600, ease: 'Cubic.Out' });
}

export function spawnHealParticlesVfx(
  scene: Phaser.Scene,
  track: VfxTrackFn,
  playSprite: (opts: PlayVfxSpriteOpts) => void,
  x: number,
  y: number,
): void {
  playSprite({ key: 'vfx_heal_lotus', x, y: y + 4, scale: 0.72, depth: DEPTH.entity - 1 });
  for (let i = 0; i < 10; i += 1) {
    const px = x + Phaser.Math.Between(-14, 14);
    const py = y + Phaser.Math.Between(-6, 8);
    const dot = scene.add.rectangle(px, py, 3, 3, i % 2 === 0 ? 0x52b788 : 0xb7e4c7).setDepth(DEPTH.vfx + 1).setBlendMode(Phaser.BlendModes.ADD);
    track(dot, { y: py - Phaser.Math.Between(20, 34), alpha: 0, duration: 540, ease: 'Quad.Out' });
  }
}

export function spawnGroundTelegraphVfx(
  scene: Phaser.Scene,
  track: VfxTrackFn,
  x: number,
  y: number,
  radius: number,
  durationMs: number,
  color: number = BALANCE.colors.telegraphRed,
): Phaser.GameObjects.Graphics {
  const outer = scene.add.graphics().setDepth(DEPTH.telegraph).setPosition(x, y);
  outer.fillStyle(color, 0.14).fillCircle(0, 0, radius);
  outer.lineStyle(2, color, 0.94).strokeCircle(0, 0, radius);
  track(outer, { alpha: 0.96, duration: durationMs, ease: 'Linear' });

  const inner = scene.add.graphics().setDepth(DEPTH.telegraph + 0.2).setPosition(x, y).setScale(0.04);
  inner.fillStyle(color, 0.34).fillCircle(0, 0, radius);
  inner.lineStyle(1.8, 0xff8fa3, 0.96).strokeCircle(0, 0, radius);
  track(inner, { scaleX: 1, scaleY: 1, alpha: 0.92, duration: durationMs, ease: 'Linear' });
  return outer;
}

export function spawnSectorTelegraphVfx(
  scene: Phaser.Scene,
  track: VfxTrackFn,
  x: number,
  y: number,
  angleRad: number,
  radius: number,
  arcDeg: number,
  durationMs: number,
  color: number = BALANCE.colors.telegraphRed,
): void {
  const half = Phaser.Math.DegToRad(arcDeg / 2);
  const outer = scene.add.graphics().setDepth(DEPTH.telegraph).setPosition(x, y);
  outer.fillStyle(color, 0.14).slice(0, 0, radius, angleRad - half, angleRad + half, false).fillPath();
  outer.lineStyle(2, color, 0.94).slice(0, 0, radius, angleRad - half, angleRad + half, false).strokePath();
  track(outer, { alpha: 0.96, duration: durationMs, ease: 'Linear' });

  const inner = scene.add.graphics().setDepth(DEPTH.telegraph + 0.2).setPosition(x, y).setScale(0.04);
  inner.fillStyle(color, 0.35).slice(0, 0, radius, angleRad - half, angleRad + half, false).fillPath();
  inner.lineStyle(1.8, 0xff8fa3, 0.96).beginPath().arc(0, 0, radius, angleRad - half, angleRad + half, false).strokePath();
  track(inner, { scaleX: 1, scaleY: 1, alpha: 0.94, duration: durationMs, ease: 'Linear' });
}

export function spawnLineTelegraphVfx(
  scene: Phaser.Scene,
  track: VfxTrackFn,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  width: number,
  durationMs: number,
  color: number = BALANCE.colors.telegraphRed,
): void {
  const len = Math.max(8, Math.hypot(x2 - x1, y2 - y1));
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const halfW = width / 2;

  const outer = scene.add.graphics().setDepth(DEPTH.telegraph).setPosition(x1, y1).setRotation(ang);
  outer.fillStyle(color, 0.14).fillRect(0, -halfW, len, width);
  outer.lineStyle(2, color, 0.94).strokeRect(0, -halfW, len, width);
  track(outer, { alpha: 0.96, duration: durationMs, ease: 'Linear' });

  const inner = scene.add.graphics().setDepth(DEPTH.telegraph + 0.2).setPosition(x1, y1).setRotation(ang).setScale(1, 0.04);
  inner.fillStyle(color, 0.36).fillRect(0, -halfW, len, width);
  inner.lineStyle(1.6, 0xff8fa3, 0.96).lineBetween(0, -halfW, len, -halfW).lineBetween(0, halfW, len, halfW);
  track(inner, { scaleY: 1, alpha: 0.94, duration: durationMs, ease: 'Linear' });
}
