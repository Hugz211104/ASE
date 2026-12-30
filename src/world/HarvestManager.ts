import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import type { VfxManager } from '../combat/VfxManager';
import { DEPTH, TEXTURE_KEYS, TILE_SIZE, type TileCoord } from '../config/constants';
import { WORLD_CONFIG } from '../config/worldConfig';
import { t } from '../core/I18n';
import type { Player } from '../entities/Player';
import { UI_FONT } from '../ui/UiHelpers';
import type { WorldMapData } from './WorldMapGenerator';

export type HarvestKind = 'ore' | 'herb' | 'chest';

interface HarvestNode {
  id: number;
  kind: HarvestKind;
  tx: number;
  ty: number;
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Sprite;
  prompt?: Phaser.GameObjects.Text;
  hp: number;
  maxHp: number;
  active: boolean;
  respawnMs: number;
  hitCooldownMs: number;
}

let nextNodeId = 1;

export class HarvestManager {
  private readonly nodes: HarvestNode[] = [];
  private hitIds = new Set<number>();

  constructor(
    private readonly scene: Phaser.Scene,
    map: WorldMapData,
    private readonly vfx: VfxManager,
    private readonly onHarvest: (kind: HarvestKind, x: number, y: number, tx: number, ty: number) => void,
    isChestOpened?: (tx: number, ty: number) => boolean,
  ) {
    const hCfg = WORLD_CONFIG.field.harvest;
    for (const p of map.oreSpots) {
      this.createNode('ore', p.x, p.y, TEXTURE_KEYS.oreNode, hCfg.oreHits);
    }
    for (const p of map.herbSpots) {
      this.createNode('herb', p.x, p.y, TEXTURE_KEYS.herbNode, hCfg.herbHits, t('harvest.herb'));
    }
    for (const p of map.chestSpots) {
      const opened = isChestOpened?.(p.x, p.y) ?? false;
      this.createNode('chest', p.x, p.y, opened ? TEXTURE_KEYS.chestOpen : TEXTURE_KEYS.chest, 1, t('harvest.chest'), !opened);
    }
  }

  private createNode(
    kind: HarvestKind,
    tx: number,
    ty: number,
    texture: string,
    maxHp: number,
    promptText?: string,
    active = true,
  ): void {
    const x = (tx + 0.5) * TILE_SIZE;
    const y = (ty + 0.5) * TILE_SIZE;
    const sprite = this.scene.add.sprite(x, y, texture).setDepth(DEPTH.landmark);
    let prompt: Phaser.GameObjects.Text | undefined;
    if (promptText) {
      prompt = this.scene.add
        .text(x, y - 24, promptText, {
          fontFamily: UI_FONT,
          fontSize: '8.5px',
          fontStyle: 'bold',
          color: kind === 'chest' ? '#facc15' : '#86efac',
          stroke: '#050811',
          strokeThickness: 2,
          backgroundColor: '#0b1224e6',
          padding: { x: 5, y: 2 },
        })
        .setResolution(2)
        .setOrigin(0.5)
        .setDepth(DEPTH.popup)
        .setVisible(false);
    }
    this.nodes.push({
      id: nextNodeId++,
      kind,
      tx,
      ty,
      x,
      y,
      sprite,
      prompt,
      hp: maxHp,
      maxHp,
      active,
      respawnMs: 0,
      hitCooldownMs: 0,
    });
  }

  hitInArc(originX: number, originY: number, angleRad: number, range: number, arcDeg: number): void {
    const half = Phaser.Math.DegToRad(arcDeg / 2);
    for (const n of this.nodes) {
      if (!n.active || n.kind === 'chest' || n.hitCooldownMs > 0) continue;
      const dx = n.x - originX;
      const dy = n.y - originY;
      const dist = Math.hypot(dx, dy);
      if (dist > range + 14) continue;
      const diff = Math.abs(Phaser.Math.Angle.Wrap(Math.atan2(dy, dx) - angleRad));
      if (diff <= half || dist <= 22) this.damageNode(n);
    }
  }

