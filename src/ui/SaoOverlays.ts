import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/constants';
import { EventBus, type PlayerStatsPayload } from '../core/EventBus';
import { I18n, t } from '../core/I18n';
import { makeSaoButton, makeSaoLabel, makeSaoPanel, UI_FONT } from './UiHelpers';

export class SaoOverlays {
  private readonly pauseContainer: Phaser.GameObjects.Container;
  private readonly statusCard: Phaser.GameObjects.Container;
  private readonly settingsCard: Phaser.GameObjects.Container;
  private readonly statusBodyText: Phaser.GameObjects.Text;
  private readonly sfxValText: Phaser.GameObjects.Text;
  private readonly bgmValText: Phaser.GameObjects.Text;
  private readonly fsValText: Phaser.GameObjects.Text;
  private readonly langValText: Phaser.GameObjects.Text;
  private readonly pauseDim: Phaser.GameObjects.Rectangle;
  private readonly gameOverContainer: Phaser.GameObjects.Container;
  private readonly gameOverStatsText: Phaser.GameObjects.Text;
  private readonly deadTitleText: Phaser.GameObjects.Text;
  private readonly menuHeader: Phaser.GameObjects.Text;
  private readonly setHeader: Phaser.GameObjects.Text;
  private readonly menuBtns: Phaser.GameObjects.Text[] = [];
  private readonly respawnLabel: Phaser.GameObjects.Text;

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
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, 0x050811, 0.52)
      .setScrollFactor(0).setVisible(false).setDepth(60);

    const menuPanel = makeSaoPanel(scene, 0, -10, 184, 194, 0x4cc9f0, 0.96);
    this.menuHeader = makeSaoLabel(scene, 0, -90, t('menu.title'), '11px', '#4cc9f0', true).setOrigin(0.5);

    const mkMenuBtn = (y: number, key: string, accent: number, cb: () => void): Phaser.GameObjects.Container => {
      const c = makeSaoButton(scene, 0, y, 158, 24, t(key), accent, cb, '9.5px');
      this.menuBtns.push(c.getAt(2) as Phaser.GameObjects.Text);
      return c;
    };
    const btnResume = mkMenuBtn(-60, 'menu.resume', 0x4cc9f0, () => this.onResumeClick());
    const btnInv = mkMenuBtn(-31, 'menu.inventory', 0x2ec4b6, () => this.onInventoryClick());
    const btnStatus = mkMenuBtn(-2, 'menu.status', 0x90e0ef, () => this.toggleSide('status'));
    const btnSettings = mkMenuBtn(27, 'menu.settings', 0x38bdf8, () => this.toggleSide('settings'));
    const btnTitle = mkMenuBtn(56, 'menu.save_title', 0xf4c542, () => this.onSaveTitleClick());

    // Status card
    const statusBg = makeSaoPanel(scene, 0, 0, 174, 134, 0x4cc9f0, 0.96);
    this.statusBodyText = makeSaoLabel(scene, -76, -54, '', '9px', '#e2e8f0').setLineSpacing(4);
    this.statusCard = scene.add.container(190, 0, [statusBg, this.statusBodyText]).setVisible(false);

    // Settings card (SFX, BGM, Fullscreen, Language VI/EN)
    const setBg = makeSaoPanel(scene, 0, 0, 196, 168, 0x38bdf8, 0.96);
    this.setHeader = makeSaoLabel(scene, 0, -68, t('settings.title'), '10px', '#38bdf8', true).setOrigin(0.5);
    this.sfxValText = makeSaoLabel(scene, 0, -38, '', '9px', '#e2e8f0', true).setOrigin(0.5);
    const sfxDec = makeSaoButton(scene, -68, -38, 24, 22, '-', 0x4cc9f0, () => { AudioManager.setSfxVolume(AudioManager.sfxVolume - 0.1); this.refreshSettings(); }, '10px');
    const sfxInc = makeSaoButton(scene, 68, -38, 24, 22, '+', 0x4cc9f0, () => { AudioManager.setSfxVolume(AudioManager.sfxVolume + 0.1); this.refreshSettings(); }, '10px');
    this.bgmValText = makeSaoLabel(scene, 0, -6, '', '9px', '#e2e8f0', true).setOrigin(0.5);
    const bgmDec = makeSaoButton(scene, -68, -6, 24, 22, '-', 0x2ec4b6, () => { AudioManager.setBgmVolume(AudioManager.bgmVolume - 0.1); this.refreshSettings(); }, '10px');
    const bgmInc = makeSaoButton(scene, 68, -6, 24, 22, '+', 0x2ec4b6, () => { AudioManager.setBgmVolume(AudioManager.bgmVolume + 0.1); this.refreshSettings(); }, '10px');

    const fsBtn = makeSaoButton(scene, 0, 26, 166, 24, '', 0xf4c542, () => {
      this.scene.scale.toggleFullscreen();
      this.scene.time.delayedCall(120, () => this.refreshSettings());
    }, '9px');
    this.fsValText = fsBtn.getAt(2) as Phaser.GameObjects.Text;

    const langBtn = makeSaoButton(scene, 0, 56, 166, 24, '', 0xc084fc, () => {
      I18n.toggleLang();
      this.refreshLang();
    }, '9px');
    this.langValText = langBtn.getAt(2) as Phaser.GameObjects.Text;

    this.settingsCard = scene.add.container(200, 0, [setBg, this.setHeader, this.sfxValText, sfxDec, sfxInc, this.bgmValText, bgmDec, bgmInc, fsBtn, langBtn]).setVisible(false);

    this.pauseContainer = scene.add
      .container(GAME_WIDTH / 2, -130, [menuPanel, this.menuHeader, btnResume, btnInv, btnStatus, btnSettings, btnTitle, this.statusCard, this.settingsCard])
      .setScrollFactor(0).setVisible(false).setDepth(65);

    const overDim = scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0b0509, 0.84);
    const overPanel = makeSaoPanel(scene, 0, 0, 360, 192, 0xe63946, 0.96);
    this.deadTitleText = scene.add
      .text(0, -54, t('gameover.title'), { fontFamily: UI_FONT, fontSize: '20px', fontStyle: 'bold', color: '#ff4d6d', stroke: '#050811', strokeThickness: 3, padding: { top: 2, bottom: 2 } })
      .setResolution(2).setOrigin(0.5);
    this.gameOverStatsText = scene.add
      .text(0, -2, '', { fontFamily: UI_FONT, fontSize: '10px', color: '#e2e8f0', align: 'center', lineSpacing: 5, stroke: '#050811', strokeThickness: 2 })
      .setResolution(2).setOrigin(0.5);
    const respawnBtn = makeSaoButton(scene, 0, 58, 178, 26, t('gameover.respawn'), 0x4cc9f0, () => { this.hideGameOver(); this.onRespawnTownClick(); }, '10px');
    this.respawnLabel = respawnBtn.getAt(2) as Phaser.GameObjects.Text;

    this.gameOverContainer = scene.add
      .container(GAME_WIDTH / 2, GAME_HEIGHT / 2, [overDim, overPanel, this.deadTitleText, this.gameOverStatsText, respawnBtn])
      .setScrollFactor(0).setVisible(false).setDepth(80);
  }

  get isGameOver(): boolean { return this.gameOverVisible; }
  get isPaused(): boolean { return this.pauseVisible; }

  refreshLang(): void {
    this.menuHeader.setText(t('menu.title'));
    this.setHeader.setText(t('settings.title'));
    const keys = ['menu.resume', 'menu.inventory', 'menu.status', 'menu.settings', 'menu.save_title'];
    this.menuBtns.forEach((b, i) => b.setText(t(keys[i])));
    this.deadTitleText.setText(t('gameover.title'));
    this.respawnLabel.setText(t('gameover.respawn'));
    this.refreshSettings();
    this.refreshStatusText();
  }

  showPause(): void {
    if (this.gameOverVisible) return;
    this.pauseVisible = true;
    this.sidePanel = 'none';
    this.statusCard.setVisible(false);
    this.settingsCard.setVisible(false);
    this.refreshLang();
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
    this.sfxValText.setText(t('settings.sfx', { pct: Math.round(AudioManager.sfxVolume * 100) }));
    this.bgmValText.setText(t('settings.bgm', { pct: Math.round(AudioManager.bgmVolume * 100) }));
    this.fsValText.setText(t('settings.fs', { state: this.scene.scale.isFullscreen ? t('settings.on') : t('settings.off') }));
    this.langValText.setText(t('settings.lang'));
  }

  private refreshStatusText(): void {
    const s: PlayerStatsPayload | undefined = EventBus.getLastPlayerStats();
    if (!s) { this.statusBodyText.setText('—'); return; }
    this.statusBodyText.setText([
      `${s.playerName} • F${s.floor} (${t(`zone.${s.zone}`)})`,
      `HP   : ${s.hp} / ${s.maxHp}`,
      `${t('hud.atk')} : ${s.atk}`,
      `${t('hud.crit')}   : ${Math.round(s.critChance * 100)}%`,
      `GUARD: ${s.maxGuard}`,
      `CDR  : ${Math.round(s.cdr * 100)}%`,
      `KILLS: ${s.totalKills}`,
    ].join('\n'));
  }

  showGameOver(floor: number, zone: string, totalKills: number, lostSummary: string): void {
    this.hidePause();
    this.gameOverVisible = true;
    this.refreshLang();
    this.gameOverStatsText.setText(`T${floor} (${t(`zone.${zone}`)})  •  KILLS: ${totalKills}\n${lostSummary || t('gameover.safe')}`);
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
