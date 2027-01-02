import Phaser from 'phaser';
import { GENSHIN_VFX_KEYS } from '../assets/GenshinVfxManifest';
import { WAVE4_ASSET_KEYS } from '../assets/Wave4SettlementManifest';
import { HAVENFALL_ATLAS_KEYS } from '../assets/Wave2HavenfallManifest';
import { computeYDepth, DEPTH, TEXTURE_KEYS, TILE_SIZE } from '../config/constants';
import { WORLD_CONFIG } from '../config/worldConfig';
import { EventBus } from '../core/EventBus';
import { t } from '../core/I18n';
import type { Player } from '../entities/Player';
import { UI_FONT } from '../ui/UiHelpers';
import { getNpcTier } from '../world/npc/NpcRelationshipSystem';
import { WorldManager } from '../world/WorldManager';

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
    _onOpen: () => void,
  ) {
    this.x = (tx + 0.5) * TILE_SIZE;
    this.y = (ty + 0.5) * TILE_SIZE;
    this.radius = WORLD_CONFIG.town.interactRadius;

    const worldH = WORLD_CONFIG.town.rows * TILE_SIZE;
    const npcShadow = scene.add.ellipse(this.x, this.y + 11, 20, 7, 0x0b0714, 0.28).setDepth(DEPTH.floor + 1);
    const hasSmithAnim = scene.textures.exists(HAVENFALL_ATLAS_KEYS.lnBlacksmith) && scene.anims.exists('ln_blacksmith_idle');
    this.sprite = hasSmithAnim
      ? scene.add.sprite(this.x, this.y, HAVENFALL_ATLAS_KEYS.lnBlacksmith).setDepth(computeYDepth(this.y + 12, worldH))
      : scene.add.sprite(this.x, this.y, TEXTURE_KEYS.npcSmith).setDepth(computeYDepth(this.y + 12, worldH));
    if (hasSmithAnim) this.sprite.play('ln_blacksmith_idle');
    const anvil = scene.add
      .sprite((anvilTx + 0.5) * TILE_SIZE, (anvilTy + 0.5) * TILE_SIZE, TEXTURE_KEYS.anvil)
      .setDepth(computeYDepth((anvilTy + 0.9) * TILE_SIZE, worldH));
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
    this.objects.push(npcShadow, this.sprite, anvil, nameTag, this.prompt);
  }

  update(deltaMs: number, player: Player): void {
    this.bobClock += deltaMs * 0.004;
    this.sprite.y = this.y + Math.sin(this.bobClock) * 1.2;
    const near = Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) <= this.radius;
    this.prompt.setVisible(near && !player.isDead);
  }

  tryInteract(player: Player): boolean {
    if (Math.hypot(player.hitboxCenterX - this.x, player.hitboxCenterY - this.y) > this.radius) return false;
    const st = WorldManager.npcSchedules.getState('npc_blacksmith');
    const tier = getNpcTier('npc_blacksmith');
    const canNightForge = tier === 'close' || tier === 'trusted';
    if (st && !st.isShopOpen && !canNightForge) {
      EventBus.emit('ui:toast', {
        message: '🌙 Lò rèn đóng cửa ban đêm (07:00–18:00). Nâng Thân thiết để rèn đêm!',
        color: '#fdba74',
      });
    }
    EventBus.emit('ui:open_npc_relation', { npcId: 'npc_blacksmith' });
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

    const ring = scene.add.graphics().setDepth(DEPTH.floor + 2).setPosition(this.x, this.y);
    ring.fillStyle(0x38bdf8, 0.055).fillCircle(0, 0, this.radius);
    ring.lineStyle(1, 0x67e8f9, 0.24).strokeCircle(0, 0, this.radius * 0.72);
    ring.lineStyle(1.5, 0x5eead4, 0.22).strokeCircle(0, 0, this.radius);
    scene.tweens.add({
      targets: ring,
      alpha: 0.58,
      scaleX: 1.04,
      scaleY: 1.04,
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.InOut',
    });

    const label = scene.add
      .text(this.x, this.y - 36, t('npc.fountain'), {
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
    // Visual stone fountain is rendered by HavenfallRenderer; add animated pixel healing seal + ripple ring.
    if (scene.textures.exists(GENSHIN_VFX_KEYS.healingSeal) && scene.anims.exists(GENSHIN_VFX_KEYS.healingSeal)) {
      const seal = scene.add
        .sprite(this.x, this.y, GENSHIN_VFX_KEYS.healingSeal)
        .setDisplaySize(this.radius * 1.4, this.radius * 1.4)
        .setAlpha(0.62)
        .setTint(0x67e8f9)
        .setDepth(DEPTH.floor + 2.1)
        .setBlendMode(Phaser.BlendModes.ADD);
      seal.play(GENSHIN_VFX_KEYS.healingSeal);
      this.objects.push(seal);
    }
    this.objects.push(ring, label);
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

    const hasPortalVfx = scene.textures.exists('vfx_magic_portal') && scene.anims.exists('vfx_magic_portal');
    this.sprite = scene.add
      .sprite(this.x, this.y, hasPortalVfx ? 'vfx_magic_portal' : TEXTURE_KEYS.portal)
      .setTint(tint)
      .setAlpha(0.86)
      .setScale(hasPortalVfx ? 0.72 : 0.68)
      .setBlendMode(hasPortalVfx ? Phaser.BlendModes.ADD : Phaser.BlendModes.NORMAL)
      .setDepth(DEPTH.landmark + 0.4);
    if (hasPortalVfx) this.sprite.play({ key: 'vfx_magic_portal', repeat: -1 });
    this.objects.push(this.sprite);

    if (scene.textures.exists(WAVE4_ASSET_KEYS.gateArchway)) {
      const arch = scene.add
        .image(this.x, this.y + 4, WAVE4_ASSET_KEYS.gateArchway)
        .setOrigin(0.5, 0.65)
        .setDepth(DEPTH.landmark + 0.7);
      this.objects.push(arch);
    }

    this.prompt = makePrompt(scene, this.x, this.y - 10, `[F] ${label}`, '#90e0ef');
    this.objects.push(this.prompt);
  }

  update(deltaMs: number, player: Player): void {
    this.pulseClock += deltaMs * 0.004;
    const s = 0.68 + Math.sin(this.pulseClock) * 0.04;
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
