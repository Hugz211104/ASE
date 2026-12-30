import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { DEPTH } from '../config/constants';
import { UI_FONT } from '../ui/UiHelpers';
import {
  spawnCrimsonLanceRings,
  spawnDustPuff,
  spawnHitImpact,
  spawnShockwave,
  spawnSlashTipSparks,
} from './VfxEffects';

export class VfxManager {
  private hitstopRemainingMs = 0;
  private readonly activeObjects = new Set<Phaser.GameObjects.GameObject>();

  constructor(private readonly scene: Phaser.Scene) {}

  triggerHitstop(durationMs: number = BALANCE.vfx.hitstopMs): void {
    this.hitstopRemainingMs = Math.max(this.hitstopRemainingMs, durationMs);
  }

  consumeHitstop(deltaMs: number): boolean {
    if (this.hitstopRemainingMs <= 0) return false;
    this.hitstopRemainingMs = Math.max(0, this.hitstopRemainingMs - deltaMs);
    return true;
  }

  shakeCamera(durationMs: number, intensity: number): void {
    this.scene.cameras.main.shake(durationMs, intensity);
  }

  spawnHitImpact(x: number, y: number, angleRad: number, isCrit: boolean, isSkill: boolean): void {
    spawnHitImpact(this.scene, (o, p) => this.trackAndTween(o, p), x, y, angleRad, isCrit, isSkill);
  }

  spawnDustPuff(x: number, y: number, count = 4): void {
    spawnDustPuff(this.scene, (o, p) => this.trackAndTween(o, p), x, y, count);
  }

  spawnShockwave(x: number, y: number, endScale: number, color: number, durationMs = 260, baseRadius = 14): void {
    spawnShockwave(this.scene, (o, p) => this.trackAndTween(o, p), x, y, endScale, color, durationMs, baseRadius);
  }

