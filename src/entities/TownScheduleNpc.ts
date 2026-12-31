import Phaser from 'phaser';
import { DEPTH, TEXTURE_KEYS } from '../config/constants';
import { WORLD_CONFIG } from '../config/worldConfig';
import { EventBus } from '../core/EventBus';
import type { Player } from './Player';
import type { WorldInteractable } from './NpcEntity';
import { UI_FONT } from '../ui/UiHelpers';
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

    this.sprite = scene.add
      .sprite(this.x, this.y, TEXTURE_KEYS.npcSmith)
      .setTint(def?.tint ?? 0xffffff)
      .setDepth(DEPTH.entity);

    this.nameTag = scene.add
      .text(this.x, this.y - 20, def?.displayName ?? npcId, {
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
      .text(this.x, this.y - 32, '[F] Trò chuyện', {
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

    this.objects.push(this.sprite, this.nameTag, this.prompt);
  }

  update(deltaMs: number, player: Player): void {
    const st = WorldManager.npcSchedules.getState(this.npcId);
    if (st) {
      this.x = Math.round(st.x);
      this.y = Math.round(st.y);
    }
    this.bobClock += deltaMs * (st?.moving ? 0.01 : 0.004);
    const bob = Math.sin(this.bobClock) * (st?.moving ? 1.8 : 1.0);
    this.sprite.setPosition(this.x, this.y + bob);
    this.nameTag.setPosition(this.x, this.y - 20);
    this.prompt.setPosition(this.x, this.y - 32);

    const near = Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) <= this.radius;
    this.prompt.setVisible(near && !player.isDead);

    if (this.interacting && !near) {
      this.interacting = false;
      WorldManager.npcSchedules.resumeNpcAfterInteraction(this.npcId);
    }
  }

  tryInteract(player: Player): boolean {
    if (Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) > this.radius) return false;
    const def = WorldManager.npcSchedules.getDefinition(this.npcId);
    const st = WorldManager.npcSchedules.getState(this.npcId);
    this.interacting = true;
    WorldManager.npcSchedules.pauseNpcForInteraction(this.npcId);
    const status = st?.statusText ?? 'Đang bận';
    const openNote = st?.isShopOpen ? '' : ' (Ngoài giờ mở cửa)';
    EventBus.emit('ui:toast', {
      message: `${def?.displayName ?? this.npcId}: ${status}${openNote}`,
      color: '#fde68a',
    });
    this.onInteract?.();
    return true;
  }

  getInteractHint(player: Player): string | null {
    if (player.isDead) return null;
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
