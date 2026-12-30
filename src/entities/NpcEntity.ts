import Phaser from 'phaser';
import { DEPTH, TEXTURE_KEYS, TILE_SIZE } from '../config/constants';
import { WORLD_CONFIG } from '../config/worldConfig';
import { t } from '../core/I18n';
import type { Player } from '../entities/Player';
import { UI_FONT } from '../ui/UiHelpers';

export interface WorldInteractable {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly objects: Phaser.GameObjects.GameObject[];
  update(deltaMs: number, player: Player): void;
  tryInteract(player: Player): boolean;
  getInteractHint?(player: Player): string | null;
  destroy(): void;
}

function makePrompt(scene: Phaser.Scene, x: number, y: number, label: string, color = '#f8fafc'): Phaser.GameObjects.Text {
  return scene.add
    .text(x, y - 28, label, {
      fontFamily: UI_FONT,
      fontSize: '9px',
      fontStyle: 'bold',
      color,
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

export class BlacksmithNpc implements WorldInteractable {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly objects: Phaser.GameObjects.GameObject[] = [];
  private readonly prompt: Phaser.GameObjects.Text;
  private bobClock = 0;
  private readonly sprite: Phaser.GameObjects.Sprite;

  constructor(
    scene: Phaser.Scene,
    tx: number,
    ty: number,
    anvilTx: number,
    anvilTy: number,
    private readonly onOpen: () => void,
  ) {
    this.x = (tx + 0.5) * TILE_SIZE;
    this.y = (ty + 0.5) * TILE_SIZE;
    this.radius = WORLD_CONFIG.town.interactRadius;

    this.sprite = scene.add.sprite(this.x, this.y, TEXTURE_KEYS.npcSmith).setDepth(DEPTH.entity);
    const anvil = scene.add
      .sprite((anvilTx + 0.5) * TILE_SIZE, (anvilTy + 0.5) * TILE_SIZE, TEXTURE_KEYS.anvil)
      .setDepth(DEPTH.landmark);
    const nameTag = scene.add
      .text(this.x, this.y - 19, t('npc.blacksmith'), {
        fontFamily: UI_FONT,
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#f9a8d4',
        stroke: '#050811',
        strokeThickness: 2,
        padding: { top: 2, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(DEPTH.popup);
    this.prompt = makePrompt(scene, this.x, this.y - 6, t('npc.blacksmith_prompt'), '#f4c542');
    this.objects.push(this.sprite, anvil, nameTag, this.prompt);
  }

  update(deltaMs: number, player: Player): void {
    this.bobClock += deltaMs * 0.004;
    this.sprite.y = this.y + Math.sin(this.bobClock) * 1.2;
    const near = Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) <= this.radius;
    this.prompt.setVisible(near && !player.isDead);
  }

  tryInteract(player: Player): boolean {
    if (Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) > this.radius) return false;
    this.onOpen();
    return true;
  }

  getInteractHint(player: Player): string | null {
    if (player.isDead) return null;
    return Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) <= this.radius
      ? t('npc.blacksmith')
      : null;
  }

  destroy(): void {
    for (const o of this.objects) o.destroy();
  }
}

export class HealingFountain implements WorldInteractable {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly objects: Phaser.GameObjects.GameObject[] = [];
  private healAccum = 0;
  private sparkleClock = 0;

  constructor(private readonly scene: Phaser.Scene, tx: number, ty: number) {
    this.x = (tx + 0.5) * TILE_SIZE;
    this.y = (ty + 0.5) * TILE_SIZE;
    this.radius = WORLD_CONFIG.town.fountain.healRadiusTiles * TILE_SIZE;

    const ring = scene.add.graphics().setDepth(DEPTH.landmark - 1).setPosition(this.x, this.y);
    ring.lineStyle(1.5, 0x52b788, 0.45).strokeCircle(0, 0, this.radius);
    ring.fillStyle(0x52b788, 0.08).fillCircle(0, 0, this.radius);

    const sprite = scene.add.sprite(this.x, this.y, TEXTURE_KEYS.fountain).setDepth(DEPTH.landmark);
    const label = scene.add
      .text(this.x, this.y + 25, t('npc.fountain'), {
        fontFamily: UI_FONT,
        fontSize: '8px',
        fontStyle: 'bold',
        color: '#86efac',
        stroke: '#050811',
        strokeThickness: 2,
        padding: { top: 2, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setDepth(DEPTH.popup);
    this.objects.push(ring, sprite, label);
  }

  update(deltaMs: number, player: Player): void {
    if (player.isDead) return;
    const dist = Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y);
    if (dist > this.radius) {
      this.healAccum = 0;
      return;
    }
    player.refillGuardFull();
    this.healAccum += (WORLD_CONFIG.town.fountain.healPerSec * deltaMs) / 1000;
    if (this.healAccum >= 1) {
      const amount = Math.floor(this.healAccum);
      this.healAccum -= amount;
      if (player.currentHp < player.currentMaxHp) {
        player.healFlat(amount);
      }
    }
    this.sparkleClock += deltaMs;
    if (this.sparkleClock >= 320 && player.currentHp < player.currentMaxHp) {
      this.sparkleClock = 0;
      const dot = this.scene.add
        .rectangle(
          this.x + Phaser.Math.Between(-24, 24),
          this.y + Phaser.Math.Between(-16, 16),
          3,
          3,
          0x86efac,
          0.9,
        )
        .setDepth(DEPTH.vfx);
      this.scene.tweens.add({ targets: dot, y: dot.y - 18, alpha: 0, duration: 480, onComplete: () => dot.destroy() });
    }
  }

  tryInteract(): boolean {
    return false;
  }

  destroy(): void {
    for (const o of this.objects) o.destroy();
  }
}

export class WorldPortal implements WorldInteractable {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
  readonly objects: Phaser.GameObjects.GameObject[] = [];
  private readonly sprite: Phaser.GameObjects.Sprite;
  private readonly prompt: Phaser.GameObjects.Text;
  private readonly labelText: string;
  private pulseClock = 0;
  private triggered = false;

  constructor(
    scene: Phaser.Scene,
    tx: number,
    ty: number,
    label: string,
    tint: number,
    private readonly onActivate: () => void,
    private readonly autoWalkIn = false,
    private readonly oneShot = false,
  ) {
    this.x = (tx + 0.5) * TILE_SIZE;
    this.y = (ty + 0.5) * TILE_SIZE;
    this.radius = WORLD_CONFIG.town.interactRadius;
    this.labelText = label;

    this.sprite = scene.add.sprite(this.x, this.y, TEXTURE_KEYS.portal).setTint(tint).setDepth(DEPTH.landmark);
    this.prompt = makePrompt(scene, this.x, this.y, `[F] ${label}`, '#90e0ef');
    this.objects.push(this.sprite, this.prompt);
  }

  update(deltaMs: number, player: Player): void {
    this.pulseClock += deltaMs * 0.005;
    const s = 1 + Math.sin(this.pulseClock) * 0.07;
    this.sprite.setScale(s);
    const dist = Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y);
    this.prompt.setVisible(dist <= this.radius && !player.isDead);
    if (this.autoWalkIn && !this.triggered && !player.isDead && dist <= 22) {
      this.triggered = true;
      this.onActivate();
    }
  }

  tryInteract(player: Player): boolean {
    if (this.oneShot && this.triggered) return false;
    if (Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) > this.radius) return false;
    if (this.oneShot) this.triggered = true;
    this.onActivate();
    return true;
  }

  getInteractHint(player: Player): string | null {
    if (player.isDead || (this.oneShot && this.triggered)) return null;
    return Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) <= this.radius
      ? this.labelText
      : null;
  }

  destroy(): void {
    for (const o of this.objects) o.destroy();
  }
}
