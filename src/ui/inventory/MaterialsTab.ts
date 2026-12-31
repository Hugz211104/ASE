import { ALL_RUNE_IDS, RUNES_CONFIG } from '../../config/arpgConfig';
import { MATERIAL_META } from '../../config/itemsConfig';
import { I18n, t } from '../../core/I18n';
import { InventorySystem } from '../../items/InventorySystem';
import { ALL_MATERIALS } from '../../items/ItemTypes';
import { getRuneIconDataUrl, MATERIAL_ICON_URL } from '../../items/WeaponSpriteRenderer';
import { escHtml } from '../UiDom';

export function renderMaterialsTabHtml(): string {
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
