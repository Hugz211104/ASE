import type Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { RUNES_CONFIG } from '../config/arpgConfig';
import { getHeroClass, type HeroClassId } from '../config/heroClasses';
import { MAX_SKILL_RANK, SKILLS_BY_ID, type ActiveSkillId } from '../config/skillsConfig';
import { EventBus } from '../core/EventBus';
import { I18n, t } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import type { EquipSlot, RuneId } from '../items/ItemTypes';
import { renderSkillsTabHtml } from './inventory/ActiveSkillsTab';
import { renderClassSwitchTabHtml } from './inventory/ClassSwitchTab';
import { renderGearTabHtml, slotToFilter, type BagFilter } from './inventory/GearBagTab';
import { renderMaterialsTabHtml } from './inventory/MaterialsTab';
import { renderTalentsTabHtml } from './inventory/TalentTreeTab';
import { bindClick, escHtml, getUiLayer } from './UiDom';

export type InventoryTab = 'gear' | 'skills' | 'talents' | 'materials' | 'class';

export class InventoryOverlay {
  private readonly root: HTMLDivElement;
  private open = false;
  private tab: InventoryTab = 'gear';
  private filter: BagFilter = 'all';
  private selectedEquipSlot?: EquipSlot;
  private selectedBagId?: string;
  private bulkMode = false;
  private readonly bulkSelectedIds = new Set<string>();
  private selectedTalentId = 'origin_core';
  private treePanX = -730;
  private treePanY = -560;
  private treeZoom = 0.78;
  private treeCentered = false;

  constructor(_scene: Phaser.Scene, private readonly onClose: () => void) {
    this.root = document.createElement('div');
    this.root.className = 'as-backdrop';
    this.root.style.display = 'none';
    getUiLayer().appendChild(this.root);
  }

  get isOpen(): boolean { return this.open; }
  get currentTab(): InventoryTab { return this.tab; }
  show(): void { this.open = true; this.root.style.display = 'flex'; this.render(); }
  showTab(tab: InventoryTab): void { this.tab = tab; this.open = true; this.root.style.display = 'flex'; this.render(); }
  hide(): void { this.open = false; this.root.style.display = 'none'; }
  refreshIfOpen(): void { if (this.open) this.render(); }

  private render(): void {
    const tp = InventorySystem.talentPoints;
    const tpBadge = tp > 0 ? ` (+${tp})` : '';
    const scrollTotal = InventorySystem.getTotalScrollCount();
    const scrollBadge = scrollTotal > 0 ? ` (+${scrollTotal})` : '';
    const bodyHtml =
      this.tab === 'gear'
        ? renderGearTabHtml({
            filter: this.filter,
            selectedEquipSlot: this.selectedEquipSlot,
            selectedBagId: this.selectedBagId,
            bulkMode: this.bulkMode,
            bulkSelectedIds: this.bulkSelectedIds,
          })
        : this.tab === 'skills'
          ? renderSkillsTabHtml()
          : this.tab === 'talents'
            ? renderTalentsTabHtml({
                selectedId: this.selectedTalentId,
                panX: this.treePanX,
                panY: this.treePanY,
                zoom: this.treeZoom,
              })
            : this.tab === 'class'
              ? renderClassSwitchTabHtml()
              : renderMaterialsTabHtml();

    this.root.innerHTML = `
      <div class="as-modal">
        <div class="as-modal-hdr">
          <div class="as-modal-title">${escHtml(t('inv.title'))}</div>
          <div class="as-tabs">
            <button class="as-btn ${this.tab === 'gear' ? 'active' : ''}" data-tab="gear"><img class="as-inline-px" src="assets/icons/raven/bag.png" alt="" />${escHtml(t('inv.tab_gear'))}</button>
            <button class="as-btn purple ${this.tab === 'skills' ? 'active' : ''}" data-tab="skills"><img class="as-inline-px" src="assets/icons/raven/grimoire.png" alt="" />${escHtml(t('inv.tab_skills'))}${scrollBadge}</button>
            <button class="as-btn gold ${this.tab === 'talents' ? 'active' : ''}" data-tab="talents"><img class="as-inline-px" src="assets/icons/raven/talent_trophy.png" alt="" />${escHtml(t('inv.tab_talents'))}${tpBadge}</button>
            <button class="as-btn green ${this.tab === 'materials' ? 'active' : ''}" data-tab="materials"><img class="as-inline-px" src="assets/icons/raven/rune_sapphire.png" alt="" />${escHtml(t('inv.tab_mat'))}</button>
            <button class="as-btn ${this.tab === 'class' ? 'gold active' : ''}" data-tab="class">⚔ CLASS</button>
            <button class="as-close-x" data-act="close" title="${escHtml(t('inv.close'))}"></button>
          </div>
        </div>
        ${bodyHtml}
      </div>`;

    this.bindModalEvents();
  }

