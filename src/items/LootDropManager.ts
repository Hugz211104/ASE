import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import type { VfxManager } from '../combat/VfxManager';
import { LEGENDARY_ASPECTS, RUNES_CONFIG } from '../config/arpgConfig';
import { DEPTH } from '../config/constants';
import { ITEMS_CONFIG, MATERIAL_META, RARITY_META } from '../config/itemsConfig';
import { SKILLS_BY_ID, type ActiveSkillId } from '../config/skillsConfig';
import { EventBus } from '../core/EventBus';
import { I18n, t } from '../core/I18n';
import type { Player } from '../entities/Player';
import { escHtml, getUiLayer } from '../ui/UiDom';
import { InventorySystem } from './InventorySystem';
import { isWeaponSlot } from './ItemGenerator';
import type { GearItem, MaterialId, RuneId } from './ItemTypes';
import { formatGearStats, getEffectiveGearStats, getGearPowerScore, getItemWeaponType } from './StatCalculator';
import { getGearIconDataUrl } from './WeaponSpriteRenderer';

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

interface RuneDrop {
  kind: 'rune';
  runeId: RuneId;
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Polygon;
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
  star?: Phaser.GameObjects.Rectangle;
  landed: boolean;
}

interface ScrollDrop {
  kind: 'scroll';
  skillId: ActiveSkillId;
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Rectangle;
  beam: Phaser.GameObjects.Rectangle;
  star: Phaser.GameObjects.Rectangle;
  landed: boolean;
}

type WorldDrop = MaterialDrop | RuneDrop | ScrollDrop | GearDrop;

export class LootDropManager {
  private readonly drops: WorldDrop[] = [];
  private readonly compareEl: HTMLDivElement;
  private nearestGear?: GearDrop;
  private lastCompareId = '';

  constructor(private readonly scene: Phaser.Scene, private readonly vfx: VfxManager) {
    this.compareEl = document.createElement('div');
    this.compareEl.className = 'as-loot-popup';
    this.compareEl.style.display = 'none';
    getUiLayer().appendChild(this.compareEl);
  }

  spawnMaterial(x: number, y: number, id: MaterialId, qty: number): void {
    const meta = MATERIAL_META[id];
    const tx = x + Phaser.Math.Between(-24, 24);
    const ty = y + Phaser.Math.Between(-18, 22);
    const beam = this.scene.add.rectangle(x, y - 10, 4, 22, meta.tint, 0.25).setDepth(DEPTH.loot);
    const sprite = this.scene.add.rectangle(x, y, 7, 7, meta.tint, 1).setStrokeStyle(1, 0x0b1020).setDepth(DEPTH.loot + 1);
    const drop: MaterialDrop = { kind: 'material', id, qty, x, y, sprite, beam, landed: false };
    this.drops.push(drop);
    this.bounceTo(drop, tx, ty, 12);
  }

  spawnRune(x: number, y: number, runeId: RuneId): void {
    const cfg = RUNES_CONFIG[runeId];
    const tx = x + Phaser.Math.Between(-26, 26);
    const ty = y + Phaser.Math.Between(-20, 24);
    const beam = this.scene.add
      .rectangle(x, y - 22, 6, 48, cfg.tint, 0.36)
      .setDepth(DEPTH.loot)
      .setBlendMode(Phaser.BlendModes.ADD);
    const sprite = this.scene.add
      .polygon(x, y, [0, -6, 5, 0, 0, 6, -5, 0], cfg.tint)
      .setStrokeStyle(1, 0xffffff, 0.95)
      .setDepth(DEPTH.loot + 2);
    const drop: RuneDrop = { kind: 'rune', runeId, x, y, sprite, beam, landed: false };
    this.drops.push(drop);
    this.bounceTo(drop, tx, ty, 22);
  }

