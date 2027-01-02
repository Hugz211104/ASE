import { EventBus } from '../core/EventBus';
import { getUiLayer } from './UiDom';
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

function createBackdrop(titleText: string, subtitleText: string): { root: HTMLDivElement; body: HTMLDivElement } {
  closeModal();
  const root = document.createElement('div');
  root.style.cssText =
    'position:fixed;inset:0;z-index:950;pointer-events:auto;background:rgba(6,8,18,0.82);display:flex;align-items:center;justify-content:center;padding:18px;font-family:"Pixelify Sans",monospace;';

  const card = document.createElement('div');
  card.style.cssText =
    'width:min(880px,96vw);max-height:88vh;display:flex;flex-direction:column;background:linear-gradient(180deg,#1a1426,#110d1b);border:2px solid #d97706;border-radius:10px;box-shadow:0 20px 60px rgba(0,0,0,0.75);overflow:hidden;color:#f8fafc;';

  const header = document.createElement('div');
  header.style.cssText =
    'display:flex;align-items:center;justify-content:space-between;padding:14px 18px;background:rgba(217,119,6,0.14);border-bottom:1px solid rgba(250,204,21,0.35);';
  const titleWrap = document.createElement('div');
  const h2 = document.createElement('h2');
  h2.textContent = titleText;
  h2.style.cssText = 'margin:0;font-size:18px;color:#fde047;letter-spacing:0.04em;';
  const sub = document.createElement('div');
  sub.textContent = subtitleText;
  sub.style.cssText = 'font-size:12px;color:#cbd5e1;margin-top:3px;';
  titleWrap.append(h2, sub);

  const closeBtn = document.createElement('button');
  closeBtn.textContent = '×';
  closeBtn.style.cssText =
    'background:#334155;color:#f8fafc;border:1px solid #94a3b8;border-radius:6px;width:30px;height:30px;font-size:18px;cursor:pointer;';
  closeBtn.addEventListener('click', closeModal);
  header.append(titleWrap, closeBtn);

  const body = document.createElement('div');
  body.style.cssText = 'padding:16px 18px;overflow-y:auto;display:grid;gap:12px;';

  card.append(header, body);
  root.append(card);
  root.addEventListener('click', (e) => {
    if (e.target === root) closeModal();
  });
  getUiLayer().append(root);
  activeModal = root;
  window.addEventListener('keydown', onEscClose, true);
  return { root, body };
}

/**
 * Opens the Grand Bounty Stage modal displaying the 7 Mysterious Apex Species (Thất Chủng).
 * Only Lycaron (wolf-type) has a known silhouette/report; the other 6 are shrouded in ??? mystery.
 */
export function openSevenApexBountyModal(): void {
  const { body } = createBackdrop(
    'SÂN KHẤU TREO THƯỞNG — THẤT CHỦNG QUÁI ĐẶC BIỆT',
    'Hồ sơ tuyệt mật của Hội Mạo Hiểm Giả Havenfall. Ngoại trừ Ma Sói Lycaron, 6 chủng còn lại chỉ biết tên gọi.',
  );
  body.style.gridTemplateColumns = 'repeat(auto-fill, minmax(230px, 1fr))';

  for (const b of SEVEN_APEX_BOUNTIES) {
    const item = document.createElement('div');
    item.style.cssText = b.known
      ? 'background:linear-gradient(180deg,rgba(14,116,144,0.28),rgba(15,23,42,0.92));border:2px solid #38bdf8;border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:8px;'
      : 'background:rgba(15,23,42,0.78);border:1px solid rgba(148,163,184,0.35);border-radius:8px;padding:12px;display:flex;flex-direction:column;gap:8px;';

    const top = document.createElement('div');
    top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;';
    const nameEl = document.createElement('span');
    nameEl.textContent = b.name;
    nameEl.style.cssText = `font-size:16px;font-weight:bold;color:${b.known ? '#7dd3fc' : '#f8fafc'};letter-spacing:0.08em;`;
    const rankEl = document.createElement('span');
    rankEl.textContent = b.rank;
    rankEl.style.cssText =
      'font-size:11px;font-weight:bold;padding:2px 7px;border-radius:4px;background:#7f1d1d;color:#fef08a;border:1px solid #f59e0b;';
    top.append(nameEl, rankEl);

    const visual = document.createElement('div');
    visual.style.cssText =
      'height:76px;border-radius:6px;background:radial-gradient(circle,rgba(30,41,59,0.9),rgba(2,6,23,0.95));display:flex;align-items:center;justify-content:center;border:1px dashed rgba(148,163,184,0.3);overflow:hidden;';
    if (b.known && b.imagePath) {
      const img = document.createElement('img');
      img.src = b.imagePath;
      img.alt = b.name;
      img.style.cssText = 'height:68px;image-rendering:pixelated;filter:drop-shadow(0 0 8px rgba(56,189,248,0.65));';
      visual.append(img);
    } else {
      const q = document.createElement('span');
      q.textContent = '? ? ?';
      q.style.cssText = 'font-size:26px;font-weight:bold;color:rgba(148,163,184,0.45);letter-spacing:0.18em;';
      visual.append(q);
    }

    const sp = document.createElement('div');
    sp.textContent = b.speciesLabel;
    sp.style.cssText = `font-size:12px;font-weight:bold;color:${b.known ? '#38bdf8' : '#94a3b8'};`;

    const note = document.createElement('div');
    note.textContent = b.loreNote;
    note.style.cssText = 'font-size:11px;color:#cbd5e1;line-height:1.45;flex:1;';

    const reward = document.createElement('div');
    reward.textContent = `Tiền thưởng: ${b.bountyCol}`;
    reward.style.cssText = 'font-size:12px;font-weight:bold;color:#facc15;border-top:1px solid rgba(148,163,184,0.2);padding-top:6px;';

    item.append(top, visual, sp, note, reward);
    body.append(item);
  }
}

