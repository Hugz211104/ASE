import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE } from '../config/balance';
import { TEXTURE_KEYS } from '../config/constants';
import type { BossStatsPayload, PlayerStatsPayload } from '../core/EventBus';
import { t } from '../core/I18n';
import { BossHud } from './BossHud';
import { UI_FONT } from './UiHelpers';

function hudText(scene: Phaser.Scene, x: number, y: number, text: string, size: string, color: string, bold = false): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y, text, {
      fontFamily: UI_FONT,
      fontSize: size,
      fontStyle: bold ? 'bold' : 'normal',
      color,
      stroke: '#050811',
      strokeThickness: 2,
      padding: { top: 2, bottom: 2 },
    })
    .setResolution(2)
    .setScrollFactor(0)
    .setDepth(21);
}

export class SaoHud {
  private readonly hudGraphics: Phaser.GameObjects.Graphics;
  private readonly skillIcon: Phaser.GameObjects.Image;
  private readonly nameFloorText: Phaser.GameObjects.Text;
  private readonly hpText: Phaser.GameObjects.Text;
  private readonly statsText: Phaser.GameObjects.Text;
  private readonly skill1Text: Phaser.GameObjects.Text;
  private readonly skill2Text: Phaser.GameObjects.Text;
  private readonly skill3Text: Phaser.GameObjects.Text;
  private readonly potText: Phaser.GameObjects.Text;
  private readonly zoneLabelText: Phaser.GameObjects.Text;
  private readonly muteText: Phaser.GameObjects.Text;
  private readonly muteBg: Phaser.GameObjects.Rectangle;
  private readonly bossHud: BossHud;

  private lastPlayerStats?: PlayerStatsPayload;
  private hpTrailRatio = 1;
  private blinkClock = 0;
  private blinkRedDim = false;

  constructor(scene: Phaser.Scene) {
    this.hudGraphics = scene.add.graphics().setScrollFactor(0).setDepth(20);
    this.bossHud = new BossHud(scene);

    this.nameFloorText = hudText(scene, 18, 9, 'KAEL • T1', '10px', '#e0fbfc', true);
    this.hpText = hudText(scene, 18, 41, '100/100', '8.5px', '#f1f5f9', true);
    this.statsText = hudText(scene, 118, 41, '', '8.5px', '#fde047', true);

    this.skillIcon = scene.add
      .image(25, 65, TEXTURE_KEYS.iconSonicLeap)
      .setDisplaySize(16, 16)
      .setScrollFactor(0)
      .setDepth(21);

    this.skill1Text = hudText(scene, 37, 54, '', '8px', '#4cc9f0', true);
    this.skill2Text = hudText(scene, 95, 54, '', '8px', '#2ec4b6', true);
    this.skill3Text = hudText(scene, 155, 54, '', '8px', '#ff4d6d', true);
    this.potText = hudText(scene, 217, 54, '', '8px', '#86efac', true);

    this.zoneLabelText = hudText(scene, 10, 86, '', '8.5px', '#cbd5e1', true)
      .setBackgroundColor('#0b1224dd')
      .setPadding(6, 2, 6, 2);

    this.muteBg = scene.add
      .rectangle(246, 17, 36, 15, 0x132038, 0.95)
      .setStrokeStyle(1.2, 0x4cc9f0, 0.85)
      .setScrollFactor(0)
      .setDepth(21)
      .setInteractive({ useHandCursor: true });
    this.muteText = hudText(scene, 246, 17, 'ÂM', '8px', '#4cc9f0', true).setOrigin(0.5).setDepth(22);

    this.muteBg.on('pointerdown', () => {
      AudioManager.unlock();
      AudioManager.toggleMute();
      this.refreshMuteBadge();
    });
    this.refreshMuteBadge();
  }

  refreshMuteBadge(): void {
    const muted = AudioManager.isMuted;
    this.muteText.setText(muted ? t('hud.mute') : t('hud.sfx')).setColor(muted ? '#f87171' : '#4cc9f0');
    this.muteBg.setStrokeStyle(1.2, muted ? 0xf87171 : 0x4cc9f0, 0.85);
  }

