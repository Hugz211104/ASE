import type Phaser from 'phaser';

export class EntityAnimator {
  private bobClock = 0;
  private flashRemainingMs = 0;
  private baseTint?: number;

  constructor(
    private readonly sprite: Phaser.GameObjects.Sprite,
    private readonly baseScale = 1,
  ) {}

  setBaseTint(tint?: number): void {
    this.baseTint = tint;
    if (this.flashRemainingMs <= 0) {
      this.applyRestingTint();
    }
  }

  triggerFlash(durationMs = 80): void {
    this.flashRemainingMs = durationMs;
    this.sprite.setTintFill(0xffffff);
  }

  tickFlash(deltaMs: number): void {
    if (this.flashRemainingMs <= 0) return;
    this.flashRemainingMs = Math.max(0, this.flashRemainingMs - deltaMs);
    if (this.flashRemainingMs === 0) {
      this.applyRestingTint();
    }
  }

  private applyRestingTint(): void {
    if (this.baseTint !== undefined) {
      this.sprite.setTint(this.baseTint);
    } else {
      this.sprite.clearTint();
    }
  }

  updateLocomotion(deltaMs: number, moving: boolean, tiltDeg = 0): void {
    if (moving) {
      this.bobClock += deltaMs * 0.015;
      const wave = Math.sin(this.bobClock);
      this.sprite.y = -Math.abs(wave) * 2.4;
      this.sprite.scaleY = this.baseScale * (1 + wave * 0.05);
      this.sprite.scaleX = this.baseScale * (1 - wave * 0.03);
    } else {
      this.bobClock = 0;
      this.sprite.y *= 0.72;
      this.sprite.scaleX = this.baseScale;
      this.sprite.scaleY = this.baseScale;
    }
    this.sprite.angle += (tiltDeg - this.sprite.angle) * 0.35;
  }

  setActionPose(tiltDeg: number, scaleMult = 1): void {
    this.sprite.angle = tiltDeg;
    this.sprite.scaleX = this.baseScale * scaleMult;
    this.sprite.scaleY = this.baseScale * scaleMult;
    this.sprite.y = 0;
  }

  reset(): void {
    this.bobClock = 0;
    this.flashRemainingMs = 0;
    this.baseTint = undefined;
    this.sprite.clearTint();
    this.sprite.setAngle(0);
    this.sprite.setPosition(0, 0);
    this.sprite.setScale(this.baseScale);
  }
}
