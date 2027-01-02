import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { ALL_HERO_CLASS_IDS, HERO_CLASSES, type HeroClassId } from '../config/heroClasses';
import { SCENE_KEYS } from '../config/constants';
import { CloudAuthService } from '../core/CloudAuthService';
import { CloudSaveService } from '../core/CloudSaveService';
import { EventBus } from '../core/EventBus';
import { isFullscreen, onFullscreenChange, toggleFullscreen } from '../core/Fullscreen';
import { I18n, t } from '../core/I18n';
import { SaveSystem } from '../core/SaveSystem';
import { InventorySystem } from '../items/InventorySystem';
import { AuthModalOverlay } from '../ui/AuthModalOverlay';
import { startLazyScene } from './LazySceneLoader';
import { MultiplayerLobbyOverlay } from '../ui/MultiplayerLobbyOverlay';
import { WorldManager } from '../world/WorldManager';
import { MapReviewOverlay } from '../ui/MapReviewOverlay';
import { TutorialGuideOverlay } from '../ui/TutorialGuideOverlay';
import { bindClick, escHtml, getUiLayer } from '../ui/UiDom';

interface LightMote {
  rect: Phaser.GameObjects.Rectangle;
  speed: number;
}

export class TitleScene extends Phaser.Scene {
  private readonly motes: LightMote[] = [];
  private gridG?: Phaser.GameObjects.Graphics;
  private uiEl?: HTMLDivElement;
  private guideOverlay?: TutorialGuideOverlay;
  private mapReviewOverlay?: MapReviewOverlay;
  private authModal?: AuthModalOverlay;
  private mpLobby?: MultiplayerLobbyOverlay;
  private starting = false;
  private confirmReset = false;
  private selectedClass: HeroClassId = 'longsword';
  private unsubFs?: () => void;
  private unsubAuth?: () => void;
  private unsubSync?: () => void;

  private readonly onResize = (): void => {
    this.redrawBgGrid();
  };

  constructor() { super(SCENE_KEYS.title); }

  private redrawBgGrid(): void {
    if (!this.gridG) return;
    const sw = this.scale.width;
    const sh = this.scale.height;
    this.gridG.clear();
    this.gridG.lineStyle(1, 0x1e2d4d, 0.38);
    for (let x = 0; x < sw; x += 32) this.gridG.lineBetween(x, 0, x, sh);
    for (let y = 0; y < sh; y += 32) this.gridG.lineBetween(0, y, sw, y);
  }

