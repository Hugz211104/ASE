import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { EventBus, type PlayerStatsPayload } from '../core/EventBus';

export class SaoOverlays {
  private readonly pauseContainer: Phaser.GameObjects.Container;
  private readonly statusCard: Phaser.GameObjects.Container;
  private readonly settingsCard: Phaser.GameObjects.Container;
  private readonly statusBodyText: Phaser.GameObjects.Text;
  private readonly sfxValText: Phaser.GameObjects.Text;
  private readonly bgmValText: Phaser.GameObjects.Text;
  private readonly fsValText: Phaser.GameObjects.Text;
  private readonly pauseDim: Phaser.GameObjects.Rectangle;
  private readonly gameOverContainer: Phaser.GameObjects.Container;
  private readonly gameOverStatsText: Phaser.GameObjects.Text;

  private pauseVisible = false;
  private sidePanel: 'none' | 'status' | 'settings' = 'none';
  private gameOverVisible = false;
  private slideTween?: Phaser.Tweens.Tween;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly onResumeClick: () => void,
    private readonly onInventoryClick: () => void,
    private readonly onSaveTitleClick: () => void,
    private readonly onRespawnTownClick: () => void,
  ) {
    this.pauseDim = scene.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x050811, 0.45)
      .setScrollFactor(0).setVisible(false).setDepth(60);

    const header = scene.add
      .text(0, -88, 'SYSTEM MENU', { fontFamily: 'monospace', fontSize: '11px', fontStyle: 'bold', color: '#4cc9f0' })
      .setOrigin(0.5);

    const btnResume = this.createButton(0, -60, 148, 'RESUME', 0x4cc9f0, () => this.onResumeClick());
    const btnInv = this.createButton(0, -32, 148, 'INVENTORY [I]', 0x2ec4b6, () => this.onInventoryClick());
    const btnStatus = this.createButton(0, -4, 148, 'STATUS', 0x90e0ef, () => this.toggleSide('status'));
    const btnSettings = this.createButton(0, 24, 148, 'SETTINGS', 0x38bdf8, () => this.toggleSide('settings'));
    const btnTitle = this.createButton(0, 52, 148, 'SAVE & TITLE', 0xf4c542, () => this.onSaveTitleClick());

    // Status side card
    this.statusBodyText = scene.add
      .text(-70, -44, '', { fontFamily: 'monospace', fontSize: '8.5px', color: '#e2e8f0', lineSpacing: 5 })
      .setOrigin(0, 0);
    const statusBg = scene.add.rectangle(0, 0, 162, 114, 0x0d121f, 0.94).setStrokeStyle(1.5, 0x4cc9f0, 0.9);
    this.statusCard = scene.add.container(176, 0, [statusBg, this.statusBodyText]).setVisible(false);

    // Settings side card (SFX vol, BGM vol, Fullscreen)
    const setBg = scene.add.rectangle(0, 0, 176, 134, 0x0d121f, 0.94).setStrokeStyle(1.5, 0x38bdf8, 0.9);
    const setHdr = scene.add.text(0, -52, 'SETTINGS', { fontFamily: 'monospace', fontSize: '9px', fontStyle: 'bold', color: '#38bdf8' }).setOrigin(0.5);
    this.sfxValText = scene.add.text(0, -24, '', { fontFamily: 'monospace', fontSize: '8.5px', color: '#e2e8f0' }).setOrigin(0.5);
    const sfxDec = this.createButton(-58, -24, 24, '-', 0x4cc9f0, () => { AudioManager.setSfxVolume(AudioManager.sfxVolume - 0.1); this.refreshSettings(); });
    const sfxInc = this.createButton(58, -24, 24, '+', 0x4cc9f0, () => { AudioManager.setSfxVolume(AudioManager.sfxVolume + 0.1); this.refreshSettings(); });
    this.bgmValText = scene.add.text(0, 8, '', { fontFamily: 'monospace', fontSize: '8.5px', color: '#e2e8f0' }).setOrigin(0.5);
    const bgmDec = this.createButton(-58, 8, 24, '-', 0x2ec4b6, () => { AudioManager.setBgmVolume(AudioManager.bgmVolume - 0.1); this.refreshSettings(); });
    const bgmInc = this.createButton(58, 8, 24, '+', 0x2ec4b6, () => { AudioManager.setBgmVolume(AudioManager.bgmVolume + 0.1); this.refreshSettings(); });
    this.fsValText = scene.add.text(0, 40, 'FULLSCREEN', { fontFamily: 'monospace', fontSize: '8.5px', fontStyle: 'bold', color: '#f8fafc' }).setOrigin(0.5);
    const fsBg = scene.add.rectangle(0, 40, 144, 22, 0x141d33, 0.95).setStrokeStyle(1, 0xf4c542, 0.85).setInteractive({ useHandCursor: true });
    fsBg.on('pointerdown', () => { AudioManager.playUiClick(); this.scene.scale.toggleFullscreen(); this.scene.time.delayedCall(120, () => this.refreshSettings()); });
    this.settingsCard = scene.add.container(184, 0, [setBg, setHdr, this.sfxValText, sfxDec, sfxInc, this.bgmValText, bgmDec, bgmInc, fsBg, this.fsValText]).setVisible(false);

    const menuBg = scene.add.rectangle(0, -10, 174, 186, 0x0b1020, 0.92).setStrokeStyle(1.5, 0x4cc9f0, 0.85);
    this.pauseContainer = scene.add
      .container(GAME_WIDTH / 2, -130, [menuBg, header, btnResume, btnInv, btnStatus, btnSettings, btnTitle, this.statusCard, this.settingsCard])
      .setScrollFactor(0).setVisible(false).setDepth(65);

    const overDim = scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0b0509, 0.82);
    const overPanel = scene.add.rectangle(0, 0, 340, 184, 0x160a10, 0.95).setStrokeStyle(2, 0xe63946, 0.95);
    const deadTitle = scene.add.text(0, -52, 'YOU ARE DEAD', { fontFamily: 'monospace', fontSize: '22px', fontStyle: 'bold', color: '#ff4d6d' }).setOrigin(0.5);
    this.gameOverStatsText = scene.add.text(0, -2, '', { fontFamily: 'monospace', fontSize: '9.5px', color: '#e2e8f0', align: 'center', lineSpacing: 5 }).setOrigin(0.5);
    const respawnBtn = this.createButton(0, 56, 160, 'RESPAWN IN TOWN', 0x4cc9f0, () => { this.hideGameOver(); this.onRespawnTownClick(); });

    this.gameOverContainer = scene.add
      .container(GAME_WIDTH / 2, GAME_HEIGHT / 2, [overDim, overPanel, deadTitle, this.gameOverStatsText, respawnBtn])
      .setScrollFactor(0).setVisible(false).setDepth(80);
  }

  get isGameOver(): boolean { return this.gameOverVisible; }
  get isPaused(): boolean { return this.pauseVisible; }

  private createButton(x: number, y: number, w: number, label: string, accent: number, onClick: () => void): Phaser.GameObjects.Container {
    const bg = this.scene.add.rectangle(0, 0, w, 22, 0x141d33, 0.95).setStrokeStyle(1, accent, 0.8).setInteractive({ useHandCursor: true });
    const text = this.scene.add.text(0, 0, label, { fontFamily: 'monospace', fontSize: '9px', fontStyle: 'bold', color: '#f8fafc' }).setOrigin(0.5);
    bg.on('pointerover', () => { bg.setFillStyle(accent, 0.28); text.setColor('#ffffff'); });
    bg.on('pointerout', () => { bg.setFillStyle(0x141d33, 0.95); text.setColor('#f8fafc'); });
    bg.on('pointerdown', () => { AudioManager.unlock(); AudioManager.playUiClick(); onClick(); });
    return this.scene.add.container(x, y, [bg, text]);
  }

  showPause(): void {
    if (this.gameOverVisible) return;
    this.pauseVisible = true;
    this.sidePanel = 'none';
    this.statusCard.setVisible(false);
    this.settingsCard.setVisible(false);
    this.refreshStatusText();
    this.refreshSettings();
    this.pauseDim.setVisible(true);
    this.pauseContainer.setVisible(true).setY(-110);
    this.slideTween?.stop();
    this.slideTween = this.scene.tweens.add({ targets: this.pauseContainer, y: GAME_HEIGHT / 2, duration: 200, ease: 'Cubic.Out' });
  }

  hidePause(): void {
    this.pauseVisible = false;
    this.sidePanel = 'none';
    this.statusCard.setVisible(false);
    this.settingsCard.setVisible(false);
    this.pauseDim.setVisible(false);
    this.slideTween?.stop();
    this.pauseContainer.setVisible(false);
  }

  private toggleSide(next: 'status' | 'settings'): void {
    this.sidePanel = this.sidePanel === next ? 'none' : next;
    this.statusCard.setVisible(this.sidePanel === 'status');
    this.settingsCard.setVisible(this.sidePanel === 'settings');
    if (this.sidePanel === 'status') this.refreshStatusText();
    if (this.sidePanel === 'settings') this.refreshSettings();
  }

  private refreshSettings(): void {
    this.sfxValText.setText(`SFX ${Math.round(AudioManager.sfxVolume * 100)}%`);
    this.bgmValText.setText(`BGM ${Math.round(AudioManager.bgmVolume * 100)}%`);
    this.fsValText.setText(`FULLSCREEN: ${this.scene.scale.isFullscreen ? 'ON' : 'OFF'}`);
  }

  private refreshStatusText(): void {
    const s: PlayerStatsPayload | undefined = EventBus.getLastPlayerStats();
    if (!s) { this.statusBodyText.setText('NO DATA'); return; }
    this.statusBodyText.setText([
      `PLAYER: ${s.playerName}`,
      `ZONE  : ${s.zone} (F${s.floor})`,
      `HP    : ${s.hp}/${s.maxHp}`,
      `ATK   : ${s.atk}`,
      `CRIT  : ${Math.round(s.critChance * 100)}%`,
      `GUARD : ${s.maxGuard}`,
      `CDR   : ${Math.round(s.cdr * 100)}%`,
      `KILLS : ${s.totalKills}`,
    ].join('\n'));
  }

  showGameOver(floor: number, zone: string, totalKills: number, lostSummary: string): void {
    this.hidePause();
    this.gameOverVisible = true;
    this.gameOverStatsText.setText(`FLOOR: F${floor} (${zone})\nTOTAL KILLS: ${totalKills}\n${lostSummary || 'Gear & Stash are safe!'}`);
    this.gameOverContainer.setVisible(true).setAlpha(0);
    this.slideTween?.stop();
    this.slideTween = this.scene.tweens.add({ targets: this.gameOverContainer, alpha: 1, duration: 300, ease: 'Quad.Out' });
  }

  hideGameOver(): void { this.gameOverVisible = false; this.gameOverContainer.setVisible(false); }

  destroy(): void {
    this.slideTween?.stop();
    this.pauseDim.destroy();
    this.pauseContainer.destroy();
    this.gameOverContainer.destroy();
  }
}
