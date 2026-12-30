import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import type { VfxManager } from '../combat/VfxManager';
import { DEPTH, GAME_WIDTH } from '../config/constants';
import { ITEMS_CONFIG, MATERIAL_META, RARITY_META } from '../config/itemsConfig';
import { EventBus } from '../core/EventBus';
import { t } from '../core/I18n';
import type { Player } from '../entities/Player';
import { UI_FONT } from '../ui/UiHelpers';
import { InventorySystem } from './InventorySystem';
import type { GearItem, MaterialId } from './ItemTypes';
import { formatGearStats, getEffectiveGearStats } from './StatCalculator';

interface MaterialDrop {
  kind: 'material';
  id: MaterialId;
  qty: number;
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Rectangle;
  beam: Phaser.GameObjects.Rectangle;
  landed: boolean;
}

interface GearDrop {
  kind: 'gear';
  item: GearItem;
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Rectangle;
  beam: Phaser.GameObjects.Rectangle;
  landed: boolean;
}

type WorldDrop = MaterialDrop | GearDrop;

export class LootDropManager {
  private readonly drops: WorldDrop[] = [];
  private readonly compareBg: Phaser.GameObjects.Rectangle;
  private readonly compareText: Phaser.GameObjects.Text;
  private nearestGear?: GearDrop;

  constructor(private readonly scene: Phaser.Scene, private readonly vfx: VfxManager) {
    this.compareBg = scene.add
      .rectangle(GAME_WIDTH / 2, 286, 336, 68, 0x0b1224, 0.96)
      .setStrokeStyle(1.5, 0x4cc9f0, 0.92)
      .setScrollFactor(0)
      .setDepth(45)
      .setVisible(false);
    this.compareText = scene.add
      .text(GAME_WIDTH / 2, 286, '', {
        fontFamily: UI_FONT,
        fontSize: '8.5px',
        fontStyle: 'bold',
        color: '#f8fafc',
        align: 'center',
        lineSpacing: 3,
        stroke: '#050811',
        strokeThickness: 2,
        padding: { top: 2, bottom: 2 },
      })
      .setResolution(2)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(46)
      .setVisible(false);
  }

  spawnMaterial(x: number, y: number, id: MaterialId, qty: number): void {
    const meta = MATERIAL_META[id];
    const tx = x + Phaser.Math.Between(-24, 24);
    const ty = y + Phaser.Math.Between(-18, 22);
    const beam = this.scene.add.rectangle(x, y - 10, 4, 22, meta.tint, 0.25).setDepth(DEPTH.loot);
    const sprite = this.scene.add.rectangle(x, y, 7, 7, meta.tint, 1).setStrokeStyle(1, 0x0b1020).setDepth(DEPTH.loot + 1);
    const drop: MaterialDrop = { kind: 'material', id, qty, x, y, sprite, beam, landed: false };
    this.drops.push(drop);
    this.bounceTo(drop, tx, ty);
  }

  spawnGear(x: number, y: number, item: GearItem): void {
    const meta = RARITY_META[item.rarity];
    const tx = x + Phaser.Math.Between(-22, 22);
    const ty = y + Phaser.Math.Between(-14, 20);
    const beam = this.scene.add.rectangle(x, y - 16, 6, 36, meta.tint, 0.34).setDepth(DEPTH.loot);
    const sprite = this.scene.add.rectangle(x, y, 10, 10, meta.tint, 1).setStrokeStyle(1, 0xffffff, 0.9).setDepth(DEPTH.loot + 1);
    const drop: GearDrop = { kind: 'gear', item, x, y, sprite, beam, landed: false };
    this.drops.push(drop);
    this.bounceTo(drop, tx, ty);
  }

  private bounceTo(drop: WorldDrop, tx: number, ty: number): void {
    this.scene.tweens.add({
      targets: [drop.sprite, drop.beam],
      x: tx,
      duration: 300,
      ease: 'Quad.Out',
    });
    this.scene.tweens.add({
      targets: drop.sprite,
      y: { from: drop.y, to: ty - 14 },
      duration: 150,
      yoyo: true,
      ease: 'Sine.Out',
      onComplete: () => {
        drop.x = tx;
        drop.y = ty;
        drop.sprite.setPosition(tx, ty);
        drop.beam.setPosition(tx, ty - 14);
        drop.landed = true;
      },
    });
  }