  refreshLang(): void {
    this.refreshMuteBadge();
    if (this.lastPlayerStats) this.drawPlayerHud(this.lastPlayerStats);
    this.bossHud.refreshLang();
  }

  update(deltaMs: number): void {
    if (!this.lastPlayerStats) return;
    const ratio = Math.max(0, Math.min(1, this.lastPlayerStats.hp / Math.max(1, this.lastPlayerStats.maxHp)));
    let dirty = false;
    if (this.hpTrailRatio > ratio) {
      this.hpTrailRatio = Math.max(ratio, this.hpTrailRatio - (deltaMs / 1000) * 0.45);
      dirty = true;
    } else if (this.hpTrailRatio < ratio) {
      this.hpTrailRatio = ratio;
    }

    if (ratio > 0 && ratio < BALANCE.hud.hpLowPct) {
      this.blinkClock += deltaMs;
      if (this.blinkClock >= BALANCE.hud.lowHpBlinkMs) {
        this.blinkClock = 0;
        this.blinkRedDim = !this.blinkRedDim;
        dirty = true;
      }
    } else if (this.blinkRedDim) {
      this.blinkRedDim = false;
      dirty = true;
    }
    if (dirty) this.drawPlayerHud(this.lastPlayerStats);
  }

  setZoneLabel(text: string): void { this.zoneLabelText.setText(text); }

  drawPlayerHud(stats: PlayerStatsPayload): void {
    this.lastPlayerStats = stats;
    const g = this.hudGraphics;
    g.clear();

    const x = 10; const y = 7; const w = 264; const h = 75; const cut = 10;
    // Drop shadow + glass panel
    g.fillStyle(0x02040a, 0.55).beginPath()
      .moveTo(x + 2, y + 2).lineTo(x + w - cut + 2, y + 2).lineTo(x + w + 2, y + cut + 2)
      .lineTo(x + w + 2, y + h + 2).lineTo(x + cut + 2, y + h + 2).lineTo(x + 2, y + h - cut + 2)
      .closePath().fillPath();

    g.fillStyle(0x0b1224, 0.92).beginPath()
      .moveTo(x, y).lineTo(x + w - cut, y).lineTo(x + w, y + cut)
      .lineTo(x + w, y + h).lineTo(x + cut, y + h).lineTo(x, y + h - cut)
      .closePath().fillPath();
    g.lineStyle(1.5, 0x4cc9f0, 0.88).strokePath();
    g.lineStyle(1, 0x4cc9f0, 0.35).lineBetween(18, 25, x + w - 12, 25);

    const dualTag = stats.dualBlades ? ` ${t('hud.dual')}` : '';
    this.nameFloorText.setText(`${stats.playerName} • F${stats.floor}${dualTag}`);

    const hpRatio = Math.max(0, Math.min(1, stats.hp / Math.max(1, stats.maxHp)));
    let hpColor = 0x22c55e;
    if (hpRatio < BALANCE.hud.hpLowPct) hpColor = this.blinkRedDim ? 0x9b2226 : 0xff2a54;
    else if (hpRatio <= BALANCE.hud.hpHighPct) hpColor = 0xfacc15;

    this.fillBeveledBar(g, 18, 28, 244, 8, 1, 0x1e293b, 0.98);
    if (this.hpTrailRatio > hpRatio) this.fillBeveledBar(g, 18, 28, 244, 8, this.hpTrailRatio, 0xf8fafc, 0.78);
    if (hpRatio > 0) {
      this.fillBeveledBar(g, 18, 28, 244, 8, hpRatio, hpColor, 1);
      this.fillBeveledBar(g, 18, 28, 244, 2, hpRatio, 0xffffff, 0.25);
    }

    const guardRatio = Math.max(0, Math.min(1, stats.guard / Math.max(1, stats.maxGuard)));
    this.fillBeveledBar(g, 18, 38, 244, 3, 1, 0x1e293b, 0.95);
    this.fillBeveledBar(g, 18, 38, 244, 3, guardRatio, stats.guardBroken ? 0xe63946 : 0x38bdf8, 1);

    const guardNote = stats.guardBroken ? ` ${t('hud.break')}` : '';
    this.hpText.setText(`${stats.hp}/${stats.maxHp}${guardNote}`).setColor(stats.guardBroken ? '#ff6b6b' : '#f1f5f9');
    this.statsText.setText(`${t('hud.atk')}:${stats.atk}  ${t('hud.crit')}:${Math.round(stats.critChance * 100)}%`);

    this.drawSkillSlot(g, 37, 70, 52, stats.skillCooldownRatio, stats.skillReady, 0x4cc9f0);
    this.skillIcon.setAlpha(stats.skillReady ? 1 : 0.45);
    this.skill1Text.setText(stats.skillReady ? t('hud.q') : `Q ${(stats.skillCooldownRatio * BALANCE.swordSkill.cooldownMs / 1000).toFixed(1)}s`).setColor(stats.skillReady ? '#4cc9f0' : '#94a3b8');

    this.drawSkillSlot(g, 95, 70, 54, stats.skill2CooldownRatio, stats.skill2Ready, 0x2ec4b6);
    this.skill2Text.setText(stats.skill2Ready ? t('hud.e') : `E ${(stats.skill2CooldownRatio * BALANCE.swordSkill2.cooldownMs / 1000).toFixed(1)}s`).setColor(stats.skill2Ready ? '#2ec4b6' : '#94a3b8');

    const ultColor = stats.dualBlades ? 0x4cc9f0 : 0xff4d6d;
    this.drawSkillSlot(g, 155, 70, 56, stats.ultCooldownRatio, stats.ultReady, ultColor);
    this.skill3Text.setText(stats.ultReady ? (stats.dualBlades ? t('hud.r_dual') : t('hud.r_single')) : `R ${(stats.ultCooldownRatio * BALANCE.ultimate.cooldownMs / 1000).toFixed(1)}s`).setColor(stats.ultReady ? (stats.dualBlades ? '#90e0ef' : '#ff4d6d') : '#94a3b8');

    this.drawSkillSlot(g, 217, 70, 48, stats.potionCooldownRatio, stats.potionReady, 0x22c55e);
    this.potText.setText(t('hud.pot', { n: stats.potions })).setColor(stats.potionReady ? '#86efac' : '#94a3b8');
  }

