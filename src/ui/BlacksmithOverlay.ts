import type Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE } from '../config/balance';
import { getUpgradeCost, ITEMS_CONFIG, RARITY_META } from '../config/itemsConfig';
import { getWeaponEvoStage, WEAPON_ARCHETYPES, WEAPON_EVO_META } from '../config/weaponsConfig';
import { EventBus } from '../core/EventBus';
import { t } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import { createBasicWeapon, createSpecialItem } from '../items/ItemGenerator';
import type { EquipSlot, MaterialBag, MaterialId, SpecialItemId, WeaponType } from '../items/ItemTypes';
import { formatGearStats, getEffectiveGearStats } from '../items/StatCalculator';
import { getGearIconDataUrl } from '../items/WeaponSpriteRenderer';
import { bindClick, escHtml, getUiLayer } from './UiDom';

export class BlacksmithOverlay {
  private readonly root: HTMLDivElement;
  private open = false;
  private tab: 'upgrade' | 'forge' | 'alchemy' = 'upgrade';
  private selectedSlot: EquipSlot = 'mainHand';

  constructor(_scene: Phaser.Scene, private readonly onClose: () => void) {
    this.root = document.createElement('div');
    this.root.className = 'as-backdrop';
    this.root.style.display = 'none';
    getUiLayer().appendChild(this.root);
  }

  get isOpen(): boolean { return this.open; }
  show(): void { this.open = true; this.root.style.display = 'flex'; this.render(); }
  hide(): void { this.open = false; this.root.style.display = 'none'; }
  refreshIfOpen(): void { if (this.open) this.render(); }

  private formatCostHtml(cost: Partial<MaterialBag>): string {
    return Object.entries(cost)
      .filter(([, v]) => Boolean(v))
      .map(([k, v]) => {
        const id = k as MaterialId;
        const have = InventorySystem.getTotalMaterial(id);
        const ok = have >= (v ?? 0);
        return `<span style="color:${ok ? '#86efac' : '#f87171'};font-weight:700">${escHtml(t(`mat.${id}`))} ${have}/${v}</span>`;
      })
      .join(' &nbsp;•&nbsp; ');
  }

