import Phaser from 'phaser';
import { SHRINE_CONFIG, type ShrineKind } from '../config/arpgConfig';
import { DEPTH, type ZoneId } from '../config/constants';

interface TrailNode {
  x: number;
  y: number;
  life: number;
}

export class PlayerVisualFx {
  readonly shadow: Phaser.GameObjects.Ellipse;
  readonly auraGfx: Phaser.GameObjects.Graphics;
  readonly overlayGfx: Phaser.GameObjects.Graphics;
  private readonly trail: TrailNode[] = [];
  private stepDustTimerMs = 0;
  private trailTimerMs = 0;
  private clock = 0;

  constructor(private readonly scene: Phaser.Scene, parent: Phaser.GameObjects.Container) {
    this.shadow = scene.add.ellipse(0, 12, 18, 6, 0x050811, 0.55);
    this.auraGfx = scene.add.graphics();
    this.overlayGfx = scene.add.graphics();
    // Place shadow & ground aura underneath player sprite, overlay (block shield / stun stars) on top!
    parent.addAt(this.shadow, 0);
    parent.addAt(this.auraGfx, 1);
    parent.add(this.overlayGfx);
  }

  private getBiomeFootColor(zone: ZoneId, floor: number): number {
    if (zone === 'TOWN') return 0xcbd5e1;
    if (zone === 'BOSS_ARENA') return 0xfca5a5;
    const b = (floor - 1) % 3;
    return b === 0 ? 0x86efac : b === 1 ? 0x67e8f9 : 0xfdba74;
  }

  spawnFootstepDust(wx: number, wy: number, moveAngle: number, zone: ZoneId, floor: number, speedMult: number): void {
    const col = this.getBiomeFootColor(zone, floor);
    const count = speedMult >= 1.2 ? 3 : 2;
    for (let i = 0; i < count; i += 1) {
      const spread = moveAngle + Math.PI + Phaser.Math.FloatBetween(-0.65, 0.65);
      const px = wx + Phaser.Math.Between(-4, 4);
      const py = wy + 9 + Phaser.Math.Between(-2, 2);
      const sz = Phaser.Math.Between(2, 4);
      const dot = this.scene.add.rectangle(px, py, sz, sz, i === 0 ? col : 0xe2e8f0, 0.72).setDepth(DEPTH.landmark + 1);
      this.scene.tweens.add({
        targets: dot,
        x: px + Math.cos(spread) * Phaser.Math.FloatBetween(8, 16),
        y: py + Math.sin(spread) * Phaser.Math.FloatBetween(5, 11) - 4,
        scaleX: 1.5,
        scaleY: 1.5,
        alpha: 0,
        duration: 240,
        ease: 'Quad.Out',
        onComplete: () => dot.destroy(),
      });
    }
  }

  spawnAttackKickDust(wx: number, wy: number, aimAngle: number, color: number): void {
    const back = aimAngle + Math.PI;
    for (let i = 0; i < 4; i += 1) {
      const a = back + Phaser.Math.FloatBetween(-0.6, 0.6);
      const p = this.scene.add
        .rectangle(wx, wy + 10, 4, 3, i % 2 === 0 ? color : 0xe2e8f0, 0.85)
        .setDepth(DEPTH.vfx)
        .setRotation(a);
      this.scene.tweens.add({
        targets: p,
        x: wx + Math.cos(a) * Phaser.Math.FloatBetween(12, 24),
        y: wy + 10 + Math.sin(a) * Phaser.Math.FloatBetween(8, 15) - 3,
        alpha: 0,
        scaleX: 0.3,
        duration: 200,
        ease: 'Cubic.Out',
        onComplete: () => p.destroy(),
      });
    }
  }

