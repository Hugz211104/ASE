import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import type { BossStatsPayload } from '../core/EventBus';
import { t } from '../core/I18n';
import { UI_FONT } from './UiHelpers';

export class BossHud {
  private readonly bossGraphics: Phaser.GameObjects.Graphics;
  private readonly bossNameText: Phaser.GameObjects.Text;
  private readonly bossLayerText: Phaser.GameObjects.Text;
  private readonly clearBanner: Phaser.GameObjects.Container;
  private readonly clearTitleText: Phaser.GameObjects.Text;
  private readonly clearSubText: Phaser.GameObjects.Text;
  private bannerTween?: Phaser.Tweens.Tween;
  private lastBoss?: BossStatsPayload;

  constructor(private readonly scene: Phaser.Scene) {
    this.bossGraphics = scene.add.graphics().setScrollFactor(0).setDepth(24);

    this.bossNameText = scene.add
      .text(GAME_WIDTH / 2, 9, '', {
        fontFamily: UI_FONT,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#f8fafc',
        stroke: '#050811',
        strokeThickness: 3,
        padding: { top: 2, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(25)
      .setVisible(false);

    this.bossLayerText = scene.add
      .text(GAME_WIDTH / 2 + 116, 25, '', {
        fontFamily: UI_FONT,
        fontSize: '8.5px',
        fontStyle: 'bold',
        color: '#f4c542',
        stroke: '#050811',
        strokeThickness: 2,
      })
      .setResolution(2)
      .setOrigin(1, 0)
      .setScrollFactor(0)
      .setDepth(25)
      .setVisible(false);

    const bg = scene.add
      .rectangle(0, 0, 360, 62, 0x0b1224, 0.94)
      .setStrokeStyle(2, 0x4cc9f0, 0.95);
    this.clearTitleText = scene.add
      .text(0, -11, t('boss.congrats'), {
        fontFamily: UI_FONT,
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#f8fafc',
        stroke: '#050811',
        strokeThickness: 3,
        padding: { top: 2, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5);
    this.clearSubText = scene.add
      .text(0, 14, '', {
        fontFamily: UI_FONT,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#4cc9f0',
        stroke: '#050811',
        strokeThickness: 2,
        padding: { top: 2, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5);

    this.clearBanner = scene.add
      .container(GAME_WIDTH / 2, GAME_HEIGHT * 0.34, [bg, this.clearTitleText, this.clearSubText])
      .setScrollFactor(0)
      .setAlpha(0)
      .setDepth(50);
  }

  refreshLang(): void {
    if (this.lastBoss) this.drawBossHud(this.lastBoss);
  }

  drawBossHud(boss: BossStatsPayload): void {
    this.lastBoss = boss;
    const g = this.bossGraphics;
    g.clear();
    if (!boss.visible) {
      this.bossNameText.setVisible(false);
      this.bossLayerText.setVisible(false);
      return;
    }

    const bw = 240;
    const bh = 10;
    const bx = (GAME_WIDTH - bw) / 2;
    const by = 25;
    const hpPct = Math.max(0, Math.min(1, boss.hp / Math.max(1, boss.maxHp)));

    g.fillStyle(0x0b1224, 0.92).fillRect(bx - 6, 7, bw + 12, 34);
    g.lineStyle(1.5, boss.phase2 ? 0xff2a54 : 0xf4c542, 0.92).strokeRect(bx - 6, 7, bw + 12, 34);

    g.fillStyle(0x1f2937, 1).fillRect(bx, by, bw, bh);
    if (hpPct > 0.5) {
      g.fillStyle(0xf4c542, 1).fillRect(bx, by, bw, bh);
      const topPct = (hpPct - 0.5) * 2;
      g.fillStyle(0x2ec4b6, 1).fillRect(bx, by, Math.round(bw * topPct), bh);
      g.fillStyle(0xffffff, 0.22).fillRect(bx, by, Math.round(bw * topPct), 2);
      this.bossLayerText.setText('x2').setColor('#2ec4b6');
    } else {
      const fillW = Math.round(bw * (hpPct * 2));
      g.fillStyle(hpPct <= 0.25 ? 0xe63946 : 0xf4c542, 1).fillRect(bx, by, fillW, bh);
      g.fillStyle(0xffffff, 0.22).fillRect(bx, by, fillW, 2);
      this.bossLayerText.setText('x1').setColor('#ff4d6d');
    }

    const suffix = boss.phase2 ? ` ${t('boss.phase2')}` : '';
    this.bossNameText
      .setText(`${boss.name}${suffix}`)
      .setColor(boss.phase2 ? '#ff8fa3' : '#f8fafc')
      .setVisible(true);
    this.bossLayerText.setVisible(true);
  }

  showFloorCleared(floor: number): void {
    this.bannerTween?.stop();
    this.clearTitleText.setText(t('boss.congrats'));
    this.clearSubText.setText(t('boss.cleared', { floor }));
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
