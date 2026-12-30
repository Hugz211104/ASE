import type Phaser from 'phaser';
import { AudioManager } from '../audio/AudioManager';
import { ALL_RUNE_IDS, LEGENDARY_ASPECTS, RUNES_CONFIG, TALENT_NODES } from '../config/arpgConfig';
import { ITEMS_CONFIG, MATERIAL_META, RARITY_META } from '../config/itemsConfig';
import {
  ALL_ACTIVE_SKILLS,
  MAX_SKILL_RANK,
  SKILLS_BY_ID,
  getSkillRankCdMult,
  getSkillRankDamageMult,
  type ActiveSkillId,
  type SkillSlotKey,
} from '../config/skillsConfig';
import { getWeaponEvoStage, WEAPON_ARCHETYPES, WEAPON_EVO_META } from '../config/weaponsConfig';
import { EventBus } from '../core/EventBus';
import { I18n, t } from '../core/I18n';
import { InventorySystem } from '../items/InventorySystem';
import { isWeaponSlot } from '../items/ItemGenerator';
import { ALL_MATERIALS, type EquipSlot, type GearItem, type RuneId, type TalentId } from '../items/ItemTypes';
import { formatGearStats, getEffectiveGearStats, getGearPowerScore, getItemWeaponType } from '../items/StatCalculator';
import { getGearIconDataUrl, getRuneIconDataUrl, MATERIAL_ICON_URL } from '../items/WeaponSpriteRenderer';
import { bindClick, escHtml, getUiLayer } from './UiDom';

type BagFilter = 'all' | 'weapon' | 'armor' | 'helm' | 'boots' | 'jewel';
export type InventoryTab = 'gear' | 'skills' | 'talents' | 'materials';

export class InventoryOverlay {
  private readonly root: HTMLDivElement;
  private open = false;
  private tab: InventoryTab = 'gear';
  private filter: BagFilter = 'all';
  private selectedEquipSlot?: EquipSlot;
  private selectedBagId?: string;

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

  private matchesFilter(item: GearItem): boolean {
    if (this.filter === 'all') return true;
    if (this.filter === 'weapon') return isWeaponSlot(item.slot);
    if (this.filter === 'jewel') return item.slot === 'ring' || item.slot === 'amulet';
    return item.slot === this.filter;
  }

  private slotToFilter(slot: EquipSlot): BagFilter {
    if (slot === 'mainHand' || slot === 'offHand') return 'weapon';
    if (slot === 'ring' || slot === 'amulet') return 'jewel';
    return slot;
  }

  private shortTag(item: GearItem): string {
    if (item.slot === 'armor') return 'GIÁP';
    if (item.slot === 'helm') return 'MŨ';
    if (item.slot === 'boots') return 'GIÀY';
    if (item.slot === 'ring') return 'NHẪN';
    if (item.slot === 'amulet') return 'VÒNG CỔ';
    return WEAPON_ARCHETYPES[getItemWeaponType(item)].iconCode;
  }

  private renderDollSlot(slot: EquipSlot, locked = false): string {
    const item = InventorySystem.equipped[slot] ?? null;
    const isSel = this.selectedEquipSlot === slot && !this.selectedBagId;
    const cls = `as-doll-slot${isSel ? ' active-slot' : ''}${item?.rarity === 'legendary' ? ' legendary-glow' : ''}`;
    const runeDot = item?.socketRune
      ? `<span class="as-rune-dot" style="background:${RUNES_CONFIG[item.socketRune].color}" title="${escHtml(RUNES_CONFIG[item.socketRune].nameVi)}"></span>`
      : item?.hasSocket
        ? `<span class="as-rune-dot" style="background:#0f172a;border-color:#38bdf8" title="Lỗ Khảm Trống"></span>`
        : '';

    const dragonEmptySlot: Record<EquipSlot, string> = {
      mainHand: 'assets/gui/slot_mainHand.png',
      offHand: 'assets/gui/slot_offHand.png',
      armor: 'assets/gui/slot_armor.png',
      helm: 'assets/gui/slot_helm.png',
      boots: 'assets/gui/slot_boots.png',
      ring: 'assets/gui/slot_ring.png',
      amulet: 'assets/gui/slot_amulet.png',
    };
    let imgHtml = locked
      ? `<span style="font-size:11px;font-weight:700;color:#8c85a6">KHÓA</span>`
      : `<img class="as-wpn-thumb" src="${dragonEmptySlot[slot]}" style="width:32px;height:32px;opacity:0.75" alt="" />`;
    let nameHtml = `<div class="doll-name" style="color:#8c85a6">${escHtml(locked ? 'KHÓA' : t('inv.empty'))}</div>`;
    if (item) {
      const lvl = item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : '';
      imgHtml = `<img class="as-wpn-thumb" src="${getGearIconDataUrl(item)}" style="width:32px;height:32px" alt="" />`;
      nameHtml = `<div class="doll-name" style="color:${RARITY_META[item.rarity].color}">${escHtml(item.name)}${lvl}</div>`;
    }

    return `
      <div class="${cls} rar-${item ? item.rarity : 'empty'}" data-eq-slot="${slot}">
        ${runeDot}
        <div class="doll-lbl">${escHtml(t(`slot.${slot}`))}</div>
        <div class="doll-img">${imgHtml}</div>
        ${nameHtml}
      </div>`;
  }

