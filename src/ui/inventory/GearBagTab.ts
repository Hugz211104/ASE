import { ALL_RUNE_IDS, LEGENDARY_ASPECTS, RUNES_CONFIG } from '../../config/arpgConfig';
import { DAMAGE_CATEGORY_META, ELEMENT_META, MONSTER_AFFINITIES } from '../../config/elementConfig';
import { ITEMS_CONFIG, RARITY_META } from '../../config/itemsConfig';
import { getWeaponEvoStage, WEAPON_ARCHETYPES, WEAPON_EVO_META } from '../../config/weaponsConfig';
import { I18n, t } from '../../core/I18n';
import { InventorySystem } from '../../items/InventorySystem';
import { isWeaponSlot } from '../../items/ItemGenerator';
import type { EquipSlot, GearItem } from '../../items/ItemTypes';
import { formatGearStats, getEffectiveGearStats, getGearPowerScore, getItemElement, getItemWeaponType } from '../../items/StatCalculator';
import { getGearIconDataUrl, getRuneIconDataUrl } from '../../items/WeaponSpriteRenderer';
import { escHtml } from '../UiDom';

export type BagFilter = 'all' | 'weapon' | 'armor' | 'helm' | 'boots' | 'jewel';

export interface GearTabViewState {
  filter: BagFilter;
  selectedEquipSlot?: EquipSlot;
  selectedBagId?: string;
  bulkMode: boolean;
  bulkSelectedIds: Set<string>;
}

export function slotToFilter(slot: EquipSlot): BagFilter {
  if (slot === 'mainHand' || slot === 'offHand') return 'weapon';
  if (slot === 'ring' || slot === 'amulet') return 'jewel';
  return slot;
}

function matchesFilter(item: GearItem, filter: BagFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'weapon') return isWeaponSlot(item.slot);
  if (filter === 'jewel') return item.slot === 'ring' || item.slot === 'amulet';
  return item.slot === filter;
}

function shortTag(item: GearItem): string {
  if (item.slot === 'armor') return 'GIÁP';
  if (item.slot === 'helm') return 'MŨ';
  if (item.slot === 'boots') return 'GIÀY';
  if (item.slot === 'ring') return 'NHẪN';
  if (item.slot === 'amulet') return 'VÒNG CỔ';
  return WEAPON_ARCHETYPES[getItemWeaponType(item)].iconCode;
}

