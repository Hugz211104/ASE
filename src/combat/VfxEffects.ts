import Phaser from 'phaser';
import { DEPTH } from '../config/constants';

export type TrackTweenFn = (
  obj: Phaser.GameObjects.GameObject,
  props: Record<string, number | string>,
) => void;

export function spawnShockwave(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  endScale: number,
  color: number,
  durationMs = 260,
  baseRadius = 14,
): void {
  const g = scene.add.graphics().setDepth(DEPTH.vfx).setPosition(x, y);
  g.lineStyle(3, color, 0.92).strokeCircle(0, 0, baseRadius);
  g.lineStyle(1, 0xffffff, 0.85).strokeCircle(0, 0, baseRadius * 0.72);
  track(g, { scaleX: endScale, scaleY: endScale, alpha: 0, duration: durationMs, ease: 'Cubic.Out' });
}

export function spawnHitImpact(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  angleRad: number,
  isCrit: boolean,
  isSkill: boolean,
): void {
  const primary = isCrit ? 0xffd166 : isSkill ? 0x4cc9f0 : 0xe0fbfc;
  // Crisp impact cross flash
  const g = scene.add.graphics().setDepth(DEPTH.vfx + 1).setPosition(x, y).setRotation(angleRad);
  const len = isCrit ? 18 : isSkill ? 14 : 10;
  g.lineStyle(isCrit ? 3 : 2, 0xffffff, 0.98).lineBetween(-len, 0, len, 0).lineBetween(0, -len * 0.7, 0, len * 0.7);
  g.lineStyle(isCrit ? 5 : 3, primary, 0.65).lineBetween(-len * 1.15, 0, len * 1.15, 0);
  track(g, { scaleX: 1.45, scaleY: 1.45, alpha: 0, duration: isCrit ? 200 : 130, ease: 'Quad.Out' });

  // Directional impact sparks
  const sparkCount = isCrit ? 9 : isSkill ? 6 : 4;
  for (let i = 0; i < sparkCount; i += 1) {
    const spread = isCrit ? Math.PI * 2 : 1.3;
    const ang = isCrit ? (Math.PI * 2 * i) / sparkCount : angleRad + Phaser.Math.FloatBetween(-spread, spread);
    const dist = Phaser.Math.FloatBetween(isCrit ? 24 : 14, isCrit ? 54 : 34);
    const spark = scene.add
      .rectangle(x, y, isCrit ? 5 : 4, 2, i % 2 === 0 ? primary : 0xffffff)
      .setDepth(DEPTH.vfx + 1)
      .setRotation(ang);
    track(spark, {
      x: x + Math.cos(ang) * dist,
      y: y + Math.sin(ang) * dist,
      alpha: 0,
      scaleX: 0.2,
      duration: isCrit ? 240 : 165,
      ease: 'Cubic.Out',
    });
  }

  if (isCrit) {
    spawnShockwave(scene, track, x, y, 2.3, 0xffd166, 230, 10);
  }
}

export function spawnDustPuff(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  count = 4,
): void {
  for (let i = 0; i < count; i += 1) {
    const ox = Phaser.Math.Between(-8, 8);
    const oy = Phaser.Math.Between(-3, 4);
    const size = Phaser.Math.Between(3, 5);
    const puff = scene.add.rectangle(x + ox, y + oy, size, size, 0xcbd5e1, 0.55).setDepth(DEPTH.landmark + 1);
    track(puff, {
      x: x + ox + Phaser.Math.Between(-10, 10),
      y: y + oy - Phaser.Math.Between(6, 14),
      alpha: 0,
      scaleX: 1.5,
      scaleY: 1.5,
      duration: Phaser.Math.Between(200, 320),
      ease: 'Quad.Out',
    });
  }
}

export function spawnCrimsonLanceRings(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): void {
  for (let i = 1; i <= 3; i += 1) {
    const t = i / 4;
    const rx = Phaser.Math.Linear(x1, x2, t);
    const ry = Phaser.Math.Linear(y1, y2, t);
    spawnShockwave(scene, track, rx, ry, 2.4, i === 3 ? 0xffccd5 : 0xe63946, 280, 10);
  }
}

export function spawnSlashTipSparks(
  scene: Phaser.Scene,
  track: TrackTweenFn,
  x: number,
  y: number,
  angleRad: number,
  range: number,
  color: number,
  count: number,
): void {
  for (let i = 0; i < count; i += 1) {
    const ang = angleRad + Phaser.Math.FloatBetween(-0.85, 0.85);
    const r = range * Phaser.Math.FloatBetween(0.7, 0.96);
    const sx = x + Math.cos(ang) * r;
    const sy = y + Math.sin(ang) * r;
    const dot = scene.add.rectangle(sx, sy, 3, 2, i % 2 === 0 ? 0xffffff : color).setDepth(DEPTH.vfx).setRotation(ang);
    track(dot, {
      x: sx + Math.cos(ang) * Phaser.Math.FloatBetween(10, 24),
      y: sy + Math.sin(ang) * Phaser.Math.FloatBetween(10, 24),
      alpha: 0,
      duration: Phaser.Math.Between(140, 220),
      ease: 'Quad.Out',
    });
  }
}

interface AmbientDot {
  rect: Phaser.GameObjects.Rectangle;
  vx: number;
  vy: number;
  phase: number;
}

export class AmbientAtmosphere {
  private readonly dots: AmbientDot[] = [];
  private clock = 0;

  constructor(private readonly scene: Phaser.Scene) {
    const sw = scene.scale.width;
    const sh = scene.scale.height;
    for (let i = 0; i < 18; i += 1) {
      const size = i % 3 === 0 ? 3 : 2;
      const rect = scene.add
        .rectangle(Phaser.Math.Between(0, sw), Phaser.Math.Between(0, sh), size, size, 0x90e0ef, 0.4)
        .setScrollFactor(0)
        .setDepth(DEPTH.vfx - 2);
      this.dots.push({
        rect,
        vx: Phaser.Math.FloatBetween(-8, 10),
        vy: Phaser.Math.FloatBetween(-14, -5),
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  setPalette(colorA: number, colorB: number): void {
    this.dots.forEach((d, idx) => d.rect.setFillStyle(idx % 2 === 0 ? colorA : colorB, 0.45));
  }

  update(deltaMs: number): void {
    const dt = deltaMs / 1000;
    const sw = this.scene.scale.width;
    const sh = this.scene.scale.height;
    this.clock += dt * 2.5;
    for (const d of this.dots) {
      d.rect.x += d.vx * dt;
      d.rect.y += d.vy * dt;
      d.rect.alpha = 0.22 + (Math.sin(this.clock + d.phase) + 1) * 0.22;
      if (d.rect.y < -6) { d.rect.y = sh + 6; d.rect.x = Phaser.Math.Between(0, sw); }
      if (d.rect.x < -6) d.rect.x = sw + 6;
      if (d.rect.x > sw + 6) d.rect.x = -6;
    }
  }

  destroy(): void {
    for (const d of this.dots) d.rect.destroy();
    this.dots.length = 0;
  }
}
