import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BgmSynth } from '../audio/BgmSynth';
import type { CombatSystem } from '../combat/CombatSystem';
import type { VfxManager } from '../combat/VfxManager';
import { DEPTH, TEXTURE_KEYS, TILE_SIZE, type EnemyKind, type WorldLayer, type ZoneId } from '../config/constants';
import { getEnemyAtkScale, getEnemyHpScale } from '../config/enemyBalance';
import { BIOME_CONFIGS, rollRandomEnvironment, type EnvironmentState } from '../config/environmentConfig';
import { WORLD_CONFIG } from '../config/worldConfig';
import { EventBus, type TravelPayload } from '../core/EventBus';
import { t } from '../core/I18n';
import { BossFloor1 } from '../entities/BossFloor1';
import { BossFloor2 } from '../entities/BossFloor2';
import type { EnemyBase } from '../entities/EnemyBase';
import { BlacksmithNpc, HealingFountain, WorldPortal, type WorldInteractable } from '../entities/NpcEntity';
import type { Player } from '../entities/Player';
import { TownScheduleNpc } from '../entities/TownScheduleNpc';
import { getBossThemeForFloor } from './BossArenaThemes';
import { CampSpawner } from './CampSpawner';
import { WorldEventEncounterManager } from './WorldEventEncounterManager';
import { DungeonTrapManager } from './DungeonTrapManager';
import { HarvestManager, type HarvestKind } from './HarvestManager';
import {
  clampDungeonFloor,
  getOverworldFieldPortals,
  getOverworldZoneTitle,
  getSettlementStyle,
  getTownRoadPortals,
  isDungeonZone,
  isOverworldZone,
  resolveWorldLayer,
} from './WorldLayerRules';
import { dayPhaseToEnvironmentTime } from './WorldClock';
import { WorldManager } from './WorldManager';
import { generateWorldMap, type WorldMapData } from './WorldMapGenerator';
import { renderWorld, type RenderedWorld } from './WorldRenderer';
import { updateHavenfallLighting } from './HavenfallRenderer';
import { getScenicPlayableMeta } from './ScenicPlayableMaps'; import { spawnScenicLivingContent } from './ScenicLivingEvents'; import { isGuildHallFloor } from './GuildHallInteriorData'; import { spawnGuildHallInteriorInteractables } from './GuildHallInteriorSceneRenderer';
import { FieldEventsManager } from './WorldShrines';
import { SecretDiscoveryManager } from './SecretDiscoveryManager';

export interface ZoneCallbacks {
  onEnemyKilled: (enemy: EnemyBase, kind: EnemyKind, isElite: boolean) => void;
  onGoblinKilled?: (goblin: EnemyBase) => void;
  onBossKilled: (boss: EnemyBase, floor: number) => void;
  onHarvest: (kind: HarvestKind, x: number, y: number, tx: number, ty: number) => void;
  isChestOpened: (floor: number, tx: number, ty: number) => boolean;
  onEnterTown: () => void;
  onZoneChanged?: (zone: ZoneId, floor: number, env: EnvironmentState, worldW: number, worldH: number) => void;
  onZoneClear?: () => void;
  onTryPickupLoot: (player: Player) => boolean;
  hasNearbyLoot?: () => boolean;
}

export class ZoneManager {
  zone: ZoneId = 'TOWN';
  floor = 1;
  activeLayer: WorldLayer = 'overworld';
  maxUnlockedFloor = 1;
  dualBladesUnlocked = false;
  totalKills = 0;
  environment: EnvironmentState = { biomeId: 'emerald_forest', timeOfDay: 'day', weather: 'clear_sun' };

  private map?: WorldMapData;
  private exploredGrid?: Uint8Array;
  private exploredCount = 0;
  private lastRevealTx = -999;
  private lastRevealTy = -999;
  private rendered?: RenderedWorld;
  private camps?: CampSpawner;
  private harvest?: HarvestManager;
  private fieldEvents?: FieldEventsManager;
  private secrets?: SecretDiscoveryManager;
  private worldEventEncounter?: WorldEventEncounterManager;
  private traps?: DungeonTrapManager;
  private interactables: WorldInteractable[] = [];
  private boss?: EnemyBase;
  private bossGroup: Phaser.Physics.Arcade.Group;
  private bossTriggered = false;
  private bossCleared = false;
  private southLockBarrier?: Phaser.GameObjects.Rectangle;
  private arenaSigil?: Phaser.GameObjects.Image;
  private colliders: Phaser.Physics.Arcade.Collider[] = [];
  private minimapTimerMs = 0; private hintTimerMs = 0; private poiTimerMs = 0;
  private transitioning = false;
  private pendingFadeCb?: () => void;
  private player?: Player;
  private callbacks?: ZoneCallbacks;
  private currentWorldW = 960;
  private currentWorldH = 768;
  private lastInteractLabel = '';

