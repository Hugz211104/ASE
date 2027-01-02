import { ATK_ELIXIR_COST, DEF_ELIXIR_COST, ELIXIR_MAX_COUNT } from '../combat/ElixirAndMana';
import { BALANCE } from '../config/balance';
import { ALL_RUNE_IDS, RUNES_CONFIG } from '../config/arpgConfig';
import { ITEMS_CONFIG, RARITY_META } from '../config/itemsConfig';
import { I18n } from '../core/I18n';
import { CRAFT_RUNE_COST, MAX_ITEM_STARS, UNLOCK_SOCKET_COST } from '../items/InventoryCrafting';
import { InventorySystem } from '../items/InventorySystem';
import type { EquipSlot, MaterialBag } from '../items/ItemTypes';
import { formatGearStats, getEffectiveGearStats } from '../items/StatCalculator';
import { getGearIconDataUrl } from '../items/WeaponSpriteRenderer';
import { escHtml } from './UiDom';

export function renderStarsInline(stars?: number): string {
  const n = Math.max(0, Math.min(MAX_ITEM_STARS, stars ?? 0));
  if (n <= 0) return '';
  return `<span style="color:#facc15;letter-spacing:1px">${'★'.repeat(n)}</span>`;
}

export function renderGemsTabBody(
  leftSlotPickerHtml: string,
  selectedSlot: EquipSlot,
  formatCostHtml: (cost: Partial<MaterialBag>) => string,
): string {
  const isVi = I18n.getLang() === 'vi';
  const item = InventorySystem.equipped[selectedSlot] ?? null;

  let socketPanel = `<div class="as-card" style="min-height:150px;display:flex;align-items:center;color:#94a3b8">${isVi ? 'Chọn một trang bị đang mặc ở cột trái để khảm ngọc.' : 'Select an equipped item on the left.'}</div>`;
  if (item) {
    const canUnlock = InventorySystem.hasMaterials(UNLOCK_SOCKET_COST);
    const curRune = item.socketRune ? RUNES_CONFIG[item.socketRune] : null;
    const runeButtons = ALL_RUNE_IDS.map((rid) => {
      const r = RUNES_CONFIG[rid];
      const count = InventorySystem.runes[rid] ?? 0;
      const canSock = Boolean(item.hasSocket) && count > 0;
      return `
        <button class="as-btn ${canSock ? '' : 'disabled'}" style="padding:4px 8px;font-size:11.5px;border-color:${r.color}88" data-sock-rune="${rid}">
          <span style="color:${r.color}">◆</span> ${escHtml(isVi ? r.nameVi : r.nameEn)} (${count})
        </button>`;
    }).join('');

    socketPanel = `
      <div class="as-card" style="border-color:#38bdf8;margin-bottom:10px">
        <div class="as-item-name" style="font-size:15px;color:${RARITY_META[item.rarity].color}">
          ${escHtml(item.name)} +${item.upgradeLevel} ${renderStarsInline(item.stars)}
        </div>
        <div class="as-sub" style="margin:4px 0 8px">
          ${item.hasSocket
            ? (curRune
              ? `◆ ${isVi ? 'Đang khảm' : 'Socketed'}: <b style="color:${curRune.color}">${escHtml(isVi ? curRune.nameVi : curRune.nameEn)}</b>`
              : `<span style="color:#86efac">◇ ${isVi ? 'Lỗ khảm trống — chọn ngọc bên dưới!' : 'Empty socket — pick a gem below!'}</span>`)
            : `<span style="color:#fbbf24">🔒 ${isVi ? 'Chưa có lỗ khảm ngọc' : 'No socket yet'}</span>`}
        </div>
        ${item.hasSocket
          ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">${runeButtons}</div>
             ${curRune ? `<button class="as-btn red" style="font-size:11.5px" data-act="unsocket">${isVi ? 'THÁO NGỌC VỀ TÚI' : 'UNSOCKET'}</button>` : ''}`
          : `<div style="font-size:12px;margin-bottom:8px">${formatCostHtml(UNLOCK_SOCKET_COST)}</div>
             <button class="as-btn ${canUnlock ? 'gold' : 'disabled'}" data-act="unlock-socket">◇ ${isVi ? 'ĐỤC LỖ KHẢM NGỌC' : 'UNLOCK SOCKET'}</button>`}
      </div>`;
  }

  const canCraft = InventorySystem.hasMaterials(CRAFT_RUNE_COST);
  const craftCards = ALL_RUNE_IDS.map((rid) => {
    const r = RUNES_CONFIG[rid];
    const have = InventorySystem.runes[rid] ?? 0;
    return `
      <div class="as-card" style="padding:8px;margin-bottom:0;border-color:${r.color}66">
        <div style="font-weight:800;font-size:12.5px;color:${r.color}">◆ ${escHtml(isVi ? r.nameVi : r.nameEn)} <span style="color:#cbd5e1">(${have})</span></div>
        <div class="as-sub" style="margin:3px 0 6px;font-size:11px">${escHtml(isVi ? r.bonusTextVi : r.bonusTextEn)}</div>
        <button class="as-btn ${canCraft ? '' : 'disabled'}" style="font-size:11px;padding:3px 8px" data-craft-rune="${rid}">
          ${isVi ? 'ÉP +1 NGỌC' : 'CRAFT +1'}
        </button>
      </div>`;
  }).join('');

  return `
    <div class="as-inv-shell" style="width:880px">
      ${leftSlotPickerHtml}
      <div>
        ${socketPanel}
        <div class="as-card" style="margin-bottom:0;border-color:#c084fc88">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:6px">
            <span style="font-weight:800;color:#e9d5ff;font-size:13px">💎 ${isVi ? 'ÉP NGỌC MỚI' : 'CRAFT GEMS'}</span>
            <span style="font-size:12px">${formatCostHtml(CRAFT_RUNE_COST)}</span>
          </div>
          <div class="as-forge-grid" style="grid-template-columns:repeat(auto-fill, minmax(170px, 1fr));gap:7px">${craftCards}</div>
        </div>
      </div>
    </div>`;
}

export function renderFuseTabBody(): string {
  const isVi = I18n.getLang() === 'vi';
  const groups = InventorySystem.getFusionGroups();
  const bonusNote = isVi
    ? 'Mỗi +1★ tăng +18% chỉ số gốc & +15% toàn bộ nội tại (2★ +3% CM • 3★ +4% Hút Máu • 4★ +5% TĐC • 5★ +8% Giảm Hồi).'
    : 'Each ★ grants +18% base stats & +15% passives (2★ +3% Crit • 3★ +4% Lifesteal • 4★ +5% ASPD • 5★ +8% CDR).';

  const body =
    groups.length === 0
      ? `<div class="as-card" style="text-align:center;color:#94a3b8;padding:28px">
          ${isVi ? 'Chưa có cặp trang bị giống nhau nào. Hãy săn hoặc rèn thêm bản sao cùng tên/phẩm chất để ghép 3 món → +1★!' : 'No duplicate gear sets found yet. Farm or forge 3 matching items to fuse +1★!'}
        </div>`
      : `<div class="as-forge-grid" style="grid-template-columns:repeat(auto-fill, minmax(260px, 1fr));gap:9px">
          ${groups.map((g) => {
            const it = g.target;
            const stars = it.stars ?? 0;
            const maxStar = stars >= MAX_ITEM_STARS;
            const col = RARITY_META[it.rarity].color;
            const before = formatGearStats(getEffectiveGearStats(it));
            const after = maxStar ? '' : formatGearStats(getEffectiveGearStats({ ...it, stars: stars + 1 }));
            return `
              <div class="as-card" style="margin-bottom:0;border-color:${g.canFuse ? '#facc15' : col + '66'}">
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:5px">
                  <img class="as-wpn-thumb" src="${getGearIconDataUrl(it)}" style="width:40px;height:40px" alt="" />
                  <div style="min-width:0">
                    <div style="font-weight:800;font-size:13px;color:${col}">${escHtml(it.name)} +${it.upgradeLevel}</div>
                    <div style="font-size:11.5px">${renderStarsInline(stars) || '<span style="color:#64748b">0★</span>'} • <span style="color:${g.totalCount >= 3 ? '#86efac' : '#fbbf24'}">${g.totalCount}/3 ${isVi ? 'món' : 'pcs'}</span>${g.targetEquippedSlot ? ' • Đang mặc' : ''}</div>
                  </div>
                </div>
                <div class="as-sub" style="font-size:11px;margin-bottom:6px">
                  ${maxStar ? `<b style="color:#facc15">★ ${isVi ? 'ĐÃ TỐI ĐA 5 SAO!' : 'MAX 5 STARS!'}</b>` : `${escHtml(before)} → <b style="color:#4ade80">${escHtml(after)}</b>`}
                </div>
                <button class="as-btn ${g.canFuse ? 'gold' : 'disabled'}" style="width:100%;font-size:12px" data-fuse-key="${escHtml(g.key)}">
                  ${maxStar ? 'MAX 5★' : g.canFuse ? `★ ${isVi ? 'GHÉP 3 → ' : 'FUSE 3 → '}${stars + 1}★` : `${isVi ? 'THIẾU BẢN SAO' : 'NEED 3'} (${g.totalCount}/3)`}
                </button>
              </div>`;
          }).join('')}
        </div>`;

  return `
    <div style="width:min(880px, 92vw)">
      <div class="as-card" style="padding:8px 12px;margin-bottom:10px;border-color:#facc15;font-size:12px;color:#fde68a">
        ★ ${bonusNote}
      </div>
      ${body}
    </div>`;
}

export function renderAlchemyTabBody(formatCostHtml: (cost: Partial<MaterialBag>) => string): string {
  const canHp = InventorySystem.hasMaterials(ITEMS_CONFIG.alchemy.cost) && InventorySystem.potions < BALANCE.potion.maxCount;
  const canAtk = InventorySystem.hasMaterials(ATK_ELIXIR_COST) && InventorySystem.atkPotions < ELIXIR_MAX_COUNT;
  const canDef = InventorySystem.hasMaterials(DEF_ELIXIR_COST) && InventorySystem.defPotions < ELIXIR_MAX_COUNT;

  return `
    <div style="width:min(860px, 92vw);display:grid;grid-template-columns:repeat(auto-fit, minmax(230px, 1fr));gap:10px">
      <div class="as-card" style="padding:14px;text-align:center;border-color:#86efac88;margin-bottom:0">
        <img class="as-wpn-thumb" src="assets/icons/raven/potion.png" style="width:44px;height:44px;margin:0 auto 8px" alt="" />
        <div class="as-item-name" style="font-size:14.5px;color:#86efac">Bình Hồi Máu [1]</div>
        <div class="as-sub" style="margin:5px 0">Hồi ngay 50% HP • Đang có: <b>${InventorySystem.potions}/${BALANCE.potion.maxCount}</b></div>
        <div style="margin:8px 0 12px;font-size:12px">${formatCostHtml(ITEMS_CONFIG.alchemy.cost)}</div>
        <button class="as-btn ${canHp ? 'green' : 'disabled'}" data-act="brew">${canHp ? 'PHA CHẾ +1' : 'CHƯA ĐỦ / ĐẦY'}</button>
      </div>
      <div class="as-card" style="padding:14px;text-align:center;border-color:#fb923c88;margin-bottom:0">
        <div style="font-size:34px;margin-bottom:6px">🔥</div>
        <div class="as-item-name" style="font-size:14.5px;color:#fb923c">Thuốc Cuồng Chiến [2]</div>
        <div class="as-sub" style="margin:5px 0">+30% Sát Thương (15s) • Đang có: <b>${InventorySystem.atkPotions}/${ELIXIR_MAX_COUNT}</b></div>
        <div style="margin:8px 0 12px;font-size:12px">${formatCostHtml(ATK_ELIXIR_COST)}</div>
        <button class="as-btn ${canAtk ? 'orange' : 'disabled'}" data-act="brew-atk">${canAtk ? 'PHA CHẾ +1' : 'CHƯA ĐỦ / ĐẦY'}</button>
      </div>
      <div class="as-card" style="padding:14px;text-align:center;border-color:#38bdf888;margin-bottom:0">
        <div style="font-size:34px;margin-bottom:6px">🛡</div>
        <div class="as-item-name" style="font-size:14.5px;color:#38bdf8">Thuốc Hộ Thể [3]</div>
        <div class="as-sub" style="margin:5px 0">-35% Dmg & +40% Hồi Mana (15s) • Có: <b>${InventorySystem.defPotions}/${ELIXIR_MAX_COUNT}</b></div>
        <div style="margin:8px 0 12px;font-size:12px">${formatCostHtml(DEF_ELIXIR_COST)}</div>
        <button class="as-btn ${canDef ? 'active' : 'disabled'}" data-act="brew-def">${canDef ? 'PHA CHẾ +1' : 'CHƯA ĐỦ / ĐẦY'}</button>
      </div>
    </div>`;
}