  private renderSocketControls(item: GearItem): string {
    if (!item.hasSocket) return '';
    const isVi = I18n.getLang() === 'vi';
    const curRune = item.socketRune ? RUNES_CONFIG[item.socketRune] : null;
    const curHtml = curRune
      ? `<span style="color:${curRune.color};font-weight:800">◆ ${escHtml(isVi ? curRune.nameVi : curRune.nameEn)}</span>
         <button class="as-pill-btn" data-act="unsocket" style="padding:2px 7px;font-size:10.5px">Tháo Ngọc</button>`
      : `<span style="color:#38bdf8;font-weight:700">◇ Lỗ Khảm Trống:</span>`;

    const availRunes = ALL_RUNE_IDS.filter((r) => (InventorySystem.runes[r] ?? 0) > 0)
      .map((r) => {
        const cfg = RUNES_CONFIG[r];
        return `<button class="as-rune-chip" data-socket-rune="${r}" style="border-color:${cfg.color}">
          <img src="${getRuneIconDataUrl(r)}" alt="" />
          <span style="color:${cfg.color}">${escHtml(isVi ? cfg.nameVi.split(' ')[1] : r)} (${InventorySystem.runes[r]})</span>
        </button>`;
      })
      .join('');

    return `<div class="as-socket-bar">${curHtml}${availRunes || '<span style="color:#64748b">(Chưa có Ngọc — hạ Tinh Anh/Boss/Goblin)</span>'}</div>`;
  }

