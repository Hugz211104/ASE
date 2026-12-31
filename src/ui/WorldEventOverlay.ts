import { EventBus } from '../core/EventBus';
import { RegionRegistry } from '../world/RegionRegistry';
import { WorldManager } from '../world/WorldManager';
import { escHtml, getUiLayer } from './UiDom';

/**
 * Compact World Event Bell Icon + toggleable popover.
 * Keeps the center viewport 100% clear until the player clicks/taps the bell.
 */
export class WorldEventOverlay {
  private readonly rootEl: HTMLDivElement;
  private readonly bellBtn: HTMLButtonElement;
  private readonly badgeEl: HTMLSpanElement;
  private readonly panelEl: HTMLDivElement;
  private expanded = false;
  private unsubEvents?: () => void;
  private unsubClock?: () => void;

  private readonly onToggle = (ev: MouseEvent): void => {
    ev.stopPropagation();
    this.expanded = !this.expanded;
    this.bellBtn.classList.toggle('active', this.expanded);
    this.panelEl.style.display = this.expanded ? 'flex' : 'none';
  };

  constructor() {
    this.rootEl = document.createElement('div');
    this.rootEl.id = 'as-world-events';
    this.rootEl.className = 'as-event-bell-wrap';

    this.bellBtn = document.createElement('button');
    this.bellBtn.type = 'button';
    this.bellBtn.className = 'as-event-bell-btn';
    this.bellBtn.title = 'Sự kiện thế giới';
    this.bellBtn.innerHTML = '🔔<span class="as-event-bell-badge">0</span>';
    this.badgeEl = this.bellBtn.querySelector('.as-event-bell-badge')!;
    this.bellBtn.addEventListener('click', this.onToggle);

    this.panelEl = document.createElement('div');
    this.panelEl.className = 'as-event-popover';
    this.panelEl.style.display = 'none';

    this.rootEl.append(this.bellBtn, this.panelEl);
    getUiLayer().appendChild(this.rootEl);

    this.unsubEvents = WorldManager.events.onEventNotification((n) => {
      const regionName = RegionRegistry.get(n.instance.regionId)?.name ?? n.instance.regionId;
      if (n.kind === 'activated') {
        EventBus.emit('ui:toast', {
          message: `✦ SỰ KIỆN: ${n.definition.name} (${regionName})`,
          color: '#c084fc',
        });
      } else if (n.kind === 'completed') {
        EventBus.emit('ui:toast', {
          message: `★ HOÀN THÀNH: ${n.definition.name}!`,
          color: '#4ade80',
        });
      } else if (n.kind === 'expired') {
        EventBus.emit('ui:toast', {
          message: `• KẾT THÚC: ${n.definition.name} (${regionName})`,
          color: '#94a3b8',
        });
      }
      this.refresh();
    });

    this.unsubClock = WorldManager.clock.onMinuteTick(() => this.refresh());
    this.refresh();
  }

  refresh(): void {
    const active = WorldManager.events.getActiveEvents();
    this.badgeEl.textContent = String(active.length);
    this.badgeEl.style.display = active.length > 0 ? 'inline-flex' : 'none';
    this.bellBtn.classList.toggle('has-events', active.length > 0);

    if (active.length === 0) {
      this.panelEl.innerHTML = '<div class="as-event-card"><div class="as-event-desc">Chưa có sự kiện thế giới nào đang diễn ra.</div></div>';
      return;
    }

    const nowMin = WorldManager.clock.getCurrentTime().totalGameMinutes;
    this.panelEl.innerHTML = active
      .slice(0, 4)
      .map((inst) => {
        const def = WorldManager.events.getDefinition(inst.definitionId);
        const regionName = RegionRegistry.get(inst.regionId)?.name ?? inst.regionId;
        const remMin = Math.max(0, inst.endMinute - nowMin);
        const h = Math.floor(remMin / 60);
        const m = remMin % 60;
        const remTxt = h > 0 ? `${h}h${String(m).padStart(2, '0')}m` : `${m}m`;
        return `<div class="as-event-card">
          <div class="as-event-title">✦ ${escHtml(def?.name ?? inst.definitionId)} <span class="as-event-meta">[${escHtml(regionName)} • ${remTxt}]</span></div>
          <div class="as-event-desc">${escHtml(def?.description ?? '')}</div>
        </div>`;
      })
      .join('');
  }

  destroy(): void {
    this.bellBtn.removeEventListener('click', this.onToggle);
    this.unsubEvents?.();
    this.unsubClock?.();
    this.unsubEvents = undefined;
    this.unsubClock = undefined;
    this.rootEl.remove();
  }
}
