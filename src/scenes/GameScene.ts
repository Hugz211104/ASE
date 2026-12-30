import Phaser from 'phaser';
import { BgmSynth } from '../audio/BgmSynth';
import { CombatSystem } from '../combat/CombatSystem';
import { TeleportChannel } from '../combat/TeleportChannel';
import { AmbientAtmosphere } from '../combat/VfxEffects';
import { VfxManager } from '../combat/VfxManager';
import { BALANCE } from '../config/balance';
import { SCENE_KEYS } from '../config/constants';
import { EventBus, type TravelPayload } from '../core/EventBus';
import { t } from '../core/I18n';
import { SaveSystem } from '../core/SaveSystem';
import { Player } from '../entities/Player';
import { InventorySystem } from '../items/InventorySystem';
import { rollEnemyDrops, rollGearItem } from '../items/ItemGenerator';
import { LootDropManager } from '../items/LootDropManager';
import { ZoneManager } from '../world/ZoneManager';

export class GameScene extends Phaser.Scene {
  private player!: Player;
  private combat!: CombatSystem;
  private vfx!: VfxManager;
  private loot!: LootDropManager;
  private zones!: ZoneManager;
  private teleport!: TeleportChannel;
  private atmosphere!: AmbientAtmosphere;
  private hitstopPaused = false;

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
    this.zones.loadZone('TOWN', this.zones.floor, 'center');
    SaveSystem.saveSnapshot(InventorySystem.toSnapshot());
  };

  private readonly onSaveAndTitle = (): void => {
    SaveSystem.saveSnapshot(InventorySystem.toSnapshot());
    BgmSynth.stop();
    if (this.scene.isPaused()) this.scene.resume();
    this.scene.stop(SCENE_KEYS.ui);
    this.scene.start(SCENE_KEYS.title);
  };

  constructor() {
    super(SCENE_KEYS.game);
  }

  create(): void {
    this.input.mouse?.disableContextMenu();
    this.cameras.main.setBackgroundColor(BALANCE.colors.background);
    this.physics.world.resume();
    this.hitstopPaused = false;

    if (!InventorySystem.equipped.mainHand) {
      InventorySystem.initNewGame();
    }
    InventorySystem.setPersistCallback(() => SaveSystem.saveSnapshot(InventorySystem.toSnapshot()));

    this.vfx = new VfxManager(this);
    this.combat = new CombatSystem(this, this.vfx);
    this.loot = new LootDropManager(this, this.vfx);
    this.zones = new ZoneManager(this, this.combat, this.vfx);
    this.teleport = new TeleportChannel(this, () => {
      this.zones.loadZone('TOWN', this.zones.floor, 'center');
    });
    this.atmosphere = new AmbientAtmosphere(this);
    this.zones.maxUnlockedFloor = InventorySystem.maxUnlockedFloor;
    this.zones.dualBladesUnlocked = InventorySystem.dualBladesUnlocked;
    this.zones.totalKills = InventorySystem.totalKills;

    this.player = new Player(this, 480, 384, this.combat, this.vfx, () =>
      this.zones.getEnemies(),
    );
    this.combat.setHarvestProvider(() => this.zones.currentHarvest);
    this.combat.setCritChanceProvider(() => this.player.getCritChance());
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
      onZoneClear: () => { this.loot.clear(); },
      onZoneChanged: (zone, floor) => {
        InventorySystem.currentFloor = floor;
        if (zone === 'TOWN') this.atmosphere.setPalette(0x90e0ef, 0x86efac);
        else if (zone === 'BOSS_ARENA') this.atmosphere.setPalette(0xff4d6d, 0xfacc15);
        else {
          const b = (floor - 1) % 3;
          this.atmosphere.setPalette(b === 0 ? 0xa7f3d0 : b === 1 ? 0x67e8f9 : 0xfca5a5, 0xfef08a);
        }
        SaveSystem.saveSnapshot(InventorySystem.toSnapshot());
        this.syncPlayerFromInventory(false);
      },
      isChestOpened: (floor, tx, ty) => InventorySystem.isChestOpened(floor, tx, ty),
      onEnemyKilled: (enemy, kind, isElite) => {
        InventorySystem.totalKills = this.zones.totalKills;
        const allowCore = isElite ? InventorySystem.claimEliteCore(this.zones.floor) : false;
        const drop = rollEnemyDrops(isElite ? 'elite' : kind, this.zones.floor, allowCore);
        for (const m of drop.materials) this.loot.spawnMaterial(enemy.hitboxCenterX, enemy.hitboxCenterY, m.id, m.qty);
        if (drop.gear) this.loot.spawnGear(enemy.hitboxCenterX, enemy.hitboxCenterY, drop.gear);
        if (isElite) EventBus.emit('ui:toast', { message: t('toast.elite_down'), color: '#c084fc' });
        this.syncPlayerFromInventory(false);
      },
      onBossKilled: (boss, floor) => {
        InventorySystem.totalKills = this.zones.totalKills;
        InventorySystem.maxUnlockedFloor = Math.max(InventorySystem.maxUnlockedFloor, floor + 1);
        InventorySystem.bestFloor = Math.max(InventorySystem.bestFloor, floor + 1);
        InventorySystem.dualBladesUnlocked = this.zones.dualBladesUnlocked;
        InventorySystem.clearFloorChests(floor);
        const coreQty = 1 + (Math.random() < 0.5 ? 1 : 0);
        this.loot.spawnMaterial(boss.hitboxCenterX, boss.hitboxCenterY, 'boss_core', coreQty);
        this.loot.spawnGear(boss.hitboxCenterX, boss.hitboxCenterY, rollGearItem(floor, 'epic'));
        SaveSystem.saveSnapshot(InventorySystem.toSnapshot());
        this.syncPlayerFromInventory(false);
      },
      onHarvest: (kind, x, y, tx, ty) => {
        if (kind === 'ore') {
          this.loot.spawnMaterial(x, y, 'iron_ore', Phaser.Math.Between(1, 3));
          if (Math.random() < 0.35) this.loot.spawnMaterial(x, y, 'crystal_shard', 1);
        } else if (kind === 'herb') {
          this.loot.spawnMaterial(x, y, 'healing_herb', Phaser.Math.Between(1, 2));
        } else {
          InventorySystem.markChestOpened(this.zones.floor, tx, ty);
          const rarity = Math.random() < 0.35 ? 'epic' : 'rare';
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
    });

    this.zones.loadZone('TOWN', InventorySystem.currentFloor, 'center', false);
    this.cameras.main.startFollow(this.player, true, BALANCE.camera.lerp, BALANCE.camera.lerp);

    EventBus.on('world:travel', this.onTravel);
    EventBus.on('world:respawn_town', this.onRespawnTown);
    EventBus.on('world:save_and_title', this.onSaveAndTitle);
    EventBus.on('inventory:changed', this.onInventoryChanged);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.cleanup, this);
  }

  private syncPlayerFromInventory(healToFull: boolean): void {
    const computed = InventorySystem.getComputedStats();
    this.player.applyStatSnapshot(computed, healToFull);
    this.player.syncWeaponVisuals(InventorySystem.equipped.mainHand, InventorySystem.equipped.offHand);
    this.player.setZoneMeta(this.zones.zone, this.zones.floor, this.zones.totalKills, InventorySystem.potions);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta, 50);
    if (this.vfx.consumeHitstop(dt)) {
      if (!this.hitstopPaused) { this.physics.world.pause(); this.hitstopPaused = true; }
      return;
    }
    if (this.hitstopPaused) { this.physics.world.resume(); this.hitstopPaused = false; }
    this.player.update(dt);
    this.teleport.update(dt, this.player);
    this.zones.update(dt, this.player);
    this.loot.update(dt, this.player);
    this.atmosphere.update(dt);
  }

  private cleanup(): void {
    EventBus.off('world:travel', this.onTravel);
    EventBus.off('world:respawn_town', this.onRespawnTown);
    EventBus.off('world:save_and_title', this.onSaveAndTitle);
    EventBus.off('inventory:changed', this.onInventoryChanged);
    BgmSynth.stop();
    this.physics.world.resume();
    this.atmosphere.destroy();
    this.teleport.destroy();
    this.loot.destroy();
    this.zones.destroy();
    this.vfx.destroy();
    this.combat.destroy();
    this.player.destroy();
  }
}