  private renderInspector(item: GearItem, isEquipped: boolean): string {
    const meta = RARITY_META[item.rarity];
    const isVi = I18n.getLang() === 'vi';
    const lvl = item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : '';
    const stage = getWeaponEvoStage(item.upgradeLevel);
    const evo = WEAPON_EVO_META[stage];
    const pwr = getGearPowerScore(item);
    const compareTargetSlot: EquipSlot = this.selectedEquipSlot && isWeaponSlot(this.selectedEquipSlot) && isWeaponSlot(item.slot)
      ? this.selectedEquipSlot
      : item.slot;
    const cur = isEquipped ? null : (InventorySystem.equipped[compareTargetSlot] ?? null);
    const pwrDiff = cur ? pwr - getGearPowerScore(cur) : 0;
    const pwrDelta = !isEquipped && cur
      ? pwrDiff > 0 ? `<span class="as-up">▲+${pwrDiff}</span>` : pwrDiff < 0 ? `<span class="as-down">▼${pwrDiff}</span>` : ''
      : '';

    const wt = isWeaponSlot(item.slot) ? getItemWeaponType(item) : null;
    const traitHtml = wt
      ? `<div style="font-size:11.5px;color:${WEAPON_ARCHETYPES[wt].colors.css};font-weight:700">${escHtml(t(`weapon.${wt}`))} — ${escHtml(t(`weapon.trait.${wt}`))}</div>`
      : '';
    const corrTag = item.corrupted ? `<span class="as-evo-badge" style="color:#ef4444">THA HÓA</span>` : '';

    const asp = item.aspectId ? LEGENDARY_ASPECTS[item.aspectId] : null;
    const aspHtml = asp
      ? `<div class="as-aspect-box" style="border-left-color:${asp.color}">
           <b style="color:${asp.color}">★ ${escHtml(isVi ? asp.nameVi : asp.nameEn)}:</b>
           <span style="color:#e2e8f0"> ${escHtml(isVi ? asp.descVi : asp.descEn)}</span>
         </div>`
      : '';

    const oreBack = meta.salvageOre + Math.floor(item.oreSpent * ITEMS_CONFIG.salvageRefundRatio);
    let actions = '';
    if (isEquipped) {
      const swapBtn = isWeaponSlot(item.slot) && InventorySystem.dualBladesUnlocked && InventorySystem.equipped.offHand
        ? `<button class="as-btn" data-act="swap-hands">${escHtml(t('inv.swap_hands'))}</button>`
        : '';
      const unequipBtn = item.slot !== 'mainHand'
        ? `<button class="as-btn orange" data-act="unequip" data-slot="${item.slot}">${escHtml(t('inv.unequip'))}</button>`
        : '';
      actions = `<div class="as-row-actions">${swapBtn}${unequipBtn}</div>`;
    } else if (isWeaponSlot(item.slot)) {
      const offBtn = InventorySystem.dualBladesUnlocked
        ? `<button class="as-btn purple" data-act="equip-off">${escHtml(t('inv.equip_off'))}</button>`
        : '';
      actions = `
        <div class="as-row-actions">
          <button class="as-btn" data-act="equip-main">${escHtml(t('inv.equip_main'))}</button>
          ${offBtn}
          <button class="as-btn orange" data-act="salvage">${escHtml(t('inv.salvage', { ore: oreBack, cry: meta.salvageCrystal }))}</button>
        </div>`;
    } else {
      actions = `
        <div class="as-row-actions">
          <button class="as-btn" data-act="equip-slot">${escHtml(t('inv.equip'))} (${escHtml(t(`slot.${item.slot}`))})</button>
          <button class="as-btn orange" data-act="salvage">${escHtml(t('inv.salvage', { ore: oreBack, cry: meta.salvageCrystal }))}</button>
        </div>`;
    }

    return `
      <div class="as-card" style="border-color:${meta.color};margin-bottom:0">
        <div class="as-slot-row">
          <div class="as-slot-icon-box" style="width:92px;height:46px;border-color:${meta.color}">
            <img class="as-wpn-thumb" src="${getGearIconDataUrl(item)}" style="max-width:86px;max-height:40px" alt="" />
          </div>
          <div style="flex:1;min-width:0">
            <div class="as-item-name" style="color:${meta.color}">
              [${escHtml(t(`rarity.${item.rarity}`))}] ${escHtml(item.name)}${lvl}
              <span class="as-evo-badge" style="color:${evo.badgeCss}">${escHtml(t(`evo.${stage}`))}</span>${corrTag}
              <span style="float:right;font-size:12px;color:#fde047">⚡${pwr} ${pwrDelta}</span>
            </div>
            ${traitHtml}
            <div class="as-item-stat" style="color:#f8fafc;margin-top:2px">${escHtml(formatGearStats(getEffectiveGearStats(item)))}</div>
            ${cur ? `<div class="as-item-stat" style="color:#94a3b8;font-size:11.5px">So với ${escHtml(cur.name)}: ${escHtml(formatGearStats(getEffectiveGearStats(cur)))}</div>` : ''}
          </div>
        </div>
        ${aspHtml}
        ${this.renderSocketControls(item)}
        ${actions}
      </div>`;
  }