  spawnSkillScroll(x: number, y: number, skillId: ActiveSkillId): void {
    const cfg = SKILLS_BY_ID[skillId];
    const tx = x + Phaser.Math.Between(-28, 28);
    const ty = y + Phaser.Math.Between(-20, 24);
    const beam = this.scene.add
      .rectangle(x, y - 48, 10, 96, cfg.tint, 0.48)
      .setDepth(DEPTH.loot)
      .setBlendMode(Phaser.BlendModes.ADD);
    const star = this.scene.add
      .rectangle(x, y, 16, 16, 0xfef08a, 0.45)
      .setRotation(0.78)
      .setDepth(DEPTH.loot + 1)
      .setBlendMode(Phaser.BlendModes.ADD);
    const sprite = this.scene.add
      .rectangle(x, y, 10, 12, 0xfef3c7, 1)
      .setStrokeStyle(2, cfg.tint, 1)
      .setDepth(DEPTH.loot + 2);
    this.scene.tweens.add({ targets: star, rotation: Math.PI * 2 + 0.78, yoyo: false, repeat: -1, duration: 1100 });
    AudioManager.playLegendaryDrop();
    this.vfx.spawnShockwave(tx, ty, 3.0, cfg.tint, 340, 14);
    const name = I18n.getLang() === 'vi' ? cfg.scrollNameVi : cfg.scrollNameEn;
    EventBus.emit('ui:toast', { message: `📜 ${name} — BẤM [K] ĐỂ HỌC!`, color: cfg.color });
    const drop: ScrollDrop = { kind: 'scroll', skillId, x, y, sprite, beam, star, landed: false };
    this.drops.push(drop);
    this.bounceTo(drop, tx, ty, 48);
  }

  spawnGear(x: number, y: number, item: GearItem): void {
    const meta = RARITY_META[item.rarity];
    const isLeg = item.rarity === 'legendary';
    const isEpic = item.rarity === 'epic';
    const tx = x + Phaser.Math.Between(-26, 26);
    const ty = y + Phaser.Math.Between(-16, 22);
    const beamH = isLeg ? 116 : isEpic ? 62 : 34;
    const beamW = isLeg ? 12 : isEpic ? 8 : 5;
    const beam = this.scene.add
      .rectangle(x, y - beamH / 2, beamW, beamH, meta.tint, isLeg ? 0.5 : isEpic ? 0.38 : 0.28)
      .setDepth(DEPTH.loot)
      .setBlendMode(Phaser.BlendModes.ADD);
    const sprite = this.scene.add
      .rectangle(x, y, isLeg ? 12 : 10, isLeg ? 12 : 10, meta.tint, 1)
      .setStrokeStyle(isLeg ? 2 : 1, isLeg ? 0xfef08a : 0xffffff, 0.95)
      .setDepth(DEPTH.loot + 2);
    let star: Phaser.GameObjects.Rectangle | undefined;
    if (isLeg) {
      star = this.scene.add.rectangle(x, y, 16, 16, 0xfacc15, 0.45).setRotation(0.78).setDepth(DEPTH.loot + 1).setBlendMode(Phaser.BlendModes.ADD);
      this.scene.tweens.add({ targets: star, rotation: Math.PI * 2 + 0.78, scaleX: 1.25, scaleY: 1.25, yoyo: true, repeat: -1, duration: 900 });
      this.scene.tweens.add({ targets: beam, alpha: { from: 0.32, to: 0.68 }, yoyo: true, repeat: -1, duration: 550 });
      AudioManager.playLegendaryDrop();
      this.vfx.spawnShockwave(tx, ty, 3.2, 0xfb923c, 360, 14);
      this.vfx.flashScreen(0xfb923c, 0.16, 220);
      EventBus.emit('ui:toast', { message: `★ HUYỀN THOẠI RƠI RA: ${item.name}!`, color: '#fb923c' });
    }
    const drop: GearDrop = { kind: 'gear', item, x, y, sprite, beam, star, landed: false };
    this.drops.push(drop);
    this.bounceTo(drop, tx, ty, beamH / 2);
  }