  spawnSlashArc(
    x: number,
    y: number,
    angleRad: number,
    range: number,
    arcDeg: number,
    flip: boolean,
    isSkill = false,
    customColor?: number,
    glowTier = 0,
  ): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx).setPosition(x, y).setRotation(angleRad);
    if (flip) g.setScale(1, -1);
    const halfRad = Phaser.Math.DegToRad(arcDeg / 2);
    const outerColor = customColor ?? (isSkill ? 0x00b4d8 : BALANCE.colors.slashCyan);

    // 3-layer luminous blade arc: soft bloom + main color crescent + white-hot edge
    g.lineStyle(isSkill ? 16 : 11, outerColor, 0.28).beginPath().arc(0, 0, range * 0.74, -halfRad, halfRad, false).strokePath();
    g.lineStyle(isSkill ? 10 : 7, outerColor, 0.82).beginPath().arc(0, 0, range * 0.8, -halfRad, halfRad, false).strokePath();
    g.lineStyle(isSkill ? 4 : 3, BALANCE.colors.slashCore, 1).beginPath().arc(0, 0, range * 0.9, -halfRad * 0.92, halfRad * 0.92, false).strokePath();

    this.trackAndTween(g, {
      alpha: 0,
      scaleX: isSkill ? 1.2 : 1.13,
      scaleY: flip ? -1.14 : 1.14,
      duration: isSkill ? 190 : 135,
      ease: 'Cubic.Out',
    });

    const sparkCount = isSkill ? 6 : glowTier >= 2 ? 6 : glowTier >= 1 ? 4 : 2;
    spawnSlashTipSparks(this.scene, (o, p) => this.trackAndTween(o, p), x, y, angleRad, range, outerColor, sparkCount);
  }

  spawnAfterimage(x: number, y: number, textureKey: string, flipX: boolean, tint: number = BALANCE.colors.slashCyan): void {
    const ghost = this.scene.add.image(x, y, textureKey).setDepth(DEPTH.entity - 1).setFlipX(flipX).setTintFill(tint).setAlpha(0.58);
    this.trackAndTween(ghost, { alpha: 0, duration: 190, ease: 'Quad.Out' });
  }

  spawnSonicLeapAura(x: number, y: number, color: number = BALANCE.colors.slashCyan): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx).setPosition(x, y);
    g.lineStyle(3, color, 0.95).strokeCircle(0, 0, 12);
    g.lineStyle(1.5, BALANCE.colors.slashCore, 0.9).strokeCircle(0, 0, 20);
    this.trackAndTween(g, { scaleX: 2.0, scaleY: 2.0, alpha: 0, duration: BALANCE.swordSkill.windupMs + 70, ease: 'Cubic.Out' });
  }

  spawnSonicLeapTrail(x1: number, y1: number, x2: number, y2: number): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx);
    g.lineStyle(16, BALANCE.colors.slashCyan, 0.45).lineBetween(x1, y1, x2, y2);
    g.lineStyle(6, BALANCE.colors.slashCore, 0.98).lineBetween(x1, y1, x2, y2);
    this.trackAndTween(g, { alpha: 0, duration: 280, ease: 'Quad.Out' });
    this.spawnShockwave(x2, y2, 2.3, BALANCE.colors.slashCyan, 240, 12);
  }

  spawnParryRing(x: number, y: number, durationMs: number): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx).setPosition(x, y);
    g.lineStyle(2.5, 0xf4c542, 0.95).strokeCircle(0, 0, 17);
    g.lineStyle(1, 0xfff3b0, 0.88).strokeCircle(0, 0, 21);
    this.trackAndTween(g, { scaleX: 1.18, scaleY: 1.18, alpha: 0.15, duration: durationMs, ease: 'Quad.Out' });
  }

  spawnParryBurst(x: number, y: number): void {
    this.spawnShockwave(x, y, 3.1, 0xf4c542, 280, 14);
    this.spawnShockwave(x, y, 2.1, 0xffffff, 180, 10);
    this.spawnDeflectSparks(x, y, 10);
  }

  spawnBlockFlash(x: number, y: number, angleRad: number): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx).setPosition(x, y).setRotation(angleRad);
    g.lineStyle(5, 0x38bdf8, 0.55).beginPath().arc(0, 0, 18, -1.05, 1.05, false).strokePath();
    g.lineStyle(3, 0xe0fbfc, 0.98).beginPath().arc(0, 0, 19, -0.9, 0.9, false).strokePath();
    this.trackAndTween(g, { scaleX: 1.28, scaleY: 1.28, alpha: 0, duration: 160, ease: 'Quad.Out' });
  }

  spawnCrimsonBeam(x1: number, y1: number, x2: number, y2: number): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx);
    g.lineStyle(22, 0xe63946, 0.48).lineBetween(x1, y1, x2, y2);
    g.lineStyle(10, 0xff4d6d, 0.85).lineBetween(x1, y1, x2, y2);
    g.lineStyle(4, 0xffffff, 1).lineBetween(x1, y1, x2, y2);
    this.trackAndTween(g, { alpha: 0, duration: 380, ease: 'Cubic.Out' });
    spawnCrimsonLanceRings(this.scene, (o, p) => this.trackAndTween(o, p), x1, y1, x2, y2);
  }

  spawnCrossSlash(x: number, y: number, angleRad: number, size: number): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx).setPosition(x, y).setRotation(angleRad);
    const r = size * 0.68;
    g.lineStyle(14, 0x2ec4b6, 0.5).lineBetween(-r, -r, r, r);
    g.lineStyle(14, 0x4cc9f0, 0.5).lineBetween(-r, r, r, -r);
    g.lineStyle(4, 0xffffff, 1).lineBetween(-r, -r, r, r).lineBetween(-r, r, r, -r);
    this.trackAndTween(g, { scaleX: 1.4, scaleY: 1.4, alpha: 0, duration: 340, ease: 'Cubic.Out' });
    this.spawnShockwave(x, y, 3.4, 0x4cc9f0, 320, 14);
  }

  spawnSquareEdge(cx: number, cy: number, angleRad: number, size: number, edgeIndex: number): void {
    const h = size / 2;
    const localPts: ReadonlyArray<[number, number]> = [[-h, -h], [h, -h], [h, h], [-h, h]];
    const [ax, ay] = localPts[edgeIndex % 4];
    const [bx, by] = localPts[(edgeIndex + 1) % 4];
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);
    const x1 = cx + ax * cos - ay * sin;
    const y1 = cy + ax * sin + ay * cos;
    const x2 = cx + bx * cos - by * sin;
    const y2 = cy + bx * sin + by * cos;

    const g = this.scene.add.graphics().setDepth(DEPTH.vfx);
    g.lineStyle(11, 0x2ec4b6, 0.55).lineBetween(x1, y1, x2, y2);
    g.lineStyle(3.5, 0xe0fbfc, 1).lineBetween(x1, y1, x2, y2);
    g.fillStyle(0xffffff, 0.95).fillCircle(x2, y2, 3.5);
    this.trackAndTween(g, { alpha: 0, duration: 300, ease: 'Cubic.Out' });
    if (edgeIndex === 3) this.spawnShockwave(cx, cy, 2.5, 0x2ec4b6, 280, 14);
  }

  spawnDeflectSparks(x: number, y: number, count = 6): void {
    for (let i = 0; i < count; i += 1) {
      const angle = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.25, 0.25);
      const speed = Phaser.Math.FloatBetween(22, 48);
      const spark = this.scene.add.rectangle(x, y, 4, 2, i % 2 === 0 ? 0xf4c542 : BALANCE.colors.slashCore).setDepth(DEPTH.vfx).setRotation(angle);
      this.trackAndTween(spark, { x: x + Math.cos(angle) * speed, y: y + Math.sin(angle) * speed, alpha: 0, scaleX: 0.2, duration: 190, ease: 'Quad.Out' });
    }
  }

  spawnShatter(x: number, y: number, customCount?: number): void {
    const palette = BALANCE.colors.shatterShards;
    const count = customCount ?? Phaser.Math.Between(BALANCE.vfx.shatterMinShards, BALANCE.vfx.shatterMaxShards);
    const big = count >= 24;
    if (big) this.spawnShockwave(x, y, 4.8, BALANCE.colors.slashCore, 520, 14);
    for (let i = 0; i < count; i += 1) {
      const size = big ? Phaser.Math.Between(4, 8) : Phaser.Math.Between(3, 6);
      const shard = this.scene.add.polygon(x, y, [0, -size, size * 0.85, size * 0.25, -size * 0.65, size * 0.8], palette[i % palette.length]).setDepth(DEPTH.vfx);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = big ? Phaser.Math.FloatBetween(38, 124) : Phaser.Math.FloatBetween(24, 66);
      shard.setRotation(Phaser.Math.FloatBetween(0, Math.PI * 2));
      this.trackAndTween(shard, {
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        rotation: shard.rotation + Phaser.Math.FloatBetween(-5, 5),
        scaleX: 0.15,
        scaleY: 0.15,
        alpha: 0,
        duration: big ? Phaser.Math.Between(480, 820) : Phaser.Math.Between(320, 520),
        ease: 'Cubic.Out',
      });
    }
  }

  spawnDamagePopup(x: number, y: number, amount: number, color = '#ffffff', fontSize = '11px', isCrit = false): void {
    const label = this.scene.add
      .text(x + Phaser.Math.Between(-6, 6), y - 16, isCrit ? `${Math.round(amount)}!` : `${Math.round(amount)}`, {
        fontFamily: UI_FONT,
        fontSize,
        fontStyle: 'bold',
        color,
        stroke: '#060a14',
        strokeThickness: 3,
        padding: { top: 2, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setScale(isCrit ? 1.35 : 1.08)
      .setDepth(DEPTH.popup);
    this.trackAndTween(label, { y: y - (isCrit ? 40 : 32), scaleX: 1, scaleY: 1, alpha: 0, duration: isCrit ? 620 : 500, ease: 'Cubic.Out' });
  }

  spawnHealParticles(x: number, y: number): void {
    for (let i = 0; i < 8; i += 1) {
      const px = x + Phaser.Math.Between(-12, 12);
      const py = y + Phaser.Math.Between(-6, 8);
      const dot = this.scene.add.rectangle(px, py, 3, 3, i % 2 === 0 ? 0x52b788 : 0xb7e4c7).setDepth(DEPTH.vfx);
      this.trackAndTween(dot, { y: py - Phaser.Math.Between(18, 30), alpha: 0, duration: 520, ease: 'Quad.Out' });
    }
  }

  spawnTextPopup(x: number, y: number, text: string, color = '#f4c542'): void {
    const label = this.scene.add
      .text(x, y, text, {
        fontFamily: UI_FONT,
        fontSize: '10px',
        fontStyle: 'bold',
        color,
        stroke: '#060a14',
        strokeThickness: 3,
        padding: { top: 2, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(DEPTH.popup);
    this.trackAndTween(label, { y: y - 22, alpha: 0, duration: 560, ease: 'Cubic.Out' });
  }

  spawnGroundTelegraph(x: number, y: number, radius: number, durationMs: number, color: number = BALANCE.colors.telegraphRed): Phaser.GameObjects.Graphics {
    const g = this.scene.add.graphics().setDepth(DEPTH.telegraph).setPosition(x, y);
    g.fillStyle(color, 0.24).fillCircle(0, 0, radius);
    g.lineStyle(1.8, color, 0.95).strokeCircle(0, 0, radius);
    this.trackAndTween(g, { alpha: 0.9, scaleX: 1.05, scaleY: 1.05, duration: durationMs, ease: 'Linear' });
    return g;
  }

  spawnSectorTelegraph(x: number, y: number, angleRad: number, radius: number, arcDeg: number, durationMs: number, color: number = BALANCE.colors.telegraphRed): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.telegraph).setPosition(x, y);
    const half = Phaser.Math.DegToRad(arcDeg / 2);
    g.fillStyle(color, 0.26).slice(0, 0, radius, angleRad - half, angleRad + half, false).fillPath();
    g.lineStyle(1.8, color, 0.95).slice(0, 0, radius, angleRad - half, angleRad + half, false).strokePath();
    this.trackAndTween(g, { alpha: 0.92, duration: durationMs, ease: 'Linear' });
  }

  spawnLineTelegraph(x1: number, y1: number, x2: number, y2: number, width: number, durationMs: number, color: number = BALANCE.colors.telegraphRed): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.telegraph);
    g.lineStyle(width, color, 0.28).lineBetween(x1, y1, x2, y2);
    g.lineStyle(2, color, 0.95).lineBetween(x1, y1, x2, y2);
    this.trackAndTween(g, { alpha: 0.92, duration: durationMs, ease: 'Linear' });
  }

  private trackAndTween(obj: Phaser.GameObjects.GameObject, props: Record<string, number | string>): void {
    this.activeObjects.add(obj);
    this.scene.tweens.add({
      targets: obj,
      ...props,
      onComplete: () => {
        this.activeObjects.delete(obj);
        if (obj.active) obj.destroy();
      },
    });
  }

  destroy(): void {
    this.hitstopRemainingMs = 0;
    for (const obj of this.activeObjects) {
      this.scene.tweens.killTweensOf(obj);
      if (obj.active) obj.destroy();
    }
    this.activeObjects.clear();
  }
}