  private renderGearTab(): string {
    const st = InventorySystem.getComputedStats();
    const isVi = I18n.getLang() === 'vi';
    const totalPower = (['mainHand', 'offHand', 'armor', 'helm', 'boots', 'ring', 'amulet'] as EquipSlot[])
      .reduce((acc, s) => acc + (InventorySystem.equipped[s] ? getGearPowerScore(InventorySystem.equipped[s]!) : 0), 0);

    const swapMini = InventorySystem.dualBladesUnlocked && InventorySystem.equipped.offHand
      ? `<button class="as-pill-btn" data-act="swap-hands" style="font-size:10px;padding:3px 6px;border-color:#4cc9f0;color:#e0fbfc">${escHtml(t('inv.swap_hands'))}</button>`
      : `<span style="font-size:10px;color:#64748b">LV.${InventorySystem.level}</span>`;

    const leftHtml = `
      <div>
        <div class="as-sub" style="color:#facc15;margin-bottom:6px">TRANG BỊ ĐANG MẶC — BẤM TỪNG Ô ĐỂ CHỌN / THAY • ⚡${totalPower}</div>
        <div class="as-paperdoll">
          <div class="as-doll-center">
            <div style="font-size:11px;font-weight:900;color:#4cc9f0">KAEL</div>
            <div style="font-size:10px;color:#facc15;font-weight:700">LV.${InventorySystem.level}</div>
          </div>
          ${this.renderDollSlot('helm')}
          ${this.renderDollSlot('amulet')}
          ${this.renderDollSlot('mainHand')}
          ${this.renderDollSlot('armor')}
          ${this.renderDollSlot('offHand', !InventorySystem.dualBladesUnlocked)}
          ${this.renderDollSlot('ring')}
          <div class="as-doll-center">${swapMini}</div>
          ${this.renderDollSlot('boots')}
        </div>
        <div class="as-card" style="border-color:#38bdf8;margin-bottom:0;padding:9px 11px">
          <div class="as-sub" style="color:#4cc9f0;margin-bottom:4px">${escHtml(t('inv.total_stats'))}</div>
          <div class="as-item-stat" style="line-height:1.55;color:#f1f5f9;font-size:12px">
            <div><b>${escHtml(t('hud.atk'))}:</b> ${st.atk}${st.dualBladesActive ? ` <span style="color:#4cc9f0">${escHtml(t('hud.dual'))}</span>` : ''} &nbsp;•&nbsp; <b>HP:</b> ${st.maxHp} &nbsp;•&nbsp; <b>GRD:</b> ${st.maxGuard}</div>
            <div><b>${escHtml(t('hud.crit'))}:</b> ${Math.round(st.critChance * 100)}% (×${st.critDamageMult}) &nbsp;•&nbsp; <b>CDR:</b> ${Math.round(st.cdr * 100)}%</div>
            <div><b>Tốc Đánh:</b> +${Math.round(st.attackSpeedPct * 100)}% &nbsp;•&nbsp; <b>Tốc Chạy:</b> +${Math.round(st.moveSpeedPct * 100)}%</div>
            <div><b>Hút Máu:</b> ${(st.lifesteal * 100).toFixed(1)}% &nbsp;•&nbsp; <b>Phản:</b> ${Math.round(st.thorns * 100)}% &nbsp;•&nbsp; <b>Parry:</b> ${st.parryWindowMs}ms</div>
            ${st.activeAspects.length > 0 ? `<div style="margin-top:3px;color:#fb923c;font-weight:700">★ ${st.activeAspects.map((a) => escHtml(isVi ? LEGENDARY_ASPECTS[a].nameVi : LEGENDARY_ASPECTS[a].nameEn)).join(' • ')}</div>` : ''}
          </div>
        </div>
      </div>`;

    const bag = InventorySystem.bag;
    const filtered = bag.filter((it) => this.matchesFilter(it));
    const filters: Array<[BagFilter, string]> = [
      ['all', t('inv.filter_all')],
      ['weapon', t('inv.filter_weapon')],
      ['armor', t('inv.filter_armor')],
      ['helm', t('inv.filter_helm')],
      ['boots', t('inv.filter_boots')],
      ['jewel', t('inv.filter_jewel')],
    ];
    const filterHtml = filters
      .map(([f, lbl]) => `<button class="as-pill-btn${this.filter === f ? ' active' : ''}" data-filter="${f}">${escHtml(lbl)}</button>`)
      .join('');

    const commonCount = bag.filter((i) => i.rarity === 'common').length;
    const cells = Array.from({ length: ITEMS_CONFIG.maxBagSize }, (_, i) => {
      const item = filtered[i];
      if (!item) return `<div class="as-bag-slot"></div>`;
      const col = RARITY_META[item.rarity].color;
      const lvl = item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : '';
      const cls = `as-bag-slot filled rar-${item.rarity}${item.id === this.selectedBagId ? ' selected' : ''}`;
      const sock = item.socketRune
        ? `<span class="as-rune-dot" style="background:${RUNES_CONFIG[item.socketRune].color}"></span>`
        : item.hasSocket
          ? `<span class="as-rune-dot" style="background:#171029;border-color:#7dd3fc"></span>`
          : '';
      return `
        <div class="${cls}" data-item-id="${escHtml(item.id)}">
          ${sock}
          <div class="slot-tag" style="color:${col}">${escHtml(this.shortTag(item))}${lvl}</div>
          <div class="as-bag-icon"><img class="as-wpn-thumb" src="${getGearIconDataUrl(item)}" alt="" /></div>
          <div class="slot-name">${escHtml(item.name)}</div>
        </div>`;
    }).join('');

    const bagSel = bag.find((x) => x.id === this.selectedBagId);
    const eqSel = !bagSel && this.selectedEquipSlot ? (InventorySystem.equipped[this.selectedEquipSlot] ?? null) : null;
    const inspectorHtml = bagSel
      ? this.renderInspector(bagSel, false)
      : eqSel
        ? this.renderInspector(eqSel, true)
        : `<div class="as-card" style="margin-bottom:0;color:#94a3b8;font-size:13px;min-height:112px;display:flex;align-items:center">${escHtml(t('inv.pick_hint')).replaceAll('\n', '<br>')}</div>`;

    const rightHtml = `
      <div>
        <div class="as-filter-bar">
          <div class="as-filter-pills">${filterHtml}</div>
          <div style="display:flex;align-items:center;gap:8px">
            <span class="as-sub" style="color:#38bdf8">${filtered.length}/${bag.length} (${ITEMS_CONFIG.maxBagSize})</span>
            ${commonCount > 0 ? `<button class="as-pill-btn" data-act="salvage-common" style="border-color:#f97316;color:#ffedd5">${escHtml(t('inv.salvage_common'))} (${commonCount})</button>` : ''}
          </div>
        </div>
        <div class="as-bag-grid-30">${cells}</div>
        ${inspectorHtml}
      </div>`;

    return `<div class="as-inv-shell">${leftHtml}${rightHtml}</div>`;
  }