  private renderBody(): string {
    if (this.tab === 'upgrade') {
      const slots: EquipSlot[] = ['mainHand', 'offHand', 'armor'];
      const left = slots.map((slot) => {
        const item = InventorySystem.equipped[slot];
        const cls = `as-card clickable${this.selectedSlot === slot ? ' selected' : ''}`;
        const iconHtml = item
          ? `<div class="as-slot-icon-box" style="width:62px;height:32px;border-color:${RARITY_META[item.rarity].color}55"><img class="as-wpn-thumb" src="${getGearIconDataUrl(item)}" style="max-width:58px;max-height:28px" alt="" /></div>`
          : '';
        return `
          <div class="${cls}" data-slot="${slot}">
            <div class="as-sub">${escHtml(t(`slot.${slot}`))}</div>
            <div class="as-slot-row" style="margin-top:4px">
              ${iconHtml}
              <div style="min-width:0;flex:1">
                <div class="as-item-name" style="color:${item ? RARITY_META[item.rarity].color : '#64748b'};font-size:13.5px">${item ? `${escHtml(item.name)} +${item.upgradeLevel}` : escHtml(t('inv.empty'))}</div>
                ${item ? `<div class="as-item-stat" style="font-size:12px">${escHtml(formatGearStats(getEffectiveGearStats(item)))}</div>` : ''}
              </div>
            </div>
          </div>`;
      }).join('');

      const item = InventorySystem.equipped[this.selectedSlot];
      let right = `<div class="as-card" style="min-height:260px;display:flex;align-items:center;color:#94a3b8">${escHtml(t('smith.need_equip'))}</div>`;
      if (item) {
        const curStage = getWeaponEvoStage(item.upgradeLevel);
        const curEvo = WEAPON_EVO_META[curStage];
        if (item.upgradeLevel >= ITEMS_CONFIG.maxUpgradeLevel) {
          right = `
            <div class="as-card" style="border-color:#facc15;min-height:260px;text-align:center">
              <div class="as-item-name" style="font-size:17px;color:${RARITY_META[item.rarity].color}">${escHtml(item.name)} +10</div>
              <div class="as-evo-stage-box evolve" style="max-width:240px;margin:14px auto">
                <img class="as-wpn-thumb" src="${getGearIconDataUrl(item)}" alt="" />
                <div style="color:${curEvo.badgeCss};font-weight:800;font-size:12.5px">${escHtml(t(`evo.${curStage}`))}</div>
              </div>
              <div style="color:#facc15;font-weight:800;margin-top:10px">${escHtml(t('smith.max_lvl'))}</div>
            </div>`;
        } else {
          const nextLvl = item.upgradeLevel + 1;
          const nextStage = getWeaponEvoStage(nextLvl);
          const nextEvo = WEAPON_EVO_META[nextStage];
          const willEvolve = nextStage > curStage;
          const nextMilestone = curStage === 0 ? 3 : curStage === 1 ? 6 : curStage === 2 ? 9 : 10;

          const before = formatGearStats(getEffectiveGearStats(item));
          const after = formatGearStats(getEffectiveGearStats({ ...item, upgradeLevel: nextLvl }));
          const cost = getUpgradeCost(item.upgradeLevel);
          const can = InventorySystem.hasMaterials(cost);

          const beforeIcon = getGearIconDataUrl(item, item.upgradeLevel);
          const afterIcon = getGearIconDataUrl(item, nextLvl);
          const evoBanner = willEvolve
            ? `<div class="as-evo-banner">${escHtml(t('smith.evo_next', { from: t(`evo.${curStage}`), to: t(`evo.${nextStage}`) }))}</div>`
            : `<div style="font-size:12px;color:#38bdf8;margin-bottom:8px">${escHtml(t('smith.evo_same', { next: nextMilestone }))} • ${escHtml(t('smith.vfx_hint'))}</div>`;

          right = `
            <div class="as-card" style="border-color:${willEvolve ? '#facc15' : '#f4c542'};min-height:260px">
              <div class="as-item-name" style="font-size:16px;color:${RARITY_META[item.rarity].color}">
                ${escHtml(item.name)} &nbsp;+${item.upgradeLevel} → +${nextLvl}
              </div>
              <div class="as-evo-compare">
                <div class="as-evo-stage-box">
                  <div class="as-sub">+${item.upgradeLevel} • <span style="color:${curEvo.badgeCss}">${escHtml(t(`evo.${curStage}`))}</span></div>
                  <img class="as-wpn-thumb" src="${beforeIcon}" alt="" />
                </div>
                <div class="as-evo-arrow">➔</div>
                <div class="as-evo-stage-box${willEvolve ? ' evolve' : ''}">
                  <div class="as-sub">+${nextLvl} • <span style="color:${nextEvo.badgeCss}">${escHtml(t(`evo.${nextStage}`))}</span></div>
                  <img class="as-wpn-thumb" src="${afterIcon}" alt="" />
                </div>
              </div>
              ${evoBanner}
              <div class="as-item-stat"><b>${escHtml(t('smith.before'))}:</b> ${escHtml(before)} &nbsp;→&nbsp; <span style="color:#4ade80"><b>${escHtml(t('smith.after'))}:</b> ${escHtml(after)}</span></div>
              <div class="as-sub" style="color:#facc15;margin-top:10px">${escHtml(t('smith.req'))}</div>
              <div style="margin:5px 0 12px;font-size:13.5px">${this.formatCostHtml(cost)}</div>
              <button class="as-btn ${can ? (willEvolve ? 'gold' : '') : 'disabled'}" data-act="upgrade">${escHtml(can ? t('smith.btn_up') : t('smith.btn_need'))}</button>
            </div>`;
        }
      }
      return `<div class="as-inv-grid" style="width:820px"><div>${left}</div><div>${right}</div></div>`;
    }

    if (this.tab === 'forge') {
      const basicCards = ITEMS_CONFIG.basicWeaponRecipes.map((rec) => {
        const can = InventorySystem.hasMaterials(rec.cost);
        const arch = WEAPON_ARCHETYPES[rec.weaponType];
        const preview = createBasicWeapon(rec.weaponType, InventorySystem.currentFloor);
        const icon = getGearIconDataUrl(preview);
        return `
          <div class="as-card" style="border-color:${arch.colors.css}88;margin-bottom:0;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px">
            <div class="as-slot-row" style="min-width:0;flex:1">
              <div class="as-slot-icon-box" style="width:66px;height:34px;border-color:${arch.colors.css}66">
                <img class="as-wpn-thumb" src="${icon}" style="max-width:60px;max-height:30px" alt="" />
              </div>
              <div style="min-width:0;flex:1">
                <div class="as-item-name" style="font-size:13px;color:${arch.colors.css}">${escHtml(t(`weapon.${rec.weaponType}`))} — ${escHtml(rec.name)}</div>
                <div style="font-size:11.5px;color:#cbd5e1">${escHtml(t(`weapon.trait.${rec.weaponType}`))}</div>
                <div style="font-size:12px;margin-top:2px">${this.formatCostHtml(rec.cost)}</div>
              </div>
            </div>
            <button class="as-btn ${can ? '' : 'disabled'}" style="padding:5px 10px;font-size:12px" data-forge-basic="${rec.weaponType}">${escHtml(can ? t('smith.btn_forge') : t('smith.btn_lock'))}</button>
          </div>`;
      }).join('');

      const specialCards = ITEMS_CONFIG.specialRecipes.map((rec) => {
        const can = InventorySystem.hasMaterials(rec.cost);
        const preview = createSpecialItem(rec.id, InventorySystem.currentFloor);
        const icon = getGearIconDataUrl(preview);
        const wtLabel = rec.weaponType ? ` • ${t(`weapon.${rec.weaponType}`)}` : '';
        return `
          <div class="as-card" style="border-color:#c084fc;display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px;padding:9px 12px">
            <div class="as-slot-row" style="min-width:0;flex:1">
              <div class="as-slot-icon-box" style="width:76px;height:38px;border-color:#c084fc88">
                <img class="as-wpn-thumb" src="${icon}" style="max-width:70px;max-height:34px" alt="" />
              </div>
              <div style="min-width:0;flex:1">
                <div class="as-item-name" style="color:#c084fc;font-size:14px">
                  [${escHtml(t('rarity.epic'))}${escHtml(wtLabel)}] ${escHtml(rec.name)}
                  &nbsp;<span style="color:#e0fbfc;font-size:12.5px;font-weight:600">${escHtml(rec.desc)}</span>
                </div>
                <div style="font-size:12.5px;margin-top:3px">${this.formatCostHtml(rec.cost)}</div>
              </div>
            </div>
            <button class="as-btn ${can ? 'purple' : 'disabled'}" data-forge="${rec.id}">${escHtml(can ? t('smith.btn_forge') : t('smith.btn_lock'))}</button>
          </div>`;
      }).join('');

      return `
        <div class="as-forge-scroll" style="width:820px;max-width:92vw">
          <div class="as-sub" style="color:#38bdf8;margin-bottom:7px">${escHtml(t('smith.forge_basic_hdr'))}</div>
          <div class="as-forge-grid">${basicCards}</div>
          <div class="as-sub" style="color:#c084fc;margin-bottom:7px">${escHtml(t('smith.forge_epic_hdr'))}</div>
          ${specialCards}
        </div>`;
    }

    const canBrew = InventorySystem.hasMaterials(ITEMS_CONFIG.alchemy.cost) && InventorySystem.potions < BALANCE.potion.maxCount;
    return `
      <div style="width:600px;max-width:88vw">
        <div class="as-card" style="border-color:#22c55e;padding:20px;text-align:center">
          <div class="as-item-name" style="font-size:17px;color:#86efac">${escHtml(t('smith.alch_title'))}</div>
          <div class="as-item-stat" style="margin:10px 0">${escHtml(t('smith.alch_stock', { cur: InventorySystem.potions, max: BALANCE.potion.maxCount }))}</div>
          <div style="margin:12px 0 18px;font-size:14px">${this.formatCostHtml(ITEMS_CONFIG.alchemy.cost)}</div>
          <button class="as-btn ${canBrew ? 'green' : 'disabled'}" data-act="brew">${escHtml(canBrew ? t('smith.alch_btn') : t('smith.alch_unavail'))}</button>
        </div>
      </div>`;
  }

