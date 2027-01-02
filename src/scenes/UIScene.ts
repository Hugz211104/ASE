import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BgmSynth } from '../audio/BgmSynth';
import { SCENE_KEYS, type ZoneId } from '../config/constants';
import { BIOME_CONFIGS, TIME_CONFIGS, WEATHER_CONFIGS, type EnvironmentState } from '../config/environmentConfig';
import { getScenicPlayableMeta } from '../world/ScenicPlayableMaps';
import { EventBus, type BossStatsPayload, type ComboHitPayload, type MinimapUpdatePayload, type PlayerStatsPayload, type WeaponStrikePayload } from '../core/EventBus';
import { I18n, t } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import { BlacksmithOverlay } from '../ui/BlacksmithOverlay';
import { FloorSelectOverlay } from '../ui/FloorSelectOverlay';
import { InventoryOverlay } from '../ui/InventoryOverlay';
import { MobileControls } from '../ui/MobileControls';
import { NpcRelationshipModal } from '../ui/NpcRelationshipModal';
import { SaoHud } from '../ui/SaoHud';
import { SaoOverlays } from '../ui/SaoOverlays';
import { TimeSkipModal } from '../ui/TimeSkipModal';
import { hasSeenTutorial, markTutorialSeen, type GuideTab } from '../ui/TutorialGuideModel';
import { TutorialGuideOverlay } from '../ui/TutorialGuideOverlay';
import { getUiLayer } from '../ui/UiDom';
import { WorldEventOverlay } from '../ui/WorldEventOverlay';
import { WorldMapOverlay } from '../ui/WorldMapOverlay';
import { WorldMinimap } from '../ui/WorldMinimap';
import { WorldManager } from '../world/WorldManager';

export class UIScene extends Phaser.Scene {
  private minimap!: WorldMinimap;
  private toastEl!: HTMLDivElement;
  private controlsEl!: HTMLDivElement;
  private clockEl!: HTMLDivElement;
  private worldMapBtnEl!: HTMLButtonElement;
  private worldEventOverlay!: WorldEventOverlay;
  private worldMapOverlay!: WorldMapOverlay;
  private unsubClockTick?: () => void;
  private saoHud!: SaoHud;
  private overlays!: SaoOverlays;
  private inventoryOverlay!: InventoryOverlay;
  private blacksmithOverlay!: BlacksmithOverlay;
  private floorSelectOverlay!: FloorSelectOverlay;
  private tutorialGuideOverlay!: TutorialGuideOverlay;
  private npcRelationModal!: NpcRelationshipModal;
  private timeSkipModal!: TimeSkipModal;
  private mobileControls!: MobileControls;
  private toastTimer?: number;
  private lastWheelSwapMs = 0;
  private lastZonePayload?: { zone: ZoneId; floor: number; biomeName: string; env: EnvironmentState };

  private readonly onTabPrevent = (e: KeyboardEvent): void => {
    if (e.key === 'Tab') { e.preventDefault(); this.toggleModal('inventory'); }
  };

  private readonly onWheelSwapWeapons = (e: WheelEvent): void => {
    if (Math.abs(e.deltaY) < 4) return;
    if (this.anyModalOpen() || this.overlays.isPaused || this.overlays.isGameOver) return;
    const now = performance.now();
    if (now - this.lastWheelSwapMs < 180) return;
    if (InventorySystem.swapWeaponHands()) {
      this.lastWheelSwapMs = now;
      AudioManager.playUiClick();
      this.saoHud.triggerWeaponStrike({ hand: 'both', isFinisher: false });
    }
  };

  constructor() { super(SCENE_KEYS.ui); }

