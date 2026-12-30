import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants';
import { EventBus } from '../core/EventBus';
import { I18n, t } from '../core/I18n';
import { SaveSystem } from '../core/SaveSystem';
import { InventorySystem } from '../items/InventorySystem';
import { makeSaoButton, UI_FONT } from '../ui/UiHelpers';

interface LightMote {
  rect: Phaser.GameObjects.Rectangle;
  speed: number;
}

export class TitleScene extends Phaser.Scene {
  private readonly motes: LightMote[] = [];
  private starting = false;
  private confirmReset = false;

  constructor() {
    super(SCENE_KEYS.title);
  }

  create(): void {
    this.starting = false;
    this.confirmReset = false;
    this.motes.length = 0;
    this.cameras.main.setBackgroundColor(0x070a12);

    const g = this.add.graphics();
    g.lineStyle(1, 0x1e2d4d, 0.38);
    for (let x = 0; x < GAME_WIDTH; x += 32) g.lineBetween(x, 0, x, GAME_HEIGHT);
    for (let y = 0; y < GAME_HEIGHT; y += 32) g.lineBetween(0, y, GAME_WIDTH, y);

    for (let i = 0; i < 34; i += 1) {
      const size = Phaser.Math.Between(2, 4);
      const rect = this.add.rectangle(
        Phaser.Math.Between(0, GAME_WIDTH),
        Phaser.Math.Between(0, GAME_HEIGHT),
        size,
        size * 3,
        i % 3 === 0 ? 0xe0fbfc : 0x4cc9f0,
        Phaser.Math.FloatBetween(0.24, 0.65),
      );
      this.motes.push({ rect, speed: Phaser.Math.FloatBetween(24, 72) });
    }

    // Top-right language switcher (VI / EN)
    makeSaoButton(
      this,
      GAME_WIDTH - 52,
      20,
      80,
      22,
      I18n.getLang() === 'vi' ? '🌐 VI / EN' : '🌐 EN / VI',
      0xc084fc,
      () => {
        I18n.toggleLang();
        this.scene.restart();
      },
      '8.5px',
    );

    this.add
      .text(GAME_WIDTH / 2, 82, 'AETHER SPIRE', {
        fontFamily: UI_FONT,
        fontSize: '28px',
        fontStyle: 'bold',
        color: '#e0fbfc',
        stroke: '#050811',
        strokeThickness: 5,
        padding: { top: 4, bottom: 4 },
      })
      .setResolution(2)
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 114, t('title.subtitle'), {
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

    const hasSave = SaveSystem.hasSave();

    const btnBg = this.add
      .rectangle(GAME_WIDTH / 2, 184, 210, 40, 0x0d1b2a, 0.96)
      .setStrokeStyle(2, 0x4cc9f0, 1)
      .setInteractive({ useHandCursor: true });
    const btnText = this.add
      .text(GAME_WIDTH / 2, 184, t('title.start'), {
        fontFamily: UI_FONT,
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#050811',
        strokeThickness: 3,
        padding: { top: 2, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5);
    this.tweens.add({ targets: btnBg, alpha: 0.78, scaleX: 1.03, scaleY: 1.04, duration: 850, yoyo: true, repeat: -1 });
    btnBg.on('pointerover', () => { btnBg.setFillStyle(0x4cc9f0, 0.28); btnText.setColor('#e0fbfc'); });
    btnBg.on('pointerout', () => { btnBg.setFillStyle(0x0d1b2a, 0.96); btnText.setColor('#ffffff'); });
    btnBg.on('pointerdown', () => this.launchGame(false));

    const newBg = this.add
      .rectangle(GAME_WIDTH / 2, 234, 174, 28, 0x131d33, 0.95)
      .setStrokeStyle(1.2, 0xf4c542, 0.88)
      .setInteractive({ useHandCursor: true });
    const newText = this.add
      .text(GAME_WIDTH / 2, 234, t('title.new'), {
        fontFamily: UI_FONT,
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#f4c542',
        stroke: '#050811',
        strokeThickness: 2,
        padding: { top: 2, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5);
    newBg.on('pointerover', () => newBg.setFillStyle(0xf4c542, 0.24));
    newBg.on('pointerout', () => newBg.setFillStyle(0x131d33, 0.95));
    newBg.on('pointerdown', () => {
      AudioManager.unlock();
      if (hasSave && !this.confirmReset) {
        this.confirmReset = true;
        newText.setText(t('title.confirm_reset')).setColor('#ff4d6d');
        newBg.setStrokeStyle(1.5, 0xff4d6d, 1);
        AudioManager.playUiClick();
        return;
      }
      this.launchGame(true);
    });

    const rec = SaveSystem.load();
    this.add
      .rectangle(GAME_WIDTH / 2, 290, 290, 34, 0x0b1224, 0.92)
      .setStrokeStyle(1.2, 0x3b4d70, 0.9);
    this.add
      .text(GAME_WIDTH / 2, 290, t('title.records', { floor: rec.bestFloor, kills: rec.bestKills }), {
        fontFamily: UI_FONT,
        fontSize: '9.5px',
        fontStyle: 'bold',
        color: '#fde047',
        stroke: '#050811',
        strokeThickness: 2,
        padding: { top: 2, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 20, hasSave ? t('title.hint_save') : t('title.hint_new'), {
        fontFamily: UI_FONT,
        fontSize: '9px',
        color: '#94a3b8',
        stroke: '#050811',
        strokeThickness: 2,
        padding: { top: 2, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5);

    this.input.keyboard?.once('keydown-ENTER', () => this.launchGame(false));
    this.input.keyboard?.once('keydown-SPACE', () => this.launchGame(false));
  }

  private launchGame(forceNew: boolean): void {
    if (this.starting) return;
    this.starting = true;
    AudioManager.unlock();
    AudioManager.playLinkStart();

    if (forceNew) {
      SaveSystem.clearSave();
      InventorySystem.initNewGame();
    } else {
      try {
        const snap = SaveSystem.loadSnapshot();
        if (snap) {
          const hadCorrupt = InventorySystem.loadSnapshot(snap);
          if (hadCorrupt) {
            SaveSystem.saveSnapshot(InventorySystem.toSnapshot());
            EventBus.emit('ui:toast', { message: t('toast.corrupt_clean'), color: '#facc15' });
          }
        } else {
          InventorySystem.initNewGame();
        }
      } catch {
        SaveSystem.clearSave();
        InventorySystem.initNewGame();
        EventBus.emit('ui:toast', { message: t('toast.corrupt_reset'), color: '#f87171' });
      }
    }

    this.cameras.main.fadeOut(220, 7, 10, 18);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.start(SCENE_KEYS.game);
      this.scene.launch(SCENE_KEYS.ui);
      this.scene.bringToTop(SCENE_KEYS.ui);
    });
  }

  update(_time: number, delta: number): void {
    const dt = delta / 1000;
    for (const m of this.motes) {
      m.rect.y -= m.speed * dt;
      if (m.rect.y < -12) {
        m.rect.y = GAME_HEIGHT + 12;
        m.rect.x = Phaser.Math.Between(0, GAME_WIDTH);
      }
    }
  }
}