  private renderSkillsTab(): string {
    const isVi = I18n.getLang() === 'vi';
    const cdrMult = 1 - Math.max(0, Math.min(0.55, InventorySystem.getComputedStats().cdr));
    const slots: Array<{ key: SkillSlotKey; title: string; accent: string }> = [
      { key: 'q', title: isVi ? 'Ô [Q] — ĐỘT KÍCH / CƠ ĐỘNG' : 'SLOT [Q] — MOBILITY / STRIKE', accent: '#38bdf8' },
      { key: 'e', title: isVi ? 'Ô [E] — DIỆN RỘNG / KHỐNG CHẾ' : 'SLOT [E] — AOE / CONTROL', accent: '#f97316' },
      { key: 'r', title: isVi ? 'Ô [R] — TUYỆT KỸ TỐI THƯỢNG' : 'SLOT [R] — ULTIMATE', accent: '#facc15' },
    ];

    const loadoutHtml = slots.map(({ key }) => {
      const sid = InventorySystem.equippedSkills[key];
      const cfg = SKILLS_BY_ID[sid];
      const rank = InventorySystem.getSkillRank(sid);
      const cdSec = ((cfg.cooldownMs * getSkillRankCdMult(rank) * cdrMult) / 1000).toFixed(1);
      return `
        <div class="as-loadout-chip" style="border-color:${cfg.color}">
          <div class="as-skill-icon-box lg" style="border-color:${cfg.color}"><img src="${cfg.iconUrl}" alt="" /></div>
          <div style="flex:1;min-width:0">
            <div style="font-size:10.5px;font-weight:800;color:#94a3b8">${isVi ? `ĐANG GẮN Ô [${key.toUpperCase()}]` : `ACTIVE [${key.toUpperCase()}]`} • CD ${cdSec}s</div>
            <div style="font-size:13px;font-weight:800;color:${cfg.color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
              ${escHtml(isVi ? cfg.nameVi : cfg.nameEn)} <span style="color:#fef08a">★${rank}/${MAX_SKILL_RANK}</span>
            </div>
          </div>
        </div>`;
    }).join('');

    const ownedScrollEntries = (Object.entries(InventorySystem.skillScrolls) as Array<[ActiveSkillId, number]>)
      .filter(([, qty]) => (qty ?? 0) > 0);
    const scrollStripHtml = ownedScrollEntries.length > 0
      ? `<div class="as-scroll-strip">
           <img class="as-inline-px" src="assets/icons/raven/scroll.png" alt="" />
           <b style="color:#f3e8ff">${isVi ? 'CUỘN SÁCH ĐANG CÓ:' : 'OWNED SCROLLS:'}</b>
           ${ownedScrollEntries.map(([sid, qty]) => {
             const cfg = SKILLS_BY_ID[sid];
             const learned = InventorySystem.learnedSkills.has(sid);
             const rank = InventorySystem.getSkillRank(sid);
             const maxed = learned && rank >= MAX_SKILL_RANK;
             const btnLbl = !learned
               ? (isVi ? 'HỌC NGAY' : 'LEARN')
               : maxed
                 ? (isVi ? 'TỐI ĐA' : 'MAXED')
                 : (isVi ? `CẤP ${rank + 1}` : `LV.${rank + 1}`);
             return `<button class="as-btn ${maxed ? 'disabled' : 'purple'}" style="font-size:12px" data-learn-skill="${sid}">
               <img class="as-scroll-icon-sm" src="${cfg.iconUrl}" alt="" />${escHtml(isVi ? cfg.nameVi : cfg.nameEn)} (x${qty}) — ${btnLbl}
             </button>`;
           }).join('')}
         </div>`
      : `<div class="as-scroll-strip" style="color:#e2d9f3">
           <img class="as-inline-px" src="assets/icons/raven/scroll.png" alt="" />
           <span>${isVi
             ? 'Hạ <b>Boss Tầng</b> (chắc chắn rơi Cuộn Sách), <b>Tinh Anh</b> hoặc <b>Yêu Tinh Kho Báu</b> để học Tuyệt Kỹ mới & nâng cấp tới Cấp 5!'
             : 'Defeat <b>Floor Bosses</b> (guaranteed Skill Scroll), <b>Elites</b>, or <b>Treasure Goblins</b> to unlock & rank up skills to Lv.5!'}</span>
         </div>`;

    const colsHtml = slots.map(({ key, title, accent }) => {
      const cards = ALL_ACTIVE_SKILLS.filter((s) => s.slot === key).map((s) => {
        const learned = InventorySystem.learnedSkills.has(s.id);
        const equipped = InventorySystem.equippedSkills[key] === s.id;
        const rank = InventorySystem.getSkillRank(s.id);
        const scrolls = InventorySystem.skillScrolls[s.id] ?? 0;
        const canUpgrade = learned && scrolls > 0 && rank < MAX_SKILL_RANK;
        const canLearn = !learned && scrolls > 0;
        const dmgBonusPct = Math.round((getSkillRankDamageMult(Math.max(1, rank)) - 1) * 100);
        const cdSec = ((s.cooldownMs * getSkillRankCdMult(Math.max(1, rank)) * cdrMult) / 1000).toFixed(1);

        const cls = `as-skill-card${equipped ? ' equipped' : canLearn ? ' learnable' : !learned ? ' locked' : ''}`;
        const statusBadge = equipped
          ? `<span class="as-evo-badge" style="color:#facc15">LV.${rank}/${MAX_SKILL_RANK}</span>`
          : learned
            ? `<span class="as-evo-badge" style="color:#7dd3fc">LV.${rank}/${MAX_SKILL_RANK}</span>`
            : scrolls > 0
              ? `<span class="as-evo-badge" style="color:#c084fc">x${scrolls}</span>`
              : `<span class="as-evo-badge" style="color:#8c85a6">${isVi ? 'CHƯA HỌC' : 'LOCKED'}</span>`;

        let actionHtml = '';
        if (!learned) {
          actionHtml = canLearn
            ? `<button class="as-btn purple" style="font-size:11.5px;flex:1" data-learn-skill="${s.id}">${isVi ? `DÙNG CUỘN SÁCH (x${scrolls})` : `LEARN SCROLL (x${scrolls})`}</button>`
            : `<button class="as-btn disabled" style="font-size:11px;flex:1" disabled>${isVi ? 'HẠ BOSS RƠI CUỘN SÁCH' : 'DROP FROM BOSSES'}</button>`;
        } else {
          const eqBtn = equipped
            ? `<button class="as-btn gold active" style="font-size:11.5px;flex:1" disabled>${isVi ? `ĐANG GẮN [${key.toUpperCase()}]` : `EQUIPPED [${key.toUpperCase()}]`}</button>`
            : `<button class="as-btn" style="font-size:11.5px;flex:1" data-equip-skill="${s.id}">${isVi ? `TRANG BỊ Ô [${key.toUpperCase()}]` : `EQUIP [${key.toUpperCase()}]`}</button>`;
          const upBtn = canUpgrade
            ? `<button class="as-btn purple" style="font-size:11.5px" data-learn-skill="${s.id}">+1 (x${scrolls})</button>`
            : '';
          actionHtml = `${eqBtn}${upBtn}`;
        }

        return `
          <div class="${cls}" style="border-color:${learned ? `${s.color}99` : '#334155'}">
            <div class="as-skill-hdr">
              <div style="display:flex;align-items:center;gap:8px;min-width:0;flex:1">
                <div class="as-skill-icon-box" style="border-color:${learned ? s.color : '#475569'}">
                  <img src="${s.iconUrl}" alt="" style="${learned ? '' : 'filter:grayscale(0.55) brightness(0.82)'}" />
                </div>
                <div style="font-weight:800;font-size:12.5px;color:${s.color};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
                  ${escHtml(isVi ? s.nameVi : s.nameEn)}
                </div>
              </div>
              ${statusBadge}
            </div>
            <div class="as-skill-desc">${escHtml(isVi ? s.descVi : s.descEn)}</div>
            <div class="as-skill-meta">
              <span>⏱ CD: <b style="color:#e2e8f0">${cdSec}s</b></span>
              <span>${dmgBonusPct > 0 ? `<b style="color:#fde047">+${dmgBonusPct}% ST</b>` : s.starter ? (isVi ? 'Kỹ năng khởi đầu' : 'Starter') : (isVi ? 'Bí kíp Boss' : 'Boss Scroll')}</span>
            </div>
            <div class="as-skill-actions">${actionHtml}</div>
          </div>`;
      }).join('');

      return `<div class="as-skill-col" style="border-color:${accent}66"><div class="as-sub" style="color:${accent};font-size:12px">${title}</div>${cards}</div>`;
    }).join('');

    return `
      <div class="as-skill-shell">
        <div class="as-skill-loadout">${loadoutHtml}</div>
        ${scrollStripHtml}
        <div class="as-skill-grid">${colsHtml}</div>
      </div>`;
  }