  private readonly onScaleResize = (): void => {
    this.fitCameraToWorld(this.currentWorldW, this.currentWorldH);
  };

  constructor(private readonly scene: Phaser.Scene, private readonly combat: CombatSystem, private readonly vfx: VfxManager) {
    this.bossGroup = scene.physics.add.group({ allowGravity: false });
    scene.scale.on('resize', this.onScaleResize);
  }

  private fitCameraToWorld(worldW: number, worldH: number): void {
    this.currentWorldW = worldW;
    this.currentWorldH = worldH;
    const cam = this.scene.cameras?.main;
    if (!cam) return;
    const sw = Math.max(1, this.scene.scale.width);
    const sh = Math.max(1, this.scene.scale.height);
    // Snap camera zoom to crisp integer steps (1x / 2x) so pixel art never suffers fractional blur!
    const rawZoom = Math.max(1, sw / worldW, sh / worldH);
    const crispZoom = rawZoom <= 1.05 ? 1 : Math.ceil(rawZoom);
    this.vfx.setBaseZoom(crispZoom);
    cam.setZoom(crispZoom);
    cam.setRoundPixels(true);
  }

  get currentHarvest(): HarvestManager | undefined { return this.harvest; }
  get isTransitioning(): boolean { return this.transitioning; }
  get worldWidth(): number { return this.currentWorldW; }
  get worldHeight(): number { return this.currentWorldH; }
  syncDayNightLighting(timeOfDay: EnvironmentState['timeOfDay']): void {
    this.environment = { ...this.environment, timeOfDay };
    updateHavenfallLighting(this.rendered?.overlayProps, timeOfDay);
  }
  attach(player: Player, callbacks: ZoneCallbacks): void { this.player = player; this.callbacks = callbacks; }
  getEnemies(): readonly EnemyBase[] {
    if (this.boss?.alive) return [this.boss];
    const list = [...(this.camps?.getEnemies() ?? [])];
    const gob = this.fieldEvents?.getActiveGoblin();
    if (gob) list.push(gob);
    const evtBoss = this.worldEventEncounter?.getActiveEnemy();
    if (evtBoss) list.push(evtBoss);
    return list;
  }

  private cancelPendingFade(): void {
    if (this.pendingFadeCb) {
      this.scene.cameras?.main?.off(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, this.pendingFadeCb);
      this.pendingFadeCb = undefined;
    }
    this.transitioning = false;
  }