  private bounceTo(drop: WorldDrop, tx: number, ty: number, beamOffsetY: number): void {
    const targets: Phaser.GameObjects.GameObject[] = [drop.sprite, drop.beam];
    if ((drop.kind === 'gear' || drop.kind === 'scroll') && drop.star) targets.push(drop.star);
    this.scene.tweens.add({ targets, x: tx, duration: 320, ease: 'Quad.Out' });
    this.scene.tweens.add({
      targets: drop.sprite,
      y: { from: drop.y, to: ty - 16 },
      duration: 160,
      yoyo: true,
      ease: 'Sine.Out',
      onComplete: () => {
        drop.x = tx; drop.y = ty;
        drop.sprite.setPosition(tx, ty);
        drop.beam.setPosition(tx, ty - beamOffsetY);
        if ((drop.kind === 'gear' || drop.kind === 'scroll') && drop.star) drop.star.setPosition(tx, ty);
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
          d.x += (dx / dist) * step; d.y += (dy / dist) * step;
          d.sprite.setPosition(d.x, d.y); d.beam.setPosition(d.x, d.y - 10);
        }
      } else if (d.kind === 'rune') {
        if (dist <= pickupRadiusPx + 4) {
          InventorySystem.addRune(d.runeId, 1);
          AudioManager.playChestOpen();
          const cfg = RUNES_CONFIG[d.runeId];
          const label = I18n.getLang() === 'vi' ? cfg.nameVi : cfg.nameEn;
          this.vfx.spawnTextPopup(player.hitboxCenterX, player.y - 26, `+1 ${label}`, cfg.color);
          this.removeDropAt(i);
          continue;
        }
        if (dist <= magnetRadiusPx + 14) {
          const step = (magnetSpeed * deltaMs) / 1000;
          d.x += (dx / dist) * step; d.y += (dy / dist) * step;
          d.sprite.setPosition(d.x, d.y); d.beam.setPosition(d.x, d.y - 22);
        }
      } else if (d.kind === 'scroll') {
        if (dist <= pickupRadiusPx + 6) {
          InventorySystem.addSkillScroll(d.skillId, 1);
          AudioManager.playLevelUp();
          const cfg = SKILLS_BY_ID[d.skillId];
          const label = I18n.getLang() === 'vi' ? cfg.scrollNameVi : cfg.scrollNameEn;
          this.vfx.spawnTextPopup(player.hitboxCenterX, player.y - 28, `📜 +1 ${label}`, cfg.color);
          this.removeDropAt(i);
          continue;
        }
        if (dist <= magnetRadiusPx + 20) {
          const step = (magnetSpeed * deltaMs) / 1000;
          d.x += (dx / dist) * step; d.y += (dy / dist) * step;
          d.sprite.setPosition(d.x, d.y); d.beam.setPosition(d.x, d.y - 48); d.star.setPosition(d.x, d.y);
        }
      } else if (dist <= compareRadiusPx && dist < closestDist) {
        closestDist = dist;
        closestGear = d;
      }
    }

    this.nearestGear = closestGear;
    if (closestGear && !player.isDead) {
      this.showCompare(closestGear.item);
    } else if (this.lastCompareId) {
      this.lastCompareId = '';
      this.compareEl.style.display = 'none';
    }
  }

