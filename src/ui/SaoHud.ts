import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE } from '../config/balance';
import { TEXTURE_KEYS } from '../config/constants';
import type { BossStatsPayload, PlayerStatsPayload } from '../core/EventBus';
import { BossHud } from './BossHud';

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
  private blinkClock = 0;
  private blinkRedDim = false;

  constructor(scene: Phaser.Scene) {
    this.hudGraphics = scene.add.graphics().setScrollFactor(0).setDepth(20);
    this.bossHud = new BossHud(scene);

    this.nameFloorText = scene.add
      .text(18, 10, 'KAEL • F1', { fontFamily: 'monospace', fontSize: '9.5px', fontStyle: 'bold', color: '#e0fbfc' })
      .setScrollFactor(0).setDepth(21);
    this.hpText = scene.add
      .text(18, 40, '100/100', { fontFamily: 'monospace', fontSize: '8px', color: '#cbd5e1' })
      .setScrollFactor(0).setDepth(21);
    this.statsText = scene.add
      .text(118, 40, 'ATK:18 CRIT:5%', { fontFamily: 'monospace', fontSize: '8px', color: '#f4c542' })
      .setScrollFactor(0).setDepth(21);

    this.skillIcon = scene.add
      .image(25, 62, TEXTURE_KEYS.iconSonicLeap)
      .setDisplaySize(16, 16)
      .setScrollFactor(0).setDepth(21);

    this.skill1Text = scene.add.text(36, 52, 'Q:GALE', { fontFamily: 'monospace', fontSize: '8px', color: '#4cc9f0' }).setScrollFactor(0).setDepth(21);
    this.skill2Text = scene.add.text(88, 52, 'E:NOVA', { fontFamily: 'monospace', fontSize: '8px', color: '#2ec4b6' }).setScrollFactor(0).setDepth(21);
    this.skill3Text = scene.add.text(140, 52, 'R:PRCE', { fontFamily: 'monospace', fontSize: '8px', color: '#ff4d6d' }).setScrollFactor(0).setDepth(21);
    this.potText = scene.add.text(196, 52, '1:P(2)', { fontFamily: 'monospace', fontSize: '8px', color: '#86efac' }).setScrollFactor(0).setDepth(21);

    this.zoneLabelText = scene.add
      .text(10, 82, 'TOWN • SAFE ZONE', { fontFamily: 'monospace', fontSize: '8px', color: '#94a3b8', backgroundColor: '#0d121fcc', padding: { x: 5, y: 2 } })
      .setScrollFactor(0).setDepth(21);

    this.muteBg = scene.add
      .rectangle(224, 17, 36, 14, 0x111a2e, 0.9)
      .setStrokeStyle(1, 0x4cc9f0, 0.65)
      .setScrollFactor(0).setDepth(21)
      .setInteractive({ useHandCursor: true });
    this.muteText = scene.add.text(224, 17, 'SFX', { fontFamily: 'monospace', fontSize: '8px', color: '#4cc9f0' }).setOrigin(0.5).setScrollFactor(0).setDepth(22);

    this.muteBg.on('pointerdown', () => {
      AudioManager.unlock();
      AudioManager.toggleMute();
      this.refreshMuteBadge();
    });
    this.refreshMuteBadge();
  }

  refreshMuteBadge(): void {
    const muted = AudioManager.isMuted;
    this.muteText.setText(muted ? 'MUTE' : 'SFX').setColor(muted ? '#f87171' : '#4cc9f0');
    this.muteBg.setStrokeStyle(1, muted ? 0xf87171 : 0x4cc9f0, 0.75);
  }

  update(deltaMs: number): void {
    if (!this.lastPlayerStats) return;
    const ratio = this.lastPlayerStats.hp / Math.max(1, this.lastPlayerStats.maxHp);
    if (ratio > 0 && ratio < BALANCE.hud.hpLowPct) {
      this.blinkClock += deltaMs;
      if (this.blinkClock >= BALANCE.hud.lowHpBlinkMs) {
        this.blinkClock = 0;
        this.blinkRedDim = !this.blinkRedDim;
        this.drawPlayerHud(this.lastPlayerStats);
      }
    } else if (this.blinkRedDim) {
      this.blinkRedDim = false;
      this.drawPlayerHud(this.lastPlayerStats);
    }
  }

  setZoneLabel(text: string): void { this.zoneLabelText.setText(text); }

  drawPlayerHud(stats: PlayerStatsPayload): void {
    this.lastPlayerStats = stats;
    const g = this.hudGraphics;
    g.clear();

    const x = 10; const y = 8; const w = 242; const h = 71; const cut = 10;
    g.fillStyle(0x0b1020, 0.87).beginPath();
    g.moveTo(x, y).lineTo(x + w - cut, y).lineTo(x + w, y + cut).lineTo(x + w, y + h).lineTo(x + cut, y + h).lineTo(x, y + h - cut);
    g.closePath().fillPath();
    g.lineStyle(1.5, 0x4cc9f0, 0.8).strokePath();
    g.lineStyle(1, 0x4cc9f0, 0.35).lineBetween(18, 24, x + w - 12, 24);

    const dualTag = stats.dualBlades ? ' [DUAL]' : '';
    this.nameFloorText.setText(`${stats.playerName} • F${stats.floor}${dualTag}`);

    const hpRatio = Math.max(0, Math.min(1, stats.hp / Math.max(1, stats.maxHp)));
    let hpColor = 0x52b788;
    if (hpRatio < BALANCE.hud.hpLowPct) hpColor = this.blinkRedDim ? 0x9b2226 : 0xff2a54;
    else if (hpRatio <= BALANCE.hud.hpHighPct) hpColor = 0xf4c542;
    this.fillBeveledBar(g, 18, 26, 222, 7, 1, 0x1e293b, 0.95);
    if (hpRatio > 0) this.fillBeveledBar(g, 18, 26, 222, 7, hpRatio, hpColor, 1);

    const guardRatio = Math.max(0, Math.min(1, stats.guard / Math.max(1, stats.maxGuard)));
    this.fillBeveledBar(g, 18, 35, 222, 3, 1, 0x1e293b, 0.95);
    this.fillBeveledBar(g, 18, 35, 222, 3, guardRatio, stats.guardBroken ? 0xe63946 : 0x7dd3fc, 1);

    const guardNote = stats.guardBroken ? ' BRK!' : '';
    this.hpText.setText(`${stats.hp}/${stats.maxHp}${guardNote}`).setColor(stats.guardBroken ? '#ff6b6b' : '#cbd5e1');
    this.statsText.setText(`ATK:${stats.atk} CRIT:${Math.round(stats.critChance * 100)}%`);

    this.drawSkillSlot(g, 36, 65, 46, stats.skillCooldownRatio, stats.skillReady, 0x4cc9f0);
    this.skillIcon.setAlpha(stats.skillReady ? 1 : 0.45);
    this.skill1Text.setText(stats.skillReady ? 'Q:GALE' : `Q ${(stats.skillCooldownRatio * BALANCE.swordSkill.cooldownMs / 1000).toFixed(1)}s`).setColor(stats.skillReady ? '#4cc9f0' : '#94a3b8');

    this.drawSkillSlot(g, 88, 65, 46, stats.skill2CooldownRatio, stats.skill2Ready, 0x2ec4b6);
    this.skill2Text.setText(stats.skill2Ready ? 'E:NOVA' : `E ${(stats.skill2CooldownRatio * BALANCE.swordSkill2.cooldownMs / 1000).toFixed(1)}s`).setColor(stats.skill2Ready ? '#2ec4b6' : '#94a3b8');

    const ultColor = stats.dualBlades ? 0x4cc9f0 : 0xff4d6d;
    this.drawSkillSlot(g, 140, 65, 50, stats.ultCooldownRatio, stats.ultReady, ultColor);
    this.skill3Text.setText(stats.ultReady ? (stats.dualBlades ? 'R:FLRY' : 'R:PRCE') : `R ${(stats.ultCooldownRatio * BALANCE.ultimate.cooldownMs / 1000).toFixed(1)}s`).setColor(stats.ultReady ? (stats.dualBlades ? '#90e0ef' : '#ff4d6d') : '#94a3b8');

    this.drawSkillSlot(g, 196, 65, 44, stats.potionCooldownRatio, stats.potionReady, 0x52b788);
    this.potText.setText(`1:P(${stats.potions})`).setColor(stats.potionReady ? '#86efac' : '#94a3b8');
  }

  private drawSkillSlot(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, cdRatio: number, ready: boolean, color: number): void {
    this.fillBeveledBar(g, x, y, w, 4, 1, 0x1e293b, 0.95);
    this.fillBeveledBar(g, x, y, w, 4, 1 - cdRatio, ready ? color : 0x4c566a, 1);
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