  private bindModalEvents(): void {
    bindClick(this.root.querySelector('[data-act="close"]'), () => this.onClose());
    bindClick(this.root.querySelector('[data-tab="gear"]'), () => { this.tab = 'gear'; this.render(); });
    bindClick(this.root.querySelector('[data-tab="skills"]'), () => { this.tab = 'skills'; this.render(); });
    bindClick(this.root.querySelector('[data-tab="talents"]'), () => { this.tab = 'talents'; this.render(); });
    bindClick(this.root.querySelector('[data-tab="materials"]'), () => { this.tab = 'materials'; this.render(); });
    bindClick(this.root.querySelector('[data-tab="class"]'), () => { this.tab = 'class'; this.render(); });

    this.root.querySelectorAll<HTMLElement>('[data-switch-class]').forEach((el) => {
      bindClick(el, () => {
        if ((EventBus.getLastZone()?.zone ?? 'TOWN') !== 'TOWN') {
          EventBus.emit('ui:toast', { message: '🔒 Chỉ đổi Class khi ở trong Làng!', color: '#f87171' });
          return;
        }
        const id = el.dataset.switchClass as HeroClassId;
        if (id === InventorySystem.heroClass) return;
        const res = InventorySystem.switchHeroClass(id);
        if (!res.ok) {
          EventBus.emit('ui:toast', { message: res.reason ?? 'Không thể đổi Class!', color: '#f87171' });
          return;
        }
        const cls = getHeroClass(id);
        AudioManager.playLevelUp();
        EventBus.emit('ui:toast', { message: `⚔ Đã chuyển sang Class: ${cls.nameVi} (${cls.weaponLabelVi})!`, color: cls.accentCss });
        this.render();
      });
    });

    this.bindSkillEvents();
    this.bindGearEvents();
    this.bindTalentEvents();
  }