  private showCompare(item: GearItem): void {
    if (this.lastCompareId === item.id) return;
    this.lastCompareId = item.id;
    const meta = RARITY_META[item.rarity];
    const eff = getEffectiveGearStats(item);
    const cur = InventorySystem.equipped[item.slot] ?? null;
    const curEff = cur ? getEffectiveGearStats(cur) : {};
    const pwr = getGearPowerScore(item);
    const curPwr = cur ? getGearPowerScore(cur) : 0;
    const pwrDiff = pwr - curPwr;
    const pwrHtml = pwrDiff > 0 ? `<span class="as-up">▲+${pwrDiff}</span>` : pwrDiff < 0 ? `<span class="as-down">▼${pwrDiff}</span>` : '';

    const deltaHtml = (val: number | undefined, prev: number | undefined, label: string, pct = false): string => {
      const a = val ?? 0; const b = prev ?? 0;
      if (a === 0 && b === 0) return '';
      const diff = pct ? Math.round((a - b) * 100) : a - b;
      const disp = pct ? `${Math.round(a * 100)}%` : `${a}`;
      if (diff > 0) return `${label}: <b>${disp}</b> <span class="as-up">▲+${diff}${pct ? '%' : ''}</span>`;
      if (diff < 0) return `${label}: <b>${disp}</b> <span class="as-down">▼${diff}${pct ? '%' : ''}</span>`;
      return `${label}: <b>${disp}</b>`;
    };

    const parts = [
      deltaHtml(eff.atk, curEff.atk, t('hud.atk')),
      deltaHtml(eff.maxHp, curEff.maxHp, 'HP'),
      deltaHtml(eff.maxGuard, curEff.maxGuard, 'GRD'),
      deltaHtml(eff.critChance, curEff.critChance, t('hud.crit'), true),
      deltaHtml(eff.cdr, curEff.cdr, 'CDR', true),
      deltaHtml(eff.moveSpeedPct, curEff.moveSpeedPct, 'TĐC', true),
      deltaHtml(eff.attackSpeedPct, curEff.attackSpeedPct, 'TĐĐ', true),
      deltaHtml(eff.lifesteal, curEff.lifesteal, 'HÚT', true),
    ].filter(Boolean);

    const icon = getGearIconDataUrl(item);
    const wtTxt = isWeaponSlot(item.slot) ? ` • ${t(`weapon.${getItemWeaponType(item)}`)}` : ` • ${t(`slot.${item.slot}`)}`;
    const asp = item.aspectId ? LEGENDARY_ASPECTS[item.aspectId] : null;
    const aspHtml = asp
      ? `<div style="font-size:11.5px;color:${asp.color};font-weight:700;margin-top:2px">★ ${escHtml(I18n.getLang() === 'vi' ? asp.nameVi : asp.nameEn)}</div>`
      : '';
    const sockHtml = item.hasSocket ? `<span style="color:#38bdf8;font-size:11px;margin-left:6px">◆ LỖ KHẢM</span>` : '';

    this.compareEl.style.borderColor = meta.color;
    this.compareEl.innerHTML = `
      <div class="as-slot-row" style="justify-content:center;margin-bottom:4px">
        <img class="as-wpn-thumb" src="${icon}" style="max-width:74px;max-height:36px" alt="" />
        <div style="text-align:left">
          <div class="title" style="color:${meta.color};margin-bottom:2px">
            [${escHtml(t(`rarity.${item.rarity}`))}${escHtml(wtTxt)}] ${escHtml(item.name)} (T${item.floor})
            <span style="color:#94a3b8;font-size:11.5px;margin-left:4px">⚡${pwr} ${pwrHtml}</span>${sockHtml}
          </div>
          <div class="stats" style="margin-bottom:0">${parts.join(' &nbsp;•&nbsp; ') || escHtml(formatGearStats(eff))}</div>
          ${aspHtml}
        </div>
      </div>
      <div class="hint">${escHtml(t('loot.pickup'))}</div>`;
    this.compareEl.style.display = 'block';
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
    this.lastCompareId = '';
    this.compareEl.style.display = 'none';
    return true;
  }

  private removeDropAt(index: number): void {
    const d = this.drops.splice(index, 1)[0];
    this.scene.tweens.killTweensOf(d.sprite);
    this.scene.tweens.killTweensOf(d.beam);
    d.sprite.destroy();
    d.beam.destroy();
    if ((d.kind === 'gear' || d.kind === 'scroll') && d.star) {
      this.scene.tweens.killTweensOf(d.star);
      d.star.destroy();
    }
  }

  clear(): void {
    for (const d of this.drops) {
      this.scene.tweens.killTweensOf(d.sprite);
      this.scene.tweens.killTweensOf(d.beam);
      d.sprite.destroy();
      d.beam.destroy();
      if ((d.kind === 'gear' || d.kind === 'scroll') && d.star) {
        this.scene.tweens.killTweensOf(d.star);
        d.star.destroy();
      }
    }
    this.drops.length = 0;
    this.nearestGear = undefined;
    this.lastCompareId = '';
    this.compareEl.style.display = 'none';
  }

  destroy(): void {
    this.clear();
    this.compareEl.remove();
  }
}
