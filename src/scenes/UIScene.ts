import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BgmSynth } from '../audio/BgmSynth';
import { SCENE_KEYS, type ZoneId } from '../config/constants';
import { BIOME_CONFIGS, TIME_CONFIGS, WEATHER_CONFIGS, type EnvironmentState } from '../config/environmentConfig';
import { EventBus, type BossStatsPayload, type ComboHitPayload, type MinimapUpdatePayload, type PlayerStatsPayload } from '../core/EventBus';
import { I18n, t } from '../core/I18n';
import { BlacksmithOverlay } from '../ui/BlacksmithOverlay';
import { FloorSelectOverlay } from '../ui/FloorSelectOverlay';
import { InventoryOverlay } from '../ui/InventoryOverlay';
import { MobileControls } from '../ui/MobileControls';
import { SaoHud } from '../ui/SaoHud';
import { SaoOverlays } from '../ui/SaoOverlays';
import { getUiLayer } from '../ui/UiDom';
import { WorldEventOverlay } from '../ui/WorldEventOverlay';
import { WorldMinimap } from '../ui/WorldMinimap';
import { WorldManager } from '../world/WorldManager';

export class UIScene extends Phaser.Scene {
  private minimap!: WorldMinimap;
  private toastEl!: HTMLDivElement;
  private controlsEl!: HTMLDivElement;
  private clockEl!: HTMLDivElement;
  private worldEventOverlay!: WorldEventOverlay;
  private unsubClockTick?: () => void;
  private saoHud!: SaoHud;
  private overlays!: SaoOverlays;
  private inventoryOverlay!: InventoryOverlay;
  private blacksmithOverlay!: BlacksmithOverlay;
  private floorSelectOverlay!: FloorSelectOverlay;
  private mobileControls!: MobileControls;
  private toastTimer?: number;
  private lastZonePayload?: { zone: ZoneId; floor: number; biomeName: string; env: EnvironmentState };

  private readonly onTabPrevent = (e: KeyboardEvent): void => {
    if (e.key === 'Tab') { e.preventDefault(); this.toggleModal('inventory'); }
  };

  constructor() { super(SCENE_KEYS.ui); }

