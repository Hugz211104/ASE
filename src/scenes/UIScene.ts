import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BgmSynth } from '../audio/BgmSynth';
import { GAME_HEIGHT, GAME_WIDTH, SCENE_KEYS, type ZoneId } from '../config/constants';
import { EventBus, type BossStatsPayload, type MinimapUpdatePayload, type PlayerStatsPayload } from '../core/EventBus';
import { t } from '../core/I18n';
import { BlacksmithOverlay } from '../ui/BlacksmithOverlay';
import { FloorSelectOverlay } from '../ui/FloorSelectOverlay';
import { InventoryOverlay } from '../ui/InventoryOverlay';
import { SaoHud } from '../ui/SaoHud';
import { SaoOverlays } from '../ui/SaoOverlays';
import { UI_FONT } from '../ui/UiHelpers';
import { WorldMinimap } from '../ui/WorldMinimap';

export class UIScene extends Phaser.Scene {
  private minimap!: WorldMinimap;
  private toastText!: Phaser.GameObjects.Text;
  private controlsText!: Phaser.GameObjects.Text;
  private saoHud!: SaoHud;
  private overlays!: SaoOverlays;
  private inventoryOverlay!: InventoryOverlay;
  private blacksmithOverlay!: BlacksmithOverlay;
  private floorSelectOverlay!: FloorSelectOverlay;
  private toastTween?: Phaser.Tweens.Tween;
  private lastZonePayload?: { zone: ZoneId; floor: number; biomeName: string };

  private readonly onTabPrevent = (e: KeyboardEvent): void => {
    if (e.key === 'Tab') { e.preventDefault(); this.toggleModal('inventory'); }
  };

  constructor() { super(SCENE_KEYS.ui); }

