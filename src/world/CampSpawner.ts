import Phaser from 'phaser';
import type { CombatSystem } from '../combat/CombatSystem';
import type { VfxManager } from '../combat/VfxManager';
import { TILE_SIZE, type EnemyKind } from '../config/constants';
import { getEnemyAtkScale, getEnemyHpScale } from '../config/enemyBalance';
import { pickSpeciesForFloor } from '../config/monsterArchetypes';
import { WORLD_CONFIG, type CampConfig } from '../config/worldConfig';
import type { MinimapCampDot } from '../core/EventBus';
import type { EnemyBase } from '../entities/EnemyBase';
import { MeleeEnemy } from '../entities/MeleeEnemy';
import type { Player } from '../entities/Player';
import { RangedEnemy } from '../entities/RangedEnemy';
import { ShieldEnemy } from '../entities/ShieldEnemy';

export interface CampEcologyHooks {
  getCampBudget(campId: string): number | undefined;
  onCampMemberDefeated(campId: string): void;
}

interface CampSlot {
  camp: CampConfig;
  kind: EnemyKind;
  isElite: boolean;
  spawnX: number;
  spawnY: number;
  homeX: number;
  homeY: number;
  enemy?: EnemyBase;
  respawnTimerMs: number;
}

export class CampSpawner {
  readonly enemiesGroup: Phaser.Physics.Arcade.Group;
  private readonly slots: CampSlot[] = [];
  private readonly hpScale: number;
  private readonly atkScale: number;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly floor: number,
    private readonly vfx: VfxManager,
    private readonly onEnemyKilled: (enemy: EnemyBase, kind: EnemyKind, isElite: boolean) => void,
    camps: readonly CampConfig[] = WORLD_CONFIG.field.camps,
    playerAtk = 0,
    private readonly ecologyHooks?: CampEcologyHooks,
  ) {
    this.enemiesGroup = scene.physics.add.group({ allowGravity: false });
    this.hpScale = getEnemyHpScale(floor, playerAtk);
    this.atkScale = getEnemyAtkScale(floor);

    for (const camp of camps) {
      const homeX = (camp.tx + 0.5) * TILE_SIZE;
      const homeY = (camp.ty + 0.5) * TILE_SIZE;
      const total = camp.members.length;
      const budget = this.ecologyHooks?.getCampBudget(camp.id);
      const maxInitialSpawn = budget !== undefined ? Math.min(total, budget) : total;
      let spawned = 0;

      camp.members.forEach((m, idx) => {
        const ang = (Math.PI * 2 * idx) / total;
        const r = m.isElite ? 0 : 48;
        const slot: CampSlot = {
          camp,
          kind: m.kind,
          isElite: Boolean(m.isElite),
          spawnX: homeX + Math.cos(ang) * r,
          spawnY: homeY + Math.sin(ang) * r,
          homeX,
          homeY,
          respawnTimerMs: 0,
        };
        this.slots.push(slot);
        if (spawned < maxInitialSpawn) {
          this.spawnSlot(slot);
          spawned += 1;
        }
      });
    }
  }

  private spawnSlot(slot: CampSlot): void {
    const species = pickSpeciesForFloor(this.floor, Math.round(slot.spawnX + slot.spawnY));
    const spHpScale = this.hpScale * species.hpMult;
    const spAtkScale = this.atkScale * species.atkMult;
    const effectiveKind = slot.isElite ? slot.kind : species.baseKind;

    const onDeath = (dead: EnemyBase): void => {
      this.enemiesGroup.remove(dead, false, false);
      this.vfx.spawnShatter(dead.hitboxCenterX, dead.hitboxCenterY, slot.isElite ? 22 : undefined);
      this.ecologyHooks?.onCampMemberDefeated(slot.camp.id);
      this.onEnemyKilled(dead, effectiveKind, slot.isElite);
      dead.destroy();
      slot.enemy = undefined;
      slot.respawnTimerMs = slot.isElite ? WORLD_CONFIG.field.eliteRespawnMs : WORLD_CONFIG.field.respawnMs;
    };

    const campCfg = {
      homeX: slot.homeX,
      homeY: slot.homeY,
      isElite: slot.isElite,
      onAggro: (source: EnemyBase) => this.alertNearbyCampmates(slot.camp.id, source),
    };

    const eliteTexture = effectiveKind === 'ranged'
      ? 'w4_mob_monk_purple'
      : effectiveKind === 'shield'
        ? 'w4_mob_lancer_black'
        : 'w4_mob_warrior_red';
    const textureKey = slot.isElite ? eliteTexture : species.textureKey;

    let enemy: EnemyBase;
    if (effectiveKind === 'ranged') {
      enemy = new RangedEnemy(this.scene, slot.spawnX, slot.spawnY, onDeath, spHpScale, campCfg, spAtkScale, textureKey);
    } else if (effectiveKind === 'shield') {
      enemy = new ShieldEnemy(this.scene, slot.spawnX, slot.spawnY, onDeath, spHpScale, campCfg, spAtkScale, textureKey);
    } else {
      enemy = new MeleeEnemy(this.scene, slot.spawnX, slot.spawnY, onDeath, spHpScale, campCfg, spAtkScale, textureKey);
    }

    if (!slot.isElite) {
      enemy.setScale(species.scale);
      if (species.tint !== 0xffffff) enemy.visual.setTint(species.tint);
    }

    slot.enemy = enemy;
    this.enemiesGroup.add(enemy);
  }

  private alertNearbyCampmates(campId: string, source: EnemyBase): void {
    const assistPx = WORLD_CONFIG.field.assistRadiusTiles * TILE_SIZE;
    for (const s of this.slots) {
      if (s.camp.id !== campId || !s.enemy || !s.enemy.alive || s.enemy === source) continue;
      if (Math.hypot(s.enemy.hitboxCenterX - source.hitboxCenterX, s.enemy.hitboxCenterY - source.hitboxCenterY) <= assistPx) {
        s.enemy.forceAggro();
      }
    }
  }

  getEnemies(): EnemyBase[] {
    const list: EnemyBase[] = [];
    for (const s of this.slots) {
      if (s.enemy && s.enemy.alive) list.push(s.enemy);
    }
    return list;
  }

  getMinimapCamps(): MinimapCampDot[] {
    const byCamp = new Map<string, MinimapCampDot>();
    for (const s of this.slots) {
      const existing = byCamp.get(s.camp.id);
      const alive = Boolean(s.enemy && s.enemy.alive);
      if (!existing) {
        byCamp.set(s.camp.id, {
          x: s.camp.tx,
          y: s.camp.ty,
          alive,
          isElite: s.camp.isEliteCamp,
        });
      } else if (alive) {
        existing.alive = true;
      }
    }
    return [...byCamp.values()];
  }

  private countAliveInCamp(campId: string): number {
    let n = 0;
    for (const s of this.slots) {
      if (s.camp.id === campId && s.enemy && s.enemy.alive) n += 1;
    }
    return n;
  }

  update(deltaMs: number, player: Player, combat: CombatSystem): void {
    const safePx = WORLD_CONFIG.field.respawnSafeDistTiles * TILE_SIZE;
    for (const s of this.slots) {
      if (s.enemy && s.enemy.alive) {
        s.enemy.update(deltaMs, player, combat, this.vfx);
        continue;
      }
      const budget = this.ecologyHooks?.getCampBudget(s.camp.id);
      if (budget !== undefined) {
        // Ecology-governed camp: only spawn empty slot when habitat population has recovered above alive count
        if (this.countAliveInCamp(s.camp.id) < budget) {
          const dist = Math.hypot(player.hitboxCenterX - s.spawnX, player.hitboxCenterY - s.spawnY);
          if (dist >= safePx) this.spawnSlot(s);
        }
        continue;
      }
      if (s.respawnTimerMs > 0) {
        s.respawnTimerMs -= deltaMs;
        if (s.respawnTimerMs <= 0) {
          const dist = Math.hypot(player.hitboxCenterX - s.spawnX, player.hitboxCenterY - s.spawnY);
          if (dist < safePx) {
            s.respawnTimerMs = WORLD_CONFIG.field.respawnDelayNearPlayerMs;
          } else {
            this.spawnSlot(s);
          }
        }
      }
    }
  }

  destroy(): void {
    for (const s of this.slots) {
      if (s.enemy) {
        s.enemy.destroy();
        s.enemy = undefined;
      }
    }
    this.slots.length = 0;
    if (this.enemiesGroup?.children) this.enemiesGroup.clear(true, true);
  }
}
