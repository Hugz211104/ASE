import { EventBus } from '../core/EventBus';
import { bindClick, escHtml, getUiLayer } from './UiDom';
import {
  GUILD_QUEST_LIST,
  SEVEN_APEX_BOUNTIES,
  type GuildQuestSpec,
} from '../world/GuildHallInteriorData';

const acceptedQuestIds = new Set<string>();
let activeModal: HTMLDivElement | null = null;

function onEscClose(e: KeyboardEvent): void {
  if (e.key === 'Escape' && activeModal) {
    e.preventDefault();
    e.stopImmediatePropagation();
    closeModal();
  }
}

function closeModal(): void {
  if (activeModal) {
    activeModal.remove();
    activeModal = null;
    window.removeEventListener('keydown', onEscClose, true);
  }
}

function mountGuildModal(titleText: string, subtitleText: string, bodyHtml: string, widthPx: number): HTMLDivElement {
  closeModal();
  const root = document.createElement('div');
  root.className = 'as-backdrop';
  root.style.zIndex = '950';
  root.innerHTML = `
    <div class="as-modal gold" style="width:${widthPx}px;max-width:95vw;max-height:88vh;display:flex;flex-direction:column;">
      <div class="as-modal-hdr">
        <div class="as-modal-title">${escHtml(titleText)}</div>
        <button class="as-close-x" data-act="close" title="Đóng"></button>
      </div>
      <div class="as-sub" style="color:#fde68a;margin-bottom:10px;text-align:center;">${escHtml(subtitleText)}</div>
      <div class="as-guild-body" style="overflow-y:auto;padding-right:6px;scrollbar-width:thin;scrollbar-color:#d4a34a #161024;">${bodyHtml}</div>
    </div>`;

  bindClick(root.querySelector('[data-act="close"]'), closeModal);
  root.addEventListener('click', (e) => {
    if (e.target === root) closeModal();
  });
  getUiLayer().appendChild(root);
  activeModal = root;
  window.addEventListener('keydown', onEscClose, true);
  return root;
}

/**
 * Opens the Grand Bounty Stage modal using authentic Dragon Regalia 9-slice pixel-art UI frames.
 */
export function openSevenApexBountyModal(): void {
  const cardsHtml = SEVEN_APEX_BOUNTIES.map((b) => {
    const portraitInner = b.known && b.imagePath
      ? `<img src="${escHtml(b.imagePath)}" alt="${escHtml(b.name)}" style="width:54px;height:54px;object-fit:contain;image-rendering:pixelated;filter:drop-shadow(0 0 6px rgba(56,189,248,0.7));" />`
      : `<span style="font-size:20px;font-weight:800;color:#94a3b8;letter-spacing:2px;">? ? ?</span>`;
    const slotBg = b.known ? 'assets/gui/slot_gold.png' : 'assets/gui/slot_grey.png';
    const cardBorder = b.known
      ? 'border-image:url(assets/gui/panel_gold.png) 12 fill / 12px stretch;border:12px solid transparent;'
      : 'border-image:url(assets/gui/panel_slate.png) 12 fill / 12px stretch;border:12px solid transparent;';

    return `
      <div class="as-card" style="${cardBorder}padding:8px;display:flex;flex-direction:column;gap:6px;image-rendering:pixelated;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span style="font-size:14px;font-weight:800;color:${b.known ? '#7dd3fc' : '#fef08a'};letter-spacing:1px;">${escHtml(b.name)}</span>
          <span style="font-size:10px;font-weight:800;padding:2px 6px;background:url(assets/gui/header_crimson.png) center/100% 100% no-repeat;color:#fef08a;image-rendering:pixelated;">${escHtml(b.rank)}</span>
        </div>
        <div style="height:72px;display:flex;align-items:center;justify-content:center;background:url(${slotBg}) center/100% 100% no-repeat;image-rendering:pixelated;">
          ${portraitInner}
        </div>
        <div style="font-size:11px;font-weight:800;color:${b.known ? '#38bdf8' : '#cbd5e1'};">${escHtml(b.speciesLabel)}</div>
        <div style="font-size:10.5px;color:#e2e8f0;line-height:1.4;flex:1;">${escHtml(b.loreNote)}</div>
        <div style="font-size:11px;font-weight:800;color:#facc15;padding-top:4px;border-top:2px solid rgba(212,163,74,0.35);">Thưởng: ${escHtml(b.bountyCol)}</div>
      </div>`;
  }).join('');

  mountGuildModal(
    'SÂN KHẤU TREO THƯỞNG — THẤT CHỦNG QUÁI ĐẶC BIỆT',
    'Hồ sơ tuyệt mật của Hội Mạo Hiểm Giả Havenfall. Ngoại trừ Ma Sói Lycaron, 6 chủng còn lại chỉ biết tên gọi.',
    `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(225px,1fr));gap:10px;">${cardsHtml}</div>`,
    860,
  );
}

/**
 * Opens the Guild Quest Board or Receptionist Special Quests modal using authentic pixel-art UI frames & buttons.
 */
export function openGuildQuestBoardModal(specialOnly = false): void {
  const list: readonly GuildQuestSpec[] = specialOnly
    ? GUILD_QUEST_LIST.filter((q) => q.isSpecial)
    : GUILD_QUEST_LIST;

  const rowsHtml = list.map((q) => {
    const isAccepted = acceptedQuestIds.has(q.id);
    const btnCls = isAccepted ? 'as-btn green' : 'as-btn gold';
    const btnLabel = isAccepted ? '✓ ĐÃ NHẬN' : 'NHẬN NV';
    return `
      <div class="as-card" style="display:flex;justify-content:space-between;align-items:center;gap:14px;padding:10px 12px;margin-bottom:8px;">
        <div style="flex:1;min-width:0;">
          <div style="font-size:13px;font-weight:800;color:#fef08a;">[${escHtml(q.rank)}] ${escHtml(q.title)}</div>
          <div style="font-size:11px;color:#f1f5f9;margin:4px 0;line-height:1.4;">${escHtml(q.description)}</div>
          <div style="font-size:10.5px;color:#7dd3fc;">Người giao: ${escHtml(q.issuer)} • Thưởng: ${escHtml(q.reward)}</div>
        </div>
        <button class="${btnCls}" data-quest="${escHtml(q.id)}" ${isAccepted ? 'disabled' : ''} style="min-width:110px;justify-content:center;">${btnLabel}</button>
      </div>`;
  }).join('');

  const root = mountGuildModal(
    specialOnly ? 'LỄ TÂN HỘI ARIA — NHIỆM VỤ ĐẶC BIỆT' : 'BẢNG NHIỆM VỤ HỘI MẠO HIỂM GIẢ',
    specialOnly
      ? 'Những ủy thác mật liên quan tới Ma Sói Lycaron và bí ẩn Thành Phố Thiên Đường Havenfall.'
      : 'Chọn nhận các ủy thác thám hiểm và săn thưởng từ Hội Mạo Hiểm Giả.',
    rowsHtml,
    760,
  );

  root.querySelectorAll<HTMLButtonElement>('[data-quest]').forEach((btn) => {
    bindClick(btn, () => {
      const qid = btn.dataset.quest;
      const spec = list.find((item) => item.id === qid);
      if (!spec || acceptedQuestIds.has(spec.id)) return;
      acceptedQuestIds.add(spec.id);
      btn.textContent = '✓ ĐÃ NHẬN';
      btn.disabled = true;
      btn.className = 'as-btn green';
      EventBus.emit('ui:toast', { message: `Đã nhận nhiệm vụ: ${spec.title}!`, color: '#fde047' });
    });
  });
}
