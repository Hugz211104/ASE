import Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import type { VfxManager } from '../combat/VfxManager';
import { LEGENDARY_ASPECTS, RUNES_CONFIG } from '../config/arpgConfig';
import { DEPTH } from '../config/constants';
import { DAMAGE_CATEGORY_META, ELEMENT_META } from '../config/elementConfig';
import { ITEMS_CONFIG, MATERIAL_META, RARITY_META } from '../config/itemsConfig';
import { SKILLS_BY_ID, type ActiveSkillId } from '../config/skillsConfig';
import { WEAPON_ARCHETYPES } from '../config/weaponsConfig';
import { EventBus } from '../core/EventBus';
import { I18n, t } from '../core/I18n';
import { MobileInput } from '../core/MobileInput';
import type { Player } from '../entities/Player';
import { escHtml, getUiLayer } from '../ui/UiDom';
import { InventorySystem } from './InventorySystem';
import { isWeaponSlot } from './ItemGenerator';
import type { GearItem, MaterialId, RuneId } from './ItemTypes';
import { formatGearStats, getEffectiveGearStats, getGearPowerScore, getItemWeaponType } from './StatCalculator';
import {
  getGearIconDataUrl,
  getGearPhaserTextureKey,
  getMaterialPhaserTextureKey,
  getRunePhaserTextureKey,
  getScrollPhaserTextureKey,
} from './WeaponSpriteRenderer';

interface BaseDrop {
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Ellipse;
  beam: Phaser.GameObjects.Rectangle;
  aura?: Phaser.GameObjects.Arc;
  star?: Phaser.GameObjects.Rectangle;
  landed: boolean;
}

interface MaterialDrop extends BaseDrop {
  kind: 'material';
  id: MaterialId;
  qty: number;
}

interface RuneDrop extends BaseDrop {
  kind: 'rune';
  runeId: RuneId;
}

interface GearDrop extends BaseDrop {
  kind: 'gear';
  item: GearItem;
}

