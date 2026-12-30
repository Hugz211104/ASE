import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import type { BossStatsPayload } from '../core/EventBus';

export class BossHud {
  private readonly bossGraphics: Phaser.GameObjects.Graphics;
  private readonly bossNameText: Phaser.GameObjects.Text;
  private readonly bossLayerText: Phaser.GameObjects.Text;
  private readonly clearBanner: Phaser.GameObjects.Container;
  private readonly clearTitleText: Phaser.GameObjects.Text;
  private readonly clearSubText: Phaser.GameObjects.Text;
  private bannerTween?: Phaser.Tweens.Tween;

  constructor(private readonly scene: Phaser.Scene) {
    this.bossGraphics = scene.add.graphics().setScrollFactor(0);

    this.bossNameText = scene.add
      .text(GAME_WIDTH / 2, 11, '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#f8fafc',
        stroke: '#0b0d14',
        strokeThickness: 2,
      })
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setVisible(false);

    this.bossLayerText = scene.add
      .text(GAME_WIDTH / 2 + 116, 24, '', {
        fontFamily: 'monospace',
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#f4c542',
      })
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setVisible(false);

    const bg = scene.add
      .rectangle(0, 0, 340, 56, 0x0d121f, 0.9)
      .setStrokeStyle(2, 0x4cc9f0, 0.95);
    this.clearTitleText = scene.add
      .text(0, -10, 'CONGRATULATIONS', {
        fontFamily: 'monospace',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#f8fafc',
      })
      .setOrigin(0.5);
    this.clearSubText = scene.add
      .text(0, 14, 'FLOOR CLEARED', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#4cc9f0',
      })
      .setOrigin(0.5);

    this.clearBanner = scene.add
      .container(GAME_WIDTH / 2, GAME_HEIGHT * 0.34, [bg, this.clearTitleText, this.clearSubText])
      .setScrollFactor(0)
      .setAlpha(0)
      .setDepth(50);
  }

  drawBossHud(boss: BossStatsPayload): void {
    const g = this.bossGraphics;
    g.clear();
    if (!boss.visible) {
      this.bossNameText.setVisible(false);
      this.bossLayerText.setVisible(false);
      return;
    }

    const bw = 236;
    const bh = 10;
    const bx = (GAME_WIDTH - bw) / 2;
    const by = 24;
    const hpPct = Math.max(0, Math.min(1, boss.hp / Math.max(1, boss.maxHp)));

    g.fillStyle(0x0b1020, 0.88);
    g.fillRect(bx - 5, 8, bw + 10, 32);
    g.lineStyle(1.5, boss.phase2 ? 0xff2a54 : 0xf4c542, 0.9);
    g.strokeRect(bx - 5, 8, bw + 10, 32);

    g.fillStyle(0x1f2937, 1);
    g.fillRect(bx, by, bw, bh);
    if (hpPct > 0.5) {
      g.fillStyle(0xf4c542, 1);
      g.fillRect(bx, by, bw, bh);
      const topPct = (hpPct - 0.5) * 2;
      g.fillStyle(0x2ec4b6, 1);
      g.fillRect(bx, by, Math.round(bw * topPct), bh);
      this.bossLayerText.setText('x2').setColor('#2ec4b6');
    } else {
      g.fillStyle(hpPct <= 0.25 ? 0xe63946 : 0xf4c542, 1);
      g.fillRect(bx, by, Math.round(bw * (hpPct * 2)), bh);
      this.bossLayerText.setText('x1').setColor('#ff4d6d');
    }

    const suffix = boss.phase2 ? ' [PHASE 2]' : '';
    this.bossNameText
      .setText(`${boss.name}${suffix}`)
      .setColor(boss.phase2 ? '#ff8fa3' : '#f8fafc')
      .setVisible(true);
    this.bossLayerText.setVisible(true);
  }

  showFloorCleared(floor: number): void {
    this.bannerTween?.stop();
    this.clearTitleText.setText('CONGRATULATIONS');
    this.clearSubText.setText(`FLOOR ${floor} CLEARED  •  ENTER PORTAL [F]`);
    this.clearBanner.setAlpha(0).setScale(0.92);
    this.bannerTween = this.scene.tweens.add({
      targets: this.clearBanner,
      alpha: 1,
      scaleX: 1,
      scaleY: 1,
      duration: 280,
      ease: 'Back.Out',
      hold: 2600,
      yoyo: true,
    });
  }

  destroy(): void {
    this.bannerTween?.stop();
    this.bossGraphics.destroy();
    this.bossNameText.destroy();
    this.bossLayerText.destroy();
    this.clearBanner.destroy();
  }
}