  private renderTalentsTab(): string {
    const isVi = I18n.getLang() === 'vi';
    const tp = InventorySystem.talentPoints;
    const branches: Array<{ key: 'berserker' | 'bladedancer' | 'juggernaut'; title: string; color: string }> = [
      { key: 'berserker', title: isVi ? 'NHÁNH CUỒNG CHIẾN' : 'BERSERKER', color: '#f97316' },
      { key: 'bladedancer', title: isVi ? 'NHÁNH KIẾM THÁNH' : 'BLADE DANCER', color: '#38bdf8' },
      { key: 'juggernaut', title: isVi ? 'NHÁNH PHÁO ĐÀI' : 'JUGGERNAUT', color: '#22c55e' },
    ];

    const cols = branches.map((b) => {
      const nodes = TALENT_NODES.filter((n) => n.branch === b.key).map((n) => {
        const cur = InventorySystem.talents[n.id] ?? 0;
        const maxed = cur >= n.maxRank;
        const canAdd = tp > 0 && !maxed;
        return `
          <div class="as-talent-node${maxed ? ' maxed' : ''}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <div style="font-weight:800;font-size:13.5px;color:${n.color}">${escHtml(isVi ? n.nameVi : n.nameEn)}</div>
              <span style="font-size:12px;font-weight:800;color:${maxed ? '#facc15' : '#e2e8f0'}">${cur} / ${n.maxRank}</span>
            </div>
            <div style="font-size:12px;color:#cbd5e1;margin:5px 0 8px">${escHtml(isVi ? n.descVi : n.descEn)}</div>
            <button class="as-btn ${canAdd ? 'gold' : 'disabled'}" style="padding:4px 10px;font-size:11.5px;width:100%" data-talent="${n.id}">
              ${maxed ? 'ĐÃ TỐI ĐA' : canAdd ? '+1 ĐIỂM' : 'CẦN ĐIỂM THIÊN PHÚ'}
            </button>
          </div>`;
      }).join('');
      return `<div class="as-talent-col" style="border-color:${b.color}66"><div class="as-sub" style="color:${b.color};font-size:13px">${b.title}</div>${nodes}</div>`;
    }).join('');

    return `
      <div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <div style="font-size:14px;font-weight:800;color:#facc15">
            CẤP ${InventorySystem.level} &nbsp;•&nbsp; ĐIỂM THIÊN PHÚ CHƯA CỘNG: <span style="font-size:17px;color:#fff">${tp}</span>
          </div>
          <button class="as-btn orange" style="padding:5px 12px;font-size:12px" data-act="reset-talents">TẨY ĐIỂM MIỄN PHÍ</button>
        </div>
        <div class="as-talent-grid">${cols}</div>
      </div>`;
  }

