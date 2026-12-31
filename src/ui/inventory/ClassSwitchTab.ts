import { ALL_HERO_CLASS_IDS, HERO_CLASSES, getHeroClass } from '../../config/heroClasses';
import { EventBus } from '../../core/EventBus';
import { InventorySystem } from '../../items/InventorySystem';
import { escHtml } from '../UiDom';

export function renderClassSwitchTabHtml(): string {
  const curId = InventorySystem.heroClass;
  const cur = getHeroClass(curId);
  const inTown = (EventBus.getLastZone()?.zone ?? 'TOWN') === 'TOWN';

  const cardsHtml = ALL_HERO_CLASS_IDS.map((id) => {
    const c = HERO_CLASSES[id];
    const active = id === curId;
    const disabled = !inTown && !active;
    return `
      <button type="button" class="as-card" data-switch-class="${id}" ${disabled ? 'disabled' : ''} style="
        display:flex;align-items:center;gap:8px;padding:6px 8px;text-align:left;cursor:${disabled ? 'not-allowed' : 'pointer'};
        border:2px solid ${active ? '#facc15' : c.accentCss};
        background:${active ? 'rgba(66,32,6,0.68)' : 'rgba(18,13,34,0.88)'};
        opacity:${disabled ? '0.52' : '1'};
      ">
        <img src="${c.portraitUrl}" alt="" style="width:36px;height:36px;object-fit:contain;image-rendering:pixelated;flex-shrink:0" />
        <div style="min-width:0;flex:1">
          <div style="font-size:12px;font-weight:800;color:${active ? '#fef08a' : c.accentCss};white-space:nowrap;overflow:hidden;text-overflow:ellipsis">
            ${escHtml(c.nameVi)}${active ? ' ★' : ''}
          </div>
          <div style="font-size:10px;color:#cbd5e1;font-weight:700">🔒 ${escHtml(c.weaponLabelVi)}</div>
          <div style="font-size:9.5px;color:#94a3b8;line-height:1.25;margin-top:2px">${escHtml(c.masteryVi)}</div>
        </div>
      </button>`;
  }).join('');

  return `
    <div style="display:flex;flex-direction:column;gap:8px;width:min(860px, 88vw)">
      <div class="as-scroll-strip" style="border-color:${cur.accentCss}">
        <img src="${cur.portraitUrl}" alt="" style="width:34px;height:34px;object-fit:contain;image-rendering:pixelated" />
        <div style="flex:1;font-size:11.5px;color:#f8eed8">
          <b style="color:#fef08a">CLASS HIỆN TẠI: ${escHtml(cur.nameVi)} (${escHtml(cur.weaponLabelVi)})</b> —
          ${inTown
            ? 'Bấm vào bất kỳ Class nào bên dưới để chuyển ngay (giữ nguyên cấp độ, túi đồ & tiến độ tầng).'
            : '<span style="color:#fda4af">🔒 Chỉ có thể đổi Class khi đứng trong Làng An Toàn!</span>'}
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(200px, 1fr));gap:6px;max-height:54dvh;overflow-y:auto;padding-right:2px">
        ${cardsHtml}
      </div>
    </div>`;
}
