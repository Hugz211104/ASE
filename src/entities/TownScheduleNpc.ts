import Phaser from 'phaser';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { computeYDepth, DEPTH, TEXTURE_KEYS, TILE_SIZE } from '../config/constants';
import { WORLD_CONFIG } from '../config/worldConfig';
import { EventBus } from '../core/EventBus';
import type { Player } from './Player';
import type { WorldInteractable } from './NpcEntity';
import { UI_FONT } from '../ui/UiHelpers';
import {
  canEventNpcAppear,
  getNpcRelationship,
  getRelationshipTier,
  TIER_LABELS_VI,
} from '../world/npc/NpcRelationshipSystem';
import { WorldManager } from '../world/WorldManager';

/**
 * Lightweight Phaser representation of a scheduled Havenfall resident.
 * Syncs position smoothly from WorldManager.npcSchedules, pauses during interaction,
 * and resumes schedule movement once the player steps away.
 */
export class TownScheduleNpc implements WorldInteractable {
  x = 0;
  y = 0;
  readonly radius = WORLD_CONFIG.town.interactRadius;
  readonly objects: Phaser.GameObjects.GameObject[] = [];

  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly shadow: Phaser.GameObjects.Ellipse;
  private readonly nameTag: Phaser.GameObjects.Text;
  private readonly prompt: Phaser.GameObjects.Text;
  private bobClock = 0;
  private interacting = false;

  constructor(
    scene: Phaser.Scene,
    readonly npcId: string,
    private readonly onInteract?: () => void,
  ) {
    const def = WorldManager.npcSchedules.getDefinition(npcId);
    const st = WorldManager.npcSchedules.getState(npcId);
    this.x = st?.x ?? 480;
    this.y = st?.y ?? 384;

    const livelyById: Record<string, { tex: string; anim: string }> = {
      npc_guild_receptionist: { tex: HAVENFALL_ATLAS_KEYS.lnPriestess, anim: 'ln_priestess_idle' },
      npc_innkeeper: { tex: HAVENFALL_ATLAS_KEYS.lnBarmaid, anim: 'ln_barmaid_idle' },
      npc_town_guard: { tex: HAVENFALL_ATLAS_KEYS.lnCaptain, anim: 'ln_captain_idle' },
    };
    const lively = livelyById[npcId];
    const hasLively = lively && scene.textures.exists(lively.tex) && scene.anims.exists(lively.anim);

    if (hasLively) {
      this.sprite = scene.add
        .sprite(this.x, this.y, lively.tex)
        .setScale(1)
        .setOrigin(0.5, 0.85)
        .setDepth(DEPTH.entity);
      this.sprite.play(lively.anim);
    } else {
      const npcFrameById: Record<string, number> = {
        npc_guild_receptionist: 3,
        npc_innkeeper: 6,
        npc_town_guard: 9,
        npc_river_angler: 0,
        npc_event_bard: 3,
      };
      const frameIdx = npcFrameById[npcId];
      const hasCustomSheet = frameIdx !== undefined && scene.textures.exists(HAVENFALL_ATLAS_KEYS.ansimuzNpc);
      this.sprite = hasCustomSheet
        ? scene.add
            .sprite(this.x, this.y, HAVENFALL_ATLAS_KEYS.ansimuzNpc, frameIdx)
            .setScale(2)
            .setOrigin(0.5, 0.85)
            .setTint(def?.tint ?? 0xffffff)
            .setDepth(DEPTH.entity)
        : scene.add
            .sprite(this.x, this.y, TEXTURE_KEYS.npcSmith)
            .setTint(def?.tint ?? 0xffffff)
            .setDepth(DEPTH.entity);
    }

    this.nameTag = scene.add
      .text(this.x, this.y - 26, def?.displayName ?? npcId, {
        fontFamily: UI_FONT,
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#e0f2fe',
        stroke: '#050811',
        strokeThickness: 2,
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(DEPTH.popup);

    this.prompt = scene.add
      .text(this.x, this.y - 38, '[F] Trò chuyện', {
        fontFamily: UI_FONT,
        fontSize: '8.5px',
        fontStyle: 'bold',
        color: '#fde68a',
        stroke: '#050811',
        strokeThickness: 2,
        backgroundColor: '#0b1224e6',
        padding: { x: 4, y: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(DEPTH.popup)
      .setVisible(false);

    this.shadow = scene.add.ellipse(this.x, this.y + 2, 18, 7, 0x0b0714, 0.28).setDepth(DEPTH.floor + 1);
    this.objects.push(this.shadow, this.sprite, this.nameTag, this.prompt);
  }

  private isVisibleNow(): boolean {
    const def = WorldManager.npcSchedules.getDefinition(this.npcId);
    if (!def?.eventOnly) return true;
    return canEventNpcAppear(WorldManager.events.getActiveEvents().length > 0, WorldManager.clock.getDayIndex());
  }

  update(deltaMs: number, player: Player): void {
    const visible = this.isVisibleNow();
    this.shadow.setVisible(visible);
    this.sprite.setVisible(visible);
    this.nameTag.setVisible(visible);
    if (!visible) {
      this.prompt.setVisible(false);
      return;
    }
    const def = WorldManager.npcSchedules.getDefinition(this.npcId);
    const st = WorldManager.npcSchedules.getState(this.npcId);
    if (st) {
      this.x = Math.round(st.x);
      this.y = Math.round(st.y);
    }
    const tier = getRelationshipTier(getNpcRelationship(this.npcId).points);
    this.nameTag.setText(`${def?.displayName ?? this.npcId} · ${TIER_LABELS_VI[tier]}`);
    this.bobClock += deltaMs * (st?.moving ? 0.01 : 0.004);
    const bob = Math.sin(this.bobClock) * (st?.moving ? 1.8 : 1.0);
    this.shadow.setPosition(this.x, this.y + 2);
    this.sprite.setPosition(this.x, Math.round(this.y + bob));
    this.sprite.setDepth(computeYDepth(this.y, WORLD_CONFIG.town.rows * TILE_SIZE));
    this.nameTag.setPosition(this.x, this.y - 26);
    this.prompt.setPosition(this.x, this.y - 38);

    const near = Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) <= this.radius;
    this.prompt.setVisible(near && !player.isDead);

    if (this.interacting && !near) {
      this.interacting = false;
      WorldManager.npcSchedules.resumeNpcAfterInteraction(this.npcId);
    }
  }

  tryInteract(player: Player): boolean {
    if (!this.isVisibleNow()) return false;
    if (Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) > this.radius) return false;
    this.interacting = true;
    WorldManager.npcSchedules.pauseNpcForInteraction(this.npcId);
    EventBus.emit('ui:open_npc_relation', { npcId: this.npcId });
    this.onInteract?.();
    return true;
  }

  getInteractHint(player: Player): string | null {
    if (player.isDead || !this.isVisibleNow()) return null;
    if (Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) > this.radius) return null;
    return WorldManager.npcSchedules.getDefinition(this.npcId)?.displayName ?? null;
  }

  destroy(): void {
    if (this.interacting) {
      WorldManager.npcSchedules.resumeNpcAfterInteraction(this.npcId);
      this.interacting = false;
    }
    for (const o of this.objects) o.destroy();
  }
}