  private render(): void {
    this.root.innerHTML = `
      <div class="as-modal gold">
        <div class="as-modal-hdr">
          <div class="as-modal-title">${escHtml(t('smith.title'))}</div>
          <div class="as-tabs">
            <button class="as-btn ${this.tab === 'upgrade' ? 'active' : ''}" data-tab="upgrade">${escHtml(t('smith.tab_up'))}</button>
            <button class="as-btn purple ${this.tab === 'forge' ? 'active' : ''}" data-tab="forge">${escHtml(t('smith.tab_forge'))}</button>
            <button class="as-btn green ${this.tab === 'alchemy' ? 'active' : ''}" data-tab="alchemy">${escHtml(t('smith.tab_alch'))}</button>
            <button class="as-btn red" data-act="close">${escHtml(t('inv.close'))}</button>
          </div>
        </div>
        ${this.renderBody()}
      </div>`;

    bindClick(this.root.querySelector('[data-act="close"]'), () => this.onClose());
    bindClick(this.root.querySelector('[data-tab="upgrade"]'), () => { this.tab = 'upgrade'; this.render(); });
    bindClick(this.root.querySelector('[data-tab="forge"]'), () => { this.tab = 'forge'; this.render(); });
    bindClick(this.root.querySelector('[data-tab="alchemy"]'), () => { this.tab = 'alchemy'; this.render(); });
    this.root.querySelectorAll<HTMLElement>('[data-slot]').forEach((el) => {
      bindClick(el, () => { this.selectedSlot = el.dataset.slot as EquipSlot; this.render(); });
    });
    bindClick(this.root.querySelector('[data-act="upgrade"]'), () => {
      const beforeStage = getWeaponEvoStage(InventorySystem.equipped[this.selectedSlot]?.upgradeLevel ?? 0);
      const res = InventorySystem.upgradeEquipped(this.selectedSlot);
      if (res.ok && res.newLevel !== undefined) {
        const afterStage = getWeaponEvoStage(res.newLevel);
        const evolved = afterStage > beforeStage;
        AudioManager.playForgeHammer(evolved);
        EventBus.emit('ui:toast', {
          message: evolved ? t('smith.evo_done', { stage: t(`evo.${afterStage}`) }) : `+${res.newLevel}!`,
          color: evolved ? '#fde047' : '#facc15',
        });
        this.render();
      } else {
        EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
      }
    });
    this.root.querySelectorAll<HTMLElement>('[data-forge-basic]').forEach((el) => {
      bindClick(el, () => {
        const wt = el.dataset.forgeBasic as WeaponType;
        const res = InventorySystem.forgeBasicWeapon(wt);
        if (res.ok && res.item) {
          AudioManager.playForgeHammer(false);
          EventBus.emit('ui:toast', { message: `${res.item.name} (${t(`weapon.${wt}`)})`, color: WEAPON_ARCHETYPES[wt].colors.css });
          this.render();
        } else {
          EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
        }
      });
    });
    this.root.querySelectorAll<HTMLElement>('[data-forge]').forEach((el) => {
      bindClick(el, () => {
        const id = el.dataset.forge as SpecialItemId;
        const res = InventorySystem.forgeSpecial(id);
        if (res.ok && res.item) {
          AudioManager.playForgeHammer(true);
          EventBus.emit('ui:toast', { message: `✦ ${res.item.name}!`, color: '#c084fc' });
          this.render();
        } else {
          EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
        }
      });
    });
    bindClick(this.root.querySelector('[data-act="brew"]'), () => {
      const res = InventorySystem.brewPotion();
      if (res.ok) { AudioManager.playPotionDrink(); EventBus.emit('ui:toast', { message: '+1 HP Potion!', color: '#86efac' }); this.render(); }
      else EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
    });
  }

  destroy(): void { this.root.remove(); }
}
