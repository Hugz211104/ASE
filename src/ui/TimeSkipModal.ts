import { AudioManager } from '../audio/AudioManager';
import { EventBus } from '../core/EventBus';
import { getSeasonInfo } from '../world/npc/NpcRelationshipSystem';
import { resolveDayPhase } from '../world/WorldClock';
import { WorldManager } from '../world/WorldManager';
import { getUiLayer } from './UiDom';

const PRESETS: ReadonlyArray<{ readonly hour: number; readonly label: string; readonly color: string }> = [
  { hour: 6, label: '🌅 Bình minh 06:00', color: '#fdba74' },
  { hour: 8, label: '🔨 Mở lò rèn 08:00', color: '#fde047' },
  { hour: 12, label: '☀ Trưa 12:00', color: '#bae6fd' },
  { hour: 18, label: '🌇 Hoàng hôn 18:00', color: '#f9a8d4' },
  { hour: 21, label: '🌙 Ban đêm 21:00', color: '#c4b5fd' },
];

/**
 * Compact 24-hour clock picker overlay letting players skip directly to any hour
 * (00:00..23:00) so blacksmith hours, NPC schedules, time-gated shrines & mist paths
 * are always accessible on demand. Built with pure DOM textContent (XSS-safe).
 */
export class TimeSkipModal {
  private readonly root: HTMLDivElement;
  private open = false;

  constructor(private readonly onClose: () => void) {
    this.root = document.createElement('div');
    this.root.style.cssText =
      'position:fixed;inset:0;z-index:1210;display:none;align-items:center;justify-content:center;background:rgba(4,7,18,0.68);padding:16px;pointer-events:auto;touch-action:manipulation;';
    this.root.addEventListener('click', (e) => {
      if (e.target === this.root) this.onClose();
    });
    getUiLayer().appendChild(this.root);
  }

  get isOpen(): boolean {
    return this.open;
  }

  show(): void {
    this.open = true;
    this.root.style.display = 'flex';
    this.render();
  }

  hide(): void {
    this.open = false;
    this.root.style.display = 'none';
  }

  destroy(): void {
    this.hide();
    this.root.remove();
  }

  private skipTo(hour: number): void {
    const mins = WorldManager.clock.skipToHour(hour);
    WorldManager.npcSchedules.reconcileAllForClock(WorldManager.clock.getMinuteOfDay(), true);
    const hrs = Math.floor(mins / 60);
    const rem = mins % 60;
    const smithOpen = Boolean(WorldManager.npcSchedules.getState('npc_blacksmith')?.isShopOpen);
    const hh = String(hour).padStart(2, '0');
    AudioManager.playUiClick();
    EventBus.emit('ui:toast', {
      message: `⏩ Đã tua +${hrs}g${rem > 0 ? `${rem}p` : ''} tới ${hh}:00 • Lò rèn: ${smithOpen ? 'MỞ CỬA' : 'ĐÓNG CỬA'}`,
      color: '#fde047',
    });
    this.onClose();
  }

  private render(): void {
    const cur = WorldManager.clock.getCurrentTime();
    const season = getSeasonInfo(cur.dayIndex);
    this.root.replaceChildren();

    const card = document.createElement('div');
    card.style.cssText =
      'width:min(430px,96vw);background:linear-gradient(180deg,#111827,#0b1020);border:2px solid #d4a438;border-radius:10px;padding:14px 16px;color:#f1f5f9;font-family:monospace;box-shadow:0 18px 50px rgba(0,0,0,0.65);display:flex;flex-direction:column;gap:10px;';

    const title = document.createElement('div');
    title.textContent = '⏰ TUA THỜI GIAN (CHỌN GIỜ 24H)';
    title.style.cssText = 'font-size:14px;font-weight:bold;color:#fde047;text-align:center;';
    card.appendChild(title);

    const sub = document.createElement('div');
    sub.textContent = `Hiện tại: Ngày ${cur.dayIndex} (${season.seasonName} ${season.dayInSeason}) • ${cur.formattedTime}${season.festivalName ? ` • 🎉 ${season.festivalName}` : ''}`;
    sub.style.cssText = 'font-size:11px;color:#93c5fd;text-align:center;';
    card.appendChild(sub);

    const presetRow = document.createElement('div');
    presetRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;justify-content:center;';
    for (const p of PRESETS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = p.label;
      b.style.cssText = `padding:5px 8px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:${p.color};font-family:monospace;font-size:11px;font-weight:bold;cursor:pointer;`;
      b.addEventListener('click', () => this.skipTo(p.hour));
      presetRow.appendChild(b);
    }
    card.appendChild(presetRow);

    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(6,1fr);gap:6px;';
    for (let h = 0; h < 24; h += 1) {
      const phase = resolveDayPhase(h * 60);
      const isCur = h === cur.hour;
      const isForgeOpen = h >= 7 && h < 18;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = `${String(h).padStart(2, '0')}:00`;
      btn.title = isForgeOpen ? `${String(h).padStart(2, '0')}:00 — Lò rèn mở cửa` : `${String(h).padStart(2, '0')}:00 — Lò rèn đóng`;
      const bg = isCur
        ? '#854d0e'
        : phase === 'day'
          ? '#1e3a5f'
          : phase === 'dawn' || phase === 'sunset'
            ? '#3f2e3e'
            : '#0f172a';
      const border = isCur ? '#fde047' : isForgeOpen ? '#38bdf8' : '#334155';
      btn.style.cssText = `padding:7px 2px;border-radius:5px;border:1.5px solid ${border};background:${bg};color:${isCur ? '#fef08a' : '#e2e8f0'};font-family:monospace;font-size:11px;font-weight:bold;cursor:pointer;`;
      btn.addEventListener('click', () => this.skipTo(h));
      grid.appendChild(btn);
    }
    card.appendChild(grid);

    const note = document.createElement('div');
    note.textContent = 'Viền xanh = Lò Rèn mở cửa (07:00–17:59) • Mọi lịch NPC, sương mù & sự kiện cập nhật theo giờ.';
    note.style.cssText = 'font-size:10.5px;color:#94a3b8;text-align:center;';
    card.appendChild(note);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = 'Đóng [ESC]';
    closeBtn.style.cssText =
      'align-self:flex-end;padding:6px 12px;border-radius:6px;border:1px solid #d4a438;background:#1e293b;color:#f8fafc;font-family:monospace;font-size:12px;font-weight:bold;cursor:pointer;';
    closeBtn.addEventListener('click', () => this.onClose());
    card.appendChild(closeBtn);

    this.root.appendChild(card);
  }
}