  private bindSkillEvents(): void {
    this.root.querySelectorAll<HTMLElement>('[data-learn-skill]').forEach((el) => {
      bindClick(el, () => {
        const sid = el.dataset.learnSkill as ActiveSkillId;
        const cfg = SKILLS_BY_ID[sid];
        const res = InventorySystem.useSkillScroll(sid);
        if (!res.ok) {
          EventBus.emit('ui:toast', { message: res.reason ?? 'Không thể dùng cuộn sách!', color: '#f87171' });
          return;
        }
        AudioManager.playLevelUp();
        const isVi = I18n.getLang() === 'vi';
        const nm = isVi ? cfg.nameVi : cfg.nameEn;
        EventBus.emit('ui:toast', {
          message: res.learned
            ? `📜 ${isVi ? `Đã lĩnh hội & gắn [${cfg.slot.toUpperCase()}]:` : `Learned & equipped [${cfg.slot.toUpperCase()}]:`} ${nm}!`
            : `⬆ ${nm} ★${res.newRank}/${MAX_SKILL_RANK}!`,
          color: cfg.color,
        });
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-equip-skill]').forEach((el) => {
      bindClick(el, () => {
        const sid = el.dataset.equipSkill as ActiveSkillId;
        if (InventorySystem.equipActiveSkill(sid)) {
          const cfg = SKILLS_BY_ID[sid];
          AudioManager.playChestOpen();
          const isVi = I18n.getLang() === 'vi';
          EventBus.emit('ui:toast', {
            message: `✦ ${isVi ? `Đã trang bị ô [${cfg.slot.toUpperCase()}]:` : `Equipped [${cfg.slot.toUpperCase()}]:`} ${isVi ? cfg.nameVi : cfg.nameEn}`,
            color: cfg.color,
          });
          this.render();
        }
      });
    });
  }

  private bindGearEvents(): void {
    this.root.querySelectorAll<HTMLElement>('[data-filter]').forEach((el) => {
      bindClick(el, () => { this.filter = el.dataset.filter as BagFilter; this.render(); });
    });

    this.root.querySelectorAll<HTMLElement>('[data-eq-slot]').forEach((el) => {
      bindClick(el, () => {
        const slot = el.dataset.eqSlot as EquipSlot;
        this.selectedEquipSlot = slot;
        this.selectedBagId = undefined;
        this.filter = slotToFilter(slot);
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-item-id]').forEach((el) => {
      bindClick(el, () => {
        const id = el.dataset.itemId;
        if (!id) return;
        if (this.bulkMode) {
          if (this.bulkSelectedIds.has(id)) this.bulkSelectedIds.delete(id);
          else this.bulkSelectedIds.add(id);
          this.selectedBagId = id;
        } else {
          this.selectedBagId = id;
        }
        this.render();
      });
    });

    bindClick(this.root.querySelector('[data-act="toggle-bulk"]'), () => {
      this.bulkMode = !this.bulkMode;
      if (!this.bulkMode) this.bulkSelectedIds.clear();
      AudioManager.playUiClick();
      this.render();
    });

    bindClick(this.root.querySelector('[data-act="bulk-clear"]'), () => {
      this.bulkSelectedIds.clear();
      AudioManager.playUiClick();
      this.render();
    });

    bindClick(this.root.querySelector('[data-act="salvage-selected"]'), () => {
      const res = InventorySystem.salvageBatch([...this.bulkSelectedIds]);
      if (res.count > 0) {
        this.bulkSelectedIds.clear();
        this.selectedBagId = undefined;
        AudioManager.playForgeHammer(false);
        const runeNote = res.runesReturned > 0 ? ` (+${res.runesReturned} Ngọc hoàn trả)` : '';
        EventBus.emit('ui:toast', {
          message: `Tái chế ${res.count} món: +${res.ore} Quặng${res.crystal ? ` +${res.crystal} Pha Lê` : ''}${runeNote}!`,
          color: '#fde68a',
        });
        this.render();
      }
    });

    this.root.querySelectorAll<HTMLElement>('[data-bulk-rarity]').forEach((el) => {
      bindClick(el, () => {
        const maxR = el.dataset.bulkRarity as 'common' | 'rare' | 'epic';
        const res = InventorySystem.salvageByMaxRarity(maxR);
        if (res.count > 0) {
          this.bulkSelectedIds.clear();
          this.selectedBagId = undefined;
          AudioManager.playForgeHammer(false);
          const runeNote = res.runesReturned > 0 ? ` (+${res.runesReturned} Ngọc)` : '';
          EventBus.emit('ui:toast', {
            message: `Đã rã hàng loạt ${res.count} món: +${res.ore} Quặng${res.crystal ? ` +${res.crystal} Pha Lê` : ''}${runeNote}!`,
            color: '#fde68a',
          });
          this.render();
        }
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-act="swap-hands"]').forEach((el) => {
      bindClick(el, () => {
        if (InventorySystem.swapWeaponHands()) {
          AudioManager.playChestOpen();
          EventBus.emit('ui:toast', { message: '⇄ Đã đổi vũ khí Tay Chính ↔ Tay Phụ!', color: '#4cc9f0' });
          this.render();
        }
      });
    });

    const activeBagItem = InventorySystem.bag.find((x) => x.id === this.selectedBagId);
    const activeEqItem = !activeBagItem && this.selectedEquipSlot ? (InventorySystem.equipped[this.selectedEquipSlot] ?? null) : null;
    const inspectedItem = activeBagItem ?? activeEqItem;

    if (inspectedItem) {
      this.root.querySelectorAll<HTMLElement>('[data-socket-rune]').forEach((el) => {
        bindClick(el, () => {
          const rId = el.dataset.socketRune as RuneId;
          const res = InventorySystem.socketRuneIntoItem(inspectedItem, rId);
          if (res.ok) {
            AudioManager.playForgeHammer(true);
            EventBus.emit('ui:toast', { message: `◆ Đã khảm ${RUNES_CONFIG[rId].nameVi}!`, color: RUNES_CONFIG[rId].color });
            this.render();
          }
        });
      });
      bindClick(this.root.querySelector('[data-act="unsocket"]'), () => {
        if (InventorySystem.unsocketRuneFromItem(inspectedItem)) {
          AudioManager.playUiClick();
          this.render();
        }
      });
    }

    if (activeEqItem) {
      bindClick(this.root.querySelector('[data-act="unequip"]'), () => {
        const res = InventorySystem.unequipSlot(activeEqItem.slot);
        if (!res.ok) EventBus.emit('ui:toast', { message: res.reason ?? 'Error', color: '#f87171' });
        else { AudioManager.playUiClick(); this.render(); }
      });
    }

    if (activeBagItem) {
      const doEquip = (slot?: EquipSlot): void => {
        const res = InventorySystem.equipFromBag(activeBagItem.id, slot);
        if (!res.ok) EventBus.emit('ui:toast', { message: res.reason ?? 'Cannot equip', color: '#f87171' });
        else { this.selectedBagId = undefined; AudioManager.playChestOpen(); this.render(); }
      };
      bindClick(this.root.querySelector('[data-act="equip-main"]'), () => doEquip('mainHand'));
      bindClick(this.root.querySelector('[data-act="equip-off"]'), () => doEquip('offHand'));
      bindClick(this.root.querySelector('[data-act="equip-slot"]'), () => doEquip(activeBagItem.slot));
      bindClick(this.root.querySelector('[data-act="salvage"]'), () => {
        const res = InventorySystem.salvageFromBag(activeBagItem.id);
        if (res) {
          this.selectedBagId = undefined;
          EventBus.emit('ui:toast', { message: `+${res.ore} ${t('mat.iron_ore')}${res.crystal ? ` +${res.crystal} ${t('mat.crystal_shard')}` : ''}`, color: '#fde68a' });
          this.render();
        }
      });
    }
  }

  private centerTalentViewport(): void {
    const vp = this.root.querySelector<HTMLElement>('[data-poe-viewport="1"]');
    const vw = vp?.clientWidth || 720;
    const vh = vp?.clientHeight || 400;
    this.treePanX = Math.round(vw / 2 - 1100 * this.treeZoom);
    this.treePanY = Math.round(vh / 2 - 750 * this.treeZoom);
  }

  private bindTalentEvents(): void {
    const vp = this.root.querySelector<HTMLElement>('[data-poe-viewport="1"]');
    const world = this.root.querySelector<HTMLElement>('[data-poe-world="1"]');
    if (vp && world) {
      if (!this.treeCentered) {
        this.treeCentered = true;
        this.centerTalentViewport();
        world.style.transform = `translate(${this.treePanX}px, ${this.treePanY}px) scale(${this.treeZoom.toFixed(3)})`;
      }
      let dragging = false;
      let startX = 0;
      let startY = 0;
      let origX = 0;
      let origY = 0;
      vp.addEventListener('pointerdown', (e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        dragging = true;
        startX = e.clientX;
        startY = e.clientY;
        origX = this.treePanX;
        origY = this.treePanY;
        vp.setPointerCapture?.(e.pointerId);
      });
      vp.addEventListener('pointermove', (e) => {
        if (!dragging) return;
        this.treePanX = origX + (e.clientX - startX);
        this.treePanY = origY + (e.clientY - startY);
        world.style.transform = `translate(${Math.round(this.treePanX)}px, ${Math.round(this.treePanY)}px) scale(${this.treeZoom.toFixed(3)})`;
      });
      const stopDrag = (): void => { dragging = false; };
      vp.addEventListener('pointerup', stopDrag);
      vp.addEventListener('pointercancel', stopDrag);
      vp.addEventListener('wheel', (e) => {
        e.preventDefault();
        const factor = e.deltaY > 0 ? 0.9 : 1.11;
        this.treeZoom = Math.max(0.4, Math.min(1.6, this.treeZoom * factor));
        world.style.transform = `translate(${Math.round(this.treePanX)}px, ${Math.round(this.treePanY)}px) scale(${this.treeZoom.toFixed(3)})`;
      }, { passive: false });
    }

    this.root.querySelectorAll<HTMLElement>('[data-tree-zoom]').forEach((btn) => {
      bindClick(btn, () => {
        const mode = btn.dataset.treeZoom;
        if (mode === 'in') this.treeZoom = Math.min(1.6, this.treeZoom * 1.15);
        else if (mode === 'out') this.treeZoom = Math.max(0.4, this.treeZoom * 0.87);
        else { this.treeZoom = 0.78; this.centerTalentViewport(); }
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-tree-select]').forEach((el) => {
      const tid = el.dataset.treeSelect!;
      bindClick(el, () => {
        if (this.selectedTalentId === tid && InventorySystem.canSpendTalent(tid)) {
          InventorySystem.spendTalent(tid);
          AudioManager.playLevelUp();
          this.render();
          return;
        }
        this.selectedTalentId = tid;
        AudioManager.playUiClick();
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-talent]').forEach((el) => {
      bindClick(el, () => {
        const tid = el.dataset.talent!;
        if (InventorySystem.spendTalent(tid)) {
          AudioManager.playLevelUp();
          this.render();
        }
      });
    });

    bindClick(this.root.querySelector('[data-act="reset-talents"]'), () => {
      if (InventorySystem.resetTalents()) {
        AudioManager.playUiSlide();
        EventBus.emit('ui:toast', { message: 'Đã hoàn trả toàn bộ điểm Thiên Phú!', color: '#facc15' });
        this.render();
      }
    });
  }

  destroy(): void { this.root.remove(); }
}
