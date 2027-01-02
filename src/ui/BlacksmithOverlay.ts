import type Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { LEGENDARY_ASPECTS, ORB_COSTS } from '../config/arpgConfig';
import { BALANCE } from '../config/balance';
import { getUpgradeCost, ITEMS_CONFIG, RARITY_META } from '../config/itemsConfig';
import { getWeaponEvoStage, WEAPON_ARCHETYPES, WEAPON_EVO_META } from '../config/weaponsConfig';
import { EventBus } from '../core/EventBus';
import { I18n, t } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import { getUpgradeSuccessRate } from '../items/InventoryCrafting';
import { createBasicWeapon, createSpecialItem } from '../items/ItemGenerator';
import { ALL_EQUIP_SLOTS, type EquipSlot, type MaterialBag, type MaterialId, type RuneId, type SpecialItemId, type WeaponType } from '../items/ItemTypes';
import { formatGearStats, getEffectiveGearStats } from '../items/StatCalculator';
import { getGearIconDataUrl, MATERIAL_ICON_URL } from '../items/WeaponSpriteRenderer';
import { renderFuseTabBody, renderGemsTabBody, renderStarsInline } from './BlacksmithExtraTabs';
import { bindClick, escHtml, getUiLayer } from './UiDom';

export class BlacksmithOverlay {
  private readonly root: HTMLDivElement;
  private open = false;
  private tab: 'upgrade' | 'gems' | 'fuse' | 'orbs' | 'forge' | 'alchemy' = 'upgrade';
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
        const icon = MATERIAL_ICON_URL[id];
        const img = icon ? `<img class="as-inline-px" src="${icon}" alt="" />` : '';
        return `<span style="color:${ok ? '#86efac' : '#f87171'};font-weight:700;display:inline-flex;align-items:center;gap:3px">${img}${escHtml(t(`mat.${id}`))} ${have}/${v}</span>`;
      })
      .join(' &nbsp;•&nbsp; ');
  }

  private renderSlotPickerLeft(): string {
    return `<div class="as-smith-slot-grid">${ALL_EQUIP_SLOTS.map((slot) => {
      const item = InventorySystem.equipped[slot] ?? null;
      const cls = `as-card clickable${this.selectedSlot === slot ? ' selected' : ''}`;
      const col = item ? RARITY_META[item.rarity].color : '#64748b';
      const iconHtml = item
        ? `<img class="as-wpn-thumb" src="${getGearIconDataUrl(item)}" style="max-width:48px;max-height:24px" alt="" />`
        : `<span style="color:#475569;font-size:11px">—</span>`;
      return `
        <div class="${cls}" data-slot="${slot}" style="margin-bottom:0;padding:7px 8px;border-color:${this.selectedSlot === slot ? '#facc15' : item ? `${col}77` : '#334155'}">
          <div class="as-sub" style="font-size:10px">${escHtml(t(`slot.${slot}`))}</div>
          <div style="display:flex;align-items:center;gap:6px;margin-top:4px">
            ${iconHtml}
            <div style="min-width:0;flex:1">
              <div style="font-size:11.5px;font-weight:800;color:${col};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                ${item ? `${escHtml(item.name)} +${item.upgradeLevel} ${renderStarsInline(item.stars)}` : escHtml(t('inv.empty'))}
              </div>
            </div>
          </div>
        </div>`;
    }).join('')}</div>`;
  }

  private renderBody(): string {
    if (this.tab === 'upgrade') {
      const left = this.renderSlotPickerLeft();
      const item = InventorySystem.equipped[this.selectedSlot] ?? null;
      let right = `<div class="as-card" style="min-height:270px;display:flex;align-items:center;color:#94a3b8">${escHtml(t('smith.need_equip'))}</div>`;
      if (item) {
        const curStage = getWeaponEvoStage(item.upgradeLevel);
        const curEvo = WEAPON_EVO_META[curStage];
        if (item.upgradeLevel >= ITEMS_CONFIG.maxUpgradeLevel) {
          right = `
            <div class="as-card" style="border-color:#facc15;min-height:270px;text-align:center">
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
          const pityPct = Math.round((item.upgradePity ?? 0) * 100);
          const ratePct = Math.round(getUpgradeSuccessRate(item.upgradeLevel, item.upgradePity ?? 0) * 100);

          const beforeIcon = getGearIconDataUrl(item, item.upgradeLevel);
          const afterIcon = getGearIconDataUrl(item, nextLvl);
          const evoBanner = willEvolve
            ? `<div class="as-evo-banner">${escHtml(t('smith.evo_next', { from: t(`evo.${curStage}`), to: t(`evo.${nextStage}`) }))}</div>`
            : `<div style="font-size:12px;color:#38bdf8;margin-bottom:6px">${escHtml(t('smith.evo_same', { next: nextMilestone }))} • ${escHtml(t('smith.vfx_hint'))}</div>`;

          // 4-Stage Visual Evolution Roadmap (+0 -> +3 -> +6 -> +9) so player previews every evolved silhouette!
          const roadmapSteps: ReadonlyArray<[number, 0 | 1 | 2 | 3]> = [[0, 0], [3, 1], [6, 2], [9, 3]];
          const roadmapHtml = `
            <div class="as-evo-roadmap">
              ${roadmapSteps.map(([lvlMark, stIdx]) => {
                const stMeta = WEAPON_EVO_META[stIdx];
                const unlocked = item.upgradeLevel >= lvlMark;
                const isNext = nextStage === stIdx && willEvolve;
                const ico = getGearIconDataUrl(item, lvlMark);
                return `
                  <div class="as-evo-step${unlocked ? ' unlocked' : ''}${isNext ? ' next' : ''}" style="border-color:${isNext ? '#facc15' : unlocked ? stMeta.badgeCss : '#423363'}">
                    <img class="as-wpn-thumb" src="${ico}" style="width:36px;height:36px" alt="" />
                    <span style="color:${stMeta.badgeCss}">+${lvlMark}</span>
                  </div>`;
              }).join('<span style="color:#8c85a6;font-size:12px">▸</span>')}
            </div>`;

          right = `
            <div class="as-card" style="border-color:${willEvolve ? '#facc15' : '#f4c542'};min-height:270px;margin-bottom:0">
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
              ${roadmapHtml}
              ${evoBanner}
              <div class="as-item-stat"><b>${escHtml(t('smith.before'))}:</b> ${escHtml(before)} &nbsp;→&nbsp; <span style="color:#4ade80"><b>${escHtml(t('smith.after'))}:</b> ${escHtml(after)}</span></div>
              <div style="font-size:12px;margin-top:7px;color:${ratePct >= 80 ? '#86efac' : ratePct >= 50 ? '#fde047' : '#fb923c'}">
                🎲 Tỉ lệ thành công: <b>${ratePct}%</b>${pityPct > 0 ? ` <span style="color:#38bdf8">(Bảo hiểm +${pityPct}%)</span>` : ''} • <span style="color:#cbd5e1">An toàn: không vỡ/rớt cấp</span>
              </div>
              <div class="as-sub" style="color:#facc15;margin-top:8px">${escHtml(t('smith.req'))}</div>
              <div style="margin:5px 0 12px;font-size:13px">${this.formatCostHtml(cost)}</div>
              <button class="as-btn ${can ? (willEvolve ? 'gold' : '') : 'disabled'}" data-act="upgrade">${escHtml(can ? `${t('smith.btn_up')} (${ratePct}%)` : t('smith.btn_need'))}</button>
            </div>`;
        }
      }
      return `<div class="as-inv-shell" style="width:880px">${left}<div>${right}</div></div>`;
    }

    if (this.tab === 'gems') {
      return renderGemsTabBody(this.renderSlotPickerLeft(), this.selectedSlot, (c) => this.formatCostHtml(c));
    }

    if (this.tab === 'fuse') {
      return renderFuseTabBody();
    }

    if (this.tab === 'orbs') {
      const left = this.renderSlotPickerLeft();
      const item = InventorySystem.equipped[this.selectedSlot] ?? null;
      const isVi = I18n.getLang() === 'vi';
      let right = `<div class="as-card" style="min-height:270px;display:flex;align-items:center;color:#94a3b8">${escHtml(t('smith.need_equip'))}</div>`;
      if (item) {
        const meta = RARITY_META[item.rarity];
        const canChaos = !item.corrupted && InventorySystem.hasMaterials(ORB_COSTS.chaosReforge);
        const canExalt = !item.corrupted && item.rarity !== 'legendary' && InventorySystem.hasMaterials(ORB_COSTS.exaltedPromote);
        const canVaal = !item.corrupted && InventorySystem.hasMaterials(ORB_COSTS.vaalCorrupt);
        const asp = item.aspectId ? LEGENDARY_ASPECTS[item.aspectId] : null;
        right = `
          <div class="as-card" style="border-color:${meta.color};margin-bottom:0">
            <div class="as-slot-row">
              <div class="as-slot-icon-box" style="width:86px;height:44px;border-color:${meta.color}">
                <img class="as-wpn-thumb" src="${getGearIconDataUrl(item)}" style="max-width:80px;max-height:38px" alt="" />
              </div>
              <div style="flex:1">
                <div class="as-item-name" style="color:${meta.color}">
                  [${escHtml(t(`rarity.${item.rarity}`))}] ${escHtml(item.name)} +${item.upgradeLevel}
                  ${item.corrupted ? '<span class="as-evo-badge" style="color:#ef4444">THA HÓA</span>' : ''}
                  ${item.hasSocket ? '<span class="as-evo-badge" style="color:#38bdf8">◆ LỖ KHẢM</span>' : ''}
                </div>
                <div class="as-item-stat">${escHtml(formatGearStats(getEffectiveGearStats(item)))}</div>
                ${asp ? `<div style="font-size:11.5px;color:${asp.color};font-weight:700">★ ${escHtml(isVi ? asp.nameVi : asp.nameEn)}</div>` : ''}
              </div>
            </div>
            <div class="as-orb-grid">
              <div class="as-orb-card" style="border-color:#7dd3fc">
                <div>
                  <div style="display:flex;align-items:center;gap:6px;font-weight:700;color:#7dd3fc;font-size:13.5px"><img class="as-wpn-thumb" src="assets/icons/raven/orb_chaos.png" style="width:24px;height:24px" alt="" />CẦU HỖN MANG</div>
                  <div style="font-size:12px;color:#e2d9f3;margin-top:4px">Tẩy lại toàn bộ chỉ số & Nội Tại Huyền Thoại.</div>
                  <div style="font-size:11.5px;margin-top:6px">${this.formatCostHtml(ORB_COSTS.chaosReforge)}</div>
                </div>
                <button class="as-btn ${canChaos ? '' : 'disabled'}" style="font-size:12px" data-orb="chaos">TẨY DÒNG</button>
              </div>
              <div class="as-orb-card" style="border-color:#f4b41b">
                <div>
                  <div style="display:flex;align-items:center;gap:6px;font-weight:700;color:#fde047;font-size:13.5px"><img class="as-wpn-thumb" src="assets/icons/raven/orb_exalt.png" style="width:24px;height:24px" alt="" />CẦU THĂNG HOA</div>
                  <div style="font-size:12px;color:#e2d9f3;margin-top:4px">Nâng phẩm lên 1 bậc (tới HUYỀN THOẠI) + Mở Lỗ Khảm & Nội Tại!</div>
                  <div style="font-size:11.5px;margin-top:6px">${this.formatCostHtml(ORB_COSTS.exaltedPromote)}</div>
                </div>
                <button class="as-btn ${canExalt ? 'gold' : 'disabled'}" style="font-size:12px" data-orb="exalt">${item.rarity === 'legendary' ? 'TỐI ĐA' : 'LÊN PHẨM'}</button>
              </div>
              <div class="as-orb-card" style="border-color:#ef4444">
                <div>
                  <div style="display:flex;align-items:center;gap:6px;font-weight:700;color:#fda4af;font-size:13.5px"><img class="as-wpn-thumb" src="assets/icons/raven/orb_vaal.png" style="width:24px;height:24px" alt="" />CẦU HUYẾT ÁM</div>
                  <div style="font-size:12px;color:#e2d9f3;margin-top:4px">Khóa [THA HÓA]: 45% Siêu Buff +24% & Nội Tại, 35% +2 Cấp, 20% Đảo Dòng!</div>
                  <div style="font-size:11.5px;margin-top:6px">${this.formatCostHtml(ORB_COSTS.vaalCorrupt)}</div>
                </div>
                <button class="as-btn ${canVaal ? 'red' : 'disabled'}" style="font-size:12px" data-orb="vaal">${item.corrupted ? 'ĐÃ KHÓA' : 'THA HÓA!'}</button>
              </div>
            </div>
          </div>`;
      }
      return `<div class="as-inv-shell" style="width:880px">${left}<div>${right}</div></div>`;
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
        <div class="as-forge-scroll" style="width:860px;max-width:92vw">
          <div class="as-sub" style="color:#38bdf8;margin-bottom:7px">${escHtml(t('smith.forge_basic_hdr'))}</div>
          <div class="as-forge-grid">${basicCards}</div>
          <div class="as-sub" style="color:#c084fc;margin-bottom:7px">${escHtml(t('smith.forge_epic_hdr'))}</div>
          ${specialCards}
        </div>`;
    }

    const canBrew = InventorySystem.hasMaterials(ITEMS_CONFIG.alchemy.cost) && InventorySystem.potions < BALANCE.potion.maxCount;
    return `
      <div style="width:600px;max-width:88vw">
        <div class="as-card" style="padding:18px;text-align:center">
          <img class="as-wpn-thumb" src="assets/icons/raven/potion.png" style="width:52px;height:52px;margin:0 auto 10px" alt="" />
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
            <button class="as-btn ${this.tab === 'upgrade' ? 'active' : ''}" data-tab="upgrade"><img class="as-inline-px" src="assets/icons/raven/hammer.png" alt="" />${escHtml(t('smith.tab_up'))}</button>
            <button class="as-btn ${this.tab === 'gems' ? 'active' : ''}" data-tab="gems">💎 ÉP NGỌC</button>
            <button class="as-btn gold ${this.tab === 'fuse' ? 'active' : ''}" data-tab="fuse">★ ÉP SAO</button>
            <button class="as-btn orange ${this.tab === 'orbs' ? 'active' : ''}" data-tab="orbs"><img class="as-inline-px" src="assets/icons/raven/orb_exalt.png" alt="" />${escHtml(t('smith.tab_orbs'))}</button>
            <button class="as-btn purple ${this.tab === 'forge' ? 'active' : ''}" data-tab="forge"><img class="as-inline-px" src="assets/icons/raven/swords.png" alt="" />${escHtml(t('smith.tab_forge'))}</button>
            <button class="as-btn green ${this.tab === 'alchemy' ? 'active' : ''}" data-tab="alchemy"><img class="as-inline-px" src="assets/icons/raven/potion.png" alt="" />${escHtml(t('smith.tab_alch'))}</button>
            <button class="as-close-x" data-act="close" title="${escHtml(t('inv.close'))}"></button>
          </div>
        </div>
        ${this.renderBody()}
      </div>`;

    bindClick(this.root.querySelector('[data-act="close"]'), () => this.onClose());
    bindClick(this.root.querySelector('[data-tab="upgrade"]'), () => { this.tab = 'upgrade'; this.render(); });
    bindClick(this.root.querySelector('[data-tab="gems"]'), () => { this.tab = 'gems'; this.render(); });
    bindClick(this.root.querySelector('[data-tab="fuse"]'), () => { this.tab = 'fuse'; this.render(); });
    bindClick(this.root.querySelector('[data-tab="orbs"]'), () => { this.tab = 'orbs'; this.render(); });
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
        EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: res.failed ? '#fb923c' : '#f87171' });
        if (res.failed) { AudioManager.playForgeHammer(false); this.render(); }
      }
    });

    bindClick(this.root.querySelector('[data-act="unlock-socket"]'), () => {
      const res = InventorySystem.unlockSocket(this.selectedSlot);
      if (res.ok) { AudioManager.playForgeHammer(false); EventBus.emit('ui:toast', { message: '◇ Đã đục lỗ khảm ngọc!', color: '#38bdf8' }); this.render(); }
      else EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
    });
    bindClick(this.root.querySelector('[data-act="unsocket"]'), () => {
      const it = InventorySystem.equipped[this.selectedSlot];
      if (it && InventorySystem.unsocketRuneFromItem(it)) {
        AudioManager.playUiClick();
        EventBus.emit('ui:toast', { message: 'Đã tháo ngọc về túi!', color: '#cbd5e1' });
        this.render();
      }
    });
    this.root.querySelectorAll<HTMLElement>('[data-sock-rune]').forEach((el) => {
      bindClick(el, () => {
        const it = InventorySystem.equipped[this.selectedSlot];
        const rid = el.dataset.sockRune as RuneId;
        if (!it) return;
        const res = InventorySystem.socketRuneIntoItem(it, rid);
        if (res.ok) { AudioManager.playForgeHammer(true); EventBus.emit('ui:toast', { message: '◆ Đã khảm ngọc thành công!', color: '#86efac' }); this.render(); }
        else EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
      });
    });
    this.root.querySelectorAll<HTMLElement>('[data-craft-rune]').forEach((el) => {
      bindClick(el, () => {
        const rid = el.dataset.craftRune as RuneId;
        const res = InventorySystem.craftRune(rid);
        if (res.ok) { AudioManager.playLegendaryDrop(); EventBus.emit('ui:toast', { message: '💎 Đã ép thành công +1 Ngọc!', color: '#c084fc' }); this.render(); }
        else EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
      });
    });
    this.root.querySelectorAll<HTMLElement>('[data-fuse-key]').forEach((el) => {
      bindClick(el, () => {
        const res = InventorySystem.fuseThreeForStar(el.dataset.fuseKey!);
        if (res.ok) {
          AudioManager.playLegendaryDrop();
          const runeNote = res.runesReturned ? ` (hoàn ${res.runesReturned} ngọc)` : '';
          EventBus.emit('ui:toast', { message: `★ GHÉP THÀNH CÔNG: ${res.itemName} → ${res.newStars}★!${runeNote}`, color: '#facc15' });
          this.render();
        } else {
          EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
        }
      });
    });

    bindClick(this.root.querySelector('[data-orb="chaos"]'), () => {
      const res = InventorySystem.chaosReforge(this.selectedSlot);
      if (res.ok) { AudioManager.playForgeHammer(false); EventBus.emit('ui:toast', { message: '✦ Cầu Hỗn Mang đã tẩy lại chỉ số!', color: '#38bdf8' }); this.render(); }
      else EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
    });
    bindClick(this.root.querySelector('[data-orb="exalt"]'), () => {
      const res = InventorySystem.exaltedPromote(this.selectedSlot);
      if (res.ok && res.newRarity) { AudioManager.playLegendaryDrop(); EventBus.emit('ui:toast', { message: `✦ THĂNG HOA LÊN ${t(`rarity.${res.newRarity}`)}!`, color: RARITY_META[res.newRarity].color }); this.render(); }
      else EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
    });
    bindClick(this.root.querySelector('[data-orb="vaal"]'), () => {
      const res = InventorySystem.vaalCorrupt(this.selectedSlot);
      if (res.ok) {
        AudioManager.playLegendaryDrop();
        const msg = res.outcome === 'ascended'
          ? '★ THA HÓA ĐẠI THẮNG: +24% CHỈ SỐ + NỘI TẠI + LỖ KHẢM!'
          : res.outcome === 'overcharged'
            ? '✦ THA HÓA ĐỘT PHÁ: +2 CẤP CƯỜNG HÓA NGAY LẬP TỨC!'
            : '⚡ THA HÓA HỖN LOẠN: CHỈ SỐ ĐÃ BỊ ĐẢO LỘN!';
        EventBus.emit('ui:toast', { message: msg, color: res.outcome === 'scrambled' ? '#f87171' : '#fb923c' });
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