interface ScrollDrop extends BaseDrop {
  kind: 'scroll';
  skillId: ActiveSkillId;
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
    this.compareEl.style.pointerEvents = 'auto';
    this.compareEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      MobileInput.queueAction('interact');
    });
    getUiLayer().appendChild(this.compareEl);
  }

  hasNearbyGear(): boolean {
    return Boolean(this.nearestGear);
  }

  private createDropImage(x: number, y: number, texKey: string, scale: number, tintFallback: number): Phaser.GameObjects.Image {
    const safeKey = this.scene.textures.exists(texKey) ? texKey : 'sword_blade';
    const img = this.scene.add.image(x, y, safeKey).setScale(scale).setDepth(DEPTH.loot + 2);
    if (safeKey === 'sword_blade') img.setTint(tintFallback);
    return img;
  }

  spawnMaterial(x: number, y: number, id: MaterialId, qty: number): void {
    const meta = MATERIAL_META[id];
    const tx = x + Phaser.Math.Between(-24, 24);
    const ty = y + Phaser.Math.Between(-18, 22);
    const shadow = this.scene.add.ellipse(x, y + 7, 13, 5, 0x050812, 0.52).setDepth(DEPTH.loot - 1);
    const beam = this.scene.add.rectangle(x, y - 10, 3, 20, meta.tint, 0.22).setDepth(DEPTH.loot).setBlendMode(Phaser.BlendModes.ADD);
    const sprite = this.createDropImage(x, y, getMaterialPhaserTextureKey(id), 0.56, meta.tint);
    const drop: MaterialDrop = { kind: 'material', id, qty, x, y, sprite, shadow, beam, landed: false };
    this.drops.push(drop);
    this.bounceTo(drop, tx, ty, 10, 7);
  }

  spawnRune(x: number, y: number, runeId: RuneId): void {
    const cfg = RUNES_CONFIG[runeId];
    const tx = x + Phaser.Math.Between(-26, 26);
    const ty = y + Phaser.Math.Between(-20, 24);
    const shadow = this.scene.add.ellipse(x, y + 8, 15, 6, 0x050812, 0.55).setDepth(DEPTH.loot - 1);
    const aura = this.scene.add.circle(x, y, 10, cfg.tint, 0.24).setDepth(DEPTH.loot + 1).setBlendMode(Phaser.BlendModes.ADD);
    const beam = this.scene.add.rectangle(x, y - 22, 6, 48, cfg.tint, 0.36).setDepth(DEPTH.loot).setBlendMode(Phaser.BlendModes.ADD);
    const sprite = this.createDropImage(x, y, getRunePhaserTextureKey(runeId), 0.62, cfg.tint);
    const drop: RuneDrop = { kind: 'rune', runeId, x, y, sprite, shadow, aura, beam, landed: false };
    this.drops.push(drop);
    this.bounceTo(drop, tx, ty, 22, 8);
  }

  spawnSkillScroll(x: number, y: number, skillId: ActiveSkillId): void {
    const cfg = SKILLS_BY_ID[skillId];
    const tx = x + Phaser.Math.Between(-28, 28);
    const ty = y + Phaser.Math.Between(-20, 24);
    const shadow = this.scene.add.ellipse(x, y + 9, 17, 6, 0x050812, 0.58).setDepth(DEPTH.loot - 1);
    const aura = this.scene.add.circle(x, y, 13, cfg.tint, 0.28).setDepth(DEPTH.loot + 1).setBlendMode(Phaser.BlendModes.ADD);
    const beam = this.scene.add.rectangle(x, y - 48, 10, 96, cfg.tint, 0.48).setDepth(DEPTH.loot).setBlendMode(Phaser.BlendModes.ADD);
    const star = this.scene.add.rectangle(x, y, 18, 18, 0xfef08a, 0.42).setRotation(0.78).setDepth(DEPTH.loot + 1).setBlendMode(Phaser.BlendModes.ADD);
    const sprite = this.createDropImage(x, y, getScrollPhaserTextureKey(), 0.72, cfg.tint);
    this.scene.tweens.add({ targets: star, rotation: Math.PI * 2 + 0.78, repeat: -1, duration: 1100 });
    AudioManager.playLegendaryDrop();
    this.vfx.spawnShockwave(tx, ty, 3.0, cfg.tint, 340, 14);
    const name = I18n.getLang() === 'vi' ? cfg.scrollNameVi : cfg.scrollNameEn;
    EventBus.emit('ui:toast', { message: `✦ ${name} — BẤM [K] ĐỂ HỌC!`, color: cfg.color });
    const drop: ScrollDrop = { kind: 'scroll', skillId, x, y, sprite, shadow, aura, beam, star, landed: false };
    this.drops.push(drop);
    this.bounceTo(drop, tx, ty, 48, 9);
  }

  spawnGear(x: number, y: number, item: GearItem): void {
    const meta = RARITY_META[item.rarity];
    const isLeg = item.rarity === 'legendary';
    const isEpic = item.rarity === 'epic';
    const tx = x + Phaser.Math.Between(-26, 26);
    const ty = y + Phaser.Math.Between(-16, 22);
    const beamH = isLeg ? 116 : isEpic ? 64 : item.rarity === 'rare' ? 38 : 24;
    const beamW = isLeg ? 12 : isEpic ? 8 : 5;

    const shadow = this.scene.add.ellipse(x, y + 9, isLeg ? 20 : 16, 6, 0x050812, 0.58).setDepth(DEPTH.loot - 1);
    const aura = this.scene.add
      .circle(x, y, isLeg ? 15 : isEpic ? 12 : 9, meta.tint, isLeg ? 0.34 : isEpic ? 0.24 : 0.16)
      .setDepth(DEPTH.loot + 1)
      .setBlendMode(Phaser.BlendModes.ADD);
    const beam = this.scene.add
      .rectangle(x, y - beamH / 2, beamW, beamH, meta.tint, isLeg ? 0.52 : isEpic ? 0.38 : 0.24)
      .setDepth(DEPTH.loot)
      .setBlendMode(Phaser.BlendModes.ADD);
    const sprite = this.createDropImage(x, y, getGearPhaserTextureKey(item), isLeg ? 0.8 : 0.72, meta.tint);

    let star: Phaser.GameObjects.Rectangle | undefined;
    if (isLeg) {
      star = this.scene.add.rectangle(x, y, 20, 20, 0xfacc15, 0.45).setRotation(0.78).setDepth(DEPTH.loot + 1).setBlendMode(Phaser.BlendModes.ADD);
      this.scene.tweens.add({ targets: star, rotation: Math.PI * 2 + 0.78, scaleX: 1.25, scaleY: 1.25, yoyo: true, repeat: -1, duration: 900 });
      this.scene.tweens.add({ targets: beam, alpha: { from: 0.32, to: 0.68 }, yoyo: true, repeat: -1, duration: 550 });
      AudioManager.playLegendaryDrop();
      this.vfx.spawnShockwave(tx, ty, 3.2, 0xfb923c, 360, 14);
      this.vfx.flashScreen(0xfb923c, 0.16, 220);
      EventBus.emit('ui:toast', { message: `★ HUYỀN THOẠI RƠI RA: ${item.name}!`, color: '#fb923c' });
    }
    const drop: GearDrop = { kind: 'gear', item, x, y, sprite, shadow, aura, beam, star, landed: false };
    this.drops.push(drop);
    this.bounceTo(drop, tx, ty, beamH / 2, 9);
  }

  private bounceTo(drop: WorldDrop, tx: number, ty: number, beamOffsetY: number, shadowOffY: number): void {
    const targets: Phaser.GameObjects.GameObject[] = [drop.sprite, drop.shadow, drop.beam];
    if (drop.aura) targets.push(drop.aura);
    if (drop.star) targets.push(drop.star);
    this.scene.tweens.add({ targets, x: tx, duration: 320, ease: 'Quad.Out' });
    this.scene.tweens.add({ targets: drop.shadow, y: ty + shadowOffY, duration: 320, ease: 'Quad.Out' });
    this.scene.tweens.add({
      targets: drop.sprite,
      y: { from: drop.y, to: ty - 16 },
      duration: 160,
      yoyo: true,
      ease: 'Sine.Out',
      onComplete: () => {
        if (!drop.sprite.active) return;
        drop.x = tx; drop.y = ty;
        drop.sprite.setPosition(tx, ty);
        drop.shadow.setPosition(tx, ty + shadowOffY);
        drop.beam.setPosition(tx, ty - beamOffsetY);
        if (drop.aura) drop.aura.setPosition(tx, ty);
        if (drop.star) drop.star.setPosition(tx, ty);
        drop.landed = true;
        // Subtle floating hover bob on concrete pixel sprite!
        if (drop.kind === 'gear' || drop.kind === 'scroll' || drop.kind === 'rune') {
          this.scene.tweens.add({
            targets: drop.sprite,
            y: ty - 3.5,
            duration: 720,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.InOut',
          });
        }
      },
    });
  }

  private syncDropPos(d: WorldDrop, beamOffY: number, shadowOffY: number): void {
    d.sprite.setPosition(d.x, d.y);
    d.shadow.setPosition(d.x, d.y + shadowOffY);
    d.beam.setPosition(d.x, d.y - beamOffY);
    if (d.aura) d.aura.setPosition(d.x, d.y);
    if (d.star) d.star.setPosition(d.x, d.y);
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
          this.syncDropPos(d, 10, 7);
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
          this.scene.tweens.killTweensOf(d.sprite);
          const step = (magnetSpeed * deltaMs) / 1000;
          d.x += (dx / dist) * step; d.y += (dy / dist) * step;
          this.syncDropPos(d, 22, 8);
        }
      } else if (d.kind === 'scroll') {
        if (dist <= pickupRadiusPx + 6) {
          InventorySystem.addSkillScroll(d.skillId, 1);
          AudioManager.playLevelUp();
          const cfg = SKILLS_BY_ID[d.skillId];
          const label = I18n.getLang() === 'vi' ? cfg.scrollNameVi : cfg.scrollNameEn;
          this.vfx.spawnTextPopup(player.hitboxCenterX, player.y - 28, `+1 ${label}`, cfg.color);
          this.removeDropAt(i);
          continue;
        }
        if (dist <= magnetRadiusPx + 20) {
          this.scene.tweens.killTweensOf(d.sprite);
          const step = (magnetSpeed * deltaMs) / 1000;
          d.x += (dx / dist) * step; d.y += (dy / dist) * step;
          this.syncDropPos(d, 48, 9);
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
    const isVi = I18n.getLang() === 'vi';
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
    const isWpn = isWeaponSlot(item.slot);
    const wt = isWpn ? getItemWeaponType(item) : null;
    const wtTxt = wt ? ` • ${t(`weapon.${wt}`)}` : ` • ${t(`slot.${item.slot}`)}`;
    let elemBadge = '';
    if (wt) {
      const el = item.element ?? WEAPON_ARCHETYPES[wt].defaultElement;
      const eMeta = ELEMENT_META[el];
      const cMeta = DAMAGE_CATEGORY_META[WEAPON_ARCHETYPES[wt].damageCategory];
      elemBadge = `<span style="color:${eMeta.color};font-size:11px;margin-left:6px">[${escHtml(isVi ? eMeta.nameVi : eMeta.nameEn)} • ${escHtml(isVi ? cMeta.nameVi : cMeta.nameEn)}]</span>`;
    }
    const asp = item.aspectId ? LEGENDARY_ASPECTS[item.aspectId] : null;
    const aspHtml = asp
      ? `<div style="font-size:11.5px;color:${asp.color};font-weight:700;margin-top:2px">★ ${escHtml(isVi ? asp.nameVi : asp.nameEn)}</div>`
      : '';
    const sockHtml = item.hasSocket ? `<span style="color:#38bdf8;font-size:11px;margin-left:6px">◆ LỖ KHẢM</span>` : '';

    this.compareEl.style.borderColor = meta.color;
    this.compareEl.innerHTML = `
      <div class="as-slot-row" style="justify-content:center;margin-bottom:4px">
        <img class="as-wpn-thumb" src="${icon}" style="width:36px;height:36px" alt="" />
        <div style="text-align:left">
          <div class="title" style="color:${meta.color};margin-bottom:2px">
            [${escHtml(t(`rarity.${item.rarity}`))}${escHtml(wtTxt)}] ${escHtml(item.name)} (T${item.floor})
            ${elemBadge}
            <span style="color:#94a3b8;font-size:11.5px;margin-left:4px">⚡${pwr} ${pwrHtml}</span>${sockHtml}
          </div>
          <div class="stats" style="margin-bottom:0">${parts.join(' &nbsp;•&nbsp; ') || escHtml(formatGearStats(eff))}</div>
          ${aspHtml}
        </div>
      </div>
      <div class="hint">${escHtml(MobileInput.enabled ? (isVi ? 'CHẠM ĐỂ NHẶT TRANG BỊ' : 'TAP TO PICK UP') : t('loot.pickup'))}</div>`;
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

  private destroyDropVisuals(d: WorldDrop): void {
    this.scene.tweens.killTweensOf(d.sprite);
    this.scene.tweens.killTweensOf(d.shadow);
    this.scene.tweens.killTweensOf(d.beam);
    d.sprite.destroy();
    d.shadow.destroy();
    d.beam.destroy();
    if (d.aura) { this.scene.tweens.killTweensOf(d.aura); d.aura.destroy(); }
    if (d.star) { this.scene.tweens.killTweensOf(d.star); d.star.destroy(); }
  }

  private removeDropAt(index: number): void {
    const d = this.drops.splice(index, 1)[0];
    this.destroyDropVisuals(d);
  }

  clear(): void {
    for (const d of this.drops) this.destroyDropVisuals(d);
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
