import type Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { ITEMS_CONFIG, MATERIAL_META, RARITY_META } from '../config/itemsConfig';
import { getWeaponEvoStage, WEAPON_ARCHETYPES, WEAPON_EVO_META } from '../config/weaponsConfig';
import { EventBus } from '../core/EventBus';
import { t } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import { ALL_MATERIALS, type EquipSlot, type GearItem } from '../items/ItemTypes';
import { formatGearStats, getEffectiveGearStats, getItemWeaponType } from '../items/StatCalculator';
import { getGearIconDataUrl } from '../items/WeaponSpriteRenderer';
import { bindClick, escHtml, getUiLayer } from './UiDom';

export class InventoryOverlay {
  private readonly root: HTMLDivElement;
  private open = false;
  private tab: 'gear' | 'materials' = 'gear';
  private selectedId?: string;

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

  private renderSlotCard(slot: EquipSlot, item: GearItem | null, locked = false): string {
    const border = locked ? '#475569' : item ? RARITY_META[item.rarity].color : '#334155';
    let body = `<div class="as-item-stat" style="color:#64748b">${escHtml(t('inv.empty'))}</div>`;
    if (locked) {
      body = `<div class="as-item-stat" style="color:#94a3b8">${escHtml(t('inv.locked'))}</div>`;
    } else if (item) {
      const lvl = item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : '';
      const stage = getWeaponEvoStage(item.upgradeLevel);
      const evo = WEAPON_EVO_META[stage];
      const icon = getGearIconDataUrl(item);
      const wtTag = item.slot !== 'armor'
        ? `<span style="color:${WEAPON_ARCHETYPES[getItemWeaponType(item)].colors.css};font-size:11px;font-weight:700">${escHtml(t(`weapon.${getItemWeaponType(item)}`))}</span>`
        : '';
      body = `
        <div class="as-slot-row" style="margin-top:4px">
          <div class="as-slot-icon-box" style="border-color:${border}66">
            <img class="as-wpn-thumb" src="${icon}" style="max-width:64px;max-height:30px" alt="" />
          </div>
          <div style="min-width:0;flex:1">
            <div class="as-item-name" style="color:${RARITY_META[item.rarity].color};font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escHtml(item.name)}${lvl}</div>
            <div>${wtTag} <span class="as-evo-badge" style="color:${evo.badgeCss}">${escHtml(t(`evo.${stage}`))}</span></div>
            <div class="as-item-stat" style="font-size:12px;margin-top:2px">${escHtml(formatGearStats(getEffectiveGearStats(item)))}</div>
          </div>
        </div>`;
    }
    return `<div class="as-card" style="border-color:${border}"><div class="as-sub">${escHtml(t(`slot.${slot}`))}</div>${body}</div>`;
  }