  create(): void {
    const layer = getUiLayer();
    this.minimap = new WorldMinimap(this);
    this.saoHud = new SaoHud(this);
    this.inventoryOverlay = new InventoryOverlay(this, () => this.toggleModal('inventory', false));
    this.blacksmithOverlay = new BlacksmithOverlay(this, () => this.toggleModal('blacksmith', false));
    this.floorSelectOverlay = new FloorSelectOverlay(this, () => this.toggleModal('floor', false));
    this.overlays = new SaoOverlays(
      this,
      () => this.togglePause(false),
      () => { this.overlays.hidePause(); this.toggleModal('inventory', true); },
      () => { this.overlays.hidePause(); EventBus.emit('world:save_and_title', {}); },
      () => { this.overlays.hideGameOver(); EventBus.emit('world:respawn_town', {}); },
    );
    this.mobileControls = new MobileControls({
      onOpenInventory: () => this.handleInvKey(),
      onOpenSkills: () => this.handleSkillsKey(),
      onOpenMenu: () => this.handleEscKey(),
    });

    this.controlsEl = document.createElement('div');
    this.controlsEl.className = 'as-controls-bar';
    this.controlsEl.textContent = t('hud.controls');

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'as-toast';
    this.toastEl.style.opacity = '0';

    this.clockEl = document.createElement('div');
    this.clockEl.id = 'as-world-clock';
    this.clockEl.style.cssText =
      'position:absolute;top:10px;left:50%;transform:translateX(-50%);background:rgba(13,18,34,0.88);border:1.5px solid #d4a34a;border-radius:4px;padding:3px 10px;font-size:12px;font-weight:700;color:#fef3c7;letter-spacing:0.8px;text-shadow:1px 1px 0 #120a24;pointer-events:none;white-space:nowrap;';
    this.clockEl.textContent = WorldManager.clock.getHudLabel();
    this.unsubClockTick = WorldManager.clock.onMinuteTick(() => {
      if (this.clockEl) this.clockEl.textContent = WorldManager.clock.getHudLabel();
    });

    layer.append(this.controlsEl, this.toastEl, this.clockEl);
    this.worldEventOverlay = new WorldEventOverlay();

    window.addEventListener('keydown', this.onTabPrevent);
    this.input.keyboard?.on('keydown-ESC', this.handleEscKey, this);
    this.input.keyboard?.on('keydown-I', this.handleInvKey, this);
    this.input.keyboard?.on('keydown-K', this.handleSkillsKey, this);
    this.input.keyboard?.on('keydown-M', this.handleMuteKey, this);
    this.input.keyboard?.on('keydown', this.unlockAudio, this);
    this.input.on('pointerdown', this.unlockAudio, this);

    EventBus.on('zone:changed', this.handleZoneChanged, this);
    EventBus.on('minimap:update', this.handleMinimapUpdate, this);
    EventBus.on('player:stats', this.handlePlayerStats, this);
    EventBus.on('boss:stats', this.handleBossStats, this);
    EventBus.on('combat:combo', this.handleComboHit, this);
    EventBus.on('floor:cleared', this.handleFloorCleared, this);
    EventBus.on('player:died', this.handlePlayerDied, this);
    EventBus.on('ui:open_inventory', this.handleOpenInv, this);
    EventBus.on('ui:open_blacksmith', this.handleOpenSmith, this);
    EventBus.on('ui:open_floor_select', this.handleOpenFloor, this);
    EventBus.on('inventory:changed', this.handleInventoryChanged, this);
    EventBus.on('lang:changed', this.handleLangChanged, this);
    EventBus.on('ui:toast', this.handleToastEvent, this);
    EventBus.on('ui:interact_hint', this.handleInteractHint, this);

    const z = EventBus.getLastZone(); if (z) this.handleZoneChanged(z);
    const m = EventBus.getLastMinimap(); if (m) this.handleMinimapUpdate(m);
    const s = EventBus.getLastPlayerStats(); if (s) this.handlePlayerStats(s);
    const b = EventBus.getLastBossStats(); if (b) this.handleBossStats(b);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  update(_time: number, delta: number): void { this.saoHud.update(delta); }
  private unlockAudio(): void { AudioManager.unlock(); }
  private handleMuteKey(): void { AudioManager.unlock(); AudioManager.toggleMute(); this.saoHud.refreshMuteBadge(); }
  private handleInvKey(): void {
    if (this.overlays.isGameOver) return;
    if (this.inventoryOverlay.isOpen && this.inventoryOverlay.currentTab === 'skills') {
      this.inventoryOverlay.showTab('gear');
      return;
    }
    if (!this.inventoryOverlay.isOpen) {
      this.overlays.hidePause();
      this.closeAllModals();
      this.inventoryOverlay.showTab('gear');
      this.setGamePaused(true);
      return;
    }
    this.toggleModal('inventory', false);
  }
  private handleSkillsKey(): void {
    if (this.overlays.isGameOver) return;
    if (this.inventoryOverlay.isOpen && this.inventoryOverlay.currentTab === 'skills') {
      this.toggleModal('inventory', false);
      return;
    }
    this.overlays.hidePause();
    this.closeAllModals();
    this.inventoryOverlay.showTab('skills');
    this.setGamePaused(true);
  }
  private handleOpenInv(): void { this.toggleModal('inventory', true); }
  private handleOpenSmith(): void { this.toggleModal('blacksmith', true); }
  private handleOpenFloor(): void { this.toggleModal('floor', true); }
  private handleInventoryChanged(): void {
    this.saoHud.refreshWeaponBadge();
    this.mobileControls.refreshSkills();
    this.inventoryOverlay.refreshIfOpen();
    this.blacksmithOverlay.refreshIfOpen();
  }
  private handleComboHit(p: ComboHitPayload): void { this.saoHud.showCombo(p); }

  private handleLangChanged(): void {
    this.controlsEl.textContent = t('hud.controls');
    this.saoHud.refreshLang();
    this.mobileControls.refreshLang();
    this.minimap.refreshLang();
    this.overlays.refreshLang();
    this.inventoryOverlay.refreshIfOpen();
    this.blacksmithOverlay.refreshIfOpen();
    this.floorSelectOverlay.refreshIfOpen();
    if (this.lastZonePayload) this.updateZoneLabel(this.lastZonePayload);
  }

  private anyModalOpen(): boolean {
    return this.inventoryOverlay.isOpen || this.blacksmithOverlay.isOpen || this.floorSelectOverlay.isOpen;
  }

  private closeAllModals(): void {
    this.inventoryOverlay.hide();
    this.blacksmithOverlay.hide();
    this.floorSelectOverlay.hide();
  }

  private handleEscKey(): void {
    if (this.overlays.isGameOver) return;
    if (this.anyModalOpen()) { this.closeAllModals(); this.setGamePaused(false); return; }
    this.togglePause(!this.overlays.isPaused);
  }

  private toggleModal(which: 'inventory' | 'blacksmith' | 'floor', force?: boolean): void {
    if (this.overlays.isGameOver) return;
    const isOpenNow = which === 'inventory' ? this.inventoryOverlay.isOpen : which === 'blacksmith' ? this.blacksmithOverlay.isOpen : this.floorSelectOverlay.isOpen;
    const show = force ?? !isOpenNow;
    if (show) {
      this.overlays.hidePause();
      this.closeAllModals();
      if (which === 'inventory') this.inventoryOverlay.show();
      else if (which === 'blacksmith') this.blacksmithOverlay.show();
      else this.floorSelectOverlay.show();
      this.setGamePaused(true);
    } else {
      this.closeAllModals();
      this.setGamePaused(false);
    }
  }

  private togglePause(show: boolean): void {
    if (show) { this.overlays.showPause(); this.setGamePaused(true); }
    else { this.overlays.hidePause(); this.setGamePaused(false); }
  }

  private setGamePaused(paused: boolean): void {
    this.mobileControls.setModalHidden(paused || this.overlays.isGameOver);
    if (paused) {
      WorldManager.clock.pause();
      this.scene.pause(SCENE_KEYS.game);
      AudioManager.setPaused(true);
      BgmSynth.setPaused(true);
      AudioManager.playUiSlide();
    } else {
      AudioManager.setPaused(false);
      BgmSynth.setPaused(false);
      WorldManager.clock.resume();
      this.scene.resume(SCENE_KEYS.game);
      AudioManager.playUiClick();
    }
  }

  private updateZoneLabel(p: { zone: ZoneId; floor: number; biomeName: string; env: EnvironmentState }): void {
    const isVi = I18n.getLang() === 'vi';
    const bCfg = BIOME_CONFIGS[p.env.biomeId];
    const tCfg = TIME_CONFIGS[p.env.timeOfDay];
    const wCfg = WEATHER_CONFIGS[p.env.weather];
    const locTxt =
      p.zone === 'TOWN'
        ? t('biome.safe')
        : p.zone === 'BOSS_ARENA'
          ? t('biome.boss', { floor: p.floor })
          : (isVi ? bCfg.nameVi : bCfg.nameEn);
    const timeTxt = isVi ? tCfg.nameVi : tCfg.nameEn;
    const weatherTxt = isVi ? wCfg.nameVi : wCfg.nameEn;
    this.saoHud.setZoneLabel(`${t(`zone.${p.zone}`)} T${p.floor} • ${locTxt} • ${timeTxt} • ${weatherTxt}`);
  }

  private handleZoneChanged(payload: { zone: ZoneId; floor: number; biomeName: string; env: EnvironmentState }): void {
    this.lastZonePayload = payload;
    this.overlays.hideGameOver(); this.overlays.hidePause(); this.closeAllModals();
    this.mobileControls.setModalHidden(false);
    this.updateZoneLabel(payload);
  }
  private handleMinimapUpdate(p: MinimapUpdatePayload): void { this.minimap.draw(p); }
  private handlePlayerStats(s: PlayerStatsPayload): void {
    this.saoHud.drawPlayerHud(s);
    this.mobileControls.updateStats(s);
  }
  private handleBossStats(b: BossStatsPayload): void { this.saoHud.drawBossHud(b); }
  private handleFloorCleared(p: { floor: number; bossName: string }): void { this.saoHud.showFloorCleared(p.floor); }
  private handlePlayerDied(p: { floor: number; zone: ZoneId; totalKills: number; lostSummary: string }): void {
    this.closeAllModals();
    this.mobileControls.setModalHidden(true);
    this.overlays.showGameOver(p.floor, p.zone, p.totalKills, p.lostSummary);
  }
  private handleInteractHint(p: { label: string; color?: string } | null): void {
    this.mobileControls.setInteractHint(p?.label ?? null);
  }

  private handleToastEvent(p: { message: string; color: string }): void {
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastEl.textContent = p.message;
    this.toastEl.style.color = p.color;
    this.toastEl.style.opacity = '1';
    this.toastTimer = window.setTimeout(() => { this.toastEl.style.opacity = '0'; }, 1900);
  }

  private cleanup(): void {
    window.removeEventListener('keydown', this.onTabPrevent);
    this.input.keyboard?.off('keydown-ESC', this.handleEscKey, this);
    this.input.keyboard?.off('keydown-I', this.handleInvKey, this);
    this.input.keyboard?.off('keydown-K', this.handleSkillsKey, this);
    this.input.keyboard?.off('keydown-M', this.handleMuteKey, this);
    this.input.keyboard?.off('keydown', this.unlockAudio, this);
    this.input.off('pointerdown', this.unlockAudio, this);
    AudioManager.setPaused(false);
    EventBus.off('zone:changed', this.handleZoneChanged, this);
    EventBus.off('minimap:update', this.handleMinimapUpdate, this);
    EventBus.off('player:stats', this.handlePlayerStats, this);
    EventBus.off('boss:stats', this.handleBossStats, this);
    EventBus.off('combat:combo', this.handleComboHit, this);
    EventBus.off('floor:cleared', this.handleFloorCleared, this);
    EventBus.off('player:died', this.handlePlayerDied, this);
    EventBus.off('ui:open_inventory', this.handleOpenInv, this);
    EventBus.off('ui:open_blacksmith', this.handleOpenSmith, this);
    EventBus.off('ui:open_floor_select', this.handleOpenFloor, this);
    EventBus.off('inventory:changed', this.handleInventoryChanged, this);
    EventBus.off('lang:changed', this.handleLangChanged, this);
    EventBus.off('ui:toast', this.handleToastEvent, this);
    EventBus.off('ui:interact_hint', this.handleInteractHint, this);
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.unsubClockTick?.();
    this.unsubClockTick = undefined;
    WorldManager.clock.resume();
    this.controlsEl.remove();
    this.toastEl.remove();
    this.clockEl?.remove();
    this.worldEventOverlay?.destroy();
    this.mobileControls.destroy();
    this.inventoryOverlay.destroy(); this.blacksmithOverlay.destroy(); this.floorSelectOverlay.destroy();
    this.minimap.destroy(); this.saoHud.destroy(); this.overlays.destroy();
  }
}