  hitInCircle(cx: number, cy: number, radius: number): void {
    for (const n of this.nodes) {
      if (!n.active || n.kind === 'chest' || n.hitCooldownMs > 0) continue;
      if (Math.hypot(n.x - cx, n.y - cy) <= radius + 16) this.damageNode(n);
    }
  }

  private damageNode(n: HarvestNode): void {
    n.hitCooldownMs = 150;
    n.hp -= 1;
    this.vfx.spawnDeflectSparks(n.x, n.y - 4);
    if (n.kind === 'ore') AudioManager.playShieldClang();
    else AudioManager.playSlash(0);

    // Quick shake tween
    this.scene.tweens.add({
      targets: n.sprite,
      x: n.x + 3,
      duration: 45,
      yoyo: true,
      repeat: 1,
      onComplete: () => { if (n.sprite.active) n.sprite.x = n.x; },
    });

    if (n.hp <= 0) {
      this.harvestNode(n);
    }
  }

  private harvestNode(n: HarvestNode): void {
    n.active = false;
    n.prompt?.setVisible(false);
    this.vfx.spawnShatter(n.x, n.y, n.kind === 'ore' ? 12 : 8);
    if (n.kind === 'chest') {
      n.sprite.setTexture(TEXTURE_KEYS.chestOpen);
      AudioManager.playChestOpen();
      n.respawnMs = 0; // Chest opens once per floor visit
    } else {
      n.sprite.setVisible(false);
      n.respawnMs = n.kind === 'ore'
        ? WORLD_CONFIG.field.harvest.oreRespawnMs
        : WORLD_CONFIG.field.harvest.herbRespawnMs;
    }
    this.onHarvest(n.kind, n.x, n.y, n.tx, n.ty);
  }

  getInteractHint(player: Player): string | null {
    if (player.isDead) return null;
    const r = WORLD_CONFIG.field.interactRadius;
    for (const n of this.nodes) {
      if (!n.active || n.kind === 'ore') continue;
      if (Math.hypot(player.hitboxCenterX - n.x, player.hitboxCenterY - n.y) <= r) {
        return n.kind === 'chest'
          ? t('harvest.chest').replace('[F] ', '')
          : t('harvest.herb').replace('[F] ', '');
      }
    }
    return null;
  }

  tryInteractF(player: Player): boolean {
    const r = WORLD_CONFIG.field.interactRadius;
    for (const n of this.nodes) {
      if (!n.active || n.kind === 'ore') continue;
      if (Math.hypot(player.hitboxCenterX - n.x, player.hitboxCenterY - n.y) <= r) {
        this.harvestNode(n);
        return true;
      }
    }
    return false;
  }

  getMinimapOres(): TileCoord[] {
    return this.nodes
      .filter((n) => n.active && n.kind === 'ore')
      .map((n) => ({ x: n.tx, y: n.ty }));
  }

  update(deltaMs: number, player: Player): void {
    const r = WORLD_CONFIG.field.interactRadius;
    this.hitIds.clear();
    for (const n of this.nodes) {
      if (n.hitCooldownMs > 0) n.hitCooldownMs -= deltaMs;
      if (!n.active) {
        if (n.respawnMs > 0) {
          n.respawnMs -= deltaMs;
          if (n.respawnMs <= 0) {
            n.active = true;
            n.hp = n.maxHp;
            n.sprite.setVisible(true);
          }
        }
        continue;
      }
      if (n.prompt) {
        const near = Math.hypot(player.hitboxCenterX - n.x, player.hitboxCenterY - n.y) <= r;
        n.prompt.setVisible(near && !player.isDead);
      }
    }
  }

  destroy(): void {
    for (const n of this.nodes) {
      n.sprite.destroy();
      n.prompt?.destroy();
    }
    this.nodes.length = 0;
  }
}
