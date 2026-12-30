import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE } from '../config/balance';
import { DEPTH } from '../config/constants';
import { EventBus } from '../core/EventBus';
import { t } from '../core/I18n';
import type { Player } from '../entities/Player';

export class TeleportChannel {
  private active = false;
  private elapsedMs = 0;
  private startX = 0;
  private startY = 0;
  private startHp = 0;
  private readonly g: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, private readonly onComplete: () => void) {
    this.g = scene.add.graphics().setDepth(DEPTH.vfx + 2).setVisible(false);
  }

  get isActive(): boolean { return this.active; }
  get ratio(): number { return this.active ? Math.min(1, this.elapsedMs / BALANCE.teleport.channelMs) : 0; }

  start(player: Player): void {
    if (this.active || player.isDead) return;
    this.active = true;
    this.elapsedMs = 0;
    this.startX = player.hitboxCenterX;
    this.startY = player.hitboxCenterY;
    this.startHp = player.currentHp;
    this.g.setVisible(true);
    AudioManager.playSonicLeapWindup();
    EventBus.emit('ui:toast', { message: t('toast.tp_channel'), color: '#4cc9f0' });
  }

  cancel(notify = true): void {
    if (!this.active) return;
    this.active = false;
    this.elapsedMs = 0;
    this.g.clear().setVisible(false);
    if (notify) EventBus.emit('ui:toast', { message: t('toast.tp_cancel'), color: '#f87171' });
  }

  update(deltaMs: number, player: Player): void {
    if (!this.active) return;
    const moved = Math.hypot(player.hitboxCenterX - this.startX, player.hitboxCenterY - this.startY);
    if (player.isDead || moved > BALANCE.teleport.moveCancelPx || player.currentHp < this.startHp) {
      this.cancel(true);
      return;
    }

    this.elapsedMs += deltaMs;
    const r = this.ratio;

    const cx = player.hitboxCenterX;
    const cy = player.hitboxCenterY;
    const rot = this.elapsedMs * 0.008;
    const g = this.g;
    g.clear();
    g.lineStyle(2, 0x38bdf8, 0.9).strokeCircle(cx, cy, 20);
    g.lineStyle(2.5, 0xe0fbfc, 1).beginPath().arc(cx, cy, 20, rot, rot + Math.PI * 2 * r, false).strokePath();
    g.fillStyle(0x0b1020, 0.9).fillRect(cx - 20, cy + 20, 40, 5);
    g.fillStyle(0x4cc9f0, 1).fillRect(cx - 19, cy + 21, Math.round(38 * r), 3);

    if (this.elapsedMs >= BALANCE.teleport.channelMs) {
      this.active = false;
      this.g.clear().setVisible(false);
      AudioManager.playPortalEnter();
      this.onComplete();
    }
  }

  destroy(): void {
    this.g.destroy();
  }
}