  create(): void {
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

    this.controlsText = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT - 12, t('hud.controls'), {
        fontFamily: UI_FONT,
        fontSize: '8.5px',
        fontStyle: 'bold',
        color: '#e2e8f0',
        stroke: '#050811',
        strokeThickness: 2,
        backgroundColor: '#0b1224dd',
        padding: { x: 6, y: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5, 0.5)
      .setScrollFactor(0)
      .setDepth(20);

    this.toastText = this.add
      .text(GAME_WIDTH / 2, 46, '', {
        fontFamily: UI_FONT,
        fontSize: '10.5px',
        fontStyle: 'bold',
        color: '#f8fafc',
        stroke: '#050811',
        strokeThickness: 3,
        backgroundColor: '#0b1224ee',
        padding: { x: 10, y: 4 },
      })
      .setResolution(2)
      .setOrigin(0.5, 0)
      .setAlpha(0)
      .setScrollFactor(0)
      .setDepth(85);

    window.addEventListener('keydown', this.onTabPrevent);
    this.input.keyboard?.on('keydown-ESC', this.handleEscKey, this);
    this.input.keyboard?.on('keydown-I', this.handleInvKey, this);
    this.input.keyboard?.on('keydown-M', this.handleMuteKey, this);
    this.input.keyboard?.on('keydown', this.unlockAudio, this);
    this.input.on('pointerdown', this.unlockAudio, this);

    EventBus.on('zone:changed', this.handleZoneChanged, this);
    EventBus.on('minimap:update', this.handleMinimapUpdate, this);
    EventBus.on('player:stats', this.handlePlayerStats, this);
    EventBus.on('boss:stats', this.handleBossStats, this);
    EventBus.on('floor:cleared', this.handleFloorCleared, this);
    EventBus.on('player:died', this.handlePlayerDied, this);
    EventBus.on('ui:open_inventory', this.handleOpenInv, this);
    EventBus.on('ui:open_blacksmith', this.handleOpenSmith, this);
    EventBus.on('ui:open_floor_select', this.handleOpenFloor, this);
    EventBus.on('inventory:changed', this.handleInventoryChanged, this);
    EventBus.on('lang:changed', this.handleLangChanged, this);
    EventBus.on('ui:toast', this.handleToastEvent, this);

    const z = EventBus.getLastZone(); if (z) this.handleZoneChanged(z);
    const m = EventBus.getLastMinimap(); if (m) this.handleMinimapUpdate(m);
    const s = EventBus.getLastPlayerStats(); if (s) this.handlePlayerStats(s);
    const b = EventBus.getLastBossStats(); if (b) this.handleBossStats(b);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  update(_time: number, delta: number): void { this.saoHud.update(delta); }
  private unlockAudio(): void { AudioManager.unlock(); }
  private handleMuteKey(): void { AudioManager.unlock(); AudioManager.toggleMute(); this.saoHud.refreshMuteBadge(); }
  private handleInvKey(): void { this.toggleModal('inventory'); }
  private handleOpenInv(): void { this.toggleModal('inventory', true); }
  private handleOpenSmith(): void { this.toggleModal('blacksmith', true); }
  private handleOpenFloor(): void { this.toggleModal('floor', true); }
  private handleInventoryChanged(): void {
    this.inventoryOverlay.refreshIfOpen();
    this.blacksmithOverlay.refreshIfOpen();
  }

  private handleLangChanged(): void {
    this.controlsText.setText(t('hud.controls'));
    this.saoHud.refreshLang();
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
    if (paused) {
      this.scene.pause(SCENE_KEYS.game);
      AudioManager.setPaused(true);
      BgmSynth.setPaused(true);
      AudioManager.playUiSlide();
    } else {
      AudioManager.setPaused(false);
      BgmSynth.setPaused(false);
      this.scene.resume(SCENE_KEYS.game);
      AudioManager.playUiClick();
    }
  }

  private updateZoneLabel(p: { zone: ZoneId; floor: number; biomeName: string }): void {
    const biomeTxt = p.zone === 'TOWN' ? t('biome.safe') : p.zone === 'BOSS_ARENA' ? t('biome.boss', { floor: p.floor }) : t(`biome.${(p.floor - 1) % 3}`);
    this.saoHud.setZoneLabel(`${t(`zone.${p.zone}`)} • T${p.floor} • ${biomeTxt}`);
  }

  private handleZoneChanged(payload: { zone: ZoneId; floor: number; biomeName: string }): void {
    this.lastZonePayload = payload;
    this.overlays.hideGameOver(); this.overlays.hidePause(); this.closeAllModals();
    this.updateZoneLabel(payload);
  }
  private handleMinimapUpdate(p: MinimapUpdatePayload): void { this.minimap.draw(p); }
  private handlePlayerStats(s: PlayerStatsPayload): void { this.saoHud.drawPlayerHud(s); }
  private handleBossStats(b: BossStatsPayload): void { this.saoHud.drawBossHud(b); }
  private handleFloorCleared(p: { floor: number; bossName: string }): void { this.saoHud.showFloorCleared(p.floor); }
  private handlePlayerDied(p: { floor: number; zone: ZoneId; totalKills: number; lostSummary: string }): void {
    this.closeAllModals();
    this.overlays.showGameOver(p.floor, p.zone, p.totalKills, p.lostSummary);
  }
  private handleToastEvent(p: { message: string; color: string }): void {
    this.toastTween?.stop();
    this.toastText.setText(p.message).setColor(p.color).setAlpha(1);
    this.toastTween = this.tweens.add({ targets: this.toastText, alpha: 0, delay: 1700, duration: 500 });
  }

  private cleanup(): void {
    window.removeEventListener('keydown', this.onTabPrevent);
    this.input.keyboard?.off('keydown-ESC', this.handleEscKey, this);
    this.input.keyboard?.off('keydown-I', this.handleInvKey, this);
    this.input.keyboard?.off('keydown-M', this.handleMuteKey, this);
    this.input.keyboard?.off('keydown', this.unlockAudio, this);
    this.input.off('pointerdown', this.unlockAudio, this);
    AudioManager.setPaused(false);
    EventBus.off('zone:changed', this.handleZoneChanged, this);
    EventBus.off('minimap:update', this.handleMinimapUpdate, this);
    EventBus.off('player:stats', this.handlePlayerStats, this);
    EventBus.off('boss:stats', this.handleBossStats, this);
    EventBus.off('floor:cleared', this.handleFloorCleared, this);
    EventBus.off('player:died', this.handlePlayerDied, this);
    EventBus.off('ui:open_inventory', this.handleOpenInv, this);
    EventBus.off('ui:open_blacksmith', this.handleOpenSmith, this);
    EventBus.off('ui:open_floor_select', this.handleOpenFloor, this);
    EventBus.off('inventory:changed', this.handleInventoryChanged, this);
    EventBus.off('lang:changed', this.handleLangChanged, this);
    EventBus.off('ui:toast', this.handleToastEvent, this);
    this.toastTween?.stop();
    this.inventoryOverlay.destroy(); this.blacksmithOverlay.destroy(); this.floorSelectOverlay.destroy();
    this.minimap.destroy(); this.saoHud.destroy(); this.overlays.destroy();
  }
}
