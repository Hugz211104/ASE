import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS } from '../config/constants';
import { EventBus } from '../core/EventBus';
import { I18n, t } from '../core/I18n';
import { SaveSystem } from '../core/SaveSystem';
import { InventorySystem } from '../items/InventorySystem';
import { bindClick, escHtml, getUiLayer } from '../ui/UiDom';

interface LightMote {
  rect: Phaser.GameObjects.Rectangle;
  speed: number;
}

export class TitleScene extends Phaser.Scene {
  private readonly motes: LightMote[] = [];
  private uiEl?: HTMLDivElement;
  private starting = false;
  private confirmReset = false;

  constructor() { super(SCENE_KEYS.title); }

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
        size, size * 3,
        i % 3 === 0 ? 0xe0fbfc : 0x4cc9f0,
        Phaser.Math.FloatBetween(0.24, 0.65),
      );
      this.motes.push({ rect, speed: Phaser.Math.FloatBetween(24, 72) });
    }

    this.uiEl = document.createElement('div');
    this.uiEl.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;';
    getUiLayer().appendChild(this.uiEl);
    this.renderDom();

    this.input.keyboard?.on('keydown-ENTER', this.onKeyStart, this);
    this.input.keyboard?.on('keydown-SPACE', this.onKeyStart, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  private readonly onKeyStart = (): void => { this.launchGame(false); };

  private renderDom(): void {
    if (!this.uiEl) return;
    const hasSave = SaveSystem.hasSave();
    const rec = SaveSystem.load();
    const langLabel = I18n.getLang() === 'vi' ? '🌐 VI / EN' : '🌐 EN / VI';

    this.uiEl.innerHTML = `
      <button class="as-btn purple" data-act="lang" style="position:absolute;top:12px;right:14px">${langLabel}</button>
      <div style="font-size:clamp(26px, 6.2vw, 48px);font-weight:900;color:#e0fbfc;letter-spacing:3px;text-align:center;text-shadow:0 4px 18px rgba(76,201,240,0.45)">AETHER SPIRE</div>
      <div style="font-size:clamp(11px, 2.2vw, 15px);font-weight:700;color:#4cc9f0;letter-spacing:1.2px;text-align:center;padding:0 14px;margin:4px 0 clamp(12px, 4vh, 38px)">${escHtml(t('title.subtitle'))}</div>
      <button class="as-btn" data-act="start" style="width:min(280px, 78vw);padding:clamp(9px, 2vh, 13px) 0;font-size:clamp(16px, 3.5vw, 20px);border-width:2px;box-shadow:0 0 24px rgba(76,201,240,0.35)">${escHtml(t('title.start'))}</button>
      <button class="as-btn ${this.confirmReset ? 'red' : 'gold'}" data-act="new" style="width:min(220px, 64vw);padding:8px 0;font-size:13.5px;margin-top:10px">${escHtml(this.confirmReset ? t('title.confirm_reset') : t('title.new'))}</button>
      <div class="as-card" style="margin-top:clamp(12px, 3.5vh, 34px);padding:8px 18px;font-size:clamp(11.5px, 2.2vw, 14px);font-weight:700;color:#fde047;border-color:#3b4d70;text-align:center">${escHtml(t('title.records', { floor: rec.bestFloor, kills: rec.bestKills }))}</div>
      <div style="position:absolute;bottom:10px;font-size:12px;color:#cbd5e1;text-align:center;padding:0 12px">${escHtml(hasSave ? t('title.hint_save') : t('title.hint_new'))}</div>`;

    bindClick(this.uiEl.querySelector('[data-act="lang"]'), () => { I18n.toggleLang(); this.renderDom(); });
    bindClick(this.uiEl.querySelector('[data-act="start"]'), () => this.launchGame(false));
    bindClick(this.uiEl.querySelector('[data-act="new"]'), () => {
      if (hasSave && !this.confirmReset) { this.confirmReset = true; this.renderDom(); return; }
      this.launchGame(true);
    });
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

    this.uiEl?.remove();
    this.uiEl = undefined;
    this.cameras.main.fadeOut(200, 7, 10, 18);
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
      if (m.rect.y < -12) { m.rect.y = GAME_HEIGHT + 12; m.rect.x = Phaser.Math.Between(0, GAME_WIDTH); }
    }
  }

  private cleanup(): void {
    this.input.keyboard?.off('keydown-ENTER', this.onKeyStart, this);
    this.input.keyboard?.off('keydown-SPACE', this.onKeyStart, this);
    this.uiEl?.remove();
    this.uiEl = undefined;
  }
}
