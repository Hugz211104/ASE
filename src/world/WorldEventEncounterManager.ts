import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import type { CombatSystem } from '../combat/CombatSystem';
import type { VfxManager } from '../combat/VfxManager';
import { DEPTH, TILE_SIZE } from '../config/constants';
import { getEnemyAtkScale, getEnemyHpScale } from '../config/enemyBalance';
import { EventBus, type MinimapCampDot } from '../core/EventBus';
import { BossFloor1 } from '../entities/BossFloor1';
import type { EnemyBase } from '../entities/EnemyBase';
import type { Player } from '../entities/Player';
import { getBossThemeForFloor } from './BossArenaThemes';
import { resolveEventSpawnTile } from './events/WorldEventSpawnLogic';
import type { WorldEventInstance } from './events/WorldEventTypes';
import type { WorldMapData } from './WorldMapGenerator';
import { WorldManager } from './WorldManager';

/**
 * Spawns and tracks active Overworld World Event Bosses (e.g. `elite_hunt` events like
 * "Săn Tinh Anh Cổ Thụ") with a glowing beacon ring, minimap marker, and completion hook.
 */
export class WorldEventEncounterManager {
  readonly group: Phaser.Physics.Arcade.Group;
  private boss?: EnemyBase;
  private beacon?: Phaser.GameObjects.Arc;
  private activeEvent?: WorldEventInstance;
  private spawnTile?: { tx: number; ty: number };
  private unsubNotify?: () => void;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly regionId: string,
    private readonly floor: number,
    private readonly map: WorldMapData,
    private readonly vfx: VfxManager,
    private readonly playerAtk: number,
    private readonly onDefeated: (boss: EnemyBase) => void,
  ) {
    this.group = scene.physics.add.group({ allowGravity: false });
    this.trySpawnActiveEliteEvent();
    this.unsubNotify = WorldManager.events.onEventNotification((n) => {
      if (n.kind === 'activated' && n.instance.regionId === this.regionId && n.instance.type === 'elite_hunt') {
        this.trySpawnActiveEliteEvent();
      } else if (n.kind === 'expired' && this.activeEvent?.instanceId === n.instance.instanceId) {
        this.despawnBoss();
      }
    });
  }

  private trySpawnActiveEliteEvent(): void {
    if (this.boss?.alive) return;
    const active = WorldManager.events
      .getActiveEvents(this.regionId)
      .find((ev) => ev.type === 'elite_hunt');
    if (!active) return;

    const def = WorldManager.events.getDefinition(active.definitionId);
    const campId = active.payload.eliteHunt?.campId ?? def?.effect.eliteCampId ?? 'camp_elite';
    const tile = resolveEventSpawnTile(this.map, campId);
    const bx = (tile.tx + 0.5) * TILE_SIZE;
    const by = (tile.ty + 0.5) * TILE_SIZE;

    const baseTheme = getBossThemeForFloor(this.floor);
    const isTreant = active.definitionId === 'evt_deepwood_elite_hunt';
    const isAlphaWolf = active.definitionId === 'evt_wolf_pack_hunt';
    const eventTheme = isTreant
      ? {
          ...baseTheme,
          bossNameVi: '✦ THỦ LĨNH TINH ANH CỔ THỤ',
          bossTextureKey: 'w4_boss_ancient_treant',
          accentColor: 0x22c55e,
          phase2Tint: 0x86efac,
        }
      : isAlphaWolf
        ? {
            ...baseTheme,
            bossNameVi: '✦ THỦ LĨNH SÓI HOANG SĂN ĐÊM',
            bossTextureKey: 'w4_boss_alpha_wolf',
            accentColor: 0x818cf8,
            phase2Tint: 0xc4b5fd,
          }
        : {
            ...baseTheme,
            bossNameVi: `✦ ${def?.name ?? 'THỦ LĨNH SỰ KIỆN'}`,
            accentColor: 0xc084fc,
            phase2Tint: 0xe879f9,
          };

    const hpScale = getEnemyHpScale(this.floor, this.playerAtk) * 0.65;
    const atkScale = getEnemyAtkScale(this.floor) * 0.85;

    const onDeath = (dead: EnemyBase): void => {
      this.group.remove(dead, false, false);
      this.vfx.spawnShatter(dead.hitboxCenterX, dead.hitboxCenterY, 32);
      AudioManager.playShatter(true);
      EventBus.emit('boss:stats', { visible: false, name: eventTheme.bossNameVi, hp: 0, maxHp: 1, phase2: false });
      WorldManager.events.recordEliteHuntKill(
        this.regionId,
        campId,
        WorldManager.clock.getCurrentTime().totalGameMinutes,
      );
      this.onDefeated(dead);
      this.despawnBoss();
    };

    this.activeEvent = active;
    this.spawnTile = tile;
    this.boss = new BossFloor1(this.scene, bx, by, hpScale, onDeath, atkScale, eventTheme);
    this.group.add(this.boss);

    this.beacon = this.scene.add.circle(bx, by, 54, eventTheme.accentColor, 0.16).setStrokeStyle(2.5, 0xfacc15, 0.82).setDepth(DEPTH.floor + 2);
    this.scene.tweens.add({
      targets: this.beacon,
      scale: { from: 0.9, to: 1.12 },
      alpha: { from: 0.35, to: 0.85 },
      duration: 720,
      yoyo: true,
      repeat: -1,
    });

    EventBus.emit('ui:toast', {
      message: `✦ ${def?.name ?? 'Thủ Lĩnh Sự Kiện'} đã xuất hiện tại khu rừng!`,
      color: '#e879f9',
    });
  }

  getActiveEnemy(): EnemyBase | undefined {
    return this.boss?.alive ? this.boss : undefined;
  }

  getMinimapDot(): MinimapCampDot | undefined {
    if (!this.boss?.alive || !this.spawnTile) return undefined;
    return {
      x: Math.round(this.boss.hitboxCenterX / TILE_SIZE),
      y: Math.round(this.boss.hitboxCenterY / TILE_SIZE),
      alive: true,
      isElite: true,
    };
  }

  update(deltaMs: number, player: Player, combat: CombatSystem): void {
    if (!this.boss?.alive) return;
    const dist = Math.hypot(player.hitboxCenterX - this.boss.hitboxCenterX, player.hitboxCenterY - this.boss.hitboxCenterY);
    if (dist <= 320) {
      this.boss.update(deltaMs, player, combat, this.vfx);
    } else {
      this.boss.body.setVelocity(0, 0);
    }
  }

  private despawnBoss(): void {
    this.beacon?.destroy();
    this.beacon = undefined;
    if (this.boss) {
      this.group.remove(this.boss, false, false);
      this.boss.destroy();
      this.boss = undefined;
    }
    this.activeEvent = undefined;
    this.spawnTile = undefined;
  }

  destroy(): void {
    this.unsubNotify?.();
    this.unsubNotify = undefined;
    this.despawnBoss();
    this.group.clear(false, false);
  }
}