/**
 * Opens the Guild Quest Board or Receptionist Special Quests modal.
 */
export function openGuildQuestBoardModal(specialOnly = false): void {
  const list: readonly GuildQuestSpec[] = specialOnly
    ? GUILD_QUEST_LIST.filter((q) => q.isSpecial)
    : GUILD_QUEST_LIST;
  const { body } = createBackdrop(
    specialOnly ? 'LỄ TÂN HỘI ARIA — NHIỆM VỤ ĐẶC BIỆT' : 'BẢNG NHIỆM VỤ HỘI MẠO HIỂM GIẢ',
    specialOnly
      ? 'Những ủy thác mật liên quan tới Ma Sói Lycaron và bí ẩn Thành Phố Thiên Đường Havenfall.'
      : 'Chọn nhận các nhiệm vụ thám hiểm và ủy thác săn thưởng.',
  );

  for (const q of list) {
    const row = document.createElement('div');
    row.style.cssText =
      'background:rgba(30,41,59,0.7);border:1px solid rgba(250,204,21,0.35);border-radius:8px;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;gap:14px;';
    const info = document.createElement('div');
    info.innerHTML = '';
    const title = document.createElement('div');
    title.textContent = `[${q.rank}] ${q.title}`;
    title.style.cssText = 'font-size:14px;font-weight:bold;color:#fef08a;';
    const desc = document.createElement('div');
    desc.textContent = q.description;
    desc.style.cssText = 'font-size:12px;color:#e2e8f0;margin:4px 0;';
    const rew = document.createElement('div');
    rew.textContent = `Người giao: ${q.issuer} • Thưởng: ${q.reward}`;
    rew.style.cssText = 'font-size:11px;color:#7dd3fc;';
    info.append(title, desc, rew);

    const btn = document.createElement('button');
    const isAccepted = acceptedQuestIds.has(q.id);
    btn.textContent = isAccepted ? '✓ ĐÃ NHẬN' : 'NHẬN NV';
    btn.disabled = isAccepted;
    btn.style.cssText = isAccepted
      ? 'background:#166534;color:#dcfce7;border:1px solid #4ade80;border-radius:6px;padding:8px 12px;font-weight:bold;font-size:12px;white-space:nowrap;'
      : 'background:#d97706;color:#fffbeb;border:1px solid #fde047;border-radius:6px;padding:8px 12px;font-weight:bold;font-size:12px;cursor:pointer;white-space:nowrap;';
    btn.addEventListener('click', () => {
      acceptedQuestIds.add(q.id);
      btn.textContent = '✓ ĐÃ NHẬN';
      btn.disabled = true;
      btn.style.background = '#166534';
      btn.style.borderColor = '#4ade80';
      EventBus.emit('ui:toast', { message: `📜 Đã nhận nhiệm vụ: ${q.title}!`, color: '#fde047' });
    });

    row.append(info, btn);
    body.append(row);
  }
}