  loadZone(
    zone: ZoneId,
    floor: number,
    spawnKey: 'center' | 'north' | 'south' = 'center',
    withFade = true,
    envOverride?: Partial<EnvironmentState>,
    explicitLayer?: WorldLayer,
  ): void {
    if (!withFade) {
      this.cancelPendingFade();
      this.scene.cameras?.main?.resetFX();
      this.buildZoneNow(zone, floor, spawnKey, envOverride, explicitLayer);
      return;
    }
    if (this.transitioning) return;
    this.transitioning = true;
    const cam = this.scene.cameras.main;
    const onDone = (): void => {
      this.pendingFadeCb = undefined;
      if (!this.scene.sys.isActive()) { this.transitioning = false; return; }
      this.buildZoneNow(zone, floor, spawnKey, envOverride, explicitLayer);
      this.transitioning = false;
      cam.fadeIn(170, 7, 10, 18);
    };
    this.pendingFadeCb = onDone;
    cam.fadeOut(170, 7, 10, 18);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, onDone);
  }

  private clearZone(): void {
    for (const c of this.colliders) { if (c.world) c.destroy(); }
    this.colliders = [];
    this.combat.clearBullets();
    this.callbacks?.onZoneClear?.();
    this.camps?.destroy(); this.camps = undefined;
    this.harvest?.destroy(); this.harvest = undefined;
    this.fieldEvents?.destroy(); this.fieldEvents = undefined;
    this.secrets?.destroy(); this.secrets = undefined;
    this.worldEventEncounter?.destroy(); this.worldEventEncounter = undefined;
    this.traps?.destroy(); this.traps = undefined;
    for (const i of this.interactables) i.destroy();
    this.interactables = [];
    this.boss?.destroy(); this.boss = undefined;
    if (this.bossGroup?.children) this.bossGroup.clear(true, true);
    this.southLockBarrier?.destroy(); this.southLockBarrier = undefined;
    this.arenaSigil?.destroy(); this.arenaSigil = undefined;
    if (this.rendered?.wallGroup?.children) this.rendered.wallGroup.clear(true, true);
    this.rendered?.renderTexture.destroy();
    if (this.rendered) { for (const o of this.rendered.overlayProps) { this.scene.tweens.killTweensOf(o); o.destroy(); } this.rendered = undefined; }
  }

  private buildZoneNow(
    zone: ZoneId,
    floor: number,
    spawnKey: 'center' | 'north' | 'south',
    envOverride?: Partial<EnvironmentState>,
    explicitLayer?: WorldLayer,
  ): void {
    this.clearZone();
    this.zone = zone; this.floor = Math.max(1, floor);
    this.activeLayer = resolveWorldLayer(zone, this.floor, explicitLayer);
    this.bossTriggered = false; this.bossCleared = false;
    const clockTimeOfDay = dayPhaseToEnvironmentTime(WorldManager.clock.getCurrentPhase());
    const regionCtx = WorldManager.enterZone(zone, this.floor);
    const activeEventWeather = regionCtx
      ? WorldManager.events.getActiveWeatherOverride(regionCtx.definition.id)
      : undefined;
    this.environment = rollRandomEnvironment(this.floor, zone, {
      ...(zone === 'FIELD' && this.activeLayer === 'overworld' ? { biomeId: 'emerald_forest' as const } : {}),
      timeOfDay: clockTimeOfDay,
      ...(activeEventWeather ? { weather: activeEventWeather } : {}),
      ...envOverride,
    });
    this.map = generateWorldMap(zone, this.floor, this.environment.biomeId, regionCtx?.state.regionSeed, this.activeLayer);
    if (zone === 'FIELD' && regionCtx) {
      const bloomNodes = WorldManager.events.getActiveBloomNodes(regionCtx.definition.id);
      for (const bn of bloomNodes) {
        const list = bn.kind === 'ore' ? this.map.oreSpots : this.map.herbSpots;
        if (!list.some((p) => p.x === bn.coord.x && p.y === bn.coord.y) && !this.map.solidGrid[bn.coord.y]?.[bn.coord.x]) {
          list.push({ x: bn.coord.x, y: bn.coord.y });
        }
      }
    }
    this.exploredGrid = zone === 'FIELD' ? new Uint8Array(this.map.cols * this.map.rows) : undefined;
    this.exploredCount = 0;
    this.lastRevealTx = -999;
    this.lastRevealTy = -999;
    this.rendered = renderWorld(this.scene, this.map);
    updateHavenfallLighting(this.rendered.overlayProps, this.environment.timeOfDay);
    const worldW = this.map.cols * TILE_SIZE;
    const worldH = this.map.rows * TILE_SIZE;
    this.scene.physics.world.setBounds(0, 0, worldW, worldH);
    this.scene.cameras.main.setBounds(0, 0, worldW, worldH);
    this.fitCameraToWorld(worldW, worldH);
    EventBus.emit('boss:stats', { visible: false, name: '', hp: 0, maxHp: 1, phase2: false });

    let spawnX = worldW / 2; let spawnY = worldH / 2; let biomeName = 'SAFE TOWN';
    if (zone === 'TOWN') {
      if (isGuildHallFloor(this.floor)) {
        this.environment = { ...this.environment, weather: 'clear_sun', timeOfDay: 'day' }; spawnX = 16 * TILE_SIZE; spawnY = (this.map.rows - 3) * TILE_SIZE; this.interactables.push(...spawnGuildHallInteriorInteractables(this.scene, () => { AudioManager.playPortalEnter(); this.loadZone('TOWN', 1, 'center', true, undefined, 'overworld'); })); biomeName = 'Hội Mạo Hiểm Giả Havenfall'; BgmSynth.setMode('DUNGEON'); this.callbacks?.onEnterTown();
      } else {
      const town = WORLD_CONFIG.town;
      const style = getSettlementStyle(this.floor);
      const isCity = style === 'grand_city';
      const cx = isCity ? 19 : town.spawnCenter.tx;
      const sy = spawnKey === 'north' ? 3 : spawnKey === 'south' ? this.map.rows - 3 : (isCity ? 17 : town.spawnCenter.ty);
      spawnX = (cx + 0.5) * TILE_SIZE; spawnY = (sy + 0.5) * TILE_SIZE;
      WorldManager.npcSchedules.reconcileAllForClock(WorldManager.clock.getMinuteOfDay(), true);
      const btx = isCity ? 12 : town.blacksmith.tx;
      const bty = isCity ? 15 : town.blacksmith.ty;
      this.interactables.push(
        new HealingFountain(this.scene, isCity ? 19 : town.fountain.tx, isCity ? 15 : town.fountain.ty),
        new BlacksmithNpc(this.scene, btx, bty, btx + 1, bty, () => EventBus.emit('ui:open_blacksmith', {})),
        new WorldPortal(this.scene, isCity ? 26 : town.teleportGate.tx, isCity ? 15 : town.teleportGate.ty, 'Tháp Hầm Ngục (100 Tầng)', 0x38bdf8, () => EventBus.emit('ui:open_floor_select', {})),
      );
      if (style === 'walled_town') {
        this.interactables.push(new WorldPortal(this.scene, 4, 21, '← Nhánh Tây: Khu Cảnh Quan', 0xf472b6, () => { AudioManager.playPortalEnter(); this.loadZone('FIELD', 11, 'south', true, undefined, 'overworld'); }), new WorldPortal(this.scene, 43, 11, 'Vào Hội Mạo Hiểm Giả', 0xfacc15, () => { AudioManager.playPortalEnter(); this.loadZone('TOWN', 99, 'south', true, undefined, 'overworld'); }), new WorldPortal(this.scene, 16, 8, 'Bia Cổ: Sự Sụp Đổ Của Havenfall', 0x38bdf8, () => EventBus.emit('ui:toast', { message: '📜 "Từng là Thành Phố Thiên Đường giữa tầng mây — cho đến đêm Bầu Trời Vỡ Nát, Havenfall rơi xuống mặt đất..."', color: '#bae6fd' })));
        for (const id of ['npc_guild_receptionist', 'npc_innkeeper', 'npc_town_guard', 'npc_river_angler', 'npc_event_bard']) this.interactables.push(new TownScheduleNpc(this.scene, id));
      }
      const roads = getTownRoadPortals(this.floor);
      if (roads.north) { const r = roads.north; this.interactables.push(new WorldPortal(this.scene, cx, 1, r.label, r.tint, () => this.loadZone(r.zone, r.floor, r.spawnKey, true, undefined, r.layer), true, true)); }
      if (roads.south) { const r = roads.south; this.interactables.push(new WorldPortal(this.scene, cx, this.map.rows - 2, r.label, r.tint, () => this.loadZone(r.zone, r.floor, r.spawnKey, true, undefined, r.layer), true, true)); }
      biomeName = getOverworldZoneTitle('TOWN', this.floor);
      BgmSynth.setMode('DUNGEON');
      this.callbacks?.onEnterTown();
      }
    } else if (zone === 'FIELD') {
      const f = WORLD_CONFIG.field;
      biomeName = BIOME_CONFIGS[this.environment.biomeId].nameEn;
      const sp = spawnKey === 'north' ? f.northBossGate : f.southGate;
      spawnX = (sp.tx + 0.5) * TILE_SIZE; spawnY = (sp.ty + (spawnKey === 'north' ? 2.2 : -1.8)) * TILE_SIZE;
      if (regionCtx) {
        WorldManager.ecology.setRegionEnvironment(regionCtx.definition.id, {
          biomeId: this.environment.biomeId,
          weather: this.environment.weather,
          phase: WorldManager.clock.getCurrentPhase(),
        });
      }
      const ecologyHooks = regionCtx
        ? {
            getCampBudget: (campId: string) =>
              WorldManager.ecology.getSpawnBudgetForCamp(regionCtx.definition.id, campId),
            onCampMemberDefeated: (campId: string) => {
              WorldManager.ecology.recordDefeatByCamp(regionCtx.definition.id, campId, 1);
            },
          }
        : undefined;
      this.camps = new CampSpawner(
        this.scene,
        this.floor,
        this.vfx,
        (e, k, el) => { this.totalKills += 1; this.callbacks?.onEnemyKilled(e, k, el); },
        this.map.camps,
        this.player?.getAttackDamage() ?? 0,
        ecologyHooks,
      );
      this.harvest = new HarvestManager(
        this.scene, this.map, this.vfx,
        (k, x, y, tx, ty) => this.callbacks?.onHarvest(k, x, y, tx, ty),
        (tx, ty) => {
          const regionOpened = regionCtx
            ? WorldManager.isContainerOpened(regionCtx.definition.id, `chest:${tx},${ty}`)
            : false;
          return regionOpened || (this.callbacks?.isChestOpened(this.floor, tx, ty) ?? false);
        },
      );
      const scMeta = getScenicPlayableMeta(this.floor); if (scMeta) {
        biomeName = scMeta.titleVi; const wp = scMeta.westPortal; const ep = scMeta.eastPortal; const sp = spawnKey === 'north' ? ep : wp; spawnX = (sp.x + (spawnKey === 'north' ? -1.8 : 1.8)) * TILE_SIZE; spawnY = (sp.y + 0.5) * TILE_SIZE; this.interactables.push(new WorldPortal(this.scene, wp.x, wp.y, scMeta.prev.label, scMeta.prev.tint, () => { AudioManager.playPortalEnter(); this.loadZone(scMeta.prev.zone, scMeta.prev.floor, scMeta.prev.spawnKey, true, undefined, 'overworld'); }, false, true), new WorldPortal(this.scene, ep.x, ep.y, scMeta.next.label, scMeta.next.tint, () => { AudioManager.playPortalEnter(); this.loadZone(scMeta.next.zone, scMeta.next.floor, scMeta.next.spawnKey, true, undefined, 'overworld'); }, false, true), ...spawnScenicLivingContent(this.scene, scMeta.id));
      } else if (isOverworldZone(this.zone, this.floor, this.activeLayer)) {
        biomeName = getOverworldZoneTitle('FIELD', this.floor);
        this.fieldEvents = new FieldEventsManager(this.scene, this.floor, (gob) => { this.totalKills += 1; this.callbacks?.onGoblinKilled?.(gob); }, this.map.shrineSpots, this.map.solidGrid, this.map.pathCoords);
        if (this.activeLayer === 'overworld') this.secrets = new SecretDiscoveryManager(this.scene, this.floor, this.map.solidGrid, this.map.tiles, this.map.mapId);
        if (regionCtx) {
          this.worldEventEncounter = new WorldEventEncounterManager(this.scene, regionCtx.definition.id, this.floor, this.map, this.vfx, this.player?.getAttackDamage() ?? 0, (dead) => { this.totalKills += 1; this.callbacks?.onBossKilled(dead, this.floor); });
        }
        const route = getOverworldFieldPortals(this.floor);
        this.interactables.push(
          new WorldPortal(this.scene, f.southGate.tx, f.southGate.ty, route.south.label, route.south.tint, () => { AudioManager.playPortalEnter(); this.loadZone(route.south.zone, route.south.floor, route.south.spawnKey, true, undefined, route.south.layer); }, false, true),
          new WorldPortal(this.scene, f.northBossGate.tx, f.northBossGate.ty, route.north.label, route.north.tint, () => { AudioManager.playPortalEnter(); this.loadZone(route.north.zone, route.north.floor, route.north.spawnKey, true, undefined, route.north.layer); }, false, true),
        );
      } else {
        biomeName = `HẦM NGỤC T${this.floor} • ${BIOME_CONFIGS[this.environment.biomeId].nameEn}`;
        this.interactables.push(
          new WorldPortal(this.scene, f.southGate.tx, f.southGate.ty, t('portal.to_town'), 0x22d3ee, () => { AudioManager.playPortalEnter(); this.loadZone('TOWN', 1, 'center', true, undefined, 'overworld'); }, false, true),
          new WorldPortal(this.scene, f.northBossGate.tx, f.northBossGate.ty, t('portal.boss_gate', { floor: this.floor }), 0xe63946, () => { AudioManager.playPortalEnter(); this.loadZone('BOSS_ARENA', this.floor, 'south', true, undefined, 'dungeon'); }, false, true),
        );
      }
      BgmSynth.setMode('DUNGEON');
    } else {
      const b = WORLD_CONFIG.bossArena;
      biomeName = `FLOOR ${this.floor} BOSS`;
      spawnX = (b.playerSpawn.tx + 0.5) * TILE_SIZE; spawnY = (b.playerSpawn.ty + 0.5) * TILE_SIZE;
      this.arenaSigil = this.scene.add.image((b.bossSpawn.tx + 0.5) * TILE_SIZE, (b.bossSpawn.ty + 0.5) * TILE_SIZE, TEXTURE_KEYS.bossSigil).setDepth(DEPTH.landmark);
      this.interactables.push(new WorldPortal(this.scene, 12, b.rows - 2, t('portal.leave_arena'), 0x94a3b8, () => this.loadZone('FIELD', this.floor, 'north'), false, true));
    }

    if (isDungeonZone(this.zone, this.floor, this.activeLayer)) {
      this.traps = new DungeonTrapManager(this.scene, this.map, this.floor);
    }
    if (this.player) {
      this.player.setPosition(spawnX, spawnY); this.player.body.reset(spawnX, spawnY);
      this.scene.cameras.main.centerOn(spawnX, spawnY);
      this.bindColliders(this.player);
      this.revealAroundPlayer(this.player);
    }
    BgmSynth.setPaused(false);
    this.callbacks?.onZoneChanged?.(this.zone, this.floor, this.environment, worldW, worldH);
    EventBus.emit('zone:changed', { zone: this.zone, floor: this.floor, biomeName, env: this.environment });
    this.emitMinimap();
  }

  private bindColliders(player: Player): void {
    const wg = this.rendered!.wallGroup;
    const hitWall = (b: Phaser.GameObjects.GameObject) => this.combat.handleBulletWallHit(b);
    this.colliders.push(
      this.scene.physics.add.collider(player, wg),
      this.scene.physics.add.collider(this.combat.enemyBullets, wg, (b) => hitWall(b as Phaser.GameObjects.GameObject)),
      this.scene.physics.add.collider(this.combat.playerBullets, wg, (b) => hitWall(b as Phaser.GameObjects.GameObject)),
      this.scene.physics.add.overlap(player, this.combat.enemyBullets, (_p, b) => this.combat.handlePlayerBulletOverlap(player, b as Phaser.GameObjects.GameObject)),
      this.scene.physics.add.collider(this.bossGroup, wg),
      this.scene.physics.add.overlap(this.combat.playerBullets, this.bossGroup, (b, e) => this.combat.handleReflectedBulletEnemyHit(b as Phaser.GameObjects.GameObject, e as Phaser.GameObjects.GameObject)),
    );
    if (this.camps) {
      this.colliders.push(
        this.scene.physics.add.collider(this.camps.enemiesGroup, wg),
        this.scene.physics.add.overlap(this.combat.playerBullets, this.camps.enemiesGroup, (b, e) => this.combat.handleReflectedBulletEnemyHit(b as Phaser.GameObjects.GameObject, e as Phaser.GameObjects.GameObject)),
      );
    }
    if (this.worldEventEncounter) {
      this.colliders.push(this.scene.physics.add.collider(this.worldEventEncounter.group, wg), this.scene.physics.add.overlap(this.combat.playerBullets, this.worldEventEncounter.group, (b, e) => this.combat.handleReflectedBulletEnemyHit(b as Phaser.GameObjects.GameObject, e as Phaser.GameObjects.GameObject)));
    }
    const gob = this.fieldEvents?.getActiveGoblin();
    if (gob) {
      this.colliders.push(this.scene.physics.add.collider(gob, wg), this.scene.physics.add.overlap(this.combat.playerBullets, gob, (b, e) => this.combat.handleReflectedBulletEnemyHit(b as Phaser.GameObjects.GameObject, e as Phaser.GameObjects.GameObject)));
    }
  }

  private spawnBoss(): void {
    if (this.bossTriggered || this.bossCleared) return;
    this.bossTriggered = true;
    const b = WORLD_CONFIG.bossArena;
    const bx = (b.bossSpawn.tx + 0.5) * TILE_SIZE; const by = (b.bossSpawn.ty + 0.5) * TILE_SIZE;
    const hpScale = getEnemyHpScale(this.floor, this.player?.getAttackDamage() ?? 0);
    const atkScale = getEnemyAtkScale(this.floor);
    for (const i of this.interactables) i.destroy();
    this.interactables = [];
    this.southLockBarrier = this.scene.add.rectangle((b.cols / 2) * TILE_SIZE, (b.rows - 0.5) * TILE_SIZE, b.cols * TILE_SIZE, TILE_SIZE, 0xe63946, 0.25).setDepth(DEPTH.wall);

    const theme = getBossThemeForFloor(this.floor);
    const bossName = theme.bossNameVi;
    const onDeath = (dead: EnemyBase): void => {
      this.bossGroup.remove(dead, false, false);
      this.bossCleared = true; this.totalKills += 1;
      this.vfx.spawnShatter(dead.hitboxCenterX, dead.hitboxCenterY, 36); AudioManager.playShatter(true);
      this.southLockBarrier?.destroy(); this.southLockBarrier = undefined;
      this.maxUnlockedFloor = Math.max(this.maxUnlockedFloor, clampDungeonFloor(this.floor + 1));
      if (this.floor === 1 && !this.dualBladesUnlocked) {
        this.dualBladesUnlocked = true;
        EventBus.emit('dual_blades:unlocked', {});
        EventBus.emit('ui:toast', { message: t('toast.dual_unlocked'), color: '#4cc9f0' });
      }
      EventBus.emit('boss:stats', { visible: false, name: bossName, hp: 0, maxHp: 1, phase2: false });
      EventBus.emit('floor:cleared', { floor: this.floor, bossName });
      this.callbacks?.onBossKilled(dead, this.floor);
      dead.destroy(); this.boss = undefined; BgmSynth.setMode('DUNGEON');
      this.interactables.push(
        new WorldPortal(this.scene, b.townPortal.tx, b.townPortal.ty, t('portal.to_town'), 0xf8fafc, () => { AudioManager.playPortalEnter(); this.loadZone('TOWN', this.floor + 1, 'center'); }, false, true),
        new WorldPortal(this.scene, b.nextFloorPortal.tx, b.nextFloorPortal.ty, t('portal.advance', { floor: clampDungeonFloor(this.floor + 1) }), 0x38bdf8, () => { AudioManager.playPortalEnter(); this.loadZone('FIELD', clampDungeonFloor(this.floor + 1), 'south', true, undefined, 'dungeon'); }, false, true),
      );
    };

    this.boss = theme.bossEngine === 'warlord'
      ? new BossFloor1(this.scene, bx, by, hpScale, onDeath, atkScale, theme)
      : new BossFloor2(this.scene, bx, by, hpScale, onDeath, atkScale, theme);
    this.bossGroup.add(this.boss);
    BgmSynth.setMode('BOSS');
    EventBus.emit('ui:toast', { message: bossName, color: '#ff4d6d' });
  }

  tryInteractF(player: Player): boolean {
    if (this.callbacks?.onTryPickupLoot(player)) return true;
    if (this.fieldEvents?.tryInteractF(player)) return true;
    if (this.secrets?.tryInteractF(player)) return true;
    for (const i of this.interactables) if (i.tryInteract(player)) return true;
    return Boolean(this.harvest?.tryInteractF(player));
  }

  handleTravel(payload: TravelPayload): void {
    this.loadZone(payload.zone, payload.floor ?? this.floor, payload.spawnKey ?? 'south', true, payload.envOverride, payload.layer);
  }

  update(deltaMs: number, player: Player): void {
    if (this.zone === 'TOWN' && this.map) {
      WorldManager.npcSchedules.stepMovement(deltaMs, 'havenfall', this.map.solidGrid);
    }
    for (const i of this.interactables) i.update(deltaMs, player);
    this.camps?.update(deltaMs, player, this.combat);
    this.harvest?.update(deltaMs, player);
    this.fieldEvents?.update(deltaMs, player, this.combat, this.vfx);
    this.secrets?.update(deltaMs, player);
    this.worldEventEncounter?.update(deltaMs, player, this.combat);
    this.traps?.update(deltaMs, player);
    if (this.zone === 'BOSS_ARENA' && !this.bossTriggered && player.hitboxCenterY <= WORLD_CONFIG.bossArena.triggerRow * TILE_SIZE) this.spawnBoss();
    if (this.boss?.alive) this.boss.update(deltaMs, player, this.combat, this.vfx);
    if (this.zone === 'FIELD') {
      this.revealAroundPlayer(player);
      if ((this.poiTimerMs += deltaMs) >= 150) { this.poiTimerMs = 0; this.checkPoiDiscoveries(player); }
    }
    if ((this.hintTimerMs += deltaMs) >= 100) { this.hintTimerMs = 0; this.syncInteractHint(player); }
    if ((this.minimapTimerMs += deltaMs) >= WORLD_CONFIG.minimap.updateIntervalMs) { this.minimapTimerMs = 0; this.emitMinimap(); }
  }

  private checkPoiDiscoveries(player: Player): void {
    const def = WorldManager.getCurrentRegionDefinition();
    if (!def || def.zone !== this.zone || def.floor !== this.floor) return;
    const ptx = player.hitboxCenterX / TILE_SIZE;
    const pty = player.hitboxCenterY / TILE_SIZE;
    for (const poi of def.pois) {
      const dx = ptx - poi.tx; const dy = pty - poi.ty;
      if (dx * dx + dy * dy <= poi.discoveryRadiusTiles * poi.discoveryRadiusTiles && WorldManager.recordDiscovery(def.id, poi.id)) {
        EventBus.emit('ui:toast', { message: `✦ DISCOVERED: ${poi.name.toUpperCase()}`, color: '#fde047' });
      }
    }
  }

  private syncInteractHint(player: Player): void {
    let label = '';
    if (!player.isDead) {
      if (this.callbacks?.hasNearbyLoot?.()) {
        label = t('loot.pickup').replace('[F] ', '');
      } else {
        label = this.fieldEvents?.getInteractHint(player) ?? this.secrets?.getInteractHint(player) ?? '';
        if (!label) {
          for (const i of this.interactables) {
            const h = i.getInteractHint?.(player);
            if (h) { label = h; break; }
          }
          if (!label) label = this.harvest?.getInteractHint(player) ?? '';
        }
      }
    }
    if (label !== this.lastInteractLabel) {
      this.lastInteractLabel = label;
      EventBus.emit('ui:interact_hint', label ? { label } : null);
    }
  }

  private revealAroundPlayer(player: Player): void {
    if (!this.map || !this.exploredGrid) return;
    const ptx = Math.floor(player.hitboxCenterX / TILE_SIZE);
    const pty = Math.floor(player.hitboxCenterY / TILE_SIZE);
    if (ptx === this.lastRevealTx && pty === this.lastRevealTy) return;
    this.lastRevealTx = ptx;
    this.lastRevealTy = pty;

    const r = this.environment.timeOfDay === 'night' || BIOME_CONFIGS[this.environment.biomeId].isUnderground ? 7 : 9;
    const r2 = r * r;
    const { cols, rows } = this.map;
    for (let dy = -r; dy <= r; dy += 1) {
      const y = pty + dy;
      if (y < 0 || y >= rows) continue;
      const rowOff = y * cols;
      for (let dx = -r; dx <= r; dx += 1) {
        if (dx * dx + dy * dy > r2) continue;
        const x = ptx + dx;
        if (x < 0 || x >= cols) continue;
        const idx = rowOff + x;
        if (this.exploredGrid[idx] === 0) {
          this.exploredGrid[idx] = 1;
          this.exploredCount += 1;
        }
      }
    }
  }

  private emitMinimap(): void {
    if (!this.map || !this.player) return;
    const bCfg = BIOME_CONFIGS[this.environment.biomeId];
    const totalTiles = Math.max(1, this.map.cols * this.map.rows);
    const exploredPct = this.exploredGrid ? Math.min(100, Math.round((this.exploredCount / totalTiles) * 100)) : 100;
    EventBus.emit('minimap:update', {
      mapId: this.map.mapId,
      zone: this.zone, cols: this.map.cols, rows: this.map.rows,
      playerTx: this.player.hitboxCenterX / TILE_SIZE, playerTy: this.player.hitboxCenterY / TILE_SIZE,
      pathCoords: this.map.pathCoords,
      camps: [...(this.camps?.getMinimapCamps() ?? []), ...(this.worldEventEncounter?.getMinimapDot() ? [this.worldEventEncounter.getMinimapDot()!] : [])],
      ores: this.harvest?.getMinimapOres() ?? [],
      shrines: this.map.shrineSpots,
      townGate: this.zone === 'FIELD' ? { x: WORLD_CONFIG.field.southGate.tx, y: WORLD_CONFIG.field.southGate.ty } : undefined,
      bossGate: this.zone === 'FIELD' ? { x: WORLD_CONFIG.field.northBossGate.tx, y: WORLD_CONFIG.field.northBossGate.ty } : undefined,
      exploredGrid: this.exploredGrid,
      exploredPct,
      solidGrid: this.map.solidGrid,
      biomeFloorColor: bCfg.minimapFloorColor,
      biomePathColor: bCfg.minimapPathColor,
    });
  }

  destroy(): void {
    this.cancelPendingFade();
    this.scene.scale.off('resize', this.onScaleResize);
    this.clearZone();
    if (this.bossGroup?.children) this.bossGroup.destroy(true);
  }
}
