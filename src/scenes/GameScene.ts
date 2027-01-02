import Phaser from 'phaser';
import { AmbientAudioController } from '../audio/AmbientAudioController';
import { AudioManager } from '../audio/AudioManager';
import { BgmSynth } from '../audio/BgmSynth';
import { CombatSystem } from '../combat/CombatSystem';
import { TeleportChannel } from '../combat/TeleportChannel';
import { AmbientAtmosphere } from '../combat/VfxEffects';
import { VfxManager } from '../combat/VfxManager';
import { ALL_RUNE_IDS } from '../config/arpgConfig';
import { rollBossLootRarity } from '../combat/ElixirAndMana';
import { BALANCE } from '../config/balance';
import { DEPTH, SCENE_KEYS } from '../config/constants';
import { BIOME_CONFIGS } from '../config/environmentConfig';
import { CloudSaveService } from '../core/CloudSaveService';
import { EventBus, type TravelPayload } from '../core/EventBus';
import { t } from '../core/I18n';
import { SaveSystem } from '../core/SaveSystem';
import { Player } from '../entities/Player';
import { InventorySystem } from '../items/InventorySystem';
import { rollEnemyDrops, rollGearItem } from '../items/ItemGenerator';
import { LootDropManager } from '../items/LootDropManager';
import { isSameMultiplayerMap, type MpXpSourceKind } from '../net/MultiplayerProtocol';
import { computeSharedXpForMember, PartySystem } from '../net/PartySystem';
import { RemotePlayerManager } from '../net/RemotePlayerManager';
import { PerformanceManager } from '../performance/PerformanceManager';
import { MultiplayerHud } from '../ui/MultiplayerHud';
import { WorldTextDomOverlay } from '../ui/WorldTextDomOverlay';
import { startLazyScene } from './LazySceneLoader';
import { AmbientVfxManager } from '../world/AmbientVfxManager';
import { WeatherSystem } from '../world/WeatherSystem';
import { dayPhaseToEnvironmentTime } from '../world/WorldClock';
import { WorldManager } from '../world/WorldManager';
import { ZoneManager } from '../world/ZoneManager';

export class GameScene extends Phaser.Scene {
  private player!: Player;
  private combat!: CombatSystem;
  private vfx!: VfxManager;
  private loot!: LootDropManager;
  private zones!: ZoneManager;
  private teleport!: TeleportChannel;
  private atmosphere!: AmbientAtmosphere;
  private weather!: WeatherSystem;
  private ambientVfx!: AmbientVfxManager;
  private ambientAudio!: AmbientAudioController;
  private remotePlayers?: RemotePlayerManager;
  private mpHud?: MultiplayerHud;
  private worldTextOverlay?: WorldTextDomOverlay;
  private hitstopPaused = false;
  private cleanedUp = false;
  private leavingToTitle = false;
  private unsubClockPhase?: () => void;
  private unsubWorldEvents?: () => void;
  private unsubPartyXp?: () => void;
  private unsubPartyNotice?: () => void;

  private readonly onTravel = (payload: TravelPayload): void => {
    this.teleport.cancel(false);
    this.zones.handleTravel(payload);
  };

  private readonly onInventoryChanged = (): void => {
    this.syncPlayerFromInventory(false);
  };

  private readonly onRespawnTown = (): void => {
    if (this.scene.isPaused()) this.scene.resume();
    this.teleport.cancel(false);
    this.player.reviveFull();
    this.zones.loadZone('TOWN', this.zones.floor, 'center', false);
    SaveSystem.saveSnapshot(InventorySystem.toSnapshot());
  };

  private readonly onSaveAndTitle = (): void => {
    if (this.leavingToTitle) return;
    this.leavingToTitle = true;
    SaveSystem.saveSnapshot(InventorySystem.toSnapshot());
    void CloudSaveService.flushPending();
    this.ambientAudio?.stopAll();
    BgmSynth.stop();
    if (this.scene.isPaused()) this.scene.resume();
    this.scene.stop(SCENE_KEYS.ui);
    this.scene.start(SCENE_KEYS.title);
  };