  spawnHurtBurst(wx: number, wy: number, fromX: number, fromY: number): void {
    const away = Math.atan2(wy - fromY, wx - fromX);
    for (let i = 0; i < 9; i += 1) {
      const a = away + Phaser.Math.FloatBetween(-0.9, 0.9);
      const dist = Phaser.Math.FloatBetween(16, 42);
      const sp = this.scene.add
        .rectangle(wx, wy, i % 2 === 0 ? 5 : 3, 2.5, i % 3 === 0 ? 0xffffff : 0xff4d6d)
        .setDepth(DEPTH.vfx + 2)
        .setRotation(a)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.scene.tweens.add({
        targets: sp,
        x: wx + Math.cos(a) * dist,
        y: wy + Math.sin(a) * dist,
        alpha: 0,
        scaleX: 0.15,
        duration: 230,
        ease: 'Cubic.Out',
        onComplete: () => sp.destroy(),
      });
    }
  }

  spawnGuardBreakShards(wx: number, wy: number): void {
    for (let i = 0; i < 12; i += 1) {
      const a = (Math.PI * 2 * i) / 12 + Phaser.Math.FloatBetween(-0.2, 0.2);
      const dist = Phaser.Math.FloatBetween(24, 54);
      const shard = this.scene.add
        .polygon(wx, wy, [0, -4, 4, 0, 0, 4, -3, 1], i % 2 === 0 ? 0x38bdf8 : 0xe0fbfc)
        .setDepth(DEPTH.vfx + 2)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.scene.tweens.add({
        targets: shard,
        x: wx + Math.cos(a) * dist,
        y: wy + Math.sin(a) * dist,
        rotation: Phaser.Math.FloatBetween(-5, 5),
        alpha: 0,
        duration: 340,
        ease: 'Cubic.Out',
        onComplete: () => shard.destroy(),
      });
    }
  }

