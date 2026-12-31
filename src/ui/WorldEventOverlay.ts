import { EventBus } from '../core/EventBus';
import { RegionRegistry } from '../world/RegionRegistry';
import { WorldManager } from '../world/WorldManager';
import { escHtml, getUiLayer } from './UiDom';

/**
 * Lightweight World Event HUD overlay displaying active Dynamic World Events
 * (name, region, remaining in-game duration, short description) and emitting
 * concise lifecycle toast notifications. Contains zero simulation logic.
 */
export class WorldEventOverlay {
  private readonly el: HTMLDivElement;
  private unsubEvents?: () => void;
  private unsubClock?: () => void;

  constructor() {
    this.el = document.createElement('div');
    this.el.id = 'as-world-events';
    this.el.style.cssText =
      'position:absolute;top:38px;left:50%;transform:translateX(-50%);display:none;flex-direction:column;gap:4px;max-width:min(360px,86vw);pointer-events:none;z-index:25;';
    getUiLayer().appendChild(this.el);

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
    if (active.length === 0) {
      this.el.style.display = 'none';
      this.el.innerHTML = '';
      return;
    }

    const nowMin = WorldManager.clock.getCurrentTime().totalGameMinutes;
    this.el.style.display = 'flex';
    this.el.innerHTML = active
      .slice(0, 2)
      .map((inst) => {
        const def = WorldManager.events.getDefinition(inst.definitionId);
        const regionName = RegionRegistry.get(inst.regionId)?.name ?? inst.regionId;
        const remMin = Math.max(0, inst.endMinute - nowMin);
        const h = Math.floor(remMin / 60);
        const m = remMin % 60;
        const remTxt = h > 0 ? `${h}h${String(m).padStart(2, '0')}m` : `${m}m`;
        return `<div style="background:rgba(15,12,30,0.88);border:1px solid #a855f7;border-radius:4px;padding:3px 9px;font-size:11px;color:#f3e8ff;text-shadow:1px 1px 0 #090612;text-align:center;">
          <div style="font-weight:700;color:#e9d5ff">✦ ${escHtml(def?.name ?? inst.definitionId)} <span style="color:#fde68a">[${escHtml(regionName)} • ${remTxt}]</span></div>
          <div style="font-size:10px;color:#cbd5e1">${escHtml(def?.description ?? '')}</div>
        </div>`;
      })
      .join('');
  }

  destroy(): void {
    this.unsubEvents?.();
    this.unsubClock?.();
    this.unsubEvents = undefined;
    this.unsubClock = undefined;
    this.el.remove();
  }
}