function renderDollSlot(state: GearTabViewState, slot: EquipSlot, locked = false): string {
  const item = InventorySystem.equipped[slot] ?? null;
  const isSel = state.selectedEquipSlot === slot && !state.selectedBagId;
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

function renderSocketControls(item: GearItem): string {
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

function renderInspector(state: GearTabViewState, item: GearItem, isEquipped: boolean): string {
  const meta = RARITY_META[item.rarity];
  const isVi = I18n.getLang() === 'vi';
  const lvl = item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : '';
  const stage = getWeaponEvoStage(item.upgradeLevel);
  const evo = WEAPON_EVO_META[stage];
  const pwr = getGearPowerScore(item);
  const compareTargetSlot: EquipSlot = state.selectedEquipSlot && isWeaponSlot(state.selectedEquipSlot) && isWeaponSlot(item.slot)
    ? state.selectedEquipSlot
    : item.slot;
  const cur = isEquipped ? null : (InventorySystem.equipped[compareTargetSlot] ?? null);
  const pwrDiff = cur ? pwr - getGearPowerScore(cur) : 0;
  const pwrDelta = !isEquipped && cur
    ? pwrDiff > 0 ? `<span class="as-up">▲+${pwrDiff}</span>` : pwrDiff < 0 ? `<span class="as-down">▼${pwrDiff}</span>` : ''
    : '';

  const wt = isWeaponSlot(item.slot) ? getItemWeaponType(item) : null;
  let traitHtml = '';
  if (wt) {
    const arch = WEAPON_ARCHETYPES[wt];
    const elem = getItemElement(item);
    const eMeta = ELEMENT_META[elem];
    const cMeta = DAMAGE_CATEGORY_META[arch.damageCategory];
    const strongVs = Object.values(MONSTER_AFFINITIES)
      .filter((a) => a.weakElements.includes(elem) || a.weakCategories.includes(arch.damageCategory))
      .map((a) => (isVi ? a.nameVi : a.nameEn))
      .slice(0, 3)
      .join(', ');
    traitHtml = `
      <div style="font-size:11.5px;color:${arch.colors.css};font-weight:700">
        ${escHtml(t(`weapon.${wt}`))} • <span style="color:${eMeta.color}">[${escHtml(isVi ? eMeta.nameVi : eMeta.nameEn)}]</span> • <span style="color:${cMeta.color}">[${escHtml(isVi ? cMeta.nameVi : cMeta.nameEn)}]</span>
      </div>
      ${strongVs ? `<div style="font-size:11px;color:#fde68a">${isVi ? 'Khắc chế' : 'Strong vs'}: ${escHtml(strongVs)}</div>` : ''}`;
  }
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
      ${renderSocketControls(item)}
      ${actions}
    </div>`;
}

export function renderGearTabHtml(state: GearTabViewState): string {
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
        ${renderDollSlot(state, 'helm')}
        ${renderDollSlot(state, 'amulet')}
        ${renderDollSlot(state, 'mainHand')}
        ${renderDollSlot(state, 'armor')}
        ${renderDollSlot(state, 'offHand', !InventorySystem.dualBladesUnlocked)}
        ${renderDollSlot(state, 'ring')}
        <div class="as-doll-center">${swapMini}</div>
        ${renderDollSlot(state, 'boots')}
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
  const bagIdSet = new Set(bag.map((b) => b.id));
  for (const id of [...state.bulkSelectedIds]) {
    if (!bagIdSet.has(id)) state.bulkSelectedIds.delete(id);
  }

  const filtered = bag.filter((it) => matchesFilter(it, state.filter));
  const filters: Array<[BagFilter, string]> = [
    ['all', t('inv.filter_all')],
    ['weapon', t('inv.filter_weapon')],
    ['armor', t('inv.filter_armor')],
    ['helm', t('inv.filter_helm')],
    ['boots', t('inv.filter_boots')],
    ['jewel', t('inv.filter_jewel')],
  ];
  const filterHtml = filters
    .map(([f, lbl]) => `<button class="as-pill-btn${state.filter === f ? ' active' : ''}" data-filter="${f}">${escHtml(lbl)}</button>`)
    .join('');

  const commonCount = bag.filter((i) => i.rarity === 'common').length;
  const rareOrLessCount = bag.filter((i) => i.rarity === 'common' || i.rarity === 'rare').length;
  const epicOrLessCount = bag.filter((i) => i.rarity !== 'legendary').length;

  let selOre = 0;
  let selCry = 0;
  for (const it of bag) {
    if (!state.bulkSelectedIds.has(it.id)) continue;
    const m = RARITY_META[it.rarity];
    selOre += m.salvageOre + Math.floor(it.oreSpent * ITEMS_CONFIG.salvageRefundRatio);
    selCry += m.salvageCrystal;
  }

  const bulkBarHtml = `
    <div class="as-bulk-bar">
      <button class="as-pill-btn${state.bulkMode ? ' active' : ''}" data-act="toggle-bulk" style="border-color:${state.bulkMode ? '#facc15' : '#7dd3fc'};color:${state.bulkMode ? '#fef08a' : '#e0f2fe'}">
        ${state.bulkMode ? (isVi ? '✓ ĐANG CHỌN NHIỀU' : '✓ MULTI-SELECT') : (isVi ? 'CHỌN NHIỀU' : 'MULTI-SELECT')}
      </button>
      ${state.bulkMode && state.bulkSelectedIds.size > 0
        ? `<button class="as-pill-btn" data-act="salvage-selected" style="border-color:#f97316;background:#4a1f14;color:#fef3c7">
             ${isVi ? `TÁI CHẾ ${state.bulkSelectedIds.size} MÓN (+${selOre}Q +${selCry}P)` : `SALVAGE ${state.bulkSelectedIds.size} (+${selOre}O +${selCry}C)`}
           </button>
           <button class="as-pill-btn" data-act="bulk-clear">${isVi ? 'BỎ CHỌN' : 'CLEAR'}</button>`
        : `
          ${commonCount > 0 ? `<button class="as-pill-btn" data-bulk-rarity="common" style="border-color:#94a3b8;color:#e2e8f0">${isVi ? `Rã Thường (${commonCount})` : `Common (${commonCount})`}</button>` : ''}
          ${rareOrLessCount > commonCount ? `<button class="as-pill-btn" data-bulk-rarity="rare" style="border-color:#38bdf8;color:#bae6fd">${isVi ? `Rã ≤ Hiếm (${rareOrLessCount})` : `≤ Rare (${rareOrLessCount})`}</button>` : ''}
          ${epicOrLessCount > rareOrLessCount ? `<button class="as-pill-btn" data-bulk-rarity="epic" style="border-color:#c084fc;color:#f3e8ff">${isVi ? `Rã ≤ Sử Thi (${epicOrLessCount})` : `≤ Epic (${epicOrLessCount})`}</button>` : ''}`}
    </div>`;

  const cells = Array.from({ length: ITEMS_CONFIG.maxBagSize }, (_, i) => {
    const item = filtered[i];
    if (!item) return `<div class="as-bag-slot"></div>`;
    const col = RARITY_META[item.rarity].color;
    const lvl = item.upgradeLevel > 0 ? ` +${item.upgradeLevel}` : '';
    const isPicked = state.bulkMode && state.bulkSelectedIds.has(item.id);
    const cls = `as-bag-slot filled rar-${item.rarity}${!state.bulkMode && item.id === state.selectedBagId ? ' selected' : ''}${isPicked ? ' bulk-picked' : ''}`;
    const sock = item.socketRune
      ? `<span class="as-rune-dot" style="background:${RUNES_CONFIG[item.socketRune].color}"></span>`
      : item.hasSocket
        ? `<span class="as-rune-dot" style="background:#171029;border-color:#7dd3fc"></span>`
        : '';
    const checkMark = isPicked ? `<span class="as-bulk-check">✓</span>` : '';
    return `
      <div class="${cls}" data-item-id="${escHtml(item.id)}">
        ${sock}${checkMark}
        <div class="slot-tag" style="color:${col}">${escHtml(shortTag(item))}${lvl}</div>
        <div class="as-bag-icon"><img class="as-wpn-thumb" src="${getGearIconDataUrl(item)}" alt="" /></div>
        <div class="slot-name">${escHtml(item.name)}</div>
      </div>`;
  }).join('');

  const bagSel = bag.find((x) => x.id === state.selectedBagId);
  const eqSel = !bagSel && state.selectedEquipSlot ? (InventorySystem.equipped[state.selectedEquipSlot] ?? null) : null;
  const inspectorHtml = bagSel
    ? renderInspector(state, bagSel, false)
    : eqSel
      ? renderInspector(state, eqSel, true)
      : `<div class="as-card" style="margin-bottom:0;color:#94a3b8;font-size:13px;min-height:112px;display:flex;align-items:center">${escHtml(t('inv.pick_hint')).replaceAll('\n', '<br>')}</div>`;

  const rightHtml = `
    <div>
      <div class="as-filter-bar">
        <div class="as-filter-pills">${filterHtml}</div>
        <span class="as-sub" style="color:#38bdf8">${filtered.length}/${bag.length} (${ITEMS_CONFIG.maxBagSize})</span>
      </div>
      ${bulkBarHtml}
      <div class="as-bag-grid-30">${cells}</div>
      ${inspectorHtml}
    </div>`;

  return `<div class="as-inv-shell">${leftHtml}${rightHtml}</div>`;
}