  update(
    dt: number,
    wx: number,
    wy: number,
    vx: number,
    vy: number,
    aimAngle: number,
    state: string,
    guardRatio: number,
    zone: ZoneId,
    floor: number,
    moveSpeedMult: number,
    activeShrine: ShrineKind | null,
  ): void {
    this.clock += dt * 0.008;
    const speed = Math.hypot(vx, vy);
    const moving = speed > 18;

    // 1. Dynamic ground shadow breathing / bounce
    const bounce = moving ? Math.abs(Math.sin(this.clock * 2.1)) : 0;
    this.shadow.setScale(state === 'DASH' ? 1.3 : 1 - bounce * 0.14, state === 'BLOCK' ? 1.2 : 1 - bounce * 0.1);

    // 2. Footstep dust synced to stride
    if (moving && (state === 'MOVE' || state === 'BLOCK')) {
      this.stepDustTimerMs -= dt * Math.max(1, moveSpeedMult);
      if (this.stepDustTimerMs <= 0) {
        this.stepDustTimerMs = state === 'BLOCK' ? 280 : 175;
        this.spawnFootstepDust(wx, wy, Math.atan2(vy, vx), zone, floor, moveSpeedMult);
      }
    } else {
      this.stepDustTimerMs = 40;
    }

    // 3. Flowing cape / sprint speed ribbon in local space
    this.auraGfx.clear();
    if (moving || state === 'DASH') {
      this.trailTimerMs -= dt;
      if (this.trailTimerMs <= 0) {
        this.trailTimerMs = state === 'DASH' ? 18 : 34;
        this.trail.unshift({ x: wx, y: wy + 4, life: state === 'DASH' ? 200 : 150 });
        if (this.trail.length > 6) this.trail.pop();
      }
    }
    for (let i = this.trail.length - 1; i >= 0; i -= 1) {
      this.trail[i].life -= dt;
      if (this.trail[i].life <= 0) this.trail.splice(i, 1);
    }
    if (this.trail.length >= 2) {
      const trailCol = activeShrine
        ? SHRINE_CONFIG[activeShrine].tint
        : state === 'DASH'
          ? 0x38bdf8
          : moveSpeedMult >= 1.22
            ? 0x2dd4bf
            : 0x334155;
      for (let i = 0; i < this.trail.length - 1; i += 1) {
        const a = this.trail[i];
        const b = this.trail[i + 1];
        const alpha = (a.life / 200) * (state === 'DASH' ? 0.65 : 0.35);
        this.auraGfx.lineStyle(Math.max(1.5, 6 - i), trailCol, alpha);
        this.auraGfx.lineBetween(a.x - wx, a.y - wy, b.x - wx, b.y - wy);
      }
    }

    // 4. Active Shrine rotating ground rune ring
    if (activeShrine) {
      const sc = SHRINE_CONFIG[activeShrine];
      const pulse = 1 + Math.sin(this.clock * 1.4) * 0.08;
      this.auraGfx.lineStyle(2, sc.tint, 0.72).strokeEllipse(0, 11, 30 * pulse, 13 * pulse);
      for (let i = 0; i < 4; i += 1) {
        const ang = this.clock * 0.9 + (Math.PI * i) / 2;
        this.auraGfx.fillStyle(0xffffff, 0.85).fillCircle(Math.cos(ang) * 15 * pulse, 11 + Math.sin(ang) * 6.5 * pulse, 1.8);
      }
    }

    // 5. Overhead / Front states: Block Energy Aegis, Parry Halo, Guard Break Dizzy Stars
    this.overlayGfx.clear();

    if (state === 'BLOCK') {
      const col = guardRatio < 0.25 ? 0xef4444 : guardRatio < 0.55 ? 0xfacc15 : 0x38bdf8;
      const core = guardRatio < 0.25 ? 0xfecaca : 0xe0fbfc;
      const flicker = guardRatio < 0.25 ? (Math.sin(this.clock * 5) > 0 ? 0.95 : 0.4) : 0.92;
      const r = 17;
      // Glowing curved energy shield facing cursor
      this.overlayGfx.lineStyle(6, col, 0.32 * flicker).beginPath().arc(0, 0, r, aimAngle - 0.95, aimAngle + 0.95, false).strokePath();
      this.overlayGfx.lineStyle(2.8, col, 0.92 * flicker).beginPath().arc(0, 0, r + 1, aimAngle - 0.9, aimAngle + 0.9, false).strokePath();
      this.overlayGfx.lineStyle(1.4, core, flicker).beginPath().arc(0, 0, r + 2.5, aimAngle - 0.72, aimAngle + 0.72, false).strokePath();
      // Small fracture lines when guard < 55%
      if (guardRatio < 0.55) {
        const fx = Math.cos(aimAngle) * (r + 1);
        const fy = Math.sin(aimAngle) * (r + 1);
        this.overlayGfx.lineStyle(1.4, 0xffffff, 0.85).lineBetween(fx - 3, fy - 3, fx + 2, fy + 1).lineBetween(fx + 2, fy + 1, fx - 1, fy + 4);
      }
    } else if (state === 'PARRY') {
      const pulse = 1 + Math.sin(this.clock * 4) * 0.1;
      this.overlayGfx.lineStyle(2.5, 0xfacc15, 0.95).strokeCircle(0, -1, 16 * pulse);
      this.overlayGfx.lineStyle(1.2, 0xffffff, 0.9).strokeCircle(0, -1, 19 * pulse);
    } else if (state === 'GUARD_BREAK') {
      // Orbiting golden stun stars above head!
      for (let i = 0; i < 3; i += 1) {
        const a = this.clock * 2.2 + (Math.PI * 2 * i) / 3;
        const sx = Math.cos(a) * 11;
        const sy = -18 + Math.sin(a) * 3.5;
        this.overlayGfx.fillStyle(0xfacc15, 1).fillCircle(sx, sy, 2.2);
        this.overlayGfx.fillStyle(0xffffff, 0.9).fillCircle(sx, sy, 1);
      }
    }
  }

  destroy(): void {
    this.shadow.destroy();
    this.auraGfx.destroy();
    this.overlayGfx.destroy();
  }
}
