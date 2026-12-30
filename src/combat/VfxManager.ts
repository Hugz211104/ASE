import Phaser from 'phaser';
import { BALANCE } from '../config/balance';
import { DEPTH } from '../config/constants';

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

  spawnSlashArc(
    x: number,
    y: number,
    angleRad: number,
    range: number,
    arcDeg: number,
    flip: boolean,
    isSkill = false,
    customColor?: number,
  ): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx).setPosition(x, y).setRotation(angleRad);
    if (flip) g.setScale(1, -1);
    const halfRad = Phaser.Math.DegToRad(arcDeg / 2);
    const outerColor = customColor ?? (isSkill ? 0x00b4d8 : BALANCE.colors.slashCyan);

    g.lineStyle(isSkill ? 11 : 8, outerColor, 0.72).beginPath().arc(0, 0, range * 0.78, -halfRad, halfRad, false).strokePath();
    g.lineStyle(isSkill ? 4 : 3, BALANCE.colors.slashCore, 0.96).beginPath().arc(0, 0, range * 0.88, -halfRad * 0.92, halfRad * 0.92, false).strokePath();

    this.trackAndTween(g, { alpha: 0, scaleX: isSkill ? 1.18 : 1.12, scaleY: flip ? -1.12 : 1.12, duration: isSkill ? 180 : 125, ease: 'Cubic.Out' });
  }

  spawnAfterimage(x: number, y: number, textureKey: string, flipX: boolean, tint: number = BALANCE.colors.slashCyan): void {
    const ghost = this.scene.add.image(x, y, textureKey).setDepth(DEPTH.entity - 1).setFlipX(flipX).setTintFill(tint).setAlpha(0.55);
    this.trackAndTween(ghost, { alpha: 0, duration: 180, ease: 'Quad.Out' });
  }

  spawnSonicLeapAura(x: number, y: number, color: number = BALANCE.colors.slashCyan): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx).setPosition(x, y);
    g.lineStyle(3, color, 0.95).strokeCircle(0, 0, 12);
    g.lineStyle(1.5, BALANCE.colors.slashCore, 0.9).strokeCircle(0, 0, 20);
    this.trackAndTween(g, { scaleX: 1.9, scaleY: 1.9, alpha: 0, duration: BALANCE.swordSkill.windupMs + 60, ease: 'Cubic.Out' });
  }

  spawnSonicLeapTrail(x1: number, y1: number, x2: number, y2: number): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx);
    g.lineStyle(14, BALANCE.colors.slashCyan, 0.55).lineBetween(x1, y1, x2, y2);
    g.lineStyle(5, BALANCE.colors.slashCore, 0.95).lineBetween(x1, y1, x2, y2);
    this.trackAndTween(g, { alpha: 0, duration: 260, ease: 'Quad.Out' });
  }

  spawnParryRing(x: number, y: number, durationMs: number): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx).setPosition(x, y);
    g.lineStyle(2.5, 0xf4c542, 0.92).strokeCircle(0, 0, 17);
    g.lineStyle(1, 0xfff3b0, 0.85).strokeCircle(0, 0, 21);
    this.trackAndTween(g, { scaleX: 1.15, scaleY: 1.15, alpha: 0.15, duration: durationMs, ease: 'Quad.Out' });
  }

  spawnParryBurst(x: number, y: number): void {
    const ring = this.scene.add.graphics().setDepth(DEPTH.vfx).setPosition(x, y);
    ring.lineStyle(4, 0xfff3b0, 1).strokeCircle(0, 0, 14);
    this.trackAndTween(ring, { scaleX: 2.8, scaleY: 2.8, alpha: 0, duration: 260, ease: 'Cubic.Out' });
    this.spawnDeflectSparks(x, y);
  }

  spawnBlockFlash(x: number, y: number, angleRad: number): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx).setPosition(x, y).setRotation(angleRad);
    g.lineStyle(4, 0x7dd3fc, 0.95).beginPath().arc(0, 0, 18, -0.95, 0.95, false).strokePath();
    this.trackAndTween(g, { scaleX: 1.25, scaleY: 1.25, alpha: 0, duration: 140, ease: 'Quad.Out' });
  }

  spawnCrimsonBeam(x1: number, y1: number, x2: number, y2: number): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx);
    g.lineStyle(18, 0xe63946, 0.65).lineBetween(x1, y1, x2, y2);
    g.lineStyle(6, 0xffccd5, 0.98).lineBetween(x1, y1, x2, y2);
    this.trackAndTween(g, { alpha: 0, duration: 360, ease: 'Cubic.Out' });
  }

  spawnCrossSlash(x: number, y: number, angleRad: number, size: number): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.vfx).setPosition(x, y).setRotation(angleRad);
    const r = size * 0.65;
    g.lineStyle(10, 0x2ec4b6, 0.8).lineBetween(-r, -r, r, r);
    g.lineStyle(10, 0x4cc9f0, 0.8).lineBetween(-r, r, r, -r);
    g.lineStyle(3.5, 0xffffff, 1).lineBetween(-r, -r, r, r).lineBetween(-r, r, r, -r);
    this.trackAndTween(g, { scaleX: 1.35, scaleY: 1.35, alpha: 0, duration: 320, ease: 'Cubic.Out' });
  }

  spawnSquareEdge(cx: number, cy: number, angleRad: number, size: number, edgeIndex: number): void {
    const h = size / 2;
    const localPts: ReadonlyArray<[number, number]> = [
      [-h, -h],
      [h, -h],
      [h, h],
      [-h, h],
    ];
    const [ax, ay] = localPts[edgeIndex % 4];
    const [bx, by] = localPts[(edgeIndex + 1) % 4];
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);
    const x1 = cx + ax * cos - ay * sin;
    const y1 = cy + ax * sin + ay * cos;
    const x2 = cx + bx * cos - by * sin;
    const y2 = cy + bx * sin + by * cos;

    const g = this.scene.add.graphics().setDepth(DEPTH.vfx);
    g.lineStyle(9, 0x2ec4b6, 0.72).lineBetween(x1, y1, x2, y2);
    g.lineStyle(3, 0xe0fbfc, 0.98).lineBetween(x1, y1, x2, y2);
    this.trackAndTween(g, { alpha: 0, duration: 280, ease: 'Cubic.Out' });
  }

  spawnDeflectSparks(x: number, y: number): void {
    for (let i = 0; i < 6; i += 1) {
      const angle = (Math.PI * 2 * i) / 6 + Phaser.Math.FloatBetween(-0.25, 0.25);
      const speed = Phaser.Math.FloatBetween(20, 44);
      const spark = this.scene.add.rectangle(x, y, 4, 2, i % 2 === 0 ? 0xf4c542 : BALANCE.colors.slashCore).setDepth(DEPTH.vfx).setRotation(angle);
      this.trackAndTween(spark, { x: x + Math.cos(angle) * speed, y: y + Math.sin(angle) * speed, alpha: 0, scaleX: 0.2, duration: 180, ease: 'Quad.Out' });
    }
  }

  spawnShatter(x: number, y: number, customCount?: number): void {
    const palette = BALANCE.colors.shatterShards;
    const count = customCount ?? Phaser.Math.Between(BALANCE.vfx.shatterMinShards, BALANCE.vfx.shatterMaxShards);
    const big = count >= 24;
    if (big) {
      const ring = this.scene.add.graphics().setDepth(DEPTH.vfx).setPosition(x, y);
      ring.lineStyle(4, BALANCE.colors.slashCore, 0.95).strokeCircle(0, 0, 14);
      this.trackAndTween(ring, { scaleX: 4.6, scaleY: 4.6, alpha: 0, duration: 520, ease: 'Cubic.Out' });
    }
    for (let i = 0; i < count; i += 1) {
      const size = big ? Phaser.Math.Between(4, 8) : Phaser.Math.Between(3, 6);
      const shard = this.scene.add.polygon(x, y, [0, -size, size * 0.85, size * 0.25, -size * 0.65, size * 0.8], palette[i % palette.length]).setDepth(DEPTH.vfx);
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const dist = big ? Phaser.Math.FloatBetween(36, 118) : Phaser.Math.FloatBetween(24, 62);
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

  spawnDamagePopup(x: number, y: number, amount: number, color = '#ffffff', fontSize = '10px'): void {
    const label = this.scene.add
      .text(x + Phaser.Math.Between(-6, 6), y - 16, `${Math.round(amount)}`, {
        fontFamily: 'monospace',
        fontSize,
        fontStyle: 'bold',
        color,
        stroke: '#0b0d14',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.popup);
    this.trackAndTween(label, { y: y - 34, alpha: 0, duration: 480, ease: 'Cubic.Out' });
  }

  spawnHealParticles(x: number, y: number): void {
    for (let i = 0; i < 8; i += 1) {
      const px = x + Phaser.Math.Between(-12, 12);
      const py = y + Phaser.Math.Between(-6, 8);
      const dot = this.scene.add.rectangle(px, py, 3, 3, i % 2 === 0 ? 0x52b788 : 0xb7e4c7).setDepth(DEPTH.vfx);
      this.trackAndTween(dot, { y: py - Phaser.Math.Between(18, 30), alpha: 0, duration: 520, ease: 'Quad.Out' });
    }
  }

  spawnCounterNova(x: number, y: number, radius: number): void {
    const ring = this.scene.add.graphics().setDepth(DEPTH.vfx).setPosition(x, y);
    ring.fillStyle(0xf4c542, 0.16).fillCircle(0, 0, radius);
    ring.lineStyle(3, 0xfff3b0, 0.95).strokeCircle(0, 0, radius);
    this.trackAndTween(ring, { scaleX: 1.15, scaleY: 1.15, alpha: 0, duration: 280, ease: 'Cubic.Out' });
  }

  spawnTextPopup(x: number, y: number, text: string, color = '#f4c542'): void {
    const label = this.scene.add
      .text(x, y, text, { fontFamily: 'monospace', fontSize: '10px', fontStyle: 'bold', color, stroke: '#0b0d14', strokeThickness: 2 })
      .setOrigin(0.5)
      .setDepth(DEPTH.popup);
    this.trackAndTween(label, { y: y - 20, alpha: 0, duration: 480, ease: 'Cubic.Out' });
  }

  spawnGroundTelegraph(x: number, y: number, radius: number, durationMs: number, color: number = BALANCE.colors.telegraphRed): Phaser.GameObjects.Graphics {
    const g = this.scene.add.graphics().setDepth(DEPTH.telegraph).setPosition(x, y);
    g.fillStyle(color, 0.22).fillCircle(0, 0, radius);
    g.lineStyle(1.5, color, 0.9).strokeCircle(0, 0, radius);
    this.trackAndTween(g, { alpha: 0.85, scaleX: 1.05, scaleY: 1.05, duration: durationMs, ease: 'Linear' });
    return g;
  }

  spawnSectorTelegraph(x: number, y: number, angleRad: number, radius: number, arcDeg: number, durationMs: number, color: number = BALANCE.colors.telegraphRed): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.telegraph).setPosition(x, y);
    const half = Phaser.Math.DegToRad(arcDeg / 2);
    g.fillStyle(color, 0.24).slice(0, 0, radius, angleRad - half, angleRad + half, false).fillPath();
    g.lineStyle(1.5, color, 0.92).slice(0, 0, radius, angleRad - half, angleRad + half, false).strokePath();
    this.trackAndTween(g, { alpha: 0.9, duration: durationMs, ease: 'Linear' });
  }

  spawnLineTelegraph(x1: number, y1: number, x2: number, y2: number, width: number, durationMs: number, color: number = BALANCE.colors.telegraphRed): void {
    const g = this.scene.add.graphics().setDepth(DEPTH.telegraph);
    g.lineStyle(width, color, 0.26).lineBetween(x1, y1, x2, y2);
    g.lineStyle(2, color, 0.9).lineBetween(x1, y1, x2, y2);
    this.trackAndTween(g, { alpha: 0.9, duration: durationMs, ease: 'Linear' });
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