  private renderMaterialsTab(): string {
    const isVi = I18n.getLang() === 'vi';
    const runeRows = ALL_RUNE_IDS.map((id) => {
      const cfg = RUNES_CONFIG[id];
      const qty = InventorySystem.runes[id] ?? 0;
      return `
        <div class="as-mat-row" style="border-left-color:${cfg.color}">
          <div style="display:flex;align-items:center;gap:10px">
            <img class="as-wpn-thumb" src="${getRuneIconDataUrl(id)}" style="width:24px;height:24px" alt="" />
            <div>
              <div style="font-weight:800;color:${cfg.color}">${escHtml(isVi ? cfg.nameVi : cfg.nameEn)}</div>
              <div style="font-size:12px;color:#cbd5e1">${escHtml(isVi ? cfg.bonusTextVi : cfg.bonusTextEn)}</div>
            </div>
          </div>
          <div style="font-size:16px;font-weight:900;color:#fff">×${qty}</div>
        </div>`;
    }).join('');

    const matRows = ALL_MATERIALS.map((id) => {
      const meta = MATERIAL_META[id];
      const icon = MATERIAL_ICON_URL[id];
      return `
        <div class="as-mat-row" style="border-left-color:${meta.color}">
          <span style="display:flex;align-items:center;gap:9px;font-weight:700;color:${meta.color}">
            ${icon ? `<img class="as-wpn-thumb" src="${icon}" style="width:22px;height:22px" alt="" />` : ''}
            ${escHtml(t(`mat.${id}`))}
          </span>
          <span>
            <span style="color:#cbd5e1">${escHtml(t('inv.stash'))}: <b style="color:#fff">${InventorySystem.stashedMaterials[id]}</b></span>
            &nbsp;&nbsp;|&nbsp;&nbsp;
            <span style="color:#fde047">${escHtml(t('inv.trip'))}: <b>${InventorySystem.tripMaterials[id]}</b></span>
          </span>
        </div>`;
    }).join('');

    return `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;width:900px;max-width:94vw">
        <div>
          <div class="as-sub" style="color:#c084fc;margin-bottom:8px">NGỌC KHẢM RUNE (CHỌN ĐỒ CÓ LỖ KHẢM ĐỂ GẮN)</div>
          ${runeRows}
        </div>
        <div>
          <div class="as-sub" style="color:#86efac;margin-bottom:8px">${escHtml(t('inv.mat_header'))}</div>
          ${matRows}
        </div>
      </div>`;
  }

