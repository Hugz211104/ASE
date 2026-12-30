import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants';
import { EventBus } from '../core/EventBus';
import { SaveSystem } from '../core/SaveSystem';
import { InventorySystem } from '../items/InventorySystem';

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
    this.cameras.main.setBackgroundColor(0x070a12);

    const g = this.add.graphics();
    g.lineStyle(1, 0x1e2d4d, 0.35);
    for (let x = 0; x < GAME_WIDTH; x += 32) g.lineBetween(x, 0, x, GAME_HEIGHT);
    for (let y = 0; y < GAME_HEIGHT; y += 32) g.lineBetween(0, y, GAME_WIDTH, y);

    for (let i = 0; i < 32; i += 1) {
      const size = Phaser.Math.Between(2, 4);
      const rect = this.add.rectangle(
        Phaser.Math.Between(0, GAME_WIDTH),
        Phaser.Math.Between(0, GAME_HEIGHT),
        size,
        size * 3,
        i % 3 === 0 ? 0xe0fbfc : 0x4cc9f0,
        Phaser.Math.FloatBetween(0.22, 0.62),
      );
      this.motes.push({ rect, speed: Phaser.Math.FloatBetween(24, 72) });
    }

    this.add
      .text(GAME_WIDTH / 2, 84, 'AETHER SPIRE', {
        fontFamily: 'monospace',
        fontSize: '26px',
        fontStyle: 'bold',
        color: '#e0fbfc',
        stroke: '#0b1020',
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, 114, 'SEMI-OPEN WORLD PIXEL ACTION RPG', {
        fontFamily: 'monospace',
        fontSize: '9.5px',
        color: '#4cc9f0',
      })
      .setOrigin(0.5);

    const hasSave = SaveSystem.hasSave();

    // Primary ENTER SPIRE button (continues save if present, else starts new)
    const btnBg = this.add
      .rectangle(GAME_WIDTH / 2, 184, 198, 38, 0x0d1b2a, 0.94)
      .setStrokeStyle(2, 0x4cc9f0, 1)
      .setInteractive({ useHandCursor: true });
    const btnText = this.add
      .text(GAME_WIDTH / 2, 184, 'ENTER SPIRE', {
        fontFamily: 'monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    this.tweens.add({ targets: btnBg, alpha: 0.76, scaleX: 1.03, scaleY: 1.04, duration: 850, yoyo: true, repeat: -1 });
    btnBg.on('pointerover', () => { btnBg.setFillStyle(0x4cc9f0, 0.25); btnText.setColor('#e0fbfc'); });
    btnBg.on('pointerout', () => { btnBg.setFillStyle(0x0d1b2a, 0.94); btnText.setColor('#ffffff'); });
    btnBg.on('pointerdown', () => this.launchGame(false));

    // Secondary NEW GAME button (double-click confirm if save exists)
    const newBg = this.add
      .rectangle(GAME_WIDTH / 2, 232, 166, 26, 0x131d33, 0.92)
      .setStrokeStyle(1, 0xf4c542, 0.8)
      .setInteractive({ useHandCursor: true });
    const newText = this.add
      .text(GAME_WIDTH / 2, 232, 'NEW GAME', {
        fontFamily: 'monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#f4c542',
      })
      .setOrigin(0.5);
    newBg.on('pointerover', () => newBg.setFillStyle(0xf4c542, 0.22));
    newBg.on('pointerout', () => newBg.setFillStyle(0x131d33, 0.92));
    newBg.on('pointerdown', () => {
      AudioManager.unlock();
      if (hasSave && !this.confirmReset) {
        this.confirmReset = true;
        newText.setText('CONFIRM RESET?').setColor('#ff4d6d');
        newBg.setStrokeStyle(1.5, 0xff4d6d, 1);
        AudioManager.playUiClick();
        return;
      }
      this.launchGame(true);
    });

    const rec = SaveSystem.load();
    this.add
      .rectangle(GAME_WIDTH / 2, 290, 240, 36, 0x0b1020, 0.86)
      .setStrokeStyle(1, 0x3b4d70, 0.8);
    this.add
      .text(GAME_WIDTH / 2, 290, `BEST FLOOR: F${rec.bestFloor}   •   TOTAL KILLS: ${rec.bestKills}`, {
        fontFamily: 'monospace',
        fontSize: '8.5px',
        color: '#f4c542',
      })
      .setOrigin(0.5);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 22, hasSave ? 'Save found — ENTER SPIRE resumes progress' : 'Press ENTER or Click ENTER SPIRE', {
        fontFamily: 'monospace',
        fontSize: '8px',
        color: '#64748b',
      })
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
            EventBus.emit('ui:toast', { message: 'Corrupt items removed from save.', color: '#facc15' });
          }
        } else {
          InventorySystem.initNewGame();
        }
      } catch {
        SaveSystem.clearSave();
        InventorySystem.initNewGame();
        EventBus.emit('ui:toast', { message: 'Save corrupted — started fresh!', color: '#f87171' });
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