  update(deltaMs: number, player: Player): void {
    const { magnetRadiusPx, magnetSpeed, pickupRadiusPx, compareRadiusPx } = ITEMS_CONFIG.loot;
    let closestGear: GearDrop | undefined;
    let closestDist = Infinity;

    for (let i = this.drops.length - 1; i >= 0; i -= 1) {
      const d = this.drops[i];
      if (!d.landed) continue;
      const dx = player.hitboxCenterX - d.x;
      const dy = player.hitboxCenterY - d.y;
      const dist = Math.hypot(dx, dy);

      if (d.kind === 'material') {
        if (dist <= pickupRadiusPx) {
          InventorySystem.addTripMaterial(d.id, d.qty);
          AudioManager.playCoinPickup();
          const m = MATERIAL_META[d.id];
          this.vfx.spawnTextPopup(player.hitboxCenterX, player.y - 24, `+${d.qty} ${t(`mat.${d.id}`)}`, m.color);
          this.removeDropAt(i);
          continue;
        }
        if (dist <= magnetRadiusPx) {
          const step = (magnetSpeed * deltaMs) / 1000;
          d.x += (dx / dist) * step;
          d.y += (dy / dist) * step;
          d.sprite.setPosition(d.x, d.y);
          d.beam.setPosition(d.x, d.y - 10);
        }
      } else if (dist <= compareRadiusPx && dist < closestDist) {
        closestDist = dist;
        closestGear = d;
      }
    }

    this.nearestGear = closestGear;
    if (closestGear && !player.isDead) {
      this.showCompare(closestGear.item);
    } else {
      this.compareBg.setVisible(false);
      this.compareText.setVisible(false);
    }
  }

  private showCompare(item: GearItem): void {
    const meta = RARITY_META[item.rarity];
    const eff = getEffectiveGearStats(item);
    const cur = InventorySystem.equipped[item.slot];
    const curEff = cur ? getEffectiveGearStats(cur) : {};

    const deltaTag = (val: number | undefined, prev: number | undefined, label: string, pct = false): string => {
      const a = val ?? 0;
      const b = prev ?? 0;
      if (a === 0 && b === 0) return '';
      const diff = pct ? Math.round((a - b) * 100) : a - b;
      const disp = pct ? `${Math.round(a * 100)}%` : `${a}`;
      if (diff > 0) return `${label}:${disp} ▲+${diff}${pct ? '%' : ''}`;
      if (diff < 0) return `${label}:${disp} ▼${diff}${pct ? '%' : ''}`;
      return `${label}:${disp}`;
    };

    const parts = [
      deltaTag(eff.atk, curEff.atk, 'ATK'),
      deltaTag(eff.maxHp, curEff.maxHp, 'HP'),
      deltaTag(eff.maxGuard, curEff.maxGuard, 'GRD'),
      deltaTag(eff.critChance, curEff.critChance, 'CRIT', true),
      deltaTag(eff.cdr, curEff.cdr, 'CDR', true),
    ].filter(Boolean);

    this.compareBg.setStrokeStyle(1.5, meta.tint, 0.95).setVisible(true);
    this.compareText
      .setText([
        `[${t(`rarity.${item.rarity}`)} • ${t(`slot.${item.slot}`)}] ${item.name} (T${item.floor})`,
        parts.join('  ') || formatGearStats(eff),
        t('loot.pickup'),
      ].join('\n'))
      .setColor(meta.color)
      .setVisible(true);
  }

  tryPickupNearest(player: Player): boolean {
    if (!this.nearestGear) return false;
    const idx = this.drops.indexOf(this.nearestGear);
    if (idx === -1) return false;
    const item = this.nearestGear.item;
    if (!InventorySystem.addGearToBag(item)) {
      EventBus.emit('ui:toast', { message: t('loot.bag_full'), color: '#f87171' });
      return true;
    }
    AudioManager.playChestOpen();
    this.vfx.spawnTextPopup(player.hitboxCenterX, player.y - 26, t('loot.picked', { name: item.name }), RARITY_META[item.rarity].color);
    this.removeDropAt(idx);
    this.nearestGear = undefined;
    this.compareBg.setVisible(false);
    this.compareText.setVisible(false);
    return true;
  }

  private removeDropAt(index: number): void {
    const d = this.drops.splice(index, 1)[0];
    this.scene.tweens.killTweensOf(d.sprite);
    this.scene.tweens.killTweensOf(d.beam);
    d.sprite.destroy();
    d.beam.destroy();
  }

  clear(): void {
    for (const d of this.drops) {
      this.scene.tweens.killTweensOf(d.sprite);
      this.scene.tweens.killTweensOf(d.beam);
      d.sprite.destroy();
      d.beam.destroy();
    }
    this.drops.length = 0;
    this.nearestGear = undefined;
    this.compareBg.setVisible(false);
    this.compareText.setVisible(false);
  }

  destroy(): void {
    this.clear();
    this.compareBg.destroy();
    this.compareText.destroy();
  }
}
