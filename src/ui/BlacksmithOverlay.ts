import type Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { BALANCE } from '../config/balance';
import { getUpgradeCost, ITEMS_CONFIG, RARITY_META } from '../config/itemsConfig';
import { EventBus } from '../core/EventBus';
import { t } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import type { EquipSlot, MaterialBag, MaterialId } from '../items/ItemTypes';
import { formatGearStats, getEffectiveGearStats } from '../items/StatCalculator';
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
        return `
          <div class="${cls}" data-slot="${slot}">
            <div class="as-sub">${escHtml(t(`slot.${slot}`))}</div>
            <div class="as-item-name" style="color:${item ? RARITY_META[item.rarity].color : '#64748b'}">${item ? `${escHtml(item.name)} +${item.upgradeLevel}` : escHtml(t('inv.empty'))}</div>
            ${item ? `<div class="as-item-stat">${escHtml(formatGearStats(getEffectiveGearStats(item)))}</div>` : ''}
          </div>`;
      }).join('');

      const item = InventorySystem.equipped[this.selectedSlot];
      let right = `<div class="as-card" style="min-height:220px;display:flex;align-items:center;color:#94a3b8">${escHtml(t('smith.need_equip'))}</div>`;
      if (item) {
        if (item.upgradeLevel >= ITEMS_CONFIG.maxUpgradeLevel) {
          right = `<div class="as-card" style="border-color:#facc15;min-height:220px"><div class="as-item-name" style="color:${RARITY_META[item.rarity].color}">${escHtml(item.name)} +10</div><div style="color:#facc15;font-weight:700;margin-top:16px">${escHtml(t('smith.max_lvl'))}</div></div>`;
        } else {
          const before = formatGearStats(getEffectiveGearStats(item));
          const after = formatGearStats(getEffectiveGearStats({ ...item, upgradeLevel: item.upgradeLevel + 1 }));
          const cost = getUpgradeCost(item.upgradeLevel);
          const can = InventorySystem.hasMaterials(cost);
          right = `
            <div class="as-card" style="border-color:#f4c542;min-height:220px">
              <div class="as-item-name" style="font-size:16px;color:${RARITY_META[item.rarity].color}">${escHtml(item.name)} &nbsp;+${item.upgradeLevel} → +${item.upgradeLevel + 1}</div>
              <div class="as-item-stat" style="margin-top:10px"><b>${escHtml(t('smith.before'))}:</b> ${escHtml(before)}</div>
              <div class="as-item-stat" style="color:#4ade80;margin-top:4px"><b>${escHtml(t('smith.after'))}:</b> ${escHtml(after)}</div>
              <div class="as-sub" style="color:#facc15;margin-top:14px">${escHtml(t('smith.req'))}</div>
              <div style="margin:6px 0 10px;font-size:13.5px">${this.formatCostHtml(cost)}</div>
              <div style="font-size:12.5px;color:#38bdf8;margin-bottom:14px">${escHtml(t('smith.vfx_hint'))}</div>
              <button class="as-btn ${can ? '' : 'disabled'}" data-act="upgrade">${escHtml(can ? t('smith.btn_up') : t('smith.btn_need'))}</button>
            </div>`;
        }
      }
      return `<div class="as-inv-grid" style="width:760px"><div>${left}</div><div>${right}</div></div>`;
    }

    if (this.tab === 'forge') {
      const cards = ITEMS_CONFIG.specialRecipes.map((rec) => {
        const can = InventorySystem.hasMaterials(rec.cost);
        return `
          <div class="as-card" style="border-color:#c084fc;display:flex;align-items:center;justify-content:space-between;gap:14px">
            <div>
              <div class="as-item-name" style="color:#c084fc">[${escHtml(t('rarity.epic'))}] ${escHtml(rec.name)} &nbsp;<span style="color:#e0fbfc;font-size:13px;font-weight:600">${escHtml(rec.desc)}</span></div>
              <div style="font-size:13px;margin-top:4px">${this.formatCostHtml(rec.cost)}</div>
            </div>
            <button class="as-btn ${can ? 'purple' : 'disabled'}" data-forge="${rec.id}">${escHtml(can ? t('smith.btn_forge') : t('smith.btn_lock'))}</button>
          </div>`;
      }).join('');
      return `<div style="width:760px;max-width:90vw">${cards}</div>`;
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
      const res = InventorySystem.upgradeEquipped(this.selectedSlot);
      if (res.ok) { AudioManager.playChestOpen(); EventBus.emit('ui:toast', { message: `+${res.newLevel}!`, color: '#facc15' }); this.render(); }
      else EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
    });
    this.root.querySelectorAll<HTMLElement>('[data-forge]').forEach((el) => {
      bindClick(el, () => {
        const id = el.dataset.forge as 'obsidian_fang' | 'azure_edge' | 'shadowscale_coat';
        const res = InventorySystem.forgeSpecial(id);
        if (res.ok) { AudioManager.playLinkStart(); EventBus.emit('ui:toast', { message: `${id}!`, color: '#c084fc' }); this.render(); }
        else EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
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