  constructor() {
    super(SCENE_KEYS.game);
  }

  private playtestBtnEl?: HTMLButtonElement;

  create(data?: { playtestCustomMap?: boolean }): void {
    this.input.mouse?.disableContextMenu();
    this.cameras.main.setBackgroundColor(BALANCE.colors.background);
    this.physics?.world?.resume();
    this.hitstopPaused = false;
    this.cleanedUp = false;
    this.leavingToTitle = false;

    if (!InventorySystem.equipped.mainHand) {
      InventorySystem.initNewGame();
    }
    WorldManager.ensureInitialized();
    InventorySystem.setPersistCallback(() => SaveSystem.saveSnapshot(InventorySystem.toSnapshot()));

    this.vfx = new VfxManager(this);
    this.combat = new CombatSystem(this, this.vfx);
    this.loot = new LootDropManager(this, this.vfx);
    this.zones = new ZoneManager(this, this.combat, this.vfx);
    this.teleport = new TeleportChannel(this, () => {
      this.zones.loadZone('TOWN', this.zones.floor, 'center');
    });
    this.atmosphere = new AmbientAtmosphere(this);
    this.weather = new WeatherSystem(this, this.vfx);
    this.ambientVfx = new AmbientVfxManager(this);
    this.ambientAudio = new AmbientAudioController(this);
    this.zones.maxUnlockedFloor = InventorySystem.maxUnlockedFloor;
    this.zones.dualBladesUnlocked = InventorySystem.dualBladesUnlocked;
    this.zones.totalKills = InventorySystem.totalKills;

    this.player = new Player(this, 480, 384, this.combat, this.vfx, () =>
      this.zones.getEnemies(),
    );
    this.remotePlayers = new RemotePlayerManager(this);
    this.mpHud = new MultiplayerHud();
    this.worldTextOverlay = new WorldTextDomOverlay(this);
    this.combat.setHarvestProvider(() => this.zones.currentHarvest);
    this.combat.setCritChanceProvider(() => this.player.getCritChance());
    this.combat.setPlayerProvider(() => this.player);
    this.syncPlayerFromInventory(true);

    this.player.setHooks({
      onInteract: () => { this.zones.tryInteractF(this.player); },
      onDrinkPotion: () => {
        if (InventorySystem.potions <= 0) return false;
        InventorySystem.potions -= 1;
        this.syncPlayerFromInventory(false);
        return true;
      },
      onTeleportRequest: () => {
        if (this.zones.zone !== 'FIELD') {
          EventBus.emit('ui:toast', { message: t('toast.tp_field_only'), color: '#facc15' });
        } else {
          this.teleport.start(this.player);
        }
      },
      onDeathLoss: () => InventorySystem.loseTripMaterials(0.3),
    });

    this.zones.attach(this.player, {
      onZoneClear: () => {
        this.loot.clear();
        this.ambientVfx.clearAmbientActors();
        this.ambientVfx.clearWeatherOverlay();
      },
      onZoneChanged: (zone, floor, env, worldW, worldH) => {
        InventorySystem.currentFloor = floor;
        const isIndoorGuild = zone === 'TOWN' && floor === 99;
        const bCfg = BIOME_CONFIGS[env.biomeId];
        if (isIndoorGuild) this.atmosphere.setPalette(0xfbbf24, 0xf97316);
        else if (zone === 'TOWN') this.atmosphere.setPalette(0x90e0ef, 0x86efac);
        else if (zone === 'BOSS_ARENA') this.atmosphere.setPalette(0xff4d6d, 0xfacc15);
        else this.atmosphere.setPalette(bCfg.ambientA, bCfg.ambientB);
        this.weather.configure(env, zone, worldW, worldH);
        if (!isIndoorGuild) {
          const profile = this.ambientVfx.configure(zone, env, worldW, worldH);
          this.ambientAudio.applyProfile(profile, zone);
        }
        SaveSystem.saveSnapshot(InventorySystem.toSnapshot());
        this.syncPlayerFromInventory(false);
      },
      isChestOpened: (floor, tx, ty) => InventorySystem.isChestOpened(floor, tx, ty),
      onEnemyKilled: (enemy, kind, isElite) => {
        InventorySystem.totalKills = this.zones.totalKills;
        const mf = InventorySystem.getComputedStats().magicFindPct;
        const allowCore = isElite ? InventorySystem.claimEliteCore(this.zones.floor) : false;
        const drop = rollEnemyDrops(isElite ? 'elite' : kind, this.zones.floor, allowCore, mf);
        for (const m of drop.materials) this.loot.spawnMaterial(enemy.hitboxCenterX, enemy.hitboxCenterY, m.id, m.qty);
        if (drop.gear) this.loot.spawnGear(enemy.hitboxCenterX, enemy.hitboxCenterY, drop.gear);
        if (drop.rune) this.loot.spawnRune(enemy.hitboxCenterX, enemy.hitboxCenterY, drop.rune);
        if (isElite && Math.random() < 0.15) {
          this.loot.spawnSkillScroll(enemy.hitboxCenterX, enemy.hitboxCenterY, InventorySystem.rollBossSkillScroll());
        }
        const baseXp = isElite ? 85 : kind === 'shield' ? 36 : 22;
        this.grantXp(Math.round(baseXp * (1 + (this.zones.floor - 1) * 0.35)), isElite ? 'elite' : 'enemy');
        if (isElite) {
          WorldManager.recordUniqueEnemyDefeat(WorldManager.currentRegionId, `elite:f${this.zones.floor}:${kind}`);
          WorldManager.recordClearedEncounter(WorldManager.currentRegionId, `elite_camp:f${this.zones.floor}`);
          WorldManager.events.recordEliteHuntKill(
            WorldManager.currentRegionId,
            'camp_elite',
            WorldManager.clock.getCurrentTime().totalGameMinutes,
          );
          EventBus.emit('ui:toast', { message: t('toast.elite_down'), color: '#c084fc' });
        }
        this.syncPlayerFromInventory(false);
      },
      onGoblinKilled: (gob) => {
        InventorySystem.totalKills = this.zones.totalKills;
        const mf = InventorySystem.getComputedStats().magicFindPct;
        this.vfx.spawnShatter(gob.hitboxCenterX, gob.hitboxCenterY, 26);
        AudioManager.playShatter(true);
        // Diablo Treasure Goblin Loot Drop (controlled anti-inflation rarity!)
        const gobRoll = Math.random();
        const gobRarity = gobRoll < 0.06 ? 'legendary' : gobRoll < 0.35 ? 'epic' : 'rare';
        this.loot.spawnGear(gob.hitboxCenterX, gob.hitboxCenterY, rollGearItem(this.zones.floor, gobRarity, undefined, undefined, mf));
        if (Math.random() < 0.5) {
          this.loot.spawnRune(gob.hitboxCenterX, gob.hitboxCenterY, ALL_RUNE_IDS[Math.floor(Math.random() * ALL_RUNE_IDS.length)]);
        }
        if (Math.random() < 0.22) {
          this.loot.spawnSkillScroll(gob.hitboxCenterX, gob.hitboxCenterY, InventorySystem.rollBossSkillScroll());
        }
        this.loot.spawnMaterial(gob.hitboxCenterX, gob.hitboxCenterY, 'crystal_shard', 2);
        this.loot.spawnMaterial(gob.hitboxCenterX, gob.hitboxCenterY, 'iron_ore', 4);
        this.grantXp(Math.round(115 * (1 + (this.zones.floor - 1) * 0.35)), 'goblin');
        EventBus.emit('ui:toast', { message: '★ YÊU TINH KHO BÁU BỊ HẠ — MƯA CHIẾN LỢI PHẨM!', color: '#facc15' });
        this.syncPlayerFromInventory(false);
      },
      onBossKilled: (boss, floor) => {
        InventorySystem.totalKills = this.zones.totalKills;
        InventorySystem.maxUnlockedFloor = Math.max(InventorySystem.maxUnlockedFloor, floor + 1);
        InventorySystem.bestFloor = Math.max(InventorySystem.bestFloor, floor + 1);
        InventorySystem.dualBladesUnlocked = this.zones.dualBladesUnlocked;
        InventorySystem.clearFloorChests(floor);
        WorldManager.recordUniqueEnemyDefeat(WorldManager.currentRegionId, `boss:floor_${floor}`);
        WorldManager.recordUnlockedPath(WorldManager.currentRegionId, `floor_${floor + 1}`);
        const mf = InventorySystem.getComputedStats().magicFindPct;
        const coreQty = 1 + (floor >= 3 && Math.random() < 0.2 ? 1 : 0);
        this.loot.spawnMaterial(boss.hitboxCenterX, boss.hitboxCenterY, 'boss_core', coreQty);
        const bossRarity = rollBossLootRarity(floor, Math.random());
        this.loot.spawnGear(boss.hitboxCenterX, boss.hitboxCenterY, rollGearItem(floor, bossRarity, undefined, undefined, mf));
        if (Math.random() < 0.55) {
          this.loot.spawnRune(boss.hitboxCenterX, boss.hitboxCenterY, ALL_RUNE_IDS[Math.floor(Math.random() * ALL_RUNE_IDS.length)]);
        }
        // Boss GUARANTEES dropping 1 Skill Scroll (20% chance of 2nd on Floor 3+)
        this.loot.spawnSkillScroll(boss.hitboxCenterX, boss.hitboxCenterY, InventorySystem.rollBossSkillScroll());
        if (floor >= 3 && Math.random() < 0.2) {
          this.loot.spawnSkillScroll(boss.hitboxCenterX + 18, boss.hitboxCenterY, InventorySystem.rollBossSkillScroll());
        }
        this.grantXp(Math.round(240 * (1 + (floor - 1) * 0.4)), 'boss');
        SaveSystem.saveSnapshot(InventorySystem.toSnapshot());
        this.syncPlayerFromInventory(false);
      },
      onHarvest: (kind, x, y, tx, ty) => {
        const regionId = WorldManager.currentRegionId;
        if (kind === 'ore' || kind === 'herb') {
          const bloomMatch = WorldManager.events
            .getActiveBloomNodes(regionId)
            .find((b) => b.kind === kind && b.coord.x === tx && b.coord.y === ty);
          if (bloomMatch) {
            WorldManager.events.recordBloomNodeCollected(
              regionId,
              bloomMatch.nodeId,
              WorldManager.clock.getCurrentTime().totalGameMinutes,
            );
          }
        }
        if (kind === 'ore') {
          WorldManager.recordDepletedResource(regionId, `ore:${tx},${ty}`);
          this.loot.spawnMaterial(x, y, 'iron_ore', Phaser.Math.Between(1, 3));
          if (Math.random() < 0.35) this.loot.spawnMaterial(x, y, 'crystal_shard', 1);
        } else if (kind === 'herb') {
          WorldManager.recordDepletedResource(regionId, `herb:${tx},${ty}`);
          this.loot.spawnMaterial(x, y, 'healing_herb', Phaser.Math.Between(1, 2));
        } else {
          InventorySystem.markChestOpened(this.zones.floor, tx, ty);
          WorldManager.recordOpenedContainer(regionId, `chest:${tx},${ty}`);
          SaveSystem.saveSnapshot(InventorySystem.toSnapshot());
          const chRoll = Math.random();
          const rarity = chRoll < 0.12 ? 'epic' : chRoll < 0.7 ? 'rare' : 'common';
          this.loot.spawnGear(x, y, rollGearItem(this.zones.floor, rarity));
          this.loot.spawnMaterial(x, y, 'iron_ore', Phaser.Math.Between(2, 4));
          this.loot.spawnMaterial(x, y, 'crystal_shard', 1);
        }
      },
      onEnterTown: () => {
        InventorySystem.currentFloor = this.zones.floor;
        if (InventorySystem.stashTripMaterials()) {
          EventBus.emit('ui:toast', { message: t('toast.stashed'), color: '#86efac' });
        }
        SaveSystem.saveSnapshot(InventorySystem.toSnapshot());
        this.syncPlayerFromInventory(false);
      },
      onTryPickupLoot: (p) => this.loot.tryPickupNearest(p),
      hasNearbyLoot: () => this.loot.hasNearbyGear(),
    });

    if (data?.playtestCustomMap) {
      this.zones.loadZone('FIELD', 99, 'south', false, undefined, 'overworld');
      const btn = document.createElement('button');
      btn.className = 'as-btn gold as-playtest-back';
      btn.textContent = '🛠 QUAY LẠI MAP EDITOR';
      btn.onclick = () => {
        this.ambientAudio?.stopAll();
        BgmSynth.stop();
        if (this.scene.isPaused()) this.scene.resume();
        this.scene.stop(SCENE_KEYS.ui);
        void startLazyScene(this, 'MapEditorScene');
      };
      document.getElementById('ui-layer')?.appendChild(btn);
      this.playtestBtnEl = btn;
    } else {
      this.zones.loadZone('TOWN', InventorySystem.currentFloor, 'center', false);
    }
    this.cameras.main.startFollow(this.player, true, BALANCE.camera.lerp, BALANCE.camera.lerp);

    EventBus.on('world:travel', this.onTravel);
    EventBus.on('world:respawn_town', this.onRespawnTown);
    EventBus.on('world:save_and_title', this.onSaveAndTitle);
    EventBus.on('inventory:changed', this.onInventoryChanged);
    this.unsubClockPhase = WorldManager.clock.onPhaseChange((phase) => {
      const nextTime = dayPhaseToEnvironmentTime(phase);
      this.zones.syncDayNightLighting(nextTime);
      const overrideWeather = WorldManager.events.getActiveWeatherOverride(WorldManager.currentRegionId);
      const env = { ...this.zones.environment, timeOfDay: nextTime, ...(overrideWeather ? { weather: overrideWeather } : {}) };
      this.weather?.configure(env, this.zones.zone, this.zones.worldWidth, this.zones.worldHeight);
      this.ambientVfx?.configure(this.zones.zone, env, this.zones.worldWidth, this.zones.worldHeight);
    });
    this.unsubWorldEvents = WorldManager.events.onEventNotification((n) => {
      if (n.instance.type !== 'arcane_fog' || n.instance.regionId !== WorldManager.currentRegionId) return;
      const overrideWeather = WorldManager.events.getActiveWeatherOverride(WorldManager.currentRegionId);
      const env = {
        ...this.zones.environment,
        weather: overrideWeather ?? this.zones.environment.weather,
      };
      this.weather?.configure(env, this.zones.zone, this.zones.worldWidth, this.zones.worldHeight);
      this.ambientVfx?.configure(this.zones.zone, env, this.zones.worldWidth, this.zones.worldHeight);
    });
    this.unsubPartyXp = PartySystem.onXpShare((msg) => {
      const sameMap = isSameMultiplayerMap(msg.zone, msg.floor, this.zones.zone, this.zones.floor);
      const sharedXp = computeSharedXpForMember(msg.baseXp, sameMap);
      if (sharedXp <= 0) return;
      this.grantXp(sharedXp, msg.sourceKind, true);
      const tag = sameMap ? 'cùng map' : 'khác map';
      EventBus.emit('ui:toast', {
        message: `✨ +${sharedXp} XP Tổ đội (${tag} · từ ${msg.killerName})`,
        color: '#4ade80',
      });
      this.syncPlayerFromInventory(false);
    });
    this.unsubPartyNotice = PartySystem.onNotice((notice) => {
      EventBus.emit('ui:toast', { message: notice.message, color: notice.color });
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  private grantXp(amount: number, sourceKind: MpXpSourceKind = 'enemy', fromParty = false): void {
    const effectiveAmount = fromParty
      ? amount
      : PartySystem.shareKillXp(amount, this.zones.zone, this.zones.floor, sourceKind);
    const res = InventorySystem.addXp(effectiveAmount);
    if (res.levelsGained > 0) {
      this.player.healFlat(this.player.currentMaxHp, true);
      this.vfx.playSprite({ key: 'vfx_golden_quake', x: this.player.hitboxCenterX, y: this.player.hitboxCenterY + 6, scale: 1.2, depth: DEPTH.vfx + 2 });
      this.vfx.flashScreen(0xfacc15, 0.24, 260);
      this.vfx.punchZoom(1.07, 300);
      AudioManager.playLevelUp();
      EventBus.emit('ui:toast', { message: `✦ LÊN CẤP ${res.newLevel}! (+${res.levelsGained} ĐIỂM THIÊN PHÚ — BẤM [I])`, color: '#fde047' });
    }
  }

  private syncPlayerFromInventory(healToFull: boolean): void {
    const computed = InventorySystem.getComputedStats();
    this.player.applyStatSnapshot(computed, healToFull);
    this.player.syncWeaponVisuals(InventorySystem.equipped.mainHand, InventorySystem.equipped.offHand);
    this.player.setZoneMeta(this.zones.zone, this.zones.floor, this.zones.totalKills, InventorySystem.potions);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50);
    if (this.zones.isTransitioning) return;
    if (this.vfx.consumeHitstop(dt)) {
      if (!this.hitstopPaused) { this.physics.world.pause(); this.hitstopPaused = true; }
      return;
    }
    if (this.hitstopPaused) { this.physics.world.resume(); this.hitstopPaused = false; }
    WorldManager.clock.tickRealMs(dt);
    if (PerformanceManager.isTabHidden()) return;
    PerformanceManager.recordFrame(delta);
    this.player.update(dt);
    this.remotePlayers?.update(dt / 1000, this.player, this.zones.zone, this.zones.floor, this.physics.world.bounds.height);
    this.teleport.update(dt, this.player);
    this.zones.update(dt, this.player);
    this.loot.update(dt, this.player);
    this.atmosphere.update(dt);
    this.weather.update(dt, this.player, this.zones.getEnemies());
    this.ambientVfx.update(dt);
    this.ambientAudio.update(dt);
  }

  private cleanup(): void {
    if (this.cleanedUp) return;
    this.cleanedUp = true;
    this.playtestBtnEl?.remove();
    this.playtestBtnEl = undefined;
    EventBus.off('world:travel', this.onTravel);
    EventBus.off('world:respawn_town', this.onRespawnTown);
    EventBus.off('world:save_and_title', this.onSaveAndTitle);
    EventBus.off('inventory:changed', this.onInventoryChanged);
    this.unsubClockPhase?.();
    this.unsubClockPhase = undefined;
    this.unsubWorldEvents?.();
    this.unsubWorldEvents = undefined;
    this.unsubPartyXp?.();
    this.unsubPartyXp = undefined;
    this.unsubPartyNotice?.();
    this.unsubPartyNotice = undefined;
    BgmSynth.stop();
    this.ambientAudio?.destroy();
    this.ambientVfx?.destroy();
    this.physics?.world?.resume();
    this.hitstopPaused = false;
    this.weather?.destroy();
    this.atmosphere?.destroy();
    this.teleport?.destroy();
    this.loot?.destroy();
    this.zones?.destroy();
    this.vfx?.destroy();
    this.combat?.destroy();
    this.player?.destroy();
    this.remotePlayers?.destroy();
    this.remotePlayers = undefined;
    this.mpHud?.destroy();
    this.mpHud = undefined;
    this.worldTextOverlay?.destroy();
    this.worldTextOverlay = undefined;
  }
}