  private drawSkillSlot(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, cdRatio: number, ready: boolean, color: number): void {
    this.fillBeveledBar(g, x, y, w, 4, 1, 0x1e293b, 0.95);
    this.fillBeveledBar(g, x, y, w, 4, 1 - cdRatio, ready ? color : 0x475569, 1);
  }

  drawBossHud(boss: BossStatsPayload): void { this.bossHud.drawBossHud(boss); }
  showFloorCleared(floor: number): void { this.bossHud.showFloorCleared(floor); }

  private fillBeveledBar(g: Phaser.GameObjects.Graphics, x: number, y: number, maxW: number, h: number, ratio: number, color: number, alpha: number): void {
    const w = Math.max(0, Math.round(maxW * Math.max(0, Math.min(1, ratio))));
    if (w <= 0) return;
    const slant = Math.min(3, w);
    g.fillStyle(color, alpha).beginPath().moveTo(x, y).lineTo(x + w, y).lineTo(x + w - slant, y + h).lineTo(x, y + h).closePath().fillPath();
  }

  destroy(): void {
    this.hudGraphics.destroy(); this.skillIcon.destroy(); this.nameFloorText.destroy();
    this.hpText.destroy(); this.statsText.destroy(); this.skill1Text.destroy();
    this.skill2Text.destroy(); this.skill3Text.destroy(); this.potText.destroy();
    this.zoneLabelText.destroy(); this.muteText.destroy(); this.muteBg.destroy();
    this.bossHud.destroy();
  }
}