  private render(): void {
    const eq = InventorySystem.equipped;
    const st = InventorySystem.getComputedStats();
    const bag = InventorySystem.bag;
    const sel = bag.find((x) => x.id === this.selectedId);

    const leftHtml = `
      <div>
        ${this.renderSlotCard('mainHand', eq.mainHand)}
        ${this.renderSlotCard('offHand', eq.offHand, !InventorySystem.dualBladesUnlocked)}
        ${this.renderSlotCard('armor', eq.armor)}
        <div class="as-card" style="border-color:#38bdf8;margin-bottom:0">
          <div class="as-sub" style="color:#4cc9f0;margin-bottom:6px">${escHtml(t('inv.total_stats'))}</div>
          <div class="as-item-stat" style="line-height:1.65;color:#f1f5f9">
            <div><b>${escHtml(t('hud.atk'))}:</b> ${st.atk}${st.dualBladesActive ? ` <span style="color:#4cc9f0">${escHtml(t('hud.dual'))}</span>` : ''}</div>
            <div><b>MAX HP:</b> ${st.maxHp} &nbsp;•&nbsp; <b>GUARD:</b> ${st.maxGuard}</div>
            <div><b>${escHtml(t('hud.crit'))}:</b> ${Math.round(st.critChance * 100)}% &nbsp;•&nbsp; <b>CDR:</b> ${Math.round(st.cdr * 100)}%</div>
            <div><b>PARRY:</b> ${st.parryWindowMs}ms</div>
          </div>
        </div>
      </div>
    `;

    let rightHtml = '';
    if (this.tab === 'materials') {
      const rows = ALL_MATERIALS.map((id) => {
        const meta = MATERIAL_META[id];
        return `
          <div class="as-mat-row" style="border-left-color:${meta.color}">
            <span style="font-weight:700;color:${meta.color}">${escHtml(t(`mat.${id}`))}</span>
            <span>
              <span style="color:#cbd5e1">${escHtml(t('inv.stash'))}: <b style="color:#fff">${InventorySystem.stashedMaterials[id]}</b></span>
              &nbsp;&nbsp;|&nbsp;&nbsp;
              <span style="color:#fde047">${escHtml(t('inv.trip'))}: <b>${InventorySystem.tripMaterials[id]}</b></span>
            </span>
          </div>`;
      }).join('');
      rightHtml = `<div><div class="as-sub" style="color:#86efac;margin-bottom:10px">${escHtml(t('inv.mat_header'))}</div>${rows}</div>`;
    } else {
      const cells = Array.from({ length: ITEMS_CONFIG.maxBagSize }, (_, i) => {
        const item = bag[i];
        if (!item) return `<div class="as-bag-slot"></div>`;
        const col = RARITY_META[item.rarity].color;
        const tag = item.slot === 'armor'
          ? 'GIÁP'
          : `${WEAPON_ARCHETYPES[getItemWeaponType(item)].iconCode}${item.slot === 'offHand' ? '•P' : ''}`;
        const lvl = item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : '';
        const icon = getGearIconDataUrl(item);
        const cls = `as-bag-slot filled${item.id === this.selectedId ? ' selected' : ''}`;
        return `
          <div class="${cls}" data-item-id="${escHtml(item.id)}" style="border-color:${col}">
            <div class="slot-tag" style="color:${col}">${escHtml(tag)}${lvl}</div>
            <div class="as-bag-icon"><img class="as-wpn-thumb" src="${icon}" alt="" /></div>
            <div class="slot-name">${escHtml(item.name)}</div>
          </div>`;
      }).join('');

      let detailHtml = `<div class="as-card" style="margin-bottom:0;color:#94a3b8;font-size:13.5px;min-height:122px;display:flex;align-items:center">${escHtml(t('inv.pick_hint')).replaceAll('\n', '<br>')}</div>`;
      if (sel) {
        const meta = RARITY_META[sel.rarity];
        const lvl = sel.upgradeLevel > 0 ? ` +${sel.upgradeLevel}` : '';
        const cur = eq[sel.slot];
        const oreBack = meta.salvageOre + Math.floor(sel.oreSpent * ITEMS_CONFIG.salvageRefundRatio);
        const icon = getGearIconDataUrl(sel);
        const stage = getWeaponEvoStage(sel.upgradeLevel);
        const evo = WEAPON_EVO_META[stage];
        const wt = sel.slot !== 'armor' ? getItemWeaponType(sel) : null;
        const traitLine = wt
          ? `<div style="font-size:12px;color:${WEAPON_ARCHETYPES[wt].colors.css};font-weight:700;margin-top:2px">${escHtml(t(`weapon.${wt}`))} — ${escHtml(t(`weapon.trait.${wt}`))}</div>`
          : '';
        detailHtml = `
          <div class="as-card" style="border-color:${meta.color};margin-bottom:0;min-height:122px">
            <div class="as-slot-row">
              <div class="as-slot-icon-box" style="width:94px;height:48px;border-color:${meta.color}">
                <img class="as-wpn-thumb" src="${icon}" style="max-width:88px;max-height:42px" alt="" />
              </div>
              <div style="flex:1;min-width:0">
                <div class="as-item-name" style="color:${meta.color}">
                  [${escHtml(t(`rarity.${sel.rarity}`))}] ${escHtml(sel.name)}${lvl}
                  <span class="as-evo-badge" style="color:${evo.badgeCss}">${escHtml(t(`evo.${stage}`))}</span>
                </div>
                ${traitLine}
                <div class="as-item-stat" style="color:#f8fafc;margin-top:2px">${escHtml(formatGearStats(getEffectiveGearStats(sel)))}</div>
                <div class="as-item-stat" style="color:#94a3b8;font-size:12px">${cur ? `vs ${escHtml(cur.name)}: ${escHtml(formatGearStats(getEffectiveGearStats(cur)))}` : escHtml(t('inv.empty'))}</div>
              </div>
            </div>
            <div class="as-row-actions">
              <button class="as-btn" data-act="equip">${escHtml(t('inv.equip'))}</button>
              <button class="as-btn orange" data-act="salvage">${escHtml(t('inv.salvage', { ore: oreBack, cry: meta.salvageCrystal }))}</button>
            </div>
          </div>`;
      }
      rightHtml = `
        <div>
          <div class="as-sub" style="color:#38bdf8">${escHtml(t('inv.bag_header', { cur: bag.length, max: ITEMS_CONFIG.maxBagSize }))}</div>
          <div class="as-bag-grid">${cells}</div>
          ${detailHtml}
        </div>`;
    }

    this.root.innerHTML = `
      <div class="as-modal">
        <div class="as-modal-hdr">
          <div class="as-modal-title">${escHtml(t('inv.title'))}</div>
          <div class="as-tabs">
            <button class="as-btn ${this.tab === 'gear' ? 'active' : ''}" data-tab="gear">${escHtml(t('inv.tab_gear'))}</button>
            <button class="as-btn green ${this.tab === 'materials' ? 'active' : ''}" data-tab="materials">${escHtml(t('inv.tab_mat'))}</button>
            <button class="as-btn red" data-act="close">${escHtml(t('inv.close'))}</button>
          </div>
        </div>
        <div class="as-inv-grid">${leftHtml}${rightHtml}</div>
      </div>`;

    bindClick(this.root.querySelector('[data-act="close"]'), () => this.onClose());
    bindClick(this.root.querySelector('[data-tab="gear"]'), () => { this.tab = 'gear'; this.render(); });
    bindClick(this.root.querySelector('[data-tab="materials"]'), () => { this.tab = 'materials'; this.render(); });
    this.root.querySelectorAll<HTMLElement>('[data-item-id]').forEach((el) => {
      bindClick(el, () => { this.selectedId = el.dataset.itemId; this.render(); });
    });
    if (sel) {
      bindClick(this.root.querySelector('[data-act="equip"]'), () => {
        const res = InventorySystem.equipFromBag(sel.id);
        if (!res.ok) EventBus.emit('ui:toast', { message: res.reason ?? 'Cannot equip', color: '#f87171' });
        else { this.selectedId = undefined; AudioManager.playChestOpen(); this.render(); }
      });
      bindClick(this.root.querySelector('[data-act="salvage"]'), () => {
        const res = InventorySystem.salvageFromBag(sel.id);
        if (res) {
          this.selectedId = undefined;
          EventBus.emit('ui:toast', { message: `+${res.ore} ${t('mat.iron_ore')}${res.crystal ? ` +${res.crystal} ${t('mat.crystal_shard')}` : ''}`, color: '#fde68a' });
          this.render();
        }
      });
    }
  }

  destroy(): void { this.root.remove(); }
}