  create(): void {
    this.starting = false;
    this.confirmReset = false;
    this.motes.length = 0;
    this.cameras.main.setBackgroundColor(0x070a12);

    this.gridG = this.add.graphics();
    this.redrawBgGrid();
    this.scale.on('resize', this.onResize);

    const sw = this.scale.width;
    const sh = this.scale.height;
    for (let i = 0; i < 38; i += 1) {
      const size = Phaser.Math.Between(2, 4);
      const rect = this.add.rectangle(
        Phaser.Math.Between(0, sw),
        Phaser.Math.Between(0, sh),
        size, size * 3,
        i % 3 === 0 ? 0xe0fbfc : 0x4cc9f0,
        Phaser.Math.FloatBetween(0.24, 0.65),
      );
      this.motes.push({ rect, speed: Phaser.Math.FloatBetween(24, 72) });
    }

    this.uiEl = document.createElement('div');
    this.uiEl.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:auto;';
    getUiLayer().appendChild(this.uiEl);
    this.guideOverlay = new TutorialGuideOverlay(this, () => this.guideOverlay?.hide());
    this.mapReviewOverlay = new MapReviewOverlay(this, () => this.mapReviewOverlay?.hide());
    this.authModal = new AuthModalOverlay(() => this.renderDom());
    this.mpLobby = new MultiplayerLobbyOverlay(
      () => this.selectedClass,
      () => this.launchGame(false),
      () => this.renderDom(),
    );
    this.renderDom();
    this.unsubFs = onFullscreenChange(() => this.renderDom());
    this.unsubAuth = CloudAuthService.onChange(() => {
      const u = CloudAuthService.getUser();
      if (u?.preferredClass && ALL_HERO_CLASS_IDS.includes(u.preferredClass as HeroClassId)) {
        this.selectedClass = u.preferredClass as HeroClassId;
      }
      this.renderDom();
    });
    this.unsubSync = CloudSaveService.onStatusChange(() => this.renderDom());
    void CloudAuthService.init();

    this.input.keyboard?.on('keydown-ENTER', this.onKeyStart, this);
    this.input.keyboard?.on('keydown-SPACE', this.onKeyStart, this);
    this.input.keyboard?.on('keydown-ESC', this.onKeyEsc, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  private readonly onKeyStart = (): void => {
    if (this.guideOverlay?.isOpen || this.mapReviewOverlay?.isOpen || this.authModal?.isOpen || this.mpLobby?.isOpen) return;
    this.launchGame(false);
  };

  private readonly onKeyEsc = (): void => {
    if (this.mpLobby?.isOpen) this.mpLobby.hide();
    else if (this.authModal?.isOpen) this.authModal.hide();
    else if (this.mapReviewOverlay?.isOpen) this.mapReviewOverlay.hide();
    else if (this.guideOverlay?.isOpen) this.guideOverlay.hide();
  };

  private renderDom(): void {
    if (!this.uiEl) return;
    const hasSave = SaveSystem.hasSave();
    const rec = SaveSystem.load();
    const cloudUser = CloudAuthService.getUser();
    const syncStatus = CloudSaveService.getStatus();
    const vi = I18n.getLang() === 'vi';
    const langLabel = vi ? 'VI / EN' : 'EN / VI';
    const fsActive = isFullscreen();
    const fsLabel = vi
      ? (fsActive ? 'THOÁT FULL' : 'TOÀN MÀN HÌNH')
      : (fsActive ? 'EXIT FULL' : 'FULLSCREEN');
    const syncBadge = syncStatus === 'syncing'
      ? (vi ? '⏳ ĐANG ĐỒNG BỘ' : '⏳ SYNCING')
      : syncStatus === 'error'
        ? (vi ? '⚠ LỖI LƯU CLOUD' : '⚠ CLOUD ERROR')
        : (vi ? '✓ ĐÃ ĐỒNG BỘ' : '✓ SYNCED');

    this.uiEl.innerHTML = `
      <div style="position:absolute;top:12px;left:14px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
        ${cloudUser
          ? `<div class="as-card" style="padding:4px 10px;font-size:11.5px;color:#a7f3d0;border:1px solid #34d399;background:rgba(6,44,36,0.9);">☁ ${escHtml(cloudUser.displayName)} · <span style="color:#fde68a">${escHtml(syncBadge)}</span></div>
             <button class="as-btn" data-act="sync" style="font-size:11.5px;padding:4px 8px;">↻ ${vi ? 'ĐỒNG BỘ' : 'SYNC'}</button>
             <button class="as-btn" data-act="signout" style="font-size:11.5px;padding:4px 9px;">${vi ? 'ĐĂNG XUẤT' : 'SIGN OUT'}</button>`
          : `<div class="as-card" style="padding:4px 10px;font-size:11.5px;color:#cbd5e1;border:1px solid #475569;background:rgba(15,23,42,0.88);">👤 ${vi ? 'KHÁCH (LOCAL)' : 'GUEST (LOCAL)'}</div>
             <button class="as-btn gold" data-act="auth" style="font-size:11.5px;padding:4px 10px;">🔑 ${vi ? 'ĐĂNG NHẬP / ĐĂNG KÝ' : 'SIGN IN / UP'}</button>`}
      </div>
      <div style="position:absolute;top:12px;right:14px;display:flex;gap:8px">
        <button class="as-btn ${fsActive ? 'gold' : ''}" data-act="fs">⛶ ${fsLabel}</button>
        <button class="as-btn" data-act="lang"><img class="as-inline-px" src="assets/icons/raven/grimoire.png" alt="" />${langLabel}</button>
      </div>
      <div style="display:flex;align-items:center;gap:12px;justify-content:center">
        <img class="as-wpn-thumb" src="assets/icons/weapons/h10.png" style="width:44px;height:44px" alt="" />
        <div style="font-size:clamp(28px, 6.2vw, 52px);font-weight:700;color:#fef3c7;letter-spacing:3px;text-align:center;text-shadow:3px 4px 0 #1c1231, 0 0 18px rgba(244,180,27,0.45)">AETHER SPIRE</div>
        <img class="as-wpn-thumb" src="assets/icons/weapons/h10.png" style="width:44px;height:44px;transform:scaleX(-1)" alt="" />
      </div>
      <div class="as-modal-title" style="font-size:clamp(12px, 2vw, 15px);margin:8px 0 10px">${escHtml(t('title.subtitle'))}</div>
      <div style="width:min(680px, 92vw);margin-bottom:12px;padding:6px 8px;background:rgba(14,10,28,0.86);border:2px solid #7c6238">
        <div style="font-size:11px;font-weight:800;color:#fde68a;text-align:center;margin-bottom:6px">CHỌN CLASS NHÂN VẬT (KHÓA MODEL • VŨ KHÍ • CÂY KỸ NĂNG RIÊNG)</div>
        <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(104px, 1fr));gap:5px;max-height:26vh;overflow-y:auto">
          ${ALL_HERO_CLASS_IDS.map((cid) => {
            const c = HERO_CLASSES[cid];
            const sel = cid === this.selectedClass;
            return `<button type="button" data-pick-class="${cid}" style="display:flex;flex-direction:column;align-items:center;padding:4px 3px;background:${sel ? 'rgba(66,32,6,0.82)' : 'rgba(20,15,38,0.9)'};border:2px solid ${sel ? '#facc15' : '#475569'};color:#f8eed8;cursor:pointer">
              <img src="${c.portraitUrl}" alt="" style="width:28px;height:28px;object-fit:contain;image-rendering:pixelated" />
              <span style="font-size:10px;font-weight:800;color:${sel ? '#fef08a' : c.accentCss};margin-top:2px">${escHtml(c.nameVi)}</span>
              <span style="font-size:8.5px;color:#94a3b8">${escHtml(c.weaponLabelVi)}</span>
            </button>`;
          }).join('')}
        </div>
      </div>
      <button class="as-btn gold" data-act="start" style="width:min(280px, 78vw);font-size:clamp(17px, 3.5vw, 22px)"><img class="as-inline-px" src="assets/icons/raven/swords.png" style="width:20px;height:20px" alt="" />${escHtml(t('title.start'))}</button>
      <button class="as-btn ${this.confirmReset ? 'red' : ''}" data-act="new" style="width:min(220px, 64vw);font-size:14px;margin-top:10px">${escHtml(this.confirmReset ? t('title.confirm_reset') : t('title.new'))}</button>
      <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;justify-content:center">
        <button class="as-btn" data-act="guide-deflect" style="font-size:12.5px">🛡 ${I18n.getLang() === 'vi' ? 'HƯỚNG DẪN ĐỠ & DEFLECT' : 'BLOCK & DEFLECT GUIDE'}</button>
        <button class="as-btn" data-act="guide-kbd" style="font-size:12.5px">⌨ ${I18n.getLang() === 'vi' ? 'BẢNG PHÍM TẮT' : 'KEYBOARD CONTROLS'}</button>
        <button class="as-btn" data-act="open-editor" style="font-size:12.5px">🛠 ${I18n.getLang() === 'vi' ? 'TẠO MAP (KÉO-THẢ)' : 'MAP EDITOR'}</button>
        <button class="as-btn gold" data-act="open-map-review" style="font-size:12.5px">🗺 ${I18n.getLang() === 'vi' ? 'REVIEW MAP' : 'MAP REVIEW'}</button>
        <button class="as-btn" data-act="open-mp" style="font-size:12.5px;border-color:#38bdf8;color:#e0f2fe">☁ ${vi ? 'MULTIPLAYER ONLINE' : 'MULTIPLAYER'}</button>
      </div>
      <div class="as-card" style="margin-top:clamp(10px, 2.5vh, 22px);padding:4px 16px;font-size:clamp(12px, 2.2vw, 14px);font-weight:700;color:#fde68a;text-align:center">${escHtml(t('title.records', { floor: rec.bestFloor, kills: rec.bestKills }))}</div>
      <div style="position:absolute;bottom:10px;font-size:12.5px;color:#e0c389;text-align:center;padding:0 12px;text-shadow:1px 1px 0 #120a24">${escHtml(hasSave ? t('title.hint_save') : t('title.hint_new'))}</div>`;

    this.uiEl.querySelectorAll<HTMLElement>('[data-pick-class]').forEach((el) => {
      bindClick(el, () => {
        this.selectedClass = el.dataset.pickClass as HeroClassId;
        this.renderDom();
      });
    });
    bindClick(this.uiEl.querySelector('[data-act="auth"]'), () => {
      AudioManager.unlock();
      AudioManager.playUiClick();
      this.authModal?.show('signin');
    });
    bindClick(this.uiEl.querySelector('[data-act="sync"]'), () => {
      AudioManager.unlock();
      AudioManager.playUiClick();
      void CloudSaveService.manualSyncNow().then(() => this.renderDom());
    });
    bindClick(this.uiEl.querySelector('[data-act="signout"]'), () => {
      AudioManager.unlock();
      AudioManager.playUiClick();
      void CloudAuthService.signOut();
    });
    bindClick(this.uiEl.querySelector('[data-act="open-mp"]'), () => {
      AudioManager.unlock();
      AudioManager.playUiClick();
      this.mpLobby?.show();
    });
    bindClick(this.uiEl.querySelector('[data-act="fs"]'), () => { void toggleFullscreen(); });
    bindClick(this.uiEl.querySelector('[data-act="lang"]'), () => {
      I18n.toggleLang();
      this.renderDom();
      this.guideOverlay?.refreshIfOpen();
      this.mapReviewOverlay?.refreshIfOpen();
      this.authModal?.refreshIfOpen();
      this.mpLobby?.refreshIfOpen();
    });
    bindClick(this.uiEl.querySelector('[data-act="guide-deflect"]'), () => {
      AudioManager.unlock();
      AudioManager.playUiClick();
      this.guideOverlay?.show('tutorial', 1);
    });
    bindClick(this.uiEl.querySelector('[data-act="guide-kbd"]'), () => {
      AudioManager.unlock();
      AudioManager.playUiClick();
      this.guideOverlay?.show('keyboard');
    });
    bindClick(this.uiEl.querySelector('[data-act="open-editor"]'), () => {
      AudioManager.unlock();
      AudioManager.playUiClick();
      void startLazyScene(this, 'MapEditorScene');
    });
    bindClick(this.uiEl.querySelector('[data-act="open-map-review"]'), () => {
      AudioManager.unlock();
      AudioManager.playUiClick();
      this.mapReviewOverlay?.show();
    });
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
      if (CloudAuthService.isAuthenticated()) {
        void CloudSaveService.clearActiveUserSave();
      }
      InventorySystem.initNewGame(this.selectedClass);
      WorldManager.initializeNewWorld();
    } else {
      const loadRes = SaveSystem.loadSnapshotDetailed();
      if (loadRes.snapshot) {
        const hadCorrupt = InventorySystem.loadSnapshot(loadRes.snapshot);
        WorldManager.hydrateFromSave(loadRes.snapshot.worldState);
        if (hadCorrupt || loadRes.status === 'migrated' || loadRes.status === 'recovered_from_backup') {
          SaveSystem.saveSnapshot(InventorySystem.toSnapshot());
          if (hadCorrupt || loadRes.status === 'recovered_from_backup') {
            EventBus.emit('ui:toast', { message: t('toast.corrupt_clean'), color: '#facc15' });
          }
        }
      } else if (loadRes.status === 'not_found') {
        InventorySystem.initNewGame(this.selectedClass);
        WorldManager.initializeNewWorld();
      } else {
        // Never silently wipe corrupted or unsupported future save data
        this.starting = false;
        EventBus.emit('ui:toast', {
          message: loadRes.error ?? t('toast.corrupt_reset'),
          color: '#f87171',
        });
        return;
      }
    }

    this.guideOverlay?.destroy();
    this.guideOverlay = undefined;
    this.mapReviewOverlay?.destroy();
    this.mapReviewOverlay = undefined;
    this.authModal?.destroy();
    this.authModal = undefined;
    this.mpLobby?.destroy();
    this.mpLobby = undefined;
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
    const sw = this.scale.width;
    const sh = this.scale.height;
    for (const m of this.motes) {
      m.rect.y -= m.speed * dt;
      if (m.rect.y < -12) { m.rect.y = sh + 12; m.rect.x = Phaser.Math.Between(0, sw); }
    }
  }

  private cleanup(): void {
    this.scale.off('resize', this.onResize);
    this.unsubFs?.();
    this.unsubAuth?.();
    this.unsubSync?.();
    this.input.keyboard?.off('keydown-ENTER', this.onKeyStart, this);
    this.input.keyboard?.off('keydown-SPACE', this.onKeyStart, this);
    this.input.keyboard?.off('keydown-ESC', this.onKeyEsc, this);
    this.guideOverlay?.destroy();
    this.guideOverlay = undefined;
    this.mapReviewOverlay?.destroy();
    this.mapReviewOverlay = undefined;
    this.authModal?.destroy();
    this.authModal = undefined;
    this.mpLobby?.destroy();
    this.mpLobby = undefined;
    this.uiEl?.remove();
    this.uiEl = undefined;
  }
}