  private render(): void {
    const tp = InventorySystem.talentPoints;
    const tpBadge = tp > 0 ? ` (+${tp})` : '';
    const scrollTotal = InventorySystem.getTotalScrollCount();
    const scrollBadge = scrollTotal > 0 ? ` (+${scrollTotal})` : '';
    const bodyHtml =
      this.tab === 'gear'
        ? this.renderGearTab()
        : this.tab === 'skills'
          ? this.renderSkillsTab()
          : this.tab === 'talents'
            ? this.renderTalentsTab()
            : this.renderMaterialsTab();

    this.root.innerHTML = `
      <div class="as-modal">
        <div class="as-modal-hdr">
          <div class="as-modal-title">${escHtml(t('inv.title'))}</div>
          <div class="as-tabs">
            <button class="as-btn ${this.tab === 'gear' ? 'active' : ''}" data-tab="gear"><img class="as-inline-px" src="assets/icons/raven/bag.png" alt="" />${escHtml(t('inv.tab_gear'))}</button>
            <button class="as-btn purple ${this.tab === 'skills' ? 'active' : ''}" data-tab="skills"><img class="as-inline-px" src="assets/icons/raven/grimoire.png" alt="" />${escHtml(t('inv.tab_skills'))}${scrollBadge}</button>
            <button class="as-btn gold ${this.tab === 'talents' ? 'active' : ''}" data-tab="talents"><img class="as-inline-px" src="assets/icons/raven/talent_trophy.png" alt="" />${escHtml(t('inv.tab_talents'))}${tpBadge}</button>
            <button class="as-btn green ${this.tab === 'materials' ? 'active' : ''}" data-tab="materials"><img class="as-inline-px" src="assets/icons/raven/rune_sapphire.png" alt="" />${escHtml(t('inv.tab_mat'))}</button>
            <button class="as-close-x" data-act="close" title="${escHtml(t('inv.close'))}"></button>
          </div>
        </div>
        ${bodyHtml}
      </div>`;

    bindClick(this.root.querySelector('[data-act="close"]'), () => this.onClose());
    bindClick(this.root.querySelector('[data-tab="gear"]'), () => { this.tab = 'gear'; this.render(); });
    bindClick(this.root.querySelector('[data-tab="skills"]'), () => { this.tab = 'skills'; this.render(); });
    bindClick(this.root.querySelector('[data-tab="talents"]'), () => { this.tab = 'talents'; this.render(); });
    bindClick(this.root.querySelector('[data-tab="materials"]'), () => { this.tab = 'materials'; this.render(); });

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

    this.root.querySelectorAll<HTMLElement>('[data-filter]').forEach((el) => {
      bindClick(el, () => { this.filter = el.dataset.filter as BagFilter; this.render(); });
    });

    this.root.querySelectorAll<HTMLElement>('[data-eq-slot]').forEach((el) => {
      bindClick(el, () => {
        const slot = el.dataset.eqSlot as EquipSlot;
        this.selectedEquipSlot = slot;
        this.selectedBagId = undefined;
        this.filter = this.slotToFilter(slot);
        this.render();
      });
    });

    this.root.querySelectorAll<HTMLElement>('[data-item-id]').forEach((el) => {
      bindClick(el, () => { this.selectedBagId = el.dataset.itemId; this.render(); });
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

    bindClick(this.root.querySelector('[data-act="salvage-common"]'), () => {
      const res = InventorySystem.salvageAllCommon();
      if (res.count > 0) {
        this.selectedBagId = undefined;
        AudioManager.playForgeHammer(false);
        EventBus.emit('ui:toast', { message: `Đã rã ${res.count} đồ Thường: +${res.ore} Quặng!`, color: '#fde68a' });
        this.render();
      }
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

    this.root.querySelectorAll<HTMLElement>('[data-talent]').forEach((el) => {
      bindClick(el, () => {
        const tid = el.dataset.talent as TalentId;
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