  create(): void {
    const layer = getUiLayer();
    this.minimap = new WorldMinimap(this);
    this.saoHud = new SaoHud(this);
    this.inventoryOverlay = new InventoryOverlay(this, () => this.toggleModal('inventory', false));
    this.blacksmithOverlay = new BlacksmithOverlay(this, () => this.toggleModal('blacksmith', false));
    this.floorSelectOverlay = new FloorSelectOverlay(this, () => this.toggleModal('floor', false));
    this.worldMapOverlay = new WorldMapOverlay(this, () => this.toggleModal('worldmap', false));
    this.tutorialGuideOverlay = new TutorialGuideOverlay(this, () => this.toggleModal('help', false));
    this.npcRelationModal = new NpcRelationshipModal(() => {
      this.npcRelationModal.hide();
      this.setGamePaused(false);
    });
    this.timeSkipModal = new TimeSkipModal(() => {
      this.timeSkipModal.hide();
      this.setGamePaused(false);
    });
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
    this.controlsEl.style.display = 'none';
    this.controlsEl.textContent = t('hud.controls');

    this.toastEl = document.createElement('div');
    this.toastEl.className = 'as-toast';
    this.toastEl.style.opacity = '0';

    this.clockEl = document.createElement('div');
    this.clockEl.id = 'as-world-clock';
    this.clockEl.className = 'as-world-clock';
    this.clockEl.style.cursor = 'pointer';
    this.clockEl.style.pointerEvents = 'auto';
    this.clockEl.title = 'Bấm để tua thời gian (chọn giờ 24h)';
    this.clockEl.textContent = WorldManager.clock.getHudLabel();
    this.clockEl.addEventListener('click', this.handleOpenTimeSkip);
    this.unsubClockTick = WorldManager.clock.onMinuteTick(() => {
      if (this.clockEl) this.clockEl.textContent = WorldManager.clock.getHudLabel();
    });

    this.worldMapBtnEl = document.createElement('button');
    this.worldMapBtnEl.className = 'as-wmap-btn as-wmap-minimap-btn';
    this.worldMapBtnEl.textContent = '🗺 [N]';
    this.worldMapBtnEl.title = 'Mở Bản Đồ Thế Giới [N]';
    this.worldMapBtnEl.addEventListener('click', this.handleOpenWorldMap);

    layer.append(this.controlsEl, this.toastEl, this.clockEl, this.worldMapBtnEl);
    this.worldEventOverlay = new WorldEventOverlay();

    window.addEventListener('keydown', this.onTabPrevent);
    window.addEventListener('wheel', this.onWheelSwapWeapons, { passive: true });
    this.input.keyboard?.on('keydown-ESC', this.handleEscKey, this);
    this.input.keyboard?.on('keydown-I', this.handleInvKey, this);
    this.input.keyboard?.on('keydown-K', this.handleSkillsKey, this);
    this.input.keyboard?.on('keydown-N', this.handleWorldMapKey, this);
    this.input.keyboard?.on('keydown-H', this.handleHelpKey, this);
    this.input.keyboard?.on('keydown-M', this.handleMuteKey, this);
    this.input.keyboard?.on('keydown', this.unlockAudio, this);
    this.input.on('pointerdown', this.unlockAudio, this);

    EventBus.on('zone:changed', this.handleZoneChanged, this);
    EventBus.on('minimap:update', this.handleMinimapUpdate, this);
    EventBus.on('player:stats', this.handlePlayerStats, this);
    EventBus.on('boss:stats', this.handleBossStats, this);
    EventBus.on('combat:combo', this.handleComboHit, this);
    EventBus.on('combat:weapon_strike', this.handleWeaponStrike, this);
    EventBus.on('floor:cleared', this.handleFloorCleared, this);
    EventBus.on('player:died', this.handlePlayerDied, this);
    EventBus.on('ui:open_inventory', this.handleOpenInv, this);
    EventBus.on('ui:open_blacksmith', this.handleOpenSmith, this);
    EventBus.on('ui:open_floor_select', this.handleOpenFloor, this);
    EventBus.on('ui:open_world_map', this.handleOpenWorldMap, this);
    EventBus.on('ui:open_help', this.handleOpenHelp, this);
    EventBus.on('ui:open_npc_relation', this.handleOpenNpcRelation, this);
    EventBus.on('inventory:changed', this.handleInventoryChanged, this);
    EventBus.on('lang:changed', this.handleLangChanged, this);
    EventBus.on('ui:toast', this.handleToastEvent, this);
    EventBus.on('ui:interact_hint', this.handleInteractHint, this);

    const z = EventBus.getLastZone(); if (z) this.handleZoneChanged(z);
    const m = EventBus.getLastMinimap(); if (m) this.handleMinimapUpdate(m);
    const s = EventBus.getLastPlayerStats(); if (s) this.handlePlayerStats(s);
    const b = EventBus.getLastBossStats(); if (b) this.handleBossStats(b);
    if (!hasSeenTutorial()) {
      this.time.delayedCall(350, () => {
        if (!this.anyModalOpen() && !this.overlays.isPaused && !this.overlays.isGameOver) {
          this.openHelpModal('tutorial');
        }
      });
    }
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
  private handleOpenWorldMap = (): void => { this.toggleModal('worldmap', true); };
  private handleOpenNpcRelation(p: { npcId: string }): void {
    if (this.overlays.isGameOver) return;
    this.overlays.hidePause();
    this.closeAllModals();
    this.npcRelationModal.show(p.npcId);
    this.setGamePaused(true);
  }
  private handleOpenTimeSkip = (): void => {
    if (this.overlays.isGameOver) return;
    if (this.timeSkipModal.isOpen) {
      this.timeSkipModal.hide();
      this.setGamePaused(false);
      return;
    }
    this.overlays.hidePause();
    this.closeAllModals();
    this.timeSkipModal.show();
    this.setGamePaused(true);
  };
  private handleWorldMapKey(): void {
    if (this.overlays.isGameOver) return;
    this.toggleModal('worldmap');
  }
  private handleHelpKey(): void {
    if (this.overlays.isGameOver) return;
    if (this.tutorialGuideOverlay.isOpen) {
      markTutorialSeen();
      this.toggleModal('help', false);
      return;
    }
    this.openHelpModal(hasSeenTutorial() ? 'keyboard' : 'tutorial');
  }
  private handleOpenHelp(p: { tab?: GuideTab }): void {
    if (this.overlays.isGameOver) return;
    if (this.tutorialGuideOverlay.isOpen && !p.tab) {
      markTutorialSeen();
      this.toggleModal('help', false);
      return;
    }
    this.openHelpModal(p.tab ?? (hasSeenTutorial() ? 'keyboard' : 'tutorial'));
  }
  private openHelpModal(tab: GuideTab): void {
    this.overlays.hidePause();
    this.closeAllModals();
    this.tutorialGuideOverlay.show(tab);
    this.setGamePaused(true);
  }
  private handleInventoryChanged(): void {
    this.saoHud.refreshWeaponBadge();
    this.mobileControls.refreshSkills();
    this.inventoryOverlay.refreshIfOpen();
    this.blacksmithOverlay.refreshIfOpen();
  }
  private handleComboHit(p: ComboHitPayload): void { this.saoHud.showCombo(p); }
  private handleWeaponStrike(p: WeaponStrikePayload): void { this.saoHud.triggerWeaponStrike(p); }

  private handleLangChanged(): void {
    this.controlsEl.textContent = t('hud.controls');
    this.saoHud.refreshLang();
    this.mobileControls.refreshLang();
    this.minimap.refreshLang();
    this.overlays.refreshLang();
    this.inventoryOverlay.refreshIfOpen();
    this.blacksmithOverlay.refreshIfOpen();
    this.floorSelectOverlay.refreshIfOpen();
    this.tutorialGuideOverlay.refreshIfOpen();
    if (this.lastZonePayload) this.updateZoneLabel(this.lastZonePayload);
  }

  private anyModalOpen(): boolean {
    return (
      this.inventoryOverlay.isOpen ||
      this.blacksmithOverlay.isOpen ||
      this.floorSelectOverlay.isOpen ||
      this.worldMapOverlay.isOpen ||
      this.tutorialGuideOverlay.isOpen ||
      this.npcRelationModal.isOpen ||
      this.timeSkipModal.isOpen
    );
  }

  private closeAllModals(): void {
    if (this.tutorialGuideOverlay.isOpen) markTutorialSeen();
    this.inventoryOverlay.hide();
    this.blacksmithOverlay.hide();
    this.floorSelectOverlay.hide();
    this.worldMapOverlay.hide();
    this.tutorialGuideOverlay.hide();
    this.npcRelationModal.hide();
    this.timeSkipModal.hide();
  }

  private handleEscKey(): void {
    if (this.overlays.isGameOver) return;
    if (this.anyModalOpen()) { this.closeAllModals(); this.setGamePaused(false); return; }
    this.togglePause(!this.overlays.isPaused);
  }

  private toggleModal(which: 'inventory' | 'blacksmith' | 'floor' | 'worldmap' | 'help', force?: boolean): void {
    if (this.overlays.isGameOver) return;
    const isOpenNow =
      which === 'inventory'
        ? this.inventoryOverlay.isOpen
        : which === 'blacksmith'
          ? this.blacksmithOverlay.isOpen
          : which === 'floor'
            ? this.floorSelectOverlay.isOpen
            : which === 'worldmap'
              ? this.worldMapOverlay.isOpen
              : this.tutorialGuideOverlay.isOpen;
    const show = force ?? !isOpenNow;
    if (show) {
      this.overlays.hidePause();
      this.closeAllModals();
      if (which === 'inventory') this.inventoryOverlay.show();
      else if (which === 'blacksmith') this.blacksmithOverlay.show();
      else if (which === 'floor') this.floorSelectOverlay.show();
      else if (which === 'worldmap') this.worldMapOverlay.show();
      else this.tutorialGuideOverlay.show();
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
    if (p.zone === 'TOWN' && p.floor === 99) {
      this.saoHud.setZoneLabel(`HỘI MẠO HIỂM GIẢ HAVENFALL • ${t('biome.safe')}`);
      return;
    }
    const isVi = I18n.getLang() === 'vi';
    const bCfg = BIOME_CONFIGS[p.env.biomeId];
    const tCfg = TIME_CONFIGS[p.env.timeOfDay];
    const wCfg = WEATHER_CONFIGS[p.env.weather];
    const scenicMeta = p.zone === 'FIELD' ? getScenicPlayableMeta(p.floor) : undefined;
    const locTxt =
      p.zone === 'TOWN'
        ? t('biome.safe')
        : p.zone === 'BOSS_ARENA'
          ? t('biome.boss', { floor: p.floor })
          : scenicMeta
            ? scenicMeta.titleVi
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
    window.removeEventListener('wheel', this.onWheelSwapWeapons);
    this.input.keyboard?.off('keydown-ESC', this.handleEscKey, this);
    this.input.keyboard?.off('keydown-I', this.handleInvKey, this);
    this.input.keyboard?.off('keydown-K', this.handleSkillsKey, this);
    this.input.keyboard?.off('keydown-N', this.handleWorldMapKey, this);
    this.input.keyboard?.off('keydown-H', this.handleHelpKey, this);
    this.input.keyboard?.off('keydown-M', this.handleMuteKey, this);
    this.input.keyboard?.off('keydown', this.unlockAudio, this);
    this.input.off('pointerdown', this.unlockAudio, this);
    AudioManager.setPaused(false);
    EventBus.off('zone:changed', this.handleZoneChanged, this);
    EventBus.off('minimap:update', this.handleMinimapUpdate, this);
    EventBus.off('player:stats', this.handlePlayerStats, this);
    EventBus.off('boss:stats', this.handleBossStats, this);
    EventBus.off('combat:combo', this.handleComboHit, this);
    EventBus.off('combat:weapon_strike', this.handleWeaponStrike, this);
    EventBus.off('floor:cleared', this.handleFloorCleared, this);
    EventBus.off('player:died', this.handlePlayerDied, this);
    EventBus.off('ui:open_inventory', this.handleOpenInv, this);
    EventBus.off('ui:open_blacksmith', this.handleOpenSmith, this);
    EventBus.off('ui:open_floor_select', this.handleOpenFloor, this);
    EventBus.off('ui:open_world_map', this.handleOpenWorldMap, this);
    EventBus.off('ui:open_help', this.handleOpenHelp, this);
    EventBus.off('ui:open_npc_relation', this.handleOpenNpcRelation, this);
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
    this.clockEl?.removeEventListener('click', this.handleOpenTimeSkip);
    this.clockEl?.remove();
    this.worldMapBtnEl?.removeEventListener('click', this.handleOpenWorldMap);
    this.worldMapBtnEl?.remove();
    this.worldEventOverlay?.destroy();
    this.worldMapOverlay?.destroy();
    this.tutorialGuideOverlay?.destroy();
    this.npcRelationModal?.destroy();
    this.timeSkipModal?.destroy();
    this.mobileControls.destroy();
    this.inventoryOverlay.destroy(); this.blacksmithOverlay.destroy(); this.floorSelectOverlay.destroy();
    this.minimap.destroy(); this.saoHud.destroy(); this.overlays.destroy();
  }
}
